(() => {
  "use strict";
  const canvas = document.getElementById("mesh");
  const art = document.getElementById("artwork");
  const hero = document.querySelector(".hero");
  if (!canvas || !art || !hero) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const TAU = Math.PI * 2;
  const rings = 180;
  const sides = 14;
  const vertices = [];
  const normalize = (v) => {
    const n = Math.hypot(...v) || 1;
    return v.map((x) => x / n);
  };
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const center = (t) => {
    const r = 2.02 + .67 * Math.cos(3*t);
    return [r * Math.cos(2*t), r * Math.sin(2*t), .67 * Math.sin(3*t)];
  };
  for (let i = 0; i < rings; i++) {
    const t = TAU * i / rings;
    const c = center(t);
    const a = center(t - .001), b = center(t + .001);
    const tangent = normalize(b.map((v, j) => v - a[j]));
    const normal = normalize(cross(tangent, [0, 0, 1]));
    const binormal = normalize(cross(tangent, normal));
    for (let j = 0; j < sides; j++) {
      const u = TAU * j / sides;
      const radius = .32 + .035 * Math.sin(6*t);
      vertices.push(c.map((v, k) => v + radius * (Math.cos(u)*normal[k] + Math.sin(u)*binormal[k])));
    }
  }
  let width = 0, height = 0, visible = true, frame = 0, last = 0, clock = 0;
  let targetX = 0, targetY = 0, mouseX = 0, mouseY = 0, scroll = 0;
  const projected = new Array(vertices.length);
  const buckets = Array.from({ length: 8 }, () => []);
  const colors = [
    "rgba(112,81,195,.24)", "rgba(130,94,224,.32)", "rgba(148,111,246,.43)",
    "rgba(164,128,255,.54)", "rgba(181,151,255,.65)", "rgba(194,177,255,.76)",
    "rgba(177,190,255,.84)", "rgba(137,220,246,.91)"
  ];
  function resize() {
    const rect = art.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.7);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduced.matches) draw();
  }
  function draw() {
    if (!width || !height) return;
    mouseX += (targetX - mouseX) * .075;
    mouseY += (targetY - mouseY) * .075;
    const rx = .68 + mouseY * .33 + scroll * .6;
    const ry = -.36 + clock * .17 + mouseX * .38;
    const rz = -.54 + clock * .045 + scroll * .28;
    const sx = Math.sin(rx), cx = Math.cos(rx), sy = Math.sin(ry), cy = Math.cos(ry);
    const sz = Math.sin(rz), cz = Math.cos(rz);
    const scale = Math.min(width / 7.05, height / 6.35);
    const centerX = width * .51, centerY = height * .49;
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < vertices.length; i++) {
      const [x, y, z] = vertices[i];
      const y1 = y*cx - z*sx, z1 = y*sx + z*cx;
      const x2 = x*cy + z1*sy, z2 = -x*sy + z1*cy;
      const x3 = x2*cz - y1*sz, y3 = x2*sz + y1*cz;
      const perspective = 8 / (8 - z2);
      projected[i] = [centerX + x3*scale*perspective, centerY + y3*scale*perspective, z2];
    }
    for (const bucket of buckets) bucket.length = 0;
    const edge = (a, b, bias) => {
      const p = projected[a], q = projected[b];
      const depth = (p[2] + q[2]) * .5;
      const level = Math.max(0, Math.min(7, Math.floor((depth + 2.8) * 1.22 + bias)));
      buckets[level].push(a, b);
    };
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < sides; j++) {
        const a = i*sides+j;
        edge(a, ((i+1)%rings)*sides+j, .25);
        edge(a, i*sides+(j+1)%sides, -.5);
      }
    }
    ctx.lineWidth = .95;
    for (let k = 0; k < buckets.length; k++) {
      const edges = buckets[k];
      ctx.beginPath();
      for (let i = 0; i < edges.length; i += 2) {
        const p = projected[edges[i]], q = projected[edges[i+1]];
        ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
      }
      ctx.strokeStyle = colors[k];
      ctx.stroke();
    }
    // A few luminous points travel along the surface.
    for (let n = 0; n < 12; n++) {
      const i = Math.floor((n * rings / 12 + clock * 7) % rings);
      const p = projected[i*sides + (n*3)%sides];
      ctx.beginPath();
      ctx.arc(p[0], p[1], 1.7, 0, TAU);
      ctx.fillStyle = "#b6eaff";
      ctx.fill();
    }
    art.classList.add("mesh-ready");
    const float = Math.sin(clock * 1.5) * 4;
    art.querySelector(".art-label-top").style.transform =
      `translate(${mouseX * 10}px, ${float + scroll * 22}px)`;
    art.querySelector(".art-label-bottom").style.transform =
      `translate(${-mouseX * 8}px, ${-float + scroll * 13}px)`;
  }
  function tick(time) {
    if (!visible || reduced.matches) { frame = 0; return; }
    if (!last) last = time;
    if (time - last >= 32) {
      clock += Math.min((time - last) / 1000, .08);
      last = time;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function start() {
    if (!frame && visible && !reduced.matches) {
      last = 0;
      frame = requestAnimationFrame(tick);
    } else if (reduced.matches) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      targetX = targetY = mouseX = mouseY = scroll = clock = 0;
      draw();
    }
  }
  hero.addEventListener("pointermove", (event) => {
    if (reduced.matches || event.pointerType === "touch") return;
    const r = hero.getBoundingClientRect();
    targetX = (event.clientX - r.left) / r.width * 2 - 1;
    targetY = (event.clientY - r.top) / r.height * 2 - 1;
  }, { passive: true });
  hero.addEventListener("pointerleave", () => { targetX = targetY = 0; });
  window.addEventListener("scroll", () => {
    if (!reduced.matches && visible) scroll = Math.min(window.scrollY / 600, 1);
  }, { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(art);
  else window.addEventListener("resize", resize);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible && frame) { cancelAnimationFrame(frame); frame = 0; }
      if (visible) start();
    }).observe(art);
  }
  reduced.addEventListener("change", start);
  resize();
  start();
})();
