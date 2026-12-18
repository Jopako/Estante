import type { ItemId } from "../domain/loja";
import { espelhar, type Mapa } from "./pixel";
import { Tela } from "./tela";

/*
 * Desenhos da loja. Cada letra é um pixel e tem uma cor. Cada pixel vale 3 px na sala.
 * Com `mapa2`, o item tem dois quadros e se mexe.
 */
export interface Desenho {
  mapa: Mapa;
  mapa2?: Mapa;
  cores: Record<string, string>;
  /** Linha que encosta na estante, quando o desenho continua abaixo dela. */
  base?: number;
}
const K = "var(--contorno)";
const doisQuadros = (f: (quadro: 0 | 1) => Tela, cores: Record<string, string>): Desenho => ({ mapa: f(0).mapa(), mapa2: f(1).mapa(), cores: { K, ...cores } });

const QUADRO: Desenho = (() => {
  const w = 42, h = 48;
  const t = new Tela(w, h);
  const borda = (x: number, y: number) => Math.min(x, y, w - 1 - x, h - 1 - y);
  t.pintar("M", () => true).pintar("L", (x, y) => borda(x, y) === 1 || (borda(x, y) === 3 && (x + y) % 4 < 2)).pintar("D", (x, y) => borda(x, y) === 4);
  t.pintar("K", (x, y) => borda(x, y) === 0 || borda(x, y) === 5);
  const dentro = (x: number, y: number) => borda(x, y) > 5;
  t.pintar("1", dentro).pintar("2", (x, y) => dentro(x, y) && y > 13).pintar("3", (x, y) => dentro(x, y) && y > 20);
  t.ret("N", 9, 11, 9, 1).ret("N", 12, 10, 8, 1).ret("N", 24, 16, 9, 1).ret("N", 22, 17, 7, 1);
  t.elipse("S", 20.5, 23, 6.5, 6.5, "123N").elipse("T", 20.5, 23, 4.5, 4.5, "S");
  t.poligono("R", [[6, 33], [6, 28], [12, 23], [19, 33]], "123ST").poligono("Q", [[17, 33], [28, 22], [36, 31], [36, 33]], "123STR").poligono("R", [[25, 33], [33, 27], [36, 29], [36, 33]], "Q");
  t.pintar("A", (x, y) => dentro(x, y) && y > 32).ret("S", 14, 34, 13, 1).ret("S", 16, 36, 9, 1).ret("S", 18, 38, 5, 1).ret("B", 8, 37, 5, 1).ret("B", 28, 35, 6, 1).ret("B", 27, 39, 6, 1);
  return { mapa: t.mapa(), cores: { K, L: "#f7d98a", M: "#b9772a", D: "#7d4a18", S: "#ffe9a0", T: "#fff6d0", A: "#33406f", B: "#55669f", R: "#4a3059", Q: "#7a4468", N: "#f5a08c", "1": "#c94f78", "2": "#ee8262", "3": "#f7b267" } };
})();

const PLANTA: Desenho = (() => {
  const t = new Tela(40, 47);
  // ramos que pendem na frente da estante, depois as folhas, depois o vaso
  const folha = (x: number, y: number, r: number, giro: number) => {
    const f = new Tela(40, 47).elipse("G", x, y, r, r * 0.62, undefined, giro).elipse("H", x + 0.6, y + 1, r * 0.8, r * 0.42, "G", giro);
    f.elipse("J", x - 0.5, y - 0.8, r * 0.55, r * 0.24, "GH", giro).contornar();
    t.colar(f);
  };
  for (const [x, y, r, g] of [[20, 5, 5, -1.5], [12, 7, 5.5, 0.9], [28, 7, 5.5, -0.9], [6, 13, 5, 0.3], [34, 13, 5, -0.3], [16, 12, 5.5, 1.2], [25, 12, 5.5, -1.2], [11, 17, 5, 0.2], [30, 17, 5, -0.2], [20, 16, 5, 1.5]] as const) folha(x, y, r, g);
  const v = new Tela(40, 47);
  v.poligono("V", [[9, 24], [32, 24], [29, 38], [12, 38]]).ret("V", 8, 20, 25, 5).pintar("W", (x, y) => x - (y - 24) * 0.2 < 13 && x - (y - 24) * 0.2 > 9.5, "V").pintar("X", (x, y) => x + (y - 24) * 0.2 > 28, "V");
  v.pintar("B", (x, y) => y > 28 && y < 33 && (x + (y % 4 < 2 ? 0 : 2)) % 4 < 2, "V").contornar().ret("K", 8, 25, 25, 1);
  t.colar(v);
  for (const [x, y, r, g] of [[6, 24, 4, 1.1], [34, 23, 4, -1.1], [4, 31, 3.6, 1.4], [35, 31, 3.6, -1.5], [34, 38, 3.4, -1.3], [35, 43, 2.8, -1.6]] as const) folha(x, y, r, g);
  return { mapa: t.mapa(), base: 39, cores: { K, G: "#57b05a", H: "#2e7a4b", J: "#a6dd7a", V: "#d2734a", W: "#f2a27a", X: "#9c4a30", B: "#f4dcb0" } };
})();

