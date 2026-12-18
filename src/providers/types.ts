import type { Fonte } from "../domain/types";

/** Uma edição como devolvida por UMA fonte, já no formato comum. */
export interface EdicaoBruta {
  titulo: string;
  autor: string;
  isbn?: string;
  editora?: string;
  ano?: number;
  paginas?: number;
  idioma?: string;
  formato?: string;
  categorias: string[];
  capaUrl?: string;
  fonte: Exclude<Fonte, "manual">;
  idExterno?: string;
}

export interface Provedor {
  id: Exclude<Fonte, "manual">;
  nome: string;
  /** Só responde a ISBN (BrasilAPI). */
  somenteIsbn?: boolean;
  /** Fica desligado até haver token. */
  disponivel(): boolean;
  buscar(consulta: string, sinal: AbortSignal): Promise<EdicaoBruta[]>;
}

export interface Edicao {
  isbn?: string;
  editora?: string;
  ano?: number;
  paginas?: number;
  idioma?: string;
  formato?: string;
  /** URLs candidatas de capa, da melhor fonte para a pior. */
  capas: string[];
  fontes: EdicaoBruta["fonte"][];
  idExterno?: string;
}

export interface Obra {
  chave: string;
  titulo: string;
  autor: string;
  categorias: string[];
  edicoes: Edicao[];
  fontes: EdicaoBruta["fonte"][];
}
