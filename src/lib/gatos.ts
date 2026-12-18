import type { GatoId } from "../domain/loja";
import { Tela } from "./tela";

/*
 * Os três gatos da casa, desenhados a partir das fotos deles. Cada pixel do desenho vale 3 px na tela.
 * Os olhos ficam à parte porque se mexem. Cada gato tem dois quadros: só a cauda muda.
 */

type Ponto = [number, number];
export interface DesenhoDeGato {
  w: number;
  h: number;
  /** Linha que encosta na estante; o que passa dela (a cauda) pende na frente. */
  base: number;
  cores: Record<string, string>;
  quadros: Record<string, string>[];
  olhos: { x: number; y: number; palpebra: string }[];
  corOlho: string;
  /** Centro e alto do que vai no pescoço. */
  pescoco: Ponto;
  /** Centro e base do que vai na cabeça. */
  cabeca: Ponto;
}

/** Orelhas, crânio e bochechas, com o centro em x = 20. */
function cabeca(t: Tela, cor: string, orelha: string, dentro: string, alta: number) {
  t.poligono(orelha, [[7, 16], [7, alta], [10, alta], [18, 8]]).poligono(orelha, [[33, 16], [33, alta], [30, alta], [22, 8]]);
  t.elipse(cor, 20, 15, 12.6, 9.6).elipse(cor, 20, 19, 11.4, 7.4);
  t.poligono(dentro, [[9, 11], [9, alta + 3], [14, 8]]).poligono(dentro, [[31.5, 11], [31.5, alta + 3], [26, 8]]);
  return t;
}
/** Focinho: nariz e boca. */
const focinho = (t: Tela, nariz: string, boca: string) =>
  t.ret(nariz, 18, 19, 5, 1).ret(nariz, 19, 20, 3, 1).ret(boca, 20, 21, 1, 2).ret(boca, 17, 23, 3, 1).ret(boca, 21, 23, 3, 1).ret(boca, 16, 22, 1, 1).ret(boca, 24, 22, 1, 1);

/* ---------- cinza de peito branco ---------- */
function cinza(cauda: Ponto[]) {
  const t = new Tela(48, 62);
  t.traco((k) => (k > 0.72 ? "D" : Math.floor(k * 12) % 2 ? "S" : "F"), cauda, 2.1).contornar();
  const c = new Tela(48, 62);
  c.elipse("F", 21, 39, 13.5, 12.5).elipse("F", 20, 30, 10, 10).ret("F", 9, 42, 25, 8);
  c.pintar("S", (x, y) => x > 27 && (x + y * 2) % 9 < 2, "F").pintar("S", (x, y) => x < 11 && (y - x) % 5 === 0, "F");
  c.elipse("W", 20, 30, 7.5, 12).elipse("W", 19.5, 40, 6, 9);
  // patas da frente: uma branca, a outra rajada com a ponta branca
  c.ret("W", 13, 37, 6, 13).ret("F", 22, 37, 6, 10).ret("S", 22, 39, 6, 1).ret("S", 22, 42, 6, 1).ret("S", 22, 45, 6, 1).ret("W", 21, 47, 8, 3).ret("W", 12, 47, 7, 3);
  c.pintar(".", (_, y) => y > 49).contornar();
  c.ret("K", 19, 40, 1, 10).ret("K", 21, 40, 1, 8).ret("E", 20, 40, 1, 10).ret("E", 15, 48, 1, 2).ret("E", 17, 48, 1, 2).ret("E", 24, 48, 1, 2).ret("E", 26, 48, 1, 2);
  t.colar(c);
  const h = cabeca(new Tela(48, 62), "F", "F", "R", 1);
  h.elipse("D", 13, 17, 5.2, 4, "F").elipse("D", 27, 17, 5.2, 4, "F");
  h.elipse("W", 20, 22, 9.5, 5).elipse("W", 20, 17.5, 2.4, 5).ret("F", 18, 10, 5, 4, "W");
  for (const x of [16, 20, 24]) h.ret("S", x, 6, 1, x === 20 ? 6 : 5, "F");
  h.ret("S", 9, 20, 3, 1, "FD").ret("S", 29, 20, 3, 1, "FD");
  h.contornar();
  focinho(h, "N", "B");
  return t.colar(h).caminhos();
}

