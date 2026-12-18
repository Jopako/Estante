import { useMemo, useState } from "react";
import { Capa } from "../components/CapaCard";
import { LivroDialog } from "../components/LivroDialog";
import { Estrelas } from "../components/Nota";
import { Topo } from "../components/Topo";
import { itensDe, useEstado } from "../data/store";
import { dataCurta } from "../ui";

type Ordem = "recentes" | "nota";

export function ResenhasPage() {
  const e = useEstado();
  const [ordem, setOrdem] = useState<Ordem>("recentes");
  const [soTexto, setSoTexto] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);
  const todos = useMemo(() => itensDe(e), [e]);
  const avaliados = useMemo(() => todos.filter((i) => i.leitura.resenha || i.leitura.nota), [todos]);
  const lista = useMemo(() => {
    const data = (i: (typeof todos)[number]) => i.leitura.dataFim ?? i.leitura.dataInicio ?? "";
    return avaliados
      .filter((i) => !soTexto || i.leitura.resenha)
      .sort((a, b) => (ordem === "nota" ? (b.leitura.nota ?? 0) - (a.leitura.nota ?? 0) : 0) || data(b).localeCompare(data(a)));
  }, [avaliados, ordem, soTexto]);
  const atual = todos.find((i) => i.leitura.id === aberto);
  const comTexto = avaliados.filter((i) => i.leitura.resenha).length;

  return (
    <section className="view">
      <Topo titulo="Resenhas" sub={avaliados.length ? `${comTexto} ${comTexto === 1 ? "resenha" : "resenhas"}, ${avaliados.length} ${avaliados.length === 1 ? "livro avaliado" : "livros avaliados"}` : undefined}>
        {avaliados.length > 1 && (
          <>
            <button className="chip" type="button" aria-pressed={soTexto} onClick={() => setSoTexto(!soTexto)}>Só com texto</button>
            <select className="yearsel" aria-label="Ordenar" value={ordem} onChange={(ev) => setOrdem(ev.target.value as Ordem)}>
              <option value="recentes">Mais recentes</option><option value="nota">Maior nota</option>
            </select>
          </>
        )}
      </Topo>
      {lista.length ? (
        <div className="resenhas">
          {lista.map((i) => (
            <article key={i.leitura.id}>
              <div className="resenha-capa"><Capa item={i} url={e.capas[i.livro.id]} mini /></div>
              <div>
                <h2>{i.livro.titulo}</h2>
                <p className="resenha-meta">{i.livro.autor}{i.leitura.dataFim ? `, lido em ${dataCurta(i.leitura.dataFim)}` : i.leitura.status === "lendo" ? ", em leitura" : i.leitura.status === "abandonado" ? ", abandonado" : ""}</p>
                {i.leitura.nota ? <Estrelas nota={i.leitura.nota} /> : null}
                {i.leitura.resenha && <p className="resenha-texto">{i.leitura.resenha}</p>}
                <button className="linkbtn" type="button" onClick={() => setAberto(i.leitura.id)}>{i.leitura.resenha ? "Editar" : "Escrever resenha"}</button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card empty">
          <h2>{avaliados.length ? "Nenhuma resenha escrita" : "Nada avaliado ainda"}</h2>
          <p>Abra um livro na estante para dar uma nota ou escrever o que achou.</p>
          <a className="btn primary" href="#estante">Ir para a estante</a>
        </div>
      )}
      {atual && <LivroDialog key={atual.leitura.id} item={atual} aoFechar={() => setAberto(null)} />}
    </section>
  );
}
