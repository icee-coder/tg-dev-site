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
    if (!visible || !ready || compact.matches || document.hidden) return;
    const p = panel.getBoundingClientRect(), s = space.getBoundingClientRect();
    const size = Math.min(80, s.width - 6);
    if (size < 45) return;
    const x = s.left - p.left + (s.width - size) / 2;
    const y = s.top - p.top + (s.height - size * .899) / 2;
    const pose = (dy, angle = 0) => `translate3d(${x}px,${y + dy}px,0) rotate(${angle}deg)`;
    scene.style.setProperty("--scene-pet-size", size + "px");
    scene.classList.add("is-visible");
    pet.style.transform = pose(0);
    if (motion.matches || !pet.animate) return;
    animations.push(pet.animate([
      { transform: pose(-y-size, -12), opacity: 0 },
      { transform: pose(-y-size*.8, -8), opacity: 1, offset: .12 },
      { transform: pose(0, 4), offset: .48 },
      { transform: pose(-5, -3), offset: .60 },
      { transform: pose(0), offset: .72 },
      { transform: pose(0, 7), offset: .86 },
      { transform: pose(0) }
    ], { duration: 1400, easing: "ease-in-out", fill: "forwards" }));
    animations.push(actions.animate([
      { opacity: 1 }, { opacity: .8, offset: .5 }, { opacity: 1 }
    ], { duration: 450, delay: 1050, easing: "ease-in-out" }));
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
      const next = entry.isIntersecting && entry.intersectionRatio >= .25;
      if (next === visible) return;
      visible = next; if (visible) play(); else reset();
    }, { threshold: [0, .25] }).observe(panel);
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
