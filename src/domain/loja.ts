import type { Item } from "./types";

/*
 * A loja da lagartixa. A moeda são as traças: cada leitura terminada rende 1 traça a cada 5 páginas.
 * Para vender algo novo: some uma entrada em ITENS e o desenho dele em lib/loja.tsx.
 */

export type Tipo = "parede" | "topo" | "papel" | "gato";

/** Espaços da sala. Começam vazios; cada um aceita um tipo de item. */
export const LUGARES = {
  "parede-esq": { tipo: "parede", nome: "Parede esquerda" },
  "parede-dir": { tipo: "parede", nome: "Parede direita" },
  topo: { tipo: "topo", nome: "Em cima da estante" },
  papel: { tipo: "papel", nome: "Parede da sala" },
  "gato-cinza": { tipo: "gato", nome: "Gato cinza" },
  "gato-tricolor": { tipo: "gato", nome: "Gata tricolor" },
  "gato-siames": { tipo: "gato", nome: "Siamês" },
} as const satisfies Record<string, { tipo: Tipo; nome: string }>;
export type LugarId = keyof typeof LUGARES;

/** Os três gatos da casa. */
export const GATOS_DA_CASA = { siames: "Siamês", cinza: "Cinza", tricolor: "Tricolor" } as const;
export type GatoId = keyof typeof GATOS_DA_CASA;

export const ITENS = {
  planta: { nome: "Jiboia no vaso", tipo: "topo", preco: 40, descricao: "Fica em cima da estante, perto dos gatos." },
  quadro: { nome: "Quadro do pôr do sol", tipo: "parede", preco: 60, descricao: "Para uma das paredes ao lado da estante." },
  laco: { nome: "Laço vermelho", tipo: "gato", preco: 80, descricao: "Um dos gatos usa. Os outros fingem que não ligam." },
  ceu: { nome: "Papel de parede Céu", tipo: "papel", preco: 120, descricao: "Luas e estrelas em todas as telas." },
} as const satisfies Record<string, { nome: string; tipo: Tipo; preco: number; descricao: string }>;
export type ItemId = keyof typeof ITENS;

export interface Compra {
  item: ItemId;
  /** Preço pago. Guardado para o saldo não mudar se a loja mudar os preços. */
  preco: number;
  em: number;
}
export type Arrumacao = Partial<Record<LugarId, ItemId>>;

export const PAGINAS_POR_TRACA = 5;
export const tracasDe = (paginas: number) => Math.max(1, Math.floor(paginas / PAGINAS_POR_TRACA));

/** O ganho é sempre recalculado das leituras terminadas (reler conta de novo); só as compras são guardadas. */
export function carteira(itens: Item[], compras: Compra[]): { ganhas: number; gastas: number; saldo: number } {
  const ganhas = itens.reduce((s, i) => s + (i.leitura.status === "lido" ? tracasDe(i.livro.paginas) : 0), 0);
  const gastas = compras.reduce((s, c) => s + c.preco, 0);
  // Remover um livro depois de gastar não deixa dívida à mostra, mas as próximas traças a cobrem.
  return { ganhas, gastas, saldo: Math.max(0, ganhas - gastas) };
}

/** Os gatos mudaram: passa o que estava nos dois antigos para os atuais e descarta lugares que não existem mais. */
export function atualizarLugares(a: Record<string, ItemId | undefined>): Arrumacao {
  const nova: Arrumacao = {};
  for (const [l, item] of Object.entries(a)) {
    const atual = l === "gato-sentado" ? "gato-cinza" : l === "gato-deitado" ? "gato-siames" : l;
    if (item && item in ITENS && atual in LUGARES) nova[atual as LugarId] = item;
  }
  return nova;
}

export const lugaresPara = (item: ItemId): LugarId[] => (Object.keys(LUGARES) as LugarId[]).filter((l) => LUGARES[l].tipo === ITENS[item].tipo);
export const ondeEsta = (item: ItemId, a: Arrumacao): LugarId | undefined => (Object.keys(a) as LugarId[]).find((l) => a[l] === item);

/** Põe o item num lugar (tirando-o de onde estava), ou guarda se `lugar` for nulo. */
export function arrumar(a: Arrumacao, item: ItemId, lugar: LugarId | null): Arrumacao {
  const nova = { ...a };
  const antes = ondeEsta(item, nova);
  if (antes) delete nova[antes];
  if (lugar && LUGARES[lugar].tipo === ITENS[item].tipo) nova[lugar] = item;
  return nova;
}
