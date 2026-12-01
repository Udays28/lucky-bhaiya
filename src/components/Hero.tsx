"use client";
import { useRef, type RefObject } from "react";
import { motion } from "framer-motion";
import type { Stage } from "@/three/stage";
import { useProgress, seg } from "@/lib/scroll";
import { wedding, fmtDate } from "@/wedding.config";

const Name = ({ text, show, delay }: { text: string; show: boolean; delay: number }) => (
  <span className="block overflow-hidden px-[.3em] pt-[.1em] pb-[.24em]" aria-label={text}>
    <motion.span className="foil inline-block" initial={{ y: "115%", rotate: 4 }} animate={show ? { y: 0, rotate: 0 } : {}} transition={{ duration: 1.3, delay, ease: [0.16, 1, 0.3, 1] }} aria-hidden>{text}</motion.span>
  </span>
);

export default function Hero({ stage, opened, guest }: { stage: RefObject<Stage | null>; opened: boolean; guest: string }) {
  const ref = useRef<HTMLElement>(null), a = useRef<HTMLDivElement>(null), b = useRef<HTMLDivElement>(null), c = useRef<HTMLDivElement>(null);
  const put = (el: HTMLElement | null, o: number, t: string) => { if (el) { el.style.opacity = `${o}`; el.style.visibility = o > 0.01 ? "inherit" : "hidden"; el.style.transform = t; } };
  useProgress(ref, (p) => {
    if (stage.current) stage.current.s.hero = p;
    const o1 = 1 - seg(p, 0.16, 0.32), o2 = seg(p, 0.4, 0.5) * (1 - seg(p, 0.6, 0.68)), o3 = seg(p, 0.74, 0.84);
    put(a.current, o1, `translateY(${(1 - o1) * -50}px)`); put(b.current, o2, `translateY(${(1 - seg(p, 0.4, 0.5)) * 50 - seg(p, 0.6, 0.68) * 50}px)`); put(c.current, o3, `translateY(${(1 - o3) * 40}px)`);
  }, { cssVar: false });
  const up = (d: number) => ({ initial: { opacity: 0, y: 20 }, animate: opened ? { opacity: 1, y: 0 } : {}, transition: { duration: 1.1, delay: d } });
  const mist = "bg-[radial-gradient(closest-side,rgba(255,249,244,.9),rgba(255,249,244,.6)_55%,rgba(255,249,244,0))]";
  return (
    <section ref={ref} id="hero" data-stage="hero" className="relative h-[380svh] max-[899px]:h-[300svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden text-wine" style={{ visibility: opened ? "visible" : "hidden" }}>
        <div ref={a} className="absolute inset-0 grid place-items-center will-change-transform">
          <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[92svh] w-[150vw] max-w-[1500px] ${mist}`} />
          <div className="relative px-5 text-center">
            <motion.p className="text-[1.1rem] text-ink" {...up(0.1)}>{guest ? `${guest}, we invite you to the wedding of` : wedding.opening}</motion.p>
            <h1 className="display mt-4 text-[clamp(3.5rem,13vw,9.4rem)]">
              <Name text={wedding.bride.name} show={opened} delay={0.3} />
              <motion.span className="-my-[.25em] block text-[.5em] text-champ" {...up(0.8)}>&amp;</motion.span>
              <Name text={wedding.groom.name} show={opened} delay={0.6} />
            </h1>
            <motion.p className="mt-4 text-[clamp(1.1rem,2.4vw,1.4rem)] tracking-[.06em] text-ink" {...up(1.3)}>{fmtDate(wedding.weddingDate)}</motion.p>
          </div>
          <motion.p className="absolute bottom-[max(5svh,env(safe-area-inset-bottom))] text-[.95rem] text-ink" {...up(2)}><span className="inline-block" style={{ animation: "bob 2.4s ease-in-out infinite" }}>Scroll to walk in</span></motion.p>
        </div>
        <div ref={b} className="invisible absolute inset-0 grid place-items-center will-change-transform"><div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[70svh] w-[150vw] max-w-[1500px] ${mist}`} /><p className="display relative max-w-[16ch] px-6 text-center text-[clamp(2.9rem,9vw,7rem)]"><span className="foil">{wedding.heading}</span></p></div>
        <div ref={c} className="invisible absolute inset-0 grid place-items-center will-change-transform"><div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[86svh] w-[160vw] max-w-[1400px] ${mist}`} /><p className="relative max-w-[30ch] px-6 text-center text-[clamp(1.3rem,2.8vw,2rem)] leading-relaxed text-ink">{wedding.blessing}</p></div>
      </div>
    </section>
  );
}
