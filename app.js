import { validateInquiry } from "./inquiry-worker/validation.js?v=2";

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
  const fields = ["name", "message", "contact"];
  const touched = new Set();
  const readForm = () => Object.fromEntries(fields.map(key => [key, form.elements.namedItem(key).value]));
  const showError = (key, error = "") => {
    const input = form.elements.namedItem(key);
    document.getElementById(`error-${key}`).textContent = error;
    if (error) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  };
  fields.forEach(key => {
    const input = form?.elements.namedItem(key);
    input?.addEventListener("blur", () => {
      touched.add(key);
      showError(key, validateInquiry(readForm()).errors[key]);
    });
    input?.addEventListener("input", () => {
      if (touched.has(key)) showError(key, validateInquiry(readForm()).errors[key]);
      document.getElementById("inquiry-status").textContent = "";
    });
  });
  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = document.getElementById("inquiry-status");
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;
    const data = readForm();
    const { errors } = validateInquiry(data);
    fields.forEach(key => { touched.add(key); showError(key, errors[key]); });
    const firstError = fields.find(key => errors[key]);
    if (firstError) {
      status.textContent = "";
      form.elements.namedItem(firstError).focus();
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
        body: JSON.stringify({ ...data, website: form.elements.website.value }),
        signal: AbortSignal.timeout(15000)
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        if (response.status === 400 && result.errors) {
          fields.forEach(key => showError(key, result.errors[key]));
          const invalid = fields.find(key => result.errors[key]);
          if (invalid) form.elements.namedItem(invalid).focus();
          status.textContent = "Исправьте отмеченные поля.";
          return;
        }
        status.textContent = response.status === 400
          ? "Проверьте заполненные поля и повторите отправку."
          : response.status === 429
            ? "Слишком много попыток. Попробуйте позже или напишите напрямую."
            : "Не удалось подтвердить доставку. Можно написать напрямую в Telegram.";
        return;
      }
      form.reset();
      touched.clear();
      fields.forEach(key => showError(key));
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
