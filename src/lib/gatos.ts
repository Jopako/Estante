import { caminhos, espelhar, type Mapa } from "./pixel";

/* K contorno, F pelo, S listra, C claro, R orelha, N focinho. Os olhos são desenhados à parte. */
const CABECA: Mapa = espelhar([
  ".KK.......",
  ".KFK......",
  ".KFFK.....",
  ".KRFFKKKKK",
  ".KRFFFFSFS",
  ".KFFFFFSFS",
  "KFFFFFFFFF",
  "KFFFFFFFFF",
  "KFFFFFFFFF",
  "KFFFFFFFFN",
  "KSSFFFFCCN",
  "KFFFFFCCCK",
  ".KSFFFCKKC",
  "..KFFFCCCC",
  "...KKKKKKK",
]);
const CORPO_SENTADO: Mapa = espelhar([
  "....KFFCCC",
  "....KFFCCC",
  "...KFFFFCC",
  "...KFFFFFC",
  "..KSSFFFFF",
  "..KFFFFFFF",
  ".KSSFFFFFK",
  ".KFFFFFFFK",
  ".KFFFFFFFK",
  ".KFCCCCFFK",
  ".KKCCCCCKK",
  "..KKKKKKKK",
]);

type Tela = string[][];
const tela = (w: number, h: number): Tela => Array.from({ length: h }, () => Array(w).fill("."));
function colar(t: Tela, m: Mapa, dx: number, dy: number) {
  m.forEach((l, y) => [...l].forEach((c, x) => { if (c !== "." && t[y + dy]) t[y + dy][x + dx] = c; }));
}
/** Cauda: blocos de 2 x 2 ao longo dos pontos, listrados. */
function cauda(t: Tela, pontos: [number, number][]) {
  pontos.forEach(([x, y], i) => {
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (t[y + b]) t[y + b][x + a] = i % 4 > 1 ? "S" : "F";
  });
}
function contornar(t: Tela) {
  const cheio = (x: number, y: number) => { const c = t[y]?.[x]; return !!c && c !== "." && c !== "K"; };
  t.forEach((l, y) => l.forEach((c, x) => {
    if (c === "." && (cheio(x - 1, y) || cheio(x + 1, y) || cheio(x, y - 1) || cheio(x, y + 1))) l[x] = "K";
  }));
}
const fechar = (t: Tela) => caminhos(t.map((l) => l.join("")));

const SENTADO = { w: 28, h: 37, base: 26 };
function sentado(pontos: [number, number][]) {
  const t = tela(SENTADO.w, SENTADO.h);
  cauda(t, pontos);
  contornar(t);
  colar(t, CORPO_SENTADO, 0, 14);
  colar(t, CABECA, 0, 0);
  return fechar(t);
}

const DEITADO = { w: 52, h: 36, base: 24 };
function deitado(pontos: [number, number][]) {
  const t = tela(DEITADO.w, DEITADO.h);
  cauda(t, pontos);
  // corpo: meia elipse apoiada no móvel
  for (let y = 4; y < 23; y++) for (let x = 8; x < 46; x++) {
    const dx = (x - 27) / 18.5, dy = (y - 17) / 12.5;
    if (y > 17 ? Math.abs(dx) <= 1 - (y > 21 ? 0.06 : 0) : dx * dx + dy * dy <= 1) t[y][x] = "F";
  }
  for (const x of [24, 30, 36]) for (let k = 0; k < 6; k++) for (const a of [0, 1]) {
    const y = 5 + k + (x > 30 ? 1 : 0);
    if (t[y][x + a + (k > 3 ? 1 : 0)] === "F") t[y][x + a + (k > 3 ? 1 : 0)] = "S";
  }
  // coxa e patas
  for (let y = 14; y < 22; y++) { const x = 33 + (y < 16 ? 2 - (y - 14) : 0); if (t[y]) t[y][x] = "S"; }
  for (let x = 35; x < 41; x++) t[13][x] = "S";
  for (let y = 20; y < 23; y++) for (let x = 24; x < 32; x++) t[y][x] = "C";
  contornar(t);
  for (let x = 24; x < 32; x++) t[19][x] = "K";
  colar(t, CABECA, 2, 9);
  return fechar(t);
}

/** Dois quadros de cada gato: só a cauda muda. */
export const GATO_SENTADO = {
  ...SENTADO,
  quadros: [
    sentado([[18, 22], [19, 22], [20, 22], [21, 23], [22, 24], [22, 25], [22, 26], [22, 27], [22, 28], [23, 29], [23, 30], [24, 31], [24, 32]]),
    sentado([[18, 22], [19, 22], [20, 22], [21, 23], [22, 24], [22, 25], [22, 26], [22, 27], [21, 28], [21, 29], [20, 30], [20, 31], [19, 32]]),
  ],
  olhos: [[3, 7], [14, 7]] as const,
};
export const GATO_DEITADO = {
  ...DEITADO,
  quadros: [
    deitado([[43, 20], [44, 20], [45, 21], [46, 22], [46, 23], [46, 24], [46, 25], [46, 26], [47, 27], [47, 28], [48, 29], [48, 30]]),
    deitado([[43, 20], [44, 20], [45, 21], [46, 22], [46, 23], [46, 24], [46, 25], [45, 26], [45, 27], [44, 28], [44, 29], [43, 30]]),
  ],
  olhos: [[5, 16], [16, 16]] as const,
};
