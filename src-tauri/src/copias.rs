//! Cópia automática: um arquivo de backup por dia, numa pasta fácil de achar.
//! São iguais aos de "Exportar backup", então qualquer um pode ser restaurado no Perfil.

use crate::banco::{self, Res};
use rusqlite::Connection;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};

const DIARIA: &str = "estante-backup-";
const ANTES: &str = "estante-antes-de-apagar-";
/// Dias diferentes de uso que ficam guardados.
const DIAS: usize = 30;
const ANTES_GUARDADAS: usize = 10;

/// Escreve ao lado e só então troca: se a luz cair no meio, o arquivo anterior continua inteiro.
pub fn escrever(destino: &Path, conteudo: &[u8]) -> Res<()> {
    let mut nome = destino.file_name().ok_or("nome de arquivo vazio")?.to_os_string();
    nome.push(".parcial");
    let parcial = destino.with_file_name(nome);
    let mut f = fs::File::create(&parcial)?;
    f.write_all(conteudo)?;
    f.sync_all()?;
    drop(f);
    fs::rename(&parcial, destino)?;
    Ok(())
}

fn com_prefixo(pasta: &Path, prefixo: &str) -> Vec<PathBuf> {
    let mut v: Vec<PathBuf> = fs::read_dir(pasta)
        .into_iter()
        .flatten()
        .flatten()
        .map(|e| e.path())
        .filter(|p| p.file_name().and_then(|n| n.to_str()).is_some_and(|n| {
            // Só o que nós criamos: o resto do nome é data e hora, e mais nada.
            n.strip_prefix(prefixo).and_then(|r| r.strip_suffix(".json")).is_some_and(|r| r.len() >= 10 && r.chars().all(|c| c.is_ascii_digit() || c == '-'))
        }))
        .collect();
    v.sort();
    v
}

fn copiar(c: &Connection, pasta: &Path, prefixo: &str, quando: &str, guardar: usize) -> Res<bool> {
    // Uma estante vazia não pode tomar o lugar de uma cópia boa.
    if banco::quantos_livros(c)? == 0 {
        return Ok(false);
    }
    fs::create_dir_all(pasta)?;
    escrever(&pasta.join(format!("{prefixo}{quando}.json")), &serde_json::to_vec(&banco::exportar(c)?)?)?;
    let todas = com_prefixo(pasta, prefixo);
    for velha in &todas[..todas.len().saturating_sub(guardar)] {
        let _ = fs::remove_file(velha);
    }
    Ok(true)
}

/// A cópia do dia é refeita a cada mudança; as dos outros dias ficam como estavam.
pub fn do_dia(c: &Connection, pasta: &Path) -> Res<bool> {
    copiar(c, pasta, DIARIA, &chrono::Local::now().format("%Y-%m-%d").to_string(), DIAS)
}

/// Antes de apagar tudo ou de restaurar um backup por cima.
pub fn antes_de_apagar(c: &Connection, pasta: &Path) -> Res<bool> {
    copiar(c, pasta, ANTES, &chrono::Local::now().format("%Y-%m-%d-%H%M%S").to_string(), ANTES_GUARDADAS)
}

/// Quando a última cópia foi gravada (ms) e quantas existem.
pub fn situacao(pasta: &Path) -> (Option<u64>, usize) {
    let v = com_prefixo(pasta, DIARIA);
    let ultima = v.last().and_then(|p| p.metadata().ok()?.modified().ok()?.duration_since(std::time::UNIX_EPOCH).ok()).map(|d| d.as_millis() as u64);
    (ultima, v.len())
}

#[cfg(test)]
mod testes {
    use super::*;
    use crate::banco::testes::{livro, ops, vazio};
    use serde_json::{json, Value};

    fn pasta(nome: &str) -> PathBuf {
        let p = std::env::temp_dir().join(format!("estante-teste-{}-{nome}", std::process::id()));
        fs::create_dir_all(&p).unwrap();
        p
    }

    #[test]
    fn estante_vazia_nao_substitui_a_copia() {
        let p = pasta("vazia");
        let mut c = vazio();
        banco::gravar(&mut c, &ops(json!([livro("1")]))).unwrap();
        assert!(do_dia(&c, &p).unwrap());
        banco::gravar(&mut c, &ops(json!([{ "op": "limpar" }]))).unwrap();
        assert!(!do_dia(&c, &p).unwrap());
        let v: Value = serde_json::from_slice(&fs::read(&com_prefixo(&p, DIARIA)[0]).unwrap()).unwrap();
        assert_eq!(v["versao"], 1);
        assert_eq!(v["livros"].as_array().unwrap().len(), 1);
    }

    #[test]
    fn guarda_so_as_ultimas_e_nao_toca_em_arquivo_alheio() {
        let p = pasta("limpeza");
        for d in 1..=28 {
            fs::write(p.join(format!("{DIARIA}2020-01-{d:02}.json")), "x").unwrap();
            fs::write(p.join(format!("{DIARIA}2020-02-{d:02}.json")), "x").unwrap();
        }
        fs::write(p.join("estante-backup-importante.json"), "meu").unwrap();
        fs::write(p.join(format!("{ANTES}2020-01-01-101010.json")), "x").unwrap();
        let mut c = vazio();
        banco::gravar(&mut c, &ops(json!([livro("1")]))).unwrap();
        do_dia(&c, &p).unwrap();
        assert_eq!(situacao(&p).1, DIAS);
        assert!(p.join("estante-backup-importante.json").exists());
        assert!(p.join(format!("{ANTES}2020-01-01-101010.json")).exists());
        assert!(!p.join(format!("{DIARIA}2020-01-01.json")).exists());
        assert!(p.join(format!("{DIARIA}2020-02-28.json")).exists());
    }
}
