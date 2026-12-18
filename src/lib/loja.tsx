import type { ItemId } from "../domain/loja";
import { Tela } from "./tela";
import { caminhos, espelhar, type Mapa } from "./pixel";

/* Desenhos da loja. Mesma ideia dos gatos: cada letra é um pixel e tem uma cor. */

interface Desenho { mapa: Mapa; cores: Record<string, string> }
const K = "var(--contorno)";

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
  return { mapa: t.mapa(), cores: { K, G: "#57b05a", H: "#2e7a4b", J: "#a6dd7a", V: "#d2734a", W: "#f2a27a", X: "#9c4a30", B: "#f4dcb0" } };
})();

const LACO: Desenho = {
  mapa: [".KKK.......KKK.", "KMMMKK...KKMMMK", "KMLMMMKKKMMMLMK", "KMDDMMKLKMMDDMK", "KMMMMMKKKMMMMMK", "KMMMKK...KKMMMK", ".KKK.......KKK."],
  cores: { K, M: "#e2475a", D: "#a52740", L: "#ff9aa0" },
};

const CEU: Desenho = {
  mapa: [
    "KKKKKKKKKKKKKKKKKKKK",
    "KPPPPPPPPPPPPPPPPPPK",
    "KPPPPPPPPPPPPPEPPPPK",
    "KPPPEEEPPPPPPEEEPPPK",
    "KPPEEEPPPPPPPPEPPPPK",
    "KPPEEPPPPPPPPPPPPPPK",
    "KPPEEEPPEPPPPPPPPPPK",
    "KPPPEEEPPPPPPPPEPPPK",
    "KPPPPPPPPPPPPPPPPPPK",
    "KPPPPPPPPPPPEEEPPPPK",
    "KPPEPPPPPPPEEEPPPPPK",
    "KPEEEPPPPPPEEPPPPPPK",
    "KPPEPPPPPPPEEEPPEPPK",
    "KPPPPPPPEPPPEEEPPPPK",
    "KPPPPPPPPPPPPPPPPPPK",
    "KKKKKKKKKKKKKKKKKKKK",
    "KQPQPQPQPQPQPQPQPQPK",
    "KPQPQPQPQPQPQPQPQPQK",
    ".KKKKKKKKKKKKKKKKKK.",
  ],
  cores: { K, P: "#5a6bc0", Q: "#3d4a94", E: "#ffe28a" },
};

/** Lagartixa mercadora: focinho fino, pintas, chapéu, colete e o rabo enrolado atrás. */
const LAGARTIXA: Desenho = (() => {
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

/** A moeda. */
const TRACA: Desenho = {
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

function desenhar({ mapa, cores }: Desenho) {
  return Object.entries(caminhos(mapa)).map(([c, d]) => <path key={c} d={d} fill={cores[c]} />);
}
function Arte({ desenho, px, className }: { desenho: Desenho; px: number; className?: string }) {
  const w = desenho.mapa[0].length, h = desenho.mapa.length;
  return <svg className={className} width={w * px} height={h * px} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" shapeRendering="crispEdges">{desenhar(desenho)}</svg>;
}

const ARTES: Record<ItemId, Desenho> = { quadro: QUADRO, planta: PLANTA, laco: LACO, ceu: CEU };
export const ArteDoItem = ({ item, px = 3 }: { item: ItemId; px?: number }) => <Arte desenho={ARTES[item]} px={px} className={`arte arte-${item}`} />;
/** Para desenhar por cima de um gato, na grade de pixels dele. */
export const AcessorioNoGato = ({ item, x, y }: { item: ItemId; x: number; y: number }) => <g transform={`translate(${x} ${y})`}>{desenhar(ARTES[item])}</g>;
export const Traca = ({ px = 2 }: { px?: number }) => <Arte desenho={TRACA} px={px} className="traca" />;
export const Lagartixa = ({ px = 3 }: { px?: number }) => (
  <svg className="lagartixa" width={32 * px} height={LAGARTIXA.mapa.length * px} viewBox={`0 0 32 ${LAGARTIXA.mapa.length}`} aria-hidden="true" shapeRendering="crispEdges">
    {desenhar(LAGARTIXA)}
    <path className="palpebra" d="M3 6h5v3h-5zM16 6h5v3h-5z" fill="#ecc45a" />
    <path className="palpebra" d="M3 8h5v1h-5zM16 8h5v1h-5z" fill={K} />
  </svg>
);
