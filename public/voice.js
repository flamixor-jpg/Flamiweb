
/* FLAMI AI v4 — COMPLETE VOICE MODE
   Подключать после app.js и home.js
*/

(function () {
  "use strict";

  const $ = id => document.getElementById(id);

  const SR = window.SpeechRecognition ||
             window.webkitSpeechRecognition;

  let rec = null;
  let isOpen = false;
  let muted = false;
  let busy = false;
  let raf = 0;
  let t = 0;
  let amp = 0;
  let petals = [];

  const TAU = Math.PI * 2;
  const U = 578;
  const C = U / 2;
  const R = 116;

  const PAL = {
    anime: ["255,105,225", "190,65,255", "255,220,250"],
    "obsidian-red": ["255,65,55", "255,155,65", "120,8,20"],
    cosmic: ["105,150,255", "185,105,255", "80,230,245"]
  };

  /* ---------- CSS ---------- */

  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/voice.css";
  document.head.appendChild(css);

  /* ---------- VOICE WINDOW ---------- */

  const ov = document.createElement("div");
  ov.className = "voice-overlay";
  ov.hidden = true;

  ov.innerHTML =
    '<div class="v-top">' +
      '<div class="v-logo">' +
        '<div class="brand-mark">F</div>' +
        '<div>FLAMI<em>AI</em></div>' +
      '</div>' +
      '<button id="vBack" aria-label="Закрыть">✕</button>' +
    '</div>' +

    '<h2 class="v-title">Голосовой режим</h2>' +

    '<div class="v-stage">' +
      '<div class="v-orb"></div>' +
      '<canvas id="vCanvas" width="1156" height="1156"></canvas>' +
    '</div>' +

    '<p class="v-status" id="vTitle">Слушаю вас…</p>' +
    '<p class="v-sub" id="vSub">Говорите, я отвечу</p>' +

    '<div class="v-bar">' +
      '<button class="v-end" id="vEnd" aria-label="Завершить">📞</button>' +
      '<button class="v-mic" id="vMute" aria-label="Микрофон">🎙</button>' +
      '<button class="v-stop" id="vStop" aria-label="Остановить">✕</button>' +
    '</div>';

  document.body.appendChild(ov);

  const cv = $("vCanvas");
  const cx = cv.getContext("2d");

  /* ---------- HELPERS ---------- */

  function say(text) {
    const el = $("toast");
    if (!el) return;

    el.textContent = text;
    el.classList.add("show");

    setTimeout(() => el.classList.remove("show"), 2600);
  }

  function setState(state, title, sub) {
    ov.dataset.state = state;
    $("vTitle").textContent = title;
    $("vSub").textContent = sub || "";
  }

  function hash(n) {
    const v = Math.sin(n * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  }

  function target() {
    if (ov.dataset.state === "listen") return 0.65;
    if (ov.dataset.state === "speak") return 1;
    if (ov.dataset.state === "think") return 0.3;
    return 0.08;
  }

  function glow(x, y, radius, color, alpha) {
    const g = cx.createRadialGradient(
      x, y, 0, x, y, radius
    );

    g.addColorStop(0, `rgba(${color},${alpha})`);
    g.addColorStop(1, `rgba(${color},0)`);

    cx.fillStyle = g;
    cx.fillRect(
      x - radius,
      y - radius,
      radius * 2,
      radius * 2
    );
  }

  /* ---------- LIGHTNING ---------- */

  function lightning(x, y, angle, length, depth, seed) {
    let px = x;
    let py = y;
    let a = angle;

    const points = [];

    cx.beginPath();
    cx.moveTo(x, y);

    for (let i = 0; i < 9; i++) {
      a += (hash(seed + i * 3.7) - 0.5) * 0.65;

      px += Math.cos(a) * length / 9;
      py += Math.sin(a) * length / 9;

      if (Math.hypot(px - C, py - C) > R * 0.93) break;

      cx.lineTo(px, py);
      points.push([px, py, a, i]);
    }

    cx.stroke();

    if (depth < 2) {
      points.forEach(p => {
        if (hash(seed + p[3] * 9 + depth) > 0.68) {
          lightning(
            p[0],
            p[1],
            p[2] + (hash(seed + p[3]) - 0.5) * 1.7,
            length * 0.48,
            depth + 1,
            seed + p[3] * 13
          );
        }
      });
    }
  }

  /* ---------- COSMIC THEME ---------- */

  function drawCosmic() {
    cx.save();

    cx.beginPath();
    cx.arc(C, C, R, 0, TAU);
    cx.clip();

    const bg = cx.createRadialGradient(
      C - 30, C - 40, 5, C, C, R
    );

    bg.addColorStop(0, "#243c85");
    bg.addColorStop(0.45, "#101b46");
    bg.addColorStop(1, "#030511");

    cx.fillStyle = bg;
    cx.fillRect(0, 0, U, U);

    glow(C, C, R * 0.8, "110,150,255", 0.35);
    glow(C - 35, C - 45, R * 0.45, "170,110,255", 0.4);

    cx.lineWidth = 1.2;
    cx.shadowColor = "#83eaff";
    cx.shadowBlur = 9;

    /* Объёмная энергетическая сетка */

    for (let i = 0; i < 13; i++) {
      const a = i * Math.PI / 13 + t * 0.12;
      const rx = R * Math.abs(Math.cos(a));

      cx.strokeStyle = i % 2
        ? "rgba(100,230,255,0.55)"
        : "rgba(190,120,255,0.55)";

      cx.beginPath();
      cx.ellipse(C, C, Math.max(2, rx), R, a, 0, TAU);
      cx.stroke();
    }

    for (let i = -4; i <= 4; i++) {
      const y = i * R / 5;
      const w = Math.sqrt(Math.max(0, R * R - y * y));

      cx.strokeStyle = "rgba(130,190,255,0.42)";
      cx.beginPath();
      cx.ellipse(
        C, C + y, w,
        Math.max(2, 8 + Math.abs(y) * 0.08),
        0, 0, TAU
      );
      cx.stroke();
    }

    glow(C - 15, C - 25, R * 0.55, "100,170,255", 0.38);
    glow(C, C, R * 0.3, "200,190,255", 0.4);

    cx.restore();

    /* Космические орбиты */

    cx.save();
    cx.translate(C, C);
    cx.rotate(-0.12);

    for (let i = 0; i < 3; i++) {
      cx.beginPath();

      cx.ellipse(
        0, 0,
        R * (1.5 + i * 0.13),
        R * (0.19 + i * 0.035),
        0, 0, TAU
      );

      cx.strokeStyle = i === 1
        ? "rgba(100,245,255,0.8)"
        : "rgba(145,125,255,0.55)";

      cx.lineWidth = 1.8;
      cx.shadowColor = "#65eaff";
      cx.shadowBlur = 12;
      cx.stroke();
    }

    cx.restore();
    cx.shadowBlur = 0;
  }

  /* ---------- OBSIDIAN RED ---------- */

  function drawRed() {
    cx.save();

    cx.beginPath();
    cx.arc(C, C, R, 0, TAU);
    cx.clip();

    const bg = cx.createRadialGradient(
      C, C, 2, C, C, R
    );

    bg.addColorStop(0, "#ff563d");
    bg.addColorStop(0.12, "#781322");
    bg.addColorStop(0.55, "#230811");
    bg.addColorStop(1, "#050105");

    cx.fillStyle = bg;
    cx.fillRect(0, 0, U, U);

    glow(C, C, R, "255,30,20", 0.35);

    const seed = Math.floor(t * 4);

    cx.lineCap = "round";
    cx.shadowColor = "#ff3525";
    cx.shadowBlur = 18;

    /* Разветвлённые молнии */

    for (let i = 0; i < 11; i++) {
      const a = i * TAU / 11 + Math.sin(t * 0.4) * 0.12;

      cx.lineWidth = 2.5;
      cx.strokeStyle = "rgba(255,95,65,0.95)";

      lightning(
        C, C, a,
        R * (0.85 + hash(seed + i) * 0.3),
        0,
        seed * 17 + i * 31
      );
    }

    glow(C, C, 48, "255,230,190", 1);
    glow(C, C, 22, "255,255,245", 1);

    cx.restore();

    /* Импульсные кольца */

    cx.save();

    for (let i = 0; i < 3; i++) {
      const p = ((t * 0.22 + i / 3) % 1);
      const radius = R + 12 + p * 65;

      cx.globalAlpha = (1 - p) * 0.7;
      cx.strokeStyle = "#ff3b28";
      cx.lineWidth = 2;
      cx.shadowColor = "#ff271a";
      cx.shadowBlur = 16;

      cx.beginPath();
      cx.arc(C, C, radius, 0, TAU);
      cx.stroke();
    }

    cx.restore();
    cx.shadowBlur = 0;
  }

  /* ---------- ANIME ---------- */

  function drawAnime() {
    cx.save();

    cx.beginPath();
    cx.arc(C, C, R, 0, TAU);
    cx.clip();

    const bg = cx.createRadialGradient(
      C - 25, C - 35, 3, C, C, R
    );

    bg.addColorStop(0, "#ffffff");
    bg.addColorStop(0.12, "#f9baff");
    bg.addColorStop(0.35, "#a82bce");
    bg.addColorStop(0.72, "#38104f");
    bg.addColorStop(1, "#080313");

    cx.fillStyle = bg;
    cx.fillRect(0, 0, U, U);

    glow(C, C, R, "255,65,235", 0.5);
    glow(C - 25, C - 30, R * 0.65, "255,160,255", 0.5);

    /* Магические спирали */

    cx.lineWidth = 1.3;
    cx.shadowColor = "#ff8aff";
    cx.shadowBlur = 12;

    for (let j = 0; j < 7; j++) {
      cx.beginPath();

      for (let i = 0; i <= 180; i++) {
        const a = i / 180 * TAU * 2.5;
        const radius = 15 + i * 0.48;

        const x = C + Math.cos(
          a + t * (0.7 + j * 0.08) + j
        ) * radius;

        const y = C + Math.sin(
          a * 1.15 + t * (0.6 + j * 0.05)
        ) * radius * 0.68;

        if (i === 0) cx.moveTo(x, y);
        else cx.lineTo(x, y);
      }

      cx.strokeStyle = j % 2
        ? "rgba(255,190,255,0.5)"
        : "rgba(140,100,255,0.5)";

      cx.stroke();
    }

    glow(C, C, 55, "255,225,255", 1);
    glow(C, C, 23, "255,255,255", 1);

    cx.restore();

    /* Волнистая оболочка */

    cx.save();

    for (let j = 0; j < 3; j++) {
      cx.beginPath();

      for (let i = 0; i <= 240; i++) {
        const a = i / 240 * TAU;

        const radius = R + 13 + j * 7 +
          Math.sin(a * 6 + t * 2 + j) * 5 +
          Math.sin(a * 3 - t) * 3;

        const x = C + Math.cos(a) * radius;
        const y = C + Math.sin(a) * radius;

        if (i === 0) cx.moveTo(x, y);
        else cx.lineTo(x, y);
      }

      cx.closePath();

      cx.strokeStyle = j === 0
        ? "#ff91ed"
        : "rgba(225,110,255,0.6)";

      cx.lineWidth = 2;
      cx.shadowColor = "#ff66ed";
      cx.shadowBlur = 18;
      cx.stroke();
    }

    cx.restore();

    /* Лепестки */

    while (petals.length < 48) {
      petals.push({
        x: Math.random() * U,
        y: Math.random() * U,
        vx: (Math.random() - 0.5) * 0.7,
        vy: 0.5 + Math.random() * 1.1,
        r: Math.random() * 6,
        size: 4 + Math.random() * 5,
        color: Math.random() > 0.5
          ? "#ff9be8"
          : "#ffd4f5"
      });
    }

    cx.save();

    petals.forEach(p => {
      p.x += p.vx + Math.sin(t + p.r) * 0.4;
      p.y += p.vy;
      p.r += 0.035;

      if (p.y > U + 15) {
        p.y = -15;
        p.x = Math.random() * U;
      }

      if (p.x > U + 15) p.x = -15;
      if (p.x < -15) p.x = U + 15;

      cx.save();
      cx.translate(p.x, p.y);
      cx.rotate(p.r);
      cx.globalAlpha = 0.85;
      cx.fillStyle = p.color;

      cx.beginPath();
      cx.ellipse(0, 0, p.size * 1.6, p.size, 0, 0, TAU);
      cx.fill();

      cx.restore();
    });

    cx.restore();
  }

  /* ---------- MAIN GRAPHICS ---------- */

  function drawFx(theme, pal) {
    cx.clearRect(0, 0, U, U);

    if (theme === "cosmic") {
      drawCosmic();
    } else if (theme === "obsidian-red") {
      drawRed();
    } else {
      drawAnime();
    }

    cx.save();

    cx.beginPath();
    cx.arc(C, C, R, 0, TAU);

    cx.strokeStyle = `rgba(${pal[0]},0.8)`;
    cx.lineWidth = 2;
    cx.shadowColor = `rgb(${pal[0]})`;
    cx.shadowBlur = 20 + amp * 18;
    cx.stroke();

    cx.restore();
  }

  function draw() {
    cx.setTransform(
      cv.width / U, 0,
      0, cv.height / U,
      0, 0
    );

    const theme = document.body.dataset.theme || "anime";
    const pal = PAL[theme] || PAL.anime;

    drawFx(theme, pal);
  }

  function frame() {
    if (!isOpen) {
      raf = 0;
      return;
    }

    t += 0.03;

    const noise = 0.6 +
      0.4 * Math.abs(Math.sin(t * 2.3) * Math.cos(t * 1.1));

    amp += (target() * noise - amp) * 0.1;

    draw();

    raf = requestAnimationFrame(frame);
  }

  /* ---------- SPEECH RECOGNITION ---------- */

  function listen() {
    if (!isOpen || muted || busy) return;

    if (!SR) {
      say("Голосовой ввод не поддерживается браузером");
      closeVoice();
      return;
    }

    try {
      rec = new SR();

      rec.lang = "ru-RU";
      rec.interimResults = false;
      rec.continuous = false;

      rec.onresult = e => {
        const text = e.results[0][0].transcript;
        handle(text);
      };

      rec.onerror = e => {
        if (
          e.error === "not-allowed" ||
          e.error === "service-not-allowed"
        ) {
          say("Разрешите доступ к микрофону");
          closeVoice();
        }
      };

      rec.onend = () => {
        rec = null;

        if (isOpen && !muted && !busy) {
          setTimeout(listen, 350);
        }
      };

      rec.start();

      setState(
        "listen",
        "Слушаю вас…",
        "Говорите, я отвечу"
      );

    } catch (err) {
      console.error("FLAMI Voice:", err);
    }
  }

  /* ---------- SEND MESSAGE ---------- */

  async function handle(text) {
    if (busy || !text.trim()) return;

    busy = true;

    setState("think", "Думаю…", text);

    try {
      if (typeof sendMessage !== "function") {
        throw new Error("sendMessage не найдена");
      }

      const chatBefore = typeof activeChat === "function"
        ? activeChat()
        : null;

      const before = chatBefore
        ? chatBefore.messages.length
        : 0;

      await sendMessage(text);

      if (!isOpen) return;

      const chat = typeof activeChat === "function"
        ? activeChat()
        : null;

      if (!chat) {
        busy = false;
        listen();
        return;
      }

      const messages = chat.messages;
      const last = messages[messages.length - 1];

      if (
        messages.length > before &&
        last &&
        last.role === "assistant"
      ) {
        speak(last.text);
      } else {
        busy = false;
        listen();
      }

    } catch (err) {
      console.error("FLAMI Voice error:", err);

      busy = false;
      setState(
        "listen",
        "Не удалось отправить",
        "Попробуйте ещё раз"
      );

      if (isOpen) listen();
    }
  }

  /* ---------- TEXT TO SPEECH ---------- */

  function speak(text) {
    if (!("speechSynthesis" in window)) {
      busy = false;
      listen();
      return;
    }

    speechSynthesis.cancel();

    const clean = String(text || "")
      .replace(/[*_`#]/g, "");

    const u = new SpeechSynthesisUtterance(clean);

    u.lang = "ru-RU";
    u.rate = 1;
    u.pitch = 1;

    u.onend = () => {
      busy = false;
      if (isOpen) listen();
    };

    u.onerror = () => {
      busy = false;
      if (isOpen) listen();
    };

    setState("speak", "Отвечаю…", clean);

    speechSynthesis.speak(u);
  }

  /* ---------- OPEN / CLOSE ---------- */

  function openVoice() {
    const nav = document.querySelector(".bottom-nav");

    ov.style.bottom =
      (nav ? nav.offsetHeight : 64) + "px";

    isOpen = true;
    muted = false;
    busy = false;

    $("vMute").classList.remove("off");

    ov.hidden = false;

    if (!raf) {
      raf = requestAnimationFrame(frame);
    }

    listen();
  }

  function closeVoice() {
    isOpen = false;
    muted = false;
    busy = false;

    if (rec) {
      rec.onend = null;

      try {
        rec.abort();
      } catch (e) {}

      rec = null;
    }

    if ("speechSynthesis" in window) {
      speechSynthesis.cancel();
    }

    ov.hidden = true;
  }

  /* ---------- BUTTONS ---------- */

  document.addEventListener("click", e => {
    const btn = e.target.closest('[data-action="voice"]');

    if (!btn) return;

    e.stopImmediatePropagation();
    e.preventDefault();

    openVoice();
  }, true);

  $("vBack").onclick = closeVoice;
  $("vEnd").onclick = closeVoice;

  $("vStop").onclick = () => {
    if ("speechSynthesis" in window) {
      speechSynthesis.cancel();
    }

    if (busy && ov.dataset.state === "speak") {
      busy = false;
      listen();
    }
  };

  $("vMute").onclick = () => {
    muted = !muted;

    $("vMute").classList.toggle("off", muted);

    if (muted) {
      if (rec) {
        rec.onend = null;

        try {
          rec.abort();
        } catch (e) {}

        rec = null;
      }

      setState(
        "mute",
        "Микрофон выключен",
        "Нажмите на микрофон, чтобы включить"
      );

    } else {
      listen();
    }
  };

})();
      
