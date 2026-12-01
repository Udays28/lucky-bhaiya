import * as THREE from "three";
import { arrange, buildBlooms, PALETTE, type Bloom } from "@/three/flowers";
import { kalash as kalashFinial } from "@/three/builders";

type V = [number, number, number];
const v = (p: V) => new THREE.Vector3(...p);
export const M = (color: number, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.62, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide, ...o });
export const GOLD = () => new THREE.MeshPhysicalMaterial({ color: 0xf2bd5a, metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: V = [0, 0, 0], s: V | number = 1, r: V = [0, 0, 0]) => { const q = new THREE.Mesh(g, m); q.position.set(...p); if (typeof s === "number") q.scale.setScalar(s); else q.scale.set(...s); q.rotation.set(...r); q.castShadow = q.receiveShadow = true; return q; };
const ball = (m: THREE.Material, p: V, s: V | number, r?: V) => mesh(new THREE.SphereGeometry(1, 48, 32), m, p, s, r);
const lathe = (pts: [number, number][], seg = 96, a = 0, l = Math.PI * 2) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(48).map((p) => new THREE.Vector2(Math.max(0.0001, p.x), p.y)), seg, a, l);
const tube = (pts: V[], r: number, m: THREE.Material, closed = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v), closed), 90, r, 12, closed), m);
const limb = (a: V, b: V, r: number, m: THREE.Material) => { const A = v(a), B = v(b), d = B.clone().sub(A), q = mesh(new THREE.CapsuleGeometry(r, d.length(), 10, 20), m); q.position.copy(A.add(B).multiplyScalar(0.5)); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return q; };
const ring = (R: number, r: number, m: THREE.Material, p: V, rot: V = [Math.PI / 2, 0, 0], s: V | number = 1) => mesh(new THREE.TorusGeometry(R, r, 12, 72), m, p, s, rot);
const G = (...c: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...c); return g; };

export function marigold(color = 0xffa01f, s = 1) {
  const g = new THREE.Group(), m = M(color, { roughness: 0.8 });
  for (const [n, r, y, z] of [[11, 0.62, 0, 0.26], [9, 0.44, 0.16, 0.24], [7, 0.26, 0.28, 0.2], [4, 0.1, 0.36, 0.16]]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r * 5; g.add(ball(m, [Math.cos(a) * r, y, Math.sin(a) * r], [z, z * 0.72, z])); }
  g.scale.setScalar(s); return g;
}
const facing = (o: THREE.Object3D, p: V, rx = Math.PI / 2, rz = 0) => { o.position.set(...p); o.rotation.set(rx, 0, rz); return o; };
/** string of marigolds through points */
function mala(pts: V[], n: number, s: number, cols = [0xff9a1a, 0xffc23c]) { const c = new THREE.CatmullRomCurve3(pts.map(v)), g = new THREE.Group(); for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); g.add(facing(marigold(cols[i % cols.length], s), [p.x, p.y, p.z])); } return g; }

export type Outfit = "haldi" | "phere" | "reception";
const SKIN = 0xf4bb8e, HAIR = 0x2b1714;

function face(o: { lash?: boolean; haldi?: boolean; wink?: boolean }) {
  const g = new THREE.Group(), sk = M(SKIN, { sheen: 0.6, sheenColor: new THREE.Color(0xffc9a8) }), blk = M(0x23120f, { roughness: 0.15, clearcoat: 1 }), wh = new THREE.MeshBasicMaterial({ color: 0xffffff });
  g.add(ball(sk, [0, 3.05, 0], [1.06, 0.98, 0.98]));
  for (const s of [-1, 1]) {
    g.add(ball(sk, [s * 1.03, 2.98, 0], [0.16, 0.22, 0.16]));
    if (o.wink && s > 0) g.add(tube([[0.24, 3.02, 0.93], [0.37, 3.1, 0.92], [0.5, 3.02, 0.87]], 0.032, blk));
    else { g.add(ball(blk, [s * 0.38, 3.02, 0.85], [0.125, 0.17, 0.08])); g.add(ball(wh, [s * 0.38 + 0.045, 3.085, 0.925], 0.045), ball(wh, [s * 0.38 - 0.04, 2.96, 0.927], 0.022)); }
    if (o.lash) g.add(tube([[s * 0.5, 3.12, 0.82], [s * 0.57, 3.18, 0.79]], 0.022, blk), tube([[s * 0.47, 3.17, 0.83], [s * 0.52, 3.24, 0.8]], 0.02, blk));
    g.add(tube([[s * 0.25, 3.33, 0.89], [s * 0.38, 3.385, 0.85], [s * 0.52, 3.34, 0.78]], o.lash ? 0.022 : 0.034, M(HAIR)));
    g.add(ball(M(0xf58f86, { transparent: true, opacity: 0.75 }), [s * 0.6, 2.78, 0.71], [0.17, 0.11, 0.06], [0, s * 0.65, 0]));
    if (o.haldi) g.add(ball(M(0xffbe1a, { roughness: 0.9 }), [s * 0.66, 2.8, 0.71], [0.2, 0.12, 0.045], [0, s * 0.72, s * 0.35]), ball(M(0xffbe1a, { roughness: 0.9 }), [s * 0.5, 2.63, 0.75], [0.09, 0.05, 0.04], [0, s * 0.5, s * 0.35]));
  }
  g.add(ball(sk, [0, 2.88, 0.97], [0.075, 0.06, 0.06]));
  g.add(tube([[-0.2, 2.72, 0.9], [-0.1, 2.64, 0.905], [0, 2.615, 0.9], [0.1, 2.64, 0.905], [0.2, 2.72, 0.9]], 0.034, M(0xb8433f)));
  if (o.haldi) g.add(ball(M(0xffbe1a, { roughness: 0.9 }), [0, 3.42, 0.9], [0.17, 0.06, 0.04], [-0.35, 0, 0]));
  return g;
}

