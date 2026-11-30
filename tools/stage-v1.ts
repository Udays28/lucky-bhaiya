import * as THREE from "three";
import * as T from "./textures";
import * as B from "./builders";

export type Mode = "temple" | "palace";
/** Every value here is tweened from outside (GSAP timelines / ScrollTrigger). */
export class StageState {
  mode: Mode = "temple";
  active = true;
  // intro
  spark = 0; form = 0; dissolve = 0; light = 0; push = 0; lotus = 0;
  // doors
  door = 0; enter = 0;
  // scroll
  hero = 0; temple = 0; closing = 0;
  scene: "intro" | "door" | "hero" | "jain" | "closing" = "intro";
}

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, smooth = (t: number) => t * t * (3 - 2 * t);

export class Stage {
  s = new StageState();
  low: boolean;
  private r: THREE.WebGLRenderer;
  private cam = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  private time = { value: 0 };
  private px = { value: 1 };
  private last = performance.now();
  private temple = new THREE.Scene(); private palace = new THREE.Scene();
  private raf = 0;
  private mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  private tick: ((t: number, dt: number) => void)[] = [];
  private mats!: ReturnType<Stage["materials"]>;
  private env!: THREE.Texture;
  private frameAvg = 16; private frames = 0; private ratio = 1;
  private needsFrame = true;
  private wasJain?: boolean;
  // handles
  private mandala!: THREE.ShaderMaterial;
  private tSky!: THREE.ShaderMaterial; private pSky!: THREE.ShaderMaterial;
  private tMat!: THREE.MeshStandardMaterial; private tKey!: THREE.DirectionalLight; private flag!: THREE.Mesh; private tRim!: THREE.DirectionalLight; private tFill!: THREE.PointLight; private tWater!: THREE.MeshStandardMaterial; private tGlow!: THREE.Sprite;
  private lotuses: { g: THREE.Group; petals: { m: THREE.Object3D; ring: number }[] }[] = [];
  private bells: THREE.Object3D[] = [];
  private introOnly = new THREE.Group();
  private leafL!: THREE.Group; private leafR!: THREE.Group; private doorGroup!: THREE.Group; private doorGlow!: THREE.MeshBasicMaterial;
  private arches = new THREE.Group();
  private fairy!: THREE.ShaderMaterial; private petals!: THREE.ShaderMaterial;
  private doorLight!: THREE.PointLight;

