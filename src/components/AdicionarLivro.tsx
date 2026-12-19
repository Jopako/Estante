import { useEffect, useRef, useState, type FormEvent } from "react";
import { GENEROS, type Livro, type Leitura, type StatusLeitura } from "../domain/types";
import { adicionar } from "../data/store";
import { corDaCapa, corPorTexto } from "../lib/color";
import { mapearGenero } from "../lib/genre";
import { baixarCapa, prepararFoto } from "../lib/image";
import { novoId } from "../lib/id";
import { NATIVO } from "../lib/nativo";
import { PROVEDORES, buscarEmTodas, type EstadoFonte } from "../providers";
import { capasDe } from "../providers/merge";
import type { Edicao, Obra } from "../providers/types";
import { tracasDe } from "../domain/loja";
import { Janela, aviso, festejar, fmt, hoje } from "../ui";
import { Nota } from "./Nota";

type Etapa = "busca" | "edicao" | "detalhes";

const NOME: Record<string, string> = Object.fromEntries(PROVEDORES.map((p) => [p.id, p.nome]));

function Fontes({ lista }: { lista: string[] }) {
  return <span className="srcs">{lista.map((s) => <span className="badge" key={s}>{NOME[s] ?? s}</span>)}</span>;
}

function Miniatura({ url }: { url?: string }) {
  const [ok, setOk] = useState(true);
  return <span className="mini" style={url && ok ? { backgroundImage: `url(${url})` } : { background: "var(--line)" }}>
    {url && ok && <img src={url} alt="" style={{ display: "none" }} onError={() => setOk(false)} />}
  </span>;
}

export function AdicionarLivro({ ano, aoFechar, statusInicial = "lido" }: { ano: number; aoFechar: () => void; statusInicial?: StatusLeitura }) {
  const [etapa, setEtapa] = useState<Etapa>("busca");
  const [q, setQ] = useState("");
  const [ativos, setAtivos] = useState<Record<string, boolean>>(() => Object.fromEntries(PROVEDORES.map((p) => [p.id, p.disponivel()])));
  const [obras, setObras] = useState<Obra[]>([]);
  const [estados, setEstados] = useState<Record<string, EstadoFonte>>({});
  const [buscou, setBuscou] = useState(false);
  const [obra, setObra] = useState<Obra | null>(null);
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [manual, setManual] = useState(false);
  const ctl = useRef<AbortController | null>(null);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => { campo.current?.focus(); return () => ctl.current?.abort(); }, []);

  function buscar(ev: FormEvent) {
    ev.preventDefault();
    const termo = q.trim();
    if (termo.length < 2) return;
    const fontes = PROVEDORES.filter((p) => ativos[p.id]);
    if (!fontes.length) { aviso("Marque ao menos uma fonte."); return; }
    ctl.current?.abort();
    ctl.current = new AbortController();
    setBuscou(true);
    setObras([]);
    void buscarEmTodas(termo, fontes, (o, e) => { setObras(o); setEstados(e); }, ctl.current.signal);
  }

  const terminou = buscou && Object.values(estados).length > 0 && Object.values(estados).every((s) => s.estado !== "buscando");

  if (etapa === "busca") {
    return (
      <Janela titulo="Adicionar livro" aoFechar={aoFechar} rodape={<><span className="steps">1 de 3 · Buscar</span><button className="linkbtn" type="button" onClick={() => { setManual(true); setEtapa("detalhes"); }}>Não achou? Cadastrar à mão</button></>}>
        <form className="srow" onSubmit={buscar}>
          <input ref={campo} type="search" aria-label="Título, autor ou ISBN" placeholder="Título, autor ou ISBN" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn primary" type="submit">Buscar</button>
        </form>
        <div className="provs" role="group" aria-label="Fontes de busca">
          {PROVEDORES.map((p) => (
            <label className="pchip" key={p.id} title={p.disponivel() ? undefined : NATIVO ? "Ponha a chave no Perfil" : "Precisa de chave no arquivo .env"}>
              <input type="checkbox" checked={!!ativos[p.id]} disabled={!p.disponivel()} onChange={(e) => setAtivos({ ...ativos, [p.id]: e.target.checked })} />
              {p.nome}{!p.disponivel() && " (sem chave)"}
            </label>
          ))}
        </div>
        {NATIVO && PROVEDORES.some((p) => !p.disponivel()) && (
          <p className="note">Para achar mais livros e capas, ligue as outras fontes com chaves gratuitas. <button className="linkbtn" type="button" onClick={() => { aoFechar(); location.hash = "perfil"; }}>Pôr no Perfil</button></p>
        )}
        <div className="pstat" aria-live="polite">
          {PROVEDORES.filter((p) => estados[p.id]).map((p) => {
            const s = estados[p.id];
            return <span key={p.id}><b>{p.nome}:</b> {s.estado === "buscando" ? "buscando…" : s.estado === "erro" ? s.mensagem : s.edicoes ? `${s.edicoes} ${s.edicoes === 1 ? "edição" : "edições"}` : "nada encontrado"}</span>;
          })}
        </div>
        <div className="works">
          {obras.map((o) => (
            <button className="work" type="button" key={o.chave} onClick={() => { setObra(o); setEdicao(o.edicoes.length === 1 ? o.edicoes[0] : null); setManual(false); setEtapa("edicao"); }}>
              <Miniatura url={o.edicoes.find((e) => e.capas[0])?.capas[0]} />
              <span><span className="tt">{o.titulo}</span><br /><span className="sub">{o.autor} · {o.edicoes.length} {o.edicoes.length === 1 ? "edição" : "edições"}</span></span>
              <Fontes lista={o.fontes} />
            </button>
          ))}
          {terminou && !obras.length && <p className="note">Nada encontrado. Tente outro termo, busque pelo ISBN ou cadastre à mão.</p>}
        </div>
      </Janela>
    );
  }

  if (etapa === "edicao" && obra) {
    return (
      <Janela titulo="Escolher edição" aoFechar={aoFechar} rodape={<><button className="btn" type="button" onClick={() => setEtapa("busca")}>Voltar</button><button className="btn primary" type="button" disabled={!edicao} onClick={() => setEtapa("detalhes")}>Continuar</button></>}>
        <div><h3>{obra.titulo}</h3><div className="note" style={{ margin: "2px 0 0" }}>{obra.autor} · {obra.edicoes.length} {obra.edicoes.length === 1 ? "edição encontrada" : "edições encontradas"}</div></div>
        <div className="eds" role="radiogroup" aria-label="Edições">
          {obra.edicoes.map((e, k) => (
            <label className="ed" key={e.isbn ?? k}>
              <input type="radio" name="edicao" checked={edicao === e} onChange={() => setEdicao(e)} />
              <Miniatura url={e.capas[0]} />
              <span>
                <span className="tt">{e.editora ?? "Editora não informada"}{e.ano ? ` · ${e.ano}` : ""}</span><br />
                <span className="sub">{e.paginas ? `${fmt(e.paginas)} págs` : "páginas não informadas"}{e.idioma ? ` · ${e.idioma}` : ""}{e.formato ? ` · ${e.formato}` : ""}{e.isbn ? ` · ISBN ${e.isbn}` : ""}</span>
                <Fontes lista={e.fontes} />
              </span>
            </label>
          ))}
        </div>
        <p className="note">A cor da lombada vem da capa, e a espessura, do número de páginas. Se a edição não tiver capa, usamos a de outra edição do mesmo livro.</p>
      </Janela>
    );
  }

  return <Detalhes ano={ano} statusInicial={statusInicial} obra={manual ? null : obra} edicao={manual ? null : edicao} aoVoltar={() => setEtapa(manual ? "busca" : "edicao")} aoFechar={aoFechar} />;
}

