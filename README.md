<div align="center">

<img src="./docs/titulo.png" width="520" alt="Estante">

### Cada livro que você termina ganha um lugar na estante.

<p>
Um aplicativo de computador em pixel art para guardar os livros que você leu em cada ano.
</p>

</div>

---

<p align="center">

<a href="https://github.com/Jopako/Estante/releases/latest">
  <img src="https://img.shields.io/badge/BAIXAR-WINDOWS-black?style=for-the-badge" alt="Baixar para Windows">
</a>

<a href="https://github.com/Jopako/Estante/releases/latest">
  <img src="https://img.shields.io/badge/BAIXAR-LINUX-black?style=for-the-badge" alt="Baixar para Linux">
</a>

</p>

---

<div align="center">

<img src="./docs/estante.png" width="900" alt="A estante de 2026, com livros, três gatos, enfeites e a loja do Sherex">

</div>

## Sobre o projeto

**Estante** transforma a sua lista de leituras em uma sala.

Cada livro vira uma lombada com a **cor da capa** e a **grossura das páginas**.
Terminou um livro, ele entra na prateleira. Virou o ano, começa uma estante nova.

É de graça, não pede conta e seus livros ficam **só no seu computador**.

---

## Como funciona

### 1. Adicione um livro

Clique no **+** da roda, busque pelo título ou ISBN e escolha a edição.
A capa, o autor e as páginas já vêm preenchidos. Não achou? Dá para cadastrar à mão.

Passe o mouse na lombada para ver a capa.

<div align="center">

<img src="./docs/capa.png" width="560" alt="Capa, autor, páginas e nota de um livro ao passar o mouse na lombada">

</div>

### 2. Ganhe traças

**Traças** são a moeda da Estante. Cada livro terminado rende **1 traça a cada 5 páginas**.

```text
50 páginas  → 10 traças
300 páginas → 60 traças
```

### 3. Gaste na loja do Sherex

O **Sherex** mora na última porta do armário e vende quadros, plantas, luzes,
papéis de parede e até chapéu para os gatos.

<div align="center">

<img src="./docs/loja.png" width="700" alt="Loja do Sherex, com enfeites separados por categoria">

</div>

### 4. Guarde cada ano

Cada ano tem a própria estante e a própria decoração.
Use as setas ao lado do título para visitar os anos que passaram.

<div align="center">

<img src="./docs/sala-2025.png" width="32%" alt="Estante de 2025">
<img src="./docs/sala-2024.png" width="32%" alt="Estante de 2024">
<img src="./docs/sala-2023.png" width="32%" alt="Estante de 2023">

</div>

### 5. Veja o seu ano em números

Livros por mês, páginas, gêneros e autores mais lidos. Se quiser, defina uma meta no Perfil.

<div align="center">

<img src="./docs/numeros.png" width="700" alt="Estatísticas de leitura de 2026">

</div>

---

## Como baixar

Abra a [**última versão**](https://github.com/Jopako/Estante/releases/latest) e pegue o arquivo em **Assets**.

### Windows

1. Baixe o arquivo que termina em `.exe` e abra.
2. Se aparecer um aviso azul, clique em **Mais informações** e em **Executar assim mesmo**. Ele aparece porque o app não tem assinatura paga.

### Linux (Ubuntu 22.04 ou mais novo)

1. Baixe o arquivo que termina em `.deb`.
2. Na pasta dele, rode:

```bash
sudo apt install ./Estante_*_amd64.deb
```

Para atualizar, instale a versão nova por cima. Seus livros continuam lá.

---

## Seus livros estão seguros

- O app faz uma **cópia automática** por dia de uso em `Documentos/Estante`
- Para trocar de computador, use **Exportar backup** e **Restaurar backup**, no Perfil
- A busca funciona **sem nenhuma chave**. Para achar mais livros e capas, o Perfil explica como ligar o Google Books e o Hardcover de graça

---

# Tecnologias

<div align="center">

[![My Skills](https://skillicons.dev/icons?i=react,typescript,vite,css,tauri,rust,sqlite)](https://skillicons.dev)

</div>

- **React**, **TypeScript** e **Vite** — interface
- **Tauri** e **Rust** — aplicativo de computador
- **SQLite** — onde os livros ficam guardados

Quer rodar o projeto ou mexer no código? Veja o [guia de desenvolvimento](./docs/desenvolvimento.md).

---

# Sprites

<div align="center">

Tudo na Estante é pixel art, menos as capas dos livros e a sua foto.

</div>

## Os gatos

Kiko, Sama e Baboo são os meus gatos de verdade. No app, dá para trocar os nomes.

<div align="center">

<img src="./docs/sprites/kiko.png" width="220" alt="Kiko, gato siamês deitado com gorro de Natal">
<img src="./docs/sprites/sama.png" width="150" alt="Sama, gato cinza com chapéu de bruxo">
<img src="./docs/sprites/baboo.png" width="180" alt="Baboo, gata tricolor com chapéu de festa">

</div>

## Sherex

A lagartixa que cuida da loja.

<div align="center">

<img src="./docs/sprites/sherex.png" width="200" alt="Sherex, lagartixa de chapéu e colete roxos">

</div>

## Enfeites

<div align="center">

<img src="./docs/sprites/cacto.png" height="110" alt="Cacto">
<img src="./docs/sprites/aquario.png" height="110" alt="Aquário">
<img src="./docs/sprites/planta.png" height="110" alt="Planta">
<img src="./docs/sprites/por-do-sol.png" height="110" alt="Quadro do pôr do sol">
<img src="./docs/sprites/familia.png" height="110" alt="Quadro dos gatos">

</div>

---

<div align="center">

By: João Paulo Kowalski

</div>
