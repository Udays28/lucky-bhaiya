"use client";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { events, wedding, eventTime, fmtDate, mapsDir, type EventStyle, type WeddingEvent } from "@/wedding.config";
import { bus, isLite, useProgress, seg } from "@/lib/scroll";
import { sound } from "@/lib/audio";
import { startFx, type Fx } from "@/lib/fx";
import { Cluster, Flourish, Toy } from "./ornaments";

interface Look { bg: string; base: string; ink: string; paper: string; pink: string; cover: string; open: "rise" | "turn" | "doors"; tap: string }
const LOOK: Record<Fx, Look> = {
  haldi: { bg: "radial-gradient(90% 70% at 70% 70%,#fffbe6,#ffe9a0 45%,#ffcf52)", base: "#ffd766", ink: "#7a4606", paper: "#fffdf4", pink: "#8a4f06", cover: "#ffc531", open: "rise", tap: "Tap to apply haldi" },
  phere: { bg: "radial-gradient(90% 75% at 70% 80%,#ffe6cf,#f9c3b4 45%,#e58a8f)", base: "#e8949a", ink: "#6d1730", paper: "#fffaf5", pink: "#8a1c36", cover: "#b5162f", open: "turn", tap: "Tap to shower flowers" },
  reception: { bg: "radial-gradient(90% 75% at 70% 85%,#8a4f93,#4b2a66 45%,#1d1238)", base: "#2a1a48", ink: "#fdeaf2", paper: "#fffaf8", pink: "#4a1f5e", cover: "linear-gradient(150deg,#8a4f93,#4b2a66)", open: "doors", tap: "Tap for fireworks" },
};
const SCENE: Record<EventStyle, Fx> = { haldi: "haldi", mehendi: "haldi", ganesh: "phere", vivah: "phere", phere: "phere", sangeet: "reception", reception: "reception" };
const mono = `${wedding.bride.first[0]}&${wedding.groom.first[0]}`;

/** one prop standing in the diorama: pops up on scroll, then idles on its own */
function Item({ x, b, w, d = 0, z = 1, idle, flip, children }: { x: number; b: number; w: number; d?: number; z?: number; idle?: string; flip?: boolean; children: ReactNode }) {
  return (
    <div className="ev-item absolute" style={{ left: `${x}%`, bottom: `${b}%`, width: `${w}%`, zIndex: z, transitionDelay: `${d * 0.28}s`, transformOrigin: "50% 100%", transform: `translate(-50%,calc((1 - clamp(0, var(--o) * 2.4 - ${d}, 1)) * 40%)) scale(clamp(0, var(--o,0) * 2.4 - ${d}, 1))` } as CSSProperties}>
      <div className="idle" style={{ animation: idle, transformOrigin: "50% 100%", scale: flip ? "-1 1" : undefined }}>{children}</div>
    </div>
  );
}

function Diorama({ s, jump }: { s: Fx; jump: number }) {
  const hop = { key: jump, className: jump ? "hop" : "", style: { transformOrigin: "50% 100%" } };
  if (s === "haldi") return (
    <>
      <div aria-hidden className="sunray absolute top-1/2 left-1/2 aspect-square w-[150%] -translate-x-1/2 -translate-y-1/2" />
      <Item x={11} b={14} w={25} d={0.5} idle="sway2 4s ease-in-out infinite alternate"><Toy n="kalash" w={520} h={700} /></Item>
      <Item x={91} b={17} w={34} d={0.6} idle="breathe 3.4s ease-in-out infinite" flip><Toy n="elephant-y" w={800} h={720} /></Item>
      <Item x={50} b={7} w={80} d={0.3} z={2} idle="breathe 2.8s ease-in-out infinite"><div {...hop}><Toy n="couple-haldi" w={1000} h={900} /></div></Item>
      <Item x={20} b={0} w={47} d={0.9} z={3}><Toy n="haldibowl" w={800} h={560} /></Item>
      <Item x={80} b={0} w={48} d={1.1} z={3}><Toy n="urli" w={800} h={420} /></Item>
    </>
  );
  if (s === "phere") return (
    <>
      <Item x={50} b={7} w={104} d={0.1}><Toy n="mandap" w={1200} h={1260} /></Item>
      <Item x={50} b={17} w={62} d={0.5} z={2} idle="breathe 3s ease-in-out infinite"><div {...hop}><Toy n="couple-phere" w={1000} h={900} /></div></Item>
      <Item x={50} b={-2} w={40} d={0.9} z={3} idle="flicker 1.3s ease-in-out infinite"><Toy n="havan" w={800} h={720} /></Item>
      <Item x={10} b={2} w={22} d={1.0} z={3}><Toy n="kalash" w={520} h={700} /></Item>
      <Item x={90} b={2} w={22} d={1.1} z={3}><Toy n="kalash" w={520} h={700} /></Item>
    </>
  );
  return (
    <>
      <div aria-hidden className="absolute bottom-[4%] left-1/2 aspect-square w-[104%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,214,235,.55),rgba(255,190,220,.18)_60%,transparent)]" />
      <Item x={14} b={30} w={34} d={0.5} idle="float 4.4s ease-in-out infinite"><Toy n="balloons" w={560} h={800} /></Item>
      <Item x={88} b={32} w={32} d={0.6} idle="float 5s ease-in-out -2s infinite" flip><Toy n="balloons" w={560} h={800} /></Item>
      <Item x={50} b={8} w={74} d={0.3} z={2} idle="breathe 2.6s ease-in-out infinite"><div {...hop}><Toy n="couple-reception" w={1000} h={960} /></div></Item>
      <Item x={86} b={0} w={33} d={0.9} z={3}><Toy n="cake" w={620} h={900} /></Item>
      <Item x={15} b={0} w={38} d={1.1} z={3}><Toy n="gifts" w={760} h={620} /></Item>
    </>
  );
}

