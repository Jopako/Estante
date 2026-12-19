import { useSyncExternalStore } from "react";
import { lerChaves, NATIVO } from "../lib/nativo";
import { repo } from "./index";
import type { Backup, ImagemChave } from "./repo";
import { arrumar, atualizarLugares, carteira, ITENS, lugaresPara, type ItemId, type LugarId } from "../domain/loja";
import { atualizarSalas, comLugares, encerrarTeste, salaDo, virarAno, type Sala } from "../domain/sala";
import { PREFERENCIAS_PADRAO, type Item, type Leitura, type Livro, type Meta, type Preferencias } from "../domain/types";


export interface Estado {
  carregado: boolean;
  /** Por que os dados não abriram. */
  erro?: string;
  livros: Livro[];
  leituras: Leitura[];
  metas: Meta[];
  prefs: Preferencias;
  /** Ano da estante que está na tela. */
  ano: number;
  /** URLs locais (blob:) das capas, por id do livro. */
  capas: Record<string, string>;
  fundoUrl?: string;
  avatarUrl?: string;
}

let estado: Estado = { carregado: false, livros: [], leituras: [], metas: [], prefs: PREFERENCIAS_PADRAO, ano: new Date().getFullYear(), capas: {} };
const ouvintes = new Set<() => void>();
let urlsAtuais: string[] = [];

function publicar(novo: Estado) {
  estado = novo;
  ouvintes.forEach((f) => f());
}

export async function recarregar(): Promise<void> {
  const [livros, leituras, guardadas, fundo, avatar] = await Promise.all([
    repo.livros.listar(),
    repo.leituras.listar(),
    repo.config.preferencias(),
    repo.config.imagem("fundo"),
    repo.config.imagem("avatar"),
  ]);
  let prefs: Preferencias = { ...PREFERENCIAS_PADRAO, ...guardadas, lugares: atualizarLugares(guardadas?.lugares ?? {}), salas: atualizarSalas(guardadas?.salas) };
  const virada = virarAno(prefs, new Date().getFullYear());
  if (virada) {
    await repo.config.salvarPreferencias(virada);
    prefs = { ...prefs, ...virada };
  }
  const anos = new Set<number>(estado.metas.map((m) => m.ano));
  for (const l of leituras) if (l.dataFim) anos.add(parseInt(l.dataFim.slice(0, 4), 10));
  anos.add(new Date().getFullYear());
  const metas: Meta[] = [];
  for (const ano of anos) {
    const m = await repo.metas.obter(ano);
    if (m) metas.push(m);
  }
  urlsAtuais.forEach((u) => URL.revokeObjectURL(u));
  urlsAtuais = [];
  const nova = (b: Blob | undefined) => {
    if (!b) return undefined;
    const u = URL.createObjectURL(b);
    urlsAtuais.push(u);
    return u;
  };
  const capas: Record<string, string> = {};
  for (const l of livros) {
    const u = nova(l.capa) ?? l.capaUrl;
    if (u) capas[l.id] = u;
  }
  publicar({
    carregado: true,
    livros,
    leituras,
    metas,
    prefs,
    ano: estado.ano,
    capas,
    fundoUrl: nova(fundo),
    avatarUrl: nova(avatar),
  });
}

/** Primeira leitura, ao abrir o app. */
export async function iniciar() {
  try {
    if (NATIVO) await lerChaves();
    await recarregar();
  } catch (x) {
    publicar({ ...estado, erro: String(x) });
  }
}

export function useEstado(): Estado {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => estado,
  );
}

export function itensDe(e: Estado): Item[] {
  const porId = new Map(e.livros.map((l) => [l.id, l]));
  const out: Item[] = [];
  for (const leitura of e.leituras) {
    const livro = porId.get(leitura.livroId);
    if (livro) out.push({ livro, leitura });
  }
  return out;
}

/** Vai para a estante de outro ano. */
export function mudarAno(ano: number) {
  if (ano !== estado.ano) publicar({ ...estado, ano });
}
/** A sala do ano que está na tela. */
export const salaAtual = (e: Estado): Sala => salaDo(e.prefs, e.ano);

