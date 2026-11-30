import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cuspedArch } from "@/lib/arch";

export const V2 = (x: number, y: number) => new THREE.Vector2(x, y);

export function merge(list: THREE.BufferGeometry[]) {
  const clean = list.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(k)) n.deleteAttribute(k);
    n.morphAttributes = {};
    return n;
  });
  return mergeGeometries(clean, false)!;
}
export const at = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0, s: number | [number, number, number] = 1, ry = 0) => {
  const c = g.clone();
  const [a, b, d] = Array.isArray(s) ? s : [s, s, s];
  c.scale(a, b, d); if (ry) c.rotateY(ry); c.translate(x, y, z);
  return c;
};
export const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

export interface Opening { x: number; w: number; spring: number; rise: number; base?: number; plain?: boolean }

/** wall panel centred on x, base at y=0, with cusped openings */
export function archWall(w: number, h: number, depth: number, openings: Opening[], lobes = 9) {
  const s = new THREE.Shape([V2(-w / 2, 0), V2(w / 2, 0), V2(w / 2, h), V2(-w / 2, h)]);
  for (const o of openings) {
    const b = o.base ?? 0.001;
    const pts = (o.plain ? cuspedArch(o.w, o.spring, o.rise, 20, 0, 2) : cuspedArch(o.w, o.spring, o.rise, lobes, 0.34, 5)).map(([x, y]) => V2(x + o.x, y));
    s.holes.push(new THREE.Path([V2(o.x - o.w / 2, b), ...pts.slice(1, -1).map((p) => p), V2(o.x + o.w / 2, b)].reverse()));
  }
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, -depth / 2);
}

export function archCurve(o: Opening, z = 0) {
  const b = o.base ?? 0;
  const p = o.plain ? cuspedArch(o.w, o.spring, o.rise, 20, 0, 2) : cuspedArch(o.w, o.spring, o.rise, 9, 0.34, 6);
  const v = [new THREE.Vector3(o.x - o.w / 2, b, z), ...p.map(([x, y]) => new THREE.Vector3(x + o.x, y, z)), new THREE.Vector3(o.x + o.w / 2, b, z)];
  return new THREE.CatmullRomCurve3(v, false, "catmullrom", 0.1);
}
export const archTrim = (o: Opening, r: number, z = 0, seg = 150) => new THREE.TubeGeometry(archCurve(o, z), seg, r, 5, false);

export const lathe = (pts: [number, number][], seg = 24) => new THREE.LatheGeometry(pts.map(([x, y]) => V2(Math.max(x, 0.0001), y)), seg);

/** smooth a hand-written profile */
export function profile(pts: [number, number][], n = 40): [number, number][] {
  return new THREE.SplineCurve(pts.map(([x, y]) => V2(x, y))).getPoints(n).map((p) => [Math.max(0.0001, p.x), p.y]);
}

export function pillarShaft(h: number, r: number) {
  const g = lathe([[r * 0.78, h * 0.14], [r * 0.95, h * 0.2], [r * 0.82, h * 0.5], [r * 0.7, h * 0.84]], 32);
  // fluting
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.06 * Math.abs(Math.sin(a * 8));
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}
export function pillarGold(h: number, r: number) {
  const y = h;
  return merge([
    box(r * 2.5, h * 0.05, r * 2.5, 0, h * 0.025, 0),
    lathe(profile([[r * 1.25, y * 0.05], [r * 1.35, y * 0.075], [r * 0.9, y * 0.1], [r * 1.3, y * 0.14], [r * 1.0, y * 0.19], [r * 1.12, y * 0.2], [r * 0.9, y * 0.215]]), 20),
    lathe(profile([[r * 0.72, y * 0.82], [r * 0.95, y * 0.835], [r * 0.75, y * 0.85], [r * 1.0, y * 0.89], [r * 1.35, y * 0.93], [r * 1.1, y * 0.945], [r * 1.5, y * 0.97]]), 20),
    lathe(profile([[r * 0.84, y * 0.49], [r * 1.0, y * 0.5], [r * 0.84, y * 0.515]], 10), 20),
    box(r * 2.9, h * 0.035, r * 2.9, 0, h * 0.985, 0),
  ]);
}

