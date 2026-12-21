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
  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = form.elements.message.value.trim();
    const contact = form.elements.contact.value.trim();
    const status = document.getElementById("inquiry-status");
    const button = form.querySelector('[type="submit"]');
    if (!message || !contact) {
      status.textContent = "Заполните вопрос и контакт для ответа.";
      return;
    }
    const endpoint = window.INQUIRY_ENDPOINT;
    if (!endpoint) {
      status.textContent = "Приём заявок ещё не подключён. Напишите мне напрямую в Telegram.";
      return;
    }
    button.disabled = true;
    status.textContent = "Отправляем заявку…";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, contact, website: form.elements.website.value }),
        signal: AbortSignal.timeout(15000)
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        status.textContent = response.status === 400
          ? "Проверьте вопрос и контакт. Укажите @username или email."
          : response.status === 429
            ? "Слишком много попыток. Попробуйте позже или напишите напрямую."
            : "Не удалось подтвердить доставку. Можно написать напрямую в Telegram.";
        return;
      }
      form.reset();
      status.textContent = "Заявка отправлена. Спасибо! Я свяжусь с вами по указанному контакту.";
    } catch {
      status.textContent = "Не удалось подтвердить доставку. Можно написать напрямую в Telegram.";
    } finally {
      button.disabled = false;
    }
  });
  document.querySelectorAll("[data-case]").forEach((link) => {
    const name = link.dataset.case;
    const draft = `Здравствуйте! Хочу заказать услугу по примеру «${name}».`;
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
