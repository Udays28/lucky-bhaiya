import * as THREE from "three";
import * as T from "./textures";
import * as B from "./builders";
import { arrange, buildBlooms, PALETTE, type Bloom } from "./flowers";

/** Every value here is driven from outside (GSAP / scroll). */
export class StageState {
  active = true;
  door = 0; enter = 0;
  hero = 0; temple = 0; closing = 0;
  scene: "door" | "hero" | "jain" | "closing" = "door";
}
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, smooth = (t: number) => t * t * (3 - 2 * t);

export class Stage {
  s = new StageState();
  low: boolean;
  private r: THREE.WebGLRenderer;
  private cam = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  private time = { value: 0 }; private px = { value: 1 }; private last = performance.now();
  private temple = new THREE.Scene(); private palace = new THREE.Scene();
  private raf = 0; private mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  private tick: ((t: number) => void)[] = [];
  private mats!: ReturnType<Stage["materials"]>; private env!: THREE.Texture;
  private frameAvg = 16; private slow = 0; private ratio = 1; private needsFrame = true; private shadowReady = false;
  private pSky!: THREE.ShaderMaterial;
  private leafL!: THREE.Group; private leafR!: THREE.Group; private doorGroup!: THREE.Group; private doorGlow!: THREE.MeshBasicMaterial;
  private arches = new THREE.Group(); private fairy!: THREE.ShaderMaterial; private petals!: THREE.ShaderMaterial; private candle!: THREE.ShaderMaterial; private globeMat!: THREE.MeshStandardMaterial;
  private sun!: THREE.DirectionalLight; private hemi!: THREE.HemisphereLight; private lamp!: THREE.PointLight; private garden!: THREE.MeshBasicMaterial; private sunGlow!: THREE.SpriteMaterial;

