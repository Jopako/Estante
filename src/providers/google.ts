import { limparIsbn, pareceIsbn, isbn13 } from "./isbn";
import { anoDeTexto, getJson, idiomaLegivel } from "./http";
import type { EdicaoBruta, Provedor } from "./types";

interface GVolume {
  id: string;
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publisher?: string;
    publishedDate?: string;
    pageCount?: number;
    categories?: string[];
    language?: string;
    printType?: string;
    industryIdentifiers?: { type: string; identifier: string }[];
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
}

/** Tira aspas que sobrem no .env: com elas o Google recusa a chave. */
const KEY = import.meta.env.VITE_GOOGLE_BOOKS_KEY?.replace(/["'\s]/g, "");

export const google: Provedor = {
  id: "google",
  nome: "Google Books",
  disponivel: () => true,
  async buscar(q, sinal) {
    const termo = pareceIsbn(q) ? `isbn:${limparIsbn(q)}` : q;
    const url = new URL("https://www.googleapis.com/books/v1/volumes");
    url.searchParams.set("q", termo);
    url.searchParams.set("maxResults", "20");
    url.searchParams.set("printType", "books");
    if (KEY) url.searchParams.set("key", KEY);
    const data = await getJson<{ items?: GVolume[] }>(url.toString(), sinal);
    const out: EdicaoBruta[] = [];
    for (const v of data.items ?? []) {
      const i = v.volumeInfo;
      if (!i?.title) continue;
      const ids = i.industryIdentifiers ?? [];
      const isbn = isbn13(ids.find((x) => x.type === "ISBN_13")?.identifier ?? ids.find((x) => x.type === "ISBN_10")?.identifier);
      const capa = (i.imageLinks?.thumbnail ?? i.imageLinks?.smallThumbnail)?.replace(/^http:/, "https:").replace("&edge=curl", "");
      // O Google devolve 128 px por padrão; `fife` pede uma capa maior.
      const capaGrande = capa && `${capa}&fife=w480-h720`;
      out.push({
        titulo: i.title,
        autor: i.authors?.join(", ") ?? "Autor desconhecido",
        isbn,
        editora: i.publisher,
        ano: anoDeTexto(i.publishedDate),
        paginas: i.pageCount && i.pageCount > 0 ? i.pageCount : undefined,
        idioma: idiomaLegivel(i.language),
        categorias: i.categories ?? [],
        capaUrl: capaGrande,
        fonte: "google",
        idExterno: v.id,
      });
    }
    return out;
  },
};
