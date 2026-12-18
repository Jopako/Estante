import { useLayoutEffect, useRef, useState } from "react";
import type { Item } from "../domain/types";
import { coresDaLombada } from "../lib/color";
import { Pix, type NomeIcone } from "../lib/pixel";
import { semente } from "../lib/shelf";
import { MESES, fmt } from "../ui";
import { Estrelas } from "./Nota";

const EMBLEMAS: NomeIcone[] = ["lua", "estrela", "folha", "montanha", "chave"];

/** A capa da edição, sem efeito nenhum. Se não houver, uma desenhada em pixel art com a cor da lombada. */
export function Capa({ item, url, mini = false }: { item: Item; url?: string; mini?: boolean }) {
  const cores = coresDaLombada(item.livro.corLombada);
  if (url) return <div className="cover" style={{ backgroundImage: `url("${url}")` }} />;
  return (
    <div className={"cover sem" + (mini ? " mini-capa" : "")} style={{ ["--c1" as string]: cores.c1, ["--c2" as string]: cores.c2, color: cores.texto }}>
      <span className="cv-title">{item.livro.titulo}</span>
      <Pix nome={EMBLEMAS[semente(item.livro.id) % EMBLEMAS.length]} />
      {!mini && <span className="cv-author">{item.livro.autor}</span>}
    </div>
  );
}

/** Cartão que aparece ao passar o mouse sobre uma lombada. */
export function CapaCard({ item, alvo, url }: { item: Item; alvo: HTMLElement; url?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: -999, top: -999 });
  const { livro, leitura } = item;

  useLayoutEffect(() => {
    const r = alvo.getBoundingClientRect(), el = ref.current;
    if (!el) return;
    const pw = el.offsetWidth, ph = el.offsetHeight, vw = document.documentElement.clientWidth;
    let left = r.right + 12;
    if (left + pw > vw - 8) left = r.left - pw - 12;
    if (left < 8) left = Math.max(8, (vw - pw) / 2);
    setPos({ left, top: Math.max(8, Math.min(r.top, window.innerHeight - ph - 8)) });
  }, [alvo, item]);

  const mes = leitura.dataFim ? parseInt(leitura.dataFim.slice(5, 7), 10) : 0;
  return (
    <div className="pop" ref={ref} style={pos}>
      <Capa item={item} url={url} />
      <h3>{livro.titulo}</h3>
      <div className="by">{livro.autor}</div>
      <div className="info">{fmt(livro.paginas)} págs · {livro.generos[0] ?? "Outro"}</div>
      <div className="info">
        {leitura.status === "lendo" ? "Lendo agora" : mes ? `Lido em ${MESES[mes - 1]}` : "Lido"}
        {leitura.nota ? <> · <Estrelas nota={leitura.nota} /></> : null}
      </div>
      {leitura.status === "lendo" && (
        <>
          <div className="bar"><i style={{ width: `${Math.min(100, Math.round(((leitura.paginaAtual ?? 0) / livro.paginas) * 100))}%` }} /></div>
          <div className="info">{leitura.paginaAtual ?? 0} de {livro.paginas} páginas</div>
        </>
      )}
    </div>
  );
}
