"use client";
import { useEffect } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as T from "./toys";

/** Soft studio render: many jittered shadowed lights averaged in float, like clay under a big softbox. */
export default function Lab() {
  useEffect(() => { (async () => {
    const W = window as unknown as { __art: Record<string, string>; __done: boolean }; W.__art = {};
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setPixelRatio(1);
    const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    const only = new URLSearchParams(location.search).get("only")?.split(",");
    const jobs: [string, () => THREE.Object3D, number, number, number?][] = [
      ["couple-haldi", () => T.couple("haldi"), 1000, 900], ["couple-phere", () => T.couple("phere"), 1000, 900], ["couple-reception", () => T.couple("reception"), 1000, 960],
      ["saloni", () => T.bride("phere", "heart"), 700, 820], ["abhay", () => T.groom("phere", "heart"), 700, 860], ["elephant", () => { const e = T.elephant(); e.rotation.y = 0.5; return e; }, 800, 720], ["elephant-y", () => { const e = T.elephant(0xff9d1f); e.rotation.y = 0.5; return e; }, 800, 720],
      ...Object.keys(T.props).filter((k) => k !== "mehndihand").map((k) => [k, T.props[k], ...(({ toran: [1400, 520], mandap: [1200, 1260], cake: [620, 900], moon: [620, 660], disco: [460, 660], balloons: [560, 800], marigold: [300, 300], kalash: [520, 700], urli: [800, 420], havan: [800, 720], gifts: [760, 620], haldibowl: [800, 560] } as Record<string, number[]>)[k] ?? [700, 700])] as [string, () => THREE.Object3D, number, number]),
    ];
    for (const [name, make, pw, ph] of jobs) {
      if (only && !only.includes(name)) continue;
      const s = new THREE.Scene(), o = make(); s.add(o); s.environment = env; s.environmentIntensity = 0.45;
      o.traverse((m) => { const q = m as THREE.Mesh; if (q.isMesh) q.castShadow = q.receiveShadow = true; });
      o.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(o), c = bb.getCenter(new THREE.Vector3()), el = name === "toran" || name === "moon" || name === "disco" ? 0 : name === "urli" || name === "havan" ? 0.32 : 0.12, size = bb.getSize(new THREE.Vector3()), R = size.length() / 2;
      const cam = new THREE.PerspectiveCamera(16, pw / ph, 0.1, 400), D = 40; cam.position.set(c.x, c.y + Math.sin(el) * D, c.z + Math.cos(el) * D); cam.lookAt(c); cam.updateMatrixWorld();
      // fit exactly: project bounds of every vertex
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const p = new THREE.Vector3(), im = new THREE.Matrix4(); cam.updateProjectionMatrix();
      const pj = (w: THREE.Vector3) => { w.project(cam); x0 = Math.min(x0, w.x); x1 = Math.max(x1, w.x); y0 = Math.min(y0, w.y); y1 = Math.max(y1, w.y); };
      o.traverse((m) => { const q = m as THREE.InstancedMesh; if (!q.isMesh) return; const a = q.geometry.attributes.position, st = Math.max(1, Math.floor(a.count / 60)); for (let k = 0; k < (q.isInstancedMesh ? q.count : 1); k++) { if (q.isInstancedMesh) q.getMatrixAt(k, im); for (let i = 0; i < a.count; i += st) { p.fromBufferAttribute(a, i); if (q.isInstancedMesh) p.applyMatrix4(im); pj(p.applyMatrix4(q.matrixWorld)); } } });
      const k = Math.max(x1 - x0, y1 - y0) / 2 * (name.startsWith("elephant") ? 1.16 : 1.04); cam.setViewOffset(1000, 1000, 500 + ((x0 + x1) / 4) * 1000 - 500 * k, 500 - ((y0 + y1) / 4) * 1000 - 500 * k, 1000 * k, 1000 * k); cam.aspect = pw / ph; cam.updateProjectionMatrix();
      cam.projectionMatrix.elements[0] = cam.projectionMatrix.elements[0]; 
      const L = new THREE.DirectionalLight(0xffffff, 1); L.castShadow = true; L.shadow.mapSize.setScalar(1024); L.shadow.bias = -0.0005; L.shadow.normalBias = 0.02; const sc = L.shadow.camera; sc.left = sc.bottom = -R * 1.1; sc.right = sc.top = R * 1.1; sc.near = 1; sc.far = 80; L.target.position.copy(c); s.add(L, L.target);
      const rt = new THREE.WebGLRenderTarget(pw, ph, { type: THREE.HalfFloatType, samples: 4 }), acc = new THREE.WebGLRenderTarget(pw, ph, { type: THREE.FloatType });
      const N = 60, quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new THREE.Scene();
      const add = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, k: { value: 1 / N } }, vertexShader: "varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: "varying vec2 u; uniform sampler2D t; uniform float k; void main(){ gl_FragColor=texture2D(t,u)*k; }", blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), add); qs.add(quad); r.autoClear = false;
      r.setRenderTarget(acc); r.setClearColor(0, 0); r.clear();
      for (let i = 0; i < N; i++) {
        const a = i * 2.39996, key = i % 3 === 0, d = key ? new THREE.Vector3(-0.55 + Math.cos(a) * 0.22, 0.8 + Math.sin(a) * 0.15, 0.95) : new THREE.Vector3(Math.cos(a) * Math.sqrt((i + 0.5) / N), 0.02 + 0.9 * (1 - (i + 0.5) / N), Math.sin(a) * Math.sqrt((i + 0.5) / N) + 0.6);
        L.position.copy(c).add(d.normalize().multiplyScalar(30)); L.color.set(key ? 0xfff1e0 : i % 2 ? 0xffe6e6 : 0xf1ecff); L.intensity = key ? 3.7 : 2.1;
        r.shadowMap.needsUpdate = true; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(s, cam);
        r.setRenderTarget(acc); quad.material = add; r.render(qs, quadCam);
      }
      const out = new THREE.ShaderMaterial({ uniforms: { t: { value: acc.texture } }, vertexShader: add.vertexShader, fragmentShader: "varying vec2 u; uniform sampler2D t; void main(){ vec4 c=texture2D(t,u); vec3 l=c.rgb/max(c.a,1e-4); l=l/(1.+max(vec3(0.),l-.82)*.55); vec3 g=mix(l*12.92,1.055*pow(max(l,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,l)); gl_FragColor=vec4(min(g,1.)*c.a,c.a); }", depthTest: false, transparent: true, blending: THREE.NoBlending });
      quad.material = out; r.setRenderTarget(null); r.setSize(pw, ph); r.setClearColor(0, 0); r.clear(); r.render(qs, quadCam);
      W.__art[name] = r.domElement.toDataURL("image/webp", 0.9); rt.dispose(); acc.dispose();
      await new Promise((f) => setTimeout(f, 20));
    }
    W.__done = true;
  })().catch((e) => { document.title = "ERR " + e.message; console.error(e); }); }, []);
  return null;
}
