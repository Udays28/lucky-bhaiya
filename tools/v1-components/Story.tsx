"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { useProgress, seg } from "@/lib/scroll";
import { wedding } from "@/wedding.config";
import { ArchFrame, archClip, Diya, Miniature, Scallop } from "./ornaments";
import { Photo } from "./Couple";

const skies = [[246, 190, 150], [120, 168, 146], [226, 132, 84], [24, 22, 58]];
const sky = (i: number) => `rgb(${skies[i].join(",")})`;

/** tileable palace skyline */
function Skyline({ fill, h, seed }: { fill: string; h: number; seed: number }) {
  return (
    <svg viewBox="0 0 2400 300" preserveAspectRatio="none" className="absolute bottom-0 left-0 w-[260vw] max-md:w-[420vw]" style={{ height: `${h}svh` }} aria-hidden>
      <path fill={fill} d={`M0,300V${Array.from({ length: 24 }, (_, i) => {
        const x = i * 100, k = (i * 7 + seed) % 5, y = 190 - k * 16;
        if (k === 0) return `220H${x + 20}V180q-14-34 30-62q44,28 30,62V220H${x + 100}V`;
        if (k === 2) return `${y}H${x + 30}V${y - 30}h8v-24q-8-20 12-34q20,14 12,34v24h8V${y}H${x + 100}V`;
        if (k === 4) return `${y + 20}H${x + 24}v-50q0-40 26-56q26,16 26,56v50H${x + 100}V`;
        return `${y + 30}${[0, 1, 2, 3].map((m) => `h8v-12q4-8 8-8q4,0 8,8v12h1`).join("")}H${x + 100}V`;
      }).join("")}230V300Z`} />
    </svg>
  );
}

