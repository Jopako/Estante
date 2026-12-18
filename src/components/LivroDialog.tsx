import { useEffect, useRef, useState } from "react";
import { GENEROS, type Item, type Leitura, type Livro, type StatusLeitura } from "../domain/types";
import { tracasDe } from "../domain/loja";
import { adicionar, itensDe, removerLeitura, removerLivro, salvarLeitura, salvarLivro, useEstado } from "../data/store";
import { corDaCapa, corPorTexto } from "../lib/color";
import { novoId } from "../lib/id";
import { procurarCapas } from "../lib/capas";
import { baixarCapa, prepararFoto } from "../lib/image";
import { Janela, aviso, dataCurta, festejar, hoje } from "../ui";
import { Capa } from "./CapaCard";
import { Nota } from "./Nota";

const SITUACAO: Record<StatusLeitura, string> = { lido: "Lido", lendo: "Lendo agora", quero_ler: "Quero ler", abandonado: "Abandonado" };

/** Um livro: a leitura (situação, datas, nota, resenha), os dados da edição, reler ou remover. */
export function LivroDialog({ item, aoFechar }: { item: Item; aoFechar: () => void }) {
  const [editando, setEditando] = useState(false);
  return editando ? <EditarLivro livro={item.livro} item={item} aoVoltar={() => setEditando(false)} aoFechar={aoFechar} /> : <EditarLeitura item={item} aoEditarLivro={() => setEditando(true)} aoFechar={aoFechar} />;
}

