//! Lado nativo da Estante. A janela (src/ em React) chama só os comandos daqui, por src/lib/nativo.ts.

mod banco;
mod copias;
mod rede;

use banco::{Op, Res};
use rede::{Chaves, Rede, Resposta};
use rusqlite::Connection;
use serde::Serialize;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Mutex, MutexGuard};
use std::time::Duration;
use tauri::{AppHandle, Manager, RunEvent, State};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

/// Espera a sequência de mudanças acabar antes de copiar.
const PAUSA: Duration = Duration::from_secs(3);

struct Estante {
    /// Sem conexão, o motivo: a janela mostra e nada é gravado.
    banco: Mutex<Result<Connection, String>>,
    copias: PathBuf,
    arquivo_chaves: PathBuf,
    chaves: Mutex<Chaves>,
    rede: Rede,
    /// Sobe a cada gravação; a cópia em dia tem o mesmo número.
    mudancas: AtomicU64,
    copiadas: AtomicU64,
    erro_da_copia: Mutex<Option<String>>,
}

fn travar<T>(m: &Mutex<T>) -> MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}
fn texto(e: impl std::fmt::Display) -> String {
    e.to_string()
}

impl Estante {
    fn com_banco<T>(&self, f: impl FnOnce(&mut Connection) -> Res<T>) -> Result<T, String> {
        match &mut *travar(&self.banco) {
            Ok(c) => f(c).map_err(texto),
            Err(e) => Err(e.clone()),
        }
    }
    /// Refaz a cópia do dia, se algo mudou desde a última.
    fn copiar(&self) {
        let r = self.com_banco(|c| {
            let agora = self.mudancas.load(Ordering::SeqCst);
            if agora != self.copiadas.load(Ordering::SeqCst) {
                copias::do_dia(c, &self.copias)?;
                self.copiadas.store(agora, Ordering::SeqCst);
            }
            Ok(())
        });
        *travar(&self.erro_da_copia) = r.err();
    }
}

fn agendar_copia(app: &AppHandle) {
    let app = app.clone();
    let minha = app.state::<Estante>().mudancas.load(Ordering::SeqCst);
    std::thread::spawn(move || {
        std::thread::sleep(PAUSA);
        let e = app.state::<Estante>();
        // Se algo mudou depois, quem copia é a mudança mais nova.
        if e.mudancas.load(Ordering::SeqCst) == minha {
            e.copiar();
        }
    });
}

#[tauri::command(async)]
fn abrir(e: State<'_, Estante>) -> Result<serde_json::Value, String> {
    e.com_banco(|c| banco::exportar(c))
}

