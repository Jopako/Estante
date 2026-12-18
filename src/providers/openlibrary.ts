import { limparIsbn, pareceIsbn, isbn13 } from "./isbn";
import { anoDeTexto, getJson, idiomaLegivel } from "./http";
import type { EdicaoBruta, Provedor } from "./types";

interface OLDoc {
  key: string; // /works/OL123W
  title?: string;
  author_name?: string[];
  subject?: string[];
  cover_i?: number;
}
interface OLEdition {
  key: string;
  title?: string;
  publishers?: string[];
  publish_date?: string;
  number_of_pages?: number;
  isbn_13?: string[];
  isbn_10?: string[];
  covers?: number[];
  languages?: { key: string }[];
  physical_format?: string;
}

/** A Open Library pede poucas chamadas por segundo; cada obra custa uma a mais. */
const MAX_OBRAS = 2;

export const openLibrary: Provedor = {
  id: "openlibrary",
  nome: "Open Library",
  disponivel: () => true,
  async buscar(q, sinal) {
    const url = new URL("https://openlibrary.org/search.json");
    if (pareceIsbn(q)) url.searchParams.set("isbn", limparIsbn(q));
    else url.searchParams.set("q", q);
    url.searchParams.set("limit", String(MAX_OBRAS));
    url.searchParams.set("fields", "key,title,author_name,subject,cover_i");
    const busca = await getJson<{ docs?: OLDoc[] }>(url.toString(), sinal);
    const obras = (busca.docs ?? []).filter((d) => d.title).slice(0, MAX_OBRAS);

    const grupos = await Promise.all(
      obras.map(async (obra) => {
        try {
          const eds = await getJson<{ entries?: OLEdition[] }>(`https://openlibrary.org${obra.key}/editions.json?limit=40`, sinal);
          return { obra, eds: eds.entries ?? [] };
        } catch {
          return { obra, eds: [] as OLEdition[] };
        }
      }),
    );

    const out: EdicaoBruta[] = [];
    for (const { obra, eds } of grupos) {
      for (const e of eds) {
        const isbn = isbn13(e.isbn_13?.[0] ?? e.isbn_10?.[0]);
        const capaId = e.covers?.find((c) => c > 0);
        const idioma = idiomaLegivel(e.languages?.[0]?.key);
        out.push({
          // Traduções para outras línguas ficam sob o título da obra, senão cada uma vira um resultado.
          titulo: (idioma === "Português" && e.title) || obra.title!,
          autor: obra.author_name?.join(", ") ?? "Autor desconhecido",
          isbn,
          editora: e.publishers?.[0],
          ano: anoDeTexto(e.publish_date),
          paginas: e.number_of_pages && e.number_of_pages > 0 ? e.number_of_pages : undefined,
          idioma,
          formato: e.physical_format,
          categorias: obra.subject?.slice(0, 8) ?? [],
          // Pelo número da capa, e não pelo ISBN: por ISBN há limite de 100 a cada 5 minutos e muitas não existem.
          capaUrl: capaId ? `https://covers.openlibrary.org/b/id/${capaId}-L.jpg?default=false` : undefined,
          fonte: "openlibrary",
          idExterno: e.key,
        });
      }
    }
    return out;
  },
};
