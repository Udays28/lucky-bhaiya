"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { wedding, fmtDate } from "@/wedding.config";
import { Toy } from "./ornaments";

/** The gate. Nothing plays before it: the guest arrives, sees the names, opens the doors. */
export default function Intro({ ready, guest, onOpen }: { ready: boolean; guest: string; onOpen: () => void }) {
  const [pressed, setPressed] = useState(false), [veil, setVeil] = useState(true);
  useEffect(() => { if (ready) { const t = setTimeout(() => setVeil(false), 120); return () => clearTimeout(t); } }, [ready]);
  const up = (d: number) => ({ initial: { opacity: 0, y: 26 }, animate: veil ? {} : pressed ? { opacity: 0, y: -16, transition: { duration: 0.5 } } : { opacity: 1, y: 0 }, transition: { duration: 1.1, delay: 0.25 + d, ease: [0.2, 0.8, 0.2, 1] as const } });
  return (
    <motion.div className="fixed inset-0 z-40" exit={{ opacity: 0 }} transition={{ duration: 0.6 }} style={{ pointerEvents: pressed ? "none" : "auto" }}>
      <div className="absolute inset-x-0 bottom-0 h-[62svh] bg-[linear-gradient(to_top,#fdf6f0_30%,rgba(253,246,240,.92)_58%,rgba(253,246,240,0))] transition-opacity duration-700" style={{ opacity: pressed ? 0 : 1 }} />
      {["left", "right"].map((sd, i) => <motion.div key={sd} className="pointer-events-none absolute bottom-[43svh] w-[clamp(96px,27vw,240px)] md:bottom-[7svh] md:w-[17vw]" style={{ [sd]: "max(1vw, calc(50vw - 620px))", scaleX: i ? -1 : 1 }} initial={{ opacity: 0, y: 60 }} animate={veil ? {} : pressed ? { opacity: 0, y: 30 } : { opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: pressed ? 0 : 0.5 + i * 0.15, ease: [0.2, 1.3, 0.4, 1] }}><Toy n="elephant" w={800} h={720} style={{ animation: `breathe 3.2s ease-in-out ${i * -1.4}s infinite`, transformOrigin: "50% 100%" }} /></motion.div>)}
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-5 pb-[max(4.5svh,env(safe-area-inset-bottom))] text-center">
        <motion.p className="hindi text-[clamp(1.35rem,4.6vw,1.75rem)] font-bold" {...up(0)}><span className="foil">{wedding.invocation}</span></motion.p>
        <motion.p className="mt-1 text-[1.1rem]" {...up(0.1)}>{guest ? <>Dear <span className="text-wine">{guest}</span>, you are invited to the wedding of</> : wedding.opening}</motion.p>
        <motion.h1 className="display mt-3 text-[clamp(3rem,11.4vw,5.4rem)]" {...up(0.2)}><span className="foil">{wedding.bride.first} &amp; {wedding.groom.first}</span></motion.h1>
        <motion.p className="mt-2 text-[1.12rem] tracking-[.06em]" {...up(0.32)}>{fmtDate(wedding.weddingDate)}</motion.p>
        <motion.div className="mt-4" {...up(0.44)}><button className="btn" disabled={pressed || veil} onClick={() => { setPressed(true); onOpen(); }}>Open the wedding invitation</button></motion.div>
      </div>
      <div className="pointer-events-none absolute inset-0 grid place-items-center bg-[#fcf7f1] transition-opacity duration-[900ms]" style={{ opacity: veil ? 1 : 0 }}><span className="display text-[2.2rem] text-wine">{wedding.bride.first[0]} <span className="text-champ">&amp;</span> {wedding.groom.first[0]}<span className="mt-3 block h-px w-full origin-left bg-champ" style={{ animation: "load 1.6s ease-in-out infinite alternate" }} /></span></div>
    </motion.div>
  );
}
