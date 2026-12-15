(() => {
  const maxHp = 1000;
  let hp = [maxHp, maxHp], turn = 0, wind = Math.floor(Math.random() * 7) - 3, finished = false, busy = false;
  const $ = id => document.getElementById(id);
  const angle = $("angle"), power = $("power"), message = $("message");
  const canvas = $("shotCanvas"), ctx = canvas.getContext("2d");
  const arena = $("arena");

  function resizeCanvas() {
    const rect = arena.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function update() {
    [1, 2].forEach((n, i) => {
      $(`hp${n}`).textContent = `${hp[i]} / ${maxHp} HP`;
      $(`hp${n}bar`).style.width = `${hp[i] / maxHp * 100}%`;
      $(`card${n}`).classList.toggle("active", turn === i && !finished);
      const tag = $(`card${n}`).querySelector(".turn-tag");
      if (tag) tag.remove();
      if (!finished && turn === i) {
        const badge = document.createElement("span"); badge.className = "turn-tag"; badge.textContent = "SUA VEZ";
        $(`card${n}`).querySelector(".player-name").appendChild(badge);
      }
    });
    $("wind").textContent = wind > 0 ? "+" + wind : wind;
    $("turnLabel").textContent = finished ? "PARTIDA ENCERRADA" : "VEZ DO JOGADOR " + (turn + 1);
    $("fireBtn").disabled = $("specialBtn").disabled = finished || busy;
  }
  function animateShot(special, damage, shooter) {
    resizeCanvas();
    const w = arena.clientWidth, h = arena.clientHeight;
    const startX = shooter === 0 ? w * .22 : w * .78;
    const startY = h - 84;
    const direction = shooter === 0 ? 1 : -1;
    const radians = Number(angle.value) * Math.PI / 180;
    const distance = Math.min(w * .58, 95 + Number(power.value) * 2.2);
    const endX = startX + direction * distance + wind * 5;
    const endY = h - 75;
    const lift = 35 + Number(power.value) * .65;
    const duration = special ? 850 : 650;
    const started = performance.now();
    return new Promise(resolve => {
      function frame(now) {
        const t = Math.min(1, (now - started) / duration);
        const x = startX + (endX - startX) * t;
        const y = startY + (endY - startY) * t - Math.sin(Math.PI * t) * lift * Math.sin(radians + .25);
        ctx.clearRect(0, 0, w, h);
        ctx.beginPath(); ctx.moveTo(startX, startY); ctx.quadraticCurveTo((startX + endX) / 2, startY - lift, x, y);
        ctx.strokeStyle = special ? "#fff19a" : "#fff"; ctx.lineWidth = special ? 3 : 2; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(x, y, special ? 7 : 5, 0, Math.PI * 2);
        ctx.fillStyle = special ? "#ffdc56" : "#fff"; ctx.shadowColor = special ? "#ffb52e" : "#e8fbff"; ctx.shadowBlur = 14; ctx.fill(); ctx.shadowBlur = 0;
        if (t < 1) requestAnimationFrame(frame);
        else {
          ctx.beginPath(); ctx.arc(endX, endY, special ? 22 : 14, 0, Math.PI * 2);
          ctx.fillStyle = special ? "#ffd65b66" : "#ffffff55"; ctx.fill();
          setTimeout(() => { ctx.clearRect(0, 0, w, h); resolve(); }, 180);
        }
      }
      requestAnimationFrame(frame);
    });
  }
  async function shoot(special) {
    if (finished || busy) return;
    busy = true; update();
    const shooter = turn, target = 1 - turn, a = Number(angle.value), p = Number(power.value);
    const base = Math.round(p * (special ? 2.1 : 1.15) + Math.random() * 35 + Math.abs(wind) * 3);
    const damage = Math.min(hp[target], base);
    message.textContent = "Jogador " + (shooter + 1) + (special ? " lançou a arma especial!" : " disparou!");
    await animateShot(special, damage, shooter);
    hp[target] = Math.max(0, hp[target] - damage);
    message.textContent = "Ângulo " + a + "°, força " + p + ". Dano causado: " + damage + "!";
    if (hp[target] <= 0) {
      finished = true;
      message.textContent += " Jogador " + (shooter + 1) + " venceu o duelo!";
    } else {
      turn = target; wind = Math.floor(Math.random() * 7) - 3;
      message.textContent += " Agora é a vez do Jogador " + (turn + 1) + ".";
    }
    busy = false; update();
  }
  angle.addEventListener("input", () => $("angleOut").textContent = angle.value + "°");
  power.addEventListener("input", () => $("powerOut").textContent = power.value);
  $("fireBtn").addEventListener("click", () => shoot(false));
  $("specialBtn").addEventListener("click", () => shoot(true));
  $("resetBtn").addEventListener("click", () => {
    hp = [maxHp, maxHp]; turn = 0; finished = false; busy = false;
    wind = Math.floor(Math.random() * 7) - 3; message.textContent = "Nova partida! Jogador 1 começa.";
    ctx.clearRect(0, 0, canvas.width, canvas.height); update();
  });
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas(); update();
})();