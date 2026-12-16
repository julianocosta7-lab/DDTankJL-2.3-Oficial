const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getPool } = require("./db");

const router = express.Router();
const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;
const PASSWORD_MIN = 8;

function createToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    const error = new Error("JWT_SECRET precisa ter pelo menos 32 caracteres");
    error.code = "AUTH_NOT_CONFIGURED";
    throw error;
  }
  return jwt.sign(
    { sub: String(user.id), role: user.role },
    secret,
    { expiresIn: "7d", issuer: "ddtankjl", audience: "ddtankjl-player" }
  );
}

function publicUser(user) {
  return {
    id: String(user.id),
    username: user.username,
    role: user.role,
    level: user.level,
    coins: user.coins
  };
}

function requireAuth(req, res, next) {
  const header = req.get("authorization") || "";
  const match = header.match(/^Bearer\\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: "Faça login para continuar." });

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) throw new Error("JWT_SECRET não configurada");
    const payload = jwt.verify(match[1], secret, {
      issuer: "ddtankjl",
      audience: "ddtankjl-player"
    });
    req.auth = { userId: payload.sub, role: payload.role };
    return next();
  } catch (_error) {
    return res.status(401).json({ error: "Sessão inválida ou expirada." });
  }
}

router.post("/register", async (req, res, next) => {
  let client;
  try {
    const username = typeof req.body.username === "string" ? req.body.username.trim() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!USERNAME_RE.test(username)) {
      return res.status(400).json({ error: "O usuário deve ter de 3 a 20 caracteres: letras, números ou _." });
    }
    if (password.length < PASSWORD_MIN || Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({ error: "A senha deve ter pelo menos 8 caracteres e no máximo 72 bytes." });
    }

    const normalized = username.toLowerCase();
    const passwordHash = await bcrypt.hash(password, 12);
    client = await getPool().connect();
    await client.query("BEGIN");
    const result = await client.query(
      "INSERT INTO users (username, username_normalized, password_hash) VALUES ($1, $2, $3) RETURNING id, username, role, level, coins",
      [username, normalized, passwordHash]
    );
    const user = result.rows[0];
    await client.query("INSERT INTO player_stats (user_id) VALUES ($1)", [user.id]);
    await client.query("COMMIT");
    return res.status(201).json({ token: createToken(user), user: publicUser(user) });
  } catch (error) {
    if (client) {
      try { await client.query("ROLLBACK"); } catch (_rollbackError) {}
    }
    if (error.code === "23505") return res.status(409).json({ error: "Esse nome de jogador já está em uso." });
    return next(error);
  } finally {
    if (client) client.release();
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const username = typeof req.body.username === "string" ? req.body.username.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!username || !password) return res.status(400).json({ error: "Informe usuário e senha." });

    const result = await getPool().query(
      "SELECT id, username, password_hash, role, level, coins FROM users WHERE username_normalized = $1",
      [username]
    );
    const user = result.rows[0];
    const valid = user ? await bcrypt.compare(password, user.password_hash) : false;
    if (!valid) return res.status(401).json({ error: "Usuário ou senha incorretos." });

    return res.json({ token: createToken(user), user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const result = await getPool().query(
      "SELECT id, username, role, level, coins FROM users WHERE id = $1",
      [req.auth.userId]
    );
    if (!result.rows[0]) return res.status(401).json({ error: "Conta não encontrada." });
    return res.json({ user: publicUser(result.rows[0]) });
  } catch (error) {
    return next(error);
  }
});

module.exports = { router, requireAuth };
