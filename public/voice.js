/* FLAMI AI — голосовой режим (версия 2, по макету). Подключается после app.js и home.js */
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
    '<div class="v-stage"><canvas id="vCanvas" width="680" height="680"></canvas><div class="v-orb"></div></div>' +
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
  const cv = $("vCanvas"), cx = cv.getContext("2d"), S = 340;
  cx.scale(2, 2);
  let t = 0, amp = 0, petals = [];

  function target() {
    const s = ov.dataset.state;
    return s === "listen" ? 0.55 : s === "speak" ? 0.9 : s === "think" ? 0.25 : 0.05;
  }

  function draw() {
    cx.clearRect(0, 0, S, S);
    const theme = document.body.dataset.theme;
    const c = S / 2;
    if (theme === "obsidian-red") {
      cx.strokeStyle = "#ff4a3d";
      for (let k = 0; k < 3; k++) {
        const p = ((t * 22 + k * 30) % 90) / 90;
        cx.globalAlpha = (1 - p) * 0.55 * (0.3 + amp);
        cx.lineWidth = 2;
        cx.beginPath(); cx.arc(c, c, 118 + p * 52, 0, 6.2832); cx.stroke();
      }
    } else if (theme === "cosmic") {
      cx.strokeStyle = "#cfd8ff";
      cx.lineWidth = 1.5;
      for (let k = 0; k < 3; k++) {
        cx.globalAlpha = 0.9 - k * 0.28;
        cx.beginPath();
        for (let x = 55; x <= 285; x += 2) {
          const env = Math.exp(-Math.pow((x - c) / 62, 2));
          const y = c + Math.sin(x * (0.085 + k * 0.02) + t * (3 + k)) * amp * 62 * env;
          x === 55 ? cx.moveTo(x, y) : cx.lineTo(x, y);
        }
        cx.stroke();
      }
    } else {
      cx.strokeStyle = "#ff7be0";
      cx.lineWidth = 2;
      cx.lineCap = "round";
      cx.globalAlpha = 0.85;
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * 6.2832;
        const len = 3 + amp * 24 * (0.5 + 0.5 * Math.sin(i * 0.7 + t * 3) * Math.sin(i * 0.23 - t));
        cx.beginPath();
        cx.moveTo(c + Math.cos(a) * 122, c + Math.sin(a) * 122);
        cx.lineTo(c + Math.cos(a) * (122 + Math.abs(len)), c + Math.sin(a) * (122 + Math.abs(len)));
        cx.stroke();
      }
      while (petals.length < 26) {
        petals.push({ x: Math.random() * S, y: -10 - Math.random() * S, vy: 0.4 + Math.random() * 0.7,
          vx: (Math.random() - 0.5) * 0.4, r: Math.random() * 6, s: 2 + Math.random() * 2.5 });
      }
      cx.fillStyle = "#ff9be8";
      petals.forEach((p) => {
        p.y += p.vy; p.x += p.vx + Math.sin(t + p.r) * 0.3; p.r += 0.03;
        if (p.y > S + 10) { p.y = -10; p.x = Math.random() * S; }
        cx.globalAlpha = 0.75;
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r);
        cx.beginPath(); cx.ellipse(0, 0, p.s * 1.6, p.s, 0, 0, 6.2832); cx.fill();
        cx.restore();
      });
    }
    cx.globalAlpha = 1;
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
      
