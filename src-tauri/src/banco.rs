//! Os livros ficam num arquivo SQLite. Cada linha guarda o registro em JSON, igual ao do backup;
//! a capa fica em coluna própria para não ser regravada a cada mudança.

use rusqlite::{params, Connection, OptionalExtension};
use serde::Deserialize;
use serde_json::{json, Map, Value};
use std::path::Path;

#[derive(Deserialize, Debug)]
#[serde(tag = "op", rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Op {
    Livro { id: String, dados: Value, capa: Option<String>, manter_capa: bool },
    RemoverLivro { id: String },
    Leitura { id: String, livro_id: String, dados: Value },
    RemoverLeitura { id: String },
    Meta { ano: i64, quantidade: i64 },
    RemoverMeta { ano: i64 },
    /** `preferencias`, `img:fundo` ou `img:avatar`. Sem valor, apaga. */
    Config { chave: String, valor: Option<Value> },
    Limpar,
}

const ESQUEMA: &str = "
CREATE TABLE IF NOT EXISTS livros   (id TEXT PRIMARY KEY, dados TEXT NOT NULL, capa TEXT);
CREATE TABLE IF NOT EXISTS leituras (id TEXT PRIMARY KEY, livro_id TEXT NOT NULL, dados TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS leituras_do_livro ON leituras (livro_id);
CREATE TABLE IF NOT EXISTS metas    (ano INTEGER PRIMARY KEY, quantidade INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS config   (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);
PRAGMA user_version = 1;
";

pub type Res<T> = Result<T, Box<dyn std::error::Error + Send + Sync>>;

pub fn abrir(arquivo: &Path) -> Res<Connection> {
    if let Some(pasta) = arquivo.parent() {
        std::fs::create_dir_all(pasta)?;
    }
    preparar(Connection::open(arquivo)?)
}

fn preparar(c: Connection) -> Res<Connection> {
    let versao: i64 = c.query_row("PRAGMA user_version", [], |r| r.get(0))?;
    if versao > 1 {
        return Err("os dados são de uma versão mais nova da Estante".into());
    }
    c.execute_batch(ESQUEMA)?;
    Ok(c)
}

/// Tudo ou nada: se uma operação falhar, nenhuma vale.
pub fn gravar(c: &mut Connection, ops: &[Op]) -> Res<()> {
    let t = c.transaction()?;
    for op in ops {
        match op {
            Op::Livro { id, dados, capa, manter_capa } => {
                t.execute(
                    "INSERT INTO livros (id, dados, capa) VALUES (?1, ?2, ?3)
                     ON CONFLICT (id) DO UPDATE SET dados = ?2, capa = CASE WHEN ?4 THEN capa ELSE ?3 END",
                    params![id, dados.to_string(), capa, manter_capa],
                )?;
            }
            Op::RemoverLivro { id } => {
                t.execute("DELETE FROM leituras WHERE livro_id = ?1", [id])?;
                t.execute("DELETE FROM livros WHERE id = ?1", [id])?;
            }
            Op::Leitura { id, livro_id, dados } => {
                t.execute("INSERT OR REPLACE INTO leituras (id, livro_id, dados) VALUES (?1, ?2, ?3)", params![id, livro_id, dados.to_string()])?;
            }
            Op::RemoverLeitura { id } => {
                t.execute("DELETE FROM leituras WHERE id = ?1", [id])?;
            }
            Op::Meta { ano, quantidade } => {
                t.execute("INSERT OR REPLACE INTO metas (ano, quantidade) VALUES (?1, ?2)", [ano, quantidade])?;
            }
            Op::RemoverMeta { ano } => {
                t.execute("DELETE FROM metas WHERE ano = ?1", [ano])?;
            }
            Op::Config { chave, valor: Some(v) } => {
                t.execute("INSERT OR REPLACE INTO config (chave, valor) VALUES (?1, ?2)", params![chave, v.to_string()])?;
            }
            Op::Config { chave, valor: None } => {
                t.execute("DELETE FROM config WHERE chave = ?1", [chave])?;
            }
            Op::Limpar => t.execute_batch("DELETE FROM leituras; DELETE FROM livros; DELETE FROM metas; DELETE FROM config;")?,
        }
    }
    t.commit()?;
    Ok(())
}

pub fn quantos_livros(c: &Connection) -> Res<i64> {
    Ok(c.query_row("SELECT count(*) FROM livros", [], |r| r.get(0))?)
}

/// Tudo o que está guardado, no mesmo formato do backup (`Backup` em src/data/repo.ts).
pub fn exportar(c: &Connection) -> Res<Value> {
    let mut livros = vec![];
    let mut q = c.prepare("SELECT dados, capa FROM livros ORDER BY rowid")?;
    for linha in q.query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, Option<String>>(1)?)))? {
        let (dados, capa) = linha?;
        let mut livro: Map<String, Value> = serde_json::from_str(&dados)?;
        if let Some(capa) = capa {
            livro.insert("capa".into(), capa.into());
        }
        livros.push(Value::Object(livro));
    }
    let mut leituras: Vec<Value> = vec![];
    let mut q = c.prepare("SELECT dados FROM leituras ORDER BY rowid")?;
    for linha in q.query_map([], |r| r.get::<_, String>(0))? {
        leituras.push(serde_json::from_str(&linha?)?);
    }
    let mut metas = vec![];
    let mut q = c.prepare("SELECT ano, quantidade FROM metas ORDER BY ano")?;
    for linha in q.query_map([], |r| Ok((r.get::<_, i64>(0)?, r.get::<_, i64>(1)?)))? {
        let (ano, quantidade) = linha?;
        metas.push(json!({ "ano": ano, "quantidade": quantidade }));
    }
    let config = |chave: &str| -> Res<Option<Value>> {
        let v: Option<String> = c.query_row("SELECT valor FROM config WHERE chave = ?1", [chave], |r| r.get(0)).optional()?;
        Ok(v.map(|v| serde_json::from_str(&v)).transpose()?)
    };
    let mut imagens = Map::new();
    for chave in ["fundo", "avatar"] {
        if let Some(v) = config(&format!("img:{chave}"))? {
            imagens.insert(chave.into(), v);
        }
    }
    Ok(json!({
        "versao": 1,
        "exportadoEm": chrono::Utc::now().timestamp_millis(),
        "livros": livros,
        "leituras": leituras,
        "metas": metas,
        "preferencias": config("preferencias")?.unwrap_or_else(|| json!({})),
        "imagens": imagens,
    }))
}

