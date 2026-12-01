"use client";
import type { CSSProperties } from "react";
interface P { className?: string; style?: CSSProperties }
const Pic = ({ src, w, h, className, style }: P & { src: string; w: number; h: number }) => (
  <picture className="contents"><source media="(max-width: 899px)" srcSet={`/art/${src}-s.webp`} /><img src={`/art/${src}.webp`} width={w} height={h} alt="" aria-hidden decoding="async" loading="lazy" draggable={false} className={className} style={{ height: "auto", ...style }} /></picture>
);
const Img = Pic;
/** rendered from the same 3D roses as the gate (see tools/art-lab) */
export const Cluster = ({ tone = "rose", ...p }: P & { tone?: "rose" | "haldi" | "night" }) => <Img src={`cluster-${tone}`} w={1200} h={640} {...p} />;
export const Corner = ({ tone = "rose", ...p }: P & { tone?: "rose" | "haldi" | "night" }) => <Img src={`corner-${tone}`} w={900} h={900} {...p} />;
export const SealLotus = (p: P) => <Img src="seal" w={160} h={90} {...p} />;
/** little clay figures and props (see tools/toy-lab) */
export const Toy = ({ n, w, h, className = "w-full", style }: P & { n: string; w: number; h: number }) => <Pic src={`toy/${n}`} w={w} h={h} className={`block ${className}`} style={style} />;
/** calligraphic flourish with a lotus */
export const Flourish = ({ className = "", style }: P) => (
  <svg viewBox="0 0 300 40" className={`block ${className}`} style={style} fill="none" stroke="#c0925a" strokeWidth="1.3" strokeLinecap="round" aria-hidden>
    {[1, -1].map((k) => <g key={k} transform={`translate(150 22) scale(${k} 1)`}><path d="M24 0C50-14 62 12 88 2S126-8 142 0" /><path d="M60 3c8-14 24-14 26-4c1 8-10 9-12 2" /><circle cx="143" cy="0" r="2" fill="#c0925a" stroke="none" /><circle cx="108" cy="-3" r="1.4" fill="#c0925a" stroke="none" /></g>)}
    <g transform="translate(150 30)">{[-66, -36, 0, 36, 66].map((r) => <path key={r} transform={`rotate(${r})`} d="M0 0C7-7 6-17 0-24C-6-17-7-7 0 0Z" fill="#e7b7a8" fillOpacity=".75" stroke="#b5764f" strokeWidth=".9" />)}</g>
  </svg>
);
export const Hair = ({ className = "", color = "currentColor" }: { className?: string; color?: string }) => <span aria-hidden className={`block h-px w-24 opacity-60 ${className}`} style={{ background: `linear-gradient(90deg,transparent,${color},transparent)` }} />;
