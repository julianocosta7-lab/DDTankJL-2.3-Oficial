const express = require("express");
const http = require("http");
const path = require("path");
const { WebSocketServer, WebSocket } = require("ws");

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");
const rooms = new Map();
const games = new Map();

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

function gameState(room) {
  return games.get(room) || { hp: [5, 5], turn: 0, round: 1, started: false, lastShot: null };
}

function publishGame(room) {
  broadcast(room, { type: "game_state", game: gameState(room), players: roomPlayers(room) });
}

function roomPlayers(room) {
  return [...(rooms.get(room) || [])]
    .filter((client) => client.readyState === WebSocket.OPEN)
    .map((client) => ({ id: client.id, name: client.playerName }));
}

function send(client, payload) {
  if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(payload));
}

function broadcast(room, payload) {
  for (const client of rooms.get(room) || []) send(client, payload);
}

function leaveRoom(client) {
  if (!client.room) return;
  const room = client.room;
  const members = rooms.get(room);
  if (members) {
    members.delete(client);
    if (members.size === 0) {
      rooms.delete(room);
      games.delete(room);
    } else {
      broadcast(room, { type: "players", players: roomPlayers(room) });
      const game = gameState(room);
      game.started = false;
      publishGame(room);
    }
  }
  client.room = null;
}

app.get("/health", (_req, res) => {
  res.status(200).json({
    ok: true,
    game: "DDTankJL 2.3 Classic",
    status: "online",
    multiplayer: "websocket",
    connectedPlayers: [...rooms.values()].reduce((total, room) => total + room.size, 0)
  });
});

app.get("/api/rooms", (_req, res) => {
  res.json([...rooms.entries()].map(([name, members]) => ({
    name,
    players: members.size
  })));
});

app.get("/", (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "index.html"), (error) => {
    if (error && !res.headersSent) {
      res.status(500).type("text").send("A página inicial não foi encontrada em public/index.html");
    }
  });
});

app.use(express.static(PUBLIC_DIR, { index: false, extensions: ["html"] }));
app.get("*", (_req, res) => {
  res.status(404).type("text").send("Página não encontrada. Volte para a página inicial.");
});

server.on("upgrade", (request, socket, head) => {
  const pathname = new URL(request.url, "http://localhost").pathname;
  if (pathname !== "/ws") {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(request, socket, head, (websocket) => {
    wss.emit("connection", websocket, request);
  });
});

wss.on("connection", (client) => {
  client.id = Math.random().toString(36).slice(2, 10);
  client.playerName = "Visitante";
  client.room = null;
  client.isAlive = true;

  client.on("pong", () => { client.isAlive = true; });
  client.on("message", (raw) => {
    let message;
    try { message = JSON.parse(raw.toString()); } catch (_) {
      send(client, { type: "error", message: "Mensagem inválida." });
      return;
    }

    if (message.type === "join") {
      const name = String(message.name || "Visitante").trim().replace(/[<>]/g, "").slice(0, 18) || "Visitante";
      const room = String(message.room || "sala-geral").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "sala-geral";
      leaveRoom(client);
      client.playerName = name;
      client.room = room;
      if (!rooms.has(room)) rooms.set(room, new Set());
      if (rooms.get(room).size >= 2) {
        send(client, { type: "error", message: "Esta sala já está cheia (máximo de 2 jogadores)." });
        client.room = null;
        return;
      }
      rooms.get(room).add(client);
      if (!games.has(room)) games.set(room, { hp: [5, 5], turn: 0, round: 1, started: false, lastShot: null });
      const players = roomPlayers(room);
      const game = gameState(room);
      game.started = players.length === 2;
      send(client, { type: "joined", id: client.id, room, players, game });
      broadcast(room, { type: "players", players });
      publishGame(room);
      return;
    }

    if (message.type === "shoot" && client.room) {
      const players = roomPlayers(client.room);
      const game = gameState(client.room);
      const playerIndex = players.findIndex((player) => player.id === client.id);
      if (!game.started || players.length !== 2) {
        send(client, { type: "error", message: "A partida começa quando dois jogadores entrarem na sala." });
        return;
      }
      if (playerIndex !== game.turn) {
        send(client, { type: "error", message: "Ainda não é sua vez de jogar." });
        return;
      }
      const angle = Number(message.angle);
      const power = Number(message.power);
      if (!Number.isFinite(angle) || angle < 5 || angle > 85 || !Number.isFinite(power) || power < 10 || power > 100) {
        send(client, { type: "error", message: "Ângulo ou força inválidos." });
        return;
      }
      const target = 1 - playerIndex;
      // Resultado provisório: cada disparo válido causa 1 ponto de dano.
      game.hp[target] = Math.max(0, game.hp[target] - 1);
      game.lastShot = { player: client.playerName, angle, power, damage: 1, target: players[target].name };
      if (game.hp[target] === 0) {
        game.started = false;
      } else {
        game.turn = target;
        if (game.turn === 0) game.round += 1;
      }
      broadcast(client.room, { type: "shot", shot: game.lastShot });
      publishGame(client.room);
      return;
    }

    if (message.type === "reset_game" && client.room) {
      const players = roomPlayers(client.room);
      if (players.length !== 2 || players[0].id !== client.id) {
        send(client, { type: "error", message: "Somente o jogador 1 pode reiniciar a partida." });
        return;
      }
      games.set(client.room, { hp: [5, 5], turn: 0, round: 1, started: true, lastShot: null });
      publishGame(client.room);
      return;
    }

    if (message.type === "chat" && client.room) {
      const text = String(message.text || "").trim().slice(0, 240);
      if (text) broadcast(client.room, {
        type: "chat",
        id: client.id,
        name: client.playerName,
        text,
        at: Date.now()
      });
      return;
    }

    send(client, { type: "error", message: "Entre em uma sala antes de enviar esta ação." });
  });

  client.on("close", () => leaveRoom(client));
  client.on("error", () => leaveRoom(client));
  send(client, { type: "connected", message: "Conexão multiplayer estabelecida." });
});

const heartbeat = setInterval(() => {
  for (const client of wss.clients) {
    if (!client.isAlive) {
      leaveRoom(client);
      client.terminate();
      continue;
    }
    client.isAlive = false;
    client.ping();
  }
}, 30000);
wss.on("close", () => clearInterval(heartbeat));
server.listen(PORT, "0.0.0.0", () => {
  console.log("DDTankJL 2.3 Classic online na porta " + PORT);
});
