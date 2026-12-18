import type { Item } from "../domain/types";

export const larguraLombada = (paginas: number) => Math.max(24, Math.min(70, Math.round(paginas / 9)));
/** Limitada para um livro enorme não atravessar a prateleira de cima. */
export const alturaLombada = (paginas: number) => Math.min(284, Math.round(150 + paginas * 0.17));
/** A arte usa blocos de 3 px: tudo na estante é múltiplo disso, para os pixels ficarem alinhados. */
export const PX = 3;
export const naGrade = (n: number) => Math.round(n / PX) * PX;

export function larguraNaLinha(item: Item, escala: number): number {
  return naGrade(larguraLombada(item.livro.paginas) * escala) + PX;
}

/** Quebra os livros em prateleiras que cabem na largura disponível. */
export function dividirLinhas(itens: Item[], largura: number, escala = 1): Item[][] {
  const linhas: Item[][] = [[]];
  let usado = 0;
  for (const it of itens) {
    const w = larguraNaLinha(it, escala);
    if (usado + w > largura && linhas[linhas.length - 1].length) {
      linhas.push([]);
      usado = 0;
    }
    linhas[linhas.length - 1].push(it);
    usado += w;
  }
  return linhas;
}

/** Ordem na estante: lidos por data de término, depois os em andamento. */
export function ordenarParaEstante(itens: Item[]): Item[] {
  const chave = (i: Item) => (i.leitura.status === "lido" ? (i.leitura.dataFim ?? "") : "9999-" + (i.leitura.dataInicio ?? ""));
  return [...itens].sort((a, b) => chave(a).localeCompare(chave(b)) || a.livro.criadoEm - b.livro.criadoEm);
}

export const ALTURA_PRANCHA = 18;
export const ALTURA_CORNIJA = 18;
/** Parte de baixo do móvel, que fica atrás da roda do menu. */
export const ALTURA_ARMARIO = 132;

/** Altura reservada a cada prateleira, sem a prancha, para livros na escala dada. */
const alturaDaLinha = (escala: number) => naGrade(300 * escala);

/** Largura que um objeto ocupa ao lado dos livros. */
export const LARGURA_OBJETO = 132;
/** Espaço que sobra no fim da última prateleira. */
export const sobraNoFim = (linhas: Item[][], largura: number, escala: number) =>
  largura - linhas[linhas.length - 1].reduce((s, i) => s + larguraNaLinha(i, escala), 0);

/**
 * A estante cresce com os livros: usa só as prateleiras de que precisa, começando por uma.
 * Os livros ficam no maior tamanho em que tudo cabe na janela. Se nem no menor couber,
 * para de encolher e a página rola. Com `objeto`, guarda lugar para ele no fim da última prateleira.
 */
export function ajustar(itens: Item[], altura: number, largura: number, objeto = false): { escala: number; linhas: Item[][]; alturaLinha: number } {
  const dividir = (escala: number) => {
    const linhas = dividirLinhas(itens, largura, escala);
    if (objeto && sobraNoFim(linhas, largura, escala) < LARGURA_OBJETO) linhas.push([]);
    return linhas;
  };
  const maior = largura < 600 ? 0.85 : 1.05;
  for (let escala = maior; escala >= 0.7; escala -= 0.05) {
    const linhas = dividir(escala);
    const alturaLinha = alturaDaLinha(escala);
    if (linhas.length * (alturaLinha + ALTURA_PRANCHA) + ALTURA_ARMARIO <= altura) return { escala, linhas, alturaLinha };
  }
  const escala = 0.85;
  return { escala, linhas: dividir(escala), alturaLinha: alturaDaLinha(escala) };
}

/** Número fixo por livro, para sortear detalhes que não mudam a cada visita. */
export function semente(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}
/** Desenho da lombada (0 a 3). */
export const variante = (id: string) => semente(id) % 4;
