import { useMemo, useState } from "react";
import { Capa } from "../components/CapaCard";
import { LivroDialog } from "../components/LivroDialog";
import { Topo } from "../components/Topo";
import { itensDe, salvarLeitura, useEstado } from "../data/store";
import type { Item } from "../domain/types";
import { aviso, festejar, fmt, hoje } from "../ui";

/** Livros fora da estante: os que você quer ler e os que abandonou. */
export function ListaPage({ aoAdicionar }: { aoAdicionar: () => void }) {
  const e = useEstado();
  const [aberto, setAberto] = useState<string | null>(null);
  const itens = useMemo(() => itensDe(e).sort((a, b) => b.leitura.criadoEm - a.leitura.criadoEm), [e]);
  const quero = itens.filter((i) => i.leitura.status === "quero_ler");
  const abandonados = itens.filter((i) => i.leitura.status === "abandonado");
  const atual = itens.find((i) => i.leitura.id === aberto);
  const paginas = quero.reduce((s, i) => s + i.livro.paginas, 0);

  async function comecar({ livro, leitura }: Item) {
    const retomando = leitura.status === "abandonado";
    await salvarLeitura({ ...leitura, status: "lendo", dataInicio: retomando ? (leitura.dataInicio ?? hoje()) : hoje(), paginaAtual: leitura.paginaAtual ?? 0 });
    festejar();
    aviso(`“${livro.titulo}” foi para a estante, em leitura.`);
  }

  const grade = (lista: Item[], acao: string) => (
    <ul className="grade">
      {lista.map((i) => (
        <li key={i.leitura.id}>
          <button type="button" className="grade-capa" aria-label={`Abrir ${i.livro.titulo}`} onClick={() => setAberto(i.leitura.id)}><Capa item={i} url={e.capas[i.livro.id]} /></button>
          <strong>{i.livro.titulo}</strong>
          <span>{i.livro.autor}</span>
          <span>{i.leitura.status === "abandonado" && i.leitura.paginaAtual ? `Parou na página ${fmt(i.leitura.paginaAtual)} de ${fmt(i.livro.paginas)}` : `${fmt(i.livro.paginas)} páginas`}</span>
          <button className="btn" type="button" onClick={() => comecar(i)}>{acao}</button>
        </li>
      ))}
    </ul>
  );

  return (
    <section className="view">
      <Topo titulo="Quero ler" sub={quero.length ? `${quero.length} ${quero.length === 1 ? "livro" : "livros"}, ${fmt(paginas)} páginas` : undefined} />
      {quero.length ? grade(quero, "Começar a ler") : (
        <div className="card empty">
          <h2>Nenhum livro na lista</h2>
          <p>Guarde aqui os próximos. Quando começar um, ele passa para a estante.</p>
          <button className="btn primary" type="button" onClick={aoAdicionar}>Adicionar livro</button>
        </div>
      )}
      {abandonados.length > 0 && <><h2 className="secao">Abandonados</h2>{grade(abandonados, "Retomar")}</>}
      {atual && <LivroDialog key={atual.leitura.id} item={atual} aoFechar={() => setAberto(null)} />}
    </section>
  );
}
