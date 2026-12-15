CREATE TABLE IF NOT EXISTS gm_users (
  id BIGSERIAL PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'gm' CHECK (role IN ('gm', 'admin')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Crie a primeira conta GM com hash bcrypt gerado localmente.
-- Nunca grave senhas em texto puro neste arquivo ou no GitHub.
