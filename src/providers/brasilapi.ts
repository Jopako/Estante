import { limparIsbn, pareceIsbn, isbn13 } from "./isbn";
import { ErroHttp, getJson } from "./http";
import type { Provedor } from "./types";

interface BrasilIsbn {
  isbn: string;
  title?: string;
  subtitle?: string | null;
  authors?: string[];
  publisher?: string;
  year?: number;
  format?: string;
  page_count?: number | null;
  subjects?: string[];
  cover_url?: string | null;
  provider?: string;
}

/** Edições brasileiras por ISBN (agrega CBL, Mercado Editorial, Open Library e Google Books). */
export const brasilApi: Provedor = {
  id: "brasilapi",
  nome: "BrasilAPI (só ISBN)",
  somenteIsbn: true,
  disponivel: () => true,
  async buscar(q, sinal) {
    if (!pareceIsbn(q)) return [];
    const isbn = limparIsbn(q);
    const d = await getJson<BrasilIsbn>(`https://brasilapi.com.br/api/isbn/v1/${isbn}`, sinal).catch((e) => {
      // 404 = não catalogado; 400 = ISBN inválido. Nenhum dos dois é falha da fonte.
      if (e instanceof ErroHttp && (e.status === 404 || e.status === 400)) return null;
      throw e;
    });
    if (!d?.title) return [];
    return [
      {
        titulo: d.title,
        autor: d.authors?.join(", ") || "Autor desconhecido",
        isbn: isbn13(d.isbn) ?? isbn13(isbn),
        editora: d.publisher,
        ano: d.year,
        paginas: d.page_count && d.page_count > 0 ? d.page_count : undefined,
        idioma: "Português",
        formato: d.format,
        categorias: d.subjects ?? [],
        capaUrl: d.cover_url ?? undefined,
        fonte: "brasilapi",
        idExterno: d.isbn,
      },
    ];
  },
};
