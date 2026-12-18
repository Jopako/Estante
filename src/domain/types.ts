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
  nota?: number; // 1 a 5
  resenha?: string;
  criadoEm: number;
  atualizadoEm: number;
}

export interface Meta {
  ano: number;
  quantidade: number;
}

export type Tema = "sistema" | "claro" | "escuro";

/** Cores dos gatos em cima da estante. */
export const PELAGENS = {
  cinza: { nome: "Cinza", pelo: "#7d858c", listra: "#535a61", claro: "#dfe3e6", olho: "#e2c044" },
  laranja: { nome: "Laranja", pelo: "#d98a45", listra: "#a95d22", claro: "#f8e6cf", olho: "#a9c65a" },
  preto: { nome: "Preto", pelo: "#33313a", listra: "#1f1d25", claro: "#5a5763", olho: "#e8b93c" },
  siames: { nome: "Siamês", pelo: "#dccbb2", listra: "#6f5442", claro: "#f7efe2", olho: "#6fa9d6" },
} as const;
export type Pelagem = keyof typeof PELAGENS;

export interface Preferencias {
  nome: string;
  icone: string;
  corAvatar: string;
  corFundo: string;
  corMadeira: string;
  escurecerFoto: number; // 0 a 85
  tema: Tema;
  gatos: boolean;
  pelagens: [Pelagem, Pelagem];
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
  pelagens: ["cinza", "laranja"],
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