export function onion(r: number, seg = 48) {
  const g = lathe(profile([[r * 0.9, 0], [r * 1.06, r * 0.18], [r * 1.1, r * 0.45], [r * 0.95, r * 0.82], [r * 0.6, r * 1.15], [r * 0.25, r * 1.38], [r * 0.08, r * 1.55], [0.01, r * 1.62]], 36), seg);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.035 * Math.abs(Math.sin(a * 8));
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

export function kalash(s = 1) {
  return lathe(profile([[0.1, 0], [0.3, 0.05], [0.14, 0.14], [0.22, 0.2], [0.42, 0.42], [0.36, 0.62], [0.16, 0.74], [0.26, 0.82], [0.12, 0.88], [0.17, 1.0], [0.08, 1.16], [0.02, 1.42], [0.001, 1.5]], 44), 18).scale(s, s, s);
}

/** roof pavilion: returns [stone, gold] */
export function chhatri(r: number, h: number): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const stone: THREE.BufferGeometry[] = [], gold: THREE.BufferGeometry[] = [];
  stone.push(lathe([[r * 1.2, 0], [r * 1.2, h * 0.1], [r, h * 0.1]], 8));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    stone.push(at(lathe([[0.16 * r, 0], [0.1 * r, h * 0.2], [0.09 * r, h * 0.75], [0.17 * r, h * 0.85]], 8), Math.cos(a) * r * 0.9, h * 0.08, Math.sin(a) * r * 0.9));
  }
  stone.push(lathe([[r * 0.95, h * 0.82], [r * 1.5, h * 0.86], [r * 1.5, h * 0.9], [r * 1.0, h * 1.0], [0.01, h * 1.02]], 24));
  gold.push(at(onion(r * 0.95, 32), 0, h * 0.98, 0));
  gold.push(at(kalash(r * 0.5), 0, h * 0.98 + r * 1.5, 0));
  return [merge(stone), merge(gold)];
}

/* ── Jain temple ────────────────────────────────────────────────────────── */

/** stepped "ratha" plan of a nagara shikhara, unit half-width 1 */
export function rathaPlan(): [number, number][] {
  const q: [number, number][] = [[1, -0.3], [1, 0.3], [0.9, 0.3], [0.9, 0.55], [0.78, 0.55], [0.78, 0.78], [0.55, 0.78], [0.55, 0.9], [0.3, 0.9], [0.3, 1]];
  const out: [number, number][] = [];
  for (let k = 0; k < 4; k++) {
    const c = Math.round(Math.cos((k * Math.PI) / 2)), s = Math.round(Math.sin((k * Math.PI) / 2));
    for (const [x, y] of q) out.push([x * c - y * s, x * s + y * c]);
  }
  return out;
}

function loft(rings: { y: number; s: number }[], plan = rathaPlan()) {
  const pos: number[] = [], uv: number[] = [];
  const n = plan.length;
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i], b = rings[i + 1];
    for (let k = 0; k < n; k++) {
      const [x0, z0] = plan[k], [x1, z1] = plan[(k + 1) % n];
      const A = [x0 * a.s, a.y, -z0 * a.s], B = [x1 * a.s, a.y, -z1 * a.s], C = [x1 * b.s, b.y, -z1 * b.s], D = [x0 * b.s, b.y, -z0 * b.s];
      pos.push(...A, ...B, ...C, ...A, ...C, ...D);
      const u0 = k / n * 8, u1 = (k + 1) / n * 8;
      uv.push(u0, a.y, u1, a.y, u1, b.y, u0, a.y, u1, b.y, u0, b.y);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); // non-indexed → crisp carved facets
  return g;
}

export function spire(h: number, r: number, tiers = 26) {
  const rings: { y: number; s: number }[] = [];
  const curve = (t: number) => r * (1 - 0.7 * Math.pow(t, 1.75));
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers, t1 = (i + 0.72) / tiers, tn = (i + 1) / tiers;
    rings.push({ y: t0 * h, s: curve(t0) }, { y: t1 * h, s: curve(t1) * 1.0 }, { y: t1 * h, s: curve(t1) * 0.91 }, { y: tn * h, s: curve(tn) * 0.91 });
  }
  const top = curve(1);
  const amalaka = new THREE.SphereGeometry(top * 1.25, 32, 12);
  const p = amalaka.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.09 * Math.cos(a * 16); p.setXYZ(i, p.getX(i) * k, p.getY(i) * 0.42, p.getZ(i) * k); }
  amalaka.computeVertexNormals();
  return merge([loft(rings), at(lathe([[top * 0.8, 0], [top * 0.7, top * 0.5]], 16), 0, h, 0), at(amalaka, 0, h + top * 0.85, 0), at(kalash(top * 1.5), 0, h + top * 1.2, 0)]);
}

export function mouldedBase(h: number, r: number) {
  const pr: [number, number][] = [[1.2, 0], [1.2, 0.1], [1.12, 0.1], [1.16, 0.2], [1.06, 0.24], [1.1, 0.32], [1.0, 0.36], [1.0, 0.78], [1.06, 0.8], [1.06, 0.85], [1.0, 0.86], [1.14, 0.94], [1.04, 1.0]];
  return loft(pr.map(([s, y]) => ({ y: y * h, s: s * r })));
}

