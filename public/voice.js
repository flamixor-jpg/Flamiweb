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

  function bolt(x, y, ang, len, d, seed) {
    const pts = [];
    cx.beginPath(); cx.moveTo(x, y);
    let px = x, py = y;
    for (let i = 1; i <= 7; i++) {
      ang += (hash(seed + i * 3.1 + d * 17) - 0.5) * 0.9;
      px += Math.cos(ang) * len / 7; py += Math.sin(ang) * len / 7;
      if (Math.hypot(px - C, py - C) > R * 0.97) break;
      cx.lineTo(px, py);
      pts.push([px, py, ang, i]);
    }
    cx.stroke();
    if (d < 2) {
      pts.forEach((q) => {
        if (hash(seed + q[3] * 5.7 + d) > 0.66) {
          const sg = hash(seed + q[3]) > 0.5 ? 0.8 : -0.8;
          cx.lineWidth = d === 0 ? 1.3 : 0.8;
          bolt(q[0], q[1], q[2] + sg, len * 0.5, d + 1, seed * 1.7 + q[3]);
        }
      });
    }
  }

  function drawFx(theme, pal) {
    const sp = 0.6 + amp * 1.6;
    cx.save();
    cx.beginPath(); cx.arc(C, C, R, 0, TAU); cx.clip();
    cx.fillStyle = "#05030a"; cx.fillRect(0, 0, U, U);
    cx.globalCompositeOperation = "lighter";
    cx.lineCap = "round";

    if (theme === "obsidian-red") {
      const g = cx.createRadialGradient(C, C, 0, C, C, R);
      g.addColorStop(0, "rgba(130,10,22,0.6)"); g.addColorStop(1, "rgba(12,2,6,1)");
      cx.fillStyle = g; cx.fillRect(0, 0, U, U);
      const seed = Math.floor(t * 8), n = 7 + Math.round(amp * 6);
      cx.shadowColor = "#ff2a2a"; cx.shadowBlur = 10;
      for (let k = 0; k < n; k++) {
        cx.lineWidth = 2.2;
        cx.strokeStyle = "rgba(255," + Math.round(70 + hash(seed + k) * 90) + ",70," + (0.55 + amp * 0.4) + ")";
        bolt(C, C, (k / n) * TAU + hash(seed + k) * 0.5, R * 0.98, 0, seed * 13 + k);
      }
      cx.shadowBlur = 0;
      blob(C, C, R * 0.3, "255,200,170", 0.9);
    } else if (theme === "cosmic") {
      const g = cx.createRadialGradient(C, C, 0, C, C, R);
      g.addColorStop(0, "rgba(40,70,140,0.55)"); g.addColorStop(1, "rgba(10,8,30,1)");
      cx.fillStyle = g; cx.fillRect(0, 0, U, U);
      blob(C, C, R * 0.55, "110,170,255", 0.22);
      cx.lineWidth = 1;
      const rr = R * 0.9 * (0.94 + amp * 0.12);
      for (let k = 0; k < 30; k++) {
        const f = k / 30;
        cx.strokeStyle = k % 2 ? "rgba(90,230,235,0.5)" : "rgba(190,115,255,0.5)";
        cx.beginPath();
        cx.ellipse(C, C, rr, rr * Math.abs(Math.cos(f * Math.PI + t * 0.5)) + 2, f * Math.PI + t * 0.25, 0, TAU);
        cx.stroke();
      }
    } else {
      const g = cx.createRadialGradient(C, C, 0, C, C, R);
      g.addColorStop(0, "rgba(120,30,140,0.55)"); g.addColorStop(1, "rgba(14,4,22,1)");
      cx.fillStyle = g; cx.fillRect(0, 0, U, U);
      for (let i = 0; i < 6; i++) {
        const a = t * sp * (0.5 + i * 0.13) + i * 1.7, rad = R * 0.4 * (0.6 + 0.4 * Math.sin(t * 0.7 + i));
        blob(C + Math.cos(a) * rad, C + Math.sin(a * 1.1) * rad, R * 0.6, pal[i % 3], 0.45 + amp * 0.3);
      }
      cx.lineWidth = 1.1;
      for (let k = 0; k < 26; k++) {
        const base = (k / 26) * TAU;
        cx.strokeStyle = "rgba(255,225,250," + (0.3 + amp * 0.4) + ")";
        cx.beginPath();
        for (let r = 2; r <= R; r += 4) {
          const a = base + Math.sin(r * 0.05 + t * sp + k) * 0.55;
          const x = C + Math.cos(a) * r, y = C + Math.sin(a) * r;
          r === 2 ? cx.moveTo(x, y) : cx.lineTo(x, y);
        }
        cx.stroke();
      }
      blob(C, C, R * 0.42, "255,240,255", 0.95);
    }

    cx.globalCompositeOperation = "source-over";
    const v = cx.createRadialGradient(C, C, R * 0.55, C, C, R);
    v.addColorStop(0, "rgba(5,3,10,0)"); v.addColorStop(1, "rgba(5,3,10,0.7)");
    cx.fillStyle = v; cx.fillRect(0, 0, U, U);
    const h = cx.createRadialGradient(C - R * 0.38, C - R * 0.42, 0, C - R * 0.38, C - R * 0.42, R * 0.55);
    h.addColorStop(0, "rgba(255,255,255,0.32)"); h.addColorStop(1, "rgba(255,255,255,0)");
    cx.fillStyle = h; cx.fillRect(0, 0, U, U);
    cx.restore();

    cx.strokeStyle = "rgba(" + pal[0] + ",0.65)"; cx.lineWidth = 2;
    cx.shadowColor = "rgba(" + pal[0] + ",1)"; cx.shadowBlur = 16;
    cx.beginPath(); cx.arc(C, C, R, 0, TAU); cx.stroke();
    cx.shadowBlur = 0;

    if (theme === "obsidian-red") {
      cx.strokeStyle = "rgb(" + pal[0] + ")"; cx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        const p = ((t * 22 + k * 30) % 90) / 90;
        cx.globalAlpha = (1 - p) * 0.55 * (0.3 + amp);
        cx.beginPath(); cx.arc(C, C, R + 4 + p * 70, 0, TAU); cx.stroke();
      }
    } else if (theme === "cosmic") {
      cx.lineWidth = 1.2; cx.strokeStyle = "rgba(120,235,240,0.65)";
      cx.shadowColor = "#6ee7f0"; cx.shadowBlur = 8;
      [[-0.14, 0.2], [0.1, 0.26], [-0.02, 0.15]].forEach((o, k) => {
        cx.save(); cx.translate(C, C); cx.rotate(o[0]);
        cx.globalAlpha = 0.8 - k * 0.2;
        cx.beginPath(); cx.ellipse(0, 0, R * (1.5 + k * 0.1), R * o[1], 0, 0, TAU); cx.stroke();
        cx.restore();
      });
      cx.shadowBlur = 0;
    } else {
      cx.strokeStyle = "#ff8fe6"; cx.lineWidth = 1.8; cx.globalAlpha = 0.95;
      cx.shadowColor = "#ff7be0"; cx.shadowBlur = 10;
      for (let j = 0; j < 2; j++) {
        cx.beginPath();
        for (let i = 0; i <= 200; i++) {
          const a = (i / 200) * TAU;
          const r = R + 14 + j * 6 + amp * 24 * Math.abs(Math.sin(a * 6 + t * 3 + j) * Math.sin(a * 2.3 - t * 1.4));
          const x = C + Math.cos(a) * r, y = C + Math.sin(a) * r;
          i === 0 ? cx.moveTo(x, y) : cx.lineTo(x, y);
        }
        cx.closePath(); cx.stroke();
      }
      cx.shadowBlur = 0;
      while (petals.length < 60) {
        petals.push({ x: Math.random() * U, y: Math.random() * U, vy: 0.5 + Math.random() * 1.1,
          vx: (Math.random() - 0.5) * 0.6, r: Math.random() * 6, s: 4 + Math.random() * 5,
          c: Math.random() > 0.5 ? "#ff9be8" : "#ffd3f3" });
      }
      petals.forEach((q) => {
        q.y += q.vy; q.x += q.vx + Math.sin(t + q.r) * 0.5; q.r += 0.035;
        if (q.y > U + 12) { q.y = -12; q.x = Math.random() * U; }
        cx.globalAlpha = 0.85; cx.fillStyle = q.c;
        cx.save(); cx.translate(q.x, q.y); cx.rotate(q.r);
        cx.beginPath(); cx.ellipse(0, 0, q.s * 1.7, q.s, 0, 0, TAU); cx.fill();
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
    drawFx(theme, pal);
  }

  function frame() {
    if (!isOpen) { raf = 0; return; }
    t += 0.03;
    const noise = 0.6 + 0.4 * Math.abs(Math.sin(t * 2.3) * Math.cos(t * 1.1));
    amp += (target() * noise - amp) * 0.1;
    window.flamiAmp = amp;
    if (!(window.flamiGL && window.flamiGL.on)) draw();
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

/* Подключаем WebGL-сферу (если не заработает, остаётся 2D-версия) */
(function () {
  const s = document.createElement("script");
  s.src = "/voice-gl.js";
  document.body.appendChild(s);
})();
    
