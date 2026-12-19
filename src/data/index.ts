import { FALHA, NATIVO, ponte } from "../lib/nativo";
import { criarRepositorioDexie } from "./dexieRepo";
import { criarRepositorioNativo } from "./nativoRepo";
import type { Repositorio } from "./repo";

/** Único lugar que escolhe onde os dados ficam: SQLite no app de computador, IndexedDB no navegador. */
export const repo: Repositorio = NATIVO
  ? criarRepositorioNativo({
      ...ponte,
      gravar: (ops) => ponte.gravar(ops).catch((e) => {
        window.dispatchEvent(new CustomEvent(FALHA, { detail: String(e) }));
        throw e;
      }),
    })
  : criarRepositorioDexie();
