import type { ReactNode } from "react";
import { saldoDe, salvarPrefs, useEstado } from "../data/store";
import { LOJISTA } from "../domain/loja";
import { Pix } from "../lib/pixel";
import { abrirLoja, Avatar, useEscuro } from "../ui";
import { Tracas } from "./Loja";

/** Cabeçalho de todas as telas: foto (leva ao Perfil), título, ações da tela e a luz da sala. */
export function Topo({ titulo, sub, children }: { titulo: string; sub?: ReactNode; children?: ReactNode }) {
  const e = useEstado();
  const escuro = useEscuro(e.prefs.tema);
  const saldo = saldoDe(e);
  const rotulo = escuro ? "Acender a luz (tema claro)" : "Apagar a luz (tema escuro)";
  return (
    <header className="topo">
      <a className="topo-eu" href="#perfil" aria-label={`Perfil de ${e.prefs.nome || "Leitor"}`} title="Perfil"><Avatar /></a>
      <div className="topo-tit"><h1>{titulo}</h1>{sub && <p>{sub}</p>}</div>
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
