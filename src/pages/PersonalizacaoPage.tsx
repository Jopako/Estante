import { useMemo, useRef } from "react";
import { Cores } from "../components/Cores";
import { Estante } from "../components/Estante";
import { definirImagem, itensDe, salvarPrefs, useEstado } from "../data/store";
import { Topo } from "../components/Topo";
import { PELAGENS, PREFERENCIAS_PADRAO, type Item, type Pelagem, type Tema } from "../domain/types";
import { prepararFoto } from "../lib/image";
import { ordenarParaEstante } from "../lib/shelf";
import { aviso } from "../ui";

const FUNDOS: [string, string][] = [["Nogueira", "#24170d"], ["Azul-petróleo", "#10262b"], ["Verde-musgo", "#1b2a1d"], ["Vinho", "#2c1218"], ["Grafite", "#1e1f22"], ["Linho", "#e4d9c4"]];
const MADEIRAS: [string, string][] = [["Nogueira", "#6a4327"], ["Carvalho", "#a47a4b"], ["Pinho", "#c9a26b"], ["Ébano", "#2a1d16"], ["Branco", "#d9d5cd"]];

const TEMAS: [Tema, string][] = [["claro", "Claro"], ["escuro", "Escuro"], ["sistema", "Igual ao sistema"]];

const AMOSTRA: Array<[string, number, string]> = [["Cinzas", 312, "#7a2e2e"], ["Marés", 528, "#1f4e6b"], ["Silêncio", 244, "#46504a"], ["Relógios", 389, "#b8862b"], ["Estação", 198, "#2f3f7a"], ["Âmbar", 640, "#a8571c"], ["Farol", 221, "#d9d2c3"], ["Vale", 168, "#6e3a58"]];
function amostra(): Item[] {
  return AMOSTRA.map(([titulo, paginas, cor], n) => ({
    livro: { id: `a${n}`, titulo, autor: "Exemplo", paginas, generos: ["Ficção"], corLombada: cor, fonte: "manual", criadoEm: n, atualizadoEm: n },
    leitura: { id: `r${n}`, livroId: `a${n}`, status: "lido", dataFim: `2026-01-${String(n + 1).padStart(2, "0")}`, criadoEm: n, atualizadoEm: n },
  }));
}

export function PersonalizacaoPage() {
  const e = useEstado();
  const arq = useRef<HTMLInputElement>(null);
  const previa = useMemo(() => {
    const reais = ordenarParaEstante(itensDe(e).filter((i) => i.leitura.status === "lido" || i.leitura.status === "lendo")).slice(0, 9);
    return reais.length >= 4 ? reais : amostra();
  }, [e]);

  async function enviar(file: File | undefined) {
    if (!file) return;
    try {
      await definirImagem("fundo", await prepararFoto(file, 1600, 0.8));
      aviso("Foto de fundo aplicada.");
    } catch {
      aviso("Não foi possível ler essa imagem. Tente um arquivo JPG ou PNG.");
    }
  }

  return (
    <section className="view">
      <Topo titulo="Decorar" sub="Luz da sala, gatos, cores e madeira" />
      <div className="stack">
        <div className="card preview"><h3>Prévia</h3><Estante itens={previa} escala={0.6} interativa={false} fotoFundo={!!e.fundoUrl} /></div>
        <div className="card"><h3>Luz da sala</h3><p className="sub">Tema claro ou escuro.</p>
          <div className="segmento" role="group" aria-label="Tema">
            {TEMAS.map(([t, nome]) => <button key={t} type="button" aria-pressed={e.prefs.tema === t} onClick={() => salvarPrefs({ tema: t })}>{nome}</button>)}
          </div>
        </div>
        <div className="card"><h3>Gatos</h3><p className="sub">Clique neles em cima da estante: um salta, o outro ronrona.</p>
          <label className="liga"><input type="checkbox" checked={e.prefs.gatos} onChange={(ev) => salvarPrefs({ gatos: ev.target.checked })} /> Mostrar os gatos</label>
          {e.prefs.gatos && <div className="form2" style={{ marginTop: 14 }}>
            {(["Gato sentado", "Gato que dorme"] as const).map((nome, i) => (
              <div className="field" key={nome}><label htmlFor={`gato${i}`}>{nome}</label>
                <select id={`gato${i}`} value={e.prefs.pelagens[i]} onChange={(ev) => {
                  const p: [Pelagem, Pelagem] = [...e.prefs.pelagens];
                  p[i] = ev.target.value as Pelagem;
                  void salvarPrefs({ pelagens: p });
                }}>{Object.entries(PELAGENS).map(([k, v]) => <option key={k} value={k}>{v.nome}</option>)}</select>
              </div>
            ))}
          </div>}
        </div>
        <div className="card"><h3>Fundo da estante</h3><p className="sub">A cor atrás dos livros.</p><Cores opcoes={FUNDOS} valor={e.prefs.corFundo} aoEscolher={(c) => salvarPrefs({ corFundo: c })} /></div>
        <div className="card">
          <h3>Foto de fundo</h3><p className="sub">Use uma foto sua atrás dos livros. Ela substitui a cor de fundo.</p>
          <div className="prow">
            <div className="photo-prev" role="img" aria-label="Foto de fundo atual" style={{ backgroundImage: e.fundoUrl ? `url(${e.fundoUrl})` : "none" }} />
            <div className="row2">
              <button className="btn" type="button" onClick={() => arq.current?.click()}>Enviar foto</button>
              <button className="btn" type="button" disabled={!e.fundoUrl} onClick={() => definirImagem("fundo", null)}>Remover foto</button>
              <input ref={arq} type="file" accept="image/*" hidden onChange={(ev) => { void enviar(ev.target.files?.[0]); ev.target.value = ""; }} />
            </div>
          </div>
          <div className="field" style={{ marginTop: 14 }}>
            <label htmlFor="escurecer">Escurecer a foto: {e.prefs.escurecerFoto}%</label>
            <input id="escurecer" type="range" min={0} max={85} step={5} disabled={!e.fundoUrl} value={e.prefs.escurecerFoto} onChange={(ev) => salvarPrefs({ escurecerFoto: Number(ev.target.value) })} />
          </div>
        </div>
        <div className="card"><h3>Madeira da moldura</h3><p className="sub">Laterais e prateleiras.</p><Cores opcoes={MADEIRAS} valor={e.prefs.corMadeira} aoEscolher={(c) => salvarPrefs({ corMadeira: c })} /></div>
        <div><button className="btn" type="button" onClick={async () => { await salvarPrefs({ corFundo: PREFERENCIAS_PADRAO.corFundo, corMadeira: PREFERENCIAS_PADRAO.corMadeira, escurecerFoto: PREFERENCIAS_PADRAO.escurecerFoto }); await definirImagem("fundo", null); }}>Restaurar cores originais</button></div>
      </div>
    </section>
  );
}
