/** Cusped (multifoil) Rajasthani arch: the shape shared by the 3D palace and every 2D frame. */
export type Pt = [number, number];

/** Points left→right over the arch. y is up. Springs at y=spring, apex at spring+rise. */
export function cuspedArch(width: number, spring: number, rise: number, lobes = 9, bulge = 0.34, steps = 7): Pt[] {
  const base: Pt[] = [];
  for (let i = 0; i <= lobes; i++) {
    const t = i / lobes;
    const a = Math.PI * (1 - t);
    const x = (width / 2) * Math.cos(a);
    // slightly pointed ellipse
    const s = Math.sin(a);
    base.push([x, spring + rise * (0.82 * Math.pow(s, 0.9) + 0.18 * Math.pow(s, 6))]);
  }
  const out: Pt[] = [];
  for (let i = 0; i < lobes; i++) {
    const [x0, y0] = base[i], [x1, y1] = base[i + 1];
    const dx = x1 - x0, dy = y1 - y0;
    const mid = i === (lobes - 1) / 2;
    const b = mid ? bulge * 1.5 : bulge;
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const h = Math.sin(Math.PI * t) * b + (mid ? Math.pow(Math.sin(Math.PI * t), 8) * 0.18 : 0);
      out.push([x0 + dx * t - dy * h, y0 + dy * t + dx * h]);
    }
  }
  out.push(base[lobes]);
  return out;
}

/** SVG path of an arched window filling w×h (y down). */
export function archPath(w: number, h: number, rise = w * 0.5, lobes = 9, inset = 0): string {
  const iw = w - inset * 2;
  const pts = cuspedArch(iw, 0, rise - inset, lobes);
  const top = Math.max(...pts.map((p) => p[1]));
  const s = pts.map(([x, y]) => `${(x + w / 2).toFixed(2)},${(top - y + inset).toFixed(2)}`);
  return `M${inset},${h - inset}L${s.join("L")}L${w - inset},${h - inset}Z`;
}
