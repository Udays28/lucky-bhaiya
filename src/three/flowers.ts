import * as THREE from "three";
import { rng } from "./textures";

/** A garden rose: petals on the golden angle, opening outwards. Vertex colour darkens the heart. */
export function roseGeometry(petals = 24, gu = 4, gv = 5) {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (let i = 0; i < petals; i++) {
    const t = i / (petals - 1), a = i * 2.39996, tilt = 0.05 + Math.pow(t, 1.15) * 1.22, r0 = 0.02 + t * 0.2, w = 0.22 + t * 0.3, h = 0.46 + t * 0.12, base = pos.length / 3;
    for (let v = 0; v <= gv; v++) for (let u = 0; u <= gu; u++) {
      const U = (u / gu) * 2 - 1, V = v / gv;
      const width = w * Math.pow(Math.sin(Math.PI * (0.14 + 0.74 * V)), 0.55);
      const lat = U * width, curl = Math.pow(V, 4) * (0.06 + 0.16 * t);
      const rad = r0 + V * h * Math.sin(tilt) + curl - U * U * width * (0.75 - 0.4 * t);
      const y = V * h * Math.cos(tilt) * 1.05 - curl * 0.55 + (1 - t) * 0.1 - U * U * 0.05 * V;
      pos.push(Math.cos(a) * rad - Math.sin(a) * lat, y, Math.sin(a) * rad + Math.cos(a) * lat);
      const k = 0.5 + 0.5 * Math.min(1, V * 0.8 + t * 0.4); col.push(Math.pow(k, 0.55), k, k * 0.5 + Math.pow(k, 0.7) * 0.5);
    }
    for (let v = 0; v < gv; v++) for (let u = 0; u < gu; u++) { const q = base + v * (gu + 1) + u; idx.push(q, q + 1, q + gu + 1, q + 1, q + gu + 2, q + gu + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export function leafGeometry() {
  const g = new THREE.PlaneGeometry(0.36, 0.9, 2, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 0.9 + 0.5, x = p.getX(i) * Math.pow(Math.sin(Math.PI * (0.04 + 0.95 * v)), 0.8); p.setXYZ(i, x, v * 0.9, Math.abs(x) * 0.45 - v * v * 0.22); }
  g.computeVertexNormals(); return g;
}

export interface Bloom { p: THREE.Vector3; n: THREE.Vector3; s: number; c?: number; kind: "rose" | "leaf" | "bud" }
export const PALETTE = { rose: [0xfff3ec, 0xf6cfca, 0xeeb0b2, 0xfbe3dc, 0xe5949c, 0x9a2340, 0xfff8f2, 0xf3c3bf], haldi: [0xfff3d0, 0xffd36a, 0xf9b233, 0xfffaf0, 0xf6c04d], night: [0xfaf1ea, 0xe9cfd4, 0x6e1c44, 0xd7a8b5, 0x3f1636] };

/** scatter a full, slightly wild arrangement inside an ellipsoid */
export function arrange(n: number, size: [number, number, number], seed: number, palette: number[], scale = 1): Bloom[] {
  const R = rng(seed), out: Bloom[] = [];
  const place = (kind: Bloom["kind"], reach: number, s: number) => {
    const a = R() * Math.PI * 2, q = Math.sqrt(R()) * reach, x = Math.cos(a) * q, y = Math.sin(a) * q, z = Math.sqrt(Math.max(0, 1.02 - q * q));
    const nrm = new THREE.Vector3(x * 0.9 + (R() - 0.5) * 0.4, y * 0.9 + 0.15 + (R() - 0.5) * 0.4, 0.55 + z * 0.5).normalize();
    out.push({ kind, p: new THREE.Vector3(x * size[0], y * size[1], z * size[2] * (kind === "leaf" ? -0.1 : kind === "bud" ? 0.8 : 1)), n: nrm, s: s * scale, c: palette[Math.floor(R() * palette.length)] });
  };
  for (let i = 0; i < n * 2.6; i++) place("rose", 1, i < n * 0.5 ? 1 + R() * 0.45 : 0.35 + R() * 0.5);
  for (let i = 0; i < n * 1.3; i++) place("leaf", 1.28, 0.9 + R() * 0.8);
  for (let i = 0; i < n * 2; i++) place("bud", 1.3, 0.05 + R() * 0.07);
  return out;
}

/** roses never grow through each other: keep the largest, drop any that would overlap it */
function settle(list: Bloom[]) {
  const roses = list.filter((b) => b.kind === "rose").sort((a, b) => b.s - a.s), kept: Bloom[] = [];
  for (const r of roses) if (kept.every((k) => k.p.distanceTo(r.p) > (k.s + r.s) * 0.43)) kept.push(r);
  return [...kept, ...list.filter((b) => b.kind !== "rose")];
}

export function buildBlooms(raw: Bloom[], low: boolean, hi = false) {
  const list = settle(raw);
  const g = new THREE.Group(), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const mk = (kind: Bloom["kind"], geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const l = list.filter((b) => b.kind === kind); if (!l.length) return;
    const m = new THREE.InstancedMesh(geo, mat, l.length);
    l.forEach((b, i) => { o.position.copy(b.p); o.quaternion.setFromUnitVectors(up, b.n); o.rotateY(i * 1.7); o.scale.setScalar(b.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, kind === "leaf" ? c.set([0x6f8a64, 0x54714f, 0x8fa37f][i % 3]) : c.set(b.c ?? 0xffffff)); });
    m.frustumCulled = false; g.add(m);
  };
  mk("rose", hi ? roseGeometry(30, 8, 8) : low ? roseGeometry(11, 2, 2) : roseGeometry(15, 2, 3), low ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.72, envMapIntensity: 0.9 }));
  mk("leaf", leafGeometry(), low ? new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }));
  mk("bud", new THREE.IcosahedronGeometry(1, low ? 0 : 1), new THREE.MeshStandardMaterial({ roughness: 0.7 }));
  return g;
}
