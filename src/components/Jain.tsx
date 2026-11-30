"use client";
import { useRef, type RefObject } from "react";
import type { Stage } from "@/three/stage";
import { useProgress, seg } from "@/lib/scroll";
import { sound } from "@/lib/audio";
import { Hair } from "./ornaments";

const MANTRA: [string, string][] = [
  ["णमो अरिहंताणं", "I bow to the Arihants"],
  ["णमो सिद्धाणं", "I bow to the Siddhas"],
  ["णमो आयरियाणं", "I bow to the Acharyas"],
  ["णमो उवज्झायाणं", "I bow to the Upadhyayas"],
  ["णमो लोए सव्व साहूणं", "I bow to all the Sadhus and Sadhvis in the world"],
];
const END = ["एसो पंच णमोक्कारो, सव्व पावप्पणासणो।", "मंगलाणं च सव्वेसिं, पढमं हवइ मंगलं॥"];

/** Quiet on purpose: a marble temple at first light, and the words. Nothing sparkles here. */
export default function Jain({ stage }: { stage: RefObject<Stage | null> }) {
  const ref = useRef<HTMLElement>(null), one = useRef<HTMLDivElement>(null), two = useRef<HTMLDivElement>(null), rang = useRef(false);
  useProgress(ref, (p) => {
    if (stage.current) stage.current.s.temple = p;
    one.current!.querySelectorAll<HTMLElement>("[data-l]").forEach((el, i) => { const o = seg(p, 0.02 + i * 0.075, 0.1 + i * 0.075); el.style.opacity = `${o}`; });
    const out = seg(p, 0.66, 0.74); one.current!.style.opacity = `${1 - out}`;
    two.current!.style.opacity = `${seg(p, 0.76, 0.86)}`;
    if (p > 0.02 && !rang.current) { rang.current = true; sound.bell(0.16, 392); } if (p < 0.005) rang.current = false;
  }, { cssVar: false });
  return (
    <section ref={ref} id="namokar" data-stage="jain" className="relative h-[400svh] text-[#5c1a2c]" aria-label="Namokar Mantra">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,247,241,.82),rgba(255,247,241,.5)_48%,transparent_66%)] md:bg-[linear-gradient(90deg,rgba(255,247,241,.86),rgba(255,247,241,.55)_40%,transparent_58%)]" />
        <div ref={one} className="absolute inset-x-0 top-[7svh] px-5 text-center md:inset-y-0 md:left-[6vw] md:flex md:w-[42vw] md:flex-col md:justify-center md:text-left">
          <h2 className="text-[1.05rem] text-ink">Namokar Mahamantra</h2>
          <div className="mt-[2svh] flex flex-col gap-[1.1svh] md:gap-[1.8svh]">
            {MANTRA.map(([h, e]) => <div key={h} data-l className="opacity-0"><p lang="pra" className="hindi text-[clamp(1.4rem,3.3vw,2.7rem)] leading-tight">{h}</p><p className="text-[clamp(.9rem,1.2vw,1.1rem)] leading-snug text-[#6a2f22]">{e}</p></div>)}
            <div data-l className="mt-[1svh] text-[clamp(1.02rem,1.75vw,1.5rem)] leading-normal text-[#6a1f22] opacity-0">{END.map((l) => <p key={l} lang="pra" className="hindi">{l}</p>)}<p className="mt-1 text-[clamp(.9rem,1.2vw,1.1rem)] leading-snug">Of all that is auspicious, this is the first blessing.</p></div>
          </div>
        </div>
        <div ref={two} className="absolute inset-x-0 top-[12svh] px-6 text-center opacity-0 md:inset-y-0 md:left-[6vw] md:flex md:w-[42vw] md:flex-col md:justify-center md:text-left">
          <p className="hindi text-[clamp(1.7rem,4vw,3.4rem)] leading-tight">परस्परोपग्रहो जीवानाम्</p>
          <Hair className="mx-auto my-5 md:mx-0" />
          <p className="text-[clamp(1.15rem,1.9vw,1.6rem)] leading-snug">All souls are here to support one another.</p>
          <p className="mt-2 text-[#6a2f22]">Tattvartha Sutra 5.21</p>
        </div>
      </div>
    </section>
  );
}
