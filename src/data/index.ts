import { criarRepositorioDexie } from "./dexieRepo";
import type { Repositorio } from "./repo";

/** Único lugar que escolhe a implementação. Para Tauri + SQLite, troque aqui. */
export const repo: Repositorio = criarRepositorioDexie();
