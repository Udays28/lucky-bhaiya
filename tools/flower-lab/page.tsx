"use client";
import { useEffect } from "react";
import * as THREE from "three";
import { arrange, buildBlooms, PALETTE, type Bloom } from "@/three/flowers";
export default function Lab() {
  useEffect(() => {
    const W = window as unknown as { __art: Record<string, string> }; W.__art = {};
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.toneMapping = THREE.NeutralToneMapping; r.setPixelRatio(1);
    for (const tone of ["rose", "haldi", "night"] as const) for (const kind of ["cluster", "corner"] as const) {
      const s = new THREE.Scene(), pal = PALETTE[tone], list: Bloom[] = [], V = (x: number, y: number) => new THREE.Vector3(x, y, 0);
      const add = (n: number, size: [number, number, number], x: number, y: number, seed: number, sc = 1) => list.push(...arrange(n, size, seed, pal, sc).map((b) => ({ ...b, p: b.p.add(V(x, y)) })));
      let w = 12, h = 6.4, pw = 1200, ph = 640;
      if (kind === "cluster") { add(16, [2.6, 1.5, 1.2], 0, -0.3, 1, 1.15); add(9, [1.7, 1, 0.9], -2.9, -0.8, 2, 0.95); add(9, [1.7, 1, 0.9], 2.9, -0.8, 3, 0.95); add(4, [1, 0.6, 0.5], -4.5, -1.1, 4, 0.7); add(4, [1, 0.6, 0.5], 4.5, -1.1, 5, 0.7); }
      else { w = h = 9; pw = ph = 900; add(14, [2.1, 2, 1.1], -2.6, 2.6, 6, 1.1); add(8, [1.7, 1, 0.8], 0.6, 3.5, 7, 0.9); add(8, [1, 1.7, 0.8], -3.5, -0.6, 8, 0.9); add(3, [0.8, 0.5, 0.4], 2.7, 3.6, 9, 0.65); add(3, [0.5, 0.8, 0.4], -3.6, -2.7, 10, 0.65); }
      s.add(buildBlooms(list, false, true)); s.add(new THREE.HemisphereLight(0xffffff, 0xf0d2c8, 2.1)); const d = new THREE.DirectionalLight(0xfff4ea, 1.9); d.position.set(-6, 8, 4); s.add(d);
      const c = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 50); c.position.z = 20; r.setSize(pw, ph); r.setClearColor(0, 0); r.render(s, c);
      W.__art[`${kind}-${tone}`] = r.domElement.toDataURL("image/webp", 0.88);
    }
    document.title = "done";
  }, []);
  return null;
}
