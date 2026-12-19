import { describe, expect, it } from "vitest";
import { comLugares, encerrarTeste, salaDo, virarAno } from "./sala";
import { PREFERENCIAS_PADRAO, type Preferencias } from "./types";

const base: Preferencias = { ...PREFERENCIAS_PADRAO, anoDaSala: 2026, lugares: { topo: "planta" }, corMadeira: "#111111" };
const depois = (p: Preferencias, ano: number) => ({ ...p, ...virarAno(p, ano) });

describe("sala de cada ano", () => {
  it("guarda a sala quando o ano vira, e o novo começa igual", () => {
    const p = depois(base, 2027);
    expect(salaDo(p, 2026)).toEqual({ lugares: { topo: "planta" }, corMadeira: "#111111", corFundo: base.corFundo });
    expect(salaDo(p, 2027).lugares).toEqual({ topo: "planta" });
    expect(virarAno(p, 2027)).toBeNull();
  });
  it("mudar o ano novo não mexe na lembrança, nem nas cores", () => {
    let p = depois(base, 2027);
    p = { ...p, ...comLugares(p, 2027, { topo: "globo" }), corMadeira: "#222222" };
    expect(salaDo(p, 2026)).toMatchObject({ lugares: { topo: "planta" }, corMadeira: "#111111" });
    expect(salaDo(p, 2027)).toMatchObject({ lugares: { topo: "globo" }, corMadeira: "#222222" });
  });
  it("ano sem lembrança começa vazio e pode ser arrumado sem mexer no atual", () => {
    expect(salaDo(base, 2024).lugares).toEqual({});
    const p = { ...base, ...comLugares(base, 2024, { teto: "lustre" }) };
    expect(salaDo(p, 2024).lugares).toEqual({ teto: "lustre" });
    expect(salaDo(p, 2026).lugares).toEqual({ topo: "planta" });
  });
  it("a primeira abertura só marca o ano", () => {
    expect(virarAno({ ...base, anoDaSala: null }, 2026)).toEqual({ anoDaSala: 2026 });
  });
  it("itens de teste não entram na lembrança", () => {
    const p: Preferencias = { ...base, modoTeste: { lugares: { topo: "planta" }, salas: {} }, lugares: { topo: "aquario" }, salas: { 2025: { lugares: { teto: "lustre" }, corMadeira: "#000", corFundo: "#000" } }, compras: [{ item: "aquario", preco: 0, em: 1, teste: true }] };
    expect({ ...p, ...encerrarTeste(p) }).toMatchObject({ lugares: { topo: "planta" }, salas: {}, compras: [], modoTeste: null });
    expect(depois(p, 2027).salas).toEqual({ 2026: salaDo(base, 2026) });
  });
});
