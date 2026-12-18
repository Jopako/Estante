import { useSyncExternalStore } from "react";
import { repo } from "./index";
import type { Backup, ImagemChave } from "./repo";
import { META_PADRAO, PREFERENCIAS_PADRAO, type Item, type Leitura, type Livro, type Meta, type Preferencias } from "../domain/types";

export interface Estado {
  carregado: boolean;
  livros: Livro[];
  leituras: Leitura[];
  metas: Meta[];
  prefs: Preferencias;
  /** URLs locais (blob:) das capas, por id do livro. */
  capas: Record<string, string>;
  fundoUrl?: string;
  avatarUrl?: string;
}

let estado: Estado = { carregado: false, livros: [], leituras: [], metas: [], prefs: PREFERENCIAS_PADRAO, capas: {} };
const ouvintes = new Set<() => void>();
let urlsAtuais: string[] = [];

function publicar(novo: Estado) {
  estado = novo;
  ouvintes.forEach((f) => f());
}

export async function recarregar(): Promise<void> {
  const [livros, leituras, prefs, fundo, avatar] = await Promise.all([
    repo.livros.listar(),
    repo.leituras.listar(),
    repo.config.preferencias(),
    repo.config.imagem("fundo"),
    repo.config.imagem("avatar"),
  ]);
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
    prefs: { ...PREFERENCIAS_PADRAO, ...prefs },
    capas,
    fundoUrl: nova(fundo),
    avatarUrl: nova(avatar),
  });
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

export function metaDoAno(e: Estado, ano: number): number {
  return e.metas.find((m) => m.ano === ano)?.quantidade ?? META_PADRAO;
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
export async function salvarMeta(meta: Meta) {
  await repo.metas.salvar(meta);
  await recarregar();
}
export async function salvarPrefs(p: Partial<Preferencias>) {
  await repo.config.salvarPreferencias(p);
  await recarregar();
}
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