export default function Story() {
  const ref = useRef<HTMLElement>(null), track = useRef<HTMLDivElement>(null), far = useRef<HTMLDivElement>(null), near = useRef<HTMLDivElement>(null), pin = useRef<HTMLDivElement>(null), sun = useRef<HTMLDivElement>(null), thread = useRef<HTMLDivElement>(null), lamp = useRef<HTMLDivElement>(null), skyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const n = wedding.story.length;
  const geo = useRef<{ max: number; vw: number; miles: { el: HTMLElement; c: number }[] }>({ max: 0, vw: 1, miles: [] });
  useEffect(() => {
    // measured once per resize, never while scrolling
    const measure = () => { const t = track.current!; geo.current = { vw: innerWidth, max: t.scrollWidth - innerWidth, miles: [...t.querySelectorAll<HTMLElement>("[data-mile]")].map((el) => ({ el, c: el.offsetLeft + el.offsetWidth / 2 })) }; };
    measure(); addEventListener("resize", measure); document.fonts.ready.then(measure);
    return () => removeEventListener("resize", measure);
  }, []);
  useProgress(ref, (p) => {
    if (!track.current || !pin.current) return;
    const { max, vw, miles } = geo.current;
    track.current.style.transform = `translate3d(${-max * p}px,0,0)`;
    far.current!.style.transform = `translate3d(${-max * p * 0.12}px,0,0)`; near.current!.style.transform = `translate3d(${-max * p * 0.3}px,0,0)`;
    const x = p * (skies.length - 1);
    skyRefs.current.forEach((el, i) => { if (el) el.style.opacity = i === 0 ? "1" : `${seg(x, i - 1, i)}`; });
    sun.current!.style.transform = `translate3d(${p * vw * 0.74}px,${-240 * p * (1 - p)}px,0)`;
    thread.current!.style.transform = `scaleX(${p})`; lamp.current!.style.transform = `translate3d(${p * vw * 0.88}px,0,0)`;
    for (const m of miles) {
      const c = (m.c - max * p) / vw; if (c < -0.8 || c > 1.8) continue;
      const o = seg(c, 1.05, 0.62), [jh, txt] = [...m.el.firstElementChild!.children] as HTMLElement[];
      jh.style.transform = `perspective(1200px) translateY(${(1 - o) * 60}px) rotateY(${(c - 0.5) * -26}deg)`;
      txt.style.opacity = `${o * 2 - 1}`; txt.style.transform = `translate3d(${(1 - o) * 70}px,0,0)`;
    }
  }, { cssVar: false });
  return (
    <section ref={ref} id="story" className="solid" style={{ height: `${n * 85 + 100}svh` }}>
      <Scallop color="rgb(246,190,150)" />
      <div ref={pin} className="sticky top-0 h-[100svh] overflow-hidden" style={{ contentVisibility: "auto", contain: "strict" }}>
        {skies.map((_, i) => <div key={i} ref={(el) => { skyRefs.current[i] = el; }} className="absolute inset-0 will-change-[opacity]" style={{ background: sky(i), opacity: i ? 0 : 1 }} />)}
        <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_70%,rgba(255,240,200,.5),transparent)]" />
        <div ref={sun} className="absolute top-[18%] left-[8%] h-[16vmin] w-[16vmin] rounded-full bg-[#fff0c8] opacity-90 will-change-transform" style={{ boxShadow: "0 0 60px 20px rgba(255,235,180,.45)" }} />
        <div ref={far} className="absolute inset-x-0 bottom-0 h-full opacity-35 will-change-transform"><Skyline fill="#5a2230" h={38} seed={1} /></div>
        <div ref={near} className="absolute inset-x-0 bottom-0 h-full opacity-60 will-change-transform"><Skyline fill="#3a0f1e" h={22} seed={3} /></div>
        <div className="absolute inset-x-0 bottom-0 h-[13svh] bg-gradient-to-t from-[#1b0610] to-[#2a0711]" />
        <div ref={track} className="absolute inset-y-0 left-0 flex w-max items-center will-change-transform">
          <div className="flex h-full w-[86vw] shrink-0 flex-col justify-center px-[8vw] md:w-[58vw]"><h2 className="font-cap text-[clamp(2.8rem,8vw,6.6rem)] leading-[1.02] text-[#4a0d1c]">How their story was painted</h2><p className="mt-5 max-w-[34ch] text-[1.15rem] text-[#4a0d1c]">Keep scrolling. The day moves from dawn to night as you go.</p></div>
          {wedding.story.map((s, i) => (
            <article key={i} data-mile className="flex h-full w-[92vw] shrink-0 items-center justify-center px-5 md:w-[100vw] md:gap-[4vw]">
              <div className="flex max-h-[78svh] flex-col items-center gap-5 max-md:-mt-[9svh] md:flex-row md:gap-[4vw]">
                <div className="jh w-[min(58vw,38svh)] shrink-0 md:w-[min(30vw,46svh)]" style={{ "--arch": archClip, willChange: "transform", } as CSSProperties}>
                  <div className="jh-in"><div className="absolute inset-[-10%]">{s.photo ? <Photo src={s.photo} alt={s.title} /> : <Miniature i={i} className="h-full w-full" />}</div></div>
                  <ArchFrame />
                </div>
                <div className="max-w-[30ch] rounded-sm bg-[#1b0610]/85 will-change-transform px-6 py-5 text-center md:text-left">
                  <p className="text-[#e7c78b] italic">{s.when}</p><h3 className="mt-1 font-cap text-[clamp(1.6rem,3.6vw,2.6rem)] leading-tight text-[#fbeccb]">{s.title}</h3><p className="mt-2 text-[#f0dcb0]">{s.text}</p>
                </div>
              </div>
            </article>
          ))}
          <div className="w-[8vw] shrink-0" />
        </div>
        {/* the golden thread */}
        <div className="absolute inset-x-[6vw] bottom-[6.5svh] h-[2px] bg-[#c9973f40]"><div className="h-full origin-left bg-[linear-gradient(90deg,#8f6626,#f5dd9c,#c9973f)]" ref={thread} style={{ transform: "scaleX(0)" }} /><div ref={lamp} className="absolute -top-9 -left-5 w-10 will-change-transform"><Diya /></div></div>
      </div>
    </section>
  );
}
