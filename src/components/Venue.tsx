"use client";
import { useEffect, useRef, useState } from "react";
import { wedding, mapsDir, mapsEmbed } from "@/wedding.config";

export default function Venue() {
  const box = useRef<HTMLDivElement>(null), [map, setMap] = useState(false), v = wedding.venue, q = v.mapQuery || `${v.name}, ${v.address}`;
  useEffect(() => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setMap(true); io.disconnect(); } }, { rootMargin: "300px" }); io.observe(box.current!); return () => io.disconnect(); }, []);
  return (
    <section id="venue" className="room sheet bg-ivory px-5 py-[16svh]">
      <div className="mx-auto max-w-6xl">
        <h2 data-rise className="display text-[clamp(3rem,9vw,6.5rem)] text-wine">{v.name}</h2>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-5"><p data-rise className="max-w-[40ch] text-[1.15rem]">{v.address}</p><a className="btn" href={mapsDir(q)} target="_blank" rel="noreferrer">Get directions</a></div>
        {v.photos.length > 0 && <div className="mt-12 grid gap-5 sm:grid-cols-2">{v.photos.map((p) => <img key={p} src={p} alt={v.name} loading="lazy" className="aspect-[4/3] w-full rounded-[24px] object-cover" />)}</div>}
        <div ref={box} className="relative mt-12 h-[min(62svh,520px)] overflow-hidden rounded-[28px] bg-blush">{map && <iframe title={`Map of ${v.name}`} src={mapsEmbed(q)} loading="lazy" className="absolute inset-0 h-full w-full border-0" />}<span aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 -mt-3 -ml-3 h-6 w-6 rounded-full bg-wine" style={{ animation: "pulse 2.2s ease-out infinite" }} /></div>
      </div>
    </section>
  );
}
