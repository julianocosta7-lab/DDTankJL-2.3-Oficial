require("dotenv").config();
const express = require("express");
const http = require("http");
const path = require("path");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { Pool } = require("pg");
const { Server } = require("socket.io");

const required = ["DATABASE_URL", "JWT_SECRET"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Variável obrigatória ausente: ${key}`);
    process.exit(1);
  }
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false }
});
const app = express();
app.use(express.static(path.join(__dirname, "public")));
const server = http.createServer(app);
const allowedOrigins = (process.env.CLIENT_ORIGIN || "").split(",").map(v => v.trim()).filter(Boolean);
const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origem não autorizada pelo CORS"));
  }
};
const io = new Server(server, { cors: corsOptions });

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" }, contentSecurityPolicy: { directives: { "script-src": ["'self'", "'unsafe-inline'"], "style-src": ["'self'", "'unsafe-inline'"] } } }));
app.use(cors(corsOptions));
app.use(express.json({ limit: "20kb" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false }));

function signToken(player) {
  return jwt.sign({ id: player.id, username: player.username, role: player.role }, process.env.JWT_SECRET, { expiresIn: "7d" });
}
function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ error: "Faça login para continuar." });
  try {
    req.player = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Sessão inválida ou expirada." });
  }
}

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", service: "DDTankJL 2.3 API", database: "connected" });
  } catch {
    res.status(503).json({ status: "degraded", database: "unavailable" });
  }
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const { username, email, password } = req.body || {};
    if (typeof username !== "string" || !/^[a-zA-Z0-9_]{3,20}$/.test(username))
      return res.status(400).json({ error: "Usuário deve ter 3 a 20 caracteres (letras, números ou _)." });
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ error: "Informe um e-mail válido." });
    if (typeof password !== "string" || password.length < 8 || password.length > 72)
      return res.status(400).json({ error: "A senha deve ter entre 8 e 72 caracteres." });
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      "INSERT INTO players (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email, role, coins, created_at",
      [username, email.toLowerCase(), passwordHash]
    );
    const player = result.rows[0];
    res.status(201).json({ token: signToken(player), player });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "Usuário ou e-mail já cadastrado." });
    console.error("Erro ao cadastrar:", error.message);
    res.status(500).json({ error: "Não foi possível criar a conta." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string")
      return res.status(400).json({ error: "Informe e-mail e senha." });
    const result = await pool.query(
      "SELECT id, username, email, role, coins, password_hash FROM players WHERE email = $1 AND banned = FALSE",
      [email.toLowerCase()]
    );
    const player = result.rows[0];
    if (!player || !(await bcrypt.compare(password, player.password_hash)))
      return res.status(401).json({ error: "E-mail ou senha incorretos." });
    delete player.password_hash;
    res.json({ token: signToken(player), player });
  } catch (error) {
    console.error("Erro no login:", error.message);
    res.status(500).json({ error: "Não foi possível entrar." });
  }
});

app.get("/api/me", auth, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, username, email, role, coins, created_at FROM players WHERE id = $1 AND banned = FALSE",
      [req.player.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Jogador não encontrado." });
    res.json({ player: result.rows[0] });
  } catch {
    res.status(500).json({ error: "Falha ao carregar perfil." });
  }
});

const rooms = new Map();
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error("Autenticação necessária"));
    socket.player = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error("Sessão inválida"));
  }
});

io.on("connection", socket => {
  socket.on("battle:join", ({ roomId } = {}) => {
    if (typeof roomId !== "string" || !/^[a-zA-Z0-9_-]{3,40}$/.test(roomId)) return;
    let room = rooms.get(roomId);
    if (!room) {
      room = { players: [], hp: [1000, 1000], turn: 0 };
      rooms.set(roomId, room);
    }
    if (room.players.length >= 2 || room.players.some(p => p.id === socket.player.id)) return;
    room.players.push({ id: socket.player.id, username: socket.player.username, socketId: socket.id });
    socket.join(roomId);
    io.to(roomId).emit("battle:state", { players: room.players.map(p => ({ username: p.username })), hp: room.hp, turn: room.turn });
  });

  socket.on("battle:shoot", ({ roomId, damage } = {}) => {
    const room = rooms.get(roomId);
    if (!room || room.players.length !== 2) return;
    const index = room.players.findIndex(p => p.id === socket.player.id);
    if (index < 0 || index !== room.turn) return;
    const amount = Number.isInteger(damage) ? Math.max(1, Math.min(damage, 150)) : 50;
    const target = 1 - index;
    room.hp[target] = Math.max(0, room.hp[target] - amount);
    room.turn = target;
    io.to(roomId).emit("battle:state", { players: room.players.map(p => ({ username: p.username })), hp: room.hp, turn: room.turn, winner: room.hp[target] === 0 ? room.players[index].username : null });
  });

  socket.on("disconnect", () => {
    for (const [roomId, room] of rooms) {
      const before = room.players.length;
      room.players = room.players.filter(p => p.socketId !== socket.id);
      if (room.players.length !== before) {
        io.to(roomId).emit("battle:player_left");
        if (room.players.length === 0) rooms.delete(roomId);
      }
    }
  });
});

async function start() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS players (
      id BIGSERIAL PRIMARY KEY,
      username VARCHAR(20) NOT NULL UNIQUE,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'player',
      coins INTEGER NOT NULL DEFAULT 500,
      banned BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  const port = Number(process.env.PORT || 3000);
  server.listen(port, "0.0.0.0", () => console.log(`DDTankJL API online na porta ${port}`));
}
start().catch(error => { console.error("Falha ao iniciar:", error); process.exit(1); });
