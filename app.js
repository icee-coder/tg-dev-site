(() => {
  "use strict";
  const pet = document.querySelector(".pet-hero");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  pet?.addEventListener("click", () => {
    if (reducedMotion.matches) return;
    pet.classList.remove("pet-happy");
    void pet.offsetWidth;
    pet.classList.add("pet-happy");
  });
  pet?.addEventListener("animationend", (event) => {
    if (event.animationName === "pet-hop") pet.classList.remove("pet-happy");
  });
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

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

  const copy = document.getElementById("copy-handle");
  const status = document.getElementById("copy-status");
  copy?.addEventListener("click", async () => {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText("@iceecoder");
      status.textContent = "Ник скопирован";
    } catch {
      status.textContent = "Скопируйте ник вручную: @iceecoder";
    }
  });
})();
