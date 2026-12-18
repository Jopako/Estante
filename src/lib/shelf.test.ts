import { describe, expect, it } from "vitest";
import type { Item } from "../domain/types";
import { LARGURA_OBJETO, sobraNoFim, alturaLombada, ALTURA_ARMARIO, ALTURA_PRANCHA, dividirLinhas, ajustar, larguraLombada, ordenarParaEstante } from "./shelf";

const it_ = (paginas: number, status: "lido" | "lendo" = "lido", fim = "2026-01-01"): Item => ({
  livro: { id: String(paginas), titulo: "t", autor: "a", paginas, generos: [], corLombada: "#000000", fonte: "manual", criadoEm: paginas, atualizadoEm: 0 },
  leitura: { id: "r", livroId: String(paginas), status, dataFim: status === "lido" ? fim : undefined, criadoEm: 0, atualizadoEm: 0 },
});

describe("lombada", () => {
  it("largura cresce com as páginas e fica entre 24 e 70", () => {
    expect(larguraLombada(50)).toBe(24);
    expect(larguraLombada(360)).toBe(40);
    expect(larguraLombada(2000)).toBe(70);
  });
  it("altura cresce com as páginas", () => {
    expect(alturaLombada(300)).toBeGreaterThan(alturaLombada(100));
  });
});

describe("estante que cresce", () => {
  const livros = (n: number) => Array.from({ length: n }, () => it_(360));
  it("começa com uma prateleira, mesmo vazia ou numa tela alta", () => {
    expect(ajustar([], 900, 1200).linhas).toHaveLength(1);
    expect(ajustar(livros(10), 900, 1200).linhas).toHaveLength(1);
  });
  it("ganha prateleiras conforme entram livros e não perde nenhum", () => {
    const n = [5, 30, 60, 200].map((q) => ajustar(livros(q), 900, 1200).linhas);
    expect(n.map((l) => l.length)).toEqual([...n.map((l) => l.length)].sort((a, b) => a - b));
    expect(n[1].length).toBeGreaterThan(1);
    expect(n.map((l) => l.flat().length)).toEqual([5, 30, 60, 200]);
  });
  it("guarda lugar para um objeto ao lado dos livros", () => {
    for (let q = 0; q < 60; q++) {
      const m = ajustar(livros(q), 900, 1200, true);
      expect(sobraNoFim(m.linhas, 1200, m.escala)).toBeGreaterThanOrEqual(LARGURA_OBJETO);
      expect(m.linhas.flat()).toHaveLength(q);
    }
  });
  it("diminui os livros para caber na janela antes de passar a rolar", () => {
    const m = ajustar(livros(60), 900, 1200);
    expect(m.linhas.length * (m.alturaLinha + ALTURA_PRANCHA) + ALTURA_ARMARIO).toBeLessThanOrEqual(900);
    expect(alturaLombada(3000) * m.escala).toBeLessThan(m.alturaLinha);
  });
});

describe("prateleiras", () => {
  it("quebra em linhas quando passa da largura", () => {
    const itens = Array.from({ length: 10 }, () => it_(360)); // 42px cada
    const linhas = dividirLinhas(itens, 130);
    expect(linhas.every((l) => l.length <= 3)).toBe(true);
    expect(linhas.flat()).toHaveLength(10);
  });
  it("um livro mais largo que a linha ainda entra sozinho", () => {
    expect(dividirLinhas([it_(600)], 10)).toHaveLength(1);
  });
  it("ordena lidos por data e deixa o livro em andamento por último", () => {
    const o = ordenarParaEstante([it_(100, "lendo"), it_(200, "lido", "2026-05-01"), it_(300, "lido", "2026-02-01")]);
    expect(o.map((i) => i.livro.paginas)).toEqual([300, 200, 100]);
  });
});
