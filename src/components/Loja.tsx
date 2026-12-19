import { useState } from "react";
import { arrumarItem, comprar, itensDe, salaAtual, saldoDe, useEstado } from "../data/store";
import { CATEGORIAS, carteira, categoriaDe, GATOS_DA_CASA, ITENS, itensPara, lugaresPara, LOJISTA, LUGARES, ondeEsta, PAGINAS_POR_TRACA, type GatoId, type ItemId, type LugarId, type Categoria } from "../domain/loja";
import { Amostra, ArteDoItem, Lagartixa, Traca } from "../lib/loja";
import { abrirLoja, festejar, fmt, Janela } from "../ui";

const ORDEM = (Object.keys(ITENS) as ItemId[]).sort((a, b) => ITENS[a].preco - ITENS[b].preco);

export const Tracas = ({ n }: { n: number }) => <span className="tracas"><Traca />{fmt(n)}</span>;

/** Nos gatos, usa o nome que você deu a eles. */
function nomeDoLugar(l: LugarId, nomes: Partial<Record<GatoId, string>>) {
  const id = l.startsWith("gato-") ? (l.split("-")[1] as GatoId) : null;
  return id && nomes[id] ? LUGARES[l].nome.replace(GATOS_DA_CASA[id], nomes[id]) : LUGARES[l].nome;
}

/**
 * Balcão da lagartixa. Aberta inteira, mostra as categorias. Aberta por um espaço da sala (`para`),
 * mostra só o que cabe ali, e comprar ou escolher já coloca naquele lugar.
 */