const PAL = {
  haldi: { skirt: 0xffc21f, top: 0xff8f3a, veil: 0xfff0b0, kurta: 0xffcf45, pant: 0xfff6e2, stole: 0xff9130 },
  phere: { skirt: 0xb5162f, top: 0x9c1030, veil: 0xd32a45, kurta: 0xfbf0de, pant: 0xf6e6cf, stole: 0xb5162f },
  reception: { skirt: 0xe9b7c0, top: 0xd98fa3, veil: 0xf8dde0, kurta: 0x33214f, pant: 0x2a1a43, stole: 0xe9b85c },
};

export function bride(o: Outfit, hand: "hold" | "wave" | "heart" = "hold") {
  const g = face({ lash: true, haldi: o === "haldi" }), P = PAL[o], gold = GOLD(), hair = M(HAIR, { roughness: 0.38, clearcoat: 0.3 }), sk = M(SKIN), skirt = M(P.skirt), top = M(P.top);
  // hair: cap, centre parting, bun
  g.add(mesh(new THREE.SphereGeometry(1.09, 64, 40, 0, 6.283, 0, 1.75), hair, [0, 3.1, -0.09], [1.02, 1, 1], [-0.62, 0, 0]));
  for (const s of [-1, 1]) g.add(ball(hair, [s * 0.52, 3.72, 0.46], [0.62, 0.34, 0.5], [0.25, 0, s * -0.62]), ball(hair, [s * 0.98, 3.22, 0.18], [0.16, 0.5, 0.4]));
  g.add(ball(hair, [0, 3.5, -1.0], 0.55));
  // jewellery
  g.add(tube([[0, 4.02, 0.42], [0, 3.86, 0.72], [0, 3.62, 0.87]], 0.024, gold), ball(gold, [0, 3.56, 0.89], [0.1, 0.1, 0.05]), ball(M(0xc21f3d, { roughness: 0.2 }), [0, 3.56, 0.94], 0.045), ball(M(0xc2182e), [0, 3.3, 0.955], [0.045, 0.06, 0.03]));
  if (o !== "haldi") g.add(ring(0.12, 0.016, gold, [-0.12, 2.82, 0.97], [0, 0.2, 0])); 
  for (const s of [-1, 1]) { if (o === "haldi") g.add(facing(marigold(0xffa01f, 0.2), [s * 1.1, 2.72, 0.16])); else g.add(ball(gold, [s * 1.08, 2.76, 0.14], 0.09), mesh(new THREE.ConeGeometry(0.15, 0.2, 24, 1, true), gold, [s * 1.08, 2.58, 0.14]), ball(M(0xfff6e8), [s * 1.08, 2.46, 0.14], 0.045)); }
  // body
  g.add(ball(top, [0, 1.92, 0], [0.56, 0.46, 0.46]), ball(sk, [0, 2.14, 0.02], [0.3, 0.2, 0.28]));
  const sg = lathe([[0.42, 1.74], [0.62, 1.4], [0.98, 0.8], [1.3, 0.25], [1.36, 0.05]], 220), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i), a = Math.atan2(z, x), f = (1.74 - sp.getY(i)) / 1.74, k = 1 + 0.05 * f * Math.cos(a * 22); sp.setX(i, x * k); sp.setZ(i, z * k); } sg.computeVertexNormals();
  g.add(mesh(sg, skirt), ring(0.43, 0.07, gold, [0, 1.73, 0]), ring(1.4, 0.05, gold, [0, 0.07, 0]), ring(1.32, 0.03, gold, [0, 0.26, 0]));
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; g.add(ball(o === "haldi" ? M(0xff8f2a) : gold, [Math.cos(a) * 1.21, 0.5, Math.sin(a) * 1.21], [0.07, 0.07, 0.07])); if (i % 2) g.add(ball(o === "reception" ? M(0xfff6f0) : gold, [Math.cos(a) * 0.95, 0.92, Math.sin(a) * 0.95], 0.045)); }
  if (o === "haldi") g.add(mala([[-0.42, 2.12, 0.2], [-0.28, 1.75, 0.52], [0, 1.5, 0.66], [0.28, 1.75, 0.52], [0.42, 2.12, 0.2]], 13, 0.16)); else for (const [r, y] of [[0.33, 2.14], [0.43, 2.0], [0.5, 1.86]]) g.add(ring(r, 0.035, gold, [0, y, 0.06], [Math.PI / 2 - 0.35, 0, 0]));
  // veil, open at the front, with a border
  const vp: [number, number][] = o === "haldi" ? [[0.02, 4.2], [0.7, 4.02], [1.14, 3.5], [1.2, 2.9], [1.02, 2.3], [1.15, 1.6], [1.4, 0.9]] : [[0.02, 4.2], [0.7, 4.02], [1.14, 3.5], [1.2, 2.9], [1.0, 2.3], [1.22, 1.5], [1.56, 0.4]];
  if (o !== "reception") {
    const a0 = 0.95, al = 6.283 - 1.9; // gap faces +z
    g.add(mesh(lathe(vp, 120, a0, al), M(P.veil, { transparent: o === "haldi", opacity: o === "haldi" ? 0.92 : 1 }), [0, 0.03, -0.1]));
    const prof = new THREE.SplineCurve(vp.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40);
    for (const a of [a0, a0 + al]) g.add(tube(prof.map((p) => [Math.sin(a) * p.x, p.y + 0.03, Math.cos(a) * p.x - 0.1] as V), 0.05, gold));
  } else { // loose curls and a little tiara
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.add(ball(hair, [s * (1.0 - i * 0.03), 2.75 - i * 0.24, -0.1 + Math.sin(i * 1.7) * 0.1], [0.3, 0.24, 0.3]));
    for (let i = 0; i < 9; i++) { const a = -0.9 + (i / 8) * 1.8; g.add(ball(i % 2 ? gold : M(0xfff3f6, { roughness: 0.1, clearcoat: 1 }), [Math.sin(a) * 0.92, 3.86 + Math.cos(a) * 0.2, 0.3 + Math.cos(a) * 0.18], i === 4 ? 0.13 : 0.085)); }
    g.add(tube([[-0.5, 2.1, -0.1], [-0.8, 1.7, 0.1], [-1.0, 1.0, 0.3], [-1.3, 0.3, 0.4]], 0.1, M(P.veil)));
  }
  const arm = (s: number, h: V, e: V) => g.add(limb([s * 0.5, 2.05, 0.05], e, 0.15, top), limb(e, h, 0.13, sk), ball(sk, h, 0.17), ring(0.16, 0.035, gold, [h[0] * 0.85 + e[0] * 0.15, h[1] * 0.85 + e[1] * 0.15, h[2] * 0.85 + e[2] * 0.15], [1.2, 0.4 * s, 0]));
  if (hand === "heart") { arm(-1, [-0.16, 1.95, 0.75], [-0.74, 1.72, 0.45]); arm(1, [0.16, 1.95, 0.75], [0.74, 1.72, 0.45]); }
  else if (hand === "wave") { arm(-1, [-1.22, 2.55, 0.4], [-0.9, 1.95, 0.25]); arm(1, [0.95, 1.4, 0.5], [0.78, 1.72, 0.25]); }
  else { arm(-1, [-0.75, 1.3, 0.55], [-0.75, 1.72, 0.25]); arm(1, [1.18, 1.42, 0.35], [0.85, 1.72, 0.2]); }
  return g;
}

