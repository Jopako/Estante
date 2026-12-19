import { atualizarLugares, type Arrumacao } from "./loja";
import type { Preferencias } from "./types";

/*
 * A sala de cada ano. A do ano corrente fica em `lugares`, `corMadeira` e `corFundo`. Quando o ano vira, ela é
 * guardada em `salas` como lembrança, e o ano novo começa com a mesma decoração. Anos sem lembrança (de antes
 * da loja) começam vazios. Dá para arrumar a sala de um ano passado sem mexer na de agora.
 */
export interface Sala {
  lugares: Arrumacao;
  corMadeira: string;
  corFundo: string;
}

export function salaDo(p: Preferencias, ano: number): Sala {
  const { lugares, corMadeira, corFundo } = p;
  if (!p.anoDaSala || ano >= p.anoDaSala) return { lugares, corMadeira, corFundo };
  return p.salas[ano] ?? { lugares: {}, corMadeira, corFundo };
}

/** O que gravar para a sala de um ano ficar com esta arrumação. */
export function comLugares(p: Preferencias, ano: number, lugares: Arrumacao): Partial<Preferencias> {
  if (!p.anoDaSala || ano >= p.anoDaSala) return { lugares };
  return { salas: { ...p.salas, [ano]: { ...salaDo(p, ano), lugares } } };
}

/** Desliga as traças infinitas: some o que foi pego no teste, e as salas voltam a ser como eram. */
export function encerrarTeste(p: Preferencias): Partial<Preferencias> {
  if (!p.modoTeste) return {};
  return { modoTeste: null, compras: p.compras.filter((c) => !c.teste), lugares: p.modoTeste.lugares, salas: p.modoTeste.salas ?? p.salas };
}

/** Na primeira abertura de um ano novo, guarda a sala do ano que passou. Devolve o que gravar, ou nulo. */
export function virarAno(p: Preferencias, anoAtual: number): Partial<Preferencias> | null {
  if (!p.anoDaSala) return { anoDaSala: anoAtual };
  if (p.anoDaSala >= anoAtual) return null;
  const teste = encerrarTeste(p); // a lembrança não pode ficar com itens de teste
  const real = { ...p, ...teste };
  return { ...teste, salas: { ...real.salas, [p.anoDaSala]: salaDo(real, p.anoDaSala) }, anoDaSala: anoAtual };
}

export const atualizarSalas = (salas: Record<number, Sala> = {}): Record<number, Sala> =>
  Object.fromEntries(Object.entries(salas).map(([ano, s]) => [ano, { ...s, lugares: atualizarLugares(s.lugares) }]));
