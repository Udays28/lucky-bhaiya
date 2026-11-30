"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { events, wedding, eventTime, fmtDate, mapsDir, type EventStyle, type WeddingEvent } from "@/wedding.config";
import { useProgress, seg } from "@/lib/scroll";
import { sound } from "@/lib/audio";
import { startFx, type Fx } from "@/lib/fx";
import { Cluster, Corner, Hair } from "./ornaments";

type Tone = "rose" | "haldi" | "night";
type Open = "rise" | "turn" | "doors";
interface Look { bg1: string; bg2: string; ink: string; paper: string; pink: string; cover: string; tone: Tone; fx: Fx; open: Open }
const L: Record<"haldi" | "blush" | "sunset" | "night", Look> = {
  haldi: { bg1: "#fff6dc", bg2: "#ffdf94", ink: "#6b3f06", paper: "#fffdf6", pink: "#7a4a08", cover: "#ffd469", tone: "haldi", fx: "haldi", open: "rise" },
  blush: { bg1: "#fdf3ee", bg2: "#f4d5cf", ink: "#7a1b34", paper: "#fffaf6", pink: "#7a1b34", cover: "#f0bfbf", tone: "rose", fx: "petals", open: "doors" },
  sunset: { bg1: "#fbe3d6", bg2: "#e9a59b", ink: "#6d1730", paper: "#fff9f5", pink: "#7a1b34", cover: "#a92a45", tone: "rose", fx: "petals", open: "turn" },
  night: { bg1: "#3a2046", bg2: "#1b1028", ink: "#f8e6dc", paper: "#fbf4ef", pink: "#4a1a44", cover: "linear-gradient(150deg,#6e2f62,#341740)", tone: "night", fx: "bokeh", open: "doors" },
};
const LOOK: Record<EventStyle, Look> = { haldi: L.haldi, phere: L.sunset, reception: L.night, ganesh: L.blush, mehendi: L.blush, vivah: L.sunset, sangeet: L.night };
const mono = `${wedding.bride.first[0]}&${wedding.groom.first[0]}`;

function Details({ e }: { e: WeddingEvent }) {
  const time = eventTime(e);
  return (
    <div className="relative flex h-full flex-col items-center justify-center px-8 pt-10 pb-[24%] text-center">
      <span aria-hidden className="absolute inset-3 rounded-[218px_218px_18px_18px] border border-current opacity-25" />
      <p className="hindi text-[1.35rem]">{e.nameHi}</p>
      <h3 className="display mt-1 text-[clamp(2.7rem,10.5vw,3.7rem)]">{e.name}</h3>
      <Hair className="my-5" />
      {time && <p className="text-[1.5rem] leading-tight font-normal">{time}</p>}
      <p className="mt-1">{fmtDate(e.start)}</p>
      {e.venue && <p className="mt-4 font-normal">{e.venue}</p>}
      {e.address && <p className="leading-snug">{e.address}</p>}
      {e.venue && <a className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4" href={mapsDir([e.venue, e.address].filter(Boolean).join(", "))} target="_blank" rel="noreferrer">Get directions</a>}
      {e.note && <p className="mt-3">{e.note}</p>}
    </div>
  );
}

const face: Record<Open, CSSProperties> = {
  rise: { transformOrigin: "50% 100%", transform: "translateY(calc((1 - var(--o,0)) * 55svh)) rotate(calc((1 - var(--o,0)) * 9deg))" },
  turn: { transform: "rotateY(calc((1 - var(--o,0)) * 180deg))", backfaceVisibility: "hidden" },
  doors: {},
};

function EventScene({ e, i }: { e: WeddingEvent; i: number }) {
  const k = LOOK[e.style], ref = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), prog = useRef(0), was = useRef(0);
  useProgress(ref, (p) => {
    prog.current = p; const o = seg(p, 0.06, 0.52), v = o * o * (3 - 2 * o);
    ref.current!.style.setProperty("--o", v.toFixed(4));
    if (v > 0.15 && was.current <= 0.15) { sound.whoosh(0.07); sound.shimmer(0.025); } was.current = v;
  });
  useEffect(() => startFx(cv.current!, k.fx, () => prog.current), [k.fx]);
  const big = "pointer-events-none absolute will-change-transform";
  return (
    <section ref={ref} className="ev" style={{ "--bg1": k.bg1, "--bg2": k.bg2, "--ink": k.ink, "--paper": k.paper, "--pink": k.pink } as CSSProperties} aria-label={e.name}>
      <div className="ev-pin">
        {/* the time of day, set huge behind the card */}
        <p aria-hidden className="display pointer-events-none absolute top-1/2 left-0 text-[clamp(9rem,34vw,32rem)] whitespace-nowrap opacity-[.13] will-change-transform" style={{ transform: `translate3d(calc(${i % 2 ? "-34vw + var(--p,0) * 30vw" : "4vw - var(--p,0) * 40vw"}),-50%,0)` }}>{eventTime(e) || e.name}</p>
        <canvas ref={cv} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />
        <Corner tone={k.tone} className={`${big} -top-[3vw] -left-[3vw] w-[min(48vw,460px)]`} style={{ transform: "translate3d(calc(var(--p,0) * -40px),calc(var(--p,0) * -30px),0)" }} />
        <div className="ev-card">
          <div className="ev-face" style={face[k.open]}><Details e={e} /></div>
          {k.open === "turn" && <div className="ev-face grid place-items-center" style={{ background: k.cover, color: "#fff4ee", transform: "rotateY(calc(var(--o,0) * -180deg))", backfaceVisibility: "hidden" }}><span className="display text-[6rem]">{mono}</span></div>}
          {k.open === "doors" && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[230px_230px_26px_26px]" style={{ opacity: "calc(1 - clamp(0, var(--o,0) * 12 - 11, 1))" }}>
              {[0, 1].map((s) => <div key={s} className="panel inset-y-0 w-1/2" style={{ left: s ? "50%" : 0, background: k.cover, transform: `translate3d(calc(var(--o,0) * ${s ? "" : "-"}101%),0,0)` }}><span className="display absolute top-1/2 -translate-y-1/2 text-[5.4rem] whitespace-nowrap text-[#fff4ee]" style={s ? { right: "100%", transform: "translate(50%,-50%)" } : { left: "100%", transform: "translate(-50%,-50%)" }}>{mono}</span></div>)}
            </div>
          )}
          <div className={`${big} -bottom-[9%] left-1/2 w-[118%]`} style={{ transform: "translate3d(-50%,calc((1 - var(--o,0)) * 60px),0)" }}><Cluster tone={k.tone} className="w-full" /></div>
        </div>
      </div>
    </section>
  );
}

export default function Events() {
  return (
    <div id="events" className="room sheet bg-wine">
      <section className="px-5 pt-[18svh] pb-[20svh] text-center text-[#fdeee6]"><h2 data-rise className="display text-[clamp(3.2rem,10vw,7.5rem)]">Wedding celebrations</h2><p data-rise className="mx-auto mt-5 max-w-[34ch] text-[1.15rem]">{events.length} celebrations, one beautiful day.</p></section>
      {events.map((e, i) => <EventScene key={i} e={e} i={i} />)}
    </div>
  );
}
