"use client";
import { useRef, type RefObject } from "react";
import type { Stage } from "@/three/stage";
import { useProgress, seg } from "@/lib/scroll";
import { sound } from "@/lib/audio";
import { Flourish } from "./ornaments";

const MANTRA: [string, string][] = [
  ["णमो अरिहंताणं", "अरिहंतों को नमस्कार"],
  ["णमो सिद्धाणं", "सिद्धों को नमस्कार"],
  ["णमो आयरियाणं", "आचार्यों को नमस्कार"],
  ["णमो उवज्झायाणं", "उपाध्यायों को नमस्कार"],
  ["णमो लोए सव्व साहूणं", "लोक के सभी साधुओं को नमस्कार"],
];
const END = ["एसो पंच णमोक्कारो, सव्व पावप्पणासणो।", "मंगलाणं च सव्वेसिं, पढमं हवइ मंगलं॥"];

/** Quiet on purpose: a marble temple at first light, and the words, all in Hindi. */
export default function Jain({ stage }: { stage: RefObject<Stage | null> }) {
  const ref = useRef<HTMLElement>(null), one = useRef<HTMLDivElement>(null), rang = useRef(false);
  useProgress(ref, (p) => {
    if (stage.current) stage.current.s.temple = p;
    one.current!.querySelectorAll<HTMLElement>("[data-l]").forEach((el, i) => { el.style.opacity = `${seg(p, 0.01 + i * 0.075, 0.09 + i * 0.075)}`; });
    if (p > 0.02 && !rang.current) { rang.current = true; sound.bell(0.16, 392); } if (p < 0.005) rang.current = false;
  }, { cssVar: false });
  const mean = "meaning text-[clamp(.95rem,1.2vw,1.12rem)] leading-[1.45] text-[#8a4a4a]";
  return (
    <section ref={ref} id="namokar" data-stage="jain" lang="hi" className="hindi relative h-[300svh] text-[#6a1a30]" aria-label="णमोकार महामंत्र">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,247,241,.86),rgba(255,247,241,.55)_52%,transparent_70%)] md:bg-[linear-gradient(90deg,rgba(255,247,241,.88),rgba(255,247,241,.6)_40%,transparent_58%)]" />
        <div ref={one} className="absolute inset-x-0 top-[4svh] px-4 text-center md:inset-y-0 md:left-[5vw] md:flex md:w-[42vw] md:flex-col md:justify-center">
          <h2 className="text-[clamp(1.75rem,3.2vw,2.9rem)] leading-[1.5] font-bold"><span className="foil">णमोकार महामंत्र</span></h2>
          <Flourish className="mx-auto w-[min(56vw,250px)]" />
          <div className="mt-[.6svh] flex flex-col gap-[.5svh] md:gap-[.9svh]">
            {MANTRA.map(([h, e]) => <div key={h} data-l className="opacity-0"><p className="mantra text-[clamp(1.5rem,2.8vw,2.4rem)] leading-[1.35]">{h}</p><p className={mean}>{e}</p></div>)}
            <div data-l className="mt-[.5svh] opacity-0">{END.map((l) => <p key={l} className="mantra text-[clamp(1.1rem,1.6vw,1.45rem)] leading-[1.45]">{l}</p>)}<p className={`mx-auto mt-1 max-w-[46ch] ${mean}`}>यह पंच नमस्कार सब पापों का नाश करने वाला है और सभी मंगलों में प्रथम मंगल है।</p></div>
          </div>
        </div>
      </div>
    </section>
  );
}
