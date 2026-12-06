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

