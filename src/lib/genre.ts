import type { GENEROS } from "../domain/types";

type Genero = (typeof GENEROS)[number];

export function normalizar(s: string | undefined | null): string {
  return String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Traduz categorias soltas das APIs (em inglês ou português) para a lista própria de gêneros. */
export function mapearGenero(categorias: string[] | string | undefined): Genero {
  const c = normalizar(Array.isArray(categorias) ? categorias.join(" / ") : categorias);
  if (/fantasy|fantasia/.test(c)) return "Fantasia";
  if (/science fiction|ficcao cientifica|sci fi/.test(c)) return "Ficção científica";
  if (/biograph|memoir|biografia|memoria/.test(c)) return "Biografia";
  if (/poetry|poesia|poemas/.test(c)) return "Poesia";
  if (/classic|classico/.test(c)) return "Clássicos";
  if (/romance/.test(c)) return "Romance";
  if (/essay|philosoph|history|self help|business|science|psycholog|ensaio|filosofia|historia|nao ficcao|nonfiction|non fiction/.test(c)) return "Não ficção";
  if (/fiction|ficcao|novel|stories|contos|literatura/.test(c)) return "Ficção";
  return "Outro";
}
