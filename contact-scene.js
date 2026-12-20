// Keep the contact scene inside its own space beside the actions.
(() => {
  "use strict";
  const panel = document.querySelector(".contact-panel");
  const scene = panel?.querySelector(".contact-scene");
  const space = panel?.querySelector(".contact-space");
  const pet = scene?.querySelector("canvas");
  const actions = panel?.querySelector(".contact-actions");
  if (!scene || !space || !pet || !actions) return;
  const ctx = pet.getContext("2d");
  if (!ctx) return;
  const compact = matchMedia("(max-width: 760px)");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const image = new Image();
  let visible = false, ready = false, animations = [], resizeTimer = 0;
  function reset() {
    animations.forEach(animation => animation.cancel());
    animations = [];
    scene.classList.remove("is-visible");
  }
  function play() {
    reset();
    if (!visible || !ready || document.hidden) return;
    const p = panel.getBoundingClientRect(), s = space.getBoundingClientRect();
    const size = Math.min(compact.matches ? 56 : 80, s.width - 6);
    if (size < 36) return;
    const button = actions.querySelector("button");
    if (!button) return;
    const b = button.getBoundingClientRect();
    const restX = s.left - p.left + (s.width - size) / 2;
    const restY = s.top - p.top + (s.height - size * .899) / 2;
    const hitX = compact.matches
      ? b.right - p.left - size * .65
      : b.left - p.left + b.width / 2 - size / 2;
    const hitY = b.top - p.top - size * (compact.matches ? .35 : .87);
    const startY = compact.matches
      ? Math.max(panel.firstElementChild.getBoundingClientRect().bottom - p.top + 4, hitY - size * .95)
      : -size - 12;
    const pose = (x, y, angle = 0, squash = 1) =>
      `translate3d(${x}px,${y}px,0) rotate(${angle}deg) scale(1,${squash})`;
    scene.style.setProperty("--scene-pet-size", size + "px");
    scene.classList.add("is-visible");
    pet.style.transform = pose(restX, restY);
    if (motion.matches || !pet.animate) return;
    // The fall accelerates, then the impact sends the pet back to its space.
    animations.push(pet.animate([
      { transform: pose(compact.matches ? restX : hitX-8, startY, -9), opacity: 0 },
      { transform: pose(compact.matches ? restX : hitX-6, startY + (hitY-startY)*.12, -5), opacity: 1, offset: .12, easing: "ease-in" },
      { transform: pose(hitX, hitY, 2), offset: .40 },
      { transform: pose(hitX, hitY+3, 5, .92), offset: .44 },
      { transform: pose(hitX+size*(compact.matches ? .35 : -.35), hitY-size*.32, -20), offset: .59, easing: "ease-out" },
      { transform: pose(restX, restY-5, -12), offset: .82 },
      { transform: pose(restX, restY+2, 4), offset: .92 },
      { transform: pose(restX, restY) }
    ], { duration: 1900, easing: "linear", fill: "forwards" }));
    animations.push(button.animate([
      { transform: "translateY(0) rotate(0)" },
      { transform: "translateY(6px) rotate(5deg)", offset: .28 },
      { transform: "translateY(-3px) rotate(-2deg)", offset: .65 },
      { transform: "translateY(0) rotate(0)" }
    ], { duration: 480, delay: 760, easing: "ease-in-out" }));
  }
  image.onload = () => {
    ctx.clearRect(0, 0, pet.width, pet.height);
    ctx.save(); ctx.scale(pet.width / 1000, pet.height / 899);
    ctx.drawImage(image, 0, 0, 1000, 899);
    window.MascotHover?.draw(ctx, 0);
    ctx.restore(); ready = true; play();
  };
  image.src = document.querySelector(".pet-hero img").src;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      const next = entry.isIntersecting && entry.intersectionRatio >= .65;
      if (next === visible) return;
      visible = next; if (visible) play(); else reset();
    }, { threshold: [0, .65] }).observe(panel);
  } else { visible = true; }
  addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(play, 150);
  });
  motion.addEventListener("change", play);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) reset(); else play();
  });
})();
