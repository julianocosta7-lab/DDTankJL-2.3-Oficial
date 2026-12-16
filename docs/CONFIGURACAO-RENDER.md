# Configuração do backend no Render

Esta etapa adiciona contas reais e persistentes usando PostgreSQL. Ela não transforma ainda o protótipo de treino em um DDTank completo.

## 1. Criar o banco

No Render, crie um PostgreSQL e copie a **Internal Database URL** para a variável de ambiente `DATABASE_URL` do serviço web, se o banco e o serviço estiverem na mesma região.

## 2. Variáveis do serviço web

Configure em **Environment**:

- `DATABASE_URL`: URL interna do PostgreSQL criado no Render.
- `JWT_SECRET`: segredo aleatório com pelo menos 32 caracteres. Gere um valor exclusivo e mantenha-o privado.
- `NODE_ENV`: `production`.

Não coloque senhas, tokens ou URLs privadas no GitHub.

## 3. Deploy

O serviço instala as dependências com `npm install` e inicia com `npm start`. Na inicialização, a aplicação cria as tabelas necessárias. O endpoint `/health` informa se o banco está conectado.

## 4. API disponível

- `POST /api/auth/register` — cria conta. JSON: `{"username":"Jogador01","password":"senha-com-8-ou-mais"}`.
- `POST /api/auth/login` — autentica. Mesmo formato JSON.
- `GET /api/auth/me` — consulta a conta autenticada. Envie `Authorization: Bearer TOKEN`.

O cadastro cria jogadores comuns. A função GM não é concedida pelo cadastro público; a promoção de uma conta GM deve ser feita manualmente e com acesso administrativo ao banco.

## Limites desta entrega

Ainda faltam salas multiplayer em tempo real, combate sincronizado no servidor, inventário, loja, mapas/instâncias, progressão completa e painel GM. Não use esta etapa como se fosse um servidor clássico completo.