function Sky({ s }: { s: Fx }) {
  if (s === "haldi") return <div className="ev-toran absolute inset-x-0 -top-2 flex justify-center" style={{ transform: "translate(0,calc((clamp(0, var(--p) * 6, 1) - 1) * 100%))" }}><Toy n="toran" w={1400} h={520} className="w-[max(100vw,820px)] max-w-none shrink-0" style={{ animation: "sway2 5s ease-in-out infinite alternate", transformOrigin: "50% 0" }} /></div>;
  if (s === "phere") return <>{[["-left-[9vw]", "1 1"], ["-right-[9vw]", "-1 1"]].map(([c, k]) => <div key={c} className={`absolute -top-[6vw] w-[min(58vw,520px)] ${c}`} style={{ scale: k }}><Cluster className="w-full" /></div>)}</>;
  return (
    <>
      {[0, 1, 2].map((i) => <div key={i} aria-hidden className="fairy absolute inset-x-0 top-0 h-[34svh]" style={{ animationDelay: `${i * -0.9}s`, backgroundPosition: `${i * 31}px 0`, backgroundSize: `${74 + i * 22}px ${40 + i * 9}px`, height: `${22 + i * 8}svh` }} />)}
      <div className="absolute top-[4svh] left-[5vw] w-[min(24vw,170px)]" style={{ animation: "float 6s ease-in-out infinite" }}><Toy n="moon" w={620} h={660} /></div>
      <div className="absolute -top-2 right-[8vw] w-[min(22vw,150px)]" style={{ animation: "sway2 4s ease-in-out infinite alternate", transformOrigin: "50% 0" }}><Toy n="disco" w={460} h={660} /></div>
    </>
  );
}

function Details({ e }: { e: WeddingEvent }) {
  const time = eventTime(e);
  return (
    <div className="relative flex h-full flex-col items-center justify-center px-7 pt-[9%] pb-[7%] text-center">
      <span aria-hidden className="absolute inset-[9px] rounded-[inherit] border border-dashed border-current opacity-35" />
      <p className="hindi text-[1.5rem] leading-tight font-bold">{e.nameHi}</p>
      <h3 className="display text-[clamp(2.5rem,10vw,3.6rem)]">{e.name}</h3>
      <Flourish className="my-[.8svh] w-44" />
      {time && <p className="text-[1.5rem] leading-tight tracking-[.04em]">{time}</p>}
      <p className="mt-1">{fmtDate(e.start)}</p>
      {e.venue && <p className="mt-3 font-normal">{e.venue}</p>}
      {e.address && <p className="leading-snug">{e.address}</p>}
      {e.venue && <a className="mt-1 inline-flex min-h-11 items-center underline underline-offset-4" href={mapsDir([e.venue, e.address].filter(Boolean).join(", "))} target="_blank" rel="noreferrer">Get directions</a>}
      {e.note && <p className="mt-2">{e.note}</p>}
    </div>
  );
}
const face: Record<Look["open"], CSSProperties> = {
  rise: { transform: "translate(0,calc((1 - var(--c,0)) * 30svh)) rotate(calc((1 - var(--c,0)) * -10deg)) scale(calc(.6 + var(--c,0) * .4))", opacity: "calc(var(--c,0) * 3)" as unknown as number },
  turn: { transform: "rotateY(calc((1 - var(--c,0)) * 180deg))", backfaceVisibility: "hidden" },
  doors: {},
};