#[cfg(test)]
pub mod testes {
    use super::*;

    pub fn vazio() -> Connection {
        preparar(Connection::open_in_memory().unwrap()).unwrap()
    }
    pub fn ops(v: Value) -> Vec<Op> {
        serde_json::from_value(v).unwrap()
    }
    pub fn livro(id: &str) -> Value {
        json!({ "op": "livro", "id": id, "dados": { "id": id, "titulo": "São Bernardo" }, "capa": "data:image/jpeg;base64,AQID", "manterCapa": false })
    }

    #[test]
    fn guarda_e_devolve_tudo() {
        let mut c = vazio();
        gravar(&mut c, &ops(json!([
            livro("1"),
            { "op": "leitura", "id": "r1", "livroId": "1", "dados": { "id": "r1", "livroId": "1", "nota": 4.5 } },
            { "op": "meta", "ano": 2026, "quantidade": 20 },
            { "op": "config", "chave": "preferencias", "valor": { "nome": "João" } },
            { "op": "config", "chave": "img:avatar", "valor": "data:image/jpeg;base64,CQ==" },
        ]))).unwrap();
        let b = exportar(&c).unwrap();
        assert_eq!(b["livros"], json!([{ "id": "1", "titulo": "São Bernardo", "capa": "data:image/jpeg;base64,AQID" }]));
        assert_eq!(b["leituras"][0]["nota"], 4.5);
        assert_eq!(b["metas"], json!([{ "ano": 2026, "quantidade": 20 }]));
        assert_eq!(b["preferencias"]["nome"], "João");
        assert_eq!(b["imagens"], json!({ "avatar": "data:image/jpeg;base64,CQ==" }));
    }

    #[test]
    fn editar_sem_mexer_na_capa_mantem_a_capa() {
        let mut c = vazio();
        gravar(&mut c, &ops(json!([livro("1")]))).unwrap();
        gravar(&mut c, &ops(json!([{ "op": "livro", "id": "1", "dados": { "id": "1", "titulo": "Outro" }, "capa": null, "manterCapa": true }]))).unwrap();
        let b = exportar(&c).unwrap();
        assert_eq!(b["livros"][0]["titulo"], "Outro");
        assert_eq!(b["livros"][0]["capa"], "data:image/jpeg;base64,AQID");
    }

    #[test]
    fn remover_livro_leva_as_leituras_e_falha_desfaz_tudo() {
        let mut c = vazio();
        gravar(&mut c, &ops(json!([livro("1"), { "op": "leitura", "id": "r1", "livroId": "1", "dados": {} }, { "op": "removerLivro", "id": "1" }]))).unwrap();
        assert_eq!(exportar(&c).unwrap()["leituras"], json!([]));

        gravar(&mut c, &ops(json!([livro("2")]))).unwrap();
        c.execute_batch("CREATE TRIGGER falha BEFORE INSERT ON metas BEGIN SELECT RAISE(ABORT, 'x'); END;").unwrap();
        assert!(gravar(&mut c, &ops(json!([{ "op": "limpar" }, { "op": "meta", "ano": 1, "quantidade": 1 }]))).is_err());
        assert_eq!(quantos_livros(&c).unwrap(), 1);
    }
}