const LACO: Desenho = {
  mapa: [".KKK.......KKK.", "KMMMKK...KKMMMK", "KMLMMMKKKMMMLMK", "KMDDMMKLKMMDDMK", "KMMMMMKKKMMMMMK", "KMMMKK...KKMMMK", ".KKK.......KKK."],
  cores: { K, M: "#e2475a", D: "#a52740", L: "#ff9aa0" },
};

/** Lagartixa mercadora: focinho fino, pintas, chapéu, colete e o rabo enrolado atrás. */
export const LAGARTIXA: Desenho = (() => {
  const corpo = espelhar([
    ".......KKKKK",
    "......KHHHHH",
    "......KHHHHH",
    "......KBBBBB",
    "....KKKKKKKK",
    "...KYYYKGSGG",
    "..KYYYYYKGGG",
    "..KYYPYYKGGS",
    "..KYYPYYKGGG",
    "...KYYYKGGSG",
    "...KGKKGGGGG",
    "....KGGGGGGG",
    ".....KGGGGNG",
    "......KGGGGG",
    ".......KKKKK",
    ".......KGLLL",
    ".....KKKGLLL",
    "...KKCCCKLLL",
    "..KGKCCCCKLL",
    ".KGSKCCCCBKL",
    "KGGGKCCCCCKL",
    "KGKGKCCCCBKL",
    ".K.KKCCCCCKL",
  ]);
  const rabo = [
    "........", "........", "........", "........", "........", "........", "........", "........",
    "..KKKK..", ".KGGSGK.", "KGSKKGGK", "KGK.KKGK", "KSGK.KSK", ".KK..KGK", "....KGGK", "...KGSK.",
    "..KGGK..", ".KGGSK..", "KGSGK...", "GGGK....", "GSK.....", "KK......", "........",
  ];
  return {
    mapa: corpo.map((l, i) => l + rabo[i]),
    cores: { K, G: "#ecc45a", S: "#9a5b2c", L: "#fff0c4", Y: "#fff6dc", P: "#1a1430", N: "#9a5b2c", H: "#7a3fa0", B: "#f7bf45", C: "#8f3d63" },
  };
})();

const RETRATO: Desenho = (() => {
  const w = 42, h = 48;
  const t = new Tela(w, h);
  const borda = (x: number, y: number) => Math.min(x, y, w - 1 - x, h - 1 - y);
  t.pintar("m", () => true).pintar("l", (x, y) => borda(x, y) === 1 || (borda(x, y) === 3 && (x * 3 + y) % 6 < 2)).pintar("d", (x, y) => borda(x, y) === 4).pintar("K", (x, y) => borda(x, y) === 0 || borda(x, y) === 5);
  const dentro = (x: number, y: number) => borda(x, y) > 5;
  t.pintar("f", dentro).pintar("g", (x, y) => dentro(x, y) && (x - 20.5) ** 2 + (y - 22) ** 2 < 190).pintar("h", (x, y) => dentro(x, y) && x > 28 && (x + y) % 2 === 0, "f");
  const q = LAGARTIXA.mapa;
  q.forEach((l, y) => [...l].slice(0, 26).forEach((c, x) => { if (c !== "." && dentro(x + 9, y + 19)) t.c[y + 19][x + 9] = c; }));
  return { mapa: t.mapa(), cores: { ...LAGARTIXA.cores, K, l: "#d6dbe6", m: "#7f89a3", d: "#555f7c", f: "#2f5d5a", g: "#4b8a80", h: "#244846" } };
})();

const GLOBO: Desenho = (() => {
  const t = new Tela(38, 39);
  // arco de latão e pé
  t.pintar("M", (x, y) => { const d = Math.hypot(x - 18.5, y - 15); return d > 13.6 && d < 16.4 && x > 15 - (y - 15) * 0.5; });
  t.ret("M", 17, 30, 4, 4).ret("M", 11, 34, 16, 2).ret("D", 9, 36, 20, 2).ret("L", 11, 34, 12, 1).contornar();
  const g = new Tela(38, 39).elipse("A", 18.5, 15, 11.6, 11.6);
  g.elipse("B", 21, 18, 11, 11, "A").elipse("A", 16.5, 13, 10.5, 10.5, "B");
  g.elipse("G", 12, 9, 4.5, 3.6, "AB").elipse("G", 14.5, 12, 2.4, 2.6, "AB").elipse("G", 15.5, 19, 3, 4.8, "AB").elipse("G", 24, 8, 4.5, 2.6, "AB").elipse("G", 24, 14, 3.6, 4, "AB").elipse("G", 27, 21, 2, 1.6, "AB");
  g.elipse("H", 16.5, 21, 1.6, 3, "G").elipse("H", 25.5, 15.5, 2, 2.6, "G").ret("C", 11, 5, 3, 1, "ABG").ret("C", 9, 7, 2, 2, "ABG");
  t.colar(g.contornar());
  return { mapa: t.mapa(), cores: { K, A: "#4f9ed6", B: "#3576ad", C: "#d9f2ff", G: "#6fbf5f", H: "#3f8f4a", M: "#d79a3a", D: "#8f5a1e", L: "#f7d98a" } };
})();

