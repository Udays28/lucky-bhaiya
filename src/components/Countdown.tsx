"use client";
import { useEffect, useState } from "react";
import { wedding, fmtDate } from "@/wedding.config";
import { Cluster, Flourish, Toy } from "./ornaments";

const parts = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]; };
export default function Countdown() {
  const target = +new Date(wedding.weddingDate), [left, setLeft] = useState<number | null>(null);
  useEffect(() => { const f = () => setLeft(target - Date.now()); f(); const t = setInterval(f, 1000); return () => clearInterval(t); }, [target]);
  const v = left === null ? null : parts(left), done = left !== null && left <= 0;
  return (
    <section id="countdown" className="room sheet grid min-h-[100svh] place-items-center overflow-hidden bg-[linear-gradient(#fdf3ee,#f7dcd5)] px-5 pt-[14svh] pb-[34svh] text-center text-wine">
      <div className="w-full max-w-6xl">
        <h2 data-rise className="display text-[clamp(3rem,9vw,6.5rem)]"><span className="foil">{done ? "Today is the day" : "Until we meet"}</span></h2>
        <Flourish className="mx-auto w-64" />
        <p data-rise className="mt-4 text-[1.15rem] text-ink">{fmtDate(wedding.weddingDate)}</p>
        {!done && (
          <div className="mt-[7svh] grid grid-cols-2 gap-y-10 md:grid-cols-4" role="timer" aria-label="Time remaining until the wedding">
            {["Days", "Hours", "Minutes", "Seconds"].map((k, i) => { const n = v ? String(v[i]).padStart(2, "0") : "00"; return <div key={k}><div className="overflow-hidden text-[clamp(4.6rem,21vw,7.4rem)] leading-none tabular-nums md:text-[clamp(5.6rem,10vw,9.6rem)]">{n.split("").map((d, j) => <span key={`${j}${d}`} className="tick inline-block w-[.62em] text-center">{d}</span>)}</div><p className="mt-3 text-ink">{k}</p></div>; })}
          </div>
        )}
      </div>
      <Toy n="elephant" w={800} h={720} className="pointer-events-none absolute bottom-[1svh] left-[4%] z-[1] w-[clamp(120px,17vw,270px)]" style={{ animation: "breathe 3.2s ease-in-out infinite", transformOrigin: "50% 100%" }} />
      <div className="pointer-events-none absolute right-[10%] bottom-[1svh] z-[1] hidden w-[clamp(120px,17vw,270px)] md:block" style={{ scale: "-1 1" }}><Toy n="elephant" w={800} h={720} style={{ animation: "breathe 3.2s ease-in-out -1.4s infinite", transformOrigin: "50% 100%" }} /></div>
      <Cluster className="pointer-events-none absolute -bottom-[4vw] left-1/2 w-[clamp(440px,46vw,800px)] max-w-none -translate-x-1/2" />
    </section>
  );
}
