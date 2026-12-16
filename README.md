# DDTankJL 2.3 — reconstrução clássica

Cliente HTML5 independente inspirado no estilo dos jogos de tiro por turnos em navegador de 2010–2012. Não contém código nem recursos gráficos proprietários extraídos do DDTank original.

## Publicação no Render
- Build Command: `npm install`
- Start Command: `npm start`
- Runtime: Node.js 20+
- Endpoint de saúde: `/health`

## O que foi adicionado nesta reconstrução
- Praça da Vila com prédios, personagem e atalhos.
- Páginas de mochila, loja, ranking e eventos.
- Campo de treinamento 2D em Canvas com mira por ângulo e força.
- Cliente servido pelo backend em `public/index.html`.

## Limitações atuais
- O backend existente mantém cadastro/login com PostgreSQL e autenticação JWT.
- O cliente visual recém-adicionado ainda não está integrado ao login, inventário persistente ou economia do banco.
- O chat e o treinamento apresentados são demonstrações locais; não são PvP real sincronizado.
- Instâncias, chefes, guildas e painel GM operacional ainda precisam ser implementados.
- As artes atuais são desenhos CSS/Canvas e emojis provisórios; sprites finais originais precisam ser produzidos com arte própria.
