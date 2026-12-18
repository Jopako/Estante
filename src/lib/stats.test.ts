import { describe, expect, it } from "vitest";
import type { Item } from "../domain/types";
import { anosComLeitura, calcular, noAno } from "./stats";
import { mapearGenero } from "./genre";
import { corDominante } from "./color";

let n = 0;
const item = (o: { paginas: number; autor?: string; genero?: string; status?: "lido" | "lendo"; fim?: string; inicio?: string; nota?: number }): Item => ({
  livro: { id: `l${n}`, titulo: `T${n++}`, autor: o.autor ?? "A", paginas: o.paginas, generos: [o.genero ?? "Ficção"], corLombada: "#123456", fonte: "manual", criadoEm: 0, atualizadoEm: 0 },
  leitura: { id: `r${n}`, livroId: `l${n}`, status: o.status ?? "lido", dataFim: o.fim, dataInicio: o.inicio, nota: o.nota, criadoEm: 0, atualizadoEm: 0 },
});

describe("estatísticas", () => {
  const itens = [
    item({ paginas: 300, autor: "A", genero: "Fantasia", fim: "2026-01-10", nota: 5 }),
    item({ paginas: 500, autor: "B", genero: "Fantasia", fim: "2026-01-31", nota: 3 }),
    item({ paginas: 100, autor: "B", genero: "Ficção", fim: "2026-03-02" }),
    item({ paginas: 999, autor: "C", fim: "2025-12-31" }), // outro ano
    item({ paginas: 400, status: "lendo", inicio: "2026-11-01" }),
  ];
  const s = calcular(itens, 2026);

  it("conta só leituras concluídas no ano", () => {
    expect(s.livros).toBe(3);
    expect(s.paginas).toBe(900);
    expect(s.mediaPaginas).toBe(300);
  });
  it("acha mais longo, mais curto e nota média ignorando livros sem nota", () => {
    expect(s.maisLongo?.livro.paginas).toBe(500);
    expect(s.maisCurto?.livro.paginas).toBe(100);
    expect(s.notaMedia).toBe(4);
  });
  it("conta por mês e desempata autores por páginas", () => {
    expect(s.porMes.slice(0, 3)).toEqual([2, 0, 1]);
    expect(s.autores[0]).toMatchObject({ chave: "B", livros: 2, paginas: 600 });
    expect(s.generos[0].chave).toBe("Fantasia");
  });
  it("coloca o livro em andamento na estante do ano em que começou", () => {
    expect(noAno(itens[4], 2026)).toBe(true);
    expect(noAno(itens[4], 2025)).toBe(false);
    expect(anosComLeitura(itens, 2026)).toEqual([2026, 2025]);
  });
  it("livro em andamento que começou no ano passado continua na estante atual", () => {
    const i = item({ paginas: 100, status: "lendo", inicio: "2025-12-20" });
    expect([2024, 2025, 2026, 2027].map((a) => noAno(i, a, 2026))).toEqual([false, true, true, false]);
  });
  it("não divide por zero sem leituras", () => {
    expect(calcular([], 2026)).toMatchObject({ livros: 0, mediaPaginas: 0, notaMedia: undefined });
  });
});

describe("gênero", () => {
  it("traduz categorias das APIs", () => {
    expect(mapearGenero("Fiction / Fantasy / General")).toBe("Fantasia");
    expect(mapearGenero(["Biography & Autobiography", "Personal Memoirs"])).toBe("Biografia");
    expect(mapearGenero("Fiction / Science Fiction")).toBe("Ficção científica");
    expect(mapearGenero("Cooking")).toBe("Outro");
  });
});

describe("cor dominante", () => {
  it("escolhe a cor mais presente e ignora fundo branco", () => {
    const px: number[] = [];
    for (let i = 0; i < 100; i++) px.push(255, 255, 255, 255); // fundo branco
    for (let i = 0; i < 40; i++) px.push(200, 30, 30, 255); // vermelho
    for (let i = 0; i < 10; i++) px.push(30, 30, 200, 255); // azul
    const c = corDominante(new Uint8ClampedArray(px), 4)!;
    expect(c[0]).toBeGreaterThan(180);
    expect(c[2]).toBeLessThan(60);
  });
  it("devolve null quando só há branco/transparente", () => {
    expect(corDominante(new Uint8ClampedArray([255, 255, 255, 255, 10, 10, 10, 0]), 4)).toBeNull();
  });
});
