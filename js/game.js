(() => {
  const maxHp = 1000;
  let hp = [maxHp, maxHp], turn = 0;
  let wind = Math.floor(Math.random() * 7) - 3, finished = false;
  const $ = (id) => document.getElementById(id);
  const angle = $("angle"), power = $("power"), message = $("message");

  function update() {
    [1, 2].forEach((n, i) => {
      $(`hp${n}`).textContent = `${hp[i]} / ${maxHp}`;
      $(`hp${n}bar`).style.width = `${hp[i] / maxHp * 100}%`;
      $(`card${n}`).classList.toggle("active", turn === i && !finished);
      $(`card${n}`).querySelector(".player-info span").textContent =
        finished ? (hp[i] > 0 ? "Vencedor" : "Derrotado") : (turn === i ? "Sua vez" : "Aguardando");
    });
    $("wind").textContent = wind > 0 ? `+${wind}` : wind;
    $("fireBtn").disabled = $("specialBtn").disabled = finished;
  }

  function shoot(special) {
    if (finished) return;
    const a = Number(angle.value), p = Number(power.value);
    const base = Math.round(p * (special ? 2.1 : 1.15) + Math.random() * 35 + Math.abs(wind) * 3);
    const damage = Math.min(hp[1 - turn], base);
    hp[1 - turn] -= damage;
    message.textContent = `${turn === 0 ? "Jogador 1" : "Jogador 2"} disparou com ângulo ${a}° e força ${p}. Dano: ${damage}.`;
    if (hp[1 - turn] <= 0) {
      finished = true;
      message.textContent += ` ${turn === 0 ? "Jogador 1" : "Jogador 2"} venceu a partida!`;
    } else {
      turn = 1 - turn;
      wind = Math.floor(Math.random() * 7) - 3;
      message.textContent += ` Agora é a vez do Jogador ${turn + 1}.`;
    }
    update();
  }
  angle.addEventListener("input", () => $("angleOut").textContent = `${angle.value}°`);
  power.addEventListener("input", () => $("powerOut").textContent = power.value);
  $("fireBtn").addEventListener("click", () => shoot(false));
  $("specialBtn").addEventListener("click", () => shoot(true));
  $("resetBtn").addEventListener("click", () => {
    hp = [maxHp, maxHp]; turn = 0; finished = false;
    wind = Math.floor(Math.random() * 7) - 3;
    message.textContent = "Partida reiniciada. Jogador 1 começa.";
    update();
  });
  update();
})();
