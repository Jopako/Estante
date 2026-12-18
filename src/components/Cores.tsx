import { useId } from "react";

/** Bolinhas de cor prontas + seletor livre. */
export function Cores({ opcoes, valor, aoEscolher }: { opcoes: [string, string][]; valor: string; aoEscolher: (hex: string) => void }) {
  const id = useId();
  return (
    <div className="swatches">
      {opcoes.map(([nome, hex]) => (
        <button key={hex} className="sw" type="button" title={nome} aria-label={nome} aria-pressed={hex.toLowerCase() === valor.toLowerCase()} style={{ background: hex }} onClick={() => aoEscolher(hex)} />
      ))}
      <label className="pick" htmlFor={id}>Outra cor <input id={id} type="color" value={valor} onChange={(e) => aoEscolher(e.target.value)} /></label>
    </div>
  );
}
