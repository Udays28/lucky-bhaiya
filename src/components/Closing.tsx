"use client";
import { useRef, useState, type RefObject } from "react";
import type { AnimationItem } from "lottie-web";
import type { Stage } from "@/three/stage";
import { useProgress, seg } from "@/lib/scroll";
import { wedding } from "@/wedding.config";
import { downloadCalendar, downloadCard, whatsappShare } from "@/lib/invite";
import { sound } from "@/lib/audio";
import { Toy } from "./ornaments";

export default function Closing({ stage, guest }: { stage: RefObject<Stage | null>; guest: string }) {
  const ref = useRef<HTMLElement>(null), a = useRef<HTMLDivElement>(null), b = useRef<HTMLDivElement>(null), c = useRef<HTMLDivElement>(null), lot = useRef<HTMLDivElement>(null);
  const anim = useRef<AnimationItem | null>(null), loading = useRef(false), want = useRef(false), [busy, setBusy] = useState(false);
  const fade = (el: HTMLDivElement | null, o: number, y = 0) => { if (el) { el.style.opacity = `${o}`; el.style.transform = `translateY(${y}px)`; el.style.visibility = o < 0.01 ? "hidden" : "visible"; } };
  useProgress(ref, async (p) => {
    if (stage.current) stage.current.s.closing = seg(p, 0, 0.8);
    fade(a.current, seg(p, 0.12, 0.24) * (1 - seg(p, 0.4, 0.48)), (1 - seg(p, 0.12, 0.24)) * 40);
    fade(b.current, seg(p, 0.5, 0.6) * (1 - seg(p, 0.74, 0.8)), (1 - seg(p, 0.5, 0.6)) * 40);
    const t = seg(p, 0.82, 0.9); fade(c.current, t);
    if (p > 0.4 && !loading.current) {
      loading.current = true;
      const [{ default: lottie }, { lotusLottie }] = await Promise.all([import("lottie-web/build/player/lottie_light"), import("@/lib/lottie-lotus")]);
      if (lot.current) anim.current = lottie.loadAnimation({ container: lot.current, renderer: "svg", loop: false, autoplay: false, animationData: lotusLottie() });
    }
    if (t > 0.2 && !want.current) { want.current = true; anim.current?.goToAndPlay(0); sound.bell(0.18); sound.shimmer(); }
    if (t === 0) want.current = false;
  }, { cssVar: false });
  return (
    <section ref={ref} id="closing" data-stage="closing" className="relative h-[400svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden text-center text-[#fff2ea]">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(30,14,36,.62),rgba(30,14,36,.15)_48%,transparent_66%,rgba(30,14,36,.5))]" />
        <div ref={a} className="invisible absolute inset-x-0 top-[13svh] px-6"><h2 className="display mx-auto max-w-[13ch] text-[clamp(3rem,9vw,7rem)]">{wedding.closingLine}</h2></div>
        <div ref={b} className="invisible absolute inset-x-0 top-[15svh] px-6"><p className="text-[clamp(1.15rem,2.6vw,1.5rem)]">{wedding.signOff}</p><p className="display mt-4 text-[clamp(2.8rem,8vw,6rem)]">{wedding.families}</p></div>
        <div ref={c} className="invisible absolute inset-0 flex flex-col items-center justify-center bg-[#241029]/60 px-5">
          <div className="relative w-[min(70vw,37svh)]"><div ref={lot} className="aspect-square w-full" aria-hidden /><Toy n="couple-reception" w={1000} h={960} className="absolute inset-x-[15%] bottom-[11%] w-[70%]" style={{ animation: "breathe 2.8s ease-in-out infinite", transformOrigin: "50% 100%" }} /></div>
          <p className="display -mt-2 text-[clamp(4rem,14vw,9rem)]">Thank you</p>
          <p className="mt-4 max-w-[32ch] text-[clamp(1.1rem,2.4vw,1.35rem)]">Looking forward to celebrating this beautiful occasion with you!</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3 pb-16">
            <a className="btn" href="https://wa.me/" onClick={(e) => { e.currentTarget.href = whatsappShare(); }} target="_blank" rel="noreferrer">Share on WhatsApp</a>
            <button className="btn quiet" disabled={busy} onClick={async () => { setBusy(true); try { await downloadCard(guest); } finally { setBusy(false); } }}>{busy ? "Preparing…" : "Download invitation"}</button>
            <button className="btn quiet" onClick={downloadCalendar}>Add to calendar</button>
          </div>
        </div>
      </div>
    </section>
  );
}
