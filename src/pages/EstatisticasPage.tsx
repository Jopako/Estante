import { useMemo, useState } from "react";
import { itensDe, metaDoAno, useEstado } from "../data/store";
import { anosComLeitura, calcular, type Contagem } from "../lib/stats";
import { Topo } from "../components/Topo";
import { ABREV, fmt } from "../ui";

function Barras({ lista, limite }: { lista: Contagem[]; limite: number }) {
  const max = lista[0]?.livros ?? 1;
  return (
    <div className="hb">
      {lista.slice(0, limite).map((c) => (
        <div className="r" key={c.chave}>
          <span>{c.chave}</span>
          <span className="tr"><i style={{ width: `${(c.livros / max) * 100}%` }} /></span>
          <b>{c.livros}</b>
        </div>
      ))}
    </div>
  );
}

/** Cada livro terminado é um bloco empilhado no mês. */
function PorMes({ valores }: { valores: number[] }) {
  const max = Math.max(4, ...valores), base = 140, passo = Math.min(20, Math.floor(112 / max)), bloco = Math.max(2, passo - 4);
  return (
    <svg className="chart" viewBox="0 0 360 170" role="img" aria-label="Livros terminados em cada mês" shapeRendering="crispEdges">
      <rect x="0" y={base} width="360" height="4" fill="var(--contorno)" />
      {valores.map((v, i) => {
        const x = 4 + i * 30;
        return (
          <g key={i}>
            {Array.from({ length: v }, (_, n) => (
              <g key={n}>
                <rect x={x} y={base - (n + 1) * passo} width="22" height={bloco} fill="var(--accent)" />
                <rect x={x} y={base - (n + 1) * passo} width="22" height="3" fill="#fff" opacity=".35" />
              </g>
            ))}
            {v > 0 && <text x={x + 11} y={base - v * passo - 5} textAnchor="middle" fontSize="16" fill="var(--fg)">{v}</text>}
            <text x={x + 11} y="162" textAnchor="middle" fontSize="16" fill={v ? "var(--fg)" : "var(--muted)"}>{ABREV[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function EstatisticasPage() {
  const e = useEstado();
  const itens = useMemo(() => itensDe(e), [e]);
  const anos = useMemo(() => anosComLeitura(itens), [itens]);
  const [ano, setAno] = useState(new Date().getFullYear());
  const s = useMemo(() => calcular(itens, ano), [itens, ano]);
  const meta = metaDoAno(e, ano);

  return (
    <section className="view">
      <Topo titulo={`${ano} em números`} sub="Só leituras concluídas no ano">
        {anos.length > 1 && <select className="yearsel" aria-label="Ano" value={ano} onChange={(ev) => setAno(Number(ev.target.value))}>{anos.map((a) => <option key={a}>{a}</option>)}</select>}
      </Topo>
      {s.livros === 0 ? (
        <div className="card empty"><h2>Nenhum livro concluído em {ano}</h2><p>Quando você marcar um livro como lido, os números aparecem aqui.</p></div>
      ) : (
        <div className="grid">
          <div className="card goalbox">
            <h3>{meta ? "Meta do ano" : "Lidos no ano"}</h3>
            <div className="big">{s.livros} <small>{meta ? `de ${meta} ${meta === 1 ? "livro" : "livros"}` : s.livros === 1 ? "livro" : "livros"}</small></div>
            {meta ? <>
            <div className="bar" role="progressbar" aria-label="Progresso da meta" aria-valuenow={s.livros} aria-valuemax={meta}><i style={{ width: `${Math.min(100, (s.livros / meta) * 100)}%` }} /></div>
            <p className="note">{s.livros >= meta ? "Meta batida." : meta - s.livros === 1 ? "Falta 1 livro." : `Faltam ${meta - s.livros} livros.`}</p>
            </> : <p className="note">{ano === new Date().getFullYear() ? "Sem meta. Dá para definir uma no Perfil." : "Sem meta neste ano."}</p>}
          </div>
          <div className="card"><h3>Resumo</h3>
            <dl>
              <dt>Livros lidos</dt><dd><strong>{s.livros}</strong></dd>
              <dt>Páginas lidas</dt><dd><strong>{fmt(s.paginas)}</strong></dd>
              <dt>Média por livro</dt><dd>{fmt(s.mediaPaginas)} págs</dd>
              <dt>Mais longo</dt><dd>{s.maisLongo?.livro.titulo}, {fmt(s.maisLongo?.livro.paginas ?? 0)}</dd>
              <dt>Mais curto</dt><dd>{s.maisCurto?.livro.titulo}, {fmt(s.maisCurto?.livro.paginas ?? 0)}</dd>
              <dt>Nota média</dt><dd>{s.notaMedia ? `${s.notaMedia.toFixed(1).replace(".", ",")} de 5` : "–"}</dd>
              <dt>Gênero mais lido</dt><dd>{s.generos[0]?.chave}</dd>
            </dl>
          </div>
          <div className="card"><h3>Livros por mês</h3><PorMes valores={s.porMes} /></div>
          <div className="card"><h3>Gêneros</h3><Barras lista={s.generos} limite={6} /></div>
          <div className="card"><h3>Autores mais lidos</h3><Barras lista={s.autores} limite={5} /><p className="note">Em caso de empate, vale o autor com mais páginas lidas.</p></div>
        </div>
      )}
    </section>
  );
}
