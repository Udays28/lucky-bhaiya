/** Small 2D particle worlds for the event scenes. Each runs only while on screen. */
export type Fx = "embers" | "leaves" | "haldi" | "strings" | "petals" | "fire" | "bokeh";
interface P { x: number; y: number; z: number; a: number; s: number; h: number }

export function startFx(cv: HTMLCanvasElement, kind: Fx, progress: () => number, circles = 4) {
  const g = cv.getContext("2d")!; let w = 0, h = 0, raf = 0, vis = false, last = 0;
  const small = innerWidth < 820, dpr = small ? 0.75 : 1;
  const size = () => { w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const R = Math.random, N = Math.round(({ embers: 70, leaves: 42, haldi: 110, strings: 60, petals: 60, fire: 150, bokeh: 70 } as const)[kind] * (small ? 0.5 : 1));
  const ps: P[] = Array.from({ length: N }, () => ({ x: R(), y: R(), z: R(), a: R() * 6.28, s: R(), h: R() }));
  const spr = (c0: string, c1: string) => { const c = document.createElement("canvas"); c.width = c.height = 64; const q = c.getContext("2d")!, gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, c0); gr.addColorStop(0.35, c1); gr.addColorStop(1, "rgba(0,0,0,0)"); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); return c; };
  const gold = spr("rgba(255,235,180,1)", "rgba(255,190,90,.35)"), fire = spr("rgba(255,220,130,.9)", "rgba(240,90,20,.4)"), turm = spr("rgba(255,200,60,.55)", "rgba(240,150,10,.28)"), bok = spr("rgba(255,225,160,.55)", "rgba(255,200,120,.4)");
  const dot = (im: HTMLCanvasElement, x: number, y: number, r: number, al: number) => { g.globalAlpha = Math.max(0, Math.min(1, al)); g.drawImage(im, x - r, y - r, r * 2, r * 2); };
  const mari = [["#ff9a1f", "#c8560a"], ["#f06a0f", "#a83c06"], ["#fff0c4", "#e0a94c"]].map(([c, d]) => { const m = document.createElement("canvas"); m.width = m.height = 48; const q = m.getContext("2d")!; for (const [r, n] of [[16, 11], [10, 8], [5, 5]]) for (let i = 0; i < n; i++) { q.beginPath(); q.arc(24 + Math.cos((i / n) * 6.283 + r) * r, 24 + Math.sin((i / n) * 6.283 + r) * r, r * 0.34 + 2, 0, 7); q.fillStyle = c; q.fill(); q.strokeStyle = d; q.lineWidth = 1.2; q.stroke(); } return m; });
  const leaf = (x: number, y: number, r: number, a: number, fl: number, c: string) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(1, Math.abs(Math.sin(fl)) * 0.8 + 0.2); g.fillStyle = c; g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * 0.8, 0, 0, r); g.quadraticCurveTo(-r * 0.8, 0, 0, -r); g.fill(); g.restore(); };

  function draw(t: number, dt: number) {
    g.clearRect(0, 0, w, h); const p = progress(); g.globalCompositeOperation = "source-over";
    if (kind === "embers") { g.globalCompositeOperation = "lighter"; for (const q of ps) { q.y -= dt * (0.02 + q.s * 0.05); if (q.y < -0.05) q.y = 1.05; dot(gold, (q.x + Math.sin(t * 0.5 + q.a) * 0.02) * w, q.y * h, 2 + q.z * 7, 0.3 + 0.5 * Math.sin(t * 2 + q.a)); } }
    if (kind === "leaves") { for (const q of ps) { q.y += dt * (0.02 + q.s * 0.04); if (q.y > 1.05) q.y = -0.05; g.globalAlpha = 0.55; leaf((q.x + Math.sin(t * 0.6 + q.a) * 0.04) * w, q.y * h, 6 + q.z * 9, q.a + t * 0.4, t * (0.6 + q.s) + q.a, q.h < 0.5 ? "#7da860" : "#c9b06a"); } }
    if (kind === "haldi") { // powder bursts outwards as the card rises
      const b = Math.min(1, Math.max(0, (p - 0.12) / 0.5));
      for (const q of ps) { const d = b * (0.25 + q.s * 0.75), sp = 1 - Math.pow(1 - d, 2), ang = q.a; dot(turm, w / 2 + Math.cos(ang) * sp * w * 0.6 + Math.sin(t + q.a) * 8, h * 0.82 - sp * h * (0.25 + q.z * 0.75) + Math.sin(ang) * 40, 16 + q.z * 60 * (0.4 + sp), b > 0.01 ? 0.5 * (1 - sp * 0.75) : 0); }
      for (const q of ps.slice(0, 26)) { q.y += dt * (0.05 + q.s * 0.05); if (q.y > 1.05) q.y = -0.05; g.globalAlpha = 0.9; leaf((q.x + Math.sin(t + q.a) * 0.03) * w, q.y * h, 6 + q.z * 5, q.a + t, t * 1.5 + q.a, q.h < 0.5 ? "#f9b233" : "#fffdf4"); }
    }
    if (kind === "strings") { // sitar strings that ring while you scroll
      const amp = (3 + Math.abs(vel) * 2600) * (small ? 0.7 : 1); g.globalCompositeOperation = "lighter"; g.lineWidth = 1.3;
      for (let i = 0; i < 9; i++) { const y = h * (0.12 + i * 0.095), n = 2 + (i % 4); g.strokeStyle = `hsla(${14 + i * 5},80%,78%,.5)`; g.globalAlpha = 1; g.beginPath(); for (let x = 0; x <= w; x += 8) { const u = x / w; g.lineTo(x, y + Math.sin(u * Math.PI * n) * Math.sin(t * (14 + i * 2.3)) * Math.min(amp, 46) * Math.sin(u * Math.PI)); } g.stroke(); }
      for (const q of ps) { q.y -= dt * 0.05 * (0.3 + q.s); if (q.y < -0.05) q.y = 1.05; dot(gold, q.x * w, q.y * h, 2 + q.z * 5, 0.5 + 0.5 * Math.sin(t * 3 + q.a)); }
    }
    if (kind === "petals") { for (const q of ps) { q.y += dt * (0.025 + q.s * 0.04); if (q.y > 1.05) q.y = -0.05; g.globalAlpha = 0.8; leaf((q.x + Math.sin(t * 0.5 + q.a) * 0.05) * w, q.y * h, 6 + q.z * 8, q.a + t * 0.5, t + q.a, ["#f7d9d6", "#e58f9a", "#a92a45"][Math.floor(q.h * 3)]); } }
    if (kind === "fire") {
      const R0 = Math.min(w, h) * (small ? 0.5 : 0.36), R1 = Math.max(w * 0.62, h * 0.58);
      for (let i = 0; i < circles; i++) { const r = R0 + ((R1 - R0) * i) / Math.max(1, circles - 1), m = Math.round(r / (small ? 17 : 11)), from = 0.08 + (i / circles) * 0.5, spinA = p * 1.6 * (i % 2 ? -1 : 1);
        for (let k = 0; k < m; k++) { const a = (k / m) * 6.283 + spinA, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r; if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue; g.globalAlpha = Math.max(0.12, Math.min(1, (p - from - (k / m) * 0.14) * 26)); const z = small ? 8 : 11; g.drawImage(mari[k % 4 === 0 ? 2 : k % 2], x - z, y - z, z * 2, z * 2); } }
      g.globalCompositeOperation = "lighter"; ps.forEach((q, i) => { const life = (q.y + t * (0.22 + q.s * 0.3)) % 1; if (i % 4) { const sw = (1 - life) * (small ? 0.42 : 0.24) + 0.03; dot(fire, w / 2 + (q.x - 0.5) * w * sw * 2 + Math.sin(t * 3 + q.a) * 10 * life, h * (1.04 - life * 0.6), (1 - life * 0.8) * (46 + q.z * 80), (1 - life) * 0.5); } else dot(gold, w / 2 + (q.x - 0.5) * w * 0.7 * (0.3 + life) + Math.sin(t * 2 + q.a) * 26, h * (1 - life * 1.05), 2 + q.z * 5, (1 - life) * 0.9); });
    }
    if (kind === "bokeh") { g.globalCompositeOperation = "lighter"; for (const q of ps) { q.y -= dt * 0.012 * (0.4 + q.s); if (q.y < -0.1) q.y = 1.1; dot(bok, (q.x + Math.sin(t * 0.2 + q.a) * 0.03) * w, q.y * h, 6 + q.z * q.z * 50, 0.12 + 0.25 * (0.5 + 0.5 * Math.sin(t * (0.6 + q.s) + q.a))); } }
    g.globalAlpha = 1;
  }
  let vel = 0, pp = 0;
  const loop = (ms: number) => { raf = vis ? requestAnimationFrame(loop) : 0; const t = ms / 1000, dt = Math.min(0.05, t - last || 0.016); last = t; const p = progress(); vel = vel * 0.94 + (p - pp) * 0.4; pp = p; draw(t, dt); };
  const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !raf) { size(); raf = requestAnimationFrame(loop); } });
  io.observe(cv); addEventListener("resize", size);
  return () => { vis = false; cancelAnimationFrame(raf); io.disconnect(); removeEventListener("resize", size); };
}
