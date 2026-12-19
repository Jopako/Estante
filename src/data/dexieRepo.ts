import Dexie, { type Table } from "dexie";
import type { Leitura, Livro, Meta, Preferencias } from "../domain/types";
import { blobParaDataUrl, dataUrlParaBlob } from "../lib/blob";
import type { Backup, BackupLivro, ImagemChave, Repositorio } from "./repo";

interface ConfigRow {
  chave: string;
  valor: unknown;
}

export class EstanteDB extends Dexie {
  livros!: Table<Livro, string>;
  leituras!: Table<Leitura, string>;
  metas!: Table<Meta, number>;
  config!: Table<ConfigRow, string>;

  constructor(nome = "estante") {
    super(nome);
    this.version(1).stores({
      livros: "id, titulo, autor, isbn",
      leituras: "id, livroId, status, dataFim",
      metas: "ano",
      config: "chave",
    });
  }
}

export function criarRepositorioDexie(db: EstanteDB = new EstanteDB()): Repositorio {
  return {
    livros: {
      listar: () => db.livros.toArray(),
      obter: (id) => db.livros.get(id),
      salvar: async (l) => {
        await db.livros.put(l);
      },
      remover: async (id) => {
        await db.transaction("rw", db.livros, db.leituras, async () => {
          await db.leituras.where("livroId").equals(id).delete();
          await db.livros.delete(id);
        });
      },
    },
    leituras: {
      listar: () => db.leituras.toArray(),
      salvar: async (l) => {
        await db.leituras.put(l);
      },
      remover: (id) => db.leituras.delete(id),
    },
    metas: {
      obter: (ano) => db.metas.get(ano),
      salvar: async (m) => {
        await db.metas.put(m);
      },
      remover: (ano) => db.metas.delete(ano),
    },
    config: {
      preferencias: async () => ((await db.config.get("preferencias"))?.valor as Partial<Preferencias>) ?? {},
      salvarPreferencias: async (p) => {
        const atual = ((await db.config.get("preferencias"))?.valor as Partial<Preferencias>) ?? {};
        await db.config.put({ chave: "preferencias", valor: { ...atual, ...p } });
      },
      imagem: async (chave) => (await db.config.get(`img:${chave}`))?.valor as Blob | undefined,
      salvarImagem: async (chave, blob) => {
        if (blob) await db.config.put({ chave: `img:${chave}`, valor: blob });
        else await db.config.delete(`img:${chave}`);
      },
    },
    async exportar(): Promise<Backup> {
      const livros: BackupLivro[] = [];
      for (const l of await db.livros.toArray()) {
        const { capa, ...resto } = l;
        livros.push({ ...resto, capa: capa ? await blobParaDataUrl(capa) : undefined });
      }
      const imagens: Backup["imagens"] = {};
      for (const k of ["fundo", "avatar"] as ImagemChave[]) {
        const b = (await db.config.get(`img:${k}`))?.valor as Blob | undefined;
        if (b) imagens[k] = await blobParaDataUrl(b);
      }
      return {
        versao: 1,
        exportadoEm: Date.now(),
        livros,
        leituras: await db.leituras.toArray(),
        metas: await db.metas.toArray(),
        preferencias: ((await db.config.get("preferencias"))?.valor as Partial<Preferencias>) ?? {},
        imagens,
      };
    },
    async importar(b: Backup) {
      if (b?.versao !== 1 || !Array.isArray(b.livros) || !Array.isArray(b.leituras)) {
        throw new Error("Arquivo de backup inválido.");
      }
      const livros: Livro[] = [];
      for (const l of b.livros) {
        const { capa, ...resto } = l;
        livros.push({ ...resto, capa: capa ? await dataUrlParaBlob(capa) : undefined });
      }
      const imgs: Array<[ImagemChave, Blob]> = [];
      for (const k of ["fundo", "avatar"] as ImagemChave[]) {
        const u = b.imagens?.[k];
        if (u) imgs.push([k, await dataUrlParaBlob(u)]);
      }
      await db.transaction("rw", [db.livros, db.leituras, db.metas, db.config], async () => {
        await Promise.all([db.livros.clear(), db.leituras.clear(), db.metas.clear(), db.config.clear()]);
        await db.livros.bulkPut(livros);
        await db.leituras.bulkPut(b.leituras);
        await db.metas.bulkPut(b.metas ?? []);
        await db.config.put({ chave: "preferencias", valor: b.preferencias ?? {} });
        for (const [k, blob] of imgs) await db.config.put({ chave: `img:${k}`, valor: blob });
      });
    },
    async apagarTudo() {
      await Promise.all([db.livros.clear(), db.leituras.clear(), db.metas.clear(), db.config.clear()]);
    },
  };
}
