require("dotenv").config();
const express = require("express");
const path = require("path");
const helmet = require("helmet");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const { Pool } = require("pg");

const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(express.json({ limit: "20kb" }));

// Interface clássica: o Render executa este servidor dentro da pasta /server.
// Os arquivos públicos ficam um nível acima, na raiz do repositório.
app.use("/css", express.static(path.join(__dirname, "..", "css")));
app.use("/js", express.static(path.join(__dirname, "..", "js")));
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "index.html"));
});

const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",").map(v => v.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origem não autorizada pelo CORS."));
  }
}));

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined
    })
  : null;

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Muitas tentativas. Aguarde 15 minutos." }
});

function requireDatabase(req, res, next) {
  if (!pool) return res.status(503).json({ message: "Banco de dados ainda não configurado." });
  next();
}

function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ message: "Autenticação necessária." });
  try {
    req.gm = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Sessão inválida ou expirada." });
  }
}

app.get("/health", (req, res) => res.json({ status: "ok", service: "DDTankJL API" }));

app.post("/api/gm/login", loginLimiter, requireDatabase, async (req, res) => {
  try {
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");
    if (!username || !password) return res.status(400).json({ message: "Informe usuário e senha." });

    const result = await pool.query(
      "SELECT id, username, password_hash, role, active FROM gm_users WHERE username = $1 LIMIT 1",
      [username]
    );
    const user = result.rows[0];
    if (!user || !user.active || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: "Usuário ou senha incorretos." });
    }

    const token = jwt.sign(
      { sub: String(user.id), username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "2h", issuer: "ddtankjl-api", audience: "ddtankjl-gm" }
    );
    return res.json({ token, expiresIn: 7200, user: { username: user.username, role: user.role } });
  } catch (error) {
    console.error("GM login error:", error.message);
    return res.status(500).json({ message: "Erro interno ao autenticar." });
  }
});

app.get("/api/gm/me", authenticate, (req, res) => {
  res.json({ authenticated: true, user: { username: req.gm.username, role: req.gm.role } });
});

app.get("/api/gm/dashboard", authenticate, (req, res) => {
  res.status(501).json({ message: "Módulos GM serão conectados ao banco de dados do jogo na próxima etapa." });
});

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ message: "Erro interno do servidor." });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`DDTankJL API ouvindo na porta ${port}`));
