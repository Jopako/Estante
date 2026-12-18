import { brasilApi } from "./brasilapi";
import { google } from "./google";
import { hardcover } from "./hardcover";
import { ErroHttp } from "./http";
import { isbn13, pareceIsbn } from "./isbn";
import { juntar } from "./merge";
import { openLibrary } from "./openlibrary";
import type { EdicaoBruta, Obra, Provedor } from "./types";

/** Para somar uma fonte nova: escreva um `Provedor` e coloque aqui. */
export const PROVEDORES: Provedor[] = [google, openLibrary, hardcover, brasilApi];

export type EstadoFonte = { estado: "buscando" } | { estado: "ok"; edicoes: number } | { estado: "erro"; mensagem: string };

const TEMPO_LIMITE_MS = 12_000;

/**
 * Consulta as fontes em paralelo. Cada fonte tem tempo limite próprio: se uma cai ou demora,
 * as outras continuam. `aoAtualizar` é chamado a cada resposta com a junção parcial.
 */
export async function buscarEmTodas(
  consulta: string,
  fontes: Provedor[],
  aoAtualizar: (obras: Obra[], estados: Record<string, EstadoFonte>) => void,
  sinalExterno?: AbortSignal,
): Promise<void> {
  const brutos: EdicaoBruta[] = [];
  const estados: Record<string, EstadoFonte> = {};
  for (const f of fontes) estados[f.id] = { estado: "buscando" };
  aoAtualizar([], { ...estados });

  await Promise.all(
    fontes.map(async (f) => {
      const ctl = new AbortController();
      const parar = () => ctl.abort();
      sinalExterno?.addEventListener("abort", parar);
      const t = setTimeout(parar, TEMPO_LIMITE_MS);
      try {
        const r = await f.buscar(consulta, ctl.signal);
        brutos.push(...r);
        estados[f.id] = { estado: "ok", edicoes: r.length };
      } catch (e) {
        estados[f.id] = { estado: "erro", mensagem: ctl.signal.aborted ? "demorou demais" : e instanceof ErroHttp && e.status === 429 ? "limite de consultas atingido, tente mais tarde" : "indisponível" };
      } finally {
        clearTimeout(t);
        sinalExterno?.removeEventListener("abort", parar);
      }
      if (!sinalExterno?.aborted) aoAtualizar(juntar(brutos, pareceIsbn(consulta) ? isbn13(consulta) : undefined), { ...estados });
    }),
  );
}

export type { Obra, Edicao } from "./types";
