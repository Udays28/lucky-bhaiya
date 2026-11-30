import * as THREE from "three";

function cv(w: number, h = w): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!];
}
function tex(c: HTMLCanvasElement, srgb = true, rep?: [number, number]) {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}
/** deterministic random so every visit looks identical */
export function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function rosette(g: CanvasRenderingContext2D, x: number, y: number, r: number, n: number) {
  for (let ring = 0; ring < 3; ring++) {
    const rr = r * (1 - ring * 0.28);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (ring * Math.PI) / n;
      g.save(); g.translate(x, y); g.rotate(a);
      const gr = g.createRadialGradient(0, rr * 0.6, 0, 0, rr * 0.6, rr * 0.45);
      gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#666");
      g.fillStyle = gr; g.strokeStyle = "#1c1c1c"; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(0, rr * 0.15);
      g.quadraticCurveTo(rr * 0.3, rr * 0.6, 0, rr);
      g.quadraticCurveTo(-rr * 0.3, rr * 0.6, 0, rr * 0.15);
      g.fill(); g.stroke(); g.restore();
    }
  }
  g.beginPath(); g.arc(x, y, r * 0.16, 0, 7); g.fillStyle = "#fff"; g.fill();
}

/** bump map: carved lotus lattice */
export function carve(rep: [number, number]) {
  const [c, g] = cv(512);
  g.fillStyle = "#777"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#bbb"; g.lineWidth = 7;
  for (const [x, y] of [[0, 0], [512, 0], [0, 512], [512, 512], [256, 256]]) {
    g.beginPath(); g.arc(x, y, 176, 0, 7); g.stroke();
    g.beginPath(); g.arc(x, y, 160, 0, 7); g.lineWidth = 3; g.stroke(); g.lineWidth = 7;
    rosette(g, x, y, 148, 12);
  }
  for (const [x, y] of [[256, 0], [0, 256], [256, 512], [512, 256]]) rosette(g, x, y, 66, 8);
  return tex(c, false, rep);
}

export function marble(rep: [number, number], base = "#efe3cf", vein = "150,118,84") {
  const [c, g] = cv(512); const R = rng(7);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    const x = R() * 512, y = R() * 512, r = 40 + R() * 120;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${R() > 0.5 ? "255,250,240" : vein},${0.05 + R() * 0.05})`); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  }
  for (let i = 0; i < 26; i++) {
    let x = R() * 512, y = R() * 512, a = 0.6 + R();
    g.strokeStyle = `rgba(${vein},${0.08 + R() * 0.16})`; g.lineWidth = 0.5 + R() * 1.4;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 36; k++) { a += (R() - 0.5) * 0.7; x += Math.cos(a) * 11; y += Math.sin(a) * 11; g.lineTo(x, y); }
    g.stroke();
  }
  return tex(c, true, rep);
}

/** pale stone slabs with a hairline of champagne */
export function floor(rep: [number, number]) {
  const [c, g] = cv(512);
  g.drawImage(marble([1, 1], "#f7ece1", "190,150,130").image as HTMLCanvasElement, 0, 0);
  g.fillStyle = "rgba(255,248,240,.45)"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(205,160,110,.55)"; g.lineWidth = 3; g.beginPath(); g.moveTo(256, 0); g.lineTo(512, 256); g.lineTo(256, 512); g.lineTo(0, 256); g.closePath(); g.stroke();
  return tex(c, true, rep);
}
/** garden seen softly through the side arches */
export function garden() {
  const [c, g] = cv(64, 256); const gr = g.createLinearGradient(0, 0, 0, 256);
  [[0, "#f6d9d0"], [0.38, "#f3cdbf"], [0.56, "#ecd9c0"], [0.7, "#c9cfae"], [0.88, "#b4c09c"], [1, "#e2d8c0"]].forEach(([a, k]) => gr.addColorStop(a as number, k as string));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256); return tex(c);
}

export function glow(inner = "255,226,160", outer = "255,150,50") {
  const [c, g] = cv(128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${inner},1)`); gr.addColorStop(0.18, `rgba(${inner},.55)`); gr.addColorStop(0.5, `rgba(${outer},.14)`); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return tex(c);
}

