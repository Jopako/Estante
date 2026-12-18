import { Pix } from "../lib/pixel";

/** Cinco estrelas clicáveis. Clicar de novo na nota atual tira a nota. */
export function Nota({ valor, aoMudar }: { valor: number; aoMudar: (n: number) => void }) {
  return (
    <div className="nota" role="group" aria-label="Nota">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" className={n <= valor ? "cheia" : ""} aria-pressed={n === valor} aria-label={`${n} de 5`} onClick={() => aoMudar(n === valor ? 0 : n)}><Pix nome="estrela" /></button>
      ))}
    </div>
  );
}

export function Estrelas({ nota }: { nota: number }) {
  return <span className="stars" role="img" aria-label={`Nota ${nota} de 5`}>{[1, 2, 3, 4, 5].map((n) => <span key={n} className={n <= nota ? "cheia" : ""}><Pix nome="estrela" /></span>)}</span>;
}
