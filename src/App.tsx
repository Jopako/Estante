import { useEffect, useState } from "react";
import { AdicionarLivro } from "./components/AdicionarLivro";
import { Loja } from "./components/Loja";
import { ROTAS, Roda, type Rota } from "./components/Roda";
import { usePixelado } from "./lib/pixel";
import type { LugarId } from "./domain/loja";
import { iniciar, mudarAno, salaAtual, useEstado } from "./data/store";
import { EstantePage } from "./pages/EstantePage";
import { EstatisticasPage } from "./pages/EstatisticasPage";
import { ListaPage } from "./pages/ListaPage";
import { PerfilPage } from "./pages/PerfilPage";
import { PersonalizacaoPage } from "./pages/PersonalizacaoPage";
import { ResenhasPage } from "./pages/ResenhasPage";
import { Aviso, LOJA, useEscuro, useHash } from "./ui";

export function App() {
  const e = useEstado();
  const hash = useHash();
  const rota: Rota = (ROTAS as readonly string[]).includes(hash) ? (hash as Rota) : "estante";

  const [adicionando, setAdicionando] = useState(false);
  /** Aberta inteira ("tudo") ou só para um espaço da sala. */
  const [naLoja, setNaLoja] = useState<LugarId | "tudo" | null>(null);
  const fundo = usePixelado(e.fundoUrl, 200);
  const sala = salaAtual(e);
  const escuro = useEscuro(e.prefs.tema);

  useEffect(() => { void iniciar(); }, []);
  useEffect(() => { document.documentElement.dataset.theme = escuro ? "dark" : "light"; }, [escuro]);
  useEffect(() => { document.documentElement.dataset.papel = sala.lugares.papel ?? ""; }, [sala.lugares.papel]);
  // Só a estante viaja no tempo: nas outras telas valem a sala e o ano de agora.
  useEffect(() => { if (rota !== "estante") mudarAno(new Date().getFullYear()); }, [rota]);
  useEffect(() => {
    const abrir = (ev: Event) => setNaLoja((ev as CustomEvent<LugarId | undefined>).detail ?? "tudo");
    window.addEventListener(LOJA, abrir);
    return () => window.removeEventListener(LOJA, abrir);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [rota]);

  useEffect(() => {
    const r = document.documentElement.style;
    r.setProperty("--back", sala.corFundo);
    r.setProperty("--wood", sala.corMadeira);
    r.setProperty("--bgimg", fundo ? `url(${fundo})` : "none");
    r.setProperty("--shade", String(e.prefs.escurecerFoto / 100));
  }, [e.prefs, sala.corFundo, sala.corMadeira, fundo]);

  if (e.erro) return (
    <main className="view"><div className="card empty"><h2>Não consegui abrir seus livros</h2><p>Nada foi apagado. Feche e abra a Estante de novo. Se continuar, as cópias automáticas estão em Documentos, na pasta Estante.</p><p className="note">{e.erro}</p></div></main>
  );
  if (!e.carregado) return null;
  return (
    <div className="app">
      <main>
        {rota === "estante" && <EstantePage aoAdicionar={() => setAdicionando(true)} />}
        {rota === "lista" && <ListaPage aoAdicionar={() => setAdicionando(true)} />}
        {rota === "resenhas" && <ResenhasPage />}
        {rota === "estatisticas" && <EstatisticasPage />}
        {rota === "personalizacao" && <PersonalizacaoPage />}
        {rota === "perfil" && <PerfilPage />}
      </main>
      <Roda rota={rota} aoAdicionar={() => setAdicionando(true)} />
      {adicionando && <AdicionarLivro ano={e.ano} statusInicial={rota === "lista" ? "quero_ler" : "lido"} aoFechar={() => setAdicionando(false)} />}
      {naLoja && <Loja para={naLoja === "tudo" ? undefined : naLoja} aoFechar={() => setNaLoja(null)} />}
      <Aviso />
    </div>
  );
}
