(() => {
  "use strict";
  const hero = document.querySelector(".pet-hero");
  const image = hero?.querySelector("img");
  const canvas = hero?.querySelector("canvas");
  if (!hero || !image || !canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const load = (src) => new Promise((resolve, reject) => {
    const asset = new Image();
    asset.onload = () => resolve(asset);
    asset.onerror = reject;
    asset.src = src;
  });
  let assets, baseReady = false, loading = false, frameRequest = 0, visible = true, lastFrame = "";
  const eye = { x:293, y:320, w:292, h:150 };
  const hand = { x:228, y:489, w:380, h:154 };

  function patch(atlas, rect, col, row) {
    ctx.clearRect(rect.x, rect.y, rect.w, rect.h);
    ctx.drawImage(atlas, col*rect.w, row*rect.h, rect.w, rect.h,
      rect.x, rect.y, rect.w, rect.h);
  }
  function drawBase(time) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    window.MascotHover?.draw(ctx,time);
  }
  function render(time) {
    frameRequest = 0;
    if (motion.matches) { sync(); return; }
    if (!assets || document.hidden || !visible) return;
    const typing = Math.floor((time % 1680) / 35) % 48;
    const glance = Math.floor(time / 780) % 6;
    const gaze = [0, 1, 2, 1, 0, 1][glance];
    const blinkTime = time % 5200;
    const blink = blinkTime > 4800 && blinkTime < 5060
      ? Math.min(4, Math.floor(5 * (1 - Math.abs(blinkTime-4930)/130))) : 0;
    const key = [typing, gaze, blink].join(",");
    if (key !== lastFrame) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      patch(assets.eyes, eye, gaze, blink);
      patch(assets.hand, hand, typing % 8, Math.floor(typing / 8));
      window.MascotHover?.draw(ctx,time);
      lastFrame = key;
    }
    frameRequest = requestAnimationFrame(render);
  }
  function sync() {
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
    if (!baseReady) {
      hero.classList.remove("is-animated");
      canvas.hidden = true;
      return;
    }
    canvas.hidden = false;
    hero.classList.add("is-animated");
    if (!assets || motion.matches) {
      hero.dataset.motion = "still";
      drawBase(0);
      lastFrame = "";
      if (!motion.matches && !assets && !loading) initialize();
      return;
    }
    hero.dataset.motion = "animated";
    if (!visible || document.hidden) return;
    frameRequest = requestAnimationFrame(render);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(hero);
  }
  motion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  function initialize() {
    loading = true;
    Promise.all([
      load("assets/mascot-eyes.webp"),
      load("assets/mascot-hand.webp"),
      image.decode()
    ]).then(([eyes, handAtlas]) => {
      assets = { eyes, hand: handAtlas };
      sync();
    }).catch(() => {
      // The original image remains visible if an animation asset cannot load.
    });
  }
  image.decode().then(() => { baseReady = true; sync(); }).catch(() => {});
  sync();
})();
