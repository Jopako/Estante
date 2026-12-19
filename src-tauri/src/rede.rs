//! O que no navegador é feito por servico.ts: consultar as fontes de livros e baixar capas.
//! As chaves entram aqui e nunca voltam para a janela.

use crate::banco::Res;
use crate::copias::escrever;
use base64::Engine;
use reqwest::{header, redirect, Client, Url};
use serde::{Deserialize, Serialize};
use std::path::Path;
use std::time::Duration;

const FONTES: &[&str] = &["www.googleapis.com", "openlibrary.org", "brasilapi.com.br", "api.hardcover.app"];
const CAPAS: &[&str] = &["books.google.com", "covers.openlibrary.org", "archive.org", "assets.hardcover.app", "googleusercontent.com"];
const MAX_CAPA: usize = 10 * 1024 * 1024;
const MAX_RESPOSTA: usize = 20 * 1024 * 1024;

#[derive(Default, Serialize, Deserialize, Clone)]
pub struct Chaves {
    pub google: Option<String>,
    pub hardcover: Option<String>,
}

impl Chaves {
    pub fn ler(arquivo: &Path) -> Self {
        std::fs::read(arquivo).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default()
    }
    pub fn guardar(&self, arquivo: &Path) -> Res<()> {
        if let Some(p) = arquivo.parent() {
            std::fs::create_dir_all(p)?;
        }
        // Só o dono do computador lê este arquivo.
        #[cfg(unix)]
        {
            use std::os::unix::fs::{OpenOptionsExt, PermissionsExt};
            let mut nome = arquivo.file_name().unwrap_or_default().to_os_string();
            nome.push(".parcial");
            let parcial = arquivo.with_file_name(nome);
            std::fs::OpenOptions::new().create(true).append(true).mode(0o600).open(&parcial)?;
            std::fs::set_permissions(&parcial, std::fs::Permissions::from_mode(0o600))?;
        }
        escrever(arquivo, &serde_json::to_vec(self)?)
    }
}

/// Tira aspas, espaços e o "Bearer" que costumam vir junto ao colar.
pub fn limpar_chave(s: &str) -> Option<String> {
    let s = s.trim().trim_matches(['"', '\'']).trim();
    let s = s.strip_prefix("Bearer ").unwrap_or(s);
    let s: String = s.chars().filter(|c| c.is_ascii_graphic()).collect();
    (!s.is_empty()).then_some(s)
}

fn permitida(u: &Url, hosts: &[&str]) -> bool {
    u.scheme() == "https"
        && u.port().is_none()
        && u.username().is_empty()
        && u.host_str().is_some_and(|h| hosts.iter().any(|p| h == *p || h.strip_suffix(p).is_some_and(|r| r.ends_with('.'))))
}

fn cliente(hosts: &'static [&'static str]) -> Res<Client> {
    Ok(Client::builder()
        .user_agent(concat!("Estante/", env!("CARGO_PKG_VERSION"), " (+https://github.com/Jopako/Estante)"))
        .timeout(Duration::from_secs(15))
        .redirect(redirect::Policy::custom(move |a| {
            if a.previous().len() > 5 || !permitida(a.url(), hosts) { a.stop() } else { a.follow() }
        }))
        .build()?)
}

pub struct Rede {
    fontes: Client,
    capas: Client,
}

#[derive(Serialize)]
pub struct Resposta {
    pub status: u16,
    pub corpo: String,
}

async fn corpo(mut r: reqwest::Response, max: usize) -> Res<Vec<u8>> {
    let mut v = vec![];
    while let Some(p) = r.chunk().await? {
        if v.len() + p.len() > max {
            return Err("resposta grande demais".into());
        }
        v.extend_from_slice(&p);
    }
    Ok(v)
}

impl Rede {
    pub fn nova() -> Res<Self> {
        Ok(Self { fontes: cliente(FONTES)?, capas: cliente(CAPAS)? })
    }

    pub async fn consultar(&self, endereco: &str, dados: Option<String>, chaves: &Chaves) -> Res<Resposta> {
        let mut u = Url::parse(endereco)?;
        if !permitida(&u, FONTES) {
            return Err("endereço não permitido".into());
        }
        por_chave_do_google(&mut u, chaves);
        let token = (u.host_str() == Some("api.hardcover.app")).then_some(chaves.hardcover.as_deref()).flatten();
        pedir(&self.fontes, u, dados, token).await
    }

    /// A capa como data URL, pronta para guardar.
    pub async fn capa(&self, endereco: &str) -> Res<Option<String>> {
        let u = Url::parse(endereco)?;
        if !permitida(&u, CAPAS) {
            return Err("endereço não permitido".into());
        }
        imagem(&self.capas, u).await
    }
}

fn por_chave_do_google(u: &mut Url, chaves: &Chaves) {
    if let (Some("www.googleapis.com"), Some(k)) = (u.host_str(), &chaves.google) {
        if !u.query_pairs().any(|(n, _)| n == "key") {
            u.query_pairs_mut().append_pair("key", k);
        }
    }
}

