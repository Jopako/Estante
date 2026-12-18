import type { Item } from "../domain/types";

export function anoDe(data?: string): number | undefined {
  const a = data ? parseInt(data.slice(0, 4), 10) : NaN;
  return Number.isFinite(a) ? a : undefined;
}

export function mesDe(data?: string): number | undefined {
  const m = data ? parseInt(data.slice(5, 7), 10) : NaN;
  return m >= 1 && m <= 12 ? m : undefined;
}

/**
 * Um livro está na estante do ano se foi lido (dataFim) naquele ano, ou se está em andamento:
 * aí aparece do ano em que começou até o atual. Sem data de início, vale só o ano atual.
 */
export function noAno(item: Item, ano: number, anoAtual = new Date().getFullYear()): boolean {
  const { status, dataFim, dataInicio } = item.leitura;
  if (status === "lido") return anoDe(dataFim) === ano;
  if (status === "lendo") return (anoDe(dataInicio) ?? anoAtual) <= ano && ano <= anoAtual;
  return false;
}

export function anosComLeitura(itens: Item[], anoAtual = new Date().getFullYear()): number[] {
  const s = new Set<number>([anoAtual]);
  for (const i of itens) {
    const { status, dataFim, dataInicio } = i.leitura;
    const a = status === "lido" ? anoDe(dataFim) : status === "lendo" ? anoDe(dataInicio) : undefined;
    if (a) s.add(a);
  }
  return [...s].sort((a, b) => b - a);
}

export interface Contagem {
  chave: string;
  livros: number;
  paginas: number;
}

export interface Estatisticas {
  livros: number;
  paginas: number;
  mediaPaginas: number;
  maisLongo?: Item;
  maisCurto?: Item;
  notaMedia?: number;
  generos: Contagem[];
  autores: Contagem[];
  porMes: number[]; // 12 posições
}

function contar(itens: Item[], chave: (i: Item) => string[]): Contagem[] {
  const m = new Map<string, Contagem>();
  for (const i of itens) {
    for (const k of chave(i)) {
      const c = m.get(k) ?? { chave: k, livros: 0, paginas: 0 };
      c.livros++;
      c.paginas += i.livro.paginas;
      m.set(k, c);
    }
  }
  // Empate em número de livros: vence quem tem mais páginas lidas.
  return [...m.values()].sort((a, b) => b.livros - a.livros || b.paginas - a.paginas || a.chave.localeCompare(b.chave));
}

export function calcular(itens: Item[], ano: number): Estatisticas {
  const lidos = itens.filter((i) => i.leitura.status === "lido" && anoDe(i.leitura.dataFim) === ano);
  const paginas = lidos.reduce((s, i) => s + i.livro.paginas, 0);
  const porPag = [...lidos].sort((a, b) => b.livro.paginas - a.livro.paginas);
  const notas = lidos.map((i) => i.leitura.nota).filter((n): n is number => !!n);
  const porMes = Array.from({ length: 12 }, () => 0);
  for (const i of lidos) {
    const m = mesDe(i.leitura.dataFim);
    if (m) porMes[m - 1]++;
  }
  return {
    livros: lidos.length,
    paginas,
    mediaPaginas: lidos.length ? Math.round(paginas / lidos.length) : 0,
    maisLongo: porPag[0],
    maisCurto: porPag[porPag.length - 1],
    notaMedia: notas.length ? notas.reduce((s, n) => s + n, 0) / notas.length : undefined,
    generos: contar(lidos, (i) => (i.livro.generos.length ? [i.livro.generos[0]] : ["Outro"])),
    autores: contar(lidos, (i) => [i.livro.autor]),
    porMes,
  };
}
