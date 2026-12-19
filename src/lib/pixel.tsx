import { useEffect, useState } from "react";

/* Desenhos em pixel art. Cada desenho é uma lista de linhas; cada letra é um pixel. */

export type Mapa = string[];

/** Junta os pixels de uma mesma letra num só caminho SVG. "." e espaço são vazios. */
export function caminhos(mapa: Mapa): Record<string, string> {
  const out: Record<string, string> = {};
  mapa.forEach((linha, y) => {
    for (let x = 0; x < linha.length; ) {
      const c = linha[x];
      let n = 1;
      while (linha[x + n] === c) n++;
      if (c !== "." && c !== " ") out[c] = (out[c] ?? "") + `M${x} ${y}h${n}v1h-${n}z`;
      x += n;
    }
  });
  return out;
}

/** Completa a metade direita espelhando a esquerda. */
export const espelhar = (metade: Mapa): Mapa => metade.map((l) => l + [...l].reverse().join(""));

/** Círculo em degraus, com raio em pixels do desenho. Devolve a meia largura de cada linha, do topo ao centro. */
export const degraus = (raio: number): number[] =>
  Array.from({ length: raio }, (_, y) => Math.max(1, Math.round(Math.sqrt(raio * raio - (raio - y - 0.5) ** 2))));

export function discoPath(raio: number, cx: number, cy: number, meio = false): string {
  const linhas = degraus(raio);
  const todas = meio ? linhas : [...linhas, ...[...linhas].reverse()];
  return todas.map((w, i) => `M${cx - w} ${cy - raio + i}h${w * 2}v1h-${w * 2}z`).join("");
}

const ICONES = {
  estante: ["............", ".##..#......", ".##..#..##..", ".##.##..##..", ".##.##.###..", "############", "............", "..#.##...##.", "..#.##.#.##.", ".##.##.#.##.", ".##.##.#.##.", "############"],
  lista: ["..########..", "..########..", "..##....##..", "..########..", "..##...###..", "..########..", "..########..", "..########..", "..########..", "..###..###..", "..##....##..", "..#......#.."],
  resenhas: ["............", ".##########.", "############", "##........##", "############", "##.....#####", "############", "############", ".##########.", "..###.......", "..##........", "..#........."],
  numeros: ["............", ".........##.", ".........##.", ".....##..##.", ".....##..##.", ".....##..##.", ".##..##..##.", ".##..##..##.", ".##..##..##.", ".##..##..##.", "............", "############"],
  decorar: ["..........##", ".........###", "........###.", ".......###..", "......###...", ".....###....", "..##.##.....", ".####.......", ".####.......", "#####.......", "####........", "............"],
  mais: ["....##....", "....##....", "....##....", "....##....", "##########", "##########", "....##....", "....##....", "....##....", "....##...."],
  antes: [".....##.", "....###.", "...###..", "..###...", ".###....", ".###....", "..###...", "...###..", "....###.", ".....##."],
  depois: [".##.....", ".###....", "..###...", "...###..", "....###.", "....###.", "...###..", "..###...", ".###....", ".##....."],
  fechar: ["##......##", "###....###", ".###..###.", "..######..", "...####...", "...####...", "..######..", ".###..###.", "###....###", "##......##"],
  filtrar: ["############", "############", ".##########.", "..########..", "...######...", "....####....", "....####....", "....####....", "....####....", "....###.....", "....##......"],
  luz: ["...######...", "..########..", ".##.#######.", ".#.########.", ".#.########.", ".##########.", "..########..", "...######...", "....####....", "............", "....####....", "....####...."],
  estrela: [".....#.....", ".....#.....", "....###....", "....###....", "###########", ".#########.", "..#######..", "..#######..", "..#######..", ".####.####.", ".##.....##."],
  livro: [".##########.", "############", "##........##", "##.######.##", "##........##", "##.####...##", "##........##", "##........##", "############", "##........##", ".##########.", "............"],
  lua: ["....#####...", "..#####.....", ".####.......", ".####.......", "####........", "####........", "####........", "#####.....#.", ".#####...##.", ".##########.", "..########..", "....####...."],
  folha: ["........####", "....########", "..##########", ".########.##", ".#######.###", "#######.###.", "######.####.", "#####.####..", "####.####...", "##.######...", "#.####......", "#..........."],
  montanha: ["............", "......#.....", ".....###....", "....##.##...", "....#...#...", "...##.#.##..", "..#########.", "..##########", ".###########", "############", "############", "............"],
  chave: ["............", ".####.......", "##..##......", "#....#######", "#....#######", "##..##..#.#.", ".####...#.#.", "............"],
} satisfies Record<string, Mapa>;
export type NomeIcone = keyof typeof ICONES;

export function Pix({ nome }: { nome: NomeIcone }) {
  const m: Mapa = ICONES[nome];
  return (
    <svg className="pix" viewBox={`0 0 ${m[0].length} ${m.length}`} aria-hidden="true" shapeRendering="crispEdges">
      <path d={caminhos(m)["#"]} />
    </svg>
  );
}

/** Ícones de perfil. */
export const GLYPHS = ["livro", "lua", "folha", "estrela"] as const satisfies readonly NomeIcone[];
export const glyph = (nome: string): NomeIcone => (GLYPHS as readonly string[]).includes(nome) ? (nome as NomeIcone) : "livro";

/**
 * Versão em pixel art de uma imagem: poucos pixels e poucas cores. Serve só para exibir;
 * a imagem original continua guardada. Enquanto converte (ou se falhar), devolve a original.
 */
export function usePixelado(url: string | undefined, largura: number): string | undefined {
  const [pronta, setPronta] = useState<{ de: string; url: string }>();
  useEffect(() => {
    if (!url) return;
    let vivo = true;
    const img = new Image();
    img.onload = () => {
      if (!vivo) return;
      const c = document.createElement("canvas");
      c.width = Math.min(largura, img.width);
      c.height = Math.max(1, Math.round((img.height / img.width) * c.width));
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, c.width, c.height);
      try {
        const d = ctx.getImageData(0, 0, c.width, c.height);
        for (let i = 0; i < d.data.length; i++) if (i % 4 !== 3) d.data[i] = Math.round(d.data[i] / 23) * 23;
        ctx.putImageData(d, 0, 0);
        setPronta({ de: url, url: c.toDataURL() });
      } catch {
        /* imagem que o navegador não deixa ler: fica a original */
      }
    };
    img.src = url;
    return () => { vivo = false; };
  }, [url, largura]);
  return pronta && pronta.de === url ? pronta.url : url;
}