/** A meta do ano, ou nada se você não definiu uma para ele. */
export function metaDoAno(e: Estado, ano: number): number | undefined {
  return e.metas.find((m) => m.ano === ano)?.quantidade;
}

/* ---------- ações (gravam no repositório e recarregam) ---------- */
export async function adicionar(livro: Livro, leitura: Leitura) {
  await repo.livros.salvar(livro);
  await repo.leituras.salvar(leitura);
  await recarregar();
}
export async function salvarLeitura(leitura: Leitura) {
  await repo.leituras.salvar({ ...leitura, atualizadoEm: Date.now() });
  await recarregar();
}
export async function salvarLivro(livro: Livro) {
  await repo.livros.salvar({ ...livro, atualizadoEm: Date.now() });
  await recarregar();
}
export async function removerLeitura(id: string) {
  await repo.leituras.remover(id);
  await recarregar();
}
export async function removerLivro(id: string) {
  await repo.livros.remover(id);
  await recarregar();
}
/** Sem quantidade, o ano fica sem meta. */
export async function salvarMeta(ano: number, quantidade: number | null) {
  if (quantidade === null) await repo.metas.remover(ano);
  else await repo.metas.salvar({ ano, quantidade });
  await recarregar();
}
export async function salvarPrefs(p: Partial<Preferencias>) {
  await repo.config.salvarPreferencias(p);
  await recarregar();
}
/** Uma operação da loja por vez: cada uma parte do resultado da anterior, mesmo com cliques rápidos. */
let filaDaLoja: Promise<unknown> = Promise.resolve();
function naFila<T>(f: () => Promise<T>): Promise<T> {
  const r = filaDaLoja.then(f);
  filaDaLoja = r.catch(() => undefined);
  return r;
}
/** Saldo para gastar: infinito no modo de teste. */
export const saldoDe = (e: Estado) => (e.prefs.modoTeste ? Infinity : carteira(itensDe(e), e.prefs.compras).saldo);

/** Liga e desliga as traças infinitas. Ao desligar, o que foi pego no teste some e a sala volta a ser como era. */
export const alternarModoTeste = (): Promise<void> =>
  naFila(async () => {
    const { modoTeste, lugares, salas } = estado.prefs;
    await salvarPrefs(modoTeste ? encerrarTeste(estado.prefs) : { modoTeste: { lugares, salas } });
  });

/** Compra e já põe, na sala do ano que está na tela, no lugar pedido ou no primeiro livre. Devolve falso se não houver saldo ou se já for seu. */
export const comprar = (item: ItemId, lugar?: LugarId): Promise<boolean> =>
  naFila(async () => {
    const { compras, modoTeste } = estado.prefs, { lugares } = salaAtual(estado);
    if (compras.some((c) => c.item === item) || saldoDe(estado) < ITENS[item].preco) return false;
    const livre = lugar ?? lugaresPara(item).find((l) => !lugares[l]) ?? null;
    await salvarPrefs({ compras: [...compras, modoTeste ? { item, preco: 0, em: Date.now(), teste: true } : { item, preco: ITENS[item].preco, em: Date.now() }], ...comLugares(estado.prefs, estado.ano, arrumar(lugares, item, livre)) });
    return true;
  });
export const arrumarItem = (item: ItemId, lugar: LugarId | null): Promise<void> =>
  naFila(() => salvarPrefs(comLugares(estado.prefs, estado.ano, arrumar(salaAtual(estado).lugares, item, lugar))));
export async function definirImagem(chave: ImagemChave, blob: Blob | null) {
  await repo.config.salvarImagem(chave, blob);
  await recarregar();
}
export const exportarBackup = () => repo.exportar();
export async function importarBackup(b: Backup) {
  await repo.importar(b);
  await recarregar();
}
export async function apagarTudo() {
  await repo.apagarTudo();
  await recarregar();
}