export function Loja({ para, aoFechar }: { para?: LugarId; aoFechar: () => void }) {
  const e = useEstado();
  const { compras, nomesDosGatos, modoTeste } = e.prefs;
  const { lugares } = salaAtual(e);
  const passado = e.ano < new Date().getFullYear();
  const { ganhas, gastas } = carteira(itensDe(e), compras);
  const saldo = saldoDe(e);
  const [lugar, setLugar] = useState(para);
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [comprado, setComprado] = useState<ItemId | null>(null);

  const tem = (i: ItemId) => compras.some((c) => c.item === i);
  const aqui = lugar && lugares[lugar];
  const visiveis = lugar
    ? ORDEM.filter((i) => itensPara(lugar).includes(i)).sort((a, b) => Number(tem(b)) - Number(tem(a)))
    : ORDEM.filter((i) => !categoria || categoriaDe(i) === categoria);
  const aVenda = visiveis.filter((i) => !tem(i));
  const maisBarato = aVenda.length ? ITENS[aVenda[0]] : null;

  const fala = comprado
    ? ondeEsta(comprado, lugares) ? `Negócio fechado! ${ITENS[comprado].nome} já está na sala.` : `Negócio fechado! ${ITENS[comprado].nome} ficou guardado, escolha onde pôr.`
    : !maisBarato
      ? lugar || categoria ? "Daqui você já levou tudo. Vou caçar mercadoria nova." : "Você levou tudo! Volte depois, vou caçar mercadoria nova."
      : modoTeste
        ? "Modo de teste? Então hoje é tudo por minha conta."
      : !ganhas
        ? "Eu só aceito traças. Termine um livro e elas aparecem."
        : saldo < maisBarato.preco
          ? `Faltam ${fmt(maisBarato.preco - saldo)} traças para ${maisBarato.nome}. Vá ler, eu espero.`
          : lugar ? "Para esse cantinho eu tenho isto aqui." : "Hmm, que traças gordinhas. O que vai levar?";

  async function levar(item: ItemId) {
    if (!(await comprar(item, lugar))) return;
    setComprado(item);
    festejar();
  }

  function acao(id: ItemId) {
    const item = ITENS[id];
    if (!tem(id)) {
      return (
        <button className={"btn" + (saldo >= item.preco ? " primary" : "")} type="button" disabled={saldo < item.preco} aria-label={`Comprar ${item.nome} por ${item.preco} traças`} onClick={() => levar(id)}>
          Comprar <Tracas n={item.preco} />
        </button>
      );
    }
    const onde = ondeEsta(id, lugares);
    if (lugar) {
      return (
        <>
          <span className="selo">{onde === lugar ? "Está aqui" : onde ? `Está em: ${nomeDoLugar(onde, nomesDosGatos)}` : "Guardado"}</span>
          {onde === lugar
            ? <button className="btn" type="button" aria-label={`Guardar ${item.nome}`} onClick={() => void arrumarItem(id, null)}>Guardar</button>
            : <button className="btn primary" type="button" aria-label={`Pôr ${item.nome} aqui`} onClick={() => void arrumarItem(id, lugar)}>{onde ? "Trazer para cá" : "Pôr aqui"}</button>}
        </>
      );
    }
    return (
      <div className="field">
        <label htmlFor={`lugar-${id}`}>Onde fica</label>
        <select id={`lugar-${id}`} value={onde ?? ""} onChange={(ev) => void arrumarItem(id, (ev.target.value || null) as LugarId | null)}>
          <option value="">Guardado</option>
          {lugaresPara(id).map((l) => <option key={l} value={l}>{nomeDoLugar(l, nomesDosGatos)}</option>)}
        </select>
      </div>
    );
  }

  return (
    <Janela titulo={`Loja do ${LOJISTA}`} aoFechar={aoFechar} rodape={<span className="note-loja">Cada livro terminado rende 1 traça a cada {PAGINAS_POR_TRACA} páginas. Você já ganhou {fmt(ganhas)} e gastou {fmt(gastas)}.</span>}>
      <div className="balcao">
        <div className="balcao-cena"><Lagartixa px={4} /></div>
        <p className="fala" role="status">{fala}</p>
        <div className="balcao-saldo"><span>Suas traças</span><Tracas n={saldo} /></div>
      </div>
      {passado && <p className="note passado">Você está na sala de {e.ano}. O que puser ou tirar aqui muda só a decoração desse ano.</p>}
      {lugar ? (
        <div className="filtro-lugar">
          <span><strong>{nomeDoLugar(lugar, nomesDosGatos)}</strong> {aqui && ITENS[aqui] ? `com ${ITENS[aqui].nome}` : "vazio"}</span>
          <button className="linkbtn" type="button" onClick={() => { setLugar(undefined); setComprado(null); }}>Ver a loja toda</button>
        </div>
      ) : (
        <div className="categorias" role="group" aria-label="Categorias">
          {([null, ...Object.keys(CATEGORIAS)] as (Categoria | null)[]).map((c) => (
            <button key={c ?? "tudo"} className="chip" type="button" aria-pressed={categoria === c} onClick={() => { setCategoria(c); setComprado(null); }}>{c ? CATEGORIAS[c].nome : "Tudo"}</button>
          ))}
        </div>
      )}
      <ul className="mercadorias">
        {visiveis.map((id) => (
          <li key={id} className={tem(id) ? "meu" : ""}>
            <div className="vitrine"><Amostra item={id} /></div>
            <h3>{ITENS[id].nome}</h3>
            <p>{ITENS[id].descricao}</p>
            {acao(id)}
          </li>
        ))}
      </ul>
      {!e.prefs.gatos && visiveis.some((i) => categoriaDe(i) === "gatos" && tem(i)) && <p className="note">Os gatos estão escondidos. Para ver o que eles usam, mostre-os em Decorar.</p>}
    </Janela>
  );
}

/** Espaços que são uma faixa da estante: o item é desenhado por ela, e aqui fica só a área de clique. */
const FAIXAS = ["enfeite", "led"];

/** Um espaço da sala: vazio (só o contorno) ou com o que foi comprado. Clicar mostra o que cabe ali. */
export function Lugar({ id }: { id: Exclude<LugarId, "papel" | `gato-${string}`> }) {
  const item = salaAtual(useEstado()).lugares[id];
  const { nome, tipo } = LUGARES[id];
  return (
    <button type="button" className={`lugar ${tipo} ${id}${item ? "" : " vago"}`} title={item ? ITENS[item].nome : `${nome}: vazio`} aria-label={item ? `${nome}: ${ITENS[item].nome}. Mudar` : `${nome}: vazio. Ver o que cabe aqui`} onClick={() => abrirLoja(id)}>
      {item && !FAIXAS.includes(id) && <ArteDoItem item={item} />}
    </button>
  );
}