export function groom(o: Outfit, hand: "hold" | "wave" | "heart" = "wave") {
  const g = face({ haldi: o === "haldi", wink: o === "reception" }), P = PAL[o], gold = GOLD(), hair = M(HAIR, { roughness: 0.4 }), sk = M(SKIN), kurta = M(P.kurta), pant = M(P.pant);
  g.add(mesh(new THREE.SphereGeometry(1.08, 64, 40, 0, 6.283, 0, 1.55), hair, [0, 3.1, -0.08], [1.02, 1, 1], [-0.45, 0, 0]));
  if (o === "phere") {
    const a = M(0xc21f3d), b = M(0xe0596c), dome = M(0xb01a36);
    g.add(ball(dome, [0, 3.92, -0.05], [0.98, 0.62, 0.95]));
    [[3.58, 1.02, a, 0.1], [3.8, 0.98, b, -0.12], [4.02, 0.84, a, 0.13], [4.22, 0.64, b, -0.1]].forEach(([y, r, m, t]) => g.add(ring(r as number, 0.19, m as THREE.Material, [0, y as number, -0.03], [Math.PI / 2 - 0.12, t as number, 0], [1, 0.97, 1.1])));
    g.add(ball(gold, [0, 3.86, 1.02], [0.2, 0.26, 0.1]), ball(M(0x1f8a5f, { roughness: 0.1, clearcoat: 1 }), [0, 3.86, 1.12], [0.1, 0.14, 0.06]));
    for (const r of [-0.25, 0, 0.25]) g.add(mesh(new THREE.ConeGeometry(0.1, 0.75, 20), M(0xfff6e8), [Math.sin(r) * 0.4, 4.45, 0.82], [1, 1, 0.5], [0.1, 0, -r]));
    g.add(tube([[-0.7, 3.6, -0.7], [-1.0, 3.0, -0.75], [-0.95, 2.2, -0.6], [-1.05, 1.4, -0.5]], 0.17, a));
  } else { g.add(ball(hair, [0.2, 3.86, 0.5], [0.72, 0.34, 0.55], [0.2, 0, -0.3]), ball(hair, [-0.55, 3.75, 0.48], [0.42, 0.28, 0.42], [0.2, 0, 0.5])); for (const s of [-1, 1]) g.add(ball(hair, [s * 1.0, 3.26, 0.08], [0.12, 0.36, 0.36])); }
  // body
  g.add(mesh(lathe([[0.3, 2.22], [0.52, 2.1], [0.6, 1.75], [0.62, 1.35], [0.78, 0.72], [0.76, 0.66], [0.4, 0.68]], 120), kurta), ring(0.3, 0.09, o === "phere" ? gold : kurta, [0, 2.2, 0.02]));
  g.add(ring(0.77, 0.035, gold, [0, 0.7, 0])); for (let i = 0; i < 4; i++) { const y = 1.98 - i * 0.2; g.add(ball(gold, [0, y, 0.55 + i * 0.022], 0.045)); }
  for (const s of [-1, 1]) g.add(limb([s * 0.27, 0.7, 0], [s * 0.29, 0.22, 0.02], 0.2, pant), ball(M(o === "reception" ? 0x24150f : 0xb5712a, { roughness: 0.4 }), [s * 0.31, 0.1, 0.16], [0.21, 0.13, 0.34]), ball(gold, [s * 0.31, 0.17, 0.46], 0.06));
  if (o === "phere") { g.add(tube([[0.46, 2.18, -0.1], [0.5, 2.05, 0.3], [0.42, 1.4, 0.62], [0.36, 0.75, 0.78]], 0.12, M(P.stole)), ball(gold, [0.36, 0.64, 0.8], [0.15, 0.06, 0.1])); for (const r of [0.36, 0.46]) g.add(ring(r, 0.04, M(0xfff8ec), [0, 2.06 - r * 0.2, 0.1], [Math.PI / 2 - 0.5, 0, 0])); }
  if (o === "haldi") g.add(mala([[-0.44, 2.12, 0.2], [-0.3, 1.7, 0.58], [0, 1.42, 0.7], [0.3, 1.7, 0.58], [0.44, 2.12, 0.2]], 14, 0.17, [0xff8a1a, 0xffb52e]), ball(M(0xff9d1a, { roughness: 0.95 }), [0.34, 1.12, 0.6], [0.16, 0.12, 0.05], [0, 0.4, 0]), ball(M(0xff9d1a, { roughness: 0.95 }), [-0.3, 0.95, 0.62], [0.1, 0.14, 0.05], [0, -0.4, 0]));
  if (o === "reception") g.add(ball(gold, [-0.32, 1.86, 0.5], [0.1, 0.1, 0.05]), facing(buildBlooms([{ kind: "rose", p: new THREE.Vector3(), n: new THREE.Vector3(0, 1, 0), s: 0.26, c: 0xe89da3 }], false, true), [0.32, 1.86, 0.5]));
  const arm = (s: number, h: V, e: V) => g.add(limb([s * 0.54, 2.02, 0.03], e, 0.18, kurta), limb(e, h, 0.16, kurta), ball(sk, h, 0.18), ring(0.17, 0.03, gold, [h[0] * 0.75 + e[0] * 0.25, h[1] * 0.75 + e[1] * 0.25, h[2] * 0.75 + e[2] * 0.25], [1.2, 0.3 * s, 0]));
  if (hand === "wave") { arm(1, [1.3, 2.75, 0.35], [1.02, 1.98, 0.2]); arm(-1, [-1.14, 1.42, 0.35], [-0.86, 1.68, 0.2]); }
  else if (hand === "heart") { arm(-1, [-0.16, 1.95, 0.78], [-0.78, 1.7, 0.45]); arm(1, [0.16, 1.95, 0.78], [0.78, 1.7, 0.45]); }
  else { arm(1, [0.8, 1.25, 0.5], [0.85, 1.68, 0.25]); arm(-1, [-1.14, 1.42, 0.35], [-0.86, 1.68, 0.2]); }
  return g;
}