function EventScene({ e }: { e: WeddingEvent }) {
  const s = SCENE[e.style], k = LOOK[s], ref = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), fx = useRef<ReturnType<typeof startFx> | null>(null), was = useRef(0);
  const [jump, setJump] = useState(0);
  useProgress(ref, (p) => {
    const ease = (v: number) => v * v * (3 - 2 * v), o = ease(seg(p, 0, 0.42)), c = ease(seg(p, 0.14, 0.56));
    ref.current!.style.setProperty("--o", o.toFixed(4)); ref.current!.style.setProperty("--c", c.toFixed(4));
    if (c > 0.15 && was.current <= 0.15) { sound.whoosh(0.07); sound.shimmer(0.025); } was.current = c;
  }, { skipLite: true });
  useEffect(() => {
    if (!isLite()) return;
    const el = ref.current!; // phones: one self-playing entrance, run by the GPU, untouched by scrolling
    const io = new IntersectionObserver(([x]) => { if (!x.isIntersecting) return; io.disconnect(); el.style.setProperty("--o", "1"); el.style.setProperty("--c", "1"); el.style.setProperty("--p", "0.55"); sound.shimmer(0.025); }, { threshold: 0.3 });
    io.observe(el.firstElementChild!); return () => io.disconnect();
  }, []);
  useEffect(() => { fx.current = startFx(cv.current!, s); return () => fx.current?.stop(); }, [s]);
  const play = (x: number, y: number) => { fx.current?.burst(x, y); setJump((j) => j + 1); if (s === "haldi") sound.whoosh(0.16); else if (s === "phere") sound.bell(0.12); else sound.shimmer(0.05); };
  const tap = (ev: MouseEvent<HTMLDivElement>) => { if ((ev.target as HTMLElement).closest("a,button")) return; const r = ev.currentTarget.getBoundingClientRect(); play(ev.clientX - r.left, ev.clientY - r.top); };
  const fromButton = (ev: MouseEvent<HTMLButtonElement>) => { const r = ev.currentTarget.closest(".ev-pin")!.getBoundingClientRect(), d = ev.currentTarget.closest(".dio")!.getBoundingClientRect(); play(d.left - r.left + d.width / 2, d.top - r.top + d.height * 0.45); };
  return (
    <section ref={ref} id={`fn-${e.style}`} className={`ev ev-${s}`} style={{ "--bg": k.bg, "--base": k.base, "--ink": k.ink, "--paper": k.paper, "--pink": k.pink } as CSSProperties} aria-label={e.name}>
      <div className="ev-pin" onClick={tap}>
        <p aria-hidden className="display pointer-events-none absolute top-[58%] left-0 text-[clamp(9rem,30vw,28rem)] whitespace-nowrap opacity-[.1] md:top-1/2" style={{ transform: "translate(calc(6vw - var(--p) * 46vw),-50%)" }}>{eventTime(e) || e.name}</p>
        <Sky s={s} />
        <div className="ev-card">
          <div className="ev-face" style={face[k.open]}><Details e={e} /></div>
          {k.open === "turn" && <div className="ev-face grid place-items-center" style={{ background: k.cover, color: "#fff4ee", transform: "rotateY(calc(var(--c,0) * -180deg))", backfaceVisibility: "hidden" }}><span className="display text-[6rem]">{mono}</span></div>}
          {k.open === "doors" && <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" style={{ opacity: "calc(1 - clamp(0, var(--c,0) * 12 - 11, 1))" }}>{[0, 1].map((i) => <div key={i} className="panel inset-y-0 w-1/2" style={{ left: i ? "50%" : 0, background: k.cover, transform: `translate(calc(var(--c) * ${i ? "" : "-"}101%),0)` }}><span className="display absolute top-1/2 text-[5.4rem] whitespace-nowrap text-[#fff4ee]" style={i ? { right: "100%", transform: "translate(50%,-50%)" } : { left: "100%", transform: "translate(-50%,-50%)" }}>{mono}</span></div>)}</div>}
        </div>
        <div className="dio">
          <Diorama s={s} jump={jump} />
          <button className="tapme" onClick={fromButton}>{k.tap}</button>
        </div>
        <canvas ref={cv} className="pointer-events-none absolute inset-0 z-10 h-full w-full" aria-hidden />
      </div>
    </section>
  );
}

export default function Events() {
  const go = (id: string) => { const el = document.getElementById(id); if (!el) return; const y = el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * 0.62; if (bus.lenis) bus.lenis.scrollTo(y, { duration: 1.6 }); else scrollTo(0, y); };
  return (
    <div id="events" className="room sheet overflow-x-clip bg-[#fdeee6]">
      <section className="px-5 pt-[16svh] pb-[16svh] text-center text-wine">
        <h2 data-rise className="display text-[clamp(3.2rem,10vw,7.5rem)]"><span className="foil">Wedding Celebrations</span></h2>
        <Flourish className="mx-auto w-[min(70vw,320px)]" />
        <p data-rise className="mx-auto mt-4 max-w-[34ch] text-[1.15rem] text-ink">{events.length} celebrations, one beautiful day.</p>
        <div className="mx-auto mt-12 flex max-w-5xl flex-wrap justify-center gap-x-6 gap-y-10">
          {events.map((e) => { const s = SCENE[e.style]; return (
            <button key={e.name} data-rise onClick={() => go(`fn-${e.style}`)} className="group w-[min(42vw,250px)] cursor-pointer max-[420px]:w-[38vw]">
              <span className="relative block aspect-square rounded-full transition duration-300 group-hover:-translate-y-2" style={{ background: LOOK[s].bg }}><Toy n={`couple-${s}`} w={1000} h={900} className="absolute inset-x-[7%] bottom-[7%] w-[86%]" /></span>
              <span className="display mt-4 block text-[clamp(1.45rem,5vw,1.9rem)]">{e.name}</span><span className="text-ink">{eventTime(e)}</span>
            </button>); })}
        </div>
      </section>
      {events.map((e, i) => <EventScene key={i} e={e} />)}
    </div>
  );
}