const CHAPEU: Desenho = (() => {
  const t = new Tela(13, 12);
  t.pintar("V", (x, y) => y > 1 && y < 11 && Math.abs(x - 6) <= (y - 1) * 0.52).pintar("A", (x, y) => (x + y * 2) % 7 < 2, "V").pintar("P", (x, y) => y < 3 && Math.abs(x - 6) < 2 && y > 0).pintar("P", (x, y) => y === 10 && x % 2 === 0, "VA").contornar();
  return { mapa: t.mapa(), cores: { K, V: "#4aa3c9", A: "#ffe28a", P: "#ff8f95" } };
})();



/** A moeda. */
export const TRACA: Desenho = {
  mapa: [
    "..K......K..",
    "...K....K...",
    "KKK.KKKK.KKK",
    "KAAKKBBKKAAK",
    "KADAKBBKADAK",
    "KAAAABBAAAAK",
    ".KADAKKADAK.",
    "..KAABBAAK..",
    "...KKBBKK...",
    ".....KK.....",
  ],
  cores: { K, A: "#e8d3a4", D: "#a9793f", B: "#8a5a34" },
};


/* ---------- quadros ---------- */
const MOLDURAS = {
  ouro: { l: "#f7d98a", m: "#b9772a", d: "#7d4a18" },
  madeira: { l: "#c08a5a", m: "#83542f", d: "#54331a" },
  preta: { l: "#6b7190", m: "#2f3350", d: "#1b1e33" },
  branca: { l: "#ffffff", m: "#dfe4ee", d: "#a9b2c6" },
  verde: { l: "#a5d6a0", m: "#4a8a63", d: "#2c5a45" },
};
/** Quadro de 42 x 48 com a pintura na área de 30 x 36 que começa em (6, 6). Quem passa da moldura é cortado. */
function emoldurar(moldura: keyof typeof MOLDURAS, fundo: string, cores: Record<string, string>, pintura: (t: Tela) => void): Desenho {
  const w = 42, h = 48;
  const p = new Tela(w, h).pintar(fundo, () => true);
  pintura(p);
  const borda = (x: number, y: number) => Math.min(x, y, w - 1 - x, h - 1 - y);
  p.pintar("m", (x, y) => borda(x, y) < 6).pintar("l", (x, y) => borda(x, y) === 1 || (borda(x, y) === 3 && (x + y) % 5 < 2)).pintar("d", (x, y) => borda(x, y) === 4).pintar("K", (x, y) => borda(x, y) === 0 || borda(x, y) === 5);
  return { mapa: p.mapa(), cores: { K, ...MOLDURAS[moldura], ...cores } };
}
const ABSTRATO = emoldurar("branca", "A", { A: "#f6ecd6", R: "#e2574c", B: "#2f6fb0", Y: "#f3b93f", P: "#26304f", G: "#5aa58a" }, (t) => {
  t.elipse("R", 15, 17, 8, 8).pintar("Y", (x) => x > 15, "R").ret("B", 22, 8, 12, 14).elipse("A", 28, 15, 4, 4, "B").elipse("P", 28, 15, 2, 2, "A");
  t.poligono("G", [[8, 40], [8, 27], [22, 40]]).ret("P", 20, 25, 15, 2).ret("P", 20, 29, 11, 2).ret("P", 20, 33, 7, 2).elipse("Y", 30, 36, 4, 4).ret("R", 8, 24, 8, 1);
});
const BARCO = emoldurar("madeira", "C", { C: "#a9dcec", c: "#d8f1f5", A: "#3f93bd", B: "#2b6f9c", E: "#d6f0f6", H: "#9c4a30", h: "#6f3222", V: "#fff6e3", v: "#e8d3b0", M: "#5a3a22", R: "#e2574c" }, (t) => {
  t.ret("c", 9, 11, 10, 2).ret("c", 12, 9, 6, 2).ret("c", 25, 15, 9, 2).pintar("A", (_, y) => y > 28).pintar("B", (x, y) => y > 34 + ((x >> 2) % 2));
  t.ret("M", 20, 9, 1, 21).poligono("V", [[19, 10], [19, 26], [9, 26]]).poligono("v", [[22, 13], [22, 26], [31, 26]]).ret("R", 21, 8, 5, 2);
  t.poligono("H", [[9, 28], [33, 28], [29, 34], [13, 34]]).poligono("h", [[11, 31], [31, 31], [29, 34], [13, 34]], "H");
  t.ret("E", 8, 34, 5, 1).ret("E", 27, 35, 6, 1).ret("E", 14, 38, 7, 1).ret("E", 26, 39, 5, 1);
});
const FRUTAS = emoldurar("ouro", "F", { F: "#6b4a3d", f: "#7f5a48", T: "#c98a4f", t: "#9c6434", V: "#6fa3b8", v: "#4d7d92", R: "#d9433f", r: "#f08a7a", Y: "#f3c542", y: "#c9922a", U: "#7a4a9c", u: "#a67cc4", G: "#5a9c4a" }, (t) => {
  t.pintar("f", (x, y) => (x * 3 + y * 7) % 23 < 2).pintar("T", (_, y) => y > 33).pintar("t", (x, y) => y > 33 && (y === 37 || (y === 35 && x % 9 < 5)));
  t.elipse("Y", 27, 19, 3, 8, undefined, -0.7).elipse("y", 28, 21, 1.5, 6, "Y", -0.7).elipse("R", 16, 21, 5, 5).elipse("r", 14.5, 19.5, 1.5, 1.5, "R").ret("G", 16, 14, 3, 2).elipse("R", 23, 24, 4.5, 4.5).elipse("r", 22, 22.5, 1.2, 1.2, "R");
  for (const [x, y] of [[10, 25], [13, 26], [9, 28], [12, 29], [10, 31]]) t.elipse("U", x, y, 2, 2).ret("u", x - 1, y - 1, 1, 1);
  t.poligono("V", [[12, 27], [33, 27], [28, 36], [17, 36]]).ret("V", 18, 35, 9, 2).pintar("v", (x, y) => x + (y - 27) * 0.5 > 28, "V").ret("v", 14, 29, 16, 1, "V");
});
const NOITE = emoldurar("preta", "1", { "1": "#1d2350", "2": "#2c3878", "3": "#46599f", S: "#fff3b8", N: "#f4f7ff", M: "#55659c", P: "#1d3b3a", p: "#2c5a4c" }, (t) => {
  t.pintar("2", (_, y) => y > 17).pintar("3", (_, y) => y > 25).elipse("S", 28, 14, 5, 5).elipse("1", 30.5, 12.5, 4.4, 4.4, "S");
  for (const [x, y] of [[9, 9], [14, 13], [19, 8], [11, 19], [21, 17], [33, 22], [17, 22]]) t.ret("S", x, y, 1, 1);
  t.poligono("M", [[5, 36], [14, 21], [24, 36]]).poligono("N", [[10, 28], [14, 21], [18.5, 28], [15, 26], [13, 28]], "M").poligono("M", [[17, 36], [28, 24], [38, 36]]).poligono("N", [[24, 28.5], [28, 24], [32, 28.5], [28, 27.5]], "M");
  t.pintar("P", (x, y) => y > 41 - 5 - (3 - Math.abs((x % 6) - 3)) * 1.6).pintar("p", (x, y) => y > 39 && x % 6 === 3, "P");
});
const FAMILIA = emoldurar("verde", "f", { f: "#e9d3b5", g: "#d8bb93", E: "#1a1318", S: "#c9a98a", M: "#43302c", C: "#b3a8a1", D: "#6d625f", W: "#f6f3ee", P: "#2f2a2e", L: "#d9924f", b: "#8fd3ee", a: "#c6c75a", n: "#b9786a" }, (t) => {
  t.pintar("g", (x, y) => (x + y) % 8 === 0);
  const rosto = (x: number, y: number, cor: string, orelha: string, olho: string, marca: (r: Tela) => void, corpo: string) => {
    const r = new Tela(42, 48).elipse(corpo, x, y + 13, 7, 8).poligono(orelha, [[x - 6, y], [x - 6, y - 8], [x - 1, y - 4]]).poligono(orelha, [[x + 7, y], [x + 7, y - 8], [x + 2, y - 4]]).elipse(cor, x, y, 6.6, 5.4);
    marca(r);
    r.contornar().ret(olho, x - 4, y - 1, 2, 2).ret(olho, x + 3, y - 1, 2, 2).ret("E", x - 3, y - 1, 1, 2).ret("E", x + 3, y - 1, 1, 2).ret("n", x, y + 2, 1, 1);
    t.colar(r);
  };
  rosto(21, 17, "S", "M", "b", (r) => r.elipse("M", 21, 18.5, 5, 3.6, "S"), "S");
  rosto(13, 30, "C", "C", "b", (r) => r.elipse("W", 13, 33, 4.5, 2.6, "C").elipse("W", 13, 42, 3.5, 6, "C").ret("D", 11, 25, 1, 3, "C").ret("D", 13, 25, 1, 3, "C").ret("D", 15, 25, 1, 3, "C"), "C");
  rosto(28, 30, "L", "P", "a", (r) => r.elipse("P", 24, 29, 3.6, 4, "L").ret("W", 27, 24, 3, 6, "LP").elipse("W", 28, 33, 4.5, 2.4, "LP").elipse("W", 28, 42, 3.5, 6, "P"), "P");
});

