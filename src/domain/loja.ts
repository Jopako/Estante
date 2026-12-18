import type { Item } from "./types";

/*
 * A loja de Sherex, a lagartixa. A moeda são as traças: cada leitura terminada rende 1 traça a cada 5 páginas.
 * Para vender algo novo: some uma entrada em ITENS e o desenho em lib/artes.ts. Papel de parede e fita de LED
 * não têm desenho: ganham as cores em styles.css.
 */

export const LOJISTA = "Sherex";

/** O que cada espaço aceita. */
export type Tipo = "parede" | "topo" | "teto" | "led" | "enfeite" | "papel" | "pescoco" | "cabeca";

export const CATEGORIAS = {
  quadros: { nome: "Quadros", tipos: ["parede"] },
  objetos: { nome: "Objetos", tipos: ["topo"] },
  iluminacao: { nome: "Iluminação", tipos: ["teto", "led"] },
  enfeites: { nome: "Enfeites da estante", tipos: ["enfeite"] },
  gatos: { nome: "Para os gatos", tipos: ["pescoco", "cabeca"] },
  papeis: { nome: "Papéis de parede", tipos: ["papel"] },
} as const satisfies Record<string, { nome: string; tipos: readonly Tipo[] }>;
export type Categoria = keyof typeof CATEGORIAS;

/** Espaços da sala. Começam vazios; cada um aceita um tipo de item. */
export const LUGARES = {
  "parede-esq": { tipo: "parede", nome: "Parede esquerda, em cima" },
  "parede-esq-2": { tipo: "parede", nome: "Parede esquerda, embaixo" },
  "parede-dir": { tipo: "parede", nome: "Parede direita, em cima" },
  "parede-dir-2": { tipo: "parede", nome: "Parede direita, embaixo" },
  "topo-esq": { tipo: "topo", nome: "Em cima da estante, à esquerda" },
  topo: { tipo: "topo", nome: "Em cima da estante, à direita" },
  prateleira: { tipo: "topo", nome: "Na prateleira, ao lado dos livros" },
  teto: { tipo: "teto", nome: "Teto" },
  led: { tipo: "led", nome: "Fita de LED nas prateleiras" },
  enfeite: { tipo: "enfeite", nome: "Borda da estante" },
  papel: { tipo: "papel", nome: "Parede da sala" },
  "gato-siames": { tipo: "pescoco", nome: "Siamês, no pescoço" },
  "gato-siames-cabeca": { tipo: "cabeca", nome: "Siamês, na cabeça" },
  "gato-cinza": { tipo: "pescoco", nome: "Cinza, no pescoço" },
  "gato-cinza-cabeca": { tipo: "cabeca", nome: "Cinza, na cabeça" },
  "gato-tricolor": { tipo: "pescoco", nome: "Tricolor, no pescoço" },
  "gato-tricolor-cabeca": { tipo: "cabeca", nome: "Tricolor, na cabeça" },
} as const satisfies Record<string, { tipo: Tipo; nome: string }>;
export type LugarId = keyof typeof LUGARES;

/** Os três gatos da casa. */
export const GATOS_DA_CASA = { siames: "Siamês", cinza: "Cinza", tricolor: "Tricolor" } as const;
export type GatoId = keyof typeof GATOS_DA_CASA;

