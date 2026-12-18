import { useState } from "react";
import { Pix } from "../lib/pixel";

const texto = (n: number) => String(n).replace(".", ",");

/** Uma estrela vazia com a parte cheia por cima, cortada na metade quando preciso. */
function Estrela({ cheia }: { cheia: number }) {
  return (
    <span className="estrela">
      <Pix nome="estrela" />
      {cheia > 0 && <span className="cheia" style={{ clipPath: cheia < 1 ? "inset(0 50% 0 0)" : undefined }}><Pix nome="estrela" /></span>}
    </span>
  );
}
const parte = (nota: number, n: number) => Math.max(0, Math.min(1, nota - n + 1));

/**
 * Nota de meia em meia estrela: a metade esquerda de cada estrela vale meia, a direita vale inteira.
 * Clicar de novo na mesma nota tira a nota. Pelo teclado, as setas mudam de 0,5 em 0,5.
 */
export function Nota({ valor, aoMudar }: { valor: number; aoMudar: (n: number) => void }) {
  const [previa, setPrevia] = useState<number | null>(null);
  const doPonteiro = (ev: React.MouseEvent<HTMLElement>, n: number) => {
    const r = ev.currentTarget.getBoundingClientRect();
    return ev.clientX - r.left < r.width / 2 ? n - 0.5 : n;
  };
  const mostrada = previa ?? valor;
  return (
    <div
      className="nota"
      role="slider"
      tabIndex={0}
      aria-label="Nota"
      aria-valuemin={0}
      aria-valuemax={5}
      aria-valuenow={valor}
      aria-valuetext={valor ? `${texto(valor)} de 5` : "sem nota"}
      onMouseLeave={() => setPrevia(null)}
      onKeyDown={(ev) => {
        const novo = { ArrowRight: valor + 0.5, ArrowUp: valor + 0.5, ArrowLeft: valor - 0.5, ArrowDown: valor - 0.5, Home: 0, End: 5 }[ev.key];
        if (novo === undefined) return;
        ev.preventDefault();
        aoMudar(Math.max(0, Math.min(5, novo)));
      }}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className="nota-alvo" onMouseMove={(ev) => setPrevia(doPonteiro(ev, n))} onClick={(ev) => { const v = doPonteiro(ev, n); aoMudar(v === valor ? 0 : v); setPrevia(null); }}>
          <Estrela cheia={parte(mostrada, n)} />
        </span>
      ))}
      <span className="nota-valor" aria-hidden="true">{mostrada ? texto(mostrada) : ""}</span>
    </div>
  );
}

export function Estrelas({ nota }: { nota: number }) {
  return <span className="stars" role="img" aria-label={`Nota ${texto(nota)} de 5`}>{[1, 2, 3, 4, 5].map((n) => <Estrela key={n} cheia={parte(nota, n)} />)}</span>;
}
