# Backend inicial — DDTankJL 2.3

Este é o início da API Node.js para autenticação do Painel GM. Ainda não é o servidor multiplayer do jogo e não executa os módulos de moedas, presentes ou moderação.

## Requisitos
- Node.js 20 ou superior
- PostgreSQL
- Hospedagem que execute processos Node.js (GitHub Pages não executa backend)

## Configuração
1. Instale as dependências com `npm install`.
2. Configure as variáveis de ambiente a partir de `.env.example` no painel seguro da hospedagem. Não publique o arquivo real `.env`.
3. Execute `server/schema.sql` no PostgreSQL.
4. Gere um hash bcrypt para a senha do GM e insira o usuário na tabela `gm_users`.
5. Configure `CORS_ORIGINS` com o endereço exato do site do painel.
6. Inicie com `npm start` e teste `GET /health`.

## Rotas
- `GET /health`: saúde da API.
- `POST /api/gm/login`: autentica usuário GM e retorna token de 2 horas.
- `GET /api/gm/me`: valida o token.
- `GET /api/gm/dashboard`: reservado para integração posterior com os dados reais do jogo.

## Segurança
Use segredo JWT forte, HTTPS, senha armazenada apenas como hash bcrypt e limites de tentativas. Não coloque credenciais em HTML, JavaScript, GitHub Pages ou commits. Não use a API antes de configurar banco, segredo e conta GM.
