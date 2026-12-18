import { useEffect, useRef, useState } from "react";
import { PELAGENS, type Pelagem } from "../domain/types";
import { GATO_DEITADO, GATO_SENTADO } from "../lib/gatos";
import { FESTA } from "../ui";

const pelos = (p: Pelagem) => {
  const c = PELAGENS[p] ?? PELAGENS.laranja;
  return { ["--pelo" as string]: c.pelo, ["--listra" as string]: c.listra, ["--claro" as string]: c.claro, ["--olho" as string]: c.olho };
};

/** Um olho de 3 x 3 pixels. A pupila anda de pixel em pixel (--ox e --oy são inteiros). */
function Olho({ x, y, aberto }: { x: number; y: number; aberto: boolean }) {
  if (!aberto) return <path d={`M${x} ${y + 1}h1v1h-1zM${x + 1} ${y + 2}h1v1h-1zM${x + 2} ${y + 1}h1v1h-1z`} fill="var(--contorno)" />;
  return (
    <g>
      <path d={`M${x} ${y}h3v3h-3z`} fill="var(--olho)" />
      <path className="pupila" d={`M${x + 1} ${y}h1v2h-1z`} fill="#14121c" />
      <path className="palpebra" d={`M${x} ${y}h3v3h-3z`} fill="var(--pelo)" />
      <path className="palpebra" d={`M${x} ${y + 1}h3v1h-3z`} fill="var(--contorno)" />
    </g>
  );
}

const COR: Record<string, string> = { K: "var(--contorno)", F: "var(--pelo)", S: "var(--listra)", C: "var(--claro)", R: "#e59a94", N: "#e07a78" };

function Bicho({ desenho, aberto }: { desenho: typeof GATO_SENTADO | typeof GATO_DEITADO; aberto: boolean }) {
  return (
    <svg viewBox={`0 0 ${desenho.w} ${desenho.h}`} aria-hidden="true" shapeRendering="crispEdges">
      {desenho.quadros.map((q, i) => (
        <g key={i} className={`quadro q${i}`}>{Object.entries(q).map(([c, d]) => <path key={c} d={d} fill={COR[c]} />)}</g>
      ))}
      {desenho.olhos.map(([x, y]) => <Olho key={x} x={x} y={y} aberto={aberto} />)}
    </svg>
  );
}

/**
 * Os dois gatos em cima da estante. O sentado segue o cursor com os olhos e, ao ser clicado,
 * salta por cima do outro. O que dorme acorda e ronrona com carinho. Os dois pulam quando entra
 * um livro ou uma leitura termina.
 */
export function Gatos({ pelagens }: { pelagens: [Pelagem, Pelagem] }) {
  const ref = useRef<HTMLDivElement>(null);
  /** De que lado do gato que dorme o outro está: 0 esquerda, 1 direita. */
  const [lugar, setLugar] = useState(0);
  const [saltando, setSaltando] = useState(false);
  const [acordado, setAcordado] = useState(false);
  const [festa, setFesta] = useState(false);
  const relogio = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    let quadro = 0;
    const olhar = (ev: PointerEvent) => {
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(() => {
        ref.current?.querySelectorAll<HTMLElement>(".gato").forEach((g) => {
          const r = g.getBoundingClientRect();
          const dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height * 0.3);
          g.style.setProperty("--ox", `${Math.abs(dx) < 30 ? 0 : Math.sign(dx)}px`);
          g.style.setProperty("--oy", `${dy > 25 ? 1 : 0}px`);
        });
      });
    };
    let fim: ReturnType<typeof setTimeout>;
    const comemorar = () => {
      setFesta(true);
      clearTimeout(fim);
      fim = setTimeout(() => setFesta(false), 1500);
    };
    window.addEventListener("pointermove", olhar);
    window.addEventListener(FESTA, comemorar);
    return () => {
      window.removeEventListener("pointermove", olhar);
      window.removeEventListener(FESTA, comemorar);
      cancelAnimationFrame(quadro);
      clearTimeout(fim);
      clearTimeout(relogio.current);
    };
  }, []);

  const carinho = () => {
    setAcordado(true);
    clearTimeout(relogio.current);
    relogio.current = setTimeout(() => setAcordado(false), 4500);
  };

  const desperto = acordado || festa;
  return (
    <div className={"gatos" + (festa ? " festa" : "")} ref={ref}>
      <button type="button" className={"gato deitado" + (desperto ? " acordado" : "")} style={pelos(pelagens[1])} aria-label="Fazer carinho no gato que dorme" onClick={carinho}>
        {acordado && <span className="ronrom" aria-hidden="true">prrr…</span>}
        <Bicho desenho={GATO_DEITADO} aberto={desperto} />
      </button>

      <button
        type="button"
        className={"gato sentado" + (lugar ? " direita" : "") + (saltando ? " saltando" : "")}
        style={pelos(pelagens[0])}
        aria-label="Chamar o gato sentado"
        disabled={saltando}
        onClick={() => { setSaltando(true); setLugar((l) => 1 - l); setTimeout(() => setSaltando(false), 720); }}
      >
        <Bicho desenho={GATO_SENTADO} aberto />
      </button>
    </div>
  );
}
