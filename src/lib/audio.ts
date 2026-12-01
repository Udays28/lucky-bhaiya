import { wedding } from "@/wedding.config";

/** Generated Indian ensemble (tanpura, santoor, bansuri, shehnai) in Raag Bhupali, plus sound effects.
 *  If wedding.music.src is set, that recording plays instead of the ensemble. */
class Sound {
  private ctx?: AudioContext; private music!: GainNode; private fx!: GainNode; private verb!: ConvolverNode;
  private el?: HTMLAudioElement; private timers: number[] = [];
  on = false;
  private subs = new Set<(on: boolean) => void>();
  subscribe(f: (on: boolean) => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }

  private init() {
    if (this.ctx) return;
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const c = (this.ctx = new C());
    const master = c.createDynamicsCompressor(); master.threshold.value = -16; master.ratio.value = 4; master.connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = 0;
    this.fx = c.createGain(); this.fx.gain.value = 0.8;
    this.verb = c.createConvolver();
    if (!wedding.music.src) { const len = c.sampleRate * 3.6, b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.verb.buffer = b; }
    const wet = c.createGain(); wet.gain.value = 0.42; this.verb.connect(wet); wet.connect(master);
    this.music.connect(master); this.fx.connect(master);
    if (!wedding.music.src) { this.music.connect(this.verb); this.fx.connect(this.verb); } // live reverb only when the music itself is live
    document.addEventListener("visibilitychange", () => { if (document.hidden) { c.suspend(); this.el?.pause(); } else if (this.on) { c.resume(); this.el?.play().catch(() => {}); } });
  }

  async start() {
    if (this.on) return;
    this.init(); this.on = true; this.subs.forEach((f) => f(true));
    if (wedding.music.src) { this.el ??= Object.assign(new Audio(wedding.music.src), { loop: true, volume: 0.75 }); this.el.play().catch(() => {}); } // must start inside the tap on iPhones
    await this.ctx!.resume();
    if (wedding.music.src) return;
    this.music.gain.cancelScheduledValues(0); this.music.gain.setTargetAtTime(0.5, this.ctx!.currentTime, 1.2);
    if (!this.timers.length) this.perform();
  }
  stop() {
    this.on = false; this.subs.forEach((f) => f(false)); this.el?.pause();
    if (this.ctx) this.music.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
    this.timers.forEach(clearTimeout); this.timers = [];
  }
  toggle() { if (this.on) this.stop(); else this.start(); }

  /* ── instruments ── */
  private SA = 138.59; // C#
  private f(deg: number) { // Bhupali: S R G P D
    const s = [0, 2, 4, 7, 9], o = Math.floor(deg / 5), i = ((deg % 5) + 5) % 5;
    return this.SA * 2 * Math.pow(2, o + s[i] / 12);
  }
  private cache = new Map<string, AudioBuffer>();
  private pluck(freq: number, when: number, vol: number, decay = 0.996, bright = 0.5, pan = 0) {
    const c = this.ctx!, key = `${freq.toFixed(1)}|${decay}|${bright}`;
    let b = this.cache.get(key);
    if (!b) {
      const sr = c.sampleRate, n = Math.round(sr / freq), L = Math.floor(sr * 3);
      b = c.createBuffer(1, L, sr); const d = b.getChannelData(0), ring = new Float32Array(n);
      let prev = 0; for (let i = 0; i < n; i++) { const r = Math.random() * 2 - 1; prev = prev * (1 - bright) + r * bright; ring[i] = prev; }
      for (let i = 0; i < L; i++) { const j = i % n, k = (j + 1) % n; d[i] = ring[j]; ring[j] = (ring[j] + ring[k]) * 0.5 * decay; }
      for (let i = 0; i < 200; i++) { d[L - 1 - i] *= i / 200; }
      this.cache.set(key, b);
    }
    const s = c.createBufferSource(); s.buffer = b;
    const g = c.createGain(); g.gain.value = vol;
    const p = c.createStereoPanner(); p.pan.value = pan;
    s.connect(g).connect(p).connect(this.music); s.start(when);
  }
  private santoor(freq: number, when: number, vol = 0.22) { this.pluck(freq, when, vol, 0.9985, 0.85, -0.25); this.pluck(freq * 1.003, when + 0.008, vol * 0.7, 0.9985, 0.85, -0.1); }

