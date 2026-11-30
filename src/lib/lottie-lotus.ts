/* Builds a Lottie animation (bodymovin JSON) of a golden lotus blooming inside a drawn mandala ring. */
type J = Record<string, unknown>;
const k = (v: unknown) => ({ a: 0, k: v });
const anim = (frames: [number, number[]][]) => ({ a: 1, k: frames.map(([t, s], i) => (i < frames.length - 1 ? { t, s, i: { x: s.map(() => 0.2), y: s.map(() => 1) }, o: { x: s.map(() => 0.5), y: s.map(() => 0) } } : { t, s })) });
const gold = (o = 100): J => ({ ty: "gf", o: k(o), r: 1, bm: 0, t: 1, s: k([0, 0]), e: k([0, -170]), g: { p: 3, k: k([0, 0.62, 0.2, 0.32, 0.5, 0.92, 0.6, 0.62, 1, 1, 0.92, 0.88]) } });
const stroke = (w: number, c = [1, 0.9, 0.82, 1]): J => ({ ty: "st", c: k(c), o: k(100), w: k(w), lc: 2, lj: 2, bm: 0 });
const tr = (): J => ({ ty: "tr", p: k([0, 0]), a: k([0, 0]), s: k([100, 100]), r: k(0), o: k(100) });
const layer = (ind: number, shapes: J[], ks: J): J => ({ ddd: 0, ind, ty: 4, nm: `l${ind}`, sr: 1, ks, ao: 0, shapes, ip: 0, op: 300, st: 0, bm: 0 });

export function lotusLottie(): J {
  const layers: J[] = [];
  let n = 1;
  const petal = (len: number, w: number): J => ({ ty: "sh", ks: k({ c: true, v: [[0, 0], [0, -len]], i: [[-w, -len * 0.18], [w * 0.35, len * 0.3]], o: [[w, -len * 0.18], [-w * 0.35, len * 0.3]] }) });
  // petals: front centre first (drawn on top)
  const rows: [number, number, number, number[]][] = [[150, 46, 100, [0]], [152, 44, 92, [-24, 24]], [150, 42, 84, [-48, 48]], [140, 38, 74, [-72, 72]], [118, 32, 66, [-92, 92]]];
  rows.forEach(([len, w, op, angs], ri) => angs.forEach((a) => {
    const d = 20 + ri * 12;
    layers.push(layer(n++, [{ ty: "gr", it: [petal(len, w), gold(op), stroke(2), tr()] }], {
      o: anim([[d, [0]], [d + 20, [100]]]), r: anim([[d, [0]], [d + 70, [a * 1.06]], [d + 100, [a]]]), p: k([300, 360, 0]), a: k([0, 0, 0]), s: anim([[d, [20, 20, 100]], [d + 70, [104, 104, 100]], [d + 100, [100, 100, 100]]]),
    }));
  }));
  // ring of small petals turning slowly
  for (const [count, rad, len, dir] of [[24, 208, 36, 1], [32, 250, 26, -1]] as const) {
    const it: J[] = [];
    for (let i = 0; i < count; i++) it.push({ ty: "gr", it: [petal(len, len * 0.32), stroke(1.6), { ...tr(), p: k([Math.sin((i / count) * 6.2832) * rad, -Math.cos((i / count) * 6.2832) * rad]), r: k((i / count) * 360) }] });
    layers.push(layer(n++, it, { o: anim([[50, [0]], [110, [85]]]), r: anim([[0, [0]], [300, [dir * 30]]]), p: k([300, 300, 0]), a: k([0, 0, 0]), s: anim([[50, [70, 70, 100]], [130, [100, 100, 100]]]) }));
  }
  for (const r of [200, 246, 286]) layers.push(layer(n++, [{ ty: "gr", it: [{ ty: "el", p: k([0, 0]), s: k([r * 2, r * 2]) }, { ty: "tm", s: k(0), e: anim([[0, [0]], [110, [100]]]), o: k(0), m: 1 }, stroke(2), tr()] }], { o: k(80), r: k(-90), p: k([300, 300, 0]), a: k([0, 0, 0]), s: k([100, 100, 100]) }));
  return { v: "5.7.0", fr: 60, ip: 0, op: 300, w: 600, h: 600, nm: "lotus", ddd: 0, assets: [], layers };
}
