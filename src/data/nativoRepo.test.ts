import { describe, expect, it } from "vitest";
import type { Leitura, Livro } from "../domain/types";
import type { Op, Ponte } from "../lib/nativo";
import { criarRepositorioNativo } from "./nativoRepo";
import type { Backup } from "./repo";

const livro = (id: string, capa?: Blob): Livro => ({ id, titulo: `T${id}`, autor: "A", paginas: 100, generos: [], capa, corLombada: "#336699", fonte: "manual", criadoEm: 1, atualizadoEm: 1 });
const leitura = (id: string, livroId: string): Leitura => ({ id, livroId, status: "lido", criadoEm: 1, atualizadoEm: 1 });
const VAZIO: Backup = { versao: 1, exportadoEm: 1, livros: [], leituras: [], metas: [], preferencias: {}, imagens: {} };
const foto = () => new Blob([new Uint8Array([1, 2, 3])], { type: "image/jpeg" });

/** Faz o papel do lado nativo: guarda o que recebeu e pode falhar. */
function falsa(inicial: Backup = VAZIO) {
  const ops: Op[][] = [];
  const p: Ponte & { ops: Op[][]; falhar: boolean } = {
    ops, falhar: false,
    abrir: async () => inicial,
    gravar: async (o) => { if (p.falhar) throw new Error("disco cheio"); ops.push(o); },
  };
  return p;
}

describe("repositório do app de computador", () => {
  it("abre com o que estava guardado, inclusive a capa", async () => {
    const repo = criarRepositorioNativo(falsa({ ...VAZIO, livros: [{ ...livro("1"), capa: "data:image/jpeg;base64,AQID" }], metas: [{ ano: 2026, quantidade: 9 }], preferencias: { nome: "Ana" } }));
    const [l] = await repo.livros.listar();
    expect(l.capa?.type).toBe("image/jpeg");
    expect([...new Uint8Array(await l.capa!.arrayBuffer())]).toEqual([1, 2, 3]);
    expect((await repo.metas.obter(2026))?.quantidade).toBe(9);
    expect((await repo.config.preferencias()).nome).toBe("Ana");
  });

  it("só manda a capa quando ela muda", async () => {
    const p = falsa(), repo = criarRepositorioNativo(p), capa = foto();
    await repo.livros.salvar(livro("1", capa));
    await repo.livros.salvar({ ...livro("1", capa), titulo: "Novo" });
    await repo.livros.salvar(livro("1"));
    expect(p.ops.map(([o]) => o.op === "livro" && [o.capa, o.manterCapa])).toEqual([["data:image/jpeg;base64,AQID", false], [null, true], [null, false]]);
  });

  it("duas preferências salvas ao mesmo tempo não se apagam", async () => {
    const repo = criarRepositorioNativo(falsa());
    await Promise.all([repo.config.salvarPreferencias({ nome: "Ana" }), repo.config.salvarPreferencias({ gatos: false })]);
    expect(await repo.config.preferencias()).toEqual({ nome: "Ana", gatos: false });
  });

  it("se o disco falhar, a tela não mostra o que não foi guardado, e o próximo salvar funciona", async () => {
    const p = falsa(), repo = criarRepositorioNativo(p);
    p.falhar = true;
    await expect(repo.livros.salvar(livro("1"))).rejects.toThrow("disco cheio");
    expect(await repo.livros.listar()).toEqual([]);
    p.falhar = false;
    await repo.livros.salvar(livro("2"));
    expect((await repo.livros.listar()).map((l) => l.id)).toEqual(["2"]);
  });

  it("remover livro apaga as leituras dele", async () => {
    const repo = criarRepositorioNativo(falsa());
    await repo.livros.salvar(livro("1"));
    await repo.leituras.salvar(leitura("r1", "1"));
    await repo.leituras.salvar(leitura("r2", "2"));
    await repo.livros.remover("1");
    expect((await repo.leituras.listar()).map((l) => l.id)).toEqual(["r2"]);
  });

  it("restaurar limpa e grava tudo numa operação só; arquivo errado não mexe em nada", async () => {
    const p = falsa(), repo = criarRepositorioNativo(p);
    await expect(repo.importar({ versao: 2 } as never)).rejects.toThrow();
    expect(p.ops).toEqual([]);
    await repo.importar({ ...VAZIO, livros: [livro("1") as never], leituras: [leitura("r1", "1")], metas: [{ ano: 2025, quantidade: 5 }], imagens: { avatar: "data:image/jpeg;base64,AQID" } });
    expect(p.ops).toHaveLength(1);
    expect(p.ops[0].map((o) => o.op)).toEqual(["limpar", "livro", "leitura", "meta", "config", "config"]);
  });
});
