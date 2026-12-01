"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { AnimatePresence, MotionConfig } from "framer-motion";
import type { Stage } from "@/three/stage";
import { gsap, ScrollTrigger, bus, isLite } from "@/lib/scroll";
import { sound } from "@/lib/audio";
import { guestName } from "@/lib/invite";
import Intro from "./Intro";
import Hero from "./Hero";
import Couple from "./Couple";
import Events from "./Events";
import Jain from "./Jain";
import Venue from "./Venue";
import Countdown from "./Countdown";
import Rsvp from "./Rsvp";
import Closing from "./Closing";
import Chrome from "./Chrome";
import { hasRsvp, hasVenue, wedding } from "@/wedding.config";

/** quietly fetch what later sections need, so nothing loads in the middle of a scroll */
function warm() {
  const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 800));
  idle(() => {
    const css = getComputedStyle(document.documentElement);
    for (const v of ["--f-mantra", "--f-mean", "--f-tiro"]) document.fonts.load(`24px ${css.getPropertyValue(v)}`, "णमो").catch(() => {});
    import("lottie-web/build/player/lottie_light"); import("@/lib/lottie-lotus");
    document.querySelectorAll<HTMLImageElement>("img[loading=lazy]").forEach((i, k) => setTimeout(() => { i.loading = "eager"; i.decode?.().catch(() => {}); }, 400 + k * 120));
  });
}

export default function Experience() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const introDone = useRef(false), last = useRef<Stage["s"] | undefined>(undefined), [gen, setGen] = useState(0);
  const [ready, setReady] = useState(false); // stage built, or known to be unavailable
  const [opened, setOpened] = useState(false);
  const [introGone, setIntroGone] = useState(false);
  const [guest, setGuest] = useState("");

  useEffect(() => {
    history.scrollRestoration = "manual"; scrollTo(0, 0);
    setGuest(guestName());
    document.body.classList.add("locked");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && !isLite()) { // touch screens already scroll natively and better
      const l = new Lenis({ lerp: 0.16 });
      l.on("scroll", ScrollTrigger.update); l.stop(); bus.lenis = l;
      const raf = (t: number) => l.raf(t * 1000); gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0);
      return () => { gsap.ticker.remove(raf); l.destroy(); bus.lenis = undefined; };
    }
  }, []);

  // build the 3D world; phones may throw a WebGL context away in the background, so a lost one is rebuilt on a fresh canvas
  useEffect(() => {
    let dead = false; const el = canvas.current!; const before = stage.current?.s ?? last.current;
    const lost = (e: Event) => { e.preventDefault(); last.current = stage.current?.s; setTimeout(() => { if (!dead) setGen((g) => g + 1); }, document.hidden ? 0 : 250); };
    el.addEventListener("webglcontextlost", lost);
    import("@/three/stage").then(({ Stage }) => {
      if (dead) return;
      try { const st = new Stage(el); if (before) { const { active, door, enter, hero, temple, closing, scene } = before; Object.assign(st.s, { active, door, enter, hero, temple, closing, scene }); } stage.current = st; dispatchEvent(new Event("stage-ready")); (window as unknown as { __stage: Stage }).__stage = st; } catch (e) { console.warn("3D unavailable", e); }
      setReady(true);
    }).catch(() => setReady(true));
    return () => { dead = true; el.removeEventListener("webglcontextlost", lost); stage.current?.dispose(); stage.current = null; };
  }, [gen]);

  // which 3D scene is on screen; the renderer sleeps while painted rooms cover it
  useEffect(() => {
    if (!opened) return;
    // asks the browser which section is really on screen, so it can never disagree with what the guest sees
    const els = gsap.utils.toArray<HTMLElement>("[data-stage]");
    const pick = () => {
      const h = innerHeight; let best: HTMLElement | null = null, most = 0;
      for (const el of els) { const r = el.getBoundingClientRect(), v = Math.min(r.bottom, h + 80) - Math.max(r.top, -80); if (v > most) { most = v; best = el; } }
      const s = stage.current?.s, c = canvas.current;
      if (s) { s.active = !!best; if (best) { s.scene = best.dataset.stage as "hero" | "jain" | "closing"; s.enter = introDone.current ? 1 : s.enter; } }
      if (c) c.style.visibility = best ? "visible" : "hidden";
    };
    const run = () => { if (introDone.current) pick(); };
    const io = new IntersectionObserver(run, { rootMargin: "80px 0px", threshold: [0, 0.01, 0.1, 0.25, 0.5] });
    els.forEach((e) => io.observe(e));
    const st = { kill: () => ScrollTrigger.removeEventListener("scrollEnd", run) }; ScrollTrigger.addEventListener("scrollEnd", run);
    addEventListener("pageshow", run); addEventListener("stage-ready", run); document.addEventListener("visibilitychange", run);
    const rise = gsap.utils.toArray<HTMLElement>("[data-rise]").map((el) => gsap.from(el, { y: 46, opacity: 0, duration: 1.2, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } }));
    ScrollTrigger.refresh();
    document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => { io.disconnect(); st.kill(); removeEventListener("pageshow", run); removeEventListener("stage-ready", run); document.removeEventListener("visibilitychange", run); rise.forEach((t) => { t.scrollTrigger?.kill(); t.kill(); }); };
  }, [opened]);

  const open = useCallback(() => {
    if (opened) return;
    sound.start(); sound.door();
    const s = stage.current?.s;
    const done = () => {
      introDone.current = true; setIntroGone(true); warm(); document.body.classList.remove("locked"); bus.lenis?.start();
      const now = stage.current?.s; if (now) { now.scene = "hero"; now.enter = 1; }
    };
    if (s && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      s.scene = "door";
      gsap.timeline({ onComplete: done })
        .to(s, { door: 1, duration: 2.4, ease: "power2.inOut" }, 0)
        .to(s, { enter: 1, duration: 3, ease: "sine.inOut" }, 0.7)
        .call(() => setOpened(true), [], 2.5);
    } else { setOpened(true); setTimeout(done, 400); }
  }, [opened]);

  return (
    <MotionConfig reducedMotion="user">
      <canvas key={gen} ref={canvas} className="stage" aria-hidden />
      <AnimatePresence>{!introGone && <Intro key="i" ready={ready} guest={guest} onOpen={open} />}</AnimatePresence>
      <main>
        <Hero stage={stage} opened={opened} guest={guest} />
        <Couple />
        <Events />
        <Jain stage={stage} />
        {hasVenue() && <Venue />}
        <Countdown />
        {hasRsvp() && <Rsvp guest={guest} />}
        <Closing stage={stage} />
      </main>
      <Chrome visible={introGone} guest={guest} />
      {wedding.isDraft && <div className="pointer-events-none fixed top-0 left-1/2 z-[60] -translate-x-1/2 rounded-b-md whitespace-nowrap bg-[#5a1022]/85 px-3 py-0.5 text-[11px] tracking-wide text-[#f0dcb0]">Sample details. Edit wedding.config.ts</div>}
    </MotionConfig>
  );
}