  constructor(canvas: HTMLCanvasElement) {
    this.low = matchMedia("(pointer: coarse)").matches || innerWidth < 820;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, stencil: false, powerPreference: "high-performance" });
    this.r.toneMapping = THREE.ACESFilmicToneMapping;
    this.r.toneMappingExposure = 1.05;
    this.r.setClearColor(0x050203);
    this.r.shadowMap.enabled = true; this.r.shadowMap.autoUpdate = false; // the temple never moves: redraw only when the light does
    this.ratio = Math.min(devicePixelRatio, 1.35);
    this.env = this.makeEnv();
    this.mats = this.materials();
    this.buildTemple();
    this.buildPalace();
    addEventListener("resize", this.resize);
    addEventListener("pointermove", this.onMove, { passive: true });
    this.resize();
    this.prewarm();
    this.loop();
  }
  dispose() {
    cancelAnimationFrame(this.raf);
    removeEventListener("resize", this.resize); removeEventListener("pointermove", this.onMove);
    this.r.dispose();
  }
  snapshot(w: number, h: number) {
    this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.frame(0.016);
    const u = this.r.domElement.toDataURL("image/jpeg", 0.88); this.resize(); return u;
  }

  private onMove = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; this.mouse.tx = (e.clientX / innerWidth) * 2 - 1; this.mouse.ty = (e.clientY / innerHeight) * 2 - 1; };
  private lastW = 0;
  private resize = () => {
    const w = innerWidth; let h = innerHeight;
    // ignore the mobile address bar sliding in and out
    if (this.low && w === this.lastW && h < this.r.domElement.clientHeight + 130 && h > this.r.domElement.clientHeight - 130) { this.needsFrame = true; }
    this.lastW = w; h = this.r.domElement.clientHeight || h;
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
    if (++this.frames > 45 && this.frameAvg > 19 && this.ratio > 0.7) { this.ratio = Math.max(0.7, this.ratio * 0.85); this.frames = 0; this.frameAvg = 16; this.resize(); }
  };
  /** upload every texture and shader while the screen is still dark, so no scene stutters on first sight */
  private prewarm() {
    const rt = new THREE.WebGLRenderTarget(16, 16); this.r.setRenderTarget(rt);
    for (const [mode, scene] of [["palace", "hero"], ["palace", "closing"], ["palace", "door"], ["temple", "jain"], ["temple", "intro"]] as const) { this.s.mode = mode; this.s.scene = scene; this.s.enter = 0; this.frame(0); }
    this.r.setRenderTarget(null); rt.dispose();
  }

  private frame(dt: number) {
    this.time.value += dt;
    const t = this.time.value, s = this.s;
    this.mouse.x = lerp(this.mouse.x, this.mouse.tx, 0.04); this.mouse.y = lerp(this.mouse.y, this.mouse.ty, 0.04);
    for (const f of this.tick) f(t, dt);
    const scene = s.mode === "temple" ? this.temple : this.palace;
    this.updateState(t);
    this.r.render(scene, this.cam);
  }

  /* ── state → world ─────────────────────────────────────────────────────── */
  private look = V3();
  private updateState(t: number) {
    const s = this.s, c = this.cam, portrait = c.aspect < 0.8 ? 1 : 0, mid = clamp((1.5 - c.aspect) / 0.9, 0, 1);
    const mx = this.mouse.x, my = this.mouse.y;
    c.clearViewOffset();
    const W = Math.round(1000 * c.aspect), shift = (x: number, y: number) => c.setViewOffset(W, 1000, (x * W) / 100, y * 10, W, 1000);
    let fov = 42;
    if (s.mode === "temple") {
      const jain = s.scene === "jain";
      this.introOnly.visible = !jain;
      if (this.wasJain !== jain) { this.wasJain = jain; this.r.shadowMap.needsUpdate = true; }
      const g = jain ? 1 : 0;
      this.tSky.uniforms.uDay.value = g; this.tSky.uniforms.uLit.value = s.light; this.tRim.intensity = jain ? 0.5 : s.light * 0.5; for (const l of this.lotuses) l.g.visible = jain || s.light > 0.02; this.flag.visible = jain || s.light > 0.02; for (const b of this.bells) b.visible = s.light > 0.02;
      this.tMat.color.set(jain ? 0xead9c0 : 0xd9a24a); this.tMat.metalness = jain ? 0.02 : 1; this.tMat.roughness = jain ? 0.62 : 0.34;
      const L = jain ? 1 : s.light;
      this.temple.environmentIntensity = jain ? 0.36 : L * 0.42;
      this.tKey.intensity = jain ? 2.7 : L * 1.1;
      this.tKey.color.set(jain ? 0xffdfb4 : 0xffc069); this.tKey.position.set(jain ? -22 : 14, jain ? 16 : 22, jain ? 18 : 26);
      this.tFill.intensity = jain ? 8 : L * 46;
      (this.tGlow.material as THREE.SpriteMaterial).opacity = jain ? 0 : L * 0.22;
      this.tWater.color.set(jain ? 0xa88a70 : 0x0a0506); this.tWater.opacity = jain ? 0.72 : 0.8;
      (this.temple.fog as THREE.FogExp2).color.set(jain ? 0xe0b088 : 0x050203);
      (this.temple.fog as THREE.FogExp2).density = jain ? 0.006 : 0.012;
      this.mandala.uniforms.uForm.value = s.form; this.mandala.uniforms.uDis.value = s.dissolve; this.mandala.uniforms.uSpark.value = s.spark;
      for (const l of this.lotuses) for (const p of l.petals) { const o = jain ? 1 : s.lotus; p.m.rotation.x = lerp(0.08, 0.4 + p.ring * 0.36, smooth(o)) + Math.sin(t * 0.6 + p.ring) * 0.015; }
      if (jain) {
        const p = smooth(clamp(s.temple, 0, 1));
        const d = lerp(46, portrait ? 45 : 33, p) * (1 + mid * 0.32 + portrait * 0.12), a = lerp(-0.62, 0.3, p);
        c.position.set(Math.sin(a) * d + mx * 0.8, lerp(4.2, 8.5, p) - my * 0.4, Math.cos(a) * d + 2);
        this.look.set(0, lerp(9, 8.5, p), 0);
        // leave room for the mantra: temple sits right on desktop, low on phones
        if (portrait) shift(0, -27); else shift(-20, -3);
      } else {
        const p = s.push, d = lerp(42, 32, smooth(p)) * (1 + mid * 0.34);
        c.position.set(mx * 1.2, lerp(4.2, 5, p) - my * 0.5, d);
        this.look.set(0, lerp(8, 9.6, p), 0);
        if (portrait) shift(0, -6);
      }
    } else {
      const inside = s.scene === "hero" || s.scene === "closing";
      const dOpen = s.door;
      this.leafL.rotation.y = -dOpen * 1.75; this.leafR.rotation.y = dOpen * 1.75;
      this.doorGlow.opacity = 0.25 + dOpen * 0.75 * (1 - smooth(s.enter));
      { // one travelling lamp: at the door first, then overhead as you walk the hall
        const hall = s.scene === "hero" || s.scene === "closing";
        this.doorLight.position.set(0, hall ? 8 : 6, hall ? c.position.z - 12 : 56);
        this.doorLight.intensity = hall ? 105 : (10 + dOpen * 46) * (1 - s.enter * 0.8);
      }
      this.doorGroup.visible = s.scene === "door" || (s.scene !== "closing" && c.position.z > 43);
      this.arches.visible = s.scene !== "closing";
      const cl = s.scene === "closing" ? 1 : 0;
      this.pSky.uniforms.uNight.value = cl;
      this.fairy.uniforms.uOn.value = cl ? clamp(s.closing * 2.2, 0.12, 1) : 0.55;
      this.petals.uniforms.uAmount.value = cl ? 1 : s.scene === "hero" ? 0.55 : 0;
      this.palace.environmentIntensity = cl ? lerp(0.18, 0.46, clamp(s.closing * 1.6, 0, 1)) : 0.34;
      if (s.scene === "door" || (!inside && s.enter < 1)) {
        const e = s.enter < 0.5 ? 4 * s.enter ** 3 : 1 - Math.pow(-2 * s.enter + 2, 3) / 2;
        c.position.set(mx * 0.5 * (1 - e), lerp(6.1, 4.4, e) - my * 0.25 * (1 - e), lerp(50 + 22 * (1 + mid * 0.16), 44, e));
        this.look.set(0, lerp(6.6, 6, e), lerp(48, 0, e));
        fov = 42 + Math.sin(e * Math.PI) * 14;
      } else if (cl) {
        const p = smooth(clamp(s.closing, 0, 1));
        c.position.set(Math.sin(p * 1.1 - 0.55) * 7 + mx * 0.8, lerp(2.6, 9.5, p) - my * 0.4, lerp(-6, 24 + mid * 14, p));
        this.look.set(0, lerp(8, 10.5, p), -30);
        if (portrait) shift(0, -14); else shift(0, -10);
      } else {
        const p = clamp(s.hero, 0, 1), z = lerp(44, -8, p);
        const side = Math.exp(-Math.pow((z - 15) / 8, 2)) * 4.1;
        c.position.set(side + mx * 0.9, 4.4 + Math.sin(p * Math.PI) * 1.6 - my * 0.45, z);
        this.look.set(side * 0.2 + mx * 0.5, lerp(5.6, 8.4, p), z - 30 + p * 6);
        fov = 46;
      }
    }
    c.fov = portrait ? fov + 12 : fov;
    c.lookAt(this.look);
    c.updateProjectionMatrix();
  }

  /* ── shared ────────────────────────────────────────────────────────────── */
  private makeEnv() {
    const sc = new THREE.Scene();
    sc.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: "varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "varying vec3 p; void main(){ float h=p.y; vec3 c=mix(vec3(.10,.03,.03), vec3(.75,.42,.2), smoothstep(-.5,.15,h)); c=mix(c, vec3(.22,.12,.14), smoothstep(.1,.8,h)); gl_FragColor=vec4(c,1.); }",
    })));
    const lamp = (x: number, y: number, z: number, w: number, h: number, i: number, col = 0xffe2b0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m);
    };
    lamp(0, 30, 10, 18, 18, 7); lamp(-28, 12, 14, 6, 24, 9); lamp(28, 10, 10, 6, 24, 7, 0xffb56a); lamp(0, 6, 34, 26, 3, 4); lamp(10, 16, -30, 14, 8, 4, 0xff9a5a);
    const pm = new THREE.PMREMGenerator(this.r);
    const t = pm.fromScene(sc, 0.03).texture; pm.dispose();
    return t;
  }
  private materials() {
    const gold = new THREE.MeshStandardMaterial({ color: 0xe0a94f, metalness: 1, roughness: 0.3 });
    return {
      gold,
      goldCarved: new THREE.MeshStandardMaterial({ color: 0xcf9a45, metalness: 1, roughness: 0.36, bumpMap: T.carve([0.4, 0.4]), bumpScale: 3.2 }),
      stone: new THREE.MeshStandardMaterial({ map: T.marble([0.16, 0.16], "#f1dfc2"), roughness: 0.5, metalness: 0, bumpMap: T.carve([0.36, 0.36]), bumpScale: 2.6 }),
      smooth: new THREE.MeshStandardMaterial({ map: T.marble([1, 1], "#f3e6cf"), roughness: 0.28 }),
      rose: new THREE.MeshStandardMaterial({ color: 0x964a36, roughness: 0.6, bumpMap: T.carve([0.36, 0.36]), bumpScale: 2 }),
      wall: new THREE.MeshStandardMaterial({ color: 0x6e1526, roughness: 0.5, metalness: 0.08, bumpMap: T.carve([0.36, 0.36]), bumpScale: 2.6 }),
      lacquer: new THREE.MeshStandardMaterial({ color: 0x5c1020, roughness: 0.35, metalness: 0.35, bumpMap: T.carve([0.5, 0.5]), bumpScale: 2 }),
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

  /* ── temple world ──────────────────────────────────────────────────────── */
  private buildTemple() {
    const S = this.temple; S.environment = this.env; S.fog = new THREE.FogExp2(0x050203, 0.012);
    this.tSky = this.sky(S, `
      vec3 night=mix(vec3(.012,.004,.006),vec3(.045,.014,.012),exp(-abs(h)*5.)); night+=stars(p)*vec3(.5,.4,.25)*smoothstep(.05,.4,h);
      vec3 day=mix(vec3(.92,.62,.36),vec3(.80,.50,.36),smoothstep(0.,.2,h)); day=mix(day,vec3(.36,.36,.46),smoothstep(.12,.7,h));
      day+=vec3(.35,.2,.06)*exp(-length(p-normalize(vec3(-.25,.1,-1.)))*3.2);
      c=mix(night*(.04+.96*uLit),day,uDay);`);
    const geo = B.templeGeometry();
    this.tMat = new THREE.MeshStandardMaterial({ color: 0xd9a24a, metalness: 1, roughness: 0.34, bumpMap: T.carve([0.9, 0.9]), bumpScale: 1.6 });
    const temple = new THREE.Mesh(geo, this.tMat); temple.castShadow = temple.receiveShadow = true; S.add(temple);
    const mirror = new THREE.Mesh(geo, this.tMat); mirror.scale.y = -1; S.add(mirror);
    // water
    this.tWater = new THREE.MeshStandardMaterial({ color: 0x0a0506, roughness: 0.4, metalness: 0.1, transparent: true, opacity: 0.8, envMap: this.env, envMapIntensity: 0.05 });
    const w = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), this.tWater); w.rotation.x = -Math.PI / 2; S.add(w);
    // dhwaja
    const flagG = new THREE.PlaneGeometry(1.7, 0.75, 18, 1);
    const flag = new THREE.Mesh(flagG, new THREE.MeshStandardMaterial({ color: 0xc8342b, side: THREE.DoubleSide, roughness: 0.7, emissive: 0x3a0806 }));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 4.2, 8), this.tMat); pole.position.set(0.5, 20.6, -3.5); S.add(pole);
    flag.position.set(1.38, 22.2, -3.5); S.add(flag); this.flag = flag;
    const base = flagG.attributes.position.array.slice();
    this.tick.push((t) => { if (this.s.mode !== "temple") return; const p = flagG.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3] + 0.85; p.setZ(i, Math.sin(x * 3 - t * 4) * 0.12 * x); } p.needsUpdate = true; });
    // warm light from inside the mandapa
    this.tFill = new THREE.PointLight(0xff9a3d, 0, 26, 1.6); this.tFill.position.set(0, 4, 5); S.add(this.tFill);
    this.tKey = new THREE.DirectionalLight(0xffc069, 0); S.add(this.tKey);
    this.tKey.castShadow = true; this.tKey.shadow.mapSize.setScalar(1024); this.tKey.shadow.bias = -0.0006; this.tKey.shadow.normalBias = 0.06;
    { const k = this.tKey.shadow.camera; k.left = -20; k.right = 20; k.top = 24; k.bottom = -14; k.near = 1; k.far = 90; }
    const rim = new THREE.DirectionalLight(0xff8a50, 0.5); rim.position.set(-20, 14, -20); S.add(rim); this.tRim = rim;
    this.tGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow("255,190,110", "255,120,40"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false }));
    this.tGlow.scale.setScalar(44); this.tGlow.position.set(0, 9, -14); S.add(this.tGlow);

    // lotuses floating on the water
    const pg = B.petal(1, 0.4);
    const pink = new THREE.MeshPhysicalMaterial({ color: 0xf0a5a0, side: THREE.DoubleSide, roughness: 0.5, sheen: 1, sheenColor: new THREE.Color(0xffe0d0), emissive: 0x3a0f10 });
    const cream = new THREE.MeshPhysicalMaterial({ color: 0xffe6d2, side: THREE.DoubleSide, roughness: 0.5, emissive: 0x33160e });
    const spots: [number, number, number][] = [[-5.6, 17, 1.2], [5.2, 18, 1.35], [-3, 21, 0.75], [3.4, 22.6, 0.7], [-9.5, 19.5, 0.9], [9.8, 16.5, 1], [-7, 24, 0.6], [7.2, 24, 0.65]];
    spots.forEach(([x, z, sc], li) => {
      const g = new THREE.Group(); g.position.set(x, 0.04, z); g.scale.setScalar(sc); g.rotation.y = li;
      const ps: { m: THREE.Object3D; ring: number }[] = [];
      [6, 8, 10, 12].forEach((n, ring) => { for (let i = 0; i < n; i++) {
        const h = new THREE.Group(); h.rotation.y = (i / n) * Math.PI * 2 + ring * 0.35;
        const m = new THREE.Mesh(pg, ring < 2 ? cream : pink); m.position.z = 0.06 + ring * 0.05; m.scale.setScalar(0.72 + ring * 0.1);
        h.add(m); g.add(h); ps.push({ m, ring });
      } });
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), this.mats.gold); core.position.y = 0.12; g.add(core);
      S.add(g); this.lotuses.push({ g, petals: ps });
    });
    this.tick.push((t) => this.lotuses.forEach((l, i) => { l.g.position.y = 0.05 + Math.sin(t * 0.7 + i) * 0.03; l.g.rotation.z = Math.sin(t * 0.5 + i * 2) * 0.03; }));

    // diyas along the steps and on the water
    const dp: [number, number, number][] = [];
    for (let i = 0; i < 9; i++) for (const x of [-3.1, 3.1]) dp.push([x * (1 + (i > 4 ? (i - 4) * 0.16 : 0)), i > 4 ? 0.06 : 1.12, 10.4 + i * 1.5]);
    for (let i = 0; i < 12; i++) dp.push([(i - 5.5) * 1.4, 1.66, 9.8]);
    const bowl = B.lathe([[0.02, 0], [0.12, 0.02], [0.2, 0.1], [0.17, 0.1], [0.02, 0.05]], 16);
    this.introOnly.add(this.inst(bowl, this.mats.gold, dp.map((p) => ({ p }))));
    const fl = this.flames(dp.flatMap(([x, y, z]) => [x, y + 0.24, z]), 0.95); S.add(fl.p);
    this.tick.push(() => { if (this.s.mode === "temple") fl.m.uniforms.uOn.value = this.s.scene === "jain" ? 0.5 : this.s.light; });

    // bells hanging near the camera
    const bg = B.bell();
    for (const [x, y, z, sc] of [[-4.3, 10.8, 17, 1.5], [4.3, 10.8, 17, 1.5], [-6.1, 11.6, 15, 1.05], [6.1, 11.6, 15, 1.05]] as const) {
      const g = new THREE.Group(); g.position.set(x, y + 8, z);
      const m = new THREE.Mesh(bg, this.mats.gold); m.scale.setScalar(sc); m.position.y = -8 - sc * 0.7; g.add(m);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 8, 6), this.mats.gold); chain.position.y = -4; g.add(chain);
      this.introOnly.add(g); this.bells.push(g);
    }
    this.tick.push((t) => this.bells.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.5 + i * 1.3) * 0.035; b.rotation.x = Math.sin(t * 1.1 + i) * 0.015; }));

    // mandala particles
    const N = this.low ? 9000 : 18000, R = T.rng(11);
    const tgt = new Float32Array(N * 3), src = new Float32Array(N * 3), rnd = new Float32Array(N);
    const rings: [number, number, number, number, number][] = [ // radius, amplitude, petals, weight, phase
      [0.5, 0.0, 1, 2, 0], [0.75, 0.55, 8, 7, 0], [1.75, 0, 1, 4, 0], [1.9, 0.6, 12, 9, 0], [1.9, 0.6, 12, 8, 0.5], [2.85, 0, 1, 5, 0], [3.0, 0.75, 16, 12, 0], [3.2, 0.4, 16, 8, 0.5], [4.1, 0, 1, 6, 0], [4.25, 0, 1, 6, 0], [4.4, 0.7, 24, 14, 0], [4.55, 0.35, 24, 9, 0.5], [5.45, 0, 1, 6, 0], [5.75, 0.0, 48, 8, 0],
    ];
    const tw = rings.reduce((a, r) => a + r[3], 0);
    let n = 0;
    rings.forEach(([rad, amp, pet, wt, ph], ri) => {
      const cnt = ri === rings.length - 1 ? N - n : Math.floor((N * wt) / tw);
      for (let i = 0; i < cnt; i++, n++) {
        const a = R() * Math.PI * 2;
        const f = Math.abs(Math.sin(((a + (ph * Math.PI * 2) / pet) * pet) / 2));
        let r = rad + amp * (1 - Math.pow(1 - f, 0.55));
        let ang = a;
        if (ri === rings.length - 1) { const q = Math.round((a / (Math.PI * 2)) * 48) / 48; ang = q * Math.PI * 2 + (R() - 0.5) * 0.03; r = rad + (R() - 0.5) * 0.17; }
        if (amp && R() < 0.22) r = rad + amp * f * R(); // veins
        r += (R() - 0.5) * 0.035;
        tgt[n * 3] = Math.cos(ang) * r; tgt[n * 3 + 1] = Math.sin(ang) * r; tgt[n * 3 + 2] = (R() - 0.5) * 0.12;
        const u = R() * 2 - 1, v = R() * Math.PI * 2, q = Math.sqrt(1 - u * u), d = 6 + R() * 14;
        src[n * 3] = q * Math.cos(v) * d; src[n * 3 + 1] = q * Math.sin(v) * d * 0.7; src[n * 3 + 2] = u * d * 0.6;
        rnd[n] = R();
      }
    });
    const mg = new THREE.BufferGeometry();
    mg.setAttribute("position", new THREE.BufferAttribute(tgt, 3)); mg.setAttribute("src", new THREE.BufferAttribute(src, 3)); mg.setAttribute("rnd", new THREE.BufferAttribute(rnd, 1));
    this.mandala = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { t: this.time, px: this.px, uForm: { value: 0 }, uDis: { value: 0 }, uSpark: { value: 0 } },
      vertexShader: `attribute vec3 src; attribute float rnd; uniform float t,px,uForm,uDis,uSpark; varying float a; varying float w;
        mat2 rot(float x){ return mat2(cos(x),-sin(x),sin(x),cos(x)); }
        void main(){
          float f=clamp(uForm*1.7-rnd*.7,0.,1.); f=f*f*(3.-2.*f);
          float born=clamp(uForm*3.2-rnd*1.2,0.,1.);
          vec3 tg=position; tg.xy=rot((1.-f)*2.2+t*.035*(mod(floor(length(position.xy)*1.1),2.)*2.-1.)*.5)*tg.xy;
          vec3 sc=src*mix(.02,1.,born); sc.xy=rot(t*.12+rnd)*sc.xy;
          vec3 p=mix(sc,tg,f);
          float d=clamp(uDis*1.6-rnd*.6,0.,1.); d*=d;
          p+=normalize(src)*d*9.; p.y+=d*6.*rnd; p.z+=d*6.;
          p.xy+=vec2(sin(t*.8+rnd*40.),cos(t*.7+rnd*31.))*.03*(1.+d*8.);
          vec4 mv=modelViewMatrix*vec4(p,1.);
          float tw=.6+.4*sin(t*3.+rnd*80.);
          a=uSpark*tw*(1.-d*.86)*mix(.5,.95,f)*born; w=rnd;
          gl_PointSize=clamp(px*(.0022+.0025*pow(rnd,6.))*22./(-mv.z),1.9,18.); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying float a,w; void main(){ float d=length(gl_PointCoord-.5)*2.; float g=smoothstep(1.,.0,d); vec3 c=mix(vec3(1.,.62,.2),vec3(1.,.9,.62),w*g); gl_FragColor=vec4(c,a*g);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
    });
    const pts = new THREE.Points(mg, this.mandala); pts.frustumCulled = false; pts.position.set(0, 7.2, 12);
    this.introOnly.add(pts);
    this.tick.push(() => { const k = this.cam.aspect < 0.8 ? 1.15 : 0.92; pts.scale.setScalar(k); pts.position.y = this.cam.aspect < 0.8 ? 7.4 : 6.4; });
    S.add(this.introOnly);

    // drifting gold dust
    S.add(this.dust(this.low ? 250 : 600, [40, 22, 40], [0, 10, 12]));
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

  /* ── palace world ──────────────────────────────────────────────────────── */
  private buildPalace() {
    const S = this.palace, M = this.mats; S.environment = this.env; S.fog = new THREE.FogExp2(0x3a1218, 0.0085);
    this.pSky = this.sky(S, `
      vec3 dusk=mix(vec3(.95,.46,.14),vec3(.42,.09,.05),smoothstep(0.,.2,h)); dusk=mix(dusk,vec3(.07,.014,.02),smoothstep(.15,.65,h));
      vec3 night=mix(vec3(.2,.05,.03),vec3(.03,.007,.012),smoothstep(0.,.4,h)); night+=stars(p)*vec3(.9,.8,.6)*smoothstep(.02,.3,h);
      c=mix(dusk,night,uNight); c+=stars(p)*.4*smoothstep(.3,.6,h)*(1.-uNight);`);
    const real = new THREE.Group(); S.add(real);
    const add = (m: THREE.Object3D) => { real.add(m); return m; };
    const single = (g: THREE.BufferGeometry, m: THREE.Material) => add(new THREE.Mesh(g, m));

    const BAY = 8, zs: number[] = []; for (let i = 0; i < 9; i++) zs.push(44 - i * BAY);
    const sides = zs.flatMap((z) => [{ p: [-11, 0, z] as [number, number, number], ry: Math.PI / 2 }, { p: [11, 0, z] as [number, number, number], ry: -Math.PI / 2 }]);
    // lower arcade
    const op: B.Opening = { x: 0, w: 5.4, spring: 4.2, rise: 2.7 };
    add(this.inst(B.archWall(BAY, 9, 0.9, [op]), M.stone, sides));
    add(this.inst(B.merge([B.archTrim(op, 0.13, 0.52, this.low ? 50 : 90), B.archTrim({ ...op, w: 6.1, spring: 4.2, rise: 3.15 }, 0.06, 0.5, this.low ? 40 : 70)]), M.gold, sides));
    // upper jharokhas
    const ups: B.Opening[] = [-2.5, 0, 2.5].map((x) => ({ x, w: 1.6, spring: 1.6, rise: 0.95, base: 0.6 }));
    const up = B.archWall(BAY, 4.2, 0.7, ups, 7).translate(0, 9.6, 0);
    add(this.inst(up, M.rose, sides));
    add(this.inst(B.merge([...ups.map((o) => B.archTrim(o, 0.06, 0.42, this.low ? 24 : 44).translate(0, 9.6, 0)), B.box(BAY, 0.28, 1.5, 0, 9.3, 0.2), B.box(BAY, 0.14, 1.9, 0, 9.55, 0.25), B.box(BAY, 0.22, 1.5, 0, 13.9, 0.1)]), M.gold, sides));
    // merlons
    const ml: { p: [number, number, number]; ry: number }[] = [];
    const mer = B.archWall(0.86, 1.15, 0.3, [], 5);
    const mShape = new THREE.Shape(); mShape.moveTo(-0.42, 0); mShape.lineTo(-0.42, 0.55); mShape.quadraticCurveTo(-0.4, 0.95, 0, 1.25); mShape.quadraticCurveTo(0.4, 0.95, 0.42, 0.55); mShape.lineTo(0.42, 0);
    mer.dispose();
    const merG = new THREE.ExtrudeGeometry(mShape, { depth: 0.3, bevelEnabled: false, curveSegments: 5 });
    for (let z = 47.5; z > -24; z -= 1) ml.push({ p: [-11, 14, z], ry: Math.PI / 2 }, { p: [11, 14, z], ry: -Math.PI / 2 });
    add(this.inst(merG, M.stone, ml));
    // lit interiors
    const inner = new THREE.MeshBasicMaterial({ map: (() => { const t = T.interior(); t.wrapS = THREE.RepeatWrapping; return t; })(), fog: true }); inner.color.setRGB(1, 0.66, 0.36);
    add(this.inst(new THREE.PlaneGeometry(BAY, 13).translate(0, 6.5, -2.2), inner, sides));
    // pillars in front of the arcade
    const pl: { p: [number, number, number] }[] = []; for (let z = 48; z >= -24; z -= BAY) pl.push({ p: [-10, 0, z] }, { p: [10, 0, z] });
    add(this.inst(B.pillarShaft(9.2, 0.62), M.smooth, pl)); add(this.inst(B.pillarGold(9.2, 0.62), M.gold, pl));
    // chhatris on the roofline
    const [cs, cg] = B.chhatri(1.7, 3.4);
    const cl = zs.filter((_, i) => i % 2 === 0).flatMap((z) => [{ p: [-11.6, 14, z] as [number, number, number] }, { p: [11.6, 14, z] as [number, number, number] }]);
    add(this.inst(cs, M.stone, cl)); add(this.inst(cg, M.gold, cl));

    // transverse arches with chandeliers
    const bigO: B.Opening = { x: 0, w: 15, spring: 6.6, rise: 5.6 };
    const aw = B.archWall(21, 14, 1.2, [bigO], 11), at2 = B.merge([B.archTrim(bigO, 0.18, 0.7, 220), B.archTrim(bigO, 0.18, -0.7, 220), B.archTrim({ ...bigO, w: 16.1, rise: 6.2 }, 0.08, 0.66, 200)]);
    const az = [38, 22, 4, -12];
    const archReal = new THREE.Group();
    archReal.add(this.inst(aw, M.wall, az.map((z) => ({ p: [0, 0, z] as [number, number, number] }))), this.inst(at2, M.gold, az.map((z) => ({ p: [0, 0, z] as [number, number, number] }))));
    const ch = this.chandelier();
    const chz = [38, 30, 22, 4, -12].map((z) => ({ p: [0, 8.6, z] as [number, number, number] }));
    archReal.add(this.inst(ch.gold, M.gold, chz), this.inst(ch.crystal, new THREE.MeshPhysicalMaterial({ color: 0xfff0d8, roughness: 0.05, metalness: 0, transmission: 0, clearcoat: 1, emissive: 0x6a4420, emissiveIntensity: 0.7 }), chz));
    this.arches.add(archReal);
    const cf = this.flames(chz.flatMap(({ p }) => ch.flames.flatMap(([x, y, z]) => [x + p[0], y + p[1], z + p[2]])), 0.6); this.arches.add(cf.p);
    const cglow = this.flames(chz.flatMap(({ p }) => [p[0], p[1], p[2]]), 4, { color: 0x3a220c }); this.arches.add(cglow.p);
    S.add(this.arches);

    // facade
    const fo: B.Opening = { x: 0, w: 7.4, spring: 5.6, rise: 4.1 };
    const so: B.Opening[] = [-8, 8].map((x) => ({ x, w: 3.2, spring: 4.2, rise: 1.8 }));
    const su: B.Opening[] = [-8, 8].flatMap((x) => [-1.2, 1.2].map((d) => ({ x: x + d, w: 1.5, spring: 10, rise: 0.9, base: 8.6 })));
    single(B.archWall(24, 14, 1.6, [fo, ...so, ...su], 9).translate(0, 0, -30), M.stone);
    single(B.archWall(12, 17, 1.4, [fo], 9).translate(0, 0, -29), M.rose);
    single(B.merge([
      B.archTrim(fo, 0.2, -28.2, 180), B.archTrim({ ...fo, w: 8.6, rise: 4.7 }, 0.09, -28.2, 180), ...so.map((o) => B.archTrim(o, 0.1, -29.1, 100)), ...su.map((o) => B.archTrim(o, 0.06, -29.1, 50)),
      B.box(24.6, 0.3, 2.6, 0, 8, -30), B.box(24.6, 0.3, 2.6, 0, 14, -30), B.box(12.6, 0.4, 2.6, 0, 17, -29),
      B.box(0.2, 17, 0.2, -6, 8.5, -28.2), B.box(0.2, 17, 0.2, 6, 8.5, -28.2),
    ]), M.gold);
    const facadePlane = new THREE.PlaneGeometry(24, 14).translate(0, 7, -32.5); { const u = facadePlane.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 3); }
    const facadeGlow = new THREE.Mesh(facadePlane, inner); add(facadeGlow);
    const fm: { p: [number, number, number] }[] = [];
    for (let x = -11.5; x <= 11.5; x++) if (Math.abs(x) > 6) fm.push({ p: [x, 14.1, -29.8] }); for (let x = -5.5; x <= 5.5; x++) fm.push({ p: [x, 17.2, -28.8] });
    add(this.inst(merG, M.stone, fm));
    // domes
    single(B.merge([B.at(B.lathe([[4.6, 0], [4.6, 1.4], [4.9, 1.5], [4.9, 1.8], [4.3, 2]], 32), 0, 16.8, -33), ...[-8.5, 8.5].map((x) => B.at(B.lathe([[2.3, 0], [2.3, 1], [2.5, 1.1], [2.2, 1.3]], 24), x, 14, -32))]), M.stone);
    const domeMat = new THREE.MeshStandardMaterial({ color: 0xe8b765, metalness: 0.9, roughness: 0.36 });
    single(B.merge([B.at(B.onion(4.2, 64), 0, 18.7, -33), B.at(B.kalash(2), 0, 25.3, -33), ...[-8.5, 8.5].flatMap((x) => [B.at(B.onion(2), x, 15.2, -32), B.at(B.kalash(1), x, 18.3, -32)])]), domeMat);
    // towers
    const tz = -29;
    for (const x of [-13.6, 13.6]) {
      single(B.lathe([[2.6, 0], [2.6, 0.8], [2.3, 1], [2.2, 8], [2.5, 8.2], [2.5, 8.6], [2.15, 8.8], [2.05, 16.5], [2.7, 17], [2.7, 17.4], [0.1, 17.4]], 8).translate(x, 0, tz), M.rose);
      const [a, b] = B.chhatri(1.9, 3.6); single(a.translate(x, 17.4, tz), M.stone); single(b.translate(x, 17.4, tz), M.gold);
    }
    // steps to the facade
    single(B.merge([0, 1, 2, 3, 4].map((i) => B.box(11 - i * 0.7, 0.24, 1, 0, 0.12 + i * 0.24, -22.5 - i * 0.9))), M.smooth);

    // marigolds
    const mg = new THREE.IcosahedronGeometry(0.15, this.low ? 0 : 1), cols = [0xff9a1f, 0xffb52e, 0xf27a12, 0xfff0d0, 0xb31f2e];
    const fl: [number, number, number, number, number][] = [], R = T.rng(5);
    const swag = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, sag: number, n: number, sz = 1, c?: number) => { for (let i = 0; i <= n; i++) { const t = i / n; fl.push([lerp(x0, x1, t), lerp(y0, y1, t) - Math.sin(t * Math.PI) * sag, lerp(z0, z1, t), sz * (0.85 + R() * 0.4), c ?? (i % 9 === 0 ? 3 : i % 3 === 0 ? 1 : 0)]); } };
    for (let z = 48; z > -24; z -= BAY) for (const x of [-9.9, 9.9]) { swag(x, 8.6, z, x, 8.6, z - BAY, 1.5, 34); swag(x, 8.6, z, x, 8.6, z - BAY, 0.7, 30, 0.8, 3); for (let k = 0; k < 9; k++) fl.push([x, 8.4 - k * 0.26, z, 1.1, k % 3 ? 2 : 4]); }
    const curve = B.archCurve({ ...fo, w: 8, rise: 4.4 }, -28);
    for (let i = 0; i <= 120; i++) { const p = curve.getPointAt(i / 120); for (let k = 0; k < 3; k++) fl.push([p.x + (R() - 0.5) * 0.55, p.y + (R() - 0.5) * 0.55, p.z + R() * 0.5, 1 + R() * 1.1, Math.floor(R() * 5)]); }
    for (let x = -3; x <= 3; x += 0.6) { const n = 7 - Math.round(Math.abs(x)); for (let k = 0; k < n; k++) fl.push([x, 8.9 - Math.abs(x) * 0.35 - k * 0.27, -28.6, 0.8, k % 4 === 3 ? 3 : k % 2]); }
    // floral urns
    for (let z = 40; z > -20; z -= 8) for (const x of [-7.6, 7.6]) for (let k = 0; k < (this.low ? 30 : 56); k++) { const a = R() * 6.28, e = R() * 1.45, r = 0.72; fl.push([x + Math.cos(a) * Math.cos(e) * r, 1.55 + Math.sin(e) * r, z + Math.sin(a) * Math.cos(e) * r, 0.75 + R() * 0.5, R() < 0.4 ? 3 : R() < 0.5 ? 4 : 0]); }
    const fi = new THREE.InstancedMesh(mg, new THREE.MeshStandardMaterial({ roughness: 0.75, flatShading: true, emissive: 0x2a0d02 }), fl.length), o = new THREE.Object3D(), col = new THREE.Color();
    fl.forEach(([x, y, z, s, c], i) => { o.position.set(x, y, z); o.rotation.set(i, i * 2, 0); o.scale.setScalar(s); o.updateMatrix(); fi.setMatrixAt(i, o.matrix); fi.setColorAt(i, col.set(cols[c])); });
    fi.frustumCulled = false; add(fi);
    const urns: { p: [number, number, number] }[] = []; for (let z = 40; z > -20; z -= 8) urns.push({ p: [-7.6, 0, z] }, { p: [7.6, 0, z] });
    add(this.inst(B.lathe(B.profile([[0.5, 0], [0.55, 0.1], [0.2, 0.3], [0.5, 0.7], [0.68, 1.05], [0.5, 1.35], [0.62, 1.5]]), 24), M.goldCarved, urns));

    // fountain
    const FZ = 15;
    single(B.merge([
      B.lathe([[3.6, 0], [3.6, 0.5], [3.75, 0.55], [3.75, 0.7], [3.3, 0.7], [3.2, 0.3], [0.3, 0.3]], 16),
      B.lathe(B.profile([[0.7, 0.3], [0.5, 0.7], [0.3, 1.1], [0.45, 1.4], [0.35, 1.6], [1.8, 1.85], [1.9, 2.0], [1.6, 1.98], [0.3, 1.9], [0.24, 2.4], [0.3, 2.6], [1.0, 2.85], [1.05, 2.95], [0.85, 2.93], [0.12, 2.9], [0.12, 3.3], [0.02, 3.5]], 90), 32),
    ]).translate(0, 0, FZ), M.smooth);
    const ring = B.merge([[3.75, 0.63], [1.9, 2.0], [1.05, 2.95]].map(([r, y]) => new THREE.TorusGeometry(r, 0.05, 8, 64).rotateX(Math.PI / 2).translate(0, y, FZ))); single(ring, M.gold);
    const wm = new THREE.ShaderMaterial({
      transparent: true, uniforms: { t: this.time }, vertexShader: "varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `varying vec2 u; uniform float t; void main(){ float r=length(u); float w=sin(r*9.-t*5.)*.5+sin(r*15.-t*7.+u.x*2.)*.5; vec3 c=mix(vec3(.16,.09,.07),vec3(.95,.66,.34),smoothstep(.3,1.,w)*.6+.14); gl_FragColor=vec4(c,.85);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
    });
    const pool = new THREE.Mesh(new THREE.CircleGeometry(3.3, 48), wm); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.56, FZ); S.add(pool);
    S.add(this.jets(FZ));

    // diyas
    const dp: [number, number, number][] = []; for (let z = 47; z > -22; z -= 1.6) for (const x of [-5.6, 5.6]) dp.push([x, 0, z]);
    add(this.inst(B.lathe([[0.02, 0], [0.1, 0.02], [0.18, 0.1], [0.15, 0.1], [0.02, 0.05]], 14), M.gold, dp.map((p) => ({ p }))));
    S.add(this.flames(dp.flatMap(([x, y, z]) => [x, y + 0.22, z]), 0.8).p);
    S.add(this.flames(dp.flatMap(([x, y, z]) => [x, -y - 0.22, z]), 0.5, { color: 0xa0683a }).p);

    // mirrored copy under a polished floor
    if (!this.low) {
      const cheap = new Map<THREE.Material, THREE.Material>();
      const mir = real.clone(); mir.scale.y = -1;
      mir.traverse((m) => { const q = m as THREE.Mesh; if (!q.isMesh) return; const src = q.material as THREE.MeshStandardMaterial; if (!src.isMeshStandardMaterial) return; if (!cheap.has(src)) cheap.set(src, new THREE.MeshLambertMaterial({ color: src.color, map: src.map, emissive: src.metalness > 0.5 ? new THREE.Color(0x4a2c0c) : new THREE.Color(0x000000) })); q.material = cheap.get(src)!; });
      S.add(mir);
    }
    const fm2 = new THREE.MeshStandardMaterial({ map: T.floor([4, 18]), roughness: 0.42, metalness: 0.05, transparent: !this.low, opacity: this.low ? 1 : 0.8, color: 0xd8c2ac, envMap: this.env, envMapIntensity: 0.22 });
    const fl2 = new THREE.Mesh(new THREE.PlaneGeometry(24, 108), fm2); fl2.rotation.x = -Math.PI / 2; fl2.position.z = 16; S.add(fl2);

    // lights
    const sun = new THREE.DirectionalLight(0xff9a5c, 0.95); sun.position.set(-18, 26, 30); S.add(sun);
    const hemi = new THREE.HemisphereLight(0xffc893, 0x4a1a1a, 0.22); S.add(hemi);
    
    const fl3 = new THREE.PointLight(0xffa850, 170, 30, 1.6); fl3.position.set(0, 6, -20); S.add(fl3);

    // fairy lights
    const fp: number[] = [];
    const line = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n: number) => { for (let i = 0; i <= n; i++) { const t = i / n; fp.push(lerp(x0, x1, t), lerp(y0, y1, t), lerp(z0, z1, t)); } };
    for (const x of [-10.2, 10.2]) { line(x, 13.9, 48, x, 13.9, -26, 120); line(x, 9.4, 48, x, 9.4, -26, 120); }
    line(-12, 14.3, -28.6, 12, 14.3, -28.6, 50); line(-6, 17.4, -28, 6, 17.4, -28, 30); line(-12, 8.2, -28.6, 12, 8.2, -28.6, 50);
    for (const x of [-6, 6]) line(x, 0, -28, x, 17, -28, 40);
    for (let i = 0; i <= 80; i++) { const p = B.archCurve({ ...fo, w: 9.2, rise: 5 }, -28).getPointAt(i / 80); fp.push(p.x, p.y, p.z); }
    const domeLine = (cx: number, cy: number, cz: number, r: number, ribs: number) => { const pr = B.profile([[r * 0.9, 0], [r * 1.06, r * 0.18], [r * 1.1, r * 0.45], [r * 0.95, r * 0.82], [r * 0.6, r * 1.15], [r * 0.25, r * 1.38], [r * 0.08, r * 1.55]], 22); for (let k = 0; k < ribs; k++) { const a = (k / ribs) * Math.PI * 2; for (const [x, y] of pr) fp.push(cx + Math.cos(a) * x * 1.03, cy + y, cz + Math.sin(a) * x * 1.03); } };
    domeLine(0, 18.7, -33, 4.2, 16); domeLine(-8.5, 15.2, -32, 2, 10); domeLine(8.5, 15.2, -32, 2, 10);
    for (const x of [-13.6, 13.6]) { for (const y of [8.4, 17.2]) for (let k = 0; k < 28; k++) { const a = (k / 28) * 6.28; fp.push(x + Math.cos(a) * 2.75, y, tz + Math.sin(a) * 2.75); } for (let k = 0; k < 5; k++) { const a = 0.3 + k * 0.63; line(x + Math.cos(a) * 2.3, 0, tz + Math.sin(a) * 2.3, x + Math.cos(a) * 2.2, 17, tz + Math.sin(a) * 2.2, 30); } }
    const fa = this.flames(fp, 0.62); this.fairy = fa.m; S.add(fa.p);

    this.buildPetals(S); S.add(this.dust(this.low ? 200 : 500, [20, 14, 80], [0, 7, 10]));
    this.buildDoor(S);
  }

  private chandelier() {
    const gold: THREE.BufferGeometry[] = [], cr: THREE.BufferGeometry[] = [], flames: [number, number, number][] = [];
    gold.push(new THREE.CylinderGeometry(0.05, 0.05, 4, 8).translate(0, 2.2, 0), B.lathe(B.profile([[0.02, -0.9], [0.18, -0.7], [0.1, -0.5], [0.35, -0.2], [0.14, 0.1], [0.24, 0.5], [0.08, 0.9], [0.14, 1.2], [0.02, 1.5]]), 16));
    const oct = new THREE.OctahedronGeometry(0.09);
    for (const [r, y, n] of [[1.75, 0, 14], [1.15, 0.65, 10], [0.6, 1.25, 6]] as const) {
      gold.push(new THREE.TorusGeometry(r, 0.055, 8, 48).rotateX(Math.PI / 2).translate(0, y, 0));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
        gold.push(new THREE.CylinderGeometry(0.05, 0.09, 0.24, 8).translate(x, y + 0.14, z));
        flames.push([x, y + 0.38, z]);
        for (let k = 0; k < 4; k++) cr.push(B.at(oct, x, y - 0.16 - k * 0.15, z, 0.9 - k * 0.15));
        const a2 = a + Math.PI / n; for (let k = 0; k < 4; k++) { const q = k / 3; cr.push(B.at(oct, Math.cos(a2) * r * (1 - q * 0.5), y - 0.1 - Math.sin(q * 2.6) * 0.35, Math.sin(a2) * r * (1 - q * 0.5), 0.6)); }
      }
    }
    for (let k = 0; k < 6; k++) cr.push(B.at(oct, 0, -1 - k * 0.14, 0, 1.5 - k * 0.2));
    return { gold: B.merge(gold), crystal: B.merge(cr), flames };
  }

  private jets(z: number) {
    const N = this.low ? 500 : 1500, R = T.rng(3), g = new THREE.BufferGeometry();
    const a = new Float32Array(N * 3), q = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { a[i * 3] = R() * 6.283; a[i * 3 + 1] = R(); a[i * 3 + 2] = Math.floor(R() * 3); q[i * 2] = R(); q[i * 2 + 1] = R(); }
    g.setAttribute("position", new THREE.BufferAttribute(a, 3)); g.setAttribute("q", new THREE.BufferAttribute(q, 2));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: this.time, px: this.px },
      vertexShader: `attribute vec2 q; uniform float t,px; varying float al; void main(){ float k=position.z; float th=floor(position.x/6.283*16.)/16.*6.283+(q.x-.5)*.1; float life=fract(position.y+t*(.55+q.y*.05));
        float r0=k<.5?.02:(k<1.5?1.0:1.85), y0=k<.5?3.4:(k<1.5?2.95:2.0); float v=k<.5?1.5:.95, up=k<.5?3.2:.5; float T=life*(k<.5?1.5:.95);
        vec3 p=vec3(cos(th)*(r0+v*T*.9),y0+up*T-3.6*T*T,sin(th)*(r0+v*T*.9)); p.xz+=(q-.5)*.06; al=step(.5,p.y)*(.7-.45*life); vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=clamp(px*.03*(.6+q.x*.6)/(-mv.z),1.,7.); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying float al; void main(){ float g=smoothstep(1.,0.,length(gl_PointCoord-.5)*2.); gl_FragColor=vec4(1.,.88,.7,al*g*.6);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
    });
    const p = new THREE.Points(g, m); p.position.z = z; p.frustumCulled = false; return p;
  }

  private buildPetals(S: THREE.Scene) {
    const N = this.low ? 160 : 420, R = T.rng(21);
    const base = new THREE.PlaneGeometry(0.2, 0.26, 2, 3), g = new THREE.InstancedBufferGeometry();
    { const p = base.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setX(i, x * (1 - Math.pow(Math.abs(y) / 0.13, 2) * 0.55)); p.setZ(i, x * x * 5 + y * y * 1.5); } }
    g.index = base.index; g.setAttribute("position", base.attributes.position); g.setAttribute("uv", base.attributes.uv);
    const off = new Float32Array(N * 3), rnd = new Float32Array(N * 4), col = new Float32Array(N * 3), c = new THREE.Color();
    const pal = [0xc4243b, 0xe0566a, 0xf3a5a5, 0xff9a2a, 0xffd9a0];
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

  private buildDoor(S: THREE.Scene) {
    const M = this.mats, D = new THREE.Group(); D.position.z = 50; this.doorGroup = D;
    const o: B.Opening = { x: 0, w: 8, spring: 7, rise: 4 };
    D.add(new THREE.Mesh(B.archWall(40, 26, 1.4, [o], 9), M.lacquer));
    const trims = [0, 0.9, 1.9].map((e, i) => B.archTrim({ ...o, w: 8 + e, rise: 4 + e * 0.5 }, i === 0 ? 0.2 : 0.11, 0.85, 220));
    D.add(new THREE.Mesh(B.merge([...trims, B.box(13.4, 0.3, 0.5, 0, 14.2, 0.8), B.box(0.3, 14.2, 0.5, -6.6, 7.1, 0.8), B.box(0.3, 14.2, 0.5, 6.6, 7.1, 0.8)]), M.gold));
    // engaged pillars, kalash, torana
    for (const x of [-7.6, 7.6]) { const a = new THREE.Mesh(B.pillarShaft(14, 0.85), M.gold), b = new THREE.Mesh(B.pillarGold(14, 0.85), M.gold); a.position.set(x, 0, 1.2); b.position.copy(a.position); D.add(a, b); }
    const medal = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 10, 48), M.gold); 
    for (const x of [-5.2, 5.2]) { const m = medal.clone(); m.position.set(x, 12.6, 0.85); D.add(m); const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 12), M.gold); b.scale.z = 0.4; b.position.copy(m.position); D.add(b); const ps: THREE.BufferGeometry[] = []; for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283; ps.push(new THREE.SphereGeometry(0.16, 10, 8).scale(0.6, 1.5, 0.5).rotateZ(-a).translate(x + Math.sin(a) * 1.25, 12.6 + Math.cos(a) * 1.25, 0.85)); } D.add(new THREE.Mesh(B.merge(ps), M.gold)); }
    D.add(new THREE.Mesh(B.merge([B.at(B.kalash(1.5), 0, 14.3, 0.8), B.at(B.kalash(1), -3.4, 14.3, 0.8), B.at(B.kalash(1), 3.4, 14.3, 0.8)]), M.gold));
    // leaves
    const make = (sgn: 1 | -1) => {
      const hinge = new THREE.Group(); hinge.position.set(-sgn * 3.95, 0, 0);
      const sh = new THREE.Shape(); const N = 24; sh.moveTo(0, 0); sh.lineTo(3.93 * sgn, 0);
      const top = (u: number) => 7 + 4.35 * Math.pow(Math.max(0, Math.sin((u * Math.PI) / 2)), 0.8); // u 0 at hinge → 1 at centre
      for (let i = N; i >= 0; i--) sh.lineTo((i / N) * 3.93 * sgn, top(i / N));
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
      hinge.add(new THREE.Mesh(g, M.goldCarved));
      const deco: THREE.BufferGeometry[] = [];
      const X = (u: number) => u * 3.93 * sgn;
      for (const y of [0.5, 3.1, 5.7]) { // raised panels
        for (const [w, h, x, yy] of [[3.1, 0.12, 0.5, y], [3.1, 0.12, 0.5, y + 2.2]] as const) deco.push(B.box(w, h, 0.14, X(x), yy, 0.42));
        for (const x of [0.11, 0.89]) deco.push(B.box(0.12, 2.3, 0.14, X(x), y + 1.1, 0.42));
        deco.push(new THREE.TorusGeometry(0.72, 0.06, 8, 40).translate(X(0.5), y + 1.1, 0.42));
        for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; deco.push(new THREE.SphereGeometry(0.13, 10, 6).scale(1, 1, 0.6).translate(X(0.5) + Math.cos(a) * 0.47, y + 1.1 + Math.sin(a) * 0.47, 0.42)); }
        deco.push(new THREE.SphereGeometry(0.3, 16, 10).scale(1, 1, 0.8).translate(X(0.5), y + 1.1, 0.42));
        for (const x of [0.24, 0.76]) for (const d of [0.32, 1.88]) deco.push(new THREE.SphereGeometry(0.1, 10, 6).translate(X(x), y + d, 0.42));
      }
      for (let k = 0; k < 22; k++) deco.push(new THREE.SphereGeometry(0.075, 8, 6).translate(X(0.965), 0.4 + k * 0.48, 0.42));
      deco.push(new THREE.TorusGeometry(0.34, 0.06, 8, 32).translate(X(0.84), 5.5, 0.62), new THREE.SphereGeometry(0.16, 12, 8).translate(X(0.84), 5.86, 0.5));
      const dm = new THREE.Mesh(B.merge(deco), M.gold); hinge.add(dm);
      return hinge;
    };
    this.leafL = make(1); this.leafR = make(-1); D.add(this.leafL, this.leafR);
    // light behind the door
    this.doorGlow = new THREE.MeshBasicMaterial({ map: T.glow("255,236,190", "255,170,80"), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(22, 26), this.doorGlow); gl.position.set(0, 6, -3.2); D.add(gl);
    this.doorLight = new THREE.PointLight(0xffc070, 20, 40, 1.5); S.add(this.doorLight);
    const step = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ map: T.floor([10, 7]), roughness: 0.25, color: 0x9a7a66 })); step.rotation.x = -Math.PI / 2; step.position.set(0, 0.02, 21); D.add(step);
    const dp: number[] = []; for (let i = 0; i < 7; i++) for (const x of [-5.4, 5.4]) dp.push(x + Math.sign(x) * i * 0.35, 0.35, 2.4 + i * 1.6);
    D.add(this.flames(dp, 1).p);
    S.add(D);
  }
}