/* ---------- objetos ---------- */
const VELA = doisQuadros((q) => {
  const t = new Tela(26, 36);
  t.ret("L", 8, 12, 9, 19).ret("W", 9, 12, 2, 19).ret("X", 15, 12, 2, 19).ret("L", 7, 14, 2, 6).ret("W", 12, 11, 4, 2);
  t.elipse("M", 12, 31, 10, 2.6).ret("D", 5, 33, 15, 2).poligono("M", [[21, 27], [25, 27], [25, 32], [21, 32]]).pintar(".", (x, y) => x > 21 && x < 24 && y > 27 && y < 31).contornar();
  t.ret("K", 12, 9, 1, 3).elipse("O", 12 + (q ? 0.6 : -0.2), 5.5, 2.6, q ? 4.4 : 5).elipse("Y", 12 + (q ? 0.4 : 0), 6.5, 1.5, 2.8);
  return t;
}, { L: "#f3e3c0", W: "#fff8e6", X: "#d8bd8d", M: "#d79a3a", D: "#8f5a1e", O: "#f28c38", Y: "#fff0a0" });
const CACTO: Desenho = (() => {
  const t = new Tela(30, 38);
  t.elipse("G", 14, 15, 5.5, 12).ret("G", 9, 15, 11, 9).elipse("G", 5, 14, 2.6, 4).ret("G", 3, 14, 5, 4).ret("G", 4, 17, 7, 3).elipse("G", 24, 10, 2.6, 4).ret("G", 22, 10, 5, 4).ret("G", 18, 13, 8, 3);
  t.pintar("H", (x, y) => (x === 12 || x === 16) && y > 5, "G").pintar("J", (x, y) => (x * 2 + y * 3) % 9 === 0, "GH").elipse("F", 14, 3, 3, 2).ret("f", 14, 2, 1, 2);
  t.contornar();
  const v = new Tela(30, 38).ret("V", 6, 24, 17, 4).poligono("V", [[7, 28], [22, 28], [20, 37], [9, 37]]).pintar("W", (x) => x < 10, "V").pintar("X", (x) => x > 19, "V").ret("B", 10, 31, 10, 2, "V").contornar().ret("K", 6, 27, 17, 1);
  return { mapa: t.colar(v).mapa(), cores: { K, G: "#5fae5c", H: "#3a7d48", J: "#d6f0b0", F: "#f07a9a", f: "#ffd95c", V: "#5f7fc0", W: "#90abe0", X: "#42599a", B: "#e6ecfb" } };
})();
const CAFE = doisQuadros((q) => {
  const t = new Tela(32, 34);
  t.elipse("P", 14, 31, 13, 2.4).elipse("V", 24, 21, 4.5, 4.5).elipse(".", 24, 21, 2.3, 2.3);
  t.ret("V", 5, 14, 18, 13).poligono("V", [[5, 26], [23, 26], [20, 31], [8, 31]]).ret("W", 6, 15, 3, 12, "V").ret("X", 20, 15, 3, 12, "V").elipse("V", 13.5, 14, 9, 2.4).elipse("C", 13.5, 14, 7.5, 1.5);
  t.ret("R", 12, 19, 2, 2).ret("R", 15, 19, 2, 2).ret("R", 12, 21, 5, 1).ret("R", 13, 22, 3, 1).ret("R", 14, 23, 1, 1).contornar();
  for (const x of [9, 14, 19]) for (let y = 1; y < 10; y++) if ((y + x) % 11 > 1) t.ret("S", x + ([0, 1, 1, 0][(y + (q ? 2 : 0)) % 4]), y, 1, 1);
  return t;
}, { V: "#f4f0ea", W: "#ffffff", X: "#cdc5bb", C: "#6b3f22", P: "#d9d2c8", R: "#e2475a", S: "#ffffff" });
const AMPULHETA = doisQuadros((q) => {
  const t = new Tela(26, 38);
  t.ret("M", 2, 1, 22, 4).ret("M", 2, 33, 22, 4).ret("L", 2, 1, 22, 1).ret("L", 2, 33, 22, 1).ret("D", 3, 5, 2, 28).ret("D", 21, 5, 2, 28);
  t.poligono("V", [[6, 5], [20, 5], [20, 11], [14, 19], [20, 27], [20, 33], [6, 33], [6, 27], [12, 19], [6, 11]]).contornar();
  t.pintar("A", (x, y) => y > 9 && y < 19 && Math.abs(x - 12.5) < (19 - y) * 0.85, "V").pintar("A", (x, y) => y > 25 && Math.abs(x - 12.5) < (y - 24) * 0.95, "V").pintar("A", (x, y) => (x === 12 || x === 13) && y > 17 && y < 27 && (y + (q ? 1 : 0)) % 2 === 0, "V").ret("B", 8, 7, 1, 4, "V").ret("B", 8, 27, 1, 3, "VA");
  return t;
}, { M: "#9c5f2e", L: "#d09355", D: "#6f3f1c", V: "#cfeaf2", A: "#f0c060", B: "#ffffff" });
const AQUARIO = doisQuadros((q) => {
  const t = new Tela(40, 36);
  t.elipse("V", 19.5, 20, 17.5, 15).pintar(".", (_, y) => y < 8 || y > 33).pintar("A", (_, y) => y > 12, "V").pintar("P", (x, y) => y > 29 + ((x >> 1) % 2), "A").contornar().ret("K", 8, 7, 24, 1).ret("W", 9, 8, 22, 1, "V");
  for (let y = 18; y < 30; y++) t.ret("G", 9 + ((y + (q ? 2 : 0)) % 4 < 2 ? 0 : 1), y, 1, 1).ret("g", 29 + ((y + (q ? 0 : 2)) % 4 < 2 ? 0 : 1), y, 1, 1, "A");
  const x = q ? 20 : 18, y = q ? 20 : 21;
  t.elipse("O", x, y, 5, 3.2).poligono("O", [[x + 4, y], [x + 9, y - 3], [x + 9, y + 4]]).ret("L", x - 1, y - 3, 2, 6, "O").ret("K", x - 3, y - 1, 1, 1).ret("W", x - 9, y - (q ? 5 : 3), 1, 1).ret("W", x - 8, y - (q ? 8 : 6), 2, 2);
  t.ret("W", 6, 15, 1, 6, "A").ret("W", 7, 13, 1, 2, "A");
  return t;
}, { V: "#e3f5fa", A: "#8fd0e6", W: "#ffffff", P: "#e9c98e", G: "#4f9c56", g: "#6cb85f", O: "#f28c38", L: "#fff0dc" });