export function couple(o: Outfit) {
  const b = bride(o, o === "haldi" ? "wave" : "hold"), g = groom(o, o === "phere" ? "hold" : "wave"); b.position.x = -1.28; g.position.x = 1.22; b.rotation.y = 0.16; g.rotation.y = -0.16; if (o !== "phere") { b.rotation.z = -0.03; g.rotation.z = 0.03; }
  const out = G(b, g);
  if (o === "phere") out.add(tube([[-0.42, 1.35, 0.85], [-0.1, 0.95, 1.2], [0.25, 0.95, 1.2], [0.75, 1.3, 1.0], [1.45, 1.9, 0.72]], 0.1, M(0xd32a45)), ball(M(0xe9455f), [0.08, 0.93, 1.25], [0.2, 0.16, 0.16]), mesh(new THREE.ConeGeometry(0.16, 0.42, 24), M(0xd32a45), [-0.02, 0.66, 1.25], [1, 1, 0.5], [0, 0, 0.25]), mesh(new THREE.ConeGeometry(0.16, 0.42, 24), M(0xe9b85c), [0.2, 0.66, 1.25], [1, 1, 0.5], [0, 0, -0.25]));
  const hearts = o === "reception" ? [[0, 4.5, 0, 0.34], [0.5, 4.95, 0, 0.2], [-0.4, 5.05, 0, 0.16]] : o === "haldi" ? [[0, 4.55, 0, 0.28]] : [];
  for (const [x, y, z, s] of hearts) out.add(heart(x, y, z, s, o === "haldi" ? 0xff9130 : 0xf0667e));
  return out;
}
export function heart(x: number, y: number, z: number, s: number, c: number) {
  const sh = new THREE.Shape(); sh.moveTo(0, -0.9); sh.bezierCurveTo(-1.5, 0, -0.9, 1.1, 0, 0.42); sh.bezierCurveTo(0.9, 1.1, 1.5, 0, 0, -0.9);
  return mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.25, bevelSegments: 10, curveSegments: 30 }), M(c, { roughness: 0.3, clearcoat: 0.6 }), [x, y, z], s, [0, 0.2, 0.1]);
}

