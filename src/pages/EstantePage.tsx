import { useEffect, useMemo, useRef, useState } from "react";
import { CapaCard } from "../components/CapaCard";
import { Estante } from "../components/Estante";
import { Gatos } from "../components/Gatos";
import { LivroDialog } from "../components/LivroDialog";
import { Lugar } from "../components/Loja";
import { Topo } from "../components/Topo";
import { itensDe, salaAtual, useEstado } from "../data/store";
import { META_PADRAO, PREFERENCIAS_PADRAO, type Item } from "../domain/types";
import { Enfeite } from "../lib/loja";
import { Pix } from "../lib/pixel";
import { ordenarParaEstante } from "../lib/shelf";
import { anosComLeitura, noAno } from "../lib/stats";
import { abrirLoja } from "../ui";

export function EstantePage({ aoAdicionar }: { aoAdicionar: () => void }) {
  const e = useEstado();
  const todos = useMemo(() => itensDe(e), [e]);
  const anos = useMemo(() => anosComLeitura(todos), [todos]);
  const anoAtual = new Date().getFullYear();
  const { ano } = e;
  const [genero, setGenero] = useState<string | null>(null);
  const [filtro, setFiltro] = useState(false);
  const [passando, setPassando] = useState<{ item: Item; el: HTMLElement } | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const painel = useRef<HTMLDivElement>(null);

  const doAno = useMemo(() => ordenarParaEstante(todos.filter((i) => noAno(i, ano))), [todos, ano]);
  const generos = useMemo(() => [...new Set(doAno.map((i) => i.livro.generos[0] ?? "Outro"))].sort((a, b) => a.localeCompare(b)), [doAno]);
  const lidos = doAno.filter((i) => i.leitura.status === "lido").length;
  const lendo = doAno.length - lidos;
  const abertoAtual = aberto ? todos.find((i) => i.leitura.id === aberto) : undefined;

  useEffect(() => { setGenero(null); setFiltro(false); setPassando(null); window.scrollTo(0, 0); }, [ano]);

  useEffect(() => {
    if (!filtro) return;
    const fora = (ev: PointerEvent) => { if (!painel.current?.contains(ev.target as Node)) setFiltro(false); };
    const esc = (ev: KeyboardEvent) => { if (ev.key === "Escape") setFiltro(false); };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", fora); document.removeEventListener("keydown", esc); };
  }, [filtro]);

  useEffect(() => {
    const some = () => setPassando(null);
    window.addEventListener("scroll", some, { passive: true });
    return () => window.removeEventListener("scroll", some);
  }, []);

  const { lugares } = salaAtual(e);
  const meta = e.metas.find((m) => m.ano === ano)?.quantidade ?? (ano === anoAtual ? META_PADRAO : undefined);
  const nome = e.prefs.nome === PREFERENCIAS_PADRAO.nome ? "" : e.prefs.nome;
  // O gênero filtrado pode sumir quando o livro é editado ou removido.
  const ativo = genero && generos.includes(genero) ? genero : null;

  return (
    <section className={"sala" + (e.prefs.gatos ? " com-gatos" : "") + (lugares.teto ? " com-teto" : "")}>
      <Topo titulo={nome ? `Estante ${ano} de ${nome}` : `Estante ${ano}`} anos={{ ano, de: Math.min(...anos) - 1, ate: Math.max(...anos) }} sub={`${meta ? `${lidos} de ${meta} lidos` : `${lidos} ${lidos === 1 ? "lido" : "lidos"}`}${lendo ? `, ${lendo} em andamento` : ""}`}>
        {generos.length > 1 && (
          <div className="fwrap" ref={painel}>
            <button className={"btn ghost" + (ativo ? " on" : "")} type="button" aria-expanded={filtro} onClick={() => setFiltro(!filtro)}>
              <Pix nome="filtrar" />{ativo ?? "Filtrar"}
            </button>
            {filtro && (
              <div className="fpanel">
                {[null, ...generos].map((g) => (
                  <button key={g ?? "todos"} className="chip" type="button" aria-pressed={ativo === g} onClick={() => { setGenero(g); setFiltro(false); }}>{g ?? "Todos"}</button>
                ))}
              </div>
            )}
          </div>
        )}
      </Topo>

      {(["parede-esq", "parede-esq-2", "parede-dir", "parede-dir-2", "teto"] as const).map((id) => <Lugar key={id} id={id} />)}
      <Estante
        preencher
        itens={doAno}
        filtroGenero={ativo}
        fotoFundo={!!e.fundoUrl}
        led={lugares.led}
        noFim={{ cheio: !!lugares.prateleira, conteudo: <Lugar id="prateleira" /> }}
        aoAbrirLoja={() => abrirLoja()}
        emCima={<>
          {e.prefs.gatos && <Gatos lugares={lugares} nomes={e.prefs.nomesDosGatos} />}
          <Lugar id="topo-esq" />
          <Lugar id="topo" />
          {lugares.enfeite && <Enfeite item={lugares.enfeite} />}
          <Lugar id="enfeite" />
          <Lugar id="led" />
        </>}
        aoPassar={(item, el) => setPassando(item && el ? { item, el } : null)}
        aoEscolher={(i) => { setPassando(null); setAberto(i.leitura.id); }}
      >
        {!doAno.length && (
          <>
            <h2>Nenhum livro em {ano}</h2>
            <p>{ano < anoAtual ? `Lembra do que leu nesse ano? Adicione, e a data de término já vem em ${ano}.` : "Busque pelo título ou pelo ISBN e o livro aparece aqui."}</p>
            <button className="btn primary" type="button" onClick={aoAdicionar}>Adicionar livro</button>
          </>
        )}
      </Estante>

      {passando && <CapaCard item={passando.item} alvo={passando.el} url={e.capas[passando.item.livro.id]} />}
      {abertoAtual && <LivroDialog key={abertoAtual.leitura.id} item={abertoAtual} aoFechar={() => setAberto(null)} />}
    </section>
  );
}