function Detalhes({ ano, statusInicial, obra, edicao, aoVoltar, aoFechar }: { ano: number; statusInicial: StatusLeitura; obra: Obra | null; edicao: Edicao | null; aoVoltar: () => void; aoFechar: () => void }) {
  const manual = !obra;
  const [titulo, setTitulo] = useState(obra?.titulo ?? "");
  const [autor, setAutor] = useState(obra?.autor ?? "");
  const [paginas, setPaginas] = useState(String(edicao?.paginas ?? ""));
  const [genero, setGenero] = useState<string>(obra ? mapearGenero(obra.categorias) : "Ficção");
  const [status, setStatus] = useState<StatusLeitura>(statusInicial);
  // Na estante de outro ano, a data já começa nele, para o livro cair ali.
  const [fim, setFim] = useState(hoje().startsWith(String(ano)) ? hoje() : `${ano}-12-31`);
  const [pagina, setPagina] = useState("0");
  const [nota, setNota] = useState(0);
  const [capaArquivo, setCapaArquivo] = useState<File | null>(null);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    const p = parseInt(paginas, 10);
    if (!titulo.trim()) return setErro("Informe o título.");
    if (!(p >= 1)) return setErro("Informe o número de páginas.");
    setErro("");
    setSalvando(true);
    let capa: Blob | undefined, capaUrl: string | undefined;
    if (capaArquivo) capa = await prepararFoto(capaArquivo, 600, 0.85).catch(() => undefined);
    else if (obra) {
      const candidatas = capasDe(obra, edicao).slice(0, 6);
      const r = await baixarCapa(candidatas);
      capa = r?.blob;
      capaUrl = r?.url ?? candidatas[0];
    }
    const cor = (capa && (await corDaCapa(capa))) || corPorTexto(edicao?.isbn ?? `${titulo}|${autor}`);
    const agora = Date.now();
    const livro: Livro = {
      id: novoId(), titulo: titulo.trim(), autor: autor.trim() || "Autor desconhecido", paginas: p, generos: [genero],
      isbn: edicao?.isbn, editora: edicao?.editora, ano: edicao?.ano, idioma: edicao?.idioma, capa, capaUrl, corLombada: cor,
      fonte: edicao?.fontes[0] ?? "manual", idExterno: edicao?.idExterno, criadoEm: agora, atualizadoEm: agora,
    };
    const leitura: Leitura = {
      id: novoId(), livroId: livro.id, status,
      dataFim: status === "lido" ? fim || hoje() : undefined,
      dataInicio: status === "lendo" ? hoje() : undefined,
      paginaAtual: status === "lendo" ? Math.min(p, Math.max(0, parseInt(pagina, 10) || 0)) : undefined,
      nota: status !== "quero_ler" && nota ? nota : undefined, criadoEm: agora, atualizadoEm: agora,
    };
    await adicionar(livro, leitura);
    if (status === "lido" || status === "lendo") festejar();
    aviso(`“${livro.titulo}” entrou ${status === "quero_ler" ? "na lista Quero ler" : status === "abandonado" ? "nos abandonados" : "na estante"}.${status === "lido" ? ` Você ganhou ${tracasDe(livro.paginas)} traças.` : ""}${capa || capaUrl ? "" : " Nenhuma fonte tem a capa."}`);
    aoFechar();
  }

  return (
    <Janela titulo={manual ? "Cadastrar à mão" : "Detalhes da leitura"} aoFechar={aoFechar} rodape={<><button className="btn" type="button" onClick={aoVoltar}>Voltar</button><button className="btn primary" type="button" disabled={salvando} onClick={salvar}>{salvando ? "Salvando…" : status === "quero_ler" ? "Adicionar à lista" : "Adicionar à estante"}</button></>}>
      {manual ? (
        <div className="form2">
          <div className="field"><label htmlFor="a-t">Título</label><input id="a-t" type="text" value={titulo} onChange={(e) => setTitulo(e.target.value)} autoComplete="off" /></div>
          <div className="field"><label htmlFor="a-a">Autor</label><input id="a-a" type="text" value={autor} onChange={(e) => setAutor(e.target.value)} autoComplete="off" /></div>
          <div className="field"><label htmlFor="a-c">Capa (opcional)</label><input id="a-c" type="file" accept="image/*" onChange={(e) => setCapaArquivo(e.target.files?.[0] ?? null)} /></div>
        </div>
      ) : (
        <div className="chosen"><Miniatura url={capasDe(obra!, edicao)[0]} /><div><strong>{obra!.titulo}</strong><div className="note" style={{ margin: 0 }}>{obra!.autor}{edicao?.editora ? ` · ${edicao.editora}` : ""}{edicao?.ano ? ` ${edicao.ano}` : ""} · <button className="linkbtn" type="button" onClick={aoVoltar}>trocar edição</button></div></div></div>
      )}
      <div className="form2">
        <div className="field"><label htmlFor="a-s">Situação</label><select id="a-s" value={status} onChange={(e) => setStatus(e.target.value as StatusLeitura)}><option value="lido">Lido</option><option value="lendo">Lendo agora</option><option value="quero_ler">Quero ler</option><option value="abandonado">Abandonado</option></select></div>
        {status === "lido" && <div className="field"><label htmlFor="a-f">Terminei em</label><input id="a-f" type="date" value={fim} onChange={(e) => setFim(e.target.value)} /></div>}
        {status === "lendo" && <div className="field"><label htmlFor="a-pg">Página atual</label><input id="a-pg" type="number" min={0} value={pagina} onChange={(e) => setPagina(e.target.value)} /></div>}
        {status !== "quero_ler" && <div className="field"><span className="lb">Nota</span><Nota valor={nota} aoMudar={setNota} /></div>}
        <div className="field"><label htmlFor="a-g">Gênero</label><select id="a-g" value={genero} onChange={(e) => setGenero(e.target.value)}>{GENEROS.map((g) => <option key={g}>{g}</option>)}</select></div>
        <div className="field"><label htmlFor="a-p">Páginas</label><input id="a-p" type="number" min={1} value={paginas} onChange={(e) => setPaginas(e.target.value)} />{!paginas && !manual && <span className="warn">Esta edição veio sem número de páginas. Preencha à mão.</span>}</div>
      </div>
      {!manual && <p className="note">O gênero foi traduzido da categoria da fonte ({obra!.categorias.slice(0, 2).join(", ") || "sem categoria"}). Você pode trocar.</p>}
      <p className="warn" role="alert">{erro}</p>
    </Janela>
  );
}
