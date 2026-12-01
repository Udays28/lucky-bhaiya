"use client";
import type { CSSProperties } from "react";
interface P { className?: string; style?: CSSProperties }
const Img = ({ src, w, h, className, style }: P & { src: string; w: number; h: number }) => <img src={`/art/${src}.webp`} width={w} height={h} alt="" aria-hidden decoding="async" loading="lazy" draggable={false} className={className} style={{ height: "auto", ...style }} />;
/** rendered from the same 3D roses as the gate (see tools/art-lab) */
export const Cluster = ({ tone = "rose", ...p }: P & { tone?: "rose" | "haldi" | "night" }) => <Img src={`cluster-${tone}`} w={1200} h={640} {...p} />;
export const Corner = ({ tone = "rose", ...p }: P & { tone?: "rose" | "haldi" | "night" }) => <Img src={`corner-${tone}`} w={900} h={900} {...p} />;
export const SealLotus = (p: P) => <Img src="seal" w={160} h={90} {...p} />;
/** little clay figures and props (see tools/toy-lab) */
export const Toy = ({ n, w, h, className = "w-full", style }: P & { n: string; w: number; h: number }) => <img src={`/art/toy/${n}.webp`} width={w} height={h} alt="" aria-hidden decoding="async" loading="lazy" draggable={false} className={`block ${className}`} style={{ height: "auto", ...style }} />;
export const Hair = ({ className = "", color = "currentColor" }: { className?: string; color?: string }) => <span aria-hidden className={`block h-px w-24 opacity-60 ${className}`} style={{ background: `linear-gradient(90deg,transparent,${color},transparent)` }} />;
