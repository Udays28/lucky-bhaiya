"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { AnimatePresence, MotionConfig } from "framer-motion";
import type { Stage } from "@/three/stage";
import { gsap, ScrollTrigger, bus } from "@/lib/scroll";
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

export default function Experience() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const [ready, setReady] = useState(false); // stage built, or known to be unavailable
  const [opened, setOpened] = useState(false);
  const [introGone, setIntroGone] = useState(false);
  const [guest, setGuest] = useState("");

  useEffect(() => {
    history.scrollRestoration = "manual"; scrollTo(0, 0);
    setGuest(guestName());
    document.body.classList.add("locked");
    let dead = false;
    import("@/three/stage").then(({ Stage }) => {
      if (dead || !canvas.current) return;
      try { stage.current = new Stage(canvas.current); (window as unknown as { __stage: Stage }).__stage = stage.current; } catch (e) { console.warn("3D unavailable, showing painted backdrop", e); }
      setReady(true);
    }).catch(() => setReady(true));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      const l = new Lenis({ lerp: 0.16 });
      l.on("scroll", ScrollTrigger.update); l.stop(); bus.lenis = l;
      const raf = (t: number) => l.raf(t * 1000); gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0);
      return () => { dead = true; gsap.ticker.remove(raf); l.destroy(); bus.lenis = undefined; stage.current?.dispose(); stage.current = null; };
    }
    return () => { dead = true; stage.current?.dispose(); stage.current = null; };
  }, []);

  // which 3D scene is on screen; the renderer sleeps while painted rooms cover it
  useEffect(() => {
    if (!opened) return;
    const sleep = () => { if (stage.current) stage.current.s.active = false; if (canvas.current) canvas.current.style.visibility = "hidden"; };
    const ts = gsap.utils.toArray<HTMLElement>("[data-stage]").map((el) => {
      const on = () => { const s = stage.current?.s; if (!s) return; const k = el.dataset.stage as "hero" | "jain" | "closing"; s.scene = k; s.active = true; canvas.current!.style.visibility = "visible"; };
      return ScrollTrigger.create({ trigger: el, start: "top bottom", end: "bottom top", onEnter: on, onEnterBack: on, onLeave: () => { sleep(); }, onLeaveBack: () => { sleep(); } });
    });
    const rise = gsap.utils.toArray<HTMLElement>("[data-rise]").map((el) => gsap.from(el, { y: 46, opacity: 0, duration: 1.2, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } }));
    ScrollTrigger.refresh();
    document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => { ts.forEach((t) => t.kill()); rise.forEach((t) => { t.scrollTrigger?.kill(); t.kill(); }); };
  }, [opened]);

  const open = useCallback(() => {
    if (opened) return;
    sound.start(); sound.door();
    const s = stage.current?.s;
    const done = () => {
      setIntroGone(true); document.body.classList.remove("locked"); bus.lenis?.start();
      if (s) { s.scene = "hero"; s.enter = 1; }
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
      <canvas ref={canvas} className="stage" aria-hidden />
      <AnimatePresence>{!introGone && <Intro key="i" ready={ready} guest={guest} onOpen={open} />}</AnimatePresence>
      <main>
        <Hero stage={stage} opened={opened} guest={guest} />
        <Couple />
        <Events />
        <Jain stage={stage} />
        {hasVenue() && <Venue />}
        <Countdown />
        {hasRsvp() && <Rsvp guest={guest} />}
        <Closing stage={stage} guest={guest} />
      </main>
      <Chrome visible={introGone} guest={guest} />
      {wedding.isDraft && <div className="pointer-events-none fixed top-0 left-1/2 z-[60] -translate-x-1/2 rounded-b-md whitespace-nowrap bg-[#5a1022]/85 px-3 py-0.5 text-[11px] tracking-wide text-[#f0dcb0]">Sample details. Edit wedding.config.ts</div>}
    </MotionConfig>
  );
}
