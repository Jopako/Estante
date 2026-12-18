import { describe, expect, it } from "vitest";
import { arrumar, atualizarLugares, carteira, ITENS, lugaresPara, tracasDe, type ItemId } from "./loja";
import type { Item, StatusLeitura } from "./types";

const item = (paginas: number, status: StatusLeitura) => ({ livro: { paginas }, leitura: { status } }) as Item;

describe("traças", () => {
  it("rende 1 a cada 5 páginas", () => {
    expect([50, 100, 300, 304, 3].map(tracasDe)).toEqual([10, 20, 60, 60, 1]);
  });
  it("só conta leituras terminadas e desconta o preço pago", () => {
    const itens = [item(300, "lido"), item(300, "lido"), item(500, "lendo"), item(500, "abandonado"), item(500, "quero_ler")];
    expect(carteira(itens, [{ item: "planta", preco: 35, em: 1 }])).toEqual({ ganhas: 120, gastas: 35, saldo: 85 });
  });
  it("não mostra saldo negativo se um livro for removido depois da compra", () => {
    expect(carteira([], [{ item: "planta", preco: 40, em: 1 }]).saldo).toBe(0);
  });
});

describe("lugares", () => {
  it("muda o item de lugar, sem duplicar, e guarda", () => {
    const a = arrumar({}, "quadro", "parede-esq");
    const b = arrumar(a, "quadro", "parede-dir");
    expect(b).toEqual({ "parede-dir": "quadro" });
    expect(arrumar(b, "quadro", null)).toEqual({});
  });
  it("não aceita item no lugar errado", () => {
    expect(arrumar({}, "planta", "parede-esq")).toEqual({});
  });
  it("leva o laço dos gatos antigos para os novos", () => {
    expect(atualizarLugares({ "gato-sentado": "laco", topo: "planta", sumiu: "quadro" })).toEqual({ "gato-cinza": "laco", topo: "planta" });
  });
  it("todo item da loja tem onde ficar", () => {
    for (const i of Object.keys(ITENS) as ItemId[]) expect(lugaresPara(i).length).toBeGreaterThan(0);
  });
});
