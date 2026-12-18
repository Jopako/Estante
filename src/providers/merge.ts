import { normalizar } from "../lib/genre";
import { isbn13 } from "./isbn";
import type { Edicao, EdicaoBruta, Obra } from "./types";

const DESCONHECIDO = "Autor desconhecido";

export function chaveTitulo(t: string): string {
  return normalizar(t.split(/[:(–—]| - /)[0]);
}

function chaveAutor(a: string): string {
  const primeiro = a.split(/,| e | and |&/)[0];
  const partes = normalizar(primeiro).split(" ").filter(Boolean);
  return partes[partes.length - 1] ?? "";
}

function chaveEdicao(e: EdicaoBruta): string {
  return isbn13(e.isbn) ?? `sem:${normalizar(e.titulo)}|${normalizar(e.editora)}|${e.ano ?? ""}`;
}

/**
 * Junta o que cada fonte devolveu:
 *  1. agrupa por obra (título sem subtítulo + sobrenome do primeiro autor);
 *  2. dentro da obra, junta edições com o mesmo ISBN-13 e soma as fontes;
 *  3. campos faltando numa fonte (páginas, ano) são completados pelas outras;
 *  4. edições de fonte sem autor entram na obra de mesmo título, se houver.
 *  5. vêm primeiro a edição do ISBN buscado, depois as em português, da mais nova para a mais antiga;
 */
export function juntar(brutos: EdicaoBruta[], isbnBuscado?: string): Obra[] {
  const obras = new Map<string, Obra & { _eds: Map<string, Edicao> }>();
  const orfas: EdicaoBruta[] = [];

  const garantir = (b: EdicaoBruta, chave: string) => {
    let o = obras.get(chave);
    if (!o) {
      o = { chave, titulo: b.titulo, autor: b.autor, categorias: [], edicoes: [], fontes: [], _eds: new Map() };
      obras.set(chave, o);
    }
    return o;
  };

  const adicionar = (o: Obra & { _eds: Map<string, Edicao> }, b: EdicaoBruta) => {
    for (const c of b.categorias) if (!o.categorias.includes(c)) o.categorias.push(c);
    if (!o.fontes.includes(b.fonte)) o.fontes.push(b.fonte);
    const k = chaveEdicao(b);
    let e = o._eds.get(k);
    if (!e) {
      e = { isbn: isbn13(b.isbn), capas: [], fontes: [] };
      o._eds.set(k, e);
    }
    e.editora ??= b.editora;
    e.ano ??= b.ano;
    e.paginas ??= b.paginas;
    e.idioma ??= b.idioma;
    e.formato ??= b.formato;
    e.idExterno ??= b.idExterno;
    if (b.capaUrl && !e.capas.includes(b.capaUrl)) e.capas.push(b.capaUrl);
    if (!e.fontes.includes(b.fonte)) e.fontes.push(b.fonte);
  };

  for (const b of brutos) {
    if (b.autor === DESCONHECIDO) {
      orfas.push(b);
      continue;
    }
    adicionar(garantir(b, `${chaveTitulo(b.titulo)}|${chaveAutor(b.autor)}`), b);
  }
  for (const b of orfas) {
    const t = chaveTitulo(b.titulo);
    const alvo = [...obras.values()].find((o) => o.chave.startsWith(`${t}|`));
    adicionar(alvo ?? garantir(b, `${t}|`), b);
  }

  const temIsbn = (o: Obra) => !!isbnBuscado && o.edicoes.some((e) => e.isbn === isbnBuscado);
  return [...obras.values()]
    .map(({ _eds, ...o }) => ({
      ...o,
      edicoes: [..._eds.values()].sort((a, b) => Number(b.isbn === isbnBuscado && !!b.isbn) - Number(a.isbn === isbnBuscado && !!a.isbn) || Number(b.idioma === "Português") - Number(a.idioma === "Português") || (b.ano ?? 0) - (a.ano ?? 0) || (b.paginas ? 1 : 0) - (a.paginas ? 1 : 0)),
    }))
    .sort((a, b) => Number(temIsbn(b)) - Number(temIsbn(a)) || b.fontes.length - a.fontes.length || b.edicoes.length - a.edicoes.length);
}

/** Capas para tentar, em ordem: as da edição, depois as de outras edições (em português antes). */
export function capasDe(obra: Obra, edicao?: Edicao | null): string[] {
  const outras = obra.edicoes.filter((e) => e !== edicao);
  const pt = outras.filter((e) => e.idioma === "Português");
  return [...new Set([...(edicao?.capas ?? []), ...pt.flatMap((e) => e.capas), ...outras.flatMap((e) => e.capas)])];
}

export function mesmaObra(obra: Obra, livro: { titulo: string; autor: string }): boolean {
  if (chaveTitulo(obra.titulo) !== chaveTitulo(livro.titulo)) return false;
  return [obra.autor, livro.autor].includes(DESCONHECIDO) || chaveAutor(obra.autor) === chaveAutor(livro.autor);
}
