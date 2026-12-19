import { describe, expect, it } from "vitest";
import { ARTES } from "../lib/artes";
import { arrumar, categoriaDe, atualizarLugares, carteira, CATEGORIAS, ITENS, itensPara, LUGARES, lugaresPara, tracasDe, type Categoria, type ItemId, type LugarId } from "./loja";
import type { Item, StatusLeitura } from "./types";

const item = (paginas: number, status: StatusLeitura) => ({ livro: { paginas }, leitura: { status } }) as Item;

describe("traças", () => {
  it("rende 1 a cada 5 páginas", () => {
    expect([50, 100, 300, 304, 3].map(tracasDe)).toEqual([10, 20, 60, 60, 1]);
  });
  it("só conta leituras terminadas e desconta o preço pago", () => {
    const itens = [item(300, "lido"), item(300, "lido"), item(500, "lendo"), item(500, "abandonado"), item(500, "quero_ler")];
    expect(carteira(itens, [{ item: "planta", preco: 5, em: 1 }])).toEqual({ ganhas: 120, gastas: 5, saldo: 115 });
  });
  it("não mostra saldo negativo se um livro for removido depois da compra", () => {
    expect(carteira([], [{ item: "planta", preco: 40, em: 1 }]).saldo).toBe(0);
  });
});

describe("preços", () => {
  it("um livro de 50 páginas já compra algo em qualquer categoria", () => {
    for (const c of Object.keys(CATEGORIAS) as Categoria[]) {
      const precos = (Object.keys(ITENS) as ItemId[]).filter((i) => categoriaDe(i) === c).map((i) => ITENS[i].preco);
      expect(Math.min(...precos), c).toBeLessThanOrEqual(tracasDe(50));
    }
  });
  it("dois livros de 300 páginas compram qualquer item", () => {
    expect(Math.max(...(Object.keys(ITENS) as ItemId[]).map((i) => ITENS[i].preco))).toBeLessThanOrEqual(2 * tracasDe(300));
  });
  it("devolve a diferença de quem comprou mais caro", () => {
    expect(carteira([item(500, "lido")], [{ item: "vela", preco: 35, em: 1 }]).gastas).toBe(ITENS.vela.preco);
  });
});

describe("lugares", () => {
  it("muda o item de lugar, sem duplicar, e guarda", () => {
    const a = arrumar({}, "quadro", "parede-esq");
    const b = arrumar(a, "quadro", "parede-dir");
    expect(b).toEqual({ "parede-dir": "quadro" });
    expect(arrumar(b, "quadro", null)).toEqual({});
  });
  it("cada espaço só oferece o que cabe nele, e sempre há algo", () => {
    for (const l of Object.keys(LUGARES) as LugarId[]) {
      expect(itensPara(l).length).toBeGreaterThan(0);
      for (const i of itensPara(l)) expect(arrumar({}, i, l)).toEqual({ [l]: i });
    }
  });
  it("um item novo no mesmo lugar substitui o outro", () => {
    expect(arrumar({ topo: "planta" }, "globo", "topo")).toEqual({ topo: "globo" });
  });
  it("não aceita item no lugar errado", () => {
    expect(arrumar({}, "planta", "parede-esq")).toEqual({});
  });
  it("leva o laço dos gatos antigos para os novos", () => {
    expect(atualizarLugares({ "gato-sentado": "laco", topo: "planta", sumiu: "quadro" })).toEqual({ "gato-cinza": "laco", topo: "planta" });
  });
  it("passa o chapéu para o espaço da cabeça", () => {
    expect(atualizarLugares({ "gato-cinza": "chapeu", "gato-tricolor": "laco" })).toEqual({ "gato-cinza-cabeca": "chapeu", "gato-tricolor": "laco" });
  });
  it("todo item tem categoria e, se precisar, um desenho inteiro com todas as cores", () => {
    for (const i of Object.keys(ITENS) as ItemId[]) {
      expect(categoriaDe(i)).toBeTruthy();
      if (ITENS[i].tipo === "papel" || ITENS[i].tipo === "led") continue;
      const d = ARTES[i]!;
      for (const m of [d.mapa, d.mapa2 ?? []]) {
        expect(new Set(m.map((l) => l.length)).size).toBeLessThanOrEqual(1);
        for (const c of new Set(m.join(""))) if (c !== ".") expect(d.cores[c], `${i}: ${c}`).toBeTruthy();
      }
    }
  });
  it("todo item da loja tem onde ficar", () => {
    for (const i of Object.keys(ITENS) as ItemId[]) expect(lugaresPara(i).length).toBeGreaterThan(0);
  });
});
