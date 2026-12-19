import { invoke } from "@tauri-apps/api/core";
import type { Backup } from "../data/repo";

/** Verdadeiro no app de computador; falso no navegador (`npm run dev`). */
export const NATIVO = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/** Avisa a tela de que algo não foi gravado no disco. */
export const FALHA = "estante:falha";

/** Uma mudança no banco. O par em Rust é `Op`, em src-tauri/src/banco.rs. */
export type Op =
  | { op: "livro"; id: string; dados: object; capa: string | null; manterCapa: boolean }
  | { op: "removerLivro"; id: string }
  | { op: "leitura"; id: string; livroId: string; dados: object }
  | { op: "removerLeitura"; id: string }
  | { op: "meta"; ano: number; quantidade: number }
  | { op: "removerMeta"; ano: number }
  | { op: "config"; chave: string; valor: unknown }
  | { op: "limpar" };

/** Os dois comandos de que o repositório precisa. Separados assim para os testes. */
export interface Ponte {
  abrir(): Promise<Backup>;
  /** Tudo ou nada. */
  gravar(ops: Op[]): Promise<void>;
}
export const ponte: Ponte = { abrir: () => invoke("abrir"), gravar: (ops) => invoke("gravar", { ops }) };

export interface SituacaoDaCopia { pasta: string; ultima: number | null; quantas: number; erro: string | null }
export const situacaoDaCopia = () => invoke<SituacaoDaCopia>("situacao_da_copia");
export const abrirPastaDasCopias = () => invoke<void>("abrir_pasta_das_copias");
/** Pergunta onde salvar. Falso se a pessoa cancelar. */
export const exportarArquivo = (nome: string) => invoke<boolean>("exportar", { nome });

/* As chaves ficam do lado nativo: a janela só sabe se existem. */
export interface TemChaves { google: boolean; hardcover: boolean }
let chaves: TemChaves = { google: false, hardcover: false };
export const temChaves = () => chaves;
export async function lerChaves() { chaves = await invoke("tem_chaves"); return chaves; }
export async function guardarChave(fonte: keyof TemChaves, valor: string) { chaves = await invoke("guardar_chave", { fonte, valor }); return chaves; }

/** Abre no navegador a página onde a chave é criada. */
export const abrirPagina = (fonte: keyof TemChaves) => invoke<void>("abrir_pagina", { fonte });

export const consultar = (url: string, corpo?: string) => invoke<{ status: number; corpo: string }>("consultar", { url, corpo: corpo ?? null });
export const baixarCapaNativa = (url: string) => invoke<string | null>("baixar_capa", { url });
