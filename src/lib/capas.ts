import type { Livro } from "../domain/types";
import { PROVEDORES, buscarEmTodas, type Obra } from "../providers";
import { capasDe, mesmaObra } from "../providers/merge";
import { corDaCapa, corPorTexto } from "./color";
import { baixarCapa } from "./image";

type DadosDoLivro = Pick<Livro, "titulo" | "autor" | "isbn">;

/** Capas candidatas para um livro já cadastrado: as da mesma edição primeiro, depois as da mesma obra. */
export async function procurarCapas(livro: DadosDoLivro, sinal?: AbortSignal): Promise<string[]> {
  const fontes = PROVEDORES.filter((p) => p.disponivel());
  const autor = livro.autor === "Autor desconhecido" ? "" : livro.autor.split(",")[0];
  const buscas = [livro.isbn, `${livro.titulo} ${autor}`.trim()].filter((q): q is string => !!q);
  const capas: string[] = [];
  for (const q of buscas) {
    let obras: Obra[] = [];
    await buscarEmTodas(q, fontes, (o) => { obras = o; }, sinal);
    for (const o of obras) {
      const exata = o.edicoes.find((e) => livro.isbn && e.isbn === livro.isbn);
      if (exata) capas.unshift(...exata.capas);
      if (exata || mesmaObra(o, livro)) capas.push(...capasDe(o, exata));
    }
  }
  return [...new Set(capas)].slice(0, 18);
}

/** Acha e baixa a primeira capa que servir. A cor da lombada só muda se era a automática. */
export async function completarCapa(livro: Livro): Promise<Livro | null> {
  const r = await baixarCapa((await procurarCapas(livro)).slice(0, 6));
  if (!r) return null;
  const automatica = [livro.isbn ?? "", `${livro.titulo}|${livro.autor}`].map(corPorTexto).includes(livro.corLombada);
  const cor = automatica ? await corDaCapa(r.blob) : null;
  return { ...livro, capa: r.blob, capaUrl: r.url, corLombada: cor ?? livro.corLombada };
}
