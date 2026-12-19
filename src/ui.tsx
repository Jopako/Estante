import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { glyph, Pix } from "./lib/pixel";
import { FALHA } from "./lib/nativo";
import { useEstado } from "./data/store";
import type { LugarId } from "./domain/loja";
import type { Tema } from "./domain/types";

/* ---- aviso rápido ---- */
let msg: string | null = null;
const fs = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
export function aviso(texto: string) {
  msg = texto;
  fs.forEach((f) => f());
  clearTimeout(timer);
  timer = setTimeout(() => {
    msg = null;
    fs.forEach((f) => f());
  }, 4000);
}
export function Aviso() {
  useEffect(() => {
    const f = (ev: Event) => aviso(`Não foi salvo: ${(ev as CustomEvent<string>).detail}`);
    window.addEventListener(FALHA, f);
    return () => window.removeEventListener(FALHA, f);
  }, []);
  const m = useSyncExternalStore((f) => (fs.add(f), () => fs.delete(f)), () => msg);
  return m ? <div className="toast" role="status">{m}</div> : null;
}

/* ---- hash ---- */
export function useHash(): string {
  const [h, setH] = useState(() => location.hash.replace("#", ""));
  useEffect(() => {
    const f = () => setH(location.hash.replace("#", ""));
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return h;
}

/* ---- tema ---- */
const consultaEscuro = () => window.matchMedia("(prefers-color-scheme: dark)");
export function useEscuro(tema: Tema): boolean {
  const sistema = useSyncExternalStore(
    (f) => { const m = consultaEscuro(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); },
    () => consultaEscuro().matches,
  );
  return tema === "sistema" ? sistema : tema === "escuro";
}

/* ---- festa: avisa os gatos que entrou um livro ou uma leitura terminou ---- */
export const FESTA = "estante:festa";
export const festejar = () => window.dispatchEvent(new Event(FESTA));

/** Pede para abrir a loja, de qualquer lugar da tela. Com `lugar`, ela mostra só o que cabe ali. */
export const LOJA = "estante:loja";
export const abrirLoja = (lugar?: LugarId) => window.dispatchEvent(new CustomEvent(LOJA, { detail: lugar }));

/* ---- avatar ---- */
export function Avatar({ grande = false }: { grande?: boolean }) {
  const e = useEstado();
  // A foto do usuário é a única imagem que não vira pixel art.
  const foto = e.avatarUrl;
  const estilo = foto ? { background: `url(${foto}) center / cover` } : { background: e.prefs.corAvatar };
  return (
    <span className={"avatar" + (grande ? " big" : "")} style={estilo}>
      {!e.avatarUrl && <Pix nome={glyph(e.prefs.icone)} />}
    </span>
  );
}

/* ---- janela ---- */
export function Janela({ titulo, aoFechar, children, rodape }: { titulo: string; aoFechar: () => void; children: ReactNode; rodape?: ReactNode }) {
  useEffect(() => {
    const f = (ev: KeyboardEvent) => ev.key === "Escape" && aoFechar();
    document.addEventListener("keydown", f);
    return () => document.removeEventListener("keydown", f);
  }, [aoFechar]);
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    if (!caixa.current?.contains(document.activeElement)) caixa.current?.focus();
    return () => antes?.focus?.({ preventScroll: true });
  }, []);
  /** Mantém o Tab dentro da janela. */
  const prender = (ev: React.KeyboardEvent) => {
    if (ev.key !== "Tab" || !caixa.current) return;
    const f = [...caixa.current.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input:not(:disabled):not([hidden]),select,textarea")];
    const i = f.indexOf(document.activeElement as HTMLElement);
    if (ev.shiftKey ? i <= 0 : i === f.length - 1) { ev.preventDefault(); f[ev.shiftKey ? f.length - 1 : 0]?.focus(); }
  };
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={titulo} onMouseDown={(ev) => ev.target === ev.currentTarget && aoFechar()}>
      <div className="mbox" ref={caixa} tabIndex={-1} onKeyDown={prender}>
        <div className="mhead">
          <h2>{titulo}</h2>
          <button className="btn ghost" type="button" aria-label="Fechar" onClick={aoFechar}>
            <Pix nome="fechar" />
          </button>
        </div>
        <div className="mbody">{children}</div>
        {rodape && <div className="mfoot">{rodape}</div>}
      </div>
    </div>
  );
}

export const fmt = (n: number) => n.toLocaleString("pt-BR");
/** Data local (não UTC: à noite no Brasil o UTC já está no dia seguinte). */
export const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const dataCurta = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");
export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const ABREV = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
