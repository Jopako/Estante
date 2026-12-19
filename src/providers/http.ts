import { consultar, NATIVO } from "../lib/nativo";

export class ErroHttp extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

export async function getJson<T>(url: string, sinal: AbortSignal, init?: RequestInit): Promise<T> {
  if (NATIVO) {
    // O lado nativo tem tempo limite próprio; aqui basta não esperar por uma busca cancelada.
    const r = await new Promise<{ status: number; corpo: string }>((ok, erro) => {
      const parar = () => erro(new DOMException("Cancelada", "AbortError"));
      if (sinal.aborted) return parar();
      sinal.addEventListener("abort", parar, { once: true });
      consultar(url, init?.body as string | undefined).then(ok, erro);
    });
    if (r.status < 200 || r.status > 299) throw new ErroHttp(r.status);
    return JSON.parse(r.corpo) as T;
  }
  const res = await fetch(url, { ...init, signal: sinal, headers: { Accept: "application/json", ...(init?.headers ?? {}) } });
  if (!res.ok) throw new ErroHttp(res.status);
  return (await res.json()) as T;
}

export function anoDeTexto(s: string | undefined): number | undefined {
  const m = s?.match(/\b(1[5-9]\d{2}|20\d{2})\b/);
  return m ? Number(m[1]) : undefined;
}

export function idiomaLegivel(codigo: string | undefined): string | undefined {
  if (!codigo) return undefined;
  const c = codigo.toLowerCase().replace("/languages/", "");
  const mapa: Record<string, string> = {
    pt: "Português", por: "Português", "pt-br": "Português", en: "Inglês", eng: "Inglês",
    es: "Espanhol", spa: "Espanhol", fr: "Francês", fre: "Francês", fra: "Francês",
    de: "Alemão", ger: "Alemão", deu: "Alemão", it: "Italiano", ita: "Italiano",
  };
  return mapa[c] ?? c;
}