export const ITENS = {
  quadro: { nome: "Quadro do pôr do sol", tipo: "parede", preco: 60, descricao: "O sol se põe, a leitura continua." },
  abstrato: { nome: "Quadro abstrato", tipo: "parede", preco: 65, descricao: "Cada um vê o que quiser." },
  barco: { nome: "Quadro do barquinho", tipo: "parede", preco: 70, descricao: "Vento bom e mar calmo." },
  frutas: { nome: "Natureza-morta", tipo: "parede", preco: 75, descricao: "Nenhuma fruta foi comida. Ainda." },
  noite: { nome: "Quadro da noite na serra", tipo: "parede", preco: 80, descricao: "Lua, neve e silêncio." },
  retrato: { nome: "Retrato de Sherex", tipo: "parede", preco: 90, descricao: "Sherex insiste que é uma obra de arte." },
  familia: { nome: "Retrato da família", tipo: "parede", preco: 120, descricao: "Os três gatos, finalmente parados." },
  vela: { nome: "Vela no castiçal", tipo: "topo", preco: 35, descricao: "A chama dança." },
  planta: { nome: "Jiboia no vaso", tipo: "topo", preco: 40, descricao: "Cresce sem pedir muito." },
  cacto: { nome: "Cacto florido", tipo: "topo", preco: 45, descricao: "Para quem esquece de regar." },
  cafe: { nome: "Xícara de café", tipo: "topo", preco: 50, descricao: "Sempre quente, por magia." },
  ampulheta: { nome: "Ampulheta", tipo: "topo", preco: 55, descricao: "Só mais um capítulo." },
  globo: { nome: "Globo terrestre", tipo: "topo", preco: 70, descricao: "Para planejar viagens sem sair do capítulo." },
  aquario: { nome: "Aquário", tipo: "topo", preco: 140, descricao: "Os gatos juram que só estão olhando." },
  lampada: { nome: "Lâmpada pendente", tipo: "teto", preco: 50, descricao: "Simples, e ilumina bem." },
  luminaria: { nome: "Luminária de papel", tipo: "teto", preco: 90, descricao: "Luz macia para ler de noite." },
  lustre: { nome: "Lustre de velas", tipo: "teto", preco: 160, descricao: "Elegância de castelo." },
  ventilador: { nome: "Ventilador de teto", tipo: "teto", preco: 200, descricao: "Gira de verdade. Segure as páginas." },
  "led-quente": { nome: "LED branco quente", tipo: "led", preco: 110, descricao: "Uma luz suave em cada prateleira." },
  "led-neon": { nome: "LED neon rosa", tipo: "led", preco: 130, descricao: "Estante com cara de fliperama." },
  "led-arco": { nome: "LED arco-íris", tipo: "led", preco: 180, descricao: "Muda de cor sem parar." },
  bandeirinhas: { nome: "Bandeirinhas", tipo: "enfeite", preco: 60, descricao: "É festa junina o ano todo." },
  hera: { nome: "Hera pendente", tipo: "enfeite", preco: 70, descricao: "A natureza tomando conta." },
  varal: { nome: "Varal de luzinhas", tipo: "enfeite", preco: 85, descricao: "Um clima de quintal à noite." },
  pisca: { nome: "Pisca-pisca de Natal", tipo: "enfeite", preco: 90, descricao: "Vermelho, amarelo, verde e azul." },
  festao: { nome: "Festão de Natal", tipo: "enfeite", preco: 100, descricao: "Com bolas vermelhas e douradas." },
  morcegos: { nome: "Morcegos e teias", tipo: "enfeite", preco: 100, descricao: "Para histórias de arrepiar." },
  neve: { nome: "Neve na borda", tipo: "enfeite", preco: 110, descricao: "Não derrete nem no verão." },
  coleira: { nome: "Coleira com guizo", tipo: "pescoco", preco: 60, descricao: "Agora dá para ouvir quem vem." },
  laco: { nome: "Laço vermelho", tipo: "pescoco", preco: 80, descricao: "Para ocasiões especiais, como uma terça-feira." },
  cachecol: { nome: "Cachecol listrado", tipo: "pescoco", preco: 90, descricao: "Tricotado à mão. Ou à pata." },
  chapeu: { nome: "Chapéu de festa", tipo: "cabeca", preco: 100, descricao: "Para comemorar cada livro terminado." },
  gorro: { nome: "Gorro de Natal", tipo: "cabeca", preco: 110, descricao: "Ho ho miau." },
  bruxo: { nome: "Chapéu de bruxo", tipo: "cabeca", preco: 120, descricao: "O gato já sabia fazer mágica." },
  coroa: { nome: "Coroa real", tipo: "cabeca", preco: 150, descricao: "Só oficializa o que todo gato já pensa." },
  bolinhas: { nome: "Papel de parede Bolinhas", tipo: "papel", preco: 90, descricao: "Alegre e simples." },
  listras: { nome: "Papel de parede Listras", tipo: "papel", preco: 100, descricao: "Clássico de sala de leitura." },
  ceu: { nome: "Papel de parede Céu", tipo: "papel", preco: 120, descricao: "Luas e estrelas em todas as telas." },
  nuvens: { nome: "Papel de parede Nuvens", tipo: "papel", preco: 130, descricao: "Cabeça nas nuvens, livro na mão." },
  floresta: { nome: "Papel de parede Floresta", tipo: "papel", preco: 140, descricao: "Pinheiros por todo lado." },
  tijolos: { nome: "Papel de parede Tijolinhos", tipo: "papel", preco: 150, descricao: "Uma sala com cara de casa antiga." },
  damasco: { nome: "Papel de parede Damasco", tipo: "papel", preco: 170, descricao: "Digno de uma biblioteca antiga." },
} as const satisfies Record<string, { nome: string; tipo: Tipo; preco: number; descricao: string }>;
export type ItemId = keyof typeof ITENS;