/* ---------- para os gatos ---------- */
const COLEIRA: Desenho = (() => {
  const t = new Tela(17, 8).pintar("R", (x, y) => y < 3 + (x > 2 && x < 14 ? 1 : 0) && y > 0 && x > 0 && x < 16).ret("r", 2, 1, 13, 1, "R").contornar().colar(new Tela(17, 8).elipse("S", 8, 4.5, 2.2, 2.2).contornar());
  return { mapa: t.ret("K", 8, 5, 1, 2).mapa(), cores: { K, R: "#2f7fc0", r: "#7cc0ee", S: "#ffd95c" } };
})();
const CACHECOL: Desenho = (() => {
  const t = new Tela(23, 15).elipse("A", 11, 4, 10.4, 3.4).poligono("A", [[14, 4], [19, 4], [20, 13], [15, 13]]).pintar("B", (x, y) => (y < 7 ? x % 5 < 2 : y % 4 < 2)).pintar(".", () => false);
  const u = new Tela(23, 15).elipse("A", 11, 4, 10.4, 3.4).poligono("A", [[14, 4], [19, 4], [20, 13], [15, 13]]);
  u.pintar("B", (x, y) => t.c[y][x] === "B", "A").pintar("B", (x, y) => y === 13 && x % 2 === 0, "A");
  return { mapa: u.contornar().mapa(), cores: { K, A: "#3f9c72", B: "#f4e3b8" } };
})();
const COROA: Desenho = { mapa: [".K.....K.....K.", "KLK...KLK...KLK", "KMLK.KLMLK.KLMK", "KMMLKLMMMLKLMMK", "KMMMLMMRMMLMMMK", "KMBMMMRRRMMMBMK", "KDDDDDDDDDDDDDK", ".KKKKKKKKKKKKK."], cores: { K, M: "#f7c53f", L: "#fff0a8", D: "#c07f1e", R: "#e2475a", B: "#4aa3c9" } };
const GORRO: Desenho = (() => {
  const t = new Tela(21, 14).poligono("R", [[2, 11], [4, 4], [10, 1], [16, 3], [19, 7], [16, 6], [17, 11]]).pintar("r", (x, y) => x > 11 && y > 3, "R").ret("W", 1, 10, 18, 3).pintar("w", (x, y) => y === 12 && x % 3 === 0, "W").contornar();
  return { mapa: t.colar(new Tela(21, 14).elipse("W", 18, 7, 2, 2).contornar()).mapa(), cores: { K, R: "#d9383f", r: "#a82434", W: "#ffffff", w: "#cdd8e6" } };
})();
const BRUXO: Desenho = (() => {
  const t = new Tela(25, 17).poligono("V", [[7, 13], [11, 4], [17, 0.5], [15, 5], [18, 13]]).pintar("v", (x, y) => x > 13 && y > 4, "V").ret("M", 7, 11, 11, 2, "Vv").ret("L", 11, 11, 3, 2).elipse("V", 12, 14, 11, 1.8).ret("E", 11, 7, 1, 1).ret("E", 14, 5, 1, 1).contornar();
  return { mapa: t.mapa(), cores: { K, V: "#6a48a8", v: "#4b3180", M: "#f28c38", L: "#ffe28a", E: "#ffe28a" } };
})();

