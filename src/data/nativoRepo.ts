import type { Leitura, Livro, Meta, Preferencias } from "../domain/types";
import { blobParaDataUrl, dataUrlParaBlob } from "../lib/blob";
import type { Op, Ponte } from "../lib/nativo";
import type { ImagemChave, Repositorio } from "./repo";

/**
 * Repositório do app de computador: os dados ficam num arquivo SQLite, do lado nativo.
 * Lê tudo uma vez ao abrir e responde da memória; cada mudança é gravada antes de valer aqui.
 */
export function criarRepositorioNativo(ponte: Ponte): Repositorio {
  const livros = new Map<string, Livro>();
  const leituras = new Map<string, Leitura>();
  const metas = new Map<number, Meta>();
  const imagens = new Map<ImagemChave, Blob>();
  let prefs: Partial<Preferencias> = {};

  async function carregar() {
    const b = await ponte.abrir();
    for (const { capa, ...l } of b.livros) livros.set(l.id, capa ? { ...l, capa: await dataUrlParaBlob(capa) } : l);
    for (const l of b.leituras) leituras.set(l.id, l);
    for (const m of b.metas) metas.set(m.ano, m);
    for (const k of ["fundo", "avatar"] as ImagemChave[]) {
      const u = b.imagens[k];
      if (u) imagens.set(k, await dataUrlParaBlob(u));
    }
    prefs = b.preferencias;
  }
  const inicio = carregar();
  inicio.catch(() => undefined); // quem ler recebe o erro

  /** Uma mudança por vez, na ordem em que foram pedidas. */
  let fila: Promise<unknown> = inicio;
  function mudar(f: () => Promise<void>): Promise<void> {
    const r = fila.then(f);
    fila = r.catch(() => inicio);
    return r;
  }
  const ler = async <T>(f: () => T): Promise<T> => { await inicio; return f(); };

  const opDoLivro = async ({ capa, ...dados }: Livro): Promise<Op> => {
    const manterCapa = !!capa && livros.get(dados.id)?.capa === capa;
    return { op: "livro", id: dados.id, dados, capa: capa && !manterCapa ? await blobParaDataUrl(capa) : null, manterCapa };
  };
  const opDaLeitura = (l: Leitura): Op => ({ op: "leitura", id: l.id, livroId: l.livroId, dados: l });

  return {
    livros: {
      listar: () => ler(() => [...livros.values()]),
      obter: (id) => ler(() => livros.get(id)),
      salvar: (l) => mudar(async () => {
        await ponte.gravar([await opDoLivro(l)]);
        livros.set(l.id, l);
      }),
      remover: (id) => mudar(async () => {
        await ponte.gravar([{ op: "removerLivro", id }]);
        livros.delete(id);
        for (const l of [...leituras.values()]) if (l.livroId === id) leituras.delete(l.id);
      }),
    },
    leituras: {
      listar: () => ler(() => [...leituras.values()]),
      salvar: (l) => mudar(async () => {
        await ponte.gravar([opDaLeitura(l)]);
        leituras.set(l.id, l);
      }),
      remover: (id) => mudar(async () => {
        await ponte.gravar([{ op: "removerLeitura", id }]);
        leituras.delete(id);
      }),
    },
    metas: {
      obter: (ano) => ler(() => metas.get(ano)),
      salvar: (m) => mudar(async () => {
        await ponte.gravar([{ op: "meta", ...m }]);
        metas.set(m.ano, m);
      }),
      remover: (ano) => mudar(async () => {
        await ponte.gravar([{ op: "removerMeta", ano }]);
        metas.delete(ano);
      }),
    },
    config: {
      preferencias: () => ler(() => prefs),
      salvarPreferencias: (p) => mudar(async () => {
        const novas = { ...prefs, ...p };
        await ponte.gravar([{ op: "config", chave: "preferencias", valor: novas }]);
        prefs = novas;
      }),
      imagem: (k) => ler(() => imagens.get(k)),
      salvarImagem: (k, blob) => mudar(async () => {
        await ponte.gravar([{ op: "config", chave: `img:${k}`, valor: blob && (await blobParaDataUrl(blob)) }]);
        if (blob) imagens.set(k, blob);
        else imagens.delete(k);
      }),
    },
    async exportar() {
      await fila.catch(() => undefined);
      return ponte.abrir();
    },
    async importar(b) {
      if (b?.versao !== 1 || !Array.isArray(b.livros) || !Array.isArray(b.leituras)) throw new Error("Arquivo de backup inválido.");
      const ops: Op[] = [{ op: "limpar" }];
      for (const { capa, ...dados } of b.livros) ops.push({ op: "livro", id: dados.id, dados, capa: capa ?? null, manterCapa: false });
      for (const l of b.leituras) ops.push(opDaLeitura(l));
      for (const m of b.metas ?? []) ops.push({ op: "meta", ano: m.ano, quantidade: m.quantidade });
      ops.push({ op: "config", chave: "preferencias", valor: b.preferencias ?? {} });
      for (const k of ["fundo", "avatar"] as ImagemChave[]) if (b.imagens?.[k]) ops.push({ op: "config", chave: `img:${k}`, valor: b.imagens[k] });
      await mudar(async () => {
        await ponte.gravar(ops);
        for (const m of [livros, leituras, metas, imagens]) m.clear();
        await carregar();
      });
    },
    apagarTudo: () => mudar(async () => {
      await ponte.gravar([{ op: "limpar" }]);
      for (const m of [livros, leituras, metas, imagens]) m.clear();
      prefs = {};
    }),
  };
}
