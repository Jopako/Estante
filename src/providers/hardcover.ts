import { NATIVO, temChaves } from "../lib/nativo";
import { limparIsbn, pareceIsbn, isbn13 } from "./isbn";
import { anoDeTexto, getJson, idiomaLegivel } from "./http";
import type { EdicaoBruta, Provedor } from "./types";

interface HCEdition {
  id: number;
  book_id: number;
  title?: string | null;
  edition_format?: string | null;
  pages?: number | null;
  release_date?: string | null;
  isbn_10?: string | null;
  isbn_13?: string | null;
  publisher?: { name?: string } | null;
  language?: { code2?: string | null } | null;
  image?: { url?: string | null } | null;
  contributions?: { author?: { name?: string } | null }[];
}
interface HCLivro {
  id: string | number;
  title?: string;
  author_names?: string[];
  genres?: string[];
}
interface Resposta<T> {
  data?: T;
  errors?: unknown;
}

const CAMPOS = "id book_id title edition_format pages release_date isbn_10 isbn_13 publisher { name } language { code2 } image { url } contributions { author { name } }";

/** Quem põe o token é o lado nativo, no app, ou o serviço local (servico.ts), no navegador. */
async function consultar<T>(query: string, variables: object, sinal: AbortSignal): Promise<T> {
  const r = await getJson<Resposta<T>>(NATIVO ? "https://api.hardcover.app/v1/graphql" : "/servico/hardcover", sinal, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (r.errors || !r.data) throw new Error("Hardcover recusou a consulta");
  return r.data;
}

function converter(e: HCEdition, livro?: HCLivro): EdicaoBruta {
  const idioma = idiomaLegivel(e.language?.code2 ?? undefined);
  const autores = e.contributions?.map((c) => c.author?.name).filter((n): n is string => !!n) ?? [];
  return {
    titulo: (idioma === "Português" ? e.title : livro?.title) || e.title || livro?.title || "Sem título",
    autor: livro?.author_names?.[0] ?? autores[0] ?? "Autor desconhecido",
    isbn: isbn13(e.isbn_13 ?? e.isbn_10 ?? undefined),
    editora: e.publisher?.name,
    ano: anoDeTexto(e.release_date ?? undefined),
    paginas: e.pages && e.pages > 0 ? e.pages : undefined,
    idioma,
    formato: e.edition_format ?? undefined,
    categorias: livro?.genres?.slice(0, 6) ?? [],
    capaUrl: e.image?.url ?? undefined,
    fonte: "hardcover",
    idExterno: String(e.id),
  };
}

/** Busca por título usa a consulta `search`; as edições em português vêm primeiro e as outras completam. */
export const hardcover: Provedor = {
  id: "hardcover",
  nome: "Hardcover",
  disponivel: () => (NATIVO ? temChaves().hardcover : __TEM_HARDCOVER__),
  async buscar(q, sinal) {
    if (pareceIsbn(q)) {
      const r = await consultar<{ editions: HCEdition[] }>(`query($v: String!) { editions(where: {isbn_13: {_eq: $v}}, limit: 5) { ${CAMPOS} } }`, { v: isbn13(limparIsbn(q)) }, sinal);
      return r.editions.map((e) => converter(e));
    }
    const s = await consultar<{ search?: { results?: { hits?: { document: HCLivro }[] } } }>(`query($q: String!) { search(query: $q, query_type: "Book", per_page: 4, page: 1) { results } }`, { q }, sinal);
    const livros = new Map((s.search?.results?.hits ?? []).map((h) => [Number(h.document.id), h.document]));
    if (!livros.size) return [];
    const r = await consultar<{ pt: HCEdition[]; outras: HCEdition[] }>(
      `query($ids: [Int!]) {
        pt: editions(where: {book_id: {_in: $ids}, language: {code2: {_eq: "pt"}}}, order_by: {users_count: desc}, limit: 20) { ${CAMPOS} }
        outras: editions(where: {book_id: {_in: $ids}}, order_by: {users_count: desc}, limit: 10) { ${CAMPOS} }
      }`,
      { ids: [...livros.keys()] },
      sinal,
    );
    const vistas = new Set<number>();
    return [...r.pt, ...r.outras].filter((e) => !vistas.has(e.id) && vistas.add(e.id)).map((e) => converter(e, livros.get(e.book_id)));
  },
};
