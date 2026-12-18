import type { CSSProperties } from "react";
import { ITENS, type ItemId } from "../domain/loja";
import { ARTES, LAGARTIXA, TRACA, type Desenho } from "./artes";
import { caminhos, type Mapa } from "./pixel";

/** Altura de um objeto em cima da estante, em pixels do desenho. */
const ALTURA_OBJETO = 39;

function Pintura({ mapa, cores }: { mapa: Mapa; cores: Record<string, string> }) {
  return <>{Object.entries(caminhos(mapa)).map(([c, d]) => <path key={c} d={d} fill={cores[c]} />)}</>;
}
function Quadros({ desenho: { mapa, mapa2, cores } }: { desenho: Desenho }) {
  if (!mapa2) return <Pintura mapa={mapa} cores={cores} />;
  return <><g className="quadro q0"><Pintura mapa={mapa} cores={cores} /></g><g className="quadro q1"><Pintura mapa={mapa2} cores={cores} /></g></>;
}
const medida = (d: Desenho) => ({ w: d.mapa[0].length, h: d.mapa.length });

function Arte({ desenho, px, className, style }: { desenho: Desenho; px: number; className?: string; style?: CSSProperties }) {
  const { w, h } = medida(desenho);
  return <svg className={className} style={style} width={w * px} height={h * px} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" shapeRendering="crispEdges"><Quadros desenho={desenho} /></svg>;
}

/** Item na sala, com 3 px por pixel. Objetos ficam apoiados na linha de baixo do espaço. */
export function ArteDoItem({ item }: { item: ItemId }) {
  const d = ARTES[item];
  if (!d) return null;
  const apoio = ITENS[item].tipo === "topo" ? { marginTop: (ALTURA_OBJETO - (d.base ?? medida(d).h)) * 3 } : undefined;
  return <Arte desenho={d} px={3} className={`arte arte-${item}`} style={apoio} />;
}

/** Item na vitrine da loja, no maior tamanho inteiro que couber. */
export function Amostra({ item }: { item: ItemId }) {
  const { tipo } = ITENS[item];
  if (tipo === "papel") return <span className="amostra-papel" data-papel={item} />;
  if (tipo === "led") return <span className="amostra-led fita" data-led={item} />;
  if (tipo === "enfeite") return <span className="amostra-enfeite"><Enfeite item={item} px={2} /></span>;
  const d = ARTES[item]!, { w, h } = medida(d);
  return <Arte desenho={d} px={Math.max(1, Math.min(6, Math.floor(Math.min(104 / h, 128 / w))))} />;
}

/** Enfeite que se repete ao longo da estante. */
export function Enfeite({ item, px = 3 }: { item: ItemId; px?: number }) {
  const d = ARTES[item];
  if (!d) return null;
  const { w, h } = medida(d), id = `enfeite-${item}-${px}`;
  return (
    <svg className={`enfeite enfeite-${item}`} width="100%" height={h * px} aria-hidden="true" shapeRendering="crispEdges">
      <defs>{[d.mapa, d.mapa2].map((m, i) => m && <pattern key={i} id={`${id}-${i}`} width={w * px} height={h * px} patternUnits="userSpaceOnUse"><g transform={`scale(${px})`}><Pintura mapa={m} cores={d.cores} /></g></pattern>)}</defs>
      <rect className={d.mapa2 ? "quadro q0" : ""} width="100%" height="100%" fill={`url(#${id}-0)`} />
      {d.mapa2 && <rect className="quadro q1" width="100%" height="100%" fill={`url(#${id}-1)`} />}
    </svg>
  );
}

/** Por cima de um gato, na grade de pixels dele. `x` é o centro; `y`, o alto (pescoço) ou a base (cabeça). */
export function AcessorioNoGato({ item, x, y }: { item: ItemId; x: number; y: number }) {
  const d = ARTES[item];
  if (!d) return null;
  const { w, h } = medida(d);
  return <g transform={`translate(${Math.round(x - w / 2)} ${ITENS[item].tipo === "cabeca" ? y - h : y})`}><Quadros desenho={d} /></g>;
}

export const Traca = ({ px = 2 }: { px?: number }) => <Arte desenho={TRACA} px={px} className="traca" />;
export const Lagartixa = ({ px = 3 }: { px?: number }) => (
  <svg className="lagartixa" width={32 * px} height={LAGARTIXA.mapa.length * px} viewBox={`0 0 32 ${LAGARTIXA.mapa.length}`} aria-hidden="true" shapeRendering="crispEdges">
    <Pintura mapa={LAGARTIXA.mapa} cores={LAGARTIXA.cores} />
    <path className="palpebra" d="M3 6h5v3h-5zM16 6h5v3h-5z" fill="#ecc45a" />
    <path className="palpebra" d="M3 8h5v1h-5zM16 8h5v1h-5z" fill="var(--contorno)" />
  </svg>
);