  constructor(canvas: HTMLCanvasElement) {
    this.low = matchMedia("(pointer: coarse)").matches || innerWidth < 820;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: false, powerPreference: "high-performance" });
    this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 1;
    this.r.setClearColor(0xf8ebe3);
    this.r.shadowMap.enabled = true; this.r.shadowMap.autoUpdate = false;
    this.ratio = Math.min(devicePixelRatio, this.low ? 1.2 : 1.35);
    this.env = this.makeEnv(); this.mats = this.materials();
    this.buildPalace(); this.buildTemple();
    addEventListener("resize", this.resize); addEventListener("pointermove", this.onMove, { passive: true });
    this.resize(); this.prewarm(); this.loop();
  }
  dispose() { cancelAnimationFrame(this.raf); removeEventListener("resize", this.resize); removeEventListener("pointermove", this.onMove); this.r.dispose(); this.r.forceContextLoss(); }

  private onMove = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; this.mouse.tx = (e.clientX / innerWidth) * 2 - 1; this.mouse.ty = (e.clientY / innerHeight) * 2 - 1; };
  private lastW = 0; private sw = 0; private sh = 0; private sr = 0; private v = { hero: 0, temple: 0, closing: 0, scene: "" };
  private resize = () => {
    const w = innerWidth; let h = innerHeight;
    // ignore the mobile address bar sliding in and out
    if (this.low && w === this.lastW && h < this.r.domElement.clientHeight + 130 && h > this.r.domElement.clientHeight - 130) { this.needsFrame = true; }
    this.lastW = w; h = this.r.domElement.clientHeight || h;
    if (w === this.sw && h === this.sh && this.ratio === this.sr) return; // nothing really changed: touching the canvas would stutter
    this.sw = w; this.sh = h; this.sr = this.ratio;
    this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false);
    this.cam.clearViewOffset(); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.px.value = h * this.ratio;
    this.needsFrame = true;
  };
  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now(), raw = now - this.last, dt = Math.min(raw / 1000, 0.05); this.last = now;
    if (!this.s.active && !this.needsFrame) return;
    this.needsFrame = false;
    this.frame(dt);
    // if frames run long, lower the 3D resolution a step until they do not
    if (raw < 70) this.frameAvg = lerp(this.frameAvg, raw, 0.06);
    const capped = Math.abs(raw - 33.3) < 2.2; // low-power mode holds phones at a steady 30: not our load
    this.slow = raw >= 70 || capped ? this.slow : this.frameAvg > 19 ? this.slow + 1 : 0;
    if (this.slow > 50 && this.ratio > 0.8) { this.ratio = Math.max(0.8, this.ratio * 0.87); this.slow = 0; this.frameAvg = 16; this.resize(); }
  };
  /** upload every texture and shader behind the loading screen, so no scene stutters on first sight */
  private prewarm() {
    // drawn to the real canvas: rendering into a texture would compile a different set of shaders
    for (const scene of ["hero", "closing", "jain", "door"] as const) { this.s.scene = scene; this.s.enter = scene === "hero" ? 1 : 0; this.frame(0); }
    this.s.enter = 0;
  }
  private frame(dt: number) {
    this.time.value += dt; const t = this.time.value;
    this.mouse.x = lerp(this.mouse.x, this.mouse.tx, 0.04); this.mouse.y = lerp(this.mouse.y, this.mouse.ty, 0.04);
    { // glide towards the scroll position so uneven touch events still look like one camera move
      const v = this.v, s = this.s, k = v.scene !== s.scene || dt === 0 ? 1 : 1 - Math.exp(-dt * (this.low ? 9 : 16)); v.scene = s.scene;
      v.hero += (s.hero - v.hero) * k; v.temple += (s.temple - v.temple) * k; v.closing += (s.closing - v.closing) * k;
    }
    for (const f of this.tick) f(t);
    this.updateState();
    const jain = this.s.scene === "jain";
    if (jain && !this.shadowReady) { this.shadowReady = true; this.r.shadowMap.needsUpdate = true; }
    this.r.render(jain ? this.temple : this.palace, this.cam);
  }

  private look = V3();
  private updateState() {
    const s = { ...this.s, hero: this.v.hero, temple: this.v.temple, closing: this.v.closing }, c = this.cam, portrait = c.aspect < 0.8 ? 1 : 0, mid = clamp((1.5 - c.aspect) / 0.9, 0, 1), mx = this.mouse.x, my = this.mouse.y;
    c.clearViewOffset();
    const W = Math.round(1000 * c.aspect), shift = (x: number, y: number) => c.setViewOffset(W, 1000, (x * W) / 100, y * 10, W, 1000);
    let fov = 42;
    if (s.scene === "jain") {
      const p = smooth(clamp(s.temple, 0, 1)), d = lerp(46, portrait ? 45 : 33, p) * (1 + mid * 0.32 + portrait * 0.12), a = lerp(-0.62, 0.3, p);
      c.position.set(Math.sin(a) * d + mx * 0.8, lerp(4.2, 8.5, p) - my * 0.4, Math.cos(a) * d + 2);
      this.look.set(0, lerp(9, 8.5, p), 0);
      if (portrait) shift(0, -30); else shift(-20, -3);
    } else {
      const night = s.scene === "closing" ? 1 : 0, hall = s.scene !== "door";
      this.leafL.rotation.y = -s.door * 1.8; this.leafR.rotation.y = s.door * 1.8;
      this.doorGlow.opacity = s.door * 0.5 * (1 - smooth(s.enter));
      this.arches.visible = !night;
      this.pSky.uniforms.uNight.value = night;
      (this.palace.fog as THREE.FogExp2).color.set(night ? 0x3b2138 : 0xf6dcd0); (this.palace.fog as THREE.FogExp2).density = night ? 0.007 : 0.0075;
      this.palace.environmentIntensity = night ? lerp(0.26, 0.5, clamp(s.closing * 1.6, 0, 1)) : 0.58;
      this.sun.intensity = night ? 0.22 : 1.5; this.sun.color.set(night ? 0xc9a0b8 : 0xffeedd); this.hemi.intensity = (night ? 0.2 : 0.3) + (this.low ? (night ? 0.35 : 1.0) : 0);
      this.lamp.position.set(0, 8, hall ? c.position.z - 14 : 56); this.lamp.intensity = night ? 150 : hall ? 14 : 4 + s.door * 12;
      this.fairy.uniforms.uOn.value = night ? clamp(s.closing * 2.4, 0.15, 1) : 0; this.candle.uniforms.uOn.value = night ? 1 : 0.8;
      this.globeMat.emissiveIntensity = night ? 1.5 : 0.35; this.garden.color.set(night ? 0xd08f70 : 0xffffff); this.sunGlow.opacity = night ? 0.22 : 0.5;
      this.petals.uniforms.uAmount.value = night ? 1 : hall ? 0.5 : 0.28;
      if (!hall) {
        const e = s.enter < 0.5 ? 4 * s.enter ** 3 : 1 - Math.pow(-2 * s.enter + 2, 3) / 2;
        c.position.set(mx * 0.6 * (1 - e), lerp(6.2, 4.4, e) - my * 0.25 * (1 - e), lerp(50 + 25 * (1 + mid * 0.14), 44, e));
        this.look.set(0, lerp(6.7, 6, e), lerp(48, 0, e)); fov = 42 + Math.sin(e * Math.PI) * 12;
        if (s.enter === 0) shift(0, portrait ? 11 : 11);
      } else if (night) {
        const p = smooth(clamp(s.closing, 0, 1));
        c.position.set(Math.sin(p * 1.1 - 0.55) * 5 + mx * 0.8, lerp(3, 8.5, p) - my * 0.4, lerp(0, 24 + mid * 12, p));
        this.look.set(0, lerp(7, 9.5, p), -30); shift(0, portrait ? -14 : -9);
      } else {
        const p = clamp(s.hero, 0, 1), z = lerp(45.5, -6, p);
        c.position.set(Math.sin(p * Math.PI * 2) * 0.9 + mx * 0.8, 4.2 + Math.sin(p * Math.PI) * 1.2 - my * 0.4, z);
        this.look.set(mx * 0.5, lerp(5.6, 6.6, p), z - 30); fov = 46;
      }
      this.doorGroup.visible = !hall || (!night && c.position.z > 42);
    }
    c.fov = portrait ? fov + 12 : fov; c.lookAt(this.look); c.updateProjectionMatrix();
  }

  /* ── shared ── */
  private makeEnv() {
    const sc = new THREE.Scene();
    sc.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying vec3 p; void main(){ float h=p.y; vec3 c=mix(vec3(.62,.48,.42), vec3(1.,.86,.76), smoothstep(-.5,.1,h)); c=mix(c, vec3(.82,.82,.95), smoothstep(.1,.8,h)); gl_FragColor=vec4(c,1.); }" })));
    const lamp = (x: number, y: number, z: number, w: number, h: number, i: number, col = 0xfff2e2) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
    lamp(0, 30, 10, 16, 16, 4); lamp(-28, 12, 14, 5, 22, 5); lamp(28, 10, 10, 5, 22, 4, 0xffd9c0);
    const pm = new THREE.PMREMGenerator(this.r), t = pm.fromScene(sc, 0.03).texture; pm.dispose(); return t;
  }
  private materials() {
    return {
      gold: new THREE.MeshStandardMaterial({ color: 0xe3bd86, metalness: 1, roughness: 0.26 }),
      ivory: this.low ? new THREE.MeshLambertMaterial({ color: 0xfaf1e8 }) : new THREE.MeshStandardMaterial({ color: 0xfaf1e8, roughness: 0.62 }),
      wine: new THREE.MeshStandardMaterial({ color: 0x86203c, roughness: 0.34, metalness: 0.1 }),
      blush: this.low ? new THREE.MeshLambertMaterial({ color: 0xf5e4dc }) : new THREE.MeshStandardMaterial({ color: 0xf5e4dc, roughness: 0.66 }),
      pearl: this.low ? new THREE.MeshLambertMaterial({ color: 0xfdf8f2 }) : new THREE.MeshStandardMaterial({ color: 0xfdf8f2, roughness: 0.3, metalness: 0.04 }),
    };
  }
  private flames(points: number[], size: number, opts: { color?: number } = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    const ph = new Float32Array(points.length / 3).map((_, i) => (i * 1.618) % 6.28);
    g.setAttribute("ph", new THREE.BufferAttribute(ph, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { t: this.time, px: this.px, size: { value: size }, map: { value: this.glowTex }, uOn: { value: 1 }, col: { value: new THREE.Color(opts.color ?? 0xffc878) } },
      vertexShader: `attribute float ph; uniform float t,px,size,uOn; varying float a;
        void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); float f=.82+.18*sin(t*7.+ph*9.)*sin(t*3.1+ph*5.);
        a=f*clamp(uOn*1.6-fract(ph*.73)*.6,0.,1.); gl_PointSize=size*px*f/(-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 col; varying float a; void main(){ vec4 c=texture2D(map,gl_PointCoord); gl_FragColor=vec4(col*c.rgb*1.5, c.a*a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false;
    return { p, m };
  }
  private glowTex = T.glow();
  private inst(geo: THREE.BufferGeometry, mat: THREE.Material, list: { p: [number, number, number]; ry?: number; s?: number }[]) {
    const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
    list.forEach((l, i) => { o.position.set(...l.p); o.rotation.set(0, l.ry ?? 0, 0); o.scale.setScalar(l.s ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.frustumCulled = false;
    return m;
  }
  private sky(scene: THREE.Scene, frag: string) {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: { t: this.time, uDay: { value: 0 }, uLit: { value: 0 }, uNight: { value: 0 } },
      vertexShader: "varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `varying vec3 p; uniform float t,uDay,uNight,uLit; float h3(vec3 q){return fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);} 
        float stars(vec3 d){ vec3 q=floor(d*300.); float h=h3(q); return step(.9978,h)*(.5+.5*sin(t*1.5+h*900.)); }
        void main(){ float h=p.y; vec3 c; ${frag} gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 24), m); mesh.renderOrder = -10; mesh.frustumCulled = false;
    scene.add(mesh); return m;
  }

  private dust(n: number, size: [number, number, number], pos: [number, number, number]) {
    const R = T.rng(n), g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), q = new Float32Array(n);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) a[i * 3 + k] = (R() - 0.5) * size[k] + pos[k]; q[i] = R(); }
    g.setAttribute("position", new THREE.BufferAttribute(a, 3)); g.setAttribute("rnd", new THREE.BufferAttribute(q, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: this.time, px: this.px, h: { value: size[1] }, y0: { value: pos[1] - size[1] / 2 } },
      vertexShader: `attribute float rnd; uniform float t,px,h,y0; varying float a; void main(){ vec3 p=position; p.y=y0+mod(p.y-y0+t*(.15+rnd*.35),h); p.x+=sin(t*.3+rnd*30.)*.7; vec4 mv=modelViewMatrix*vec4(p,1.); a=(.3+.7*pow(.5+.5*sin(t*(1.+rnd)+rnd*60.),3.))*smoothstep(0.,2.,p.y-y0); gl_PointSize=clamp(px*.0035*(.5+rnd)*12./(-mv.z),1.,14.); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying float a; void main(){ float g=smoothstep(1.,0.,length(gl_PointCoord-.5)*2.); gl_FragColor=vec4(1.,.78,.4,a*g*.8);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  }

  /* ── the aisle ── */
  private buildPalace() {
    const S = this.palace, M = this.mats, low = this.low; S.environment = this.env; S.fog = new THREE.FogExp2(0xf6dcd0, 0.0075);
    this.pSky = this.sky(S, `
      vec3 day=mix(vec3(1.,.86,.72),vec3(.97,.76,.72),smoothstep(0.,.2,h)); day=mix(day,vec3(.70,.70,.86),smoothstep(.16,.75,h)); day+=vec3(.25,.16,.08)*exp(-length(p-normalize(vec3(0.,.12,-1.)))*3.);
      vec3 night=mix(vec3(.68,.32,.30),vec3(.26,.10,.18),smoothstep(0.,.25,h)); night=mix(night,vec3(.06,.03,.075),smoothstep(.15,.7,h)); night+=stars(p)*vec3(.9,.85,.8)*smoothstep(.1,.4,h);
      c=mix(day,night,uNight);`);
    const real = new THREE.Group(); S.add(real);
    const add = <X extends THREE.Object3D>(m: X) => { real.add(m); return m; }, single = (g: THREE.BufferGeometry, m: THREE.Material) => add(new THREE.Mesh(g, m));
    type L = { p: [number, number, number]; ry?: number };
    // side arcades
    const sides: L[] = []; for (let i = 0; i < 9; i++) { const z = 44 - i * 8; sides.push({ p: [-10.5, 0, z], ry: Math.PI / 2 }, { p: [10.5, 0, z], ry: -Math.PI / 2 }); }
    const op: B.Opening = { x: 0, w: 5.2, spring: 4.4, rise: 2.8, plain: true };
    add(this.inst(B.archWall(8, 9, 0.8, [op]), M.ivory, sides));
    add(this.inst(B.merge([B.archTrim(op, 0.055, 0.46, low ? 36 : 60), B.box(8, 0.07, 0.9, 0, 9.05, 0)]), M.gold, sides));
    add(this.inst(B.box(8, 0.5, 1.3, 0, 9.3, 0), M.blush, sides));
    this.garden = new THREE.MeshBasicMaterial({ map: T.garden(), fog: true });
    add(this.inst(new THREE.PlaneGeometry(8, 9).translate(0, 4.5, -2), this.garden, sides));
    // arches over the aisle
    const bo: B.Opening = { x: 0, w: 11.6, spring: 5.8, rise: 5.4, plain: true }, az = [37, 25, 13, 1, -11], al: L[] = az.map((z) => ({ p: [0, 0, z] }));
    const outer = (() => { // a slim freestanding arch: outer curve minus inner curve
      const sh = new THREE.Shape(), cO = B.archCurve({ ...bo, w: 14, spring: 5.8, rise: 6.5 }).getPoints(48), cI = B.archCurve(bo).getPoints(48);
      cO.forEach((q, i) => sh[i ? "lineTo" : "moveTo"](q.x, q.y)); cI.reverse().forEach((q) => sh.lineTo(q.x, q.y));
      return new THREE.ExtrudeGeometry(sh, { depth: 0.9, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }).translate(0, 0, -0.45);
    })();
    const ar = new THREE.Group(); ar.add(this.inst(outer, M.pearl, al), this.inst(B.merge([B.archTrim(bo, 0.07, 0.52, low ? 50 : 90), B.archTrim({ ...bo, w: 14, rise: 6.5 }, 0.07, 0.52, low ? 50 : 90)]), M.gold, al));
    this.arches.add(ar); S.add(this.arches);
    // glowing globes
    const R = T.rng(9), gl: { p: [number, number, number]; s: number }[] = [], cords: L[] = [];
    for (const z of [43, 31, 19, 7, -5]) for (let k = 0; k < 7; k++) { const x = (k - 3) * 1.35 + (R() - 0.5) * 0.5, y = 8 + R() * 2.4 + Math.abs(k - 3) * -0.25; gl.push({ p: [x, y, z + (R() - 0.5) * 3], s: 0.2 + R() * 0.24 }); cords.push({ p: [x, y + 6, gl[gl.length - 1].p[2]] }); }
    this.globeMat = new THREE.MeshStandardMaterial({ color: 0xfff3e4, emissive: 0xffd9a8, emissiveIntensity: 0.35, roughness: 0.25 });
    this.arches.add(this.inst(new THREE.SphereGeometry(1, 16, 12), this.globeMat, gl), this.inst(new THREE.CylinderGeometry(0.012, 0.012, 12, 4), M.gold, cords), this.flames(gl.flatMap((g) => g.p), 1.2, { color: 0x8a6038 }).p);

    // moon gate at the end of the aisle
    const mz = -24;
    single(B.merge([[8.4, 0.3, 0], [7.2, 0.3, 0.3], [6, 0.3, 0.6]].map(([r, h, y]) => new THREE.CylinderGeometry(r, r, h, 64).translate(0, y + h / 2, mz))), M.pearl);
    single(B.merge([[8.42, 0.3], [7.22, 0.6], [6.02, 0.9]].map(([r, y]) => new THREE.TorusGeometry(r, 0.03, 5, 80).rotateX(Math.PI / 2).translate(0, y, mz))), M.gold);
    single(B.merge([new THREE.TorusGeometry(5.2, 0.16, 10, 90).translate(0, 6, mz), new THREE.TorusGeometry(4.8, 0.05, 8, 90).translate(0, 6, mz)]), M.gold);
    // sheer curtains
    const cur = (sx: number) => { const g = new THREE.PlaneGeometry(3.4, 11, 44, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getY(i) / 11 + 0.5, pin = 1 - 0.55 * Math.exp(-Math.pow((v - 0.36) * 5, 2)); p.setXYZ(i, sx * (6.6 + (x * pin) - (1 - pin) * -1.1), v * 11 + 0.9, mz - 0.4 + Math.sin(x * 7.5) * 0.2 * pin); } g.computeVertexNormals(); return g; };
    single(B.merge([cur(1), cur(-1)]), new THREE.MeshStandardMaterial({ color: 0xfff4ee, side: THREE.DoubleSide, roughness: 0.8 }));
    single(B.box(17, 0.16, 0.16, 0, 11.9, mz - 0.4), M.gold);
    this.sunGlow = new THREE.SpriteMaterial({ map: T.glow("255,240,215", "255,190,150"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const sg = new THREE.Sprite(this.sunGlow); sg.scale.setScalar(30); sg.position.set(0, 7, mz - 6); S.add(sg);

    // pale palace on the horizon
    const pz = -52, dome = (x: number, y: number, r: number) => [B.at(B.onion(r, 32), x, y, pz), B.at(B.lathe([[r * 1.06, -r * 0.5], [r * 1.06, 0], [r * 0.9, 0.05]], 24), x, y, pz)];
    const ups: B.Opening[] = [-14, -10, -6, 6, 10, 14].map((x) => ({ x, w: 2.2, spring: 3.2, rise: 1.4, plain: true, base: 0.4 }));
    single(B.merge([B.archWall(38, 8, 2, [{ x: 0, w: 5, spring: 4, rise: 2.4, plain: true }, ...ups]).translate(0, 0, pz), B.box(13, 6, 3, 0, 10.5, pz), ...dome(0, 15.2, 4), ...dome(-11, 10, 2.1), ...dome(11, 10, 2.1), ...dome(-19, 12, 1.7), ...dome(19, 12, 1.7), ...[-19, 19].map((x) => new THREE.CylinderGeometry(1.7, 1.9, 12, 16).translate(x, 6, pz))]), M.blush);
    single(B.merge([B.at(B.kalash(2), 0, 21.4, pz), ...[-11, 11].map((x) => B.at(B.kalash(1), x, 13.2, pz)), ...[-19, 19].map((x) => B.at(B.kalash(0.9), x, 14.6, pz)), B.box(38.4, 0.16, 2.4, 0, 8.1, pz), B.box(13.4, 0.16, 3.4, 0, 13.6, pz)]), M.gold);

    // candles
    const cd: { p: [number, number, number]; s: number }[] = []; for (let z = 47; z > -14; z -= 2.2) for (const x of [-4.4, 4.4]) for (const k of [0, 1]) cd.push({ p: [x + Math.sign(x) * k * 0.5, 0, z + k * 0.35], s: k ? 0.7 : 1 });
    add(this.inst(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 14).translate(0, 0.45, 0), M.pearl, cd)); add(this.inst(new THREE.CylinderGeometry(0.28, 0.3, 0.07, 20).translate(0, 0.03, 0), M.gold, cd));
    const cf = this.flames(cd.flatMap(({ p, s }) => [p[0], 0.9 * s + 0.16, p[2]]), 0.75); this.candle = cf.m; S.add(cf.p);

    // flowers: an installation climbing one side of each arch, a ring at the end, drifts along the aisle
    const bl: Bloom[] = [], q = low ? 0.5 : 1;
    const put = (list: Bloom[], x: number, y: number, z: number, only?: "arch") => { for (const b of list) bl.push({ ...b, p: b.p.clone().add(V3(x, y, z)) }); void only; };
    const climb: Bloom[] = [];
    az.forEach((z, i) => { const sd = i % 2 ? 1 : -1, curve = B.archCurve({ ...bo, w: 12.8, rise: 5.9 }, z + 0.5); for (let k = 0; k < 9 * q; k++) { const t = (k / (11 * q)) * 0.52, pt = curve.getPointAt(sd < 0 ? t : 1 - t); const f = 1 - t * 1.1; climb.push(...arrange(Math.max(1, Math.round(3 * f)), [0.85 * f, 0.85 * f, 0.5], k + i * 31, PALETTE.rose, 0.8).map((b) => ({ ...b, p: b.p.add(pt) }))); } climb.push(...arrange(Math.round(7 * q), [1.3, 0.8, 0.8], i + 70, PALETTE.rose, 0.85).map((b) => ({ ...b, p: b.p.add(V3(-sd * 6.4, 0.4, z + 0.6)) }))); });
    this.arches.add(buildBlooms(climb, low));
    for (let k = 0; k < 26 * q; k++) { const a = -2.5 + (k / (26 * q)) * 3.9, f = 0.65 + 0.6 * Math.sin((k / (26 * q)) * Math.PI); put(arrange(3, [0.8 * f, 0.8 * f, 0.5], k + 200, PALETTE.rose, 0.95), Math.cos(a) * 5.2, 6 + Math.sin(a) * 5.2, mz + 0.1); }
    for (const x of [-6.2, 6.2]) put(arrange(Math.round(12 * q), [1.8, 1.1, 1], x > 0 ? 301 : 302, PALETTE.rose, 1), x, 1, mz + 2.5);
    S.add(buildBlooms(bl, low));

    // polished floor with a soft reflection
    if (!low) {
      const cheap = new Map<THREE.Material, THREE.Material>(), mir = real.clone(), am = ar.clone(); mir.scale.y = am.scale.y = -1;
      for (const g of [mir, am]) g.traverse((m) => { const k = m as THREE.Mesh, src = k.material as THREE.MeshStandardMaterial; if (!k.isMesh || !src.isMeshStandardMaterial) return; if (!cheap.has(src)) cheap.set(src, new THREE.MeshLambertMaterial({ color: src.color, side: src.side })); k.material = cheap.get(src)!; });
      S.add(mir); this.arches.add(am);
    }
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(120, 130), low ? new THREE.MeshLambertMaterial({ map: T.floor([36, 39]) }) : new THREE.MeshStandardMaterial({ map: T.floor([36, 39]), roughness: 0.45, transparent: true, opacity: 0.84, envMap: this.env, envMapIntensity: 0.4 })); fl.rotation.x = -Math.PI / 2; fl.position.z = 5; S.add(fl);

    this.sun = new THREE.DirectionalLight(0xffe2c4, 1.9); this.sun.position.set(-16, 24, 34); S.add(this.sun);
    this.hemi = new THREE.HemisphereLight(0xfff4ec, 0xe8c4b4, 0.75); S.add(this.hemi);
    this.lamp = new THREE.PointLight(0xffd2a0, 20, 44, 1.5); S.add(this.lamp);

    // fairy lights for the evening
    const fp: number[] = [], line = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n: number) => { for (let i = 0; i <= n; i++) { const t = i / n; fp.push(lerp(x0, x1, t), lerp(y0, y1, t), lerp(z0, z1, t)); } };
    for (const x of [-9.9, 9.9]) { line(x, 9.1, 46, x, 9.1, -26, 110); for (let i = 0; i < 9; i++) { const c = B.archCurve(op).getPoints(26); for (const k of c) fp.push(x, k.y, 44 - i * 8 + k.x); } }
    line(-19, 8.3, pz + 1.4, 19, 8.3, pz + 1.4, 70); line(-6.6, 13.8, pz + 1.8, 6.6, 13.8, pz + 1.8, 28);
    const dl = (cx: number, cy: number, r: number, ribs: number) => { const pr = B.profile([[r * 0.9, 0], [r * 1.06, r * 0.18], [r * 1.1, r * 0.45], [r * 0.95, r * 0.82], [r * 0.6, r * 1.15], [r * 0.25, r * 1.38], [r * 0.08, r * 1.55]], 18); for (let k = 0; k < ribs; k++) { const a = (k / ribs) * 6.283; for (const [x, y] of pr) fp.push(cx + Math.cos(a) * x * 1.03, cy + y, pz + Math.sin(a) * x * 1.03); } };
    dl(0, 15.2, 4, 14); dl(-11, 10, 2.1, 10); dl(11, 10, 2.1, 10); dl(-19, 12, 1.7, 8); dl(19, 12, 1.7, 8);
    const fa = this.flames(fp, 0.5); this.fairy = fa.m; S.add(fa.p);
    this.buildPetals(S); this.buildDoor(S);
  }

  private buildPetals(S: THREE.Scene) {
    const N = this.low ? 160 : 420, R = T.rng(21);
    const base = new THREE.PlaneGeometry(0.2, 0.26, 2, 3), g = new THREE.InstancedBufferGeometry();
    { const p = base.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setX(i, x * (1 - Math.pow(Math.abs(y) / 0.13, 2) * 0.55)); p.setZ(i, x * x * 5 + y * y * 1.5); } }
    g.index = base.index; g.setAttribute("position", base.attributes.position); g.setAttribute("uv", base.attributes.uv);
    const off = new Float32Array(N * 3), rnd = new Float32Array(N * 4), col = new Float32Array(N * 3), c = new THREE.Color();
    const pal = [0xf7d9d6, 0xf0b9bb, 0xe58f9a, 0xfff1ea, 0xb23a55];
    for (let i = 0; i < N; i++) { off.set([(R() - 0.5) * 22, R() * 18, (R() - 0.5) * 34], i * 3); rnd.set([R(), R(), R(), R()], i * 4); c.set(pal[Math.floor(R() * 5)]); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("off", new THREE.InstancedBufferAttribute(off, 3)); g.setAttribute("rnd", new THREE.InstancedBufferAttribute(rnd, 4)); g.setAttribute("col", new THREE.InstancedBufferAttribute(col, 3));
    this.petals = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, uniforms: { t: this.time, uAmount: { value: 0 }, camZ: { value: 0 } },
      vertexShader: `attribute vec3 off,col; attribute vec4 rnd; uniform float t,uAmount,camZ; varying vec3 c; varying float a;
        mat3 rx(float q){float s=sin(q),k=cos(q);return mat3(1,0,0,0,k,-s,0,s,k);} mat3 rz(float q){float s=sin(q),k=cos(q);return mat3(k,-s,0,s,k,0,0,0,1);}
        void main(){ float ty=t*(.5+rnd.x*.55); vec3 o=off; o.y=mod(o.y-ty,18.)-.2; o.x+=sin(t*.6+rnd.y*20.)*.9; o.z=camZ-1.+mod(off.z-camZ+sin(t*.4+rnd.z*9.)*.6,34.)-34.;
        mat3 m=rz(t*(rnd.y-.5)*2.+rnd.z*6.)*rx(t*(.6+rnd.w*1.6)+rnd.x*6.); vec3 p=m*position*(.6+rnd.w*.5)*smoothstep(1.2,7.,distance(o,cameraPosition)); vec3 n=m*vec3(0,0,1); c=col*(.5+.6*abs(n.y)+.25*abs(n.z)); a=step(rnd.z,uAmount);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p+o,1.); }`,
      fragmentShader: `varying vec3 c; varying float a; void main(){ if(a<.5) discard; gl_FragColor=vec4(c,.95);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
    });
    const m = new THREE.Mesh(g, this.petals); m.frustumCulled = false; S.add(m);
    this.tick.push(() => { this.petals.uniforms.camZ.value = this.cam.position.z; });
  }

  /* ── the gate ── */
  private buildDoor(S: THREE.Scene) {
    const M = this.mats, low = this.low, D = new THREE.Group(); D.position.z = 50; this.doorGroup = D; S.add(D);
    const o: B.Opening = { x: 0, w: 8, spring: 6.8, rise: 4.4, plain: true };
    D.add(new THREE.Mesh(B.archWall(64, 34, 1.2, [o]), M.blush));
    D.add(new THREE.Mesh((() => { const sh = new THREE.Shape(), a = B.archCurve({ ...o, w: 10.4, rise: 5.5 }).getPoints(60), b = B.archCurve(o).getPoints(60); a.forEach((q, i) => sh[i ? "lineTo" : "moveTo"](q.x, q.y)); b.reverse().forEach((q) => sh.lineTo(q.x, q.y)); return new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).translate(0, 0, 0.6); })(), M.pearl));
    D.add(new THREE.Mesh(B.merge([B.archTrim(o, 0.09, 1.12, 120), B.archTrim({ ...o, w: 10.4, rise: 5.5 }, 0.06, 1.12, 120), B.archTrim({ ...o, w: 12.2, rise: 6.4 }, 0.035, 0.64, 120)]), M.gold));
    const make = (sgn: 1 | -1) => {
      const hinge = new THREE.Group(); hinge.position.set(-sgn * 3.96, 0, 0);
      const top = B.archCurve(o).getPoints(80).filter((q) => q.x <= 0.001).map((q) => [(q.x + 4) / 4, q.y] as const), sh = new THREE.Shape(); sh.moveTo(0, 0);
      sh.lineTo(3.94 * sgn, 0); for (let i = top.length - 1; i >= 0; i--) sh.lineTo(top[i][0] * 3.94 * sgn, Math.max(0.02, top[i][1] + 0.1));
      hinge.add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }), M.wine));
      const X = (u: number) => u * 3.94 * sgn, deco: THREE.BufferGeometry[] = [];
      const inlay = (k: number, r: number) => { const pts = top.filter((_, i) => i % 2 === 0).map(([u, y]) => V3(X(0.5 + (u - 0.5) * k), 0.55 + (y - 0.2) * (0.5 + k * 0.45) * 0.98, 0.34)); const v = [...pts, V3(X(0.5 + 0.5 * k), 0.7 + (1 - k) * 1.2, 0.34), V3(X(0.5 - 0.5 * k), 0.7 + (1 - k) * 1.2, 0.34)]; deco.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v, true, "catmullrom", 0.02), 130, r, 5, true)); };
      inlay(0.8, 0.035); inlay(0.68, 0.02);
      deco.push(new THREE.TorusGeometry(0.42, 0.045, 10, 44).translate(X(0.86), 5.1, 0.55), new THREE.SphereGeometry(0.12, 14, 10).translate(X(0.86), 5.52, 0.44), new THREE.CylinderGeometry(0.03, 0.03, 10.4, 6).translate(X(0.985), 5.3, 0.36));
      hinge.add(new THREE.Mesh(B.merge(deco), M.gold)); return hinge;
    };
    this.leafL = make(1); this.leafR = make(-1); D.add(this.leafL, this.leafR);
    this.doorGlow = new THREE.MeshBasicMaterial({ map: T.glow("255,248,235", "255,214,180"), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(20, 24), this.doorGlow); gl.position.set(0, 6, -3.4); D.add(gl);
    // roses: heavy at the lower left, sweeping over the crown, answering at the lower right
    const list: Bloom[] = [], q = low ? 0.55 : 1, c = B.archCurve({ ...o, w: 9.6, rise: 5.1 }, 1.1), N = Math.round(34 * q);
    for (let k = 0; k < N; k++) { const t = k / N, w = t < 0.62 ? 0.35 + 0.75 * Math.pow(1 - t / 0.62, 1.1) : t > 0.82 ? ((t - 0.82) / 0.18) * 0.85 : 0; if (w <= 0) continue; list.push(...arrange(Math.max(1, Math.round(4 * w)), [1.15 * w, 1 * w, 0.75 * w], k + 11, PALETTE.rose, 0.72 + 0.35 * w).map((b) => ({ ...b, p: b.p.add(c.getPointAt(t)) }))); }
    list.push(...arrange(Math.round(20 * q), [2.5, 1.9, 1.3], 91, PALETTE.rose, 1.05).map((b) => ({ ...b, p: b.p.add(V3(-6, 1, 1.4)) })), ...arrange(Math.round(13 * q), [1.9, 1.2, 1.1], 92, PALETTE.rose, 1).map((b) => ({ ...b, p: b.p.add(V3(5.8, 0.7, 1.4)) })));
    D.add(buildBlooms(list, low));
    const dp: number[] = []; const cs: { p: [number, number, number]; s: number }[] = []; for (let i = 0; i < 6; i++) for (const x of [-5, 5]) { const s = 0.8 + (i % 3) * 0.3; cs.push({ p: [x + Math.sign(x) * (i * 0.5), 0, 4 + i * 1.5], s }); dp.push(x + Math.sign(x) * i * 0.5, 0.9 * s + 0.16, 4 + i * 1.5); }
    D.add(this.inst(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 14).translate(0, 0.45, 0), M.pearl, cs), this.flames(dp, 0.85).p);
  }

  /* ── marble temple ── */
  private buildTemple() {
    const S = this.temple; S.environment = this.env; S.environmentIntensity = 0.5; S.fog = new THREE.FogExp2(0xf3d8c8, 0.006);
    this.sky(S, `c=mix(vec3(1.,.84,.70),vec3(.96,.75,.70),smoothstep(0.,.2,h)); c=mix(c,vec3(.70,.70,.86),smoothstep(.14,.7,h)); c+=vec3(.2,.12,.05)*exp(-length(p-normalize(vec3(-.25,.1,-1.)))*3.2);`);
    const geo = B.templeGeometry(), mat = new THREE.MeshStandardMaterial({ color: 0xf6ebe0, roughness: 0.65, bumpMap: T.carve([0.9, 0.9]), bumpScale: 1.4 });
    const t = new THREE.Mesh(geo, mat); t.castShadow = t.receiveShadow = true; S.add(t); const m = new THREE.Mesh(geo, mat); m.scale.y = -1; S.add(m);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: 0xdcbfb0, roughness: 0.4, transparent: true, opacity: 0.74, envMap: this.env, envMapIntensity: 0.25 })); w.rotation.x = -Math.PI / 2; S.add(w);
    const key = new THREE.DirectionalLight(0xffe0bd, 2.3); key.position.set(-22, 16, 18); key.castShadow = true; key.shadow.mapSize.setScalar(1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.06; { const k = key.shadow.camera; k.left = -20; k.right = 20; k.top = 24; k.bottom = -14; k.near = 1; k.far = 90; } S.add(key);
    const fg = new THREE.PlaneGeometry(1.7, 0.75, 18, 1), flag = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: 0xb8384f, side: THREE.DoubleSide, roughness: 0.7 })), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 4.2, 8), mat); pole.position.set(0.5, 20.6, -3.5); flag.position.set(1.38, 22.2, -3.5); S.add(pole, flag);
    const base = fg.attributes.position.array.slice(); this.tick.push((tm) => { if (this.s.scene !== "jain") return; const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3] + 0.85; p.setZ(i, Math.sin(x * 3 - tm * 4) * 0.12 * x); } p.needsUpdate = true; });
    const pg = B.petal(1, 0.4), pink = new THREE.MeshStandardMaterial({ color: 0xf0b3b3, side: THREE.DoubleSide, roughness: 0.5 }), n = [6, 8, 10, 12].reduce((a, b) => a + b);
    const spots: [number, number, number][] = [[-5.6, 17, 1.2], [5.2, 18, 1.35], [-3, 21, 0.75], [3.4, 22.6, 0.7], [-9.5, 19.5, 0.9], [9.8, 16.5, 1]], im = new THREE.InstancedMesh(pg, pink, n * spots.length), o = new THREE.Object3D(), o2 = new THREE.Object3D(); o.rotation.order = "YXZ"; let k = 0; void o2;
    for (const [x, z, s] of spots) [6, 8, 10, 12].forEach((c, ring) => { for (let i = 0; i < c; i++) { const a = (i / c) * 6.283 + ring * 0.35, off = (0.06 + ring * 0.05) * s; o.position.set(x + Math.sin(a) * off, 0.05, z + Math.cos(a) * off); o.rotation.set(0.4 + ring * 0.36, a, 0); o.scale.setScalar(s * (0.72 + ring * 0.1)); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); } });
    im.frustumCulled = false; S.add(im);
  }
}
