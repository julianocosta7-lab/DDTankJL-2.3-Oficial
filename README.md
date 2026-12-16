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
- Campo de batalha 2D desenhado em Canvas.
- Dois personagens locais, turnos, ângulo, força, vento e projétil com gravidade.
- Dano, energia e reinício da partida.
- Interface adaptável a celular.

## Ainda não implementado
Este é um primeiro protótipo jogável local, não um servidor completo de DDTank: contas persistentes, banco de dados, salas online/PvP entre pessoas, inventário, loja real, mapas/instâncias originais, progressão, guildas e painel GM conectado ao servidor ainda precisam ser construídos. Não afirmamos que esta versão reproduz o conteúdo original.