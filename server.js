const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");
const HOME_FILE = path.join(PUBLIC_DIR, "index.html");

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

app.get("/health", (_req, res) => {
  res.status(200).json({
    ok: true,
    game: "DDTankJL 2.3 Classic",
    status: "online"
  });
});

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

app.listen(PORT, "0.0.0.0", () => {
  console.log("DDTankJL 2.3 Classic online na porta " + PORT);
});
