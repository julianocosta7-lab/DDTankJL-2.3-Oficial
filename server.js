const express = require("express");
const path = require("path");
const rateLimit = require("express-rate-limit");
const { initializeDatabase, getPool } = require("./src/db");
const { router: authRouter } = require("./src/auth");

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");
const HOME_FILE = path.join(PUBLIC_DIR, "index.html");

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

app.get("/health", async (_req, res) => {
  try {
    await getPool().query("SELECT 1");
    return res.status(200).json({
      ok: true,
      game: "DDTankJL 2.3 Classic",
      status: "online",
      database: "connected"
    });
  } catch (_error) {
    return res.status(503).json({
      ok: false,
      game: "DDTankJL 2.3 Classic",
      status: "waiting_for_database",
      database: "unavailable"
    });
  }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Muitas tentativas. Aguarde alguns minutos e tente novamente." }
});
app.use("/api/auth", authLimiter, authRouter);

// Serve the home page explicitly so GET / never falls through to a 404.
app.get("/", (_req, res) => {
  res.sendFile(HOME_FILE, (error) => {
    if (error && !res.headersSent) {
      res.status(500).type("text").send("A página inicial não foi encontrada em public/index.html");
    }
  });
});

app.use(express.static(PUBLIC_DIR, {
  index: false,
  extensions: ["html"]
}));

app.get("*", (_req, res) => {
  res.status(404).type("text").send("Página não encontrada. Volte para a página inicial.");
});

// Error middleware must be last so it can catch errors from API and static routes.
app.use((error, _req, res, _next) => {
  if (error.code === "DATABASE_NOT_CONFIGURED" || error.code === "AUTH_NOT_CONFIGURED") {
    return res.status(503).json({ error: "Servidor ainda não configurado. Verifique as variáveis do Render." });
  }
  console.error("Erro na API:", error.message);
  return res.status(500).json({ error: "Erro interno do servidor." });
});

async function start() {
  try {
    await initializeDatabase();
    console.log("Banco PostgreSQL inicializado.");
  } catch (error) {
    console.error("Banco ainda não está pronto:", error.message);
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log("DDTankJL 2.3 Classic iniciado na porta " + PORT);
  });
}

if (require.main === module) start();

module.exports = app;