/* ---------- iluminação, presa no teto ---------- */
const LAMPADA: Desenho = (() => {
  const t = new Tela(15, 30).ret("F", 7, 0, 1, 14).ret("S", 5, 13, 5, 4).elipse("Y", 7, 21, 5.4, 5.6).elipse("W", 6, 20, 2, 2.4, "Y").contornar().ret("F", 7, 0, 1, 14).ret("s", 5, 15, 5, 1);
  return { mapa: t.ret("O", 6, 24, 3, 1).mapa(), cores: { K, F: "#2b2f45", S: "#8c93a8", s: "#5f667c", Y: "#ffe27a", W: "#fffbe0", O: "#f2a83c" } };
})();
const LUMINARIA: Desenho = (() => {
  const t = new Tela(33, 32).ret("F", 16, 0, 1, 6).elipse("P", 16, 17, 14.5, 11.5).pintar("Q", (x, y) => (y - 5) % 4 === 0 && x > 0, "P").elipse("W", 12, 14, 4, 5, "P").pintar("R", (x) => x > 25, "P").ret("D", 12, 5, 9, 2).ret("D", 12, 27, 9, 2).contornar().ret("F", 16, 0, 1, 5);
  return { mapa: t.ret("D", 16, 29, 1, 3).mapa(), cores: { K, F: "#2b2f45", P: "#fbe6b0", Q: "#e0b870", W: "#fffbe8", R: "#efcf8c", D: "#b5493c" } };
})();
const LUSTRE = doisQuadros((q) => {
  const t = new Tela(57, 32).ret("M", 28, 0, 1, 14).elipse("M", 28, 16, 3, 4);
  t.traco(() => "M", [[28, 22], [18, 25], [8, 22], [6, 18]], 1).traco(() => "M", [[28, 22], [38, 25], [48, 22], [50, 18]], 1).traco(() => "M", [[28, 22], [22, 22], [18, 18]], 0.9).traco(() => "M", [[28, 22], [34, 22], [38, 18]], 0.9).elipse("M", 28, 24, 3, 3).ret("D", 27, 27, 3, 3);
  for (const x of [6, 18, 38, 50]) t.ret("L", x - 2, 16, 5, 2).ret("V", x - 1, 11, 3, 5);
  t.ret("L", 27, 13, 1, 5, "M").contornar().ret("M", 28, 0, 1, 12);
  for (const [i, x] of [6, 18, 38, 50].entries()) t.elipse("O", x, 7.5 + ((i + q) % 2), 1.6, 3).ret("Y", x, 7 + ((i + q) % 2), 1, 3);
  return t;
}, { M: "#d79a3a", D: "#8f5a1e", L: "#f7d98a", V: "#fff3dc", O: "#f28c38", Y: "#fff0a0" });
const VENTILADOR = doisQuadros((q) => {
  const t = new Tela(84, 28).ret("F", 40, 0, 4, 9).ret("M", 35, 8, 14, 6).ret("L", 35, 8, 14, 1);
  if (q) t.poligono("A", [[35, 10], [18, 8], [16, 12], [35, 13]]).poligono("B", [[49, 10], [66, 13], [67, 17], [49, 13]]);
  else t.poligono("A", [[35, 10], [2, 9], [2, 14], [35, 13]]).poligono("B", [[49, 10], [82, 9], [82, 14], [49, 13]]);
  t.pintar("b", (_, y) => y % 3 === 0, "AB").elipse("Y", 41.5, 18, 6, 5).pintar(".", (x, y) => y < 14 && y > 13 && x < 35).elipse("W", 39, 18, 1.6, 1.8, "Y").ret("M", 35, 13, 14, 2).contornar();
  return t.ret("F", 40, 0, 4, 7).ret("D", 49, 18, 1, 8).ret("L", 49, 25, 1, 2);
}, { F: "#6f7890", M: "#8c93a8", L: "#d5dae8", A: "#a86f3f", B: "#a86f3f", b: "#83542f", Y: "#ffe9a0", W: "#ffffff", D: "#5f667c" });

