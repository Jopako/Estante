import { useRef, useState } from "react";
import { ChavesDeBusca, CopiaAutomatica } from "../components/CartoesDoApp";
import { Cores } from "../components/Cores";
import { alternarModoTeste, apagarTudo, definirImagem, exportarBackup, importarBackup, metaDoAno, salvarLivro, salvarMeta, salvarPrefs, useEstado } from "../data/store";
import { exportarArquivo, NATIVO } from "../lib/nativo";
import { completarCapa } from "../lib/capas";
import { GLYPHS, Pix } from "../lib/pixel";
import { prepararFoto } from "../lib/image";
import { Topo } from "../components/Topo";
import { Avatar, aviso, hoje } from "../ui";

const CORES_AVATAR: [string, string][] = ["#1d7a6c", "#2f5fa8", "#7a3fa0", "#b3402f", "#c7862a", "#4a5560"].map((c) => [c, c]);

export function PerfilPage() {
  const e = useEstado();
  const foto = useRef<HTMLInputElement>(null);
  const backup = useRef<HTMLInputElement>(null);
  const [apagando, setApagando] = useState(false);
  /** Muda ao restaurar ou apagar, para os campos mostrarem os valores novos. */
  const [versao, setVersao] = useState(0);
  const semCapa = e.livros.filter((l) => !l.capa);
  const [progresso, setProgresso] = useState("");

  async function completarCapas() {
    let achadas = 0;
    for (const [i, livro] of semCapa.entries()) {
      setProgresso(`Procurando ${i + 1} de ${semCapa.length}…`);
      const novo = await completarCapa(livro).catch(() => null);
      if (novo) { await salvarLivro(novo); achadas++; }
    }
    setProgresso("");
    aviso(achadas ? `${achadas} ${achadas === 1 ? "capa encontrada" : "capas encontradas"}.` : "Nenhuma capa encontrada. Dá para enviar uma imagem em Editar dados do livro.");
  }

  const ano = new Date().getFullYear();

  /** Só ao sair do campo ou no Enter, para não gravar um número pela metade. */
  function guardarMeta(campo: HTMLInputElement) {
    const atual = metaDoAno(e, ano);
    const v = campo.value === "" ? null : Number(campo.value);
    if (campo.validity.badInput || (v !== null && !(Number.isInteger(v) && v >= 1 && v <= 500))) {
      campo.value = atual ? String(atual) : "";
      aviso("A meta precisa ser um número de 1 a 500.");
      return;
    }
    if (v === (atual ?? null)) return;
    void salvarMeta(ano, v).then(() => aviso(v ? `Meta de ${ano}: ${v} ${v === 1 ? "livro" : "livros"}.` : `${ano} ficou sem meta.`));
  }

  async function enviarFoto(file: File | undefined) {
    if (!file) return;
    try {
      await definirImagem("avatar", await prepararFoto(file, 256, 0.85, true));
    } catch {
      aviso("Não foi possível ler essa imagem. Tente um arquivo JPG ou PNG.");
    }
  }

  async function baixarBackup() {
    const nome = `estante-backup-${hoje()}.json`;
    if (NATIVO) {
      try {
        if (await exportarArquivo(nome)) aviso("Backup salvo.");
      } catch {
        aviso("Não consegui salvar nesse lugar. Tente outra pasta.");
      }
      return;
    }
    const b = await exportarBackup();
    const url = URL.createObjectURL(new Blob([JSON.stringify(b)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function lerBackup(file: File | undefined) {
    if (!file) return;
    try {
      await importarBackup(JSON.parse(await file.text()));
      setVersao((v) => v + 1);
      aviso("Backup restaurado.");
    } catch {
      aviso("Esse arquivo não parece ser um backup da Estante.");
    }
  }

  return (
    <section className="view">
      <Topo titulo="Perfil" sub="Seus dados ficam só neste computador" />
      <div className="stack">
        <div className="card">
          <div className="prow">
            <Avatar grande />
            <div className="field"><label htmlFor="nome">Nome</label><input key={versao} id="nome" type="text" maxLength={24} autoComplete="off" defaultValue={e.prefs.nome} onChange={(ev) => salvarPrefs({ nome: ev.target.value.trim() })} /></div>
          </div>
          <div className="row2" style={{ marginTop: 14 }}>
            <button className="btn" type="button" onClick={() => foto.current?.click()}>Enviar foto de perfil</button>
            <button className="btn" type="button" disabled={!e.avatarUrl} onClick={() => definirImagem("avatar", null)}>Remover foto</button>
            <input ref={foto} type="file" accept="image/*" hidden onChange={(ev) => { void enviarFoto(ev.target.files?.[0]); ev.target.value = ""; }} />
          </div>
        </div>
        <div className="card"><h3>Ícone</h3><p className="sub">Usado quando não há foto de perfil.</p>
          <div className="glyphs" role="group" aria-label="Ícone do perfil">
            {GLYPHS.map((k) => (
              <button key={k} className="gl" type="button" aria-label={`Ícone ${k}`} aria-pressed={e.prefs.icone === k} onClick={() => salvarPrefs({ icone: k })}><Pix nome={k} /></button>
            ))}
          </div>
        </div>
        <div className="card"><h3>Cor do ícone</h3><Cores opcoes={CORES_AVATAR} valor={e.prefs.corAvatar} aoEscolher={(c) => salvarPrefs({ corAvatar: c })} /></div>
        <div className="card"><div className="field"><label htmlFor="meta">Meta de livros em {ano}</label><input key={versao} id="meta" type="number" min={1} max={500} defaultValue={metaDoAno(e, ano)} placeholder="Sem meta" onBlur={(ev) => guardarMeta(ev.target)} onKeyDown={(ev) => { if (ev.key === "Enter") ev.currentTarget.blur(); }} /></div><p className="note">Deixe vazio para ficar sem meta.</p></div>
        {(semCapa.length > 0 || progresso) && (
          <div className="card">
            <h3>Capas</h3><p className="sub">{semCapa.length === 1 ? "1 livro está sem capa guardada." : `${semCapa.length} livros estão sem capa guardada.`}</p>
            <button className="btn" type="button" disabled={!!progresso} onClick={completarCapas}>{progresso || "Buscar capas que faltam"}</button>
          </div>
        )}
        <div className="card">
          <h3>Backup</h3><p className="sub">Um arquivo com livros, leituras, capas, fotos e preferências. Serve também para levar seus dados a outro computador.</p>
          <div className="row2">
            <button className="btn" type="button" onClick={baixarBackup}>Exportar backup</button>
            <button className="btn" type="button" onClick={() => backup.current?.click()}>Restaurar backup</button>
            <input ref={backup} type="file" accept="application/json,.json" hidden onChange={(ev) => { void lerBackup(ev.target.files?.[0]); ev.target.value = ""; }} />
          </div>
          <p className="note">Restaurar substitui tudo o que está aqui agora.</p>
          {NATIVO && <CopiaAutomatica />}
        </div>
        {NATIVO && <ChavesDeBusca />}
        {(import.meta.env.DEV || e.prefs.modoTeste) && (
          <div className="card"><h3>Modo de teste</h3><p className="sub">Traças infinitas para experimentar a loja. Ao desligar, o que você pegou no teste some e a sala volta a ser como era.</p>
            <label className="liga"><input type="checkbox" checked={!!e.prefs.modoTeste} onChange={() => void alternarModoTeste()} /> Traças infinitas</label>
          </div>
        )}
        <div>
          {apagando ? (
            <span className="row2"><span className="warn">Apagar todos os livros, fotos e preferências?</span><button className="btn danger" type="button" onClick={async () => { await apagarTudo(); setVersao((v) => v + 1); setApagando(false); aviso("Tudo foi apagado."); }}>Apagar</button><button className="btn" type="button" onClick={() => setApagando(false)}>Cancelar</button></span>
          ) : <button className="btn danger" type="button" onClick={() => setApagando(true)}>Apagar todos os dados</button>}
        </div>
      </div>
    </section>
  );
}
