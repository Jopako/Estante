import { useEffect, useRef, useState } from "react";
import { degraus, discoPath, Pix, type NomeIcone } from "../lib/pixel";

export const ROTAS = ["estante", "lista", "resenhas", "estatisticas", "personalizacao", "perfil"] as const;
export type Rota = (typeof ROTAS)[number];

/** Opções da roda. O Perfil fica na foto, no alto da tela. */
const OPCOES: { rota: Rota; nome: string; icone: NomeIcone }[] = [
  { rota: "estante", nome: "Estante", icone: "estante" },
  { rota: "lista", nome: "Quero ler", icone: "lista" },
  { rota: "resenhas", nome: "Resenhas", icone: "resenhas" },
  { rota: "estatisticas", nome: "Números", icone: "numeros" },
  { rota: "personalizacao", nome: "Decorar", icone: "decorar" },
];
const N = OPCOES.length;
/** Cada opção aparece duas vezes no disco, então sempre há cinco na metade visível. */
const VAGAS = N * 2;
const GRAUS = 360 / VAGAS;
/** O disco é um círculo em degraus de 4 px. */
const RAIO = 42;
/** Três anéis de 1 pixel e o miolo, separados para o miolo poder ficar transparente. */
const DISCO = [0, 1, 2, 3].map((n) => discoPath(RAIO - n, RAIO, RAIO, true) + (n < 3 ? discoPath(RAIO - n - 1, RAIO, RAIO, true) : ""));
const RECORTE = (() => {
  const l = degraus(RAIO), esq: string[] = [], dir: string[] = [];
  l.forEach((w, y) => {
    for (const b of [y, y + 1]) { esq.unshift(`${(RAIO - w) * 4}px ${b * 4}px`); dir.push(`${(RAIO + w) * 4}px ${b * 4}px`); }
  });
  return `polygon(${[...dir, ...esq].join(",")})`;
})();
const modulo = (a: number, b: number) => ((a % b) + b) % b;

export function Roda({ rota, aoAdicionar }: { rota: Rota; aoAdicionar: () => void }) {
  const atual = OPCOES.findIndex((o) => o.rota === rota);
  /** Quantas vagas o disco já girou. Não volta a zero, para girar sempre pelo caminho mais curto. */
  const [passo, setPasso] = useState(Math.max(0, atual));
  const [arrasto, setArrasto] = useState<number | null>(null);
  const ref = useRef<HTMLElement>(null);
  const inicio = useRef<{ angulo: number; moveu: boolean } | null>(null);
  const ignorarClique = useRef(false);
  const passoRef = useRef(passo);
  passoRef.current = passo;

  useEffect(() => {
    if (atual < 0) return;
    setPasso((p) => {
      let d = modulo(atual - p, N);
      if (d > N / 2) d -= N;
      return p + d;
    });
  }, [atual]);

  const irPara = (p: number) => {
    setPasso(p);
    location.hash = OPCOES[modulo(p, N)].rota;
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let ultimo = 0;
    const girar = (ev: WheelEvent) => {
      ev.preventDefault();
      const d = Math.abs(ev.deltaY) > Math.abs(ev.deltaX) ? ev.deltaY : ev.deltaX;
      if (Math.abs(d) < 4 || ev.timeStamp - ultimo < 260) return;
      ultimo = ev.timeStamp;
      irPara(passoRef.current + Math.sign(d));
    };
    el.addEventListener("wheel", girar, { passive: false });
    return () => el.removeEventListener("wheel", girar);
  }, []);

  const anguloDe = (ev: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return (Math.atan2(ev.clientX - (r.left + r.width / 2), r.bottom - ev.clientY) * 180) / Math.PI;
  };

  const soltar = () => {
    const i = inicio.current;
    inicio.current = null;
    if (i?.moveu) {
      ignorarClique.current = true;
      setTimeout(() => { ignorarClique.current = false; }, 0);
      const p = Math.round(passo - (arrasto ?? 0) / GRAUS);
      if (p !== passo) irPara(p);
    }
    setArrasto(null);
  };

  const giro = -passo * GRAUS + (arrasto ?? 0);

  return (
    <nav
      ref={ref}
      className={"roda" + (rota === "estante" ? " na-madeira" : "") + (arrasto !== null ? " arrastando" : "")}
      style={{ clipPath: RECORTE }}
      aria-label="Menu principal"
      onKeyDown={(ev) => {
        const d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        ev.preventDefault();
        irPara(passo + d);
        requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>("[aria-current]")?.focus());
      }}
      onPointerDown={(ev) => { if (ev.button === 0) inicio.current = { angulo: anguloDe(ev), moveu: false }; }}
      onPointerMove={(ev) => {
        const i = inicio.current;
        if (!i) return;
        const d = anguloDe(ev) - i.angulo;
        if (!i.moveu && Math.abs(d) < 5) return;
        if (!i.moveu) { i.moveu = true; ref.current?.setPointerCapture(ev.pointerId); }
        setArrasto(Math.max(-90, Math.min(90, d)));
      }}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      onClickCapture={(ev) => { if (ignorarClique.current) { ev.preventDefault(); ev.stopPropagation(); } }}
    >
      <svg className="roda-disco" viewBox={`0 0 ${RAIO * 2} ${RAIO}`} aria-hidden="true" shapeRendering="crispEdges">
        {DISCO.map((d, i) => <path key={i} className={`d${i}`} d={d} />)}
        <path className="roda-marca" d={`M${RAIO - 3} 2h6v1h-6zM${RAIO - 2} 3h4v1h-4zM${RAIO - 1} 4h2v1h-2z`} />
      </svg>
      {Array.from({ length: VAGAS }, (_, i) => {
        const o = OPCOES[i % N];
        const distancia = modulo(i - passo + N, VAGAS) - N;
        const visivel = Math.abs(distancia) <= 2;
        const ativa = distancia === 0 && atual >= 0;
        return (
          <a
            key={i}
            href={`#${o.rota}`}
            className="roda-item"
            draggable={false}
            aria-current={ativa ? "page" : undefined}
            aria-hidden={!visivel}
            tabIndex={visivel ? 0 : -1}
            style={{ ["--a" as string]: `${i * GRAUS + giro}deg` }}
          >
            <Pix nome={o.icone} />
            {o.nome}
          </a>
        );
      })}
      <button className="roda-centro" type="button" aria-label="Adicionar livro" title="Adicionar livro" onClick={aoAdicionar}>
        <svg className="roda-botao" viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges"><path className="b0" d={discoPath(8, 8, 8) + discoPath(7, 8, 8)} /><path className="b1" d={discoPath(7, 8, 8)} /></svg>
        <Pix nome="mais" />
      </button>
    </nav>
  );
}
