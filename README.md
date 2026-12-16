# DDTankJL 2.3 Classic

Protótipo independente de jogo de artilharia por turnos, com interface inspirada em jogos de navegador clássicos. Este projeto não contém código, personagens, mapas ou artes proprietárias extraídas do DDTank original.

## Executar localmente
- Node.js 20+
- `npm install`
- `npm start`
- Abrir `http://localhost:3000`

## Publicar no Render
O repositório inclui `render.yaml`. Configure um serviço Web conectado a este repositório. Build: `npm install`. Start: `npm start`. Verificação: `/health`.

## O que funciona nesta etapa
- Página inicial servida na rota raiz e endpoint de saúde.
- Campo de batalha 2D desenhado em Canvas, com partida local para teste.
- Backend HTTP com endpoint de saúde e listagem de salas.
- Base multiplayer via WebSocket no caminho `/ws`.
- Entrada em salas com nome de jogador, lista de participantes e chat básico.
- Salas de partida para até dois jogadores, com turno, energia, dano de teste e reinício sincronizados pelo servidor.
- Heartbeat para detectar conexões interrompidas.
- Interface adaptável a celular.

## Protocolo WebSocket inicial
Conecte em `ws(s)://SEU-DOMINIO/ws`. Envie:
```json
{"type":"join","name":"Jogador","room":"sala-geral"}
```
Para conversar na sala:
```json
{"type":"chat","text":"Olá!"}
```
O servidor envia eventos `connected`, `joined`, `players`, `chat` e `error`.

## Próximas etapas
O combate online ainda usa um resultado provisório de 1 ponto de dano por disparo válido; a trajetória física do projétil ainda não é calculada e reproduzida pelo servidor. Ainda faltam cliente conectado ao WebSocket, sincronização de turnos e disparos, contas persistentes, banco de dados, inventário, loja, mapas/instâncias independentes, progressão e painel GM. Esta versão não reproduz o conteúdo original do DDTank.