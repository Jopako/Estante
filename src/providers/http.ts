export class ErroHttp extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

export async function getJson<T>(url: string, sinal: AbortSignal, init?: RequestInit): Promise<T> {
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
