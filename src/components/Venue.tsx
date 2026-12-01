"use client";
import { useEffect, useRef, useState } from "react";
import { isLite } from "@/lib/scroll";
import { wedding, mapsDir, mapsEmbed } from "@/wedding.config";
import { Corner, Flourish } from "./ornaments";

export default function Venue() {
  const box = useRef<HTMLDivElement>(null), [map, setMap] = useState(false), v = wedding.venue, q = v.mapQuery || `${v.name}, ${v.address}`;
  useEffect(() => { if (isLite()) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setMap(true); io.disconnect(); } }, { rootMargin: "300px" }); io.observe(box.current!); return () => io.disconnect(); }, []);
  return (
    <section id="venue" className="room sheet overflow-hidden bg-ivory px-5 py-[16svh]">
      <Corner className="pointer-events-none absolute -top-[3vw] -left-[3vw] w-[min(42vw,380px)]" />
      <div className="relative mx-auto max-w-5xl text-center">
        <p data-rise className="text-[1.2rem]">We look forward to welcoming you at</p>
        <h2 data-rise className="display mt-2 text-[clamp(3.2rem,10vw,7rem)]"><span className="foil">{v.name}</span></h2>
        <Flourish className="mx-auto w-[min(70vw,300px)]" />
        <div className="mt-4 flex flex-col items-center gap-6"><p data-rise className="max-w-[36ch] text-[1.2rem]">{v.address}</p><a className="btn" href={mapsDir(q)} target="_blank" rel="noreferrer">Get directions</a></div>
        {v.photos.length > 0 && <div className="mt-12 grid gap-5 sm:grid-cols-2">{v.photos.map((p) => <img key={p} src={p} alt={v.name} loading="lazy" className="aspect-[4/3] w-full rounded-[24px] object-cover" />)}</div>}
        <div ref={box} className="relative mt-12 h-[min(62svh,520px)] overflow-hidden rounded-[28px] bg-blush ring-1 ring-[#e3c3b4] ring-offset-8 ring-offset-ivory">{!map && <button className="absolute inset-0 grid w-full cursor-pointer place-items-center bg-[radial-gradient(circle_at_50%_40%,#fff8f2,#f3d8ce)]" onClick={() => setMap(true)}><span><svg viewBox="0 0 64 84" className="mx-auto w-14" aria-hidden><path d="M32 82C14 56 6 46 6 30a26 26 0 0 1 52 0c0 16-8 26-26 52Z" fill="#8f1d35" stroke="#e8c08a" strokeWidth="3" /><circle cx="32" cy="30" r="10" fill="#fff4ea" /></svg><span className="mt-3 block text-[1.15rem] text-wine">Show map</span></span></button>}{map && <iframe title={`Map of ${v.name}`} src={mapsEmbed(q)} loading="lazy" className="absolute inset-0 h-full w-full border-0" />}</div>
      </div>
    </section>
  );
}
