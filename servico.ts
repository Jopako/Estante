import { loadEnv, type Plugin } from "vite";

/** O que usamos do servidor do Node, descrito aqui para não depender de @types/node. */
interface Pedido extends AsyncIterable<Uint8Array> {
  url?: string;
  method?: string;
  headers: Record<string, string | string[] | undefined>;
}
interface Resposta {
  statusCode: number;
  setHeader(nome: string, valor: string): void;
  end(corpo: string | Uint8Array): void;
}

/*
 * Pequeno serviço local que roda junto com `npm run dev` e `npm run preview`. Existe por dois motivos:
 *  - capas: Google Books e Hardcover não deixam o navegador baixar a imagem (CORS); o servidor pode;
 *  - chaves: a do Google e o token do Hardcover são postos aqui, para nunca irem para o navegador nem para o instalador.
 * No Tauri, o equivalente é fazer essas duas chamadas pelo lado nativo.
 */

const HOSTS_DE_CAPA = ["books.google.com", "covers.openlibrary.org", "archive.org", "assets.hardcover.app", "googleusercontent.com"];
const MAX_CAPA = 10 * 1024 * 1024;
const MAX_CONSULTA = 20_000;

interface Chaves { google?: string; hardcover?: string }

export function capaPermitida(endereco: string | null): endereco is string {
  try {
    const u = new URL(endereco ?? "");
    return u.protocol === "https:" && !u.port && !u.username && HOSTS_DE_CAPA.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/** Só a própria página do app usa o serviço; outro site aberto no navegador não. */
const deFora = (req: Pedido) => {
  const s = req.headers["sec-fetch-site"];
  return s !== undefined && s !== "same-origin";
};

async function buscarCapa(endereco: string): Promise<Response> {
  let atual = endereco;
  for (let salto = 0; salto < 5; salto++) {
    if (!capaPermitida(atual)) throw new Error("endereço não permitido");
    const r = await fetch(atual, { redirect: "manual", signal: AbortSignal.timeout(15_000) });
    const destino = r.status >= 300 && r.status < 400 ? r.headers.get("location") : null;
    if (!destino) return r;
    atual = new URL(destino, atual).href;
  }
  throw new Error("redirecionamentos demais");
}

function rotas({ google, hardcover: token }: Chaves) {
  return async (pedido: unknown, res: Resposta, proximo: () => void) => {
    const req = pedido as Pedido;
    const url = new URL(req.url ?? "/", "http://local");
    if (!url.pathname.startsWith("/servico/")) return proximo();
    const responder = (status: number, tipo: string, corpo: string | Uint8Array) => {
      res.statusCode = status;
      res.setHeader("Content-Type", tipo);
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.end(corpo);
    };
    const erro = (status: number, mensagem: string) => responder(status, "application/json", JSON.stringify({ erro: mensagem }));
    if (deFora(req)) return erro(403, "só para o app");
    try {
      if (url.pathname === "/servico/capa") {
        const alvo = url.searchParams.get("url");
        if (!capaPermitida(alvo)) return erro(400, "endereço não permitido");
        const r = await buscarCapa(alvo);
        const tipo = r.headers.get("content-type") ?? "";
        if (!r.ok || !/^image\/(jpeg|png|webp|gif|avif)/.test(tipo)) return erro(404, "sem imagem");
        const bytes = new Uint8Array(await r.arrayBuffer());
        if (bytes.length > MAX_CAPA) return erro(413, "imagem grande demais");
        return responder(200, tipo, bytes);
      }
      if (url.pathname === "/servico/google") {
        if (!google) return erro(503, "sem chave");
        const alvo = new URL("https://www.googleapis.com/books/v1/volumes");
        for (const n of ["q", "maxResults", "printType"]) alvo.searchParams.set(n, url.searchParams.get(n) ?? "");
        alvo.searchParams.set("key", google);
        const r = await fetch(alvo, { signal: AbortSignal.timeout(15_000) });
        return responder(r.status, "application/json", await r.text());
      }
      if (url.pathname === "/servico/hardcover" && req.method === "POST") {
        if (!token) return erro(503, "sem token");
        const texto = new TextDecoder();
        let corpo = "";
        for await (const parte of req) {
          corpo += texto.decode(parte, { stream: true });
          if (corpo.length > MAX_CONSULTA) return erro(413, "consulta grande demais");
        }
        const r = await fetch("https://api.hardcover.app/v1/graphql", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: corpo,
          signal: AbortSignal.timeout(30_000),
        });
        return responder(r.status, "application/json", await r.text());
      }
      return erro(404, "não existe");
    } catch {
      return erro(502, "a fonte não respondeu");
    }
  };
}

export function servicoLocal(): Plugin {
  let chaves: Chaves = {};
  const limpar = (s?: string) => s?.replace(/["'\s]|^Bearer /g, "") || undefined;
  return {
    name: "estante-servico-local",
    config(config, { mode }) {
      const env = loadEnv(mode, config.root ?? ".", "");
      // Os nomes com VITE_ são os antigos e continuam valendo.
      chaves = { google: limpar(env.GOOGLE_BOOKS_KEY || env.VITE_GOOGLE_BOOKS_KEY), hardcover: limpar(env.HARDCOVER_TOKEN || env.VITE_HARDCOVER_TOKEN) };
      return {
        // O Vite põe no código o que começa com este prefixo. Nada no .env começa com ele, de propósito.
        envPrefix: "PUBLICO_",
        define: { __TEM_GOOGLE__: JSON.stringify(!!chaves.google), __TEM_HARDCOVER__: JSON.stringify(!!chaves.hardcover) },
      };
    },
    configureServer: (s) => { s.middlewares.use(rotas(chaves)); },
    configurePreviewServer: (s) => { s.middlewares.use(rotas(chaves)); },
  };
}