function EditarLeitura({ item, aoEditarLivro, aoFechar }: { item: Item; aoEditarLivro: () => void; aoFechar: () => void }) {
  const e = useEstado();
  const { livro, leitura } = item;
  const [status, setStatus] = useState<StatusLeitura>(leitura.status);
  const [fim, setFim] = useState(leitura.dataFim ?? hoje());
  const [inicio, setInicio] = useState(leitura.dataInicio ?? "");
  const [pagina, setPagina] = useState(String(leitura.paginaAtual ?? 0));
  const [nota, setNota] = useState(leitura.nota ?? 0);
  const [resenha, setResenha] = useState(leitura.resenha ?? "");
  const [confirmar, setConfirmar] = useState(false);
  const [erro, setErro] = useState("");
  const outras = itensDe(e).filter((i) => i.livro.id === livro.id && i.leitura.id !== leitura.id);

  function montar(): Leitura | null {
    if (status === "lido" && inicio && (fim || hoje()) < inicio) {
      setErro("A data de término é anterior à de início.");
      return null;
    }
    return {
      ...leitura,
      status,
      dataFim: status === "lido" ? fim || hoje() : undefined,
      dataInicio: inicio || (status === "lendo" ? hoje() : undefined),
      paginaAtual: status === "lendo" || status === "abandonado" ? Math.min(livro.paginas, Math.max(0, parseInt(pagina, 10) || 0)) : undefined,
      nota: nota || undefined,
      resenha: resenha.trim() || undefined,
    };
  }

  async function salvar() {
    const nova = montar();
    if (!nova) return;
    await salvarLeitura(nova);
    if (status === "lido" && leitura.status !== "lido") festejar();
    aviso(status === "lido" && leitura.status !== "lido" ? `Livro terminado! Você ganhou ${tracasDe(livro.paginas)} traças.` : "Alterações salvas.");
    aoFechar();
  }

  async function editarLivro() {
    const nova = montar();
    if (!nova) return;
    await salvarLeitura(nova); // não perde o que já foi digitado aqui
    aoEditarLivro();
  }

  async function reler() {
    const nova = montar();
    if (!nova) return;
    await salvarLeitura(nova);
    const agora = Date.now();
    await adicionar(livro, { id: novoId(), livroId: livro.id, status: "lendo", dataInicio: hoje(), paginaAtual: 0, criadoEm: agora, atualizadoEm: agora });
    festejar();
    aviso(`Nova leitura de “${livro.titulo}” começou hoje.`);
    aoFechar();
  }

  async function remover(so: "leitura" | "livro") {
    if (so === "leitura") await removerLeitura(leitura.id);
    else await removerLivro(livro.id);
    aviso(so === "leitura" ? "Leitura removida." : `“${livro.titulo}” foi removido.`);
    aoFechar();
  }

  return (
    <Janela
      titulo={livro.titulo}
      aoFechar={aoFechar}
      rodape={
        confirmar ? (
          <>
            <span className="warn">{outras.length ? "Remover o quê?" : "Remover este livro?"}</span>
            <span className="row2">
              <button className="btn" type="button" onClick={() => setConfirmar(false)}>Cancelar</button>
              {outras.length > 0 && <button className="btn danger" type="button" onClick={() => remover("leitura")}>Só esta leitura</button>}
              <button className="btn danger" type="button" onClick={() => remover("livro")}>{outras.length ? "Livro e todas as leituras" : "Remover"}</button>
            </span>
          </>
        ) : (
          <>
            <button className="btn danger" type="button" onClick={() => setConfirmar(true)}>Remover</button>
            <span className="row2">
              {leitura.status === "lido" && <button className="btn" type="button" onClick={reler}>Ler de novo</button>}
              <button className="btn primary" type="button" onClick={salvar}>Salvar</button>
            </span>
          </>
        )
      }
    >
      <div className="dlg-cover">
        <Capa item={item} url={e.capas[livro.id]} />
        <div>
          <dl>
            <dt>Autor</dt><dd>{livro.autor}</dd>
            <dt>Páginas</dt><dd>{livro.paginas}</dd>
            <dt>Gênero</dt><dd>{livro.generos[0] ?? "Outro"}</dd>
            {livro.editora && (<><dt>Edição</dt><dd>{livro.editora}{livro.ano ? `, ${livro.ano}` : ""}</dd></>)}
            {livro.isbn && (<><dt>ISBN</dt><dd>{livro.isbn}</dd></>)}
          </dl>
          <button className="linkbtn" type="button" style={{ marginTop: 10 }} onClick={editarLivro}>Editar dados do livro</button>
        </div>
      </div>
      <div className="form2">
        <div className="field">
          <label htmlFor="d-status">Situação</label>
          <select id="d-status" value={status} onChange={(ev) => setStatus(ev.target.value as StatusLeitura)}>
            {Object.entries(SITUACAO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        {(status === "lendo" || status === "abandonado") && (
          <div className="field"><label htmlFor="d-pag">{status === "lendo" ? "Página atual" : "Parei na página"}</label><input id="d-pag" type="number" min={0} max={livro.paginas} value={pagina} onChange={(ev) => setPagina(ev.target.value)} /></div>
        )}
        {status !== "quero_ler" && <div className="field"><label htmlFor="d-ini">Comecei em</label><input id="d-ini" type="date" value={inicio} onChange={(ev) => setInicio(ev.target.value)} /></div>}
        {status === "lido" && (
          <div className="field"><label htmlFor="d-fim">Terminei em</label><input id="d-fim" type="date" value={fim} onChange={(ev) => setFim(ev.target.value)} /></div>
        )}
        {status !== "quero_ler" && <div className="field"><span className="lb">Nota</span><Nota valor={nota} aoMudar={setNota} /></div>}
      </div>
      {status !== "quero_ler" && <div className="field"><label htmlFor="d-res">Resenha</label><textarea id="d-res" rows={5} value={resenha} onChange={(ev) => setResenha(ev.target.value)} /></div>}
      {outras.length > 0 && (
        <div className="field"><span className="lb">Outras leituras</span>
          <ul className="outras">{outras.map(({ leitura: l }) => <li key={l.id}>{SITUACAO[l.status]}{l.dataFim ? ` em ${dataCurta(l.dataFim)}` : l.dataInicio ? ` desde ${dataCurta(l.dataInicio)}` : ""}{l.nota ? `, nota ${String(l.nota).replace(".", ",")}` : ""}</li>)}</ul>
        </div>
      )}
      {erro && <p className="erro" role="alert">{erro}</p>}
    </Janela>
  );
}

function EditarLivro({ livro, item, aoVoltar, aoFechar }: { livro: Livro; item: Item; aoVoltar: () => void; aoFechar: () => void }) {
  const e = useEstado();
  const [titulo, setTitulo] = useState(livro.titulo);
  const [autor, setAutor] = useState(livro.autor);
  const [paginas, setPaginas] = useState(String(livro.paginas));
  const [genero, setGenero] = useState(livro.generos[0] ?? "Outro");
  const [cor, setCor] = useState(livro.corLombada);
  const [capa, setCapa] = useState<Blob | undefined>(livro.capa);
  const [capaUrl, setCapaUrl] = useState<string | undefined>(e.capas[livro.id]);
  const [erro, setErro] = useState("");

  const [origem, setOrigem] = useState(livro.capaUrl);
  const [opcoes, setOpcoes] = useState<string[] | null>(null);
  const [ocupado, setOcupado] = useState("");
  const ctl = useRef<AbortController>();
  useEffect(() => () => ctl.current?.abort(), []);

  async function buscarCapas() {
    ctl.current?.abort();
    ctl.current = new AbortController();
    setErro("");
    setOcupado("Procurando capas…");
    const achadas = await procurarCapas({ titulo, autor, isbn: livro.isbn }, ctl.current.signal);
    setOpcoes(achadas);
    setOcupado("");
    if (!achadas.length) setErro("Nenhuma capa encontrada. Confira título e autor ou envie uma imagem.");
  }

  async function usarCapa(url: string) {
    setErro("");
    setOcupado("Baixando a capa…");
    const r = await baixarCapa([url]);
    setOcupado("");
    setOrigem(url);
    setCapa(r?.blob);
    setCapaUrl(r ? URL.createObjectURL(r.blob) : url);
    if (r) setCor((await corDaCapa(r.blob)) ?? cor);
    else setErro("Esta capa aparece só com internet: a fonte não deixou guardar a imagem.");
  }

  async function trocarCapa(file: File | undefined) {
    if (!file) return;
    try {
      const nova = await prepararFoto(file, 600, 0.85);
      setCapa(nova);
      setOrigem(undefined);
      setCapaUrl(URL.createObjectURL(nova));
      setCor((await corDaCapa(nova)) ?? cor);
      setErro("");
    } catch {
      setErro("Não foi possível ler essa imagem. Tente um arquivo JPG ou PNG.");
    }
  }

  async function salvar() {
    const p = parseInt(paginas, 10);
    if (!titulo.trim()) return setErro("Informe o título.");
    if (!(p >= 1)) return setErro("Informe o número de páginas.");
    await salvarLivro({ ...livro, titulo: titulo.trim(), autor: autor.trim() || "Autor desconhecido", paginas: p, generos: [genero, ...livro.generos.slice(1)], corLombada: cor, capa, capaUrl: origem });
    aviso("Dados do livro salvos.");
    aoVoltar();
  }

  const previa: Item = { ...item, livro: { ...livro, titulo, autor, corLombada: cor } };
  return (
    <Janela titulo="Editar dados do livro" aoFechar={aoFechar} rodape={<><button className="btn" type="button" onClick={aoVoltar}>Voltar</button><button className="btn primary" type="button" onClick={salvar}>Salvar</button></>}>
      <div className="dlg-cover">
        <Capa item={previa} url={capaUrl} />
        <div className="capa-acoes">
          <div className="field"><label htmlFor="l-capa">Trocar capa</label><input id="l-capa" type="file" accept="image/*" onChange={(ev) => void trocarCapa(ev.target.files?.[0])} /></div>
          <button className="btn" type="button" disabled={!!ocupado} onClick={buscarCapas}>{ocupado || "Buscar capa na internet"}</button>
          {capaUrl && <button className="linkbtn" type="button" onClick={() => { setCapa(undefined); setOrigem(undefined); setCapaUrl(undefined); setCor(corPorTexto(livro.isbn ?? `${titulo}|${autor}`)); }}>Remover capa</button>}
          <label className="pick" htmlFor="l-cor">Cor da lombada <input id="l-cor" type="color" value={cor} onChange={(ev) => setCor(ev.target.value)} /></label>
        </div>
      </div>
      {!!opcoes?.length && (
        <div className="capas" role="group" aria-label="Capas encontradas">
          {opcoes.map((u, i) => (
            <button key={u} type="button" aria-pressed={origem === u} aria-label={`Usar a capa ${i + 1}`} disabled={!!ocupado} onClick={() => usarCapa(u)}>
              <img src={u} alt="" loading="lazy" onError={(ev) => { ev.currentTarget.parentElement!.hidden = true; }} />
            </button>
          ))}
        </div>
      )}
      <div className="form2">
        <div className="field"><label htmlFor="l-t">Título</label><input id="l-t" type="text" value={titulo} onChange={(ev) => setTitulo(ev.target.value)} autoComplete="off" /></div>
        <div className="field"><label htmlFor="l-a">Autor</label><input id="l-a" type="text" value={autor} onChange={(ev) => setAutor(ev.target.value)} autoComplete="off" /></div>
        <div className="field"><label htmlFor="l-p">Páginas</label><input id="l-p" type="number" min={1} value={paginas} onChange={(ev) => setPaginas(ev.target.value)} /></div>
        <div className="field"><label htmlFor="l-g">Gênero</label><select id="l-g" value={genero} onChange={(ev) => setGenero(ev.target.value)}>{GENEROS.map((g) => <option key={g}>{g}</option>)}</select></div>
      </div>
      {erro && <p className="erro" role="alert">{erro}</p>}
    </Janela>
  );
}
