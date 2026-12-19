import { dataUrlParaBlob } from "./blob";
import { baixarCapaNativa, NATIVO } from "./nativo";

/** Reduz e recomprime uma foto enviada pelo usuário. `quadrado` recorta o centro (foto de perfil). */
export async function prepararFoto(file: File, max: number, qualidade: number, quadrado = false): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  let sx = 0, sy = 0, sw = bmp.width, sh = bmp.height;
  if (quadrado) {
    const s = Math.min(bmp.width, bmp.height);
    sx = (bmp.width - s) / 2;
    sy = (bmp.height - s) / 2;
    sw = sh = s;
  }
  const k = Math.min(1, max / Math.max(sw, sh));
  const c = document.createElement("canvas");
  c.width = Math.round(sw * k);
  c.height = Math.round(sh * k);
  c.getContext("2d")!.drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Falha ao comprimir"))), "image/jpeg", qualidade));
}

const serve = (b: Blob) => (b.type.startsWith("image/") && b.size > 1500 ? b : undefined);

async function baixarImagem(url: string): Promise<Blob | undefined> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!r.ok) return undefined;
    return serve(await r.blob());
  } catch {
    return undefined;
  }
}

async function baixarPeloNativo(url: string): Promise<Blob | undefined> {
  const u = await baixarCapaNativa(url).catch(() => null);
  return u ? serve(await dataUrlParaBlob(u)) : undefined;
}

/** A Open Library aceita download direto pelo navegador. As outras passam pelo serviço local (servico.ts). */
const DIRETO = /^https:\/\/covers\.openlibrary\.org\//;

/** Baixa a primeira capa candidata que realmente seja uma imagem. */
export async function baixarCapa(urls: string[]): Promise<{ blob: Blob; url: string } | undefined> {
  for (const url of urls) {
    const blob = NATIVO ? await baixarPeloNativo(url) : (DIRETO.test(url) ? await baixarImagem(url) : undefined) ?? (await baixarImagem(`/servico/capa?url=${encodeURIComponent(url)}`));
    if (blob) return { blob, url };
  }
  return undefined;
}
