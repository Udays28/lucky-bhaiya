"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";
import { useEffect, type RefObject } from "react";
if (typeof window !== "undefined") { gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true }); }
export { gsap, ScrollTrigger };
/** phones and tablets: scenes play once by themselves instead of being redrawn on every scroll step */
export const isLite = () => typeof window !== "undefined" && (matchMedia("(pointer: coarse)").matches || innerWidth < 900);
export const bus: { lenis?: Lenis } = {};
export const goTo = (id: string) => { const el = document.getElementById(id); if (!el) return; if (bus.lenis) bus.lenis.scrollTo(el, { duration: 1.6, force: true }); else el.scrollIntoView(); };

/** Calls back with scroll progress (0→1) of a section, at most once per frame and only while it is moving.
 *  No second layer of easing here: Lenis already smooths the wheel, and touch should follow the finger. */
export function useProgress(ref: RefObject<HTMLElement | null>, fn?: (p: number) => void, opts: { start?: string; end?: string; cssVar?: boolean; skipLite?: boolean } = {}) {
  useEffect(() => {
    const el = ref.current; if (!el || (opts.skipLite && isLite())) return;
    let last = -1;
    const set = (p: number) => { if (Math.abs(p - last) < 0.0004 && p !== 0 && p !== 1) return; if (p === last) return; last = p; if (opts.cssVar !== false) el.style.setProperty("--p", p.toFixed(4)); fn?.(p); };
    const st = ScrollTrigger.create({ trigger: el, start: opts.start ?? "top top", end: opts.end ?? "bottom bottom", onUpdate: (s) => set(s.progress), onRefresh: (s) => set(s.progress) });
    return () => st.kill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
export const seg = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
