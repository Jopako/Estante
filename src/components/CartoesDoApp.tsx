import { useEffect, useState } from "react";
import { abrirPagina, abrirPastaDasCopias, guardarChave, situacaoDaCopia, temChaves, type SituacaoDaCopia, type TemChaves } from "../lib/nativo";
import { aviso } from "../ui";

/* Cartões do Perfil que só existem no app de computador. */

const quando = (ms: number) => new Date(ms).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Parte do cartão de backup: onde estão as cópias que o app faz sozinho. */
export function CopiaAutomatica() {
  const [s, setS] = useState<SituacaoDaCopia>();
  useEffect(() => {
    const ver = () => void situacaoDaCopia().then(setS);
    ver();
    const t = setInterval(ver, 3000);
    return () => clearInterval(t);
  }, []);
  if (!s) return null;
  return (
    <div className="copia">
      <p className="sub">{s.ultima ? <>Cópia automática: <strong>{quando(s.ultima)}</strong>. {s.quantas === 1 ? "1 dia guardado." : `${s.quantas} dias guardados.`}</> : "A primeira cópia automática é feita assim que houver um livro."}</p>
      {s.erro && <p className="warn">A última cópia falhou: {s.erro}</p>}
      <p className="note">{s.pasta}</p>
      <button className="btn" type="button" onClick={() => abrirPastaDasCopias().catch(() => aviso(`Não consegui abrir. A pasta é ${s.pasta}`))}>Abrir pasta das cópias</button>
    </div>
  );
}

const FONTES: { id: keyof TemChaves; nome: string; passos: string[] }[] = [
  { id: "google", nome: "Google Books", passos: [
    "Abra a página e entre com uma conta Google. Se pedir, crie um projeto com qualquer nome.",
    "Ative a Books API.",
    "Em Credenciais, escolha Criar credenciais e depois Chave de API.",
    "Copie a chave e cole aqui.",
  ] },
  { id: "hardcover", nome: "Hardcover", passos: [
    "Abra a página e entre ou crie uma conta no Hardcover.",
    "Copie o token que aparece ali e cole aqui. Ele tem validade: quando a fonte parar de responder, pegue um novo.",
  ] },
];

export function ChavesDeBusca() {
  const [tem, setTem] = useState(temChaves);
  const [valores, setValores] = useState<Partial<Record<keyof TemChaves, string>>>({});
  async function guardar(id: keyof TemChaves, nome: string, valor: string) {
    try {
      const agora = await guardarChave(id, valor);
      setTem(agora);
      setValores((v) => ({ ...v, [id]: "" }));
      aviso(agora[id] ? `Chave do ${nome} guardada.` : `Chave do ${nome} removida.`);
    } catch {
      aviso("Não consegui guardar a chave.");
    }
  }
  return (
    <div className="card">
      <h3>Chaves de busca</h3><p className="sub">Opcionais. A busca já funciona sem elas; com elas, acha mais livros e capas. Ficam só neste computador e não entram no backup.</p>
      <div className="stack">
        {FONTES.map(({ id, nome, passos }) => (
          <form key={id} className="field" onSubmit={(ev) => { ev.preventDefault(); if (valores[id]?.trim()) void guardar(id, nome, valores[id]!); }}>
            <label htmlFor={`chave-${id}`}>{nome}</label>
            <div className="row2">
              <input id={`chave-${id}`} type="password" autoComplete="off" spellCheck={false} placeholder={tem[id] ? "Guardada" : "Cole aqui"} value={valores[id] ?? ""} onChange={(ev) => setValores((v) => ({ ...v, [id]: ev.target.value }))} />
              <button className="btn" type="submit" disabled={!valores[id]?.trim()}>Guardar</button>
              {tem[id] && <button className="btn" type="button" onClick={() => void guardar(id, nome, "")}>Remover</button>}
            </div>
            {!tem[id] && (
              <details className="passos">
                <summary>Como conseguir</summary>
                <ol>{passos.map((p) => <li key={p}>{p}</li>)}</ol>
                <button className="btn" type="button" onClick={() => abrirPagina(id).catch(() => aviso("Não consegui abrir o navegador."))}>Abrir a página</button>
              </details>
            )}
          </form>
        ))}
      </div>
    </div>
  );
}
