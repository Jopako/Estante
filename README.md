# Estante

Sua estante de livros em pixel art. Cada livro que você termina vira uma lombada na estante do ano, com a cor da capa e a
grossura das páginas. Três gatos moram em cima dela, e uma lagartixa chamada Sherex vende enfeites em troca das páginas que você leu.

![A estante de 2026, com livros, três gatos e a loja do Sherex](docs/estante.png)

De graça, sem conta e sem anúncios. Seus livros ficam só no seu computador.

## Baixar

Os instaladores estão em [**Releases**](https://github.com/Jopako/Estante/releases/latest), na parte "Assets".

**Windows 10 ou 11:** baixe o arquivo que termina em `.exe` e abra. Como o app não tem assinatura paga, o Windows pode avisar
que não o reconhece: clique em **Mais informações** e depois em **Executar assim mesmo**.

**Ubuntu 22.04 ou mais novo, Debian 12, Mint 21 e parecidos:** baixe o arquivo que termina em `.deb` e, na pasta dele, rode:

```bash
sudo apt install ./Estante_*_amd64.deb
```

Para atualizar, instale a versão nova por cima. Seus livros continuam lá.

### Preciso de alguma chave?

Não. A busca já funciona com a Open Library e a BrasilAPI, e dá para cadastrar qualquer livro à mão. Para achar mais livros e
capas, o app também usa o Google Books e o Hardcover, que pedem uma chave sua, gratuita. O passo a passo está no app, em
**Perfil > Chaves de busca**.

### Onde ficam meus dados

| O quê | Linux | Windows |
|---|---|---|
| Livros, leituras, metas, decoração e fotos (`estante.db`) | `~/.local/share/io.github.jopako.estante` | `%APPDATA%\io.github.jopako.estante` |
| Chaves (`chaves.json`) | `~/.config/io.github.jopako.estante` | `%APPDATA%\io.github.jopako.estante` |
| Cópias automáticas | `Documentos/Estante` | `Documentos\Estante` |

O app faz uma cópia de segurança por dia de uso e guarda as últimas 30. Ela é refeita 3 segundos depois de cada mudança e ao fechar.
Antes de apagar tudo ou de restaurar um backup, guarda também um `estante-antes-de-apagar-...json`. Todas voltam por
**Perfil > Restaurar backup**.

Só saem do seu computador as buscas que você faz: o título ou ISBN vai para as fontes ligadas, e as capas são baixadas delas.

---

# Para quem programa

Feito com React, TypeScript, Vite e Tauri 2 (`src-tauri/`).

## App de computador

O app e o navegador não dividem os dados. Para passar de um para o outro, exporte em um e restaure no outro.

Para gerar o instalador, instale o [Rust](https://rustup.rs) e o que o Tauri pede no Linux, e rode:

```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential libssl-dev librsvg2-dev file
npm run app          # abre o app em modo de desenvolvimento
npm run app:build    # gera o .deb em src-tauri/target/release/bundle/deb
```

### Publicar uma versão

```bash
npm version patch            # ou minor, ou major: muda a versão, cria o commit e a tag
git push --follow-tags
```

O GitHub gera os instaladores de Windows e Linux (`.github/workflows/instaladores.yml`) e deixa um **rascunho** em Releases.
Baixe, teste e clique em **Publish release**. As chaves do `.env` nunca entram no instalador.

O ícone é desenhado por `ferramentas/icone.py`.

## Rodar no navegador

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 60 testes; mais 11 do lado nativo com: cd src-tauri && cargo test
npm run build      # typecheck + build em dist/
```

Chaves em `.env`, só para rodar no navegador: `GOOGLE_BOOKS_KEY` e `HARDCOVER_TOKEN` (os nomes antigos, com `VITE_` na frente,
ainda funcionam). Sem elas, essas duas fontes ficam desligadas. Nunca ponha chaves reais em `.env.example`.

`servico.ts` é um serviço local que sobe junto com `npm run dev` e `npm run preview`. Ele baixa as capas que o
navegador não pode baixar (Google e Hardcover bloqueiam por CORS) e guarda as chaves fora do navegador.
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
| Stack | React 18 + TypeScript + Vite, SQLite no app (Tauri 2) e Dexie (IndexedDB) no navegador |
| Dados | Atrás da interface `Repositorio` (`src/data/repo.ts`). `nativoRepo.ts` no app, `dexieRepo.ts` no navegador; quem escolhe é `src/data/index.ts` |
| Modelo | `Livro` (a edição) separado de `Leitura` (cada vez que você lê), IDs em UUID, `criadoEm`/`atualizadoEm` em tudo |
| Fontes | `src/providers/`: Google Books, Open Library, BrasilAPI (só ISBN) e Hardcover. Google e Hardcover precisam de chave |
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

1. Instalador para Windows.
2. Mais itens na loja.
3. Mobile.
