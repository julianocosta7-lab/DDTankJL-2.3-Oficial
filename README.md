# DDTankJL 2.3

Protótipo inicial da interface do DDTankJL 2.3, com tela de login, criação de conta e lobby.

## Como executar

1. Baixe ou clone este repositório.
2. Abra `index.html` no navegador.

Também pode publicar estes arquivos pelo GitHub Pages.

## O que já funciona

- Cadastro local de jogador.
- Login e logout no mesmo navegador.
- Lobby inicial com saldo demonstrativo de 500 moedas.
- Cartões de acesso para batalha, inventário, loja e ranking.

## Importante: estágio do projeto

Esta é uma **versão demonstrativa de frontend**. As contas são guardadas no `localStorage` do navegador e as senhas não são protegidas por um servidor. Não use senhas reais ou reutilizadas.

Ainda não existe servidor, banco de dados, autenticação segura ou multiplayer. Para publicar um jogo online de verdade, a próxima etapa é criar uma API/backend com banco de dados, autenticação com hash de senha e servidor de partidas em tempo real.

## Estrutura

- `index.html` — telas e componentes.
- `style.css` — visual clássico inspirado em jogos de arena.
- `app.js` — navegação, cadastro e login demonstrativos.