#[tauri::command(async)]
fn gravar(app: AppHandle, e: State<'_, Estante>, ops: Vec<Op>) -> Result<(), String> {
    e.com_banco(|c| {
        if ops.iter().any(|o| matches!(o, Op::Limpar)) {
            copias::antes_de_apagar(c, &e.copias).map_err(|x| format!("não consegui guardar uma cópia antes, então nada foi apagado ({x})"))?;
        }
        banco::gravar(c, &ops)?;
        e.mudancas.fetch_add(1, Ordering::SeqCst);
        Ok(())
    })?;
    agendar_copia(&app);
    Ok(())
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Copia {
    pasta: String,
    ultima: Option<u64>,
    quantas: usize,
    erro: Option<String>,
}

#[tauri::command(async)]
fn situacao_da_copia(e: State<'_, Estante>) -> Copia {
    let (ultima, quantas) = copias::situacao(&e.copias);
    Copia { pasta: e.copias.display().to_string(), ultima, quantas, erro: travar(&e.erro_da_copia).clone() }
}

#[tauri::command(async)]
fn abrir_pasta_das_copias(app: AppHandle, e: State<'_, Estante>) -> Result<(), String> {
    std::fs::create_dir_all(&e.copias).map_err(texto)?;
    app.opener().open_path(e.copias.display().to_string(), None::<&str>).map_err(texto)
}

/// Só estas duas páginas: a janela não escolhe o endereço.
#[tauri::command(async)]
fn abrir_pagina(app: AppHandle, fonte: String) -> Result<(), String> {
    let url = match fonte.as_str() {
        "google" => "https://console.cloud.google.com/apis/library/books.googleapis.com",
        "hardcover" => "https://hardcover.app/account/api",
        _ => return Err("fonte desconhecida".into()),
    };
    app.opener().open_url(url, None::<&str>).map_err(texto)
}

/// Pergunta onde salvar. Devolve falso se a pessoa cancelar.
#[tauri::command(async)]
fn exportar(app: AppHandle, e: State<'_, Estante>, nome: String) -> Result<bool, String> {
    let mut janela = app.dialog().file().set_title("Salvar backup").set_file_name(nome).add_filter("Backup da Estante", &["json"]);
    if let Ok(p) = app.path().document_dir() {
        janela = janela.set_directory(p);
    }
    let Some(destino) = janela.blocking_save_file() else {
        return Ok(false);
    };
    let destino = destino.into_path().map_err(texto)?;
    let conteudo = e.com_banco(|c| Ok(serde_json::to_vec(&banco::exportar(c)?)?))?;
    copias::escrever(&destino, &conteudo).map_err(texto)?;
    Ok(true)
}

#[derive(Serialize)]
struct TemChaves {
    google: bool,
    hardcover: bool,
}

#[tauri::command]
fn tem_chaves(e: State<'_, Estante>) -> TemChaves {
    let c = travar(&e.chaves);
    TemChaves { google: c.google.is_some(), hardcover: c.hardcover.is_some() }
}

#[tauri::command(async)]
fn guardar_chave(e: State<'_, Estante>, fonte: String, valor: String) -> Result<TemChaves, String> {
    {
        let mut atual = travar(&e.chaves);
        let mut novas = atual.clone();
        let valor = rede::limpar_chave(&valor);
        match fonte.as_str() {
            "google" => novas.google = valor,
            "hardcover" => novas.hardcover = valor,
            _ => return Err("fonte desconhecida".into()),
        }
        novas.guardar(&e.arquivo_chaves).map_err(texto)?;
        *atual = novas;
    }
    Ok(tem_chaves(e))
}

#[tauri::command]
async fn consultar(e: State<'_, Estante>, url: String, corpo: Option<String>) -> Result<Resposta, String> {
    let chaves = travar(&e.chaves).clone();
    e.rede.consultar(&url, corpo, &chaves).await.map_err(texto)
}

#[tauri::command]
async fn baixar_capa(e: State<'_, Estante>, url: String) -> Result<Option<String>, String> {
    e.rede.capa(&url).await.map_err(texto)
}

pub fn rodar() {
    // Em parte das placas de vídeo no Linux, a janela abre em branco sem isto.
    #[cfg(target_os = "linux")]
    if std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none() {
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }

    tauri::Builder::default()
        // Uma janela só: duas gravariam por cima uma da outra.
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(j) = app.get_webview_window("main") {
                let _ = j.unminimize();
                let _ = j.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let p = app.path();
            let arquivo_chaves = p.app_config_dir()?.join("chaves.json");
            app.manage(Estante {
                banco: Mutex::new(banco::abrir(&p.app_data_dir()?.join("estante.db")).map_err(texto)),
                copias: p.document_dir().or_else(|_| p.home_dir())?.join("Estante"),
                chaves: Mutex::new(Chaves::ler(&arquivo_chaves)),
                arquivo_chaves,
                rede: Rede::nova().map_err(texto)?,
                // Começa diferente para conferir a cópia ao abrir, caso a última sessão tenha caído.
                mudancas: AtomicU64::new(1),
                copiadas: AtomicU64::new(0),
                erro_da_copia: Mutex::new(None),
            });
            agendar_copia(app.handle());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            abrir, gravar, situacao_da_copia, abrir_pasta_das_copias, abrir_pagina, exportar, tem_chaves, guardar_chave, consultar, baixar_capa
        ])
        .build(tauri::generate_context!())
        .expect("não foi possível abrir a Estante")
        .run(|app, ev| {
            if let RunEvent::Exit = ev {
                app.state::<Estante>().copiar();
            }
        });
}
