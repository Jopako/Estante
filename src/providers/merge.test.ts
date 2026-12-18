import { describe, expect, it } from "vitest";
import { capasDe, juntar, mesmaObra } from "./merge";
import { isbn10Para13, isbn13, pareceIsbn } from "./isbn";
import { capaPermitida } from "../../servico";
import type { EdicaoBruta } from "./types";

const base = (o: Partial<EdicaoBruta>): EdicaoBruta => ({ titulo: "X", autor: "Ana Souza", categorias: [], fonte: "google", ...o });

describe("isbn", () => {
  it("converte ISBN-10 em ISBN-13", () => {
    expect(isbn10Para13("0306406152")).toBe("9780306406157");
    expect(isbn13("0-306-40615-2")).toBe("9780306406157");
  });
  it("reconhece ISBN digitado com hífens", () => {
    expect(pareceIsbn("978-65-00-01001-1")).toBe(true);
    expect(pareceIsbn("dom casmurro")).toBe(false);
  });
});

describe("juntar", () => {
  it("agrupa a mesma obra de fontes diferentes e soma as fontes por ISBN", () => {
    const r = juntar([
      base({ titulo: "A Torre", autor: "Heitor Lamarca", isbn: "9786500010011", paginas: undefined, fonte: "google" }),
      base({ titulo: "A Torre: Livro 1", autor: "Lamarca, Heitor".split(",").reverse().join(" ").trim(), isbn: "9786500010011", paginas: 368, fonte: "openlibrary" }),
    ]);
    expect(r).toHaveLength(1);
    expect(r[0].edicoes).toHaveLength(1);
    expect(r[0].edicoes[0].paginas).toBe(368); // completada pela segunda fonte
    expect(r[0].edicoes[0].fontes).toEqual(["google", "openlibrary"]);
  });

  it("mantém edições com ISBN diferente separadas e ordena da mais nova", () => {
    const r = juntar([
      base({ isbn: "9786500010011", ano: 2021 }),
      base({ isbn: "9786500010028", ano: 2024, fonte: "openlibrary" }),
    ]);
    expect(r[0].edicoes.map((e) => e.ano)).toEqual([2024, 2021]);
  });

  it("junta ISBN-10 e ISBN-13 da mesma edição", () => {
    const r = juntar([base({ isbn: isbn13("0306406152") }), base({ isbn: "9780306406157", fonte: "openlibrary" })]);
    expect(r[0].edicoes).toHaveLength(1);
  });

  it("encaixa edição sem autor (Hardcover) na obra de mesmo título", () => {
    const r = juntar([
      base({ titulo: "Estrelas de Papel", autor: "Lúcia Bentes" }),
      base({ titulo: "Estrelas de Papel", autor: "Autor desconhecido", isbn: "9786500030014", fonte: "hardcover" }),
    ]);
    expect(r).toHaveLength(1);
    expect(r[0].fontes).toContain("hardcover");
  });

  it("não mistura livros de autores diferentes com o mesmo título", () => {
    const r = juntar([base({ titulo: "Origem", autor: "Ana Souza" }), base({ titulo: "Origem", autor: "Bruno Lima" })]);
    expect(r).toHaveLength(2);
  });

  it("põe a edição do ISBN buscado na frente, depois as em português", () => {
    const r = juntar([
      base({ isbn: "9786500010028", ano: 2024, idioma: "Inglês" }),
      base({ isbn: "9786500010035", ano: 2010, idioma: "Português" }),
      base({ isbn: "9786500010011", ano: 1999, idioma: "Inglês" }),
    ], "9786500010011");
    expect(r[0].edicoes.map((e) => e.ano)).toEqual([1999, 2010, 2024]);
  });

  it("usa a capa de outra edição quando a escolhida não tem", () => {
    const [o] = juntar([
      base({ isbn: "9786500010011", ano: 2024, idioma: "Português" }),
      base({ isbn: "9786500010028", ano: 2020, idioma: "Inglês", capaUrl: "en" }),
      base({ isbn: "9786500010035", ano: 2010, idioma: "Português", capaUrl: "pt" }),
    ]);
    expect(capasDe(o, o.edicoes[0])).toEqual(["pt", "en"]);
  });

  it("reconhece a obra de um livro já cadastrado", () => {
    const [o] = juntar([base({ titulo: "Duna: edição especial", autor: "Frank Herbert" })]);
    expect(mesmaObra(o, { titulo: "Duna", autor: "Herbert, Frank".split(", ").reverse().join(" ") })).toBe(true);
    expect(mesmaObra(o, { titulo: "Duna", autor: "Outro Nome" })).toBe(false);
  });
});

describe("serviço local de capas", () => {
  it("só aceita endereços https das fontes", () => {
    expect(capaPermitida("https://books.google.com/books/content?id=x")).toBe(true);
    expect(capaPermitida("https://ia800100.us.archive.org/a.jpg")).toBe(true);
    for (const u of ["http://books.google.com/x", "https://localhost/x", "https://books.google.com.mal.com/x", "https://malarchive.org/x", "file:///etc/passwd", "", null]) expect(capaPermitida(u)).toBe(false);
  });
});
