(() => {
  "use strict";
  const dialog = document.getElementById("inquiry");
  const form = document.getElementById("inquiry-form");
  const openInquiry = document.getElementById("open-inquiry");
  openInquiry?.addEventListener("click", () => dialog.showModal());
  dialog?.querySelector(".dialog-close")?.addEventListener("click", () => dialog.close());
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    }
  });
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const message = form.elements.message.value.trim();
    const contact = form.elements.contact.value.trim();
    if (!message || !contact) return;
    const draft = `Здравствуйте! Хочу обратиться по услуге.\n\nВопрос: ${message}\nКонтакт для ответа: ${contact}`;
    const url = `https://t.me/iceecoder?text=${encodeURIComponent(draft)}`;
    const status = document.getElementById("inquiry-status");
    status.replaceChildren();
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Открыть готовое сообщение в Telegram ↗";
    link.className = "text-link";
    status.append("Сообщение готово. Отправьте его в Telegram. ", link);
    link.click();
  });
  document.querySelectorAll("[data-case]").forEach((link) => {
    const name = link.dataset.case;
    const draft = `Здравствуйте! Хочу обсудить задачу по примеру «${name}». `;
    link.href = `https://t.me/iceecoder?text=${encodeURIComponent(draft)}`;
  });

  const query = new URLSearchParams(window.location.search);
  const attribution = Object.fromEntries(
    ["utm_source", "utm_medium", "utm_campaign"].map((key) => [key, (query.get(key) || "").slice(0, 100)])
  );
  // A local event lets a future analytics integration subscribe without collecting message text.
  document.querySelectorAll("[data-case], [data-contact], #portfolio details, #portfolio a:not([data-case])").forEach((element) => {
    const event = element.tagName === "DETAILS" ? "toggle" : "click";
    element.addEventListener(event, () => {
      if (event === "toggle" && !element.open) return;
      const card = element.closest("article");
      window.dispatchEvent(new CustomEvent("portfolio:interaction", {
        detail: { action: event === "toggle" ? "open_case" : "click", caseId: card?.id || null, placement: element.dataset.contact || null, attribution }
      }));
    });
  });

  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const value = button.dataset.copy;
      const status = button.closest(".card-content")?.querySelector(".copy-status");
      let copied = false;
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(value);
          copied = true;
        }
      } catch { /* Try the selection fallback below. */ }
      if (!copied) {
        const field = document.createElement("textarea");
        field.value = value;
        field.style.cssText = "position:fixed;left:-9999px;top:0";
        document.body.append(field);
        field.select();
        try { copied = document.execCommand("copy"); } catch { /* Manual copy remains available. */ }
        field.remove();
        button.focus();
      }
      if (status) status.textContent = copied ? "Ник скопирован" : `Скопируйте вручную: ${value}`;
    });
  });
})();
