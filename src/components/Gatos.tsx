import { useEffect, useRef, useState, type CSSProperties } from "react";
import { GATOS_DA_CASA, type Arrumacao, type GatoId } from "../domain/loja";
import { GATOS } from "../lib/gatos";
import { AcessorioNoGato } from "../lib/loja";
import { FESTA } from "../ui";

/** Um olho de 4 x 4 pixels. A pupila anda de pixel em pixel (--ox e --oy são inteiros). */
function Olho({ x, y, cor, palpebra, semicerrado }: { x: number; y: number; cor: string; palpebra: string; semicerrado: boolean }) {
  if (semicerrado) return (
    <g>
      <path d={`M${x} ${y + 1}h4v1h-4z`} fill="#1a1318" />
      <path d={`M${x} ${y + 2}h4v1h-4z`} fill={cor} />
      <path d={`M${x + 2} ${y + 2}h1v1h-1z`} fill="#1a1318" />
      <path className="palpebra" d={`M${x} ${y + 2}h4v1h-4z`} fill="#1a1318" />
    </g>
  );
  return (
    <g>
      <path d={`M${x} ${y}h4v4h-4z`} fill={cor} />
      <g className="pupila"><path d={`M${x + 1} ${y}h2v3h-2z`} fill="#14121c" /><path d={`M${x + 1} ${y}h1v1h-1z`} fill="#fff" /></g>
      <path className="palpebra" d={`M${x} ${y}h4v4h-4z`} fill={palpebra} />
      <path className="palpebra" d={`M${x} ${y + 2}h4v1h-4z`} fill="#1a1318" />
    </g>
  );
}

function Bicho({ id, semicerrado = false, lugares }: { id: GatoId; semicerrado?: boolean; lugares: Arrumacao }) {
  const g = GATOS[id], pescoco = lugares[`gato-${id}`], cabeca = lugares[`gato-${id}-cabeca`];
  return (
    <svg viewBox={`0 0 ${g.w} ${g.h}`} aria-hidden="true" shapeRendering="crispEdges">
      {g.quadros.map((q, i) => (
        <g key={i} className={`quadro q${i}`}>{Object.entries(q).map(([c, d]) => <path key={c} d={d} fill={g.cores[c] ?? "var(--contorno)"} />)}</g>
      ))}
      {g.olhos.map((o) => <Olho key={o.x} x={o.x} y={o.y} cor={g.corOlho} palpebra={g.cores[o.palpebra]} semicerrado={semicerrado} />)}
      {pescoco && <AcessorioNoGato item={pescoco} x={g.pescoco[0]} y={g.pescoco[1]} />}
      {cabeca && <AcessorioNoGato item={cabeca} x={g.cabeca[0]} y={g.cabeca[1]} />}
    </svg>
  );
}

type Nomes = Partial<Record<GatoId, string>>;

/**
 * Os três gatos da casa, em cima da estante. O siamês fica deitado, de olho semicerrado, e com carinho
 * abre os olhos e ronrona. O cinza e a tricolor seguem o cursor e, ao clicar em um, trocam de lugar num
 * salto. Todos pulam quando entra um livro ou uma leitura termina.
 */
export function Gatos({ lugares, nomes }: { lugares: Arrumacao; nomes: Nomes }) {
  const ref = useRef<HTMLDivElement>(null);
  const [trocados, setTrocados] = useState(false);
  const [saltando, setSaltando] = useState<GatoId | null>(null);
  const [acordado, setAcordado] = useState(false);
  const [festa, setFesta] = useState(false);
  const soneca = useRef<ReturnType<typeof setTimeout>>();
  const pouso = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    let quadro = 0;
    const olhar = (ev: PointerEvent) => {
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(() => {
        ref.current?.querySelectorAll<HTMLElement>(".gato").forEach((g) => {
          const r = g.getBoundingClientRect();
          const dx = ev.clientX - (r.left + r.width * 0.4), dy = ev.clientY - (r.top + r.height * 0.3);
          g.style.setProperty("--ox", `${Math.abs(dx) < 40 ? 0 : Math.sign(dx)}px`);
          g.style.setProperty("--oy", `${dy > 40 ? 1 : 0}px`);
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
      clearTimeout(soneca.current);
      clearTimeout(pouso.current);
    };
  }, []);

  const carinho = () => {
    setAcordado(true);
    clearTimeout(soneca.current);
    soneca.current = setTimeout(() => setAcordado(false), 4500);
  };
  const trocar = (quem: GatoId) => {
    if (saltando) return;
    setSaltando(quem);
    setTrocados((t) => !t);
    pouso.current = setTimeout(() => setSaltando(null), 760);
  };
  const nome = (id: GatoId) => nomes[id]?.trim() || GATOS_DA_CASA[id];
  const medidas = (id: GatoId) => ({ ["--w" as string]: GATOS[id].w, ["--base" as string]: GATOS[id].base }) as CSSProperties;

  return (
    <div className={"gatos" + (festa ? " festa" : "") + (trocados ? " trocados" : "")} ref={ref}>
      <button type="button" className="gato siames" style={medidas("siames")} title={nomes.siames} aria-label={`Fazer carinho: ${nome("siames")}`} onClick={carinho}>
        {acordado && <span className="ronrom" aria-hidden="true">prrr…</span>}
        <Bicho id="siames" semicerrado={!acordado && !festa} lugares={lugares} />
      </button>
      {(["cinza", "tricolor"] as const).map((id) => (
        <button key={id} type="button" className={`gato ${id}` + (saltando ? (saltando === id ? " saltando" : " passando") : "")} style={medidas(id)} title={nomes[id]} aria-label={`Chamar: ${nome(id)}`} onClick={() => trocar(id)}>
          <Bicho id={id} lugares={lugares} />
        </button>
      ))}
    </div>
  );
}
