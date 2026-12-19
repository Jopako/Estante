import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { criarRepositorioDexie, EstanteDB } from "./dexieRepo";
import type { Leitura, Livro } from "../domain/types";

const livro = (id: string, capa?: Blob): Livro => ({ id, titulo: `T${id}`, autor: "A", paginas: 100, generos: ["Ficção"], capa, corLombada: "#336699", fonte: "manual", criadoEm: 1, atualizadoEm: 1 });
const leitura = (id: string, livroId: string): Leitura => ({ id, livroId, status: "lido", dataFim: "2026-02-03", criadoEm: 1, atualizadoEm: 1 });

let n = 0;
let repo: ReturnType<typeof criarRepositorioDexie>;
beforeEach(() => { repo = criarRepositorioDexie(new EstanteDB(`teste-${n++}`)); });

describe("repositório Dexie", () => {
  it("salva e lista livros e leituras", async () => {
    await repo.livros.salvar(livro("1"));
    await repo.leituras.salvar(leitura("r1", "1"));
    expect(await repo.livros.listar()).toHaveLength(1);
    expect((await repo.leituras.listar())[0].dataFim).toBe("2026-02-03");
  });

  it("remover livro apaga as leituras dele", async () => {
    await repo.livros.salvar(livro("1"));
    await repo.livros.salvar(livro("2"));
    await repo.leituras.salvar(leitura("r1", "1"));
    await repo.leituras.salvar(leitura("r2", "2"));
    await repo.livros.remover("1");
    expect((await repo.leituras.listar()).map((l) => l.id)).toEqual(["r2"]);
  });

  it("preferências são mescladas, não substituídas", async () => {
    await repo.config.salvarPreferencias({ nome: "Ana" });
    await repo.config.salvarPreferencias({ corFundo: "#000000" });
    expect(await repo.config.preferencias()).toEqual({ nome: "Ana", corFundo: "#000000" });
  });

  it("remover a meta de um ano não mexe na dos outros", async () => {
    await repo.metas.salvar({ ano: 2025, quantidade: 10 });
    await repo.metas.salvar({ ano: 2026, quantidade: 30 });
    await repo.metas.remover(2026);
    expect(await repo.metas.obter(2026)).toBeUndefined();
    expect((await repo.metas.obter(2025))?.quantidade).toBe(10);
  });

  it("backup exporta e importa capas, imagens, metas e preferências", async () => {
    const capa = new Blob([new Uint8Array([1, 2, 3, 4, 5])], { type: "image/jpeg" });
    await repo.livros.salvar(livro("1", capa));
    await repo.leituras.salvar(leitura("r1", "1"));
    await repo.metas.salvar({ ano: 2026, quantidade: 30 });
    await repo.config.salvarPreferencias({ nome: "Ana" });
    await repo.config.salvarImagem("fundo", new Blob([new Uint8Array([9, 9])], { type: "image/jpeg" }));

    const backup = JSON.parse(JSON.stringify(await repo.exportar())); // passa pelo JSON de verdade

    const outro = criarRepositorioDexie(new EstanteDB(`teste-${n++}`));
    await outro.livros.salvar(livro("lixo"));
    await outro.importar(backup);

    const livros = await outro.livros.listar();
    expect(livros.map((l) => l.id)).toEqual(["1"]); // substituiu o que havia
    expect(new Uint8Array(await livros[0].capa!.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3, 4, 5]));
    expect((await outro.metas.obter(2026))?.quantidade).toBe(30);
    expect((await outro.config.preferencias()).nome).toBe("Ana");
    expect(new Uint8Array(await (await outro.config.imagem("fundo"))!.arrayBuffer())).toEqual(new Uint8Array([9, 9]));
  });

  it("recusa backup inválido sem apagar nada", async () => {
    await repo.livros.salvar(livro("1"));
    await expect(repo.importar({ versao: 2 } as never)).rejects.toThrow();
    expect(await repo.livros.listar()).toHaveLength(1);
  });
});
