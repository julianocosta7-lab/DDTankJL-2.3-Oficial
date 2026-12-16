(() => {
  const status = document.getElementById("networkStatus");
  const join = document.getElementById("joinRoom");
  const send = document.getElementById("sendChat");
  const chatInput = document.getElementById("chatText");
  const chatLog = document.getElementById("chatLog");
  const playerList = document.getElementById("playerList");
  const playerCount = document.getElementById("roomPlayers");
  const fireButton = document.getElementById("fire");
  const resetButton = document.getElementById("reset");
  let socket = null;
  let myId = null;
  let currentPlayers = [];
  let currentGame = null;

  function log(message) {
    const line = document.createElement("p");
    line.textContent = message;
    chatLog.appendChild(line);
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function connected() {
    return socket && socket.readyState === WebSocket.OPEN;
  }

  function connect() {
    if (socket && socket.readyState === WebSocket.OPEN) socket.close();
    const protocol = location.protocol === "https:" ? "wss:" : "ws:";
    socket = new WebSocket(protocol + "//" + location.host + "/ws");
    status.textContent = "Conectando...";
    socket.addEventListener("open", () => {
      status.textContent = "Conectado. Entrando na sala...";
      socket.send(JSON.stringify({
        type: "join",
        name: document.getElementById("playerName").value,
        room: document.getElementById("roomName").value
      }));
    });
    socket.addEventListener("message", (event) => {
      let data;
      try { data = JSON.parse(event.data); } catch (_) { return; }
      if (data.type === "connected") status.textContent = data.message;
      if (data.type === "joined") {
        myId = data.id;
        status.textContent = "Você entrou na sala: " + data.room;
        renderPlayers(data.players || []);
        if (data.game) renderGame(data.game);
        log("Você entrou na sala " + data.room + ".");
      }
      if (data.type === "players") renderPlayers(data.players || []);
      if (data.type === "game_state") {
        renderPlayers(data.players || currentPlayers);
        renderGame(data.game);
      }
      if (data.type === "shot") {
        const shot = data.shot;
        log(shot.player + " disparou (ângulo " + shot.angle + "°, força " + shot.power + ") e causou " + shot.damage + " de dano em " + shot.target + ".");
      }
      if (data.type === "chat") log(data.name + ": " + data.text);
      if (data.type === "error") status.textContent = data.message;
    });
    socket.addEventListener("close", () => {
      status.textContent = "Desconectado. Toque em Entrar na sala para reconectar.";
      myId = null;
      currentGame = null;
      renderPlayers([]);
    });
    socket.addEventListener("error", () => {
      status.textContent = "Falha na conexão. Verifique se a versão multiplayer já foi publicada no Render.";
    });
  }

  function renderPlayers(players) {
    currentPlayers = players;
    playerCount.textContent = String(players.length);
    playerList.replaceChildren();
    players.forEach((player, index) => {
      const item = document.createElement("li");
      item.textContent = (index === 0 ? "Jogador 1: " : "Jogador 2: ") + player.name + (player.id === myId ? " (você)" : "");
      playerList.appendChild(item);
    });
  }

  function renderGame(game) {
    if (!game) return;
    currentGame = game;
    document.getElementById("hp1").textContent = "♥ ".repeat(game.hp[0]) || "0";
    document.getElementById("hp2").textContent = "♥ ".repeat(game.hp[1]) || "0";
    document.getElementById("round").textContent = String(game.round);
    const myIndex = currentPlayers.findIndex((player) => player.id === myId);
    if (currentPlayers.length < 2) {
      document.getElementById("turn").textContent = "Aguardando outro jogador...";
      status.textContent = "Sala criada. Compartilhe o nome da sala com seu amigo.";
    } else if (!game.started) {
      document.getElementById("turn").textContent = "Partida encerrada";
    } else {
      const currentName = currentPlayers[game.turn] ? currentPlayers[game.turn].name : "Jogador";
      document.getElementById("turn").textContent = (myIndex === game.turn ? "Sua vez" : "Vez de " + currentName);
    }
  }

  function sendChat() {
    const text = chatInput.value.trim();
    if (!text) return;
    if (!connected()) {
      status.textContent = "Entre em uma sala antes de enviar mensagens.";
      return;
    }
    socket.send(JSON.stringify({ type: "chat", text }));
    chatInput.value = "";
  }

  function shootOnline(event) {
    if (!connected()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!currentGame || !currentGame.started) {
      status.textContent = "A partida precisa de dois jogadores conectados.";
      return;
    }
    const myIndex = currentPlayers.findIndex((player) => player.id === myId);
    if (myIndex !== currentGame.turn) {
      status.textContent = "Aguarde sua vez.";
      return;
    }
    socket.send(JSON.stringify({
      type: "shoot",
      angle: Number(document.getElementById("angle").value),
      power: Number(document.getElementById("power").value)
    }));
  }

  function resetOnline(event) {
    if (!connected()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    socket.send(JSON.stringify({ type: "reset_game" }));
  }

  join.addEventListener("click", connect);
  send.addEventListener("click", sendChat);
  chatInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") sendChat();
  });
  fireButton.addEventListener("click", shootOnline, true);
  resetButton.addEventListener("click", resetOnline, true);
  window.addEventListener("beforeunload", () => {
    if (socket) socket.close();
  });
})();