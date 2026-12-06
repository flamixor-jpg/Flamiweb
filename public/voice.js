/* FLAMI AI — голосовой режим. Подключается после app.js и home.js */
(function () {
  const $ = (id) => document.getElementById(id);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, isOpen = false, muted = false, busy = false;

  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/voice.css";
  document.head.appendChild(css);

  const bars = Array.from({ length: 41 }, (_, i) => {
    const h = Math.round(8 + 64 * Math.exp(-Math.pow((i - 20) / 9, 2)));
    return '<i style="--i:' + i + ";--h:" + h + 'px"></i>';
  }).join("");

  const ov = document.createElement("div");
  ov.className = "voice-overlay";
  ov.hidden = true;
  ov.innerHTML =
    '<div class="v-top"><button id="vBack" aria-label="Назад">‹</button><b>FLAMI AI</b><span style="width:40px"></span></div>' +
    '<div class="v-pill">🎙 Голосовой чат</div>' +
    '<div class="v-orb">F</div>' +
    '<h2 class="v-title" id="vTitle">Слушаю вас…</h2>' +
    '<p class="v-sub" id="vSub">Говорите, я отвечу</p>' +
    '<div class="v-wave">' + bars + "</div>" +
    '<button class="v-stop" id="vStop" aria-label="Прервать ответ"><i></i></button>' +
    '<div class="v-actions">' +
    '<button id="vMute"><span>🎙</span><b id="vMuteText">Выключить микрофон</b></button>' +
    '<button class="v-end" id="vEnd"><span>📞</span><b>Завершить чат</b></button></div>';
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
    } catch (err) { /* повторим после следующего события */ }
  }

  async function handle(text) {
    busy = true;
    setState("think", "Думаю…", text);
    const before = (typeof activeChat === "function" && activeChat()) ? activeChat().messages.length : 0;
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
    isOpen = true; muted = false; busy = false;
    $("vMuteText").textContent = "Выключить микрофон";
    ov.hidden = false;
    listen();
  }

  function closeVoice() {
    isOpen = false; muted = false; busy = false;
    if (rec) { rec.onend = null; try { rec.abort(); } catch (e) {} rec = null; }
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    ov.hidden = true;
  }

  // Кнопка «Голосовой режим» на главном экране открывает этот экран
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
    if (muted) {
      if (rec) { rec.onend = null; try { rec.abort(); } catch (e) {} rec = null; }
      $("vMuteText").textContent = "Включить микрофон";
      setState("mute", "Микрофон выключен", "Нажмите «Включить микрофон»");
    } else {
      $("vMuteText").textContent = "Выключить микрофон";
      listen();
    }
  };
})();
      