/* ---------- enfeites da estante: mosaicos que se repetem na largura toda ---------- */
const fio = (t: Tela, cor: string, vao: number, queda: number) => t.pintar(cor, (x, y) => y === Math.round(queda * (1 - ((((x % vao) - vao / 2) / (vao / 2)) ** 2))));
const PISCA = doisQuadros((q) => {
  const t = fio(new Tela(40, 12), "F", 40, 5);
  const c = ["Rr", "Yy", "Gg", "Bb"];
  [4, 14, 24, 34].forEach((x, i) => {
    const y = Math.round(5 * (1 - ((x - 20) / 20) ** 2)) + 1;
    const acesa = (i + q) % 2 === 0;
    t.ret("K", x, y, 3, 1).ret(c[i][acesa ? 0 : 1], x, y + 1, 3, 3).ret(c[i][acesa ? 0 : 1], x + 1, y + 4, 1, 1);
    if (acesa) t.ret("W", x, y + 1, 1, 1);
  });
  return t;
}, { F: "#2c5a45", R: "#ff5a5a", r: "#8f2f3a", Y: "#ffd95c", y: "#8f6a24", G: "#6fe07a", g: "#2f6f3c", B: "#6cb8ff", b: "#2f4f8f", W: "#ffffff" });
const FESTAO: Desenho = (() => {
  const t = new Tela(40, 13);
  t.pintar("G", (x, y) => y < 4 + 4 * (1 - ((x - 20) / 20) ** 2) + ((x * 7) % 3) - 1).pintar("H", (x, y) => (x * 5 + y * 3) % 7 < 3, "G").pintar("J", (x, y) => (x * 3 + y * 5) % 11 === 0, "GH");
  for (const [x, y, c] of [[8, 5, "R"], [20, 8, "Y"], [32, 5, "R"]] as const) t.colar(new Tela(40, 13).elipse(c, x, y, 2.2, 2.2).contornar().ret("W", x - 1, y - 1, 1, 1));
  return { mapa: t.mapa(), cores: { K, G: "#3f8f4a", H: "#2c6b3c", J: "#8fce6a", R: "#e2475a", Y: "#f7c53f", W: "#ffffff" } };
})();
const BANDEIRINHAS: Desenho = (() => {
  const t = new Tela(48, 12).ret("F", 0, 0, 48, 1);
  ["R", "Y", "B", "G"].forEach((c, i) => t.pintar(c, (x, y) => x >= i * 12 + 1 && x < i * 12 + 10 && y > 0 && y < 11 - Math.max(0, 4 - Math.abs(x - (i * 12 + 5)))));
  return { mapa: t.contornar().ret("F", 0, 0, 48, 1).mapa(), cores: { K, F: "#f4e3b8", R: "#e2574c", Y: "#f7c53f", B: "#4aa3c9", G: "#5aa55a" } };
})();
const HERA: Desenho = (() => {
  const t = new Tela(48, 13).pintar("H", (x, y) => y === (x % 8 < 4 ? 0 : 1));
  for (const [x, n] of [[4, 3], [14, 1], [23, 4], [33, 2], [42, 3]]) for (let k = 0; k < n; k++) {
    const cx = x + (k % 2 ? 2 : -1), cy = 2 + k * 2.8;
    t.colar(new Tela(48, 13).elipse(k % 2 ? "H" : "G", cx, cy, 2.6, 1.9).ret("J", cx - 1, Math.round(cy) - 1, 2, 1));
  }
  return { mapa: t.mapa(), cores: { K, G: "#57b05a", H: "#2e7a4b", J: "#a6dd7a" } };
})();
const MORCEGOS = doisQuadros((q) => {
  const t = new Tela(56, 13).pintar("T", (x, y) => x < 14 && (x === 0 || y === 0 || x === y || (x + y === 6) || (x + y === 11)) && x + y < 13);
  const m = q ? ["KK.......KK", ".KKK.K.KKK.", "..KKKKKKK..", "...KYKYK...", "....KKK...."] : ["...........", ".K.K.K.K.K.", "KKKKKKKKKKK", "KK.KYKYK.KK", "K...KKK...K"];
  for (const [x, y] of [[20, 5], [40, 3]]) { t.ret("T", x + 5, 0, 1, y + 1); m.forEach((l, j) => [...l].forEach((c, i) => { if (c !== ".") t.ret(c === "K" ? "M" : c, x + i, y + j, 1, 1); })); }
  return t;
}, { T: "#cfd3e6", M: "#2a2140", Y: "#ffd95c" });
const VARAL = doisQuadros((q) => {
  const t = fio(new Tela(32, 13), "F", 32, 4);
  [5, 16, 27].forEach((x, i) => {
    const y = Math.round(4 * (1 - ((x - 16) / 16) ** 2)) + 1;
    t.ret("F", x, y, 1, 2).elipse("Y", x, y + 4, 2, 2.4).ret("W", x - 1, y + 3, 1, (i + q) % 3 === 0 ? 2 : 1).ret("O", x, y + 6, 1, 1);
  });
  return t;
}, { F: "#4a3a2c", Y: "#ffdf80", W: "#fffdf0", O: "#f2a83c" });
const NEVE: Desenho = (() => {
  const t = new Tela(48, 10).pintar("W", (x, y) => y < 4 + [0, 1, 2, 2, 1, 0, 0, 1, 3, 4, 3, 1, 0, 0, 1, 1][x % 16] + (x > 30 && x < 34 ? 2 : 0)).pintar("w", (x, y) => !!y && (x * 5 + y * 3) % 13 === 0, "W");
  t.pintar("w", (x, y) => t.c[y + 1]?.[x] === ".", "W");
  return { mapa: t.mapa(), cores: { K, W: "#ffffff", w: "#c3d6ec" } };
})();

/** Papéis de parede e fitas de LED não têm desenho: são feitos em styles.css. */
export const ARTES: Partial<Record<ItemId, Desenho>> = {
  quadro: QUADRO, retrato: RETRATO, abstrato: ABSTRATO, barco: BARCO, frutas: FRUTAS, noite: NOITE, familia: FAMILIA,
  planta: PLANTA, globo: GLOBO, vela: VELA, cacto: CACTO, cafe: CAFE, ampulheta: AMPULHETA, aquario: AQUARIO,
  laco: LACO, coleira: COLEIRA, cachecol: CACHECOL, chapeu: CHAPEU, coroa: COROA, gorro: GORRO, bruxo: BRUXO,
  lampada: LAMPADA, luminaria: LUMINARIA, lustre: LUSTRE, ventilador: VENTILADOR,
  pisca: PISCA, festao: FESTAO, bandeirinhas: BANDEIRINHAS, hera: HERA, morcegos: MORCEGOS, varal: VARAL, neve: NEVE,
};
