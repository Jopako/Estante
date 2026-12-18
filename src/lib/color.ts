export type RGB = [number, number, number];

export function hexParaRgb(h: string): RGB {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

export function rgbParaHex(c: RGB): string {
  return "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
}

export function luminancia(c: RGB): number {
  return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
}

export function misturar(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/**
 * Cor dominante de uma imagem (RGBA). Histograma em 16 níveis por canal, ignora quase branco,
 * quase preto e pixels transparentes, e favorece cores saturadas para a lombada não ficar cinza.
 */
export function corDominante(rgba: Uint8ClampedArray, passo = 16): RGB | null {
  const bins = new Map<string, { n: number; r: number; g: number; b: number; s: number }>();
  for (let k = 0; k < rgba.length; k += passo) {
    if (rgba[k + 3] < 125) continue;
    const r = rgba[k], g = rgba[k + 1], b = rgba[k + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mn > 238 || mx < 14) continue;
    const key = `${r >> 4},${g >> 4},${b >> 4}`;
    const e = bins.get(key) ?? { n: 0, r: 0, g: 0, b: 0, s: mx - mn };
    e.n++; e.r += r; e.g += g; e.b += b;
    bins.set(key, e);
  }
  let melhor: { sc: number; e: { n: number; r: number; g: number; b: number } } | null = null;
  for (const e of bins.values()) {
    const sc = e.n * (1 + (e.s / 255) * 0.6);
    if (!melhor || sc > melhor.sc) melhor = { sc, e };
  }
  if (!melhor) return null;
  const { e } = melhor;
  return [e.r / e.n, e.g / e.n, e.b / e.n];
}

export interface CoresLombada {
  c1: string;
  c2: string;
  texto: string;
}

export function coresDaLombada(hex: string): CoresLombada {
  const base = hexParaRgb(hex);
  return {
    c1: hex,
    c2: rgbParaHex(misturar(base, [0, 0, 0], 0.34)),
    texto: luminancia(base) > 0.58 ? "#1c160d" : "#fbf5ea",
  };
}

/** Cor de lombada determinística, usada quando o livro não tem capa. */
export function corPorTexto(seed: string): string {
  let h = 7;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const hue = h % 360;
  const s = 0.45 + ((h >> 4) % 20) / 100;
  const l = 0.26 + ((h >> 9) % 14) / 100;
  const k = (n: number) => (n + hue / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbParaHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}

/** Extrai a cor dominante de uma capa (Blob). Devolve null se não der para ler. */
export async function corDaCapa(blob: Blob): Promise<string | null> {
  try {
    const bmp = await createImageBitmap(blob);
    const c = document.createElement("canvas");
    c.width = 120;
    c.height = 180;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(bmp, 0, 0, 120, 180);
    const dom = corDominante(ctx.getImageData(0, 0, 120, 180).data);
    return dom ? rgbParaHex(dom) : null;
  } catch {
    return null;
  }
}
