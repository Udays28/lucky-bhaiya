/** Living air for each function, plus a burst wherever a guest taps. Runs only while on screen. */
export type Fx = "haldi" | "phere" | "reception";
interface Drift { x: number; y: number; z: number; a: number; s: number; h: number }
interface Bit { x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; life: number; max: number; k: number; c: string }

export function startFx(cv: HTMLCanvasElement, kind: Fx) {
  const g = cv.getContext("2d")!; let w = 0, h = 0, raf = 0, vis = false, last = 0;
  const small = innerWidth < 820, dpr = small ? 0.7 : 1, R = Math.random;
  const size = () => { if (cv.clientWidth === w && cv.clientHeight === h) return; w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const N = { haldi: 40, phere: 54, reception: 80 }[kind] * (small ? 0.35 : 1);
  const ps: Drift[] = Array.from({ length: N }, () => ({ x: R(), y: R(), z: R(), a: R() * 6.28, s: R(), h: R() }));
  let bits: Bit[] = [];
  const puff = (c: string) => { const m = document.createElement("canvas"); m.width = m.height = 64; const q = m.getContext("2d")!, gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, c); gr.addColorStop(1, c.replace(/[\d.]+\)$/, "0)")); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); return m; };
  const powder = [puff("rgba(255,190,30,.85)"), puff("rgba(255,160,20,.75)"), puff("rgba(255,215,90,.8)")], glow = puff("rgba(255,226,170,.95)"), ember = puff("rgba(255,150,50,.95)");
  const splats = [0, 1, 2].map((k) => { const m = document.createElement("canvas"); m.width = m.height = 160; const q = m.getContext("2d")!; q.fillStyle = ["#ffbf24", "#ffab17", "#ffcf4d"][k]; q.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.283, r = 44 + Math.sin(a * 5 + k) * 8 + Math.sin(a * 9 + k * 2) * 7; q.lineTo(80 + Math.cos(a) * r, 80 + Math.sin(a) * r); } q.fill(); for (let i = 0; i < 12; i++) { const a = i * 2.4 + k, d = 54 + ((i * 17) % 20); q.beginPath(); q.arc(80 + Math.cos(a) * d, 80 + Math.sin(a) * d, 2 + (i % 4) * 2, 0, 7); q.fill(); } return m; });
  const mari = [["#ff9a1f", "#d96a0c"], ["#ffc53a", "#e3920f"], ["#fff0c4", "#e0b45c"]].map(([c, d]) => { const m = document.createElement("canvas"); m.width = m.height = 48; const q = m.getContext("2d")!; for (const [r, n] of [[16, 11], [10, 8], [5, 5]]) for (let i = 0; i < n; i++) { q.beginPath(); q.arc(24 + Math.cos((i / n) * 6.283 + r) * r, 24 + Math.sin((i / n) * 6.283 + r) * r, r * 0.34 + 2, 0, 7); q.fillStyle = c; q.fill(); q.strokeStyle = d; q.lineWidth = 1; q.stroke(); } return m; });
  const spr = (m: HTMLCanvasElement, x: number, y: number, r: number, al: number) => { g.globalAlpha = Math.max(0, Math.min(1, al)); g.drawImage(m, x - r, y - r, r * 2, r * 2); };
  const petal = (x: number, y: number, r: number, a: number, fl: number, c: string) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(1, Math.abs(Math.sin(fl)) * 0.8 + 0.2); g.fillStyle = c; g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * 0.9, -r * 0.1, 0, r); g.quadraticCurveTo(-r * 0.9, -r * 0.1, 0, -r); g.fill(); g.restore(); };
  const heart = (x: number, y: number, r: number, a: number, c: string) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, r * 0.8); g.bezierCurveTo(-r * 1.5, -r * 0.2, -r * 0.7, -r * 1.2, 0, -r * 0.4); g.bezierCurveTo(r * 0.7, -r * 1.2, r * 1.5, -r * 0.2, 0, r * 0.8); g.fill(); g.restore(); };
  const ROSE = ["#f7c9cb", "#ea8f9c", "#b52a48", "#fff0ec"], CONF = ["#f7b7c5", "#ffd98a", "#c9a6e0", "#fff3ea", "#f0667e"];

  function burst(x: number, y: number) {
    const add = (n: number, k: number, sp: number, r: () => number, max: number, c: () => string, up = 0) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, v = sp * (0.25 + R() * 0.75); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, a: R() * 6, va: (R() - 0.5) * 8, r: r(), life: 0, max: max * (0.7 + R() * 0.5), k, c: c() }); } };
    const n = small ? 0.65 : 1;
    if (kind === "haldi") { for (let i = 0; i < 4; i++) bits.push({ x: x + (R() - 0.5) * 190, y: y + (R() - 0.5) * 150, vx: 0, vy: 0, a: R() * 6, va: 0, r: 20 + R() * 22, life: 0, max: 1.7, k: 1, c: `${i % 3}` }); add(34 * n, 0, 330, () => 16 + R() * 34, 1.2, () => `${Math.floor(R() * 3)}`); add(12 * n, 2, 420, () => 8 + R() * 10, 2, () => `${Math.floor(R() * 3)}`, 160); }
    if (kind === "phere") { add(46 * n, 3, 420, () => 7 + R() * 8, 2.6, () => ROSE[Math.floor(R() * 4)], 220); add(10 * n, 2, 360, () => 8 + R() * 8, 2.2, () => `${Math.floor(R() * 2)}`, 200); }
    if (kind === "reception") { add(34 * n, 5, 430, () => 4 + R() * 4, 2.2, () => CONF[Math.floor(R() * 5)], 180); add(10 * n, 4, 300, () => 8 + R() * 9, 2, () => ["#f0667e", "#f7a6b5"][Math.floor(R() * 2)], 160); for (let i = 0; i < 40 * n; i++) { const a = (i / (40 * n)) * 6.283; bits.push({ x, y, vx: Math.cos(a) * (260 + (i % 3) * 70), vy: Math.sin(a) * (260 + (i % 3) * 70), a: 0, va: 0, r: 9, life: 0, max: 1.3, k: 6, c: "" }); } }
    if (bits.length > 320) bits = bits.slice(-320);
  }

  function draw(t: number, dt: number) {
    g.clearRect(0, 0, w, h); g.globalCompositeOperation = "source-over";
    if (kind === "haldi") for (const q of ps) { q.y += dt * (0.03 + q.s * 0.05); if (q.y > 1.05) q.y = -0.05; const x = (q.x + Math.sin(t * 0.7 + q.a) * 0.03) * w; if (q.h < 0.2) spr(mari[Math.floor(q.s * 3)], x, q.y * h, 8 + q.z * 8, 0.95); else { g.globalAlpha = 0.9; petal(x, q.y * h, 5 + q.z * 6, q.a + t * 0.6, t * 1.2 + q.a, ["#ff9a1f", "#ffc53a", "#f47c12"][Math.floor(q.s * 3)]); } }
    if (kind === "phere") { for (const q of ps) if (q.h < 0.62) { q.y += dt * (0.03 + q.s * 0.045); if (q.y > 1.05) q.y = -0.05; g.globalAlpha = 0.9; petal((q.x + Math.sin(t * 0.5 + q.a) * 0.05) * w, q.y * h, 6 + q.z * 7, q.a + t * 0.5, t + q.a, ROSE[Math.floor(q.s * 4)]); } else { const l = (q.y + t * (0.1 + q.s * 0.12)) % 1; spr(ember, (small ? 0.5 : 0.72) * w + (q.x - 0.5) * w * 0.2 * (0.3 + l) + Math.sin(t * 2 + q.a) * 14, h * (0.86 - l * 0.5), 2 + q.z * 4, (1 - l) * 0.9); } }
    if (kind === "reception") for (const q of ps) { q.y -= dt * 0.008 * (0.4 + q.s); if (q.y < -0.05) q.y = 1.05; spr(glow, q.x * w, q.y * h, 1.5 + q.z * q.z * 9, 0.2 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.8 + q.s * 1.6) + q.a), 2)); }
    if (bits.length) {
      for (const b of bits) {
        b.life += dt; const u = b.life / b.max; if (u >= 1) continue;
        const drag = Math.exp(-dt * (b.k === 0 ? 3.2 : 1.7)); b.vx *= drag; b.vy = b.vy * drag + (b.k === 0 || b.k === 1 ? 0 : b.k === 6 ? 60 : 340) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; const fade = u < 0.7 ? 1 : (1 - u) / 0.3;
        if (b.k === 0) spr(powder[+b.c], b.x, b.y, b.r * (0.6 + u * 1.3), (1 - u) * 0.8);
        else if (b.k === 1) { g.save(); g.translate(b.x, b.y + Math.max(0, u - 0.4) * 46); g.rotate(b.a); const s = Math.min(1, b.life * 9) * b.r; g.globalAlpha = fade * 0.95; g.drawImage(splats[+b.c], -s, -s, s * 2, s * 2); g.restore(); }
        else if (b.k === 2) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalAlpha = fade; g.drawImage(mari[+b.c], -b.r, -b.r, b.r * 2, b.r * 2); g.restore(); }
        else if (b.k === 3) { g.globalAlpha = fade; petal(b.x, b.y, b.r, b.a, b.a * 1.3, b.c); }
        else if (b.k === 4) { g.globalAlpha = fade; heart(b.x, b.y, b.r, Math.sin(b.a) * 0.4, b.c); }
        else if (b.k === 5) { g.globalAlpha = fade; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.scale(1, Math.cos(b.a * 2)); g.fillStyle = b.c; g.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2); g.restore(); }
        else spr(glow, b.x, b.y, b.r * (1 - u * 0.6), 1 - u);
      }
      bits = bits.filter((b) => b.life < b.max);
    }
    g.globalAlpha = 1;
  }
  const loop = (ms: number) => { raf = vis ? requestAnimationFrame(loop) : 0; if (small && !bits.length && ms / 1000 - last < 0.03) return; const t = ms / 1000, dt = Math.min(0.05, t - last || 0.016); last = t; draw(t, dt); };
  const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting && e.intersectionRatio > 0.15; if (vis && !raf) { size(); raf = requestAnimationFrame(loop); } }, { threshold: [0, 0.16, 0.5] });
  io.observe(cv); addEventListener("resize", size);
  return { burst, stop: () => { vis = false; cancelAnimationFrame(raf); io.disconnect(); removeEventListener("resize", size); } };
}
