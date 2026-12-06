/* FLAMI AI — VOICE SYSTEM V6 */

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  let overlay;
  let canvas;
  let cx;
  let animationId = 0;
  let recognition = null;
  let listening = false;
  let waitingReply = false;
  let speaking = false;

  let U = 640;
  let C = U / 2;
  let R = 120;
  const TAU = Math.PI * 2;

  let t = 0;
  let amp = 0;
  const petals = [];

  function currentTheme() {
    const theme = document.body.dataset.theme;
    if (theme === "cosmic") return "cosmic";
    if (theme === "obsidian-red") return "obsidian-red";
    return "anime";
  }

  function createOverlay() {
    if (overlay) return;

    overlay = document.createElement("div");
    overlay.className = "voice-overlay";
    overlay.hidden = true;

    overlay.innerHTML = `
      <div class="v-top">
        <button class="v-end" type="button" aria-label="Закрыть">×</button>
        <div class="v-logo">FLAMI AI</div>
        <div style="width:40px"></div>
      </div>

      <div class="v-stage">
        <canvas class="v-canvas"></canvas>
        <div class="v-orb"></div>
      </div>

      <div class="v-status">FLAMI готова к разговору</div>
      <div class="v-sub">Нажми на микрофон, чтобы начать</div>

      <div class="v-bar">
        <button class="v-stop" type="button">Завершить</button>
        <button class="v-mic" type="button" aria-label="Микрофон">●</button>
      </div>
    `;

    document.body.appendChild(overlay);

    const style = document.createElement("style");
    style.textContent = `
      .voice-overlay[hidden] { display:none !important; }
      .v-canvas {
        position:absolute;
        left:-25%;
        top:-25%;
        width:150%;
        height:150%;
        pointer-events:none;
      }
    `;
    document.head.appendChild(style);

    canvas = overlay.querySelector(".v-canvas");
    cx = canvas.getContext("2d");

    overlay.querySelector(".v-end").onclick = closeVoice;
    overlay.querySelector(".v-stop").onclick = closeVoice;
    overlay.querySelector(".v-mic").onclick = toggleMicrophone;

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
  }

  function resizeCanvas() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = U * dpr;
    canvas.height = U * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setStatus(main, sub) {
    if (!overlay) return;
    overlay.querySelector(".v-status").textContent = main;
    overlay.querySelector(".v-sub").textContent = sub || "";
  }

  function setMicActive(active) {
    if (!overlay) return;
    const mic = overlay.querySelector(".v-mic");
    mic.classList.toggle("active", active);
    mic.textContent = active ? "Ⅱ" : "●";
  }

  function openVoice() {
    createOverlay();
    overlay.hidden = false;
    document.body.classList.add("voice-active");

    setStatus("FLAMI готова к разговору", "Нажми на микрофон, чтобы начать");
    setMicActive(false);

    if (!animationId) animate();
  }

  function stopRecognition() {
    if (recognition) {
      try { recognition.stop(); } catch (_) {}
      recognition = null;
    }
    listening = false;
    setMicActive(false);
  }

  function closeVoice() {
    stopRecognition();

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    waitingReply = false;
    speaking = false;

    if (overlay) overlay.hidden = true;
    document.body.classList.remove("voice-active");

    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = 0;
    }
  }

  function toggleMicrophone() {
    if (listening) {
      stopRecognition();
      setStatus("Микрофон выключен", "Нажми на микрофон, чтобы продолжить");
      return;
    }

    startRecognition();
  }

  function startRecognition() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setStatus("Голосовой ввод недоступен",
        "Попробуй открыть FLAMI в Chrome");
      return;
    }

    if (typeof state !== "undefined" && state.busy) {
      setStatus("FLAMI ещё отвечает", "Подожди окончания ответа");
      return;
    }

    const rec = new SpeechRecognition();
    recognition = rec;
    rec.lang = "ru-RU";
    rec.interimResults = false;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    listening = true;
    waitingReply = false;
    setMicActive(true);
    setStatus("Слушаю тебя…", "Говори после сигнала");

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (!transcript) {
        setStatus("Не удалось разобрать речь", "Попробуй ещё раз");
        return;
      }

      waitingReply = true;
      stopRecognition();
      setStatus("Отправляю сообщение…", transcript);

      if (typeof sendMessage === "function") {
        sendMessage(transcript);
      } else {
        waitingReply = false;
        setStatus("Ошибка подключения", "Функция чата не найдена");
      }
    };

    rec.onerror = (event) => {
      waitingReply = false;
      stopRecognition();

      const messages = {
        "not-allowed": "Разреши доступ к микрофону в браузере",
        "no-speech": "Речь не обнаружена. Попробуй ещё раз",
        "network": "Проблема с распознаванием речи"
      };

      setStatus("Не удалось распознать речь",
        messages[event.error] || "Попробуй ещё раз");
    };

    rec.onend = () => {
      listening = false;
      setMicActive(false);

      if (!waitingReply && !speaking && !overlay.hidden) {
        setStatus("FLAMI готова к разговору",
          "Нажми на микрофон, чтобы начать");
      }
    };

    try {
      rec.start();
    } catch (_) {
      listening = false;
      recognition = null;
      setMicActive(false);
      setStatus("Не удалось включить микрофон",
        "Закрой экран и попробуй снова");
    }
  }

  function speakReply(text) {
    waitingReply = false;

    if (!overlay || overlay.hidden) return;
    if (!text || !("speechSynthesis" in window)) {
      setStatus("Ответ получен", "Можешь продолжить разговор");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ru-RU";
    utterance.rate = 1;
    utterance.pitch = 1;

    speaking = true;
    setStatus("FLAMI отвечает…", "Слушай ответ");

    utterance.onend = () => {
      speaking = false;
      if (!overlay.hidden) {
        setStatus("FLAMI готова продолжить",
          "Нажми на микрофон, чтобы ответить");
      }
    };

    utterance.onerror = () => {
      speaking = false;
      if (!overlay.hidden) {
        setStatus("Ответ получен", "Нажми на микрофон, чтобы продолжить");
      }
    };

    window.speechSynthesis.speak(utterance);
  }

  window.flamiVoiceOnReply = (text) => {
    if (waitingReply) speakReply(text);
  };

  window.flamiVoiceOnError = () => {
    waitingReply = false;
    if (overlay && !overlay.hidden) {
      setStatus("Не удалось получить ответ",
        "Проверь подключение и попробуй снова");
    }
  };

  /* Графические эффекты */

  function glow(x, y, radius, color, alpha) {
    const g = cx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgba(${color},${alpha})`);
    g.addColorStop(1, `rgba(${color},0)`);
    cx.fillStyle = g;
    cx.beginPath();
    cx.arc(x, y, radius, 0, TAU);
    cx.fill();
  }

  function lightning(x, y, angle, length, depth, seed) {
    let px = x;
    let py = y;
    const steps = 9;

    for (let i = 1; i <= steps; i++) {
      const progress = i / steps;
      const wobble = Math.sin(seed * 12.31 + i * 8.17) * 13;
      const nx = x + Math.cos(angle) * length * progress
        + Math.cos(angle + Math.PI / 2) * wobble;
      const ny = y + Math.sin(angle) * length * progress
        + Math.sin(angle + Math.PI / 2) * wobble;

      cx.beginPath();
      cx.moveTo(px, py);
      cx.lineTo(nx, ny);
      cx.stroke();

      px = nx;
      py = ny;
    }
  }

  function drawCosmic() {
    cx.save();
    cx.beginPath();
    cx.arc(C, C, R, 0, TAU);
    cx.clip();

    const bg = cx.createRadialGradient(C-30, C-40, 5, C, C, R);
    bg.addColorStop(0, "#344b9c");
    bg.addColorStop(.4, "#17265e");
    bg.addColorStop(1, "#030511");
    cx.fillStyle = bg;
    cx.fillRect(0, 0, U, U);

    glow(C, C, R, "70,130,255", .65);
    glow(C-30, C-45, R*.65, "140,180,255", .45);

    cx.save();
    cx.globalCompositeOperation = "lighter";

    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < 100; i++) {
        const a = i / 100 * TAU;
        const phase = t * (layer ? -.7 : .8);
        cx.beginPath();

        for (let j = 0; j <= 100; j++) {
          const v = j / 100 * TAU;
          const x = C + Math.cos(a + v*.45 + phase)*R*.88*Math.sin(v);
          const y = C + Math.sin(v)*R*.88;
          j === 0 ? cx.moveTo(x, y) : cx.lineTo(x, y);
        }

        cx.strokeStyle = layer
          ? "rgba(100,235,255,.23)"
          : "rgba(190,140,255,.25)";
        cx.lineWidth = 1.2;
        cx.stroke();
      }
    }

    for (let i = 0; i < 70; i++) {
      const a = i / 70 * TAU;
      cx.beginPath();

      for (let j = 0; j <= 80; j++) {
        const p = j / 80;
        const x = C + Math.cos(a+p*TAU*1.4+t*.2)*R*.84;
        const y = C + Math.sin(a+p*TAU*1.4+t*.2)*R*.84;
        j === 0 ? cx.moveTo(x, y) : cx.lineTo(x, y);
      }

      cx.strokeStyle = "rgba(110,230,255,.22)";
      cx.lineWidth = .8;
      cx.stroke();
    }

    glow(C, C, 65, "130,210,255", .65);
    glow(C-10, C-15, 35, "220,245,255", .8);
    cx.restore();
    cx.restore();

    cx.save();
    cx.translate(C, C);
    cx.rotate(-.08);

    for (let i = 0; i < 3; i++) {
      cx.beginPath();
      cx.ellipse(0, 0, R*(2.75+i*.12), R*(.20+i*.035), 0, 0, TAU);
      cx.strokeStyle = i === 1
        ? "rgba(100,255,245,.85)"
        : "rgba(100,180,255,.48)";
      cx.lineWidth = 2;
      cx.shadowColor = "#65eaff";
      cx.shadowBlur = 16;
      cx.stroke();
    }

    cx.restore();
    cx.shadowBlur = 0;
  }

  function drawRed() {
    cx.save();
    cx.beginPath();
    cx.arc(C, C, R, 0, TAU);
    cx.clip();

    const bg = cx.createRadialGradient(C, C, 2, C, C, R);
    bg.addColorStop(0, "#fff0d0");
    bg.addColorStop(.035, "#ffac72");
    bg.addColorStop(.12, "#b92726");
    bg.addColorStop(.48, "#350b18");
    bg.addColorStop(1, "#050105");

    cx.fillStyle = bg;
    cx.fillRect(0, 0, U, U);
    glow(C, C, 90, "255,55,35", .8);

    cx.save();
    cx.globalCompositeOperation = "lighter";
    cx.lineCap = "round";

    const seed = Math.floor(t * 3);

    for (let i = 0; i < 16; i++) {
      const a = i*TAU/16 + Math.sin(t*.3)*.08;
      cx.lineWidth = 3;
      cx.strokeStyle = "rgba(255,90,65,.95)";
      cx.shadowColor = "#ff3020";
      cx.shadowBlur = 22;
      lightning(C, C, a, R*.95, 0, seed*13+i*19);
    }

    glow(C, C, 38, "255,210,160", 1);
    glow(C, C, 17, "255,255,245", 1);
    cx.restore();
    cx.restore();

    cx.save();
    for (let i = 0; i < 4; i++) {
      const p = (t*.19+i/4)%1;
      cx.globalAlpha = (1-p)*.75;
      cx.beginPath();
      cx.arc(C, C, R+8+p*85, 0, TAU);
      cx.strokeStyle = "#ff3b27";
      cx.lineWidth = 2.5;
      cx.shadowColor = "#ff291a";
      cx.shadowBlur = 20;
      cx.stroke();
    }
    cx.restore();
    cx.shadowBlur = 0;
  }

  function drawAnime() {
    cx.save();
    cx.beginPath();
    cx.arc(C, C, R, 0, TAU);
    cx.clip();

    const bg = cx.createRadialGradient(C-15, C-20, 2, C, C, R);
    bg.addColorStop(0, "#ffffff");
    bg.addColorStop(.09, "#ffd9ff");
    bg.addColorStop(.25, "#e45aff");
    bg.addColorStop(.55, "#68178d");
    bg.addColorStop(1, "#090313");

    cx.fillStyle = bg;
    cx.fillRect(0, 0, U, U);
    glow(C, C, R, "220,60,255", .65);
    glow(C-20, C-30, 85, "255,130,255", .65);

    cx.save();
    cx.globalCompositeOperation = "lighter";

    for (let layer = 0; layer < 9; layer++) {
      cx.beginPath();

      for (let i = 0; i <= 450; i++) {
        const a = i/450*TAU*3;
        const r = 12+i/450*R*.85;
        const x = C+Math.cos(a+t*(.7+layer*.09)+layer*.7)*r;
        const y = C+Math.sin(a*1.12-t*(.5+layer*.06)+layer)*r*.72;
        i === 0 ? cx.moveTo(x, y) : cx.lineTo(x, y);
      }

      cx.strokeStyle = layer%2
        ? "rgba(255,140,255,.48)"
        : "rgba(170,130,255,.45)";
      cx.lineWidth = 1.5;
      cx.stroke();
    }

    glow(C, C, 85, "255,80,255", .65);
    glow(C, C, 48, "255,190,255", .9);
    glow(C, C, 22, "255,255,255", 1);
    cx.restore();
    cx.restore();

    cx.save();
    for (let layer = 0; layer < 4; layer++) {
      cx.beginPath();

      for (let i = 0; i <= 300; i++) {
        const a = i/300*TAU;
        const r = R+12+layer*5
          +Math.sin(a*6+t*2+layer)*7
          +Math.sin(a*11-t*1.5)*3;
        const x = C+Math.cos(a)*r;
        const y = C+Math.sin(a)*r;
        i === 0 ? cx.moveTo(x, y) : cx.lineTo(x, y);
      }

      cx.closePath();
      cx.strokeStyle = layer%2
        ? "rgba(255,130,255,.65)"
        : "rgba(255,190,255,.95)";
      cx.lineWidth = 2;
      cx.shadowColor = "#ff66ed";
      cx.shadowBlur = 22;
      cx.stroke();
    }
    cx.restore();

    while (petals.length < 65) {
      petals.push({
        x: Math.random()*U,
        y: Math.random()*U,
        vx: (Math.random()-.5)*.8,
        vy: .5+Math.random()*1.1,
        r: Math.random()*6,
        size: 4+Math.random()*6,
        color: Math.random()>.5 ? "#ff9be8" : "#ffd4f5"
      });
    }

    cx.save();
    petals.forEach((p) => {
      p.x += p.vx+Math.sin(t+p.r)*.4;
      p.y += p.vy;
      p.r += .035;
      if (p.y > U+15) {
        p.y = -15;
        p.x = Math.random()*U;
      }

      cx.save();
      cx.translate(p.x, p.y);
      cx.rotate(p.r);
      cx.fillStyle = p.color;
      cx.globalAlpha = .85;
      cx.beginPath();
      cx.ellipse(0, 0, p.size*1.7, p.size, 0, 0, TAU);
      cx.fill();
      cx.restore();
    });
    cx.restore();
  }

  function drawFx(theme) {
    cx.clearRect(0, 0, U, U);

    if (theme === "cosmic") drawCosmic();
    else if (theme === "obsidian-red") drawRed();
    else drawAnime();

    cx.save();
    cx.beginPath();
    cx.arc(C, C, R, 0, TAU);
    cx.strokeStyle = theme === "cosmic"
      ? "rgba(100,210,255,.9)"
      : theme === "obsidian-red"
        ? "rgba(255,65,45,.9)"
        : "rgba(240,130,255,.9)";
    cx.lineWidth = 2.5;
    cx.shadowBlur = 22+amp*20;
    cx.stroke();
    cx.restore();
  }

  function animate() {
    if (!overlay || overlay.hidden) {
      animationId = 0;
      return;
    }

    t += .016;

    const target = listening ? .75 : speaking ? .9 : waitingReply ? .35 : .12;
    amp += (target-amp)*.08;

    drawFx(currentTheme());

    animationId = requestAnimationFrame(animate);
  }

  /* Кнопка голосового режима */
  const voiceButton = $("voiceButton");
  if (voiceButton) {
    voiceButton.onclick = (event) => {
      event?.preventDefault?.();
      openVoice();
    };
  }

  console.log("FLAMI Voice V6 loaded");
})();
    
