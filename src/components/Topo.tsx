import type { ReactNode } from "react";
import { mudarAno, saldoDe, salvarPrefs, useEstado } from "../data/store";
import { LOJISTA } from "../domain/loja";
import { Pix } from "../lib/pixel";
import { abrirLoja, Avatar, useEscuro } from "../ui";
import { Tracas } from "./Loja";

function Seta({ nome, ano, ativa }: { nome: "antes" | "depois"; ano: number; ativa: boolean }) {
  return <button className="seta-ano" type="button" disabled={!ativa} title={ativa ? `Estante de ${ano}` : undefined} aria-label={`Ver a estante de ${ano}`} onClick={() => mudarAno(ano)}><Pix nome={nome} /></button>;
}

/** Cabeçalho de todas as telas: foto (leva ao Perfil), título, ações da tela e a luz da sala. */
export function Topo({ titulo, anos, sub, children }: { titulo: string; anos?: { ano: number; de: number; ate: number }; sub?: ReactNode; children?: ReactNode }) {
  const e = useEstado();
  const escuro = useEscuro(e.prefs.tema);
  const saldo = saldoDe(e);
  const rotulo = escuro ? "Acender a luz (tema claro)" : "Apagar a luz (tema escuro)";
  return (
    <header className="topo">
      <a className="topo-eu" href="#perfil" aria-label={`Perfil de ${e.prefs.nome || "Leitor"}`} title="Perfil"><Avatar /></a>
      <div className="topo-tit">{anos ? (
        <div className="topo-ano">
          <Seta nome="antes" ano={anos.ano - 1} ativa={anos.ano > anos.de} />
          <h1 aria-live="polite">{titulo}</h1>
          <Seta nome="depois" ano={anos.ano + 1} ativa={anos.ano < anos.ate} />
        </div>
      ) : <h1>{titulo}</h1>}{sub && <p>{sub}</p>}</div>
      <div className="tools">
        {children}
        <button className="btn ghost" type="button" title={`Loja do ${LOJISTA}`} aria-label={`Loja do ${LOJISTA}: você tem ${e.prefs.modoTeste ? "infinitas" : saldo} traças`} onClick={() => abrirLoja()}><Tracas n={saldo} /></button>
        <button className="btn ghost so-icone" type="button" aria-label={rotulo} title={rotulo} onClick={() => salvarPrefs({ tema: escuro ? "claro" : "escuro" })}>
          <Pix nome="luz" />
        </button>
      </div>
    </header>
  );
}