export function templeGeometry() {
  const g: THREE.BufferGeometry[] = [];
  // plinth and steps
  [[19, 0.55, 22], [17.6, 0.55, 20.4], [16.4, 0.5, 19]].forEach(([w, h, d], i) => g.push(box(w, h, d, 0, 0.27 + i * 0.53, 0.5)));
  for (let i = 0; i < 9; i++) g.push(box(5.4 - i * 0.08, 0.18, 0.5, 0, 0.09 + i * 0.18, 14.2 - i * 0.42));
  for (const x of [-3.1, 3.1]) g.push(box(0.5, 1.0, 4.4, x, 0.6, 12.4), at(kalash(0.8), x, 1.1, 14.2));
  const Y = 1.6;
  // sanctum + main shikhara
  g.push(at(mouldedBase(5, 3.5), 0, Y, -3.5));
  g.push(at(spire(11.5, 3.3, 34), 0, Y + 5, -3.5));
  const uru = spire(5.4, 1.35, 18), uru2 = spire(3.4, 0.9, 14), tiny = spire(2.2, 0.55, 10);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    g.push(at(uru, Math.sin(a) * 2.35, Y + 5, -3.5 + Math.cos(a) * 2.35));
    g.push(at(uru2, Math.sin(a) * 3.2, Y + 4.8, -3.5 + Math.cos(a) * 3.2));
    const b = a + Math.PI / 4;
    g.push(at(uru2, Math.sin(b) * 3.35, Y + 4.8, -3.5 + Math.cos(b) * 3.35), at(tiny, Math.sin(b) * 3.0, Y + 7.6, -3.5 + Math.cos(b) * 3.0));
    for (const d of [-0.42, 0.42]) g.push(at(tiny, Math.sin(a + d) * 3.5, Y + 4.8, -3.5 + Math.cos(a + d) * 3.5));
  }
  // pillared mandapa
  const pil = merge([pillarShaft(4.2, 0.36), pillarGold(4.2, 0.36)]);
  for (const x of [-4.6, -2.1, 2.1, 4.6]) for (const z of [1.2, 4.2, 7.2]) g.push(at(pil, x, Y, z));
  for (const x of [-2.1, 2.1]) g.push(at(pil, x, Y, 9.6));
  g.push(box(11.4, 0.5, 8.2, 0, Y + 4.4, 4.2), box(12, 0.18, 8.8, 0, Y + 4.1, 4.2), box(6, 0.5, 3, 0, Y + 4.4, 9));
  // arches between the pillars, facing the viewer
  g.push(at(archWall(4.2, 4.3, 0.3, [{ x: 0, w: 3.2, spring: 2.5, rise: 1.2 }]), 0, Y, 9.9));
  for (const x of [-3.35, 3.35]) g.push(at(archWall(2.6, 4.3, 0.3, [{ x: 0, w: 1.9, spring: 2.6, rise: 1 }]), x, Y, 7.35));
  // ghanta roof over mandapa
  const tiers = 9;
  for (let i = 0; i < tiers; i++) { const s = 4.2 * (1 - i / (tiers + 1)); g.push(at(lathe([[s * 1.06, 0], [s * 1.06, 0.14], [s * 0.94, 0.28], [0.01, 0.28]], 32), 0, Y + 4.65 + i * 0.28, 4.2)); }
  g.push(at(onion(1.2), 0, Y + 7.1, 4.2), at(kalash(1.1), 0, Y + 8.9, 4.2));
  for (const x of [-4.8, 4.8]) for (const z of [1, 7.4]) g.push(at(spire(1.7, 0.6, 10), x, Y + 4.65, z));
  for (const x of [-2.2, 2.2]) g.push(at(spire(1.3, 0.45, 8), x, Y + 4.65, 10));
  // flanking shrines
  for (const x of [-7.1, 7.1]) for (const z of [-6, -0.5, 5]) {
    g.push(at(mouldedBase(2.6, 1.05), x, Y, z), at(spire(4.2, 1.0, 18), x, Y + 2.6, z));
  }
  return merge(g);
}

/** one lotus petal, hinged at origin, pointing +y, cupped */
export function petal(len = 1, wid = 0.42) {
  const g = new THREE.PlaneGeometry(1, 1, 6, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, t = p.getY(i) + 0.5;
    const w = wid * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.07)), 0.75) * (1 - 0.25 * t);
    p.setXYZ(i, u * w, t * len, -0.35 * w * u * u + 0.28 * len * t * t * 0.6);
  }
  g.computeVertexNormals();
  return g;
}

export function bell() {
  return merge([
    lathe(profile([[0.5, 0], [0.52, 0.04], [0.44, 0.12], [0.34, 0.32], [0.3, 0.52], [0.2, 0.68], [0.06, 0.72]], 30), 28),
    at(lathe(profile([[0.001, -0.1], [0.07, -0.06], [0.07, 0.02], [0.001, 0.06]], 10), 12), 0, 0, 0),
    at(new THREE.TorusGeometry(0.08, 0.025, 8, 16), 0, 0.78, 0),
  ]);
}