async fn pedir(c: &Client, u: Url, dados: Option<String>, token: Option<&str>) -> Res<Resposta> {
    let mut p = match dados {
        Some(d) => c.post(u).header(header::CONTENT_TYPE, "application/json").body(d),
        None => c.get(u),
    }
    .header(header::ACCEPT, "application/json");
    if let Some(t) = token {
        p = p.bearer_auth(t);
    }
    // O endereço pode levar a chave: ele não entra na mensagem de erro.
    let r = p.send().await.map_err(|e| e.without_url())?;
    let status = r.status().as_u16();
    Ok(Resposta { status, corpo: String::from_utf8_lossy(&corpo(r, MAX_RESPOSTA).await?).into_owned() })
}

async fn imagem(c: &Client, u: Url) -> Res<Option<String>> {
    let r = c.get(u).send().await?;
    let tipo = r.headers().get(header::CONTENT_TYPE).and_then(|t| t.to_str().ok()).unwrap_or("").split(';').next().unwrap_or("").trim().to_ascii_lowercase();
    if !r.status().is_success() || !["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"].contains(&tipo.as_str()) {
        return Ok(None);
    }
    let bytes = corpo(r, MAX_CAPA).await?;
    Ok(Some(format!("data:{tipo};base64,{}", base64::engine::general_purpose::STANDARD.encode(bytes))))
}

#[cfg(test)]
mod testes {
    use super::*;
    use std::io::{Read, Write};
    use std::net::TcpListener;

    /// Servidor de uma resposta só. Devolve o endereço e o pedido que recebeu.
    fn servidor(resposta: &'static [u8]) -> (Url, std::thread::JoinHandle<String>) {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let u = Url::parse(&format!("http://{}/x", l.local_addr().unwrap())).unwrap();
        (u, std::thread::spawn(move || {
            let (mut s, _) = l.accept().unwrap();
            let mut b = [0u8; 8192];
            let n = s.read(&mut b).unwrap();
            s.write_all(resposta).unwrap();
            String::from_utf8_lossy(&b[..n]).into_owned()
        }))
    }

    #[test]
    fn so_https_e_so_os_sites_conhecidos() {
        let ok = |s: &str, h: &[&str]| permitida(&Url::parse(s).unwrap(), h);
        assert!(ok("https://openlibrary.org/search.json?q=a", FONTES));
        assert!(ok("https://ia800.us.archive.org/capa.jpg", CAPAS));
        for ruim in ["http://openlibrary.org/", "https://openlibrary.org.mau.com/", "https://mauopenlibrary.org/", "https://openlibrary.org:8443/", "https://a@openlibrary.org/", "https://127.0.0.1/"] {
            assert!(!ok(ruim, FONTES), "{ruim}");
        }
    }

    #[test]
    fn chave_do_google_so_vai_para_o_google() {
        let k = Chaves { google: Some("abc".into()), hardcover: None };
        let mut g = Url::parse("https://www.googleapis.com/books/v1/volumes?q=duna").unwrap();
        por_chave_do_google(&mut g, &k);
        assert!(g.as_str().ends_with("q=duna&key=abc"));
        let mut o = Url::parse("https://openlibrary.org/search.json?q=duna").unwrap();
        por_chave_do_google(&mut o, &k);
        assert!(!o.as_str().contains("abc"));
    }

    #[test]
    fn limpa_o_que_vem_colado_junto() {
        assert_eq!(limpar_chave(" \"Bearer ey.A-b\" \n").as_deref(), Some("ey.A-b"));
        assert_eq!(limpar_chave("  "), None);
    }

    #[test]
    fn chaves_ficam_num_arquivo_so_do_dono() {
        let a = std::env::temp_dir().join(format!("estante-chaves-{}.json", std::process::id()));
        Chaves { google: Some("g".into()), hardcover: None }.guardar(&a).unwrap();
        assert_eq!(Chaves::ler(&a).google.as_deref(), Some("g"));
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            assert_eq!(a.metadata().unwrap().permissions().mode() & 0o777, 0o600);
        }
    }

    #[tokio::test]
    async fn consulta_leva_o_token_e_o_corpo() {
        let (u, s) = servidor(b"HTTP/1.1 429 Muitas\r\nContent-Length: 2\r\nConnection: close\r\n\r\n{}");
        let r = pedir(&Client::builder().no_proxy().build().unwrap(), u, Some("{\"query\":1}".into()), Some("tok")).await.unwrap();
        assert_eq!((r.status, r.corpo.as_str()), (429, "{}"));
        let p = s.join().unwrap().to_lowercase();
        assert!(p.starts_with("post /x") && p.contains("authorization: bearer tok"));
    }

    #[tokio::test]
    async fn capa_vira_data_url_e_pagina_nao() {
        let c = Client::builder().no_proxy().build().unwrap();
        let (u, _s) = servidor(b"HTTP/1.1 200 OK\r\nContent-Type: image/jpeg\r\nContent-Length: 3\r\nConnection: close\r\n\r\n\x01\x02\x03");
        assert_eq!(imagem(&c, u).await.unwrap().as_deref(), Some("data:image/jpeg;base64,AQID"));
        let (u, _s) = servidor(b"HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: 3\r\nConnection: close\r\n\r\nabc");
        assert_eq!(imagem(&c, u).await.unwrap(), None);
    }
}