/* ---------- tricolor ---------- */
function tricolor(cauda: Ponto[]) {
  const t = new Tela(56, 62);
  t.traco((k) => (k > 0.6 ? "P" : Math.floor(k * 14) % 3 === 0 ? "L" : "P"), cauda, 2.3).contornar();
  const c = new Tela(56, 62);
  c.elipse("P", 23, 39, 14, 12.5).elipse("P", 20, 30, 10.5, 10).ret("P", 9, 42, 28, 8);
  c.elipse("L", 30, 31, 4.5, 5, "P").elipse("L", 33, 42, 3, 3.5, "P").elipse("L", 27, 45, 3, 4, "P");
  c.pintar("L", (x, y) => x > 28 && (x * 3 + y * 5) % 13 === 0, "P").pintar("P", (x, y) => x > 28 && (x * 5 + y * 3) % 11 === 0, "L");
  c.elipse("W", 19, 30, 9, 11);
  c.ret("P", 12, 36, 7, 11).ret("L", 22, 35, 7, 9).ret("P", 22, 43, 7, 4).ret("W", 12, 47, 7, 3).ret("W", 21, 47, 8, 3).ret("W", 31, 47, 5, 3, "PL");
  c.pintar(".", (_, y) => y > 49).contornar();
  c.ret("K", 19, 41, 1, 9).ret("K", 21, 41, 1, 9).ret("P", 20, 41, 1, 9).ret("E", 15, 48, 1, 2).ret("E", 24, 48, 1, 2).ret("E", 26, 48, 1, 2).ret("K", 30, 45, 1, 5);
  t.colar(c);
  const h = cabeca(new Tela(56, 62), "L", "P", "R", 1);
  h.elipse("P", 10.5, 15, 6.5, 7.5, "L").elipse("P", 26, 7.5, 7, 3.5, "L").elipse("P", 14, 8, 2, 3, "L");
  h.poligono("W", [[18, 5], [22, 5], [24, 17], [17, 17]], "LP").elipse("W", 20, 22, 8.5, 5, "LP").elipse("L", 14.5, 20.5, 2.4, 2, "WP");
  h.elipse("P", 26, 24, 3, 2.2, "W");
  h.contornar();
  focinho(h, "P", "B").ret("P", 19, 17, 2, 2).ret("P", 22, 18, 2, 1);
  return t.colar(h).caminhos();
}

/* ---------- siamês, deitado ---------- */
function siames(cauda: Ponto[]) {
  const t = new Tela(70, 52);
  t.traco(() => "M", cauda, 2.4).contornar();
  const c = new Tela(70, 52);
  c.pintar("F", (x, y) => y < 37 && ((x - 38) / 25) ** 2 + ((y - 25) / (y < 25 ? 16 : 19)) ** 2 <= 1);
  c.pintar("S", (x, y) => ((x - 41) / 25) ** 2 + ((y - 30) / 16) ** 2 > 1 && y < 30, "F");
  c.pintar("S", (x, y) => y < 22 && x > 30 && (x * 2 + y * 3) % 11 === 0, "F");
  c.elipse("C", 19, 32, 11, 8, "FS");
  c.pintar("S", (x, y) => Math.abs(((x - 53) / 10) ** 2 + ((y - 33) / 11) ** 2 - 1) < 0.13 && y < 34 && x < 58, "FC");
  c.elipse("M", 24, 35, 6, 2.6).elipse("M", 36, 35.5, 6, 2.2).pintar(".", (_, y) => y > 36);
  c.contornar();
  t.colar(c);
  const h = cabeca(new Tela(70, 52), "F", "M", "X", 1);
  h.elipse("M", 20, 18.5, 9.5, 8, "F").elipse("X", 20, 12, 3, 4, "M").ret("F", 17, 6, 1, 3, "M").ret("F", 23, 6, 1, 3, "M");
  h.contornar();
  focinho(h, "K", "X").ret("X", 13, 21, 2, 1, "M").ret("X", 26, 21, 2, 1, "M");
  return t.colar(h, 0, 8).caminhos();
}

export const GATOS: Record<GatoId, DesenhoDeGato> = {
  siames: {
    w: 70, h: 52, base: 38,
    cores: { F: "#c9a98a", S: "#a08066", C: "#ecdcc4", M: "#43302c", X: "#6b4c43" },
    quadros: [
      siames([[60, 33], [64, 35], [65, 39], [64, 43], [66, 48]]),
      siames([[60, 33], [64, 35], [65, 39], [66, 43], [63, 48]]),
    ],
    olhos: [{ x: 13, y: 22, palpebra: "M" }, { x: 24, y: 22, palpebra: "M" }],
    corOlho: "#8fd3ee",
    pescoco: [20.5, 32],
    cabeca: [20.5, 15],
  },
  cinza: {
    w: 48, h: 62, base: 51,
    cores: { F: "#b3a8a1", S: "#857a75", D: "#6d625f", W: "#f6f3ee", E: "#cfc8c1", R: "#d8b3a8", N: "#b9786a", B: "#6d5650" },
    quadros: [
      cinza([[32, 46], [38, 47], [42, 49], [42, 54], [44, 58]]),
      cinza([[32, 46], [38, 47], [42, 49], [42, 54], [39, 58]]),
    ],
    olhos: [{ x: 12, y: 15, palpebra: "D" }, { x: 25, y: 15, palpebra: "D" }],
    corOlho: "#7fb6d6",
    pescoco: [20.5, 25],
    cabeca: [20.5, 7],
  },
  tricolor: {
    w: 56, h: 62, base: 51,
    cores: { P: "#2f2a2e", L: "#d9924f", W: "#fbf7f0", E: "#cfc8c1", R: "#d9a08e", B: "#5b4640" },
    quadros: [
      tricolor([[34, 45], [41, 46], [47, 47], [50, 51], [52, 57]]),
      tricolor([[34, 45], [41, 45], [47, 44], [51, 41], [52, 36]]),
    ],
    olhos: [{ x: 12, y: 14, palpebra: "P" }, { x: 25, y: 14, palpebra: "L" }],
    corOlho: "#c6c75a",
    pescoco: [20.5, 25],
    cabeca: [20.5, 7],
  },
};
