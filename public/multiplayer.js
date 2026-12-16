(() => {
  const status = document.getElementById("networkStatus");
  const join = document.getElementById("joinRoom");
  const send = document.getElementById("sendChat");
  const chatInput = document.getElementById("chatText");
  const chatLog = document.getElementById("chatLog");
  const playerList = document.getElementById("playerList");
  const playerCount = document.getElementById("roomPlayers");
  let socket = null;

  function log(message) {
    const line = document.createElement("p");
    line.textContent = message;
    chatLog.appendChild(line);
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function connect() {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.close();
    }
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
        status.textContent = "Você entrou na sala: " + data.room;
        renderPlayers(data.players || []);
        log("Você entrou na sala " + data.room + ".");
      }
      if (data.type === "players") renderPlayers(data.players || []);
      if (data.type === "chat") log(data.name + ": " + data.text);
      if (data.type === "error") status.textContent = data.message;
    });
    socket.addEventListener("close", () => {
      status.textContent = "Desconectado. Toque em Entrar na sala para reconectar.";
      renderPlayers([]);
    });
    socket.addEventListener("error", () => {
      status.textContent = "Falha na conexão. Verifique se a versão multiplayer já foi publicada no Render.";
    });
  }

  function renderPlayers(players) {
    playerCount.textContent = String(players.length);
    playerList.replaceChildren();
    players.forEach((player) => {
      const item = document.createElement("li");
      item.textContent = player.name;
      playerList.appendChild(item);
    });
  }

  function sendChat() {
    const text = chatInput.value.trim();
    if (!text) return;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      status.textContent = "Entre em uma sala antes de enviar mensagens.";
      return;
    }
    socket.send(JSON.stringify({ type: "chat", text }));
    chatInput.value = "";
  }

  join.addEventListener("click", connect);
  send.addEventListener("click", sendChat);
  chatInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") sendChat();
  });
  window.addEventListener("beforeunload", () => {
    if (socket) socket.close();
  });
})();