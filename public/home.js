/* FLAMI AI — кнопки главного экрана и нижнее меню. Подключается после app.js */
(function () {
  const $ = (id) => document.getElementById(id);

  function say(text) {
    const el = $("toast");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(say.timer);
    say.timer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // Показываем модель, которую реально использует сервер
  fetch("/api/status")
    .then((r) => r.json())
    .then((d) => { $("modelChip").textContent = d.model ? "Модель: " + d.model : "Модель не определена"; })
    .catch(() => { $("modelChip").textContent = "Сервер недоступен"; });

  // Кнопки функций и скрепка
  document.querySelectorAll("[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.action;
      if (action === "chat") $("messageInput").focus();
      else if (action === "voice") $("voiceButton").click();
      else say((btn.dataset.name || "Функция") + " — скоро появится");
    });
  });

  // Нижнее меню
  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nav = btn.dataset.nav;
      if (nav === "home") {
        const chat = state.chats.find((c) => c.id === state.activeId);
        if (chat && chat.messages.length) $("newChat").click();
        else $("conversation").scrollTop = 0;
      } else if (nav === "history") {
        $("menuButton").click();
      } else if (nav === "settings") {
        $("settingsButton").click();
      } else {
        say("Премиум — скоро появится");
      }
    });
  });
})();

/* ===== Графика v2: свои иконки и фон-частицы ===== */
(function () {
  const P = {
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-5 4 4 3-3 4 4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
    flask: '<path d="M9 3h6M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7.5 15h9"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
    home: '<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>',
    clip: '<path d="M20 11.5l-8 8a5 5 0 0 1-7-7l9-9a3.3 3.3 0 0 1 4.7 4.7l-9 9a1.7 1.7 0 0 1-2.4-2.4l8-8"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'
  };
  const svg = (n) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + P[n] + "</svg>";
  const put = (list, names) => list.forEach((el, i) => { if (el && names[i]) el.innerHTML = svg(names[i]); });

  put([...document.querySelectorAll(".func-btn .ic")], ["chat", "image", "globe", "flask", "folder", "mic"]);
  put([document.querySelector(".premium-card .ic")], ["crown"]);
  put([...document.querySelectorAll(".nav-btn .ni")], ["home", "clock", "crown", "gear"]);
  put([document.getElementById("attachButton"), document.getElementById("voiceButton")], ["clip", "mic"]);
  window.addEventListener("load", () => {
    put([document.getElementById("vEnd"), document.getElementById("vMute")], ["phone", "mic"]);
  });

  /* Фон: лепестки / искры / звёзды в зависимости от темы */
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = document.createElement("canvas");
  cv.id = "fxBg";
  document.body.prepend(cv);
  const c = cv.getContext("2d");
  let W = 0, H = 0, list = [], theme = "";

  function size() {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * d; cv.height = H * d;
    c.setTransform(d, 0, 0, d, 0, 0);
  }
  function make() {
    theme = document.body.dataset.theme || "anime";
    const n = theme === "cosmic" ? 70 : 34;
    list = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H,
      s: Math.random() * 2 + 1, v: Math.random() * 0.6 + 0.2, r: Math.random() * 6, p: Math.random() * 6 }));
  }
  function tick() {
    requestAnimationFrame(tick);
    if (document.hidden || document.querySelector(".voice-overlay:not([hidden])")) return;
    if ((document.body.dataset.theme || "anime") !== theme) make();
    c.clearRect(0, 0, W, H);
    list.forEach((o) => {
      o.p += 0.02;
      if (theme === "cosmic") {
        c.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(o.p * 1.5));
        c.fillStyle = "#bcd0ff";
        c.beginPath(); c.arc(o.x, o.y, o.s * 0.6, 0, 6.28); c.fill();
      } else if (theme === "obsidian-red") {
        o.y -= o.v; o.x += Math.sin(o.p) * 0.3;
        if (o.y < -5) { o.y = H + 5; o.x = Math.random() * W; }
        c.globalAlpha = 0.6; c.fillStyle = "#ff5a3c"; c.shadowColor = "#ff2a2a"; c.shadowBlur = 8;
        c.beginPath(); c.arc(o.x, o.y, o.s * 0.7, 0, 6.28); c.fill(); c.shadowBlur = 0;
      } else {
        o.y += o.v; o.x += Math.sin(o.p) * 0.4; o.r += 0.03;
        if (o.y > H + 8) { o.y = -8; o.x = Math.random() * W; }
        c.globalAlpha = 0.5; c.fillStyle = "#ff9be8";
        c.save(); c.translate(o.x, o.y); c.rotate(o.r);
        c.beginPath(); c.ellipse(0, 0, o.s * 2.2, o.s * 1.2, 0, 0, 6.28); c.fill(); c.restore();
      }
    });
    c.globalAlpha = 1;
  }
  size(); make();
  addEventListener("resize", () => { size(); make(); });
  tick();
})();