export function elephant(cloth = 0xb5162f) {
  const g = new THREE.Group(), sk = M(0xcdbfd6, { sheen: 0.6 }), pink = M(0xf6b8c0), gold = GOLD(), blk = M(0x23120f, { roughness: 0.15, clearcoat: 1 }), wh = new THREE.MeshBasicMaterial({ color: 0xffffff }), cl = M(cloth);
  g.add(ball(sk, [0, 1.35, -0.5], [1.12, 1.02, 1.25])); for (const x of [-0.6, 0.6]) for (const z of [0.2, -1.2]) g.add(limb([x, 0.9, z], [x, 0.3, z], 0.34, sk), ...[-0.14, 0, 0.14].map((d) => ball(pink, [x + d, 0.08, z + 0.32 - Math.abs(d) * 0.3], [0.08, 0.07, 0.05])));
  g.add(ball(sk, [0, 2.35, 0.6], [1.0, 0.95, 0.9]));
  for (const s of [-1, 1]) g.add(ball(sk, [s * 1.16, 2.45, 0.25], [0.72, 0.85, 0.14], [0, s * 0.35, s * -0.12]), ball(pink, [s * 1.16, 2.42, 0.36], [0.52, 0.63, 0.1], [0, s * 0.35, s * -0.12]), ball(blk, [s * 0.46, 2.42, 1.36], [0.11, 0.15, 0.08]), ball(wh, [s * 0.46 + 0.04, 2.48, 1.43], 0.04), ball(pink, [s * 0.68, 2.14, 1.25], [0.17, 0.11, 0.07], [0, s * 0.5, 0]), ball(M(0xfff8ee), [s * 0.36, 1.92, 1.42], [0.09, 0.1, 0.22], [0.5, 0, 0]));
  g.add(tube([[0, 2.2, 1.35], [0, 1.85, 1.72], [0.05, 1.62, 2.05], [0.22, 1.75, 2.38], [0.32, 2.15, 2.45], [0.3, 2.45, 2.38]], 0.23, sk), ball(sk, [0.3, 2.48, 2.37], 0.23), ball(pink, [0.3, 2.62, 2.4], [0.13, 0.08, 0.13]));
  g.add(tube([[-0.12, 1.7, 1.45], [0.0, 1.62, 1.55], [0.1, 1.7, 1.47]], 0.02, M(0x9b7a8c)));
  // festive cloth, headpiece and flower held in the trunk
  g.add(mesh(new THREE.SphereGeometry(1.16, 64, 32, 0, 6.283, 0, 1.25), cl, [0, 1.38, -0.5], [1, 0.95, 1.02]), mesh(new THREE.TorusGeometry(1.1, 0.06, 12, 90), gold, [0, 1.72, -0.5], [1, 1.02, 1], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283; g.add(ball(gold, [Math.cos(a) * 1.12, 1.6, -0.5 + Math.sin(a) * 1.14], 0.075)); }
  g.add(mesh(new THREE.SphereGeometry(0.98, 48, 24, 0, 6.283, 0, 0.85), cl, [0, 2.42, 0.55], [0.98, 0.98, 0.92], [0.5, 0, 0]), ball(gold, [0, 3.0, 1.15], [0.14, 0.18, 0.08]), ball(M(0x1f8a5f, { clearcoat: 1, roughness: 0.1 }), [0, 3.0, 1.22], [0.07, 0.1, 0.05]));
  g.add(mala([[-0.85, 2.7, 1.0], [-0.45, 2.85, 1.28], [0, 2.78, 1.4], [0.45, 2.85, 1.28], [0.85, 2.7, 1.0]], 11, 0.13));
  g.add(facing(buildBlooms([{ kind: "rose", p: new THREE.Vector3(), n: new THREE.Vector3(0, 1, 0), s: 0.62, c: 0xe5949c }], false, true), [0.32, 2.75, 2.42], 0.5));
  return g;
}

/* ── props ── */
const bowlG = () => lathe([[0.05, 0.05], [0.75, 0.1], [1.25, 0.5], [1.42, 1.0], [1.36, 1.04], [1.18, 0.58], [0.7, 0.28], [0.02, 0.25]]);
export const props: Record<string, () => THREE.Object3D> = {
  haldibowl: () => { const g = G(mesh(bowlG(), GOLD()), ring(1.4, 0.07, GOLD(), [0, 1.02, 0]), mesh(lathe([[1.26, 0.82], [1.1, 1.02], [0.7, 1.42], [0.3, 1.78], [0.02, 1.86]]), M(0xffb81c, { roughness: 1 })), mesh(lathe([[0.7, 0], [0.75, 0.12], [0.4, 0.2]]), GOLD())); for (let i = 0; i < 70; i++) { const a = i * 2.4, r = 0.2 + ((i * 37) % 100) / 100 * 1.0; g.add(ball(M([0xffc531, 0xffa914][i % 2], { roughness: 1 }), [Math.cos(a) * r, 1.86 - r * 0.8 + ((i * 13) % 10) * 0.004, Math.sin(a) * r], 0.04 + (i % 4) * 0.018)); } g.add(facing(marigold(0xff9a1a, 0.5), [1.55, 0.25, 0.9], 0.6), facing(marigold(0xffc23c, 0.42), [-1.5, 0.22, 1.0], 0.7), facing(marigold(0xff7a1a, 0.36), [-1.05, 0.2, 1.5], 0.8)); for (const [x, r] of [[-1.7, 0.6], [1.75, -0.5]]) g.add(leaf(x, 0.1, 0.5, r, 0x4f7f3f)); for (const [x, z] of [[0.95, 1.55], [1.25, 1.35]]) g.add(limb([x, 0.12, z], [x + 0.55, 0.18, z + 0.1], 0.12, M(0xd88c2c, { roughness: 0.9 }))); return g; },
  urli: () => { const g = G(mesh(lathe([[0.05, 0.1], [1.4, 0.15], [1.9, 0.55], [2.1, 0.75], [2.2, 0.72], [2.0, 0.5], [1.5, 0.2]]), GOLD()), ring(2.12, 0.09, GOLD(), [0, 0.76, 0]), mesh(new THREE.CircleGeometry(1.95, 64), M(0x9fd3d8, { roughness: 0.08, clearcoat: 1 }), [0, 0.62, 0], 1, [-Math.PI / 2, 0, 0])); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; g.add(facing(marigold([0xff9a1a, 0xffc23c, 0xff7a1a][i % 3], 0.36), [Math.cos(a) * 1.55, 0.64, Math.sin(a) * 1.55], 0)); } for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; g.add(facing(marigold(0xfff0c0, 0.3), [Math.cos(a) * 0.85, 0.64, Math.sin(a) * 0.85], 0)); } const d = diya(); d.position.set(0, 0.64, 0); d.scale.setScalar(0.9); g.add(d); return g; },
  kalash: () => { const g = G(mesh(lathe([[0.02, 0.1], [0.5, 0.12], [0.95, 0.5], [1.12, 1.05], [0.95, 1.6], [0.55, 1.92], [0.5, 2.08], [0.78, 2.22], [0.74, 2.28], [0.4, 2.2]]), GOLD()), ring(0.55, 0.1, GOLD(), [0, 0.1, 0]), ring(1.1, 0.06, M(0xc2182e), [0, 1.18, 0]), ring(1.12, 0.05, M(0xc2182e), [0, 0.95, 0]), ball(M(0x8a5428, { roughness: 0.95 }), [0, 2.85, 0], [0.52, 0.62, 0.52])); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; g.add(leaf(Math.cos(a) * 0.35, 2.15, Math.sin(a) * 0.35, 0, 0x4f8f45, a)); } g.add(tube([[-0.3, 3.2, 0.36], [0, 3.05, 0.52], [0.3, 3.2, 0.36]], 0.04, M(0xc2182e)), ball(M(0xc2182e), [0, 2.85, 0.52], [0.1, 0.13, 0.04])); g.add(mala(Array.from({ length: 9 }, (_, i) => { const a = -1.4 + (i / 8) * 2.8; return [Math.sin(a) * 0.86, 1.78 - Math.cos(a) * 0.12, Math.cos(a) * 0.86] as V; }), 14, 0.17)); return g; },
  toran: () => { const g = new THREE.Group(), n = 13; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 1.05, len = 3 + Math.round(Math.abs(i - 6) * 0.75); g.add(mala([[x, 0.05, 0.1], [x, -len * 0.25, 0.1], [x, -len * 0.52, 0.1]], len + 1, 0.3, i % 2 ? [0xfff0c0, 0xffd45a] : [0xff8a1a, 0xffb52e])); g.add(ball(M(0xc2182e), [x, -len * 0.52 - 0.34, 0.1], [0.1, 0.16, 0.1])); if (i < n - 1) { g.add(mala([[x, 0.05, 0.2], [x + 0.52, -0.5, 0.25], [x + 1.05, 0.05, 0.2]], 5, 0.22)); const l = leaf(x + 0.52, -0.15, -0.1, 0, 0x5a9148); l.rotation.set(Math.PI, 0, 0); l.scale.setScalar(1.15); g.add(l); } } return g; },
  mehndihand: () => new THREE.Group(),
  havan: () => { const g = new THREE.Group(), br = M(0xb5552f, { roughness: 0.9 }), cp = M(0xc9763a, { metalness: 0.6, roughness: 0.35 }); [[2.6, 0.32, 0.16], [2.2, 0.32, 0.48], [1.8, 0.34, 0.81]].forEach(([w, h, y], i) => g.add(mesh(new THREE.BoxGeometry(w, h, w, 4, 1, 4), i % 2 ? cp : br, [0, y, 0], 1, [0, Math.PI / 4, 0]))); for (let i = 0; i < 5; i++) { const a = i * 1.25; g.add(limb([Math.cos(a) * 0.75, 1.0, Math.sin(a) * 0.75], [-Math.cos(a) * 0.2, 1.5, -Math.sin(a) * 0.2], 0.13, M(0x6b3d22, { roughness: 1 }))); } for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; g.add(facing(marigold(i % 3 === 0 ? 0xc2182e : i % 2 ? 0xff9a1a : 0xffc23c, 0.24), [Math.cos(a) * 2.25, 0.12, Math.sin(a) * 2.25], 0.2)); } g.add(flame(0, 1.3, 0, 1.25)); for (const x of [-1.75, 1.75]) { const d = diya(); d.position.set(x, 0, 1.6); d.scale.setScalar(0.8); g.add(d); } return g; },
  mandap: () => { const g = new THREE.Group(), gold = GOLD(), cl = M(0xd9566a), iv = M(0xfff3e8); for (const x of [-4, 4]) for (const z of [0, -2.4]) { g.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, 7.6, 24), z ? iv : gold, [x, 3.8, z])); if (!z) { g.add(ball(gold, [x, 0.3, 0], [0.45, 0.35, 0.45]), tube(Array.from({ length: 60 }, (_, i) => [x + Math.cos(i * 0.5) * 0.27, 0.6 + i * 0.112, Math.sin(i * 0.5) * 0.27] as V), 0.09, M(0xff9a1a, { roughness: 0.9 }))); } } g.add(mesh(new THREE.BoxGeometry(9, 0.35, 3.2), gold, [0, 7.7, -1.1]), mesh(lathe([[3.2, 0], [3.3, 0.3], [2.6, 1.3], [1.1, 2.0], [0.3, 2.5], [0.02, 2.9]], 80), M(0xf6c6c4), [0, 7.8, -1.1], [1.25, 1, 0.45]), mesh(kalashFinial(0.8), gold, [0, 10.6, -1.1])); for (let i = 0; i < 5; i++) { const x0 = -4 + i * 1.6, sw = new THREE.PlaneGeometry(1.6, 1, 24, 8), p = sw.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k) / 1.6 + 0.5, w = 0.5 - p.getY(k); p.setXYZ(k, x0 + u * 1.6, 7.5 - w * (0.35 + Math.sin(u * Math.PI) * 0.75), 0.45 + Math.sin(w * 7) * 0.08); } sw.computeVertexNormals(); g.add(mesh(sw, i % 2 ? cl : M(0xf3a5ad)), facing(marigold(0xff9a1a, 0.34), [x0, 7.45, 0.6])); } g.add(facing(marigold(0xff9a1a, 0.34), [4, 7.45, 0.6])); for (const s of [-1, 1]) { const c = new THREE.PlaneGeometry(1.9, 6.6, 40, 24), p = c.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k), w = 0.5 - p.getY(k) / 6.6, pin = 1 - 0.62 * Math.exp(-Math.pow((w - 0.6) * 5, 2)); p.setXYZ(k, s * (3.15 + u * pin + (1 - pin) * 0.75), 7.3 - w * 6.6, 0.2 + Math.sin(u * 9) * 0.14 * pin); } c.computeVertexNormals(); g.add(mesh(c, M(0xf9d9d6)), ring(0.32, 0.07, gold, [s * 3.6, 3.35, 0.25], [Math.PI / 2, 0, 0])); } const bl: Bloom[] = []; for (const s of [-1, 1]) { bl.push(...arrange(9, [1.3, 0.9, 0.6], s + 5, PALETTE.rose, 0.8).map((b) => ({ ...b, p: b.p.add(v([s * 4, 7.6, 0.5])) })), ...arrange(7, [1.0, 0.7, 0.6], s + 9, PALETTE.rose, 0.75).map((b) => ({ ...b, p: b.p.add(v([s * 4.1, 0.5, 0.6])) }))); } bl.push(...arrange(8, [1.4, 0.6, 0.5], 33, PALETTE.rose, 0.75).map((b) => ({ ...b, p: b.p.add(v([0, 7.9, 0.6])) }))); g.add(buildBlooms(bl, false, true)); return g; },
  cake: () => { const g = new THREE.Group(), cr = M(0xfff4ee), pk = M(0xf4b9c2), gold = GOLD(); g.add(mesh(lathe([[0.02, 0], [0.9, 0.04], [0.5, 0.2], [0.35, 0.5], [2.0, 0.62], [2.0, 0.7], [0.02, 0.7]]), gold)); [[1.6, 1.1, 0.7, cr], [1.2, 1.0, 1.8, pk], [0.8, 0.9, 2.8, cr]].forEach(([r, h, y, m]) => { const R = r as number, H = h as number, Y = y as number; g.add(mesh(lathe([[0.02, 0], [R - 0.08, 0], [R, 0.08], [R, H - 0.1], [R - 0.1, H], [0.02, H]]), m as THREE.Material, [0, Y, 0])); for (let i = 0; i < Math.round(R * 18); i++) { const a = (i / Math.round(R * 18)) * 6.283; g.add(ball(m === cr ? pk : cr, [Math.cos(a) * R, Y + 0.08, Math.sin(a) * R], 0.1)); } for (let i = 0; i < Math.round(R * 10); i++) { const a = (i / Math.round(R * 10)) * 6.283; g.add(ball(gold, [Math.cos(a) * (R + 0.01), Y + H * 0.6, Math.sin(a) * (R + 0.01)], 0.04)); } }); const bl = [...arrange(4, [0.7, 0.5, 0.4], 3, PALETTE.rose, 0.55).map((b) => ({ ...b, p: b.p.add(v([-0.75, 1.95, 1.0])) })), ...arrange(3, [0.5, 0.4, 0.3], 4, PALETTE.rose, 0.45).map((b) => ({ ...b, p: b.p.add(v([0.55, 2.9, 0.75])) })), ...arrange(4, [0.8, 0.4, 0.4], 5, PALETTE.rose, 0.5).map((b) => ({ ...b, p: b.p.add(v([0.9, 0.95, 1.4])) }))]; g.add(buildBlooms(bl, false, true), heart(0, 4.25, 0, 0.42, 0xe8556f), limb([0, 3.6, 0.05], [0, 3.9, 0.05], 0.03, gold)); return g; },
  gifts: () => { const g = new THREE.Group(); const box = (x: number, y: number, z: number, w: number, h: number, c: number, rc: number, r: number) => { const q = new THREE.Group(); q.add(mesh(new THREE.BoxGeometry(w, h, w), M(c), [0, h / 2, 0]), mesh(new THREE.BoxGeometry(w * 1.08, h * 0.2, w * 1.08), M(c), [0, h * 0.95, 0]), mesh(new THREE.BoxGeometry(w * 0.18, h * 1.08, w * 1.1), M(rc, { roughness: 0.3 }), [0, h * 0.53, 0]), mesh(new THREE.BoxGeometry(w * 1.1, h * 1.08, w * 0.18), M(rc, { roughness: 0.3 }), [0, h * 0.53, 0])); for (const s of [-1, 1]) q.add(ring(w * 0.2, w * 0.06, M(rc, { roughness: 0.3 }), [s * w * 0.2, h * 1.2, 0], [0, 0, s * 0.5], [1, 0.75, 1])); q.add(ball(M(rc, { roughness: 0.3 }), [0, h * 1.14, 0], w * 0.09)); q.position.set(x, y, z); q.rotation.y = r; return q; }; g.add(box(-0.8, 0, 0, 1.7, 1.3, 0xd9a1b4, 0xfff0e0, 0.3), box(1.05, 0, 0.3, 1.3, 1.5, 0x6d3a7a, 0xf0c66b, -0.35), box(-0.65, 1.5, 0, 1.0, 0.8, 0xf7dfe0, 0xd9566a, -0.2), box(0.35, 0, 1.35, 0.8, 0.65, 0xf0c66b, 0x6d3a7a, 0.5)); return g; },
  moon: () => { const g = new THREE.Group(), sh = new THREE.Shape(); sh.absarc(0, 0, 2, 0.75, 5.55, false); sh.absarc(0.95, 0.08, 1.5, 5.15, 1.12, true); g.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.2, bevelSegments: 10, curveSegments: 60 }), M(0xffe3a0, { roughness: 0.4, emissive: 0x6a4a10 }))); const bk = M(0x7a4a2a); g.add(tube([[-1.3, 0.35, 0.62], [-1.15, 0.25, 0.64], [-1.0, 0.35, 0.62]], 0.045, bk), tube([[-1.0, -0.2, 0.62], [-0.82, -0.32, 0.6], [-0.62, -0.28, 0.55]], 0.04, bk), ball(M(0xf7a08a), [-1.35, -0.05, 0.58], [0.2, 0.13, 0.06])); for (const [x, y, s] of [[1.2, 1.0, 0.3], [1.6, -0.2, 0.2], [0.9, 0.1, 0.16]]) g.add(star(x, y, 0.2, s)); return g; },
  disco: () => { const g = new THREE.Group(); g.add(ball(M(0xd9a1c4, { metalness: 0.7, roughness: 0.2 }), [0, 0, 0], 1.46)); for (let i = 0; i < 17; i++) { const ph = ((i + 0.5) / 17) * Math.PI, n = Math.max(4, Math.round(Math.sin(ph) * 34)); for (let k = 0; k < n; k++) { const a = (k / n) * 6.283, q = mesh(new THREE.BoxGeometry(0.25, 0.25, 0.04), new THREE.MeshPhysicalMaterial({ color: [0xf8dfe8, 0xe6b5d0, 0xc9a6e0, 0xffe9c4][(i * 7 + k * 3) % 4], metalness: 0.9, roughness: 0.12 })); q.position.setFromSphericalCoords(1.5, ph, a); q.lookAt(q.position.clone().multiplyScalar(2)); g.add(q); } } g.add(mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.25, 24), GOLD(), [0, 1.6, 0]), limb([0, 1.7, 0], [0, 3.0, 0], 0.03, GOLD())); return g; },
  balloons: () => { const g = new THREE.Group(); [[0, 3.6, 0, 0xf4b0bd], [-1.1, 2.9, 0.3, 0xf0c66b], [1.1, 3.0, 0.2, 0xc9a6e0], [0.1, 2.3, 0.9, 0xfff0ea]].forEach(([x, y, z, c], i) => { const m = M(c as number, { roughness: 0.18, clearcoat: 1 }); if (i === 0) g.add(heart(x, y + 0.2, z, 0.95, 0xf0667e)); else g.add(ball(m, [x, y, z], [0.85, 1.0, 0.85]), mesh(new THREE.ConeGeometry(0.12, 0.16, 16), m, [x, y - 1.05, z])); g.add(tube([[x, y - 1.0, z], [x * 0.6, y - 1.9, z * 0.6], [0.05, 0.1, 0.2]], 0.018, M(0xfff6f0))); }); return g; },
  marigold: () => facing(marigold(0xffa01f, 1.4), [0, 0, 0]),
};
function star(x: number, y: number, z: number, s: number) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + Math.PI / 2, r = i % 2 ? 0.5 : 1; sh[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } return mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.15, bevelSegments: 6 }), M(0xffdf8a, { emissive: 0x5a3d08 }), [x, y, z], s); }
function leaf(x: number, y: number, z: number, rz: number, c: number, ry = 0) { const g = new THREE.SphereGeometry(1, 24, 16); const m = mesh(g, M(c, { roughness: 0.5 }), [0, 0.45, 0.12], [0.2, 0.55, 0.05], [0.35, 0, 0]); const q = G(m); q.position.set(x, y, z); q.rotation.set(0, Math.PI / 2 - ry, rz); return q; }
function flame(x: number, y: number, z: number, s: number) { const f = (r: number, c: number, h: number, e: number) => mesh(lathe([[0.02, 0], [r, h * 0.22], [r * 0.82, h * 0.5], [r * 0.3, h * 0.82], [0.01, h]]), new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: e, roughness: 0.4 })); const a = f(0.85, 0xff6a14, 2.5, 0.55), b = f(0.6, 0xffa726, 1.9, 0.7), c = f(0.34, 0xfff0a0, 1.2, 0.9); b.position.z = 0.35; c.position.z = 0.62; const l = f(0.4, 0xff7d1c, 1.5, 0.55), r = f(0.36, 0xff7d1c, 1.3, 0.55); l.position.set(-0.62, 0, 0.1); l.rotation.z = 0.22; r.position.set(0.62, 0, 0.1); r.rotation.z = -0.22; const q = G(a, b, c, l, r); q.position.set(x, y, z); q.scale.setScalar(s); return q; }
function diya() { return G(mesh(lathe([[0.02, 0], [0.3, 0.02], [0.52, 0.28], [0.48, 0.32], [0.3, 0.14], [0.02, 0.1]]), M(0xc9703a)), flame(0, 0.28, 0.05, 0.22)); }
