/* FLAMI AI — голосовой режим (версия 3). Подключается после app.js и home.js */
(function () {
  const $ = (id) => document.getElementById(id);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, isOpen = false, muted = false, busy = false, raf = 0;

  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/voice.css";
  document.head.appendChild(css);

  const ov = document.createElement("div");
  ov.className = "voice-overlay";
  ov.hidden = true;
  ov.innerHTML =
    '<div class="v-top"><div class="v-logo"><div class="brand-mark">F</div><div>FLAMI<em>AI</em></div></div>' +
    '<button id="vBack" aria-label="Закрыть">✕</button></div>' +
    '<h2 class="v-title">Голосовой режим</h2>' +
    '<div class="v-stage"><div class="v-orb"></div><canvas id="vCanvas" width="1156" height="1156"></canvas></div>' +
    '<p class="v-status" id="vTitle">Слушаю вас…</p><p class="v-sub" id="vSub">Говорите, я отвечу</p>' +
    '<div class="v-bar">' +
    '<button class="v-end" id="vEnd" aria-label="Завершить чат">📞</button>' +
    '<button class="v-mic" id="vMute" aria-label="Микрофон">🎙</button>' +
    '<button class="v-stop" id="vStop" aria-label="Прервать ответ">✕</button></div>';
  document.body.appendChild(ov);

  function say(text) {
    const el = $("toast");
    el.textContent = text;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 2600);
  }

  function setState(state, title, sub) {
    ov.dataset.state = state;
    $("vTitle").textContent = title;
    $("vSub").textContent = sub;
  }

  /* ---------- Эффекты (имитация, не реагируют на громкость) ---------- */
  const cv = $("vCanvas"), cx = cv.getContext("2d");
  const U = 578, C = U / 2, R = 116, TAU = 6.2832;
  const PAL = {
    anime: ["255,123,224", "170,40,200", "255,235,250"],
    "obsidian-red": ["255,74,46", "255,160,60", "130,10,24"],
    cosmic: ["106,141,255", "176,107,255", "70,50,190"]
  };
  let t = 0, amp = 0, petals = [];

  const hash = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  function target() {
    const s = ov.dataset.state;
    return s === "listen" ? 0.55 : s === "speak" ? 0.9 : s === "think" ? 0.25 : 0.05;
  }
  function blob(x, y, r, rgb, a) {
    const g = cx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(" + rgb + "," + a + ")");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    cx.fillStyle = g;
    cx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function drawOrb(theme, pal) {
    const sp = 0.6 + amp * 1.6;
    cx.save();
    cx.beginPath(); cx.arc(C, C, R, 0, TAU); cx.clip();
    cx.fillStyle = "#05030a"; cx.fillRect(0, 0, U, U);
    cx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 7; i++) {
      const a = t * sp * (0.5 + i * 0.13) + i * 1.7;
      const rad = R * 0.5 * (0.6 + 0.4 * Math.sin(t * 0.7 + i));
      blob(C + Math.cos(a) * rad, C + Math.sin(a * 1.1) * rad, R * (0.6 + 0.15 * Math.sin(t + i)), pal[i % 3], 0.5 + amp * 0.35);
    }
    if (theme !== "cosmic") {
      const red = theme === "obsidian-red", arms = red ? 5 : 3;
      cx.lineCap = "round";
      for (let k = 0; k < arms; k++) {
        cx.beginPath();
        for (let r = 4; r <= R; r += 4) {
          const a = (k / arms) * TAU + r * (red ? 0.045 : 0.03) + t * sp * 0.9;
          const x = C + Math.cos(a) * r, y = C + Math.sin(a) * r;
          r === 4 ? cx.moveTo(x, y) : cx.lineTo(x, y);
        }
        cx.lineWidth = red ? 6 : 2.5;
        cx.strokeStyle = "rgba(" + (red ? pal[1] : pal[2]) + "," + (0.45 + amp * 0.45) + ")";
        cx.shadowColor = "rgba(" + pal[0] + ",1)"; cx.shadowBlur = 14;
        cx.stroke();
      }
      cx.shadowBlur = 0;
    } else {
      const seed = Math.floor(t * 5);
      cx.strokeStyle = "rgba(200,220,255," + (0.5 + amp * 0.5) + ")";
      cx.lineWidth = 1.6; cx.shadowColor = "#8aa4ff"; cx.shadowBlur = 10;
      for (let k = 0; k < 4; k++) {
        const a0 = hash(seed * 7 + k) * TAU;
        cx.beginPath();
        for (let s = 0; s <= 6; s++) {
          const r = R * 1.02 - s * R * 0.13, a = a0 + (hash(seed + k * 9 + s) - 0.5) * 0.5;
          const x = C + Math.cos(a) * r, y = C + Math.sin(a) * r;
          s === 0 ? cx.moveTo(x, y) : cx.lineTo(x, y);
        }
        cx.stroke();
      }
      cx.shadowBlur = 0;
    }
    cx.globalCompositeOperation = "source-over";
    const v = cx.createRadialGradient(C, C, R * 0.5, C, C, R);
    v.addColorStop(0, "rgba(5,3,10,0)"); v.addColorStop(1, "rgba(5,3,10,0.8)");
    cx.fillStyle = v; cx.fillRect(0, 0, U, U);
    const h = cx.createRadialGradient(C - R * 0.35, C - R * 0.4, 0, C - R * 0.35, C - R * 0.4, R * 0.5);
    h.addColorStop(0, "rgba(255,255,255,0.28)"); h.addColorStop(1, "rgba(255,255,255,0)");
    cx.fillStyle = h; cx.fillRect(0, 0, U, U);
    cx.restore();
    cx.strokeStyle = "rgba(" + pal[0] + ",0.6)"; cx.lineWidth = 2;
    cx.shadowColor = "rgba(" + pal[0] + ",1)"; cx.shadowBlur = 16;
    cx.beginPath(); cx.arc(C, C, R, 0, TAU); cx.stroke();
    cx.shadowBlur = 0;
  }

  function drawExtras(theme, pal) {
    if (theme === "obsidian-red") {
      cx.strokeStyle = "rgb(" + pal[0] + ")"; cx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        const p = ((t * 22 + k * 30) % 90) / 90;
        cx.globalAlpha = (1 - p) * 0.55 * (0.3 + amp);
        cx.beginPath(); cx.arc(C, C, R + 4 + p * 70, 0, TAU); cx.stroke();
      }
    } else if (theme === "cosmic") {
      cx.lineCap = "round"; cx.lineWidth = 2;
      cx.shadowColor = "#9db4ff"; cx.shadowBlur = 12;
      for (let k = 0; k < 3; k++) {
        cx.globalAlpha = 0.95 - k * 0.25;
        cx.strokeStyle = k === 0 ? "#ffffff" : "#b9c8ff";
        cx.beginPath();
        const x0 = C - R * 0.92, x1 = C + R * 0.92;
        for (let x = x0; x <= x1; x += 2) {
          const env = Math.exp(-Math.pow((x - C) / (R * 0.5), 2));
          const y = C + Math.sin(x * (0.085 + k * 0.025) + t * (3 + k * 1.2)) * (4 + amp * R * 0.6) * env;
          x === x0 ? cx.moveTo(x, y) : cx.lineTo(x, y);
        }
        cx.stroke();
      }
      cx.shadowBlur = 0;
    } else {
      cx.strokeStyle = "#ff7be0"; cx.lineWidth = 2.5; cx.lineCap = "round";
      cx.globalAlpha = 0.9; cx.shadowColor = "#ff7be0"; cx.shadowBlur = 8;
      for (let i = 0; i < 84; i++) {
        const a = (i / 84) * TAU;
        const len = 3 + amp * 30 * Math.abs(0.5 + 0.5 * Math.sin(i * 0.7 + t * 3) * Math.sin(i * 0.23 - t));
        cx.beginPath();
        cx.moveTo(C + Math.cos(a) * (R + 8), C + Math.sin(a) * (R + 8));
        cx.lineTo(C + Math.cos(a) * (R + 8 + len), C + Math.sin(a) * (R + 8 + len));
        cx.stroke();
      }
      cx.shadowBlur = 0;
      while (petals.length < 60) {
        petals.push({ x: Math.random() * U, y: Math.random() * U, vy: 0.5 + Math.random() * 1.1,
          vx: (Math.random() - 0.5) * 0.6, r: Math.random() * 6, s: 4 + Math.random() * 5,
          c: Math.random() > 0.5 ? "#ff9be8" : "#ffd3f3" });
      }
      petals.forEach((p) => {
        p.y += p.vy; p.x += p.vx + Math.sin(t + p.r) * 0.5; p.r += 0.035;
        if (p.y > U + 12) { p.y = -12; p.x = Math.random() * U; }
        cx.globalAlpha = 0.85; cx.fillStyle = p.c;
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r);
        cx.beginPath(); cx.ellipse(0, 0, p.s * 1.7, p.s, 0, 0, TAU); cx.fill();
        cx.restore();
      });
    }
    cx.globalAlpha = 1;
  }

  function draw() {
    cx.setTransform(1156 / U, 0, 0, 1156 / U, 0, 0);
    cx.clearRect(0, 0, U, U);
    const theme = document.body.dataset.theme || "anime";
    const pal = PAL[theme] || PAL.anime;
    drawOrb(theme, pal);
    drawExtras(theme, pal);
  }

  function frame() {
    if (!isOpen) { raf = 0; return; }
    t += 0.03;
    const noise = 0.6 + 0.4 * Math.abs(Math.sin(t * 2.3) * Math.cos(t * 1.1));
    amp += (target() * noise - amp) * 0.1;
    draw();
    raf = requestAnimationFrame(frame);
  }

  /* ---------- Голосовой диалог ---------- */
  function listen() {
    if (!isOpen || muted || busy) return;
    if (!SR) { say("Голосовой ввод не поддерживается этим браузером"); closeVoice(); return; }
    try {
      rec = new SR();
      rec.lang = "ru-RU";
      rec.interimResults = false;
      rec.onresult = (e) => handle(e.results[0][0].transcript);
      rec.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          say("Нет доступа к микрофону. Разрешите его в настройках браузера.");
          closeVoice();
        }
      };
      rec.onend = () => {
        rec = null;
        if (isOpen && !muted && !busy) setTimeout(listen, 350);
      };
      rec.start();
      setState("listen", "Слушаю вас…", "Говорите, я отвечу");
    } catch (err) { /* повторим позже */ }
  }

  async function handle(text) {
    busy = true;
    setState("think", "Думаю…", text);
    const before = activeChat() ? activeChat().messages.length : 0;
    await sendMessage(text);
    const chat = activeChat();
    const last = chat && chat.messages[chat.messages.length - 1];
    if (isOpen && chat && chat.messages.length === before + 2 && last.role === "assistant") {
      speak(last.text);
    } else {
      busy = false;
      if (isOpen) listen();
    }
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) { busy = false; listen(); return; }
    speechSynthesis.cancel();
    const clean = text.replace(/[*_`#]/g, "");
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = "ru-RU";
    u.onend = u.onerror = () => { busy = false; if (isOpen) listen(); };
    setState("speak", "Отвечаю…", clean);
    speechSynthesis.speak(u);
  }

  function openVoice() {
    const nav = document.querySelector(".bottom-nav");
    ov.style.bottom = (nav ? nav.offsetHeight : 64) + "px";
    isOpen = true; muted = false; busy = false;
    $("vMute").classList.remove("off");
    ov.hidden = false;
    if (!raf) raf = requestAnimationFrame(frame);
    listen();
  }

  function closeVoice() {
    isOpen = false; muted = false; busy = false;
    if (rec) { rec.onend = null; try { rec.abort(); } catch (e) {} rec = null; }
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    ov.hidden = true;
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest('[data-action="voice"]');
    if (!btn) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    openVoice();
  }, true);

  $("vBack").onclick = closeVoice;
  $("vEnd").onclick = closeVoice;

  $("vStop").onclick = () => {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    if (busy && ov.dataset.state === "speak") { busy = false; listen(); }
  };

  $("vMute").onclick = () => {
    muted = !muted;
    $("vMute").classList.toggle("off", muted);
    if (muted) {
      if (rec) { rec.onend = null; try { rec.abort(); } catch (e) {} rec = null; }
      setState("mute", "Микрофон выключен", "Нажмите на кнопку микрофона, чтобы включить");
    } else {
      listen();
    }
  };
})();
