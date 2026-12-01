"use client";
import { useEffect, useRef } from "react";
import { isLite, useProgress, seg } from "@/lib/scroll";
import { wedding } from "@/wedding.config";
import { Cluster, Corner, Flourish, Toy } from "./ornaments";

type Who = typeof wedding.bride;
function Portrait({ who, toy, flip }: { who: Who; toy: string; flip?: boolean }) {
  const ref = useRef<HTMLElement>(null), img = useRef<HTMLDivElement>(null), fl = useRef<HTMLDivElement>(null);
  useProgress(ref, (p) => {
    const o = seg(p, 0.1, 0.5), k = 1 - Math.pow(1 - o, 3);
    img.current!.style.clipPath = `inset(${(1 - k) * 100}% 0 0 0 round 999px 999px 18px 18px)`;
    fl.current!.style.transform = `translateY(${(1 - k) * 90}px) scale(${0.8 + k * 0.2})`; fl.current!.style.opacity = `${k}`;
  }, { start: "top bottom", end: "bottom 45%", cssVar: false, skipLite: true });
  useEffect(() => { if (isLite()) img.current!.style.willChange = fl.current!.style.willChange = "auto"; }, []);
  return (
    <figure ref={ref} className="w-full max-w-[400px] text-center">
      <div className="relative mx-auto w-[86%]">
        <div ref={img} className="arch aspect-[3/4] bg-[radial-gradient(80%_60%_at_50%_40%,#fff6ee,#f9d9d0_60%,#eeb9b6)] will-change-transform">
          {who.photo ? <img src={who.photo} alt={who.name} loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-end justify-center pb-[7%]"><Toy n={toy} w={700} h={840} className="w-[84%]" style={{ animation: "breathe 3s ease-in-out infinite", transformOrigin: "50% 100%" }} /></div>}
        </div>
        <div ref={fl} className={`pointer-events-none absolute -bottom-[11%] w-[74%] will-change-transform ${flip ? "-right-[16%]" : "-left-[16%]"}`}><Cluster className="w-full" style={flip ? { transform: "scaleX(-1)" } : undefined} /></div>
      </div>
      <figcaption className="mt-14"><h3 className="display text-[clamp(2.9rem,6vw,4.2rem)]"><span className="foil">{who.name}</span></h3><Flourish className="mx-auto mt-1 w-52" /><p className="mt-2">{who.relation}</p><p className="text-[1.2rem]">{who.parents}</p></figcaption>
    </figure>
  );
}

export default function Couple() {
  return (
    <section id="couple" className="room sheet overflow-hidden bg-ivory px-5 pt-[16svh] pb-[20svh]">
      <Corner className="pointer-events-none absolute -top-[4vw] -right-[4vw] w-[min(46vw,420px)]" style={{ transform: "scaleX(-1)" }} />
      <h2 data-rise className="display relative mx-auto max-w-6xl text-[clamp(3rem,9vw,6.5rem)] "><span className="foil">The bride<br />&amp; the groom</span></h2>
      <div className="relative mx-auto mt-16 flex max-w-6xl flex-col items-center gap-24 md:flex-row md:items-start md:justify-between md:gap-10"><Portrait who={wedding.bride} toy="saloni" /><div className="flex w-full justify-center md:mt-[12vw] md:w-auto md:flex-1 md:justify-end"><Portrait who={wedding.groom} toy="abhay" flip /></div></div>
      {wedding.couplePhoto && <img data-rise src={wedding.couplePhoto} alt={`${wedding.bride.name} and ${wedding.groom.name}`} loading="lazy" className="mx-auto mt-28 w-full max-w-4xl rounded-[28px]" />}
    </section>
  );
}
