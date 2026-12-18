import { useState } from "react";
import { arrumarItem, comprar, itensDe, useEstado } from "../data/store";
import { carteira, ITENS, lugaresPara, LUGARES, ondeEsta, PAGINAS_POR_TRACA, type GatoId, type ItemId, type LugarId } from "../domain/loja";
import { ArteDoItem, Lagartixa, Traca } from "../lib/loja";
import { festejar, fmt, Janela } from "../ui";

const ORDEM = (Object.keys(ITENS) as ItemId[]).sort((a, b) => ITENS[a].preco - ITENS[b].preco);

/** Tamanho do pixel na vitrine, para todos caberem. */
const VITRINE: Record<ItemId, number> = { planta: 2, quadro: 2, laco: 5, ceu: 4 };

export const Tracas = ({ n }: { n: number }) => <span className="tracas"><Traca />{fmt(n)}</span>;

const nomeDoLugar = (l: LugarId, nomes: Partial<Record<GatoId, string>>) => (l.startsWith("gato-") && nomes[l.slice(5) as GatoId]) || LUGARES[l].nome;

/** Balcão da lagartixa: comprar com traças e escolher onde cada coisa fica. */
export function Loja({ aoFechar }: { aoFechar: () => void }) {
  const e = useEstado();
  const { ganhas, gastas, saldo } = carteira(itensDe(e), e.prefs.compras);
  const tem = (i: ItemId) => e.prefs.compras.some((c) => c.item === i);
  const restam = ORDEM.filter((i) => !tem(i));
  const [comprado, setComprado] = useState<ItemId | null>(null);

  const fala = comprado
    ? `Negócio fechado! ${ITENS[comprado].nome} já está na sala.`
    : !restam.length
      ? "Você levou tudo! Volte depois, vou caçar mercadoria nova."
      : !ganhas
        ? "Eu só aceito traças. Termine um livro e elas aparecem."
        : saldo >= ITENS[restam[0]].preco
          ? "Hmm, que traças gordinhas. O que vai levar?"
          : `Faltam ${fmt(ITENS[restam[0]].preco - saldo)} traças para ${ITENS[restam[0]].nome}. Vá ler, eu espero.`;

  async function levar(item: ItemId) {
    if (!(await comprar(item))) return;
    setComprado(item);
    festejar();
  }

  return (
    <Janela titulo="Loja da lagartixa" aoFechar={aoFechar} rodape={<span className="note-loja">Cada livro terminado rende 1 traça a cada {PAGINAS_POR_TRACA} páginas. Você já ganhou {fmt(ganhas)} e gastou {fmt(gastas)}.</span>}>
      <div className="balcao">
        <div className="balcao-cena"><Lagartixa px={4} /></div>
        <p className="fala" role="status">{fala}</p>
        <div className="balcao-saldo"><span>Suas traças</span><Tracas n={saldo} /></div>
      </div>
      <ul className="mercadorias">
        {ORDEM.map((id) => {
          const item = ITENS[id], meu = tem(id), onde = ondeEsta(id, e.prefs.lugares);
          return (
            <li key={id} className={meu ? "meu" : ""}>
              <div className="vitrine"><ArteDoItem item={id} px={VITRINE[id]} /></div>
              <h3>{item.nome}</h3>
              <p>{item.descricao}</p>
              {meu ? (
                <div className="field">
                  <label htmlFor={`lugar-${id}`}>Onde fica</label>
                  <select id={`lugar-${id}`} value={onde ?? ""} onChange={(ev) => void arrumarItem(id, (ev.target.value || null) as LugarId | null)}>
                    <option value="">Guardado</option>
                    {lugaresPara(id).map((l) => <option key={l} value={l}>{nomeDoLugar(l, e.prefs.nomesDosGatos)}</option>)}
                  </select>
                </div>
              ) : (
                <button className={"btn" + (saldo >= item.preco ? " primary" : "")} type="button" disabled={saldo < item.preco} aria-label={`Comprar ${item.nome} por ${item.preco} traças`} onClick={() => levar(id)}>
                  Comprar <Tracas n={item.preco} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {!e.prefs.gatos && e.prefs.compras.some((c) => ITENS[c.item]?.tipo === "gato") && <p className="note">Os gatos estão escondidos. Para ver o laço, mostre-os em Decorar.</p>}
    </Janela>
  );
}

/** Um espaço da sala: vazio (só o contorno) ou com o que foi comprado. Clicar abre a loja. */
export function Lugar({ id, aoAbrir }: { id: "parede-esq" | "parede-dir" | "topo"; aoAbrir: () => void }) {
  const item = useEstado().prefs.lugares[id];
  const nome = LUGARES[id].nome;
  return (
    <button type="button" className={`lugar ${id}${item && ITENS[item] ? "" : " vago"}`} title={item ? ITENS[item]?.nome : `${nome}: vazio`} aria-label={item ? `${nome}: ${ITENS[item]?.nome}. Mudar` : `${nome}: vazio. Abrir a loja`} onClick={aoAbrir}>
      {item && ITENS[item] && <ArteDoItem item={item} />}
    </button>
  );
}
