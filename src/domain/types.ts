import type { Arrumacao, Compra, GatoId } from "./loja";
import type { Sala } from "./sala";

export type Fonte = "google" | "openlibrary" | "hardcover" | "brasilapi" | "manual";

export type StatusLeitura = "quero_ler" | "lendo" | "lido" | "abandonado";

/** O que o livro é (uma edição específica). */
export interface Livro {
  id: string;
  titulo: string;
  autor: string;
  paginas: number;
  generos: string[];
  isbn?: string;
  editora?: string;
  ano?: number;
  idioma?: string;
  /** Capa guardada localmente (offline). Vem da edição escolhida. */
  capa?: Blob;
  /** De onde a capa veio. Usada para exibir se a imagem não pôde ser guardada. */
  capaUrl?: string;
  /** Cor da lombada extraída da capa. */
  corLombada: string;
  fonte: Fonte;
  idExterno?: string;
  criadoEm: number;
  atualizadoEm: number;
}

/** Cada vez que você lê um livro. */
export interface Leitura {
  id: string;
  livroId: string;
  status: StatusLeitura;
  dataInicio?: string; // YYYY-MM-DD
  dataFim?: string; // YYYY-MM-DD
  paginaAtual?: number;
  nota?: number; // 0,5 a 5, de meia em meia
  resenha?: string;
  criadoEm: number;
  atualizadoEm: number;
}

export interface Meta {
  ano: number;
  quantidade: number;
}

export type Tema = "sistema" | "claro" | "escuro";

export interface Preferencias {
  nome: string;
  icone: string;
  corAvatar: string;
  corFundo: string;
  corMadeira: string;
  escurecerFoto: number; // 0 a 85
  tema: Tema;
  gatos: boolean;
  /** Nomes que você deu aos gatos. */
  nomesDosGatos: Partial<Record<GatoId, string>>;
  /** O que foi comprado na loja e onde cada coisa está na sala. */
  compras: Compra[];
  /** Traças infinitas, para testar a loja. Guarda como a sala estava antes. */
  modoTeste: { lugares: Arrumacao; salas?: Record<number, Sala> } | null;
  lugares: Arrumacao;
  /** Ano a que `lugares` pertence, e como ficou a sala de cada ano que passou. Ver sala.ts. */
  anoDaSala: number | null;
  salas: Record<number, Sala>;
}

export const PREFERENCIAS_PADRAO: Preferencias = {
  nome: "Leitor",
  icone: "livro",
  corAvatar: "#1d7a6c",
  corFundo: "#24170d",
  corMadeira: "#6a4327",
  escurecerFoto: 35,
  tema: "sistema",
  gatos: true,
  nomesDosGatos: {},
  compras: [],
  modoTeste: null,
  lugares: {},
  anoDaSala: null,
  salas: {},
};

export const META_PADRAO = 24;

/** Livro + a leitura que o coloca na estante de um ano. */
export interface Item {
  livro: Livro;
  leitura: Leitura;
}

export const GENEROS = [
  "Ficção",
  "Fantasia",
  "Ficção científica",
  "Não ficção",
  "Biografia",
  "Clássicos",
  "Romance",
  "Poesia",
  "Outro",
] as const;
