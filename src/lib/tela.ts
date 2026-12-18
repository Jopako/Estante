import { caminhos, type Mapa } from "./pixel";

/** Tela de pixels para montar desenhos com formas simples. Cada célula guarda a letra da cor; "." é vazio. */
export class Tela {
  readonly c: string[][];
  constructor(readonly w: number, readonly h: number) {
    this.c = Array.from({ length: h }, () => Array<string>(w).fill("."));
  }
  /** Pinta onde `dentro` for verdade. Com `sobre`, só por cima dessas cores. */
  pintar(cor: string, dentro: (x: number, y: number) => boolean, sobre?: string): this {
    this.c.forEach((l, y) => l.forEach((a, x) => { if ((!sobre || sobre.includes(a)) && dentro(x, y)) l[x] = cor; }));
    return this;
  }
  elipse(cor: string, cx: number, cy: number, rx: number, ry: number, sobre?: string, giro = 0): this {
    const s = Math.sin(giro), k = Math.cos(giro);
    return this.pintar(cor, (x, y) => {
      const dx = x - cx, dy = y - cy;
      return ((dx * k + dy * s) / rx) ** 2 + ((dy * k - dx * s) / ry) ** 2 <= 1;
    }, sobre);
  }
  ret(cor: string, x0: number, y0: number, w: number, h: number, sobre?: string): this {
    return this.pintar(cor, (x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h, sobre);
  }
  poligono(cor: string, p: [number, number][], sobre?: string): this {
    return this.pintar(cor, (x, y) => {
      let dentro = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [xi, yi] = p[i], [xj, yj] = p[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
      }
      return dentro;
    }, sobre);
  }
  /** Traço grosso ao longo de uma curva; a cor pode mudar no caminho (0 a 1). */
  traco(cor: (t: number) => string, pontos: [number, number][], r: number): this {
    const n = 60;
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = t * (pontos.length - 1), a = Math.min(pontos.length - 2, Math.floor(u)), f = u - a;
      const [x0, y0] = pontos[a], [x1, y1] = pontos[a + 1];
      this.elipse(cor(t), x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, r, r);
    }
    return this;
  }
  contornar(cor = "K"): this {
    const cheio = (x: number, y: number) => { const a = this.c[y]?.[x]; return !!a && a !== "." && a !== cor; };
    return this.pintar(cor, (x, y) => cheio(x - 1, y) || cheio(x + 1, y) || cheio(x, y - 1) || cheio(x, y + 1), ".");
  }
  colar(o: Tela, dx = 0, dy = 0): this {
    o.c.forEach((l, y) => l.forEach((a, x) => { if (a !== "." && this.c[y + dy]?.[x + dx] !== undefined) this.c[y + dy][x + dx] = a; }));
    return this;
  }
  mapa(): Mapa { return this.c.map((l) => l.join("")); }
  caminhos() { return caminhos(this.mapa()); }
}