  private breath(freq: number, when: number, dur: number, vol: number, kind: "flute" | "shehnai", from?: number) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain();
    o.type = kind === "flute" ? "sine" : "sawtooth";
    o.frequency.setValueAtTime(from ?? freq * 0.97, when); o.frequency.exponentialRampToValueAtTime(freq, when + (from ? 0.22 : 0.1)); // meend
    const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5.1; vg.gain.setValueAtTime(0, when); vg.gain.linearRampToValueAtTime(freq * (kind === "flute" ? 0.009 : 0.012), when + dur * 0.7); v.connect(vg).connect(o.frequency);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + 0.12); g.gain.setValueAtTime(vol * 0.85, when + dur * 0.7); g.gain.linearRampToValueAtTime(0, when + dur);
    const pan = c.createStereoPanner(); pan.pan.value = kind === "flute" ? 0.3 : 0.05;
    if (kind === "flute") {
      const o2 = c.createOscillator(), g2 = c.createGain(); o2.frequency.value = freq * 2; g2.gain.value = 0.16; o2.connect(g2).connect(g); o2.start(when); o2.stop(when + dur);
      const n = c.createBufferSource(); n.buffer = this.noise(); n.loop = true; const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = freq * 2; bp.Q.value = 3; const ng = c.createGain(); ng.gain.value = 0.1; n.connect(bp).connect(ng).connect(g); n.start(when); n.stop(when + dur);
      o.connect(g);
    } else {
      const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), lp = c.createBiquadFilter();
      f1.type = f2.type = "peaking"; f1.frequency.value = 1150; f1.gain.value = 12; f1.Q.value = 2; f2.frequency.value = 2700; f2.gain.value = 7; f2.Q.value = 3; lp.type = "lowpass"; lp.frequency.value = 3400;
      o.connect(f1).connect(f2).connect(lp).connect(g);
    }
    g.connect(pan).connect(this.music); o.start(when); v.start(when); o.stop(when + dur + 0.05); v.stop(when + dur + 0.05);
  }
  private _n?: AudioBuffer;
  private noise() { if (!this._n) { const c = this.ctx!; this._n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this._n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return this._n; }

  private phrases = [
    [[0, 2], [1, 1], [2, 3], [1, 1], [2, 1], [3, 4]], [[4, 1], [3, 1], [2, 2], [3, 1], [4, 1], [5, 4]], [[5, 2], [6, 1], [5, 1], [4, 1], [3, 3]], [[3, 1], [2, 1], [1, 1], [2, 1], [0, 4]], [[2, 1], [3, 1], [4, 2], [5, 1], [4, 1], [3, 1], [2, 3]], [[5, 1], [6, 1], [7, 3], [6, 1], [5, 3]],
  ];
  private perform() {
    const beat = 0.62;
    const loop = (fn: () => number) => { const run = () => { if (!this.on) return; const d = fn(); const id = window.setTimeout(run, d * 1000); this.timers.push(id); if (this.timers.length > 60) this.timers.splice(0, 30); }; run(); };
    // tanpura
    loop(() => { const t = this.ctx!.currentTime + 0.1; [this.SA * 1.5 / 1, this.SA * 2, this.SA * 2, this.SA].forEach((f, i) => this.pluck(f, t + i * 0.95, 0.15, 0.9992, 0.35, 0.15 - i * 0.1)); return 3.8; });
    // santoor ripple
    loop(() => {
      const t = this.ctx!.currentTime + 0.1, st = Math.floor(Math.random() * 4);
      const pat = Math.random() < 0.5 ? [0, 2, 3, 5, 3, 2, 4, 3] : [5, 4, 3, 2, 3, 4, 2, 0];
      pat.forEach((p, i) => this.santoor(this.f(p + (st > 2 ? 2 : 0)), t + i * beat * 0.5, 0.1 + (i % 4 === 0 ? 0.06 : 0)));
      if (Math.random() < 0.4) for (let k = 0; k < 8; k++) this.santoor(this.f(5), t + pat.length * beat * 0.5 + k * 0.085, 0.05 + k * 0.008); // tremolo
      return pat.length * beat * 0.5 + beat * 3;
    });
    // flute and shehnai answer each other
    let turn = 0;
    loop(() => {
      let t = this.ctx!.currentTime + 1.2; const t0 = t, ph = this.phrases[Math.floor(Math.random() * this.phrases.length)], sh = turn++ % 3 === 2;
      let prev: number | undefined;
      for (const [d, l] of ph) { const f = this.f(d + (sh ? 0 : 5)); this.breath(f, t, l * beat * 1.04, sh ? 0.035 : 0.1, sh ? "shehnai" : "flute", prev); prev = f; t += l * beat; }
      return t - t0 + 2.5 + Math.random() * 2.5;
    });
  }

  /* ── effects (only when sound is on) ── */
  bell(vol = 0.22, base = 520) {
    if (!this.on || !this.ctx) return; const c = this.ctx, t = c.currentTime;
    [[1, 1], [2.01, 0.55], [2.74, 0.4], [3.76, 0.25], [5.2, 0.12]].forEach(([m, a]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = base * m; g.gain.setValueAtTime(vol * a, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 4 / Math.sqrt(m)); o.connect(g).connect(this.fx); o.start(t); o.stop(t + 4); });
  }
  door() {
    if (!this.on || !this.ctx) return; const c = this.ctx, t = c.currentTime;
    const n = c.createBufferSource(); n.buffer = this.noise(); n.loop = true; const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(90, t); lp.frequency.linearRampToValueAtTime(260, t + 1.8); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.8, t + 0.5); g.gain.linearRampToValueAtTime(0, t + 3.4); n.connect(lp).connect(g).connect(this.fx); n.start(t); n.stop(t + 3.5);
    const o = c.createOscillator(), og = c.createGain(), bp = c.createBiquadFilter(); o.type = "sawtooth"; o.frequency.setValueAtTime(52, t); o.frequency.linearRampToValueAtTime(74, t + 2.4); bp.type = "bandpass"; bp.frequency.value = 420; bp.Q.value = 5; og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(0.07, t + 0.4); og.gain.linearRampToValueAtTime(0, t + 2.6); o.connect(bp).connect(og).connect(this.fx); o.start(t); o.stop(t + 2.7);
    setTimeout(() => this.shimmer(), 1100);
  }
  shimmer(vol = 0.05) {
    if (!this.on || !this.ctx) return; const c = this.ctx, t = c.currentTime;
    for (let i = 0; i < 12; i++) { const o = c.createOscillator(), g = c.createGain(), s = t + i * 0.055; o.type = "sine"; o.frequency.value = this.f(5 + i); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + 1.4); o.connect(g).connect(this.fx); o.start(s); o.stop(s + 1.5); }
  }
  whoosh(vol = 0.16) {
    if (!this.on || !this.ctx) return; const c = this.ctx, t = c.currentTime, n = c.createBufferSource(); n.buffer = this.noise(); const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 0.8; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(1800, t + 0.5); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.25); g.gain.linearRampToValueAtTime(0, t + 0.9); n.connect(bp).connect(g).connect(this.fx); n.start(t); n.stop(t + 1);
  }
}
export const sound = new Sound();
