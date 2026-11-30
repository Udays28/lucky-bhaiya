"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { sound } from "@/lib/audio";
import { goTo, ScrollTrigger } from "@/lib/scroll";
import { downloadCard, whatsappShare } from "@/lib/invite";
import { bus } from "@/lib/scroll";
import { hasRsvp, hasVenue } from "@/wedding.config";

const LINKS = ([["hero", "Welcome"], ["couple", "The couple"], ["events", "Celebrations"], ["namokar", "Namokar Mantra"], hasVenue() && ["venue", "Venue"], ["countdown", "Countdown"], hasRsvp() && ["rsvp", "RSVP"], ["closing", "With love"]] as (string[] | false)[]).filter(Boolean) as string[][];

export default function Chrome({ visible, guest }: { visible: boolean; guest: string }) {
  const [menu, setMenu] = useState(false), [on, setOn] = useState(false), bar = useRef<HTMLDivElement>(null);
  useEffect(() => { setOn(sound.on); const u = sound.subscribe(setOn); return () => { u(); }; }, []);
  useEffect(() => {
    let id = 0; const f = () => { cancelAnimationFrame(id); id = requestAnimationFrame(() => { const p = Math.min(1, scrollY / Math.max(1, ScrollTrigger.maxScroll(window))); if (bar.current) bar.current.style.transform = `scaleX(${p})`; }); };
    addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f);
  }, []);
  useEffect(() => { if (menu) bus.lenis?.stop(); else if (visible) bus.lenis?.start(); const k = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [menu, visible]);
  if (!visible) return null;
  const btn = "grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-[#fffaf6] text-wine shadow-[0_6px_22px_rgba(90,30,45,.28)] transition hover:bg-[#f7e6df]";
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-30 h-[3px]"><div ref={bar} className="h-full origin-left bg-[linear-gradient(90deg,#d994a0,#a92a45)]" style={{ transform: "scaleX(0)" }} /></div>
      <div className="fixed right-[max(20px,env(safe-area-inset-right))] bottom-[max(18px,env(safe-area-inset-bottom))] z-50 flex gap-2">
        <button className={btn} onClick={() => sound.toggle()} aria-pressed={on} aria-label={on ? "Turn music off" : "Turn music on"}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" fill="currentColor" /><circle cx="16.5" cy="16" r="2.5" fill="currentColor" />{!on && <path d="M3 3l18 18" strokeWidth="2" />}</svg>
        </button>
        <button className={btn} onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label={menu ? "Close menu" : "Open menu"}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">{menu ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M4 7h16M7 12h10M4 17h16" />}</svg>
        </button>
      </div>
      <AnimatePresence>
        {menu && (
          <motion.nav data-lenis-prevent className="fixed inset-0 z-40 grid place-items-center overflow-auto bg-[#f9e6df] py-10" initial={{ clipPath: "circle(0% at calc(100% - 44px) calc(100% - 42px))" }} animate={{ clipPath: "circle(150% at calc(100% - 44px) calc(100% - 42px))" }} exit={{ clipPath: "circle(0% at calc(100% - 44px) calc(100% - 42px))" }} transition={{ duration: 0.75, ease: [0.6, 0, 0.2, 1] }}>
            <ul className="relative text-center">
              {LINKS.map(([id, t], i) => <motion.li key={id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 + i * 0.05 }}><button className="min-h-11 cursor-pointer px-4 display text-[clamp(1.9rem,5.6svh,3.4rem)] text-wine transition hover:text-[#b5405c]" onClick={() => { setMenu(false); setTimeout(() => goTo(id), 350); }}>{t}</button></motion.li>)}
              <li className="mt-6 flex flex-wrap justify-center gap-3 px-4"><a className="btn" href="https://wa.me/" onClick={(e) => { e.currentTarget.href = whatsappShare(); }} target="_blank" rel="noreferrer">Share on WhatsApp</a><button className="btn quiet text-wine" onClick={() => downloadCard(guest)}>Download invitation</button></li>
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}
