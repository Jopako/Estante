# Estante

Biblioteca digital para registrar os livros lidos no ano, com uma estante visual (lombadas geradas
a partir da capa e da quantidade de páginas), estatísticas, personalização e busca em várias APIs.
Funciona offline e guarda tudo no seu computador (IndexedDB).

## Rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 54 testes (lógica, junção de fontes, repositório, estatísticas)
npm run build      # typecheck + build em dist/
```

Chaves em `.env`: `VITE_GOOGLE_BOOKS_KEY` (sem ela o Google costuma responder "limite atingido") e
`HARDCOVER_TOKEN` (o nome antigo, `VITE_HARDCOVER_TOKEN`, ainda funciona). Nunca ponha chaves reais em `.env.example`.

`servico.ts` é um serviço local que sobe junto com `npm run dev` e `npm run preview`. Ele baixa as capas que o
navegador não pode baixar (Google e Hardcover bloqueiam por CORS) e guarda o token do Hardcover fora do navegador.
Abrir a pasta `dist/` em outro servidor deixa de fora essas duas coisas.

## Telas

A estante ocupa a janela toda. O menu é a meia roda no centro, embaixo: clique, arraste, use a rolagem
do mouse sobre ela ou as setas do teclado. O `+` do meio adiciona um livro. O Perfil abre pela foto.

| Tela | O que tem |
|---|---|
| Estante | Lidos no ano e em andamento, filtro por gênero, os três gatos da casa (`components/Gatos.tsx`) |
| Quero ler | Próximos livros e abandonados, com "Começar a ler" e "Retomar" |
| Resenhas | Notas e textos, por data ou por nota |
| Números | Estatísticas do ano e meta (opcional, uma por ano) |
| Decorar | Tema, gatos, fundo e madeira |
| Loja do Sherex | Na última porta do armário ou no saldo de traças, no alto |

## Loja

A moeda são as traças: cada leitura terminada rende 1 a cada 5 páginas (reler conta de novo). O ganho é recalculado
a partir dos livros; só as compras e o lugar de cada coisa são guardados, e vão junto no backup.

Para vender algo novo, some uma entrada em `ITENS` (`src/domain/loja.ts`) e o desenho em `ARTES` (`src/lib/artes.ts`).
Papel de parede e fita de LED não têm desenho: ganham as cores em `src/styles.css` (`[data-papel="..."]` e `[data-led="..."]`).
Os espaços da sala estão em `LUGARES`, e as categorias da loja em `CATEGORIAS`.

Rodando com `npm run dev`, o Perfil tem um **modo de teste** com traças infinitas. Ao desligar, o que foi pego no teste some.

## Anos

As setas ao lado do título trocam o ano da estante. Cada ano guarda a própria decoração (`src/domain/sala.ts`): quando o
ano vira, a sala é guardada, com os itens e as cores, e o ano novo começa igual. A foto de fundo e os gatos são os mesmos em todos.

## Decisões

| Tema | Decisão |
|---|---|
| Stack | React 18 + TypeScript + Vite, Dexie (IndexedDB) |
| Dados | Atrás da interface `Repositorio` (`src/data/repo.ts`). Para o Tauri, escreva uma implementação SQLite e troque em `src/data/index.ts` |
| Modelo | `Livro` (a edição) separado de `Leitura` (cada vez que você lê), IDs em UUID, `criadoEm`/`atualizadoEm` em tudo |
| Fontes | `src/providers/`: Google Books, Open Library, BrasilAPI (só ISBN) e Hardcover (precisa de token) |
| Junção | `src/providers/merge.ts` agrupa por obra, junta edições pelo ISBN-13 e completa campos que uma fonte não trouxe |
| Lombada | Largura = páginas / 9 (24 a 70 px). Cor = dominante da capa; sem capa, cor automática |
| Visual | Pixel art. Os desenhos (ícones, gatos, roda) são mapas de letras em `src/lib/pixel.tsx` e `src/lib/gatos.ts`. Capas e fotos são convertidas só na exibição: o arquivo original continua guardado |
| Fontes do texto | Dentro do projeto (`src/fonts`), para funcionar sem internet |
| Backup | Exportar/importar JSON (capas e fotos embutidas) em Perfil |

## Fontes de livros (testadas em 17 dez 2026, com consultas reais)

| Fonte | Serve para | Cuidados |
|---|---|---|
| Google Books | Título e ISBN, páginas, capa | Precisa de chave na prática. A capa só baixa pelo serviço local |
| Open Library | Capas e edições | Sem chave. Poucas chamadas por segundo. Capa pelo número dela, não pelo ISBN (limite de 100 a cada 5 min) |
| Hardcover | Edições brasileiras com capa | Token com validade; 60 consultas por minuto |
| BrasilAPI | ISBN brasileiro | Só ISBN, quase nunca tem capa |

Avaliadas e não usadas: Apple Books (funciona, mas as capas só podem ser usadas para divulgar a loja), ISBNdb (paga),
Mercado Editorial (o navegador bloqueia), Inventaire e Wikidata (abertas, mas com poucas edições).

## Próximos passos

1. Empacotar com Tauri 2 (Windows e Linux), escrever o repositório SQLite e levar o `servico.ts` para o lado nativo.
2. Mais itens na loja.
3. Mobile.