export interface Compra {
  item: ItemId;
  /** Preço pago. Guardado para o saldo não mudar se a loja mudar os preços. */
  preco: number;
  em: number;
  /** Comprado no modo de teste: some quando ele é desligado. */
  teste?: boolean;
}
export type Arrumacao = Partial<Record<LugarId, ItemId>>;

export const PAGINAS_POR_TRACA = 5;
export const tracasDe = (paginas: number) => Math.max(1, Math.floor(paginas / PAGINAS_POR_TRACA));

/** O ganho é sempre recalculado das leituras terminadas (reler conta de novo); só as compras são guardadas. */
export function carteira(itens: Item[], compras: Compra[]): { ganhas: number; gastas: number; saldo: number } {
  const ganhas = itens.reduce((s, i) => s + (i.leitura.status === "lido" ? tracasDe(i.livro.paginas) : 0), 0);
  const gastas = compras.reduce((s, c) => s + c.preco, 0);
  // Remover um livro depois de gastar não deixa dívida à mostra, mas as próximas traças a cobrem.
  return { ganhas, gastas, saldo: Math.max(0, ganhas - gastas) };
}

/** Nomes antigos de lugares que mudaram. */
const ANTIGOS: Record<string, LugarId> = { "gato-sentado": "gato-cinza", "gato-deitado": "gato-siames" };
/** Passa o que foi salvo por versões anteriores para os lugares atuais e descarta o que não existe mais. */
export function atualizarLugares(a: Record<string, ItemId | undefined>): Arrumacao {
  const nova: Arrumacao = {};
  for (const [l, item] of Object.entries(a)) {
    if (!item || !(item in ITENS)) continue;
    let atual: string = ANTIGOS[l] ?? l;
    // O chapéu ficava no mesmo espaço do laço; agora a cabeça tem o seu.
    if (ITENS[item].tipo === "cabeca" && atual.startsWith("gato-") && !atual.endsWith("-cabeca")) atual += "-cabeca";
    if (atual in LUGARES && LUGARES[atual as LugarId].tipo === ITENS[item].tipo) nova[atual as LugarId] = item;
  }
  return nova;
}

export const lugaresPara = (item: ItemId): LugarId[] => (Object.keys(LUGARES) as LugarId[]).filter((l) => LUGARES[l].tipo === ITENS[item].tipo);
/** O que cabe num espaço da sala. */
export const itensPara = (lugar: LugarId): ItemId[] => (Object.keys(ITENS) as ItemId[]).filter((i) => ITENS[i].tipo === LUGARES[lugar].tipo);
export const categoriaDe = (item: ItemId): Categoria => (Object.keys(CATEGORIAS) as Categoria[]).find((c) => (CATEGORIAS[c].tipos as readonly Tipo[]).includes(ITENS[item].tipo))!;
export const ondeEsta = (item: ItemId, a: Arrumacao): LugarId | undefined => (Object.keys(a) as LugarId[]).find((l) => a[l] === item);

/** Põe o item num lugar (tirando-o de onde estava), ou guarda se `lugar` for nulo. */
export function arrumar(a: Arrumacao, item: ItemId, lugar: LugarId | null): Arrumacao {
  const nova = { ...a };
  const antes = ondeEsta(item, nova);
  if (antes) delete nova[antes];
  if (lugar && LUGARES[lugar].tipo === ITENS[item].tipo) nova[lugar] = item;
  return nova;
}
