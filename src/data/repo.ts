import type { Leitura, Livro, Meta, Preferencias } from "../domain/types";

/**
 * Interface de acesso a dados. A interface do app só conhece isto.
 * Hoje a implementação é Dexie (IndexedDB). Para o desktop com Tauri, escreva
 * outra implementação (SQLite) e troque em `data/index.ts`. A tela não muda.
 */
export interface Repositorio {
  livros: {
    listar(): Promise<Livro[]>;
    obter(id: string): Promise<Livro | undefined>;
    salvar(livro: Livro): Promise<void>;
    remover(id: string): Promise<void>;
  };
  leituras: {
    listar(): Promise<Leitura[]>;
    salvar(leitura: Leitura): Promise<void>;
    remover(id: string): Promise<void>;
  };
  metas: {
    obter(ano: number): Promise<Meta | undefined>;
    salvar(meta: Meta): Promise<void>;
    remover(ano: number): Promise<void>;
  };
  config: {
    preferencias(): Promise<Partial<Preferencias>>;
    salvarPreferencias(p: Partial<Preferencias>): Promise<void>;
    imagem(chave: ImagemChave): Promise<Blob | undefined>;
    salvarImagem(chave: ImagemChave, blob: Blob | null): Promise<void>;
  };
  /** Tudo, para backup e migração entre implementações. */
  exportar(): Promise<Backup>;
  importar(backup: Backup): Promise<void>;
  apagarTudo(): Promise<void>;
}

export type ImagemChave = "fundo" | "avatar";

export interface BackupLivro extends Omit<Livro, "capa"> {
  /** Capa em data URL (JSON não carrega Blob). */
  capa?: string;
}

export interface Backup {
  versao: 1;
  exportadoEm: number;
  livros: BackupLivro[];
  leituras: Leitura[];
  metas: Meta[];
  preferencias: Partial<Preferencias>;
  imagens: Partial<Record<ImagemChave, string>>;
}
