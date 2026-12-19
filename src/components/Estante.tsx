import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Item } from "../domain/types";
import { coresDaLombada } from "../lib/color";
import { Lagartixa } from "../lib/loja";
import { LOJISTA, type ItemId } from "../domain/loja";
import { ALTURA_CORNIJA, LARGURA_OBJETO, sobraNoFim, alturaLombada, dividirLinhas, ajustar, larguraLombada, naGrade, variante } from "../lib/shelf";

interface Props {
  itens: Item[];
  /** Escala menor para prévias. Ignorada com `preencher`. */
  escala?: number;
  /** Na sala: o móvel cresce com os livros e o tamanho deles se ajusta à janela. */
  preencher?: boolean;
  interativa?: boolean;
  filtroGenero?: string | null;
  fotoFundo?: boolean;
  /** Enfeites em cima do móvel. */
  emCima?: ReactNode;
  /** Fita de LED acesa nas prateleiras. */
  led?: ItemId;
  /** Objeto no fim da última prateleira. Vazio, só aparece se houver espaço. */
  noFim?: { cheio: boolean; conteudo: ReactNode };
  /** A lagartixa mora na última porta do armário. */
  aoAbrirLoja?: () => void;
  /** Mensagem sobre as prateleiras, usada quando não há livros. */
  children?: ReactNode;
  aoPassar?: (item: Item | null, el?: HTMLElement) => void;
  aoEscolher?: (item: Item) => void;
}

const sobrenome = (autor: string) => autor.split(",")[0].trim().split(/\s+/).pop() ?? "";

export function Estante({ itens, escala = 1, preencher = false, interativa = true, filtroGenero, fotoFundo, emCima, children, aoPassar, aoEscolher, aoAbrirLoja, led, noFim }: Props) {
  const movel = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(700);
  const [altura, setAltura] = useState(600);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => {
      if (el.clientWidth > 0) setLargura(el.clientWidth - 24);
      const sala = el.closest(".sala"), topo = sala?.querySelector<HTMLElement>(".topo");
      const gatos = sala ? parseFloat(getComputedStyle(sala).getPropertyValue("--gatos")) || 0 : 0;
      setAltura(window.innerHeight - (topo?.offsetHeight ?? 0) - gatos - ALTURA_CORNIJA);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    window.addEventListener("resize", medir);
    return () => { ro.disconnect(); window.removeEventListener("resize", medir); };
  }, []);

  // Em tela estreita não há lugar para objetos.
  const guardar = !!noFim?.cheio && largura > 600;
  const { escala: k, linhas, alturaLinha } = useMemo(
    () => (preencher ? ajustar(itens, altura, largura, guardar) : { escala, linhas: dividirLinhas(itens, largura, escala), alturaLinha: Math.round(300 * escala) }),
    [preencher, itens, altura, largura, escala, guardar],
  );
  const Tag = interativa ? "button" : "div";

  return (
    <div className={"movel" + (preencher ? " cheio" : "")} ref={movel}>
      {preencher && <div className="cornija">{emCima}</div>}
      <div className={"case" + (fotoFundo ? " has-photo" : "") + (led ? " fita" : "")} data-led={led} ref={ref} onMouseLeave={() => aoPassar?.(null)}>
        {linhas.map((linha, n) => (
          <div key={n}>
            <div className="row" style={{ height: alturaLinha }}>
              {linha.map((it) => {
                const { livro, leitura } = it;
                const cores = coresDaLombada(livro.corLombada);
                const base = larguraLombada(livro.paginas);
                const w = naGrade(base * k);
                const h = naGrade(alturaLombada(livro.paginas) * k);
                // VT323 tem largura fixa de 0,4 em: dá para saber que tamanho cabe sem medir na tela.
                const cabe = (px: number) => livro.titulo.length * px * 0.4 <= h - 78;
                const fonte = w >= 54 && cabe(24) ? 24 : w >= 36 && cabe(20) ? 20 : 16;
                const autor = sobrenome(livro.autor);
                const apagado = !!filtroGenero && (livro.generos[0] ?? "Outro") !== filtroGenero;
                const props = interativa
                  ? {
                      type: "button" as const,
                      "aria-label": `${livro.titulo}, ${livro.autor}`,
                      onMouseEnter: (e: React.MouseEvent<HTMLElement>) => aoPassar?.(it, e.currentTarget),
                      onFocus: (e: React.FocusEvent<HTMLElement>) => { if (e.currentTarget.matches(":focus-visible")) aoPassar?.(it, e.currentTarget); },
                      onBlur: () => aoPassar?.(null),
                      onClick: () => aoEscolher?.(it),
                    }
                  : {};
                return (
                  <Tag
                    key={leitura.id}
                    className={`spine v${variante(livro.id)}` + (leitura.status === "lendo" ? " lendo" : "") + (cabe(16) ? "" : " apertado") + (apagado ? " dim" : "")}
                    style={{ width: w, height: h, ["--c1" as string]: cores.c1, ["--c2" as string]: cores.c2, color: cores.texto }}
                    {...props}
                  >
                    <span className="t" style={{ fontSize: fonte }}>{livro.titulo}</span>
                    {preencher && autor.length * 6.4 <= w - 12 ? <span className="au">{autor}</span> : <span className="mk" />}
                  </Tag>
                );
              })}
              {noFim && n === linhas.length - 1 && itens.length > 0 && (guardar || sobraNoFim(linhas, largura, k) >= LARGURA_OBJETO) && noFim.conteudo}
            </div>
            <div className="plank" />
          </div>
        ))}
        {children && <div className="aviso-estante">{children}</div>}
      </div>
      {preencher && (
        <div className="armario">
          <i /><i /><i />
          <button className="lojinha" type="button" aria-label={`Abrir a loja do ${LOJISTA}`} onClick={aoAbrirLoja}><span className="placa">Loja</span><Lagartixa px={4} /></button>
        </div>
      )}
    </div>
  );
}
