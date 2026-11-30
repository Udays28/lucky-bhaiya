"use client";
import { sin, cos } from "@/lib/num";
import { archPath, cuspedArch } from "@/lib/arch";
import type { CSSProperties } from "react";

const uri = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
export const archMask = uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 420' preserveAspectRatio='none'><path d='${archPath(300, 420, 150, 9, 4)}'/></svg>`);
/** row of arches hanging from above, in the colour of the next room (flipped so it reads as merlons) */
const merlonSvg = (() => {
  const pts = cuspedArch(98, 0, 62, 5, 0.3).map(([x, y]) => `${(x + 50).toFixed(1)},${(80 - y).toFixed(1)}`);
  return uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 80'><path d='M0,80L${pts.join("L")}L100,80Z'/></svg>`);
})();
export function Scallop({ color }: { color: string }) {
  return <div aria-hidden className="scallop" style={{ "--edge": color, "--scallop": merlonSvg } as CSSProperties} />;
}

export const jaliBg = uri(`<svg xmlns='http://www.w3.org/2000/svg' width='52' height='52' fill='none' stroke='#c9973f' stroke-opacity='.6' stroke-width='1.6'><circle cx='26' cy='26' r='18'/><circle cx='0' cy='0' r='18'/><circle cx='52' cy='0' r='18'/><circle cx='0' cy='52' r='18'/><circle cx='52' cy='52' r='18'/><path d='M26 10q6 8 0 16q-6-8 0-16zM26 42q6-8 0-16q-6 8 0 16zM10 26q8-6 16 0q-8 6-16 0zM42 26q-8-6-16 0q8 6 16 0z' fill='#c9973f' fill-opacity='.35'/></svg>`);

export function Petals({ n, r, l, w = 0.36, ...p }: { n: number; r: number; l: number; w?: number } & React.SVGProps<SVGPathElement>) {
  return <>{Array.from({ length: n }, (_, i) => <path key={i} pathLength={1} transform={`rotate(${(i / n) * 360})`} d={`M0,${-r}Q${l * w},${-r - l / 2} 0,${-r - l}Q${-l * w},${-r - l / 2} 0,${-r}Z`} {...p} />)}</>;
}

/** layered line mandala; add className="draw" to make it draw itself with --p */
export function Mandala({ className, draw, rings = 5, stroke = "currentColor", sw = 1.4 }: { className?: string; draw?: boolean; rings?: number; stroke?: string; sw?: number }) {
  const R = [[14, 8, 30], [46, 12, 36], [84, 16, 40], [126, 24, 40], [168, 32, 30]].slice(0, rings);
  const c = draw ? "draw" : undefined;
  return (
    <svg viewBox="-210 -210 420 420" className={className} fill="none" stroke={stroke} strokeWidth={sw} aria-hidden>
      {R.map(([r, n, l], i) => (
        <g key={i} style={{ "--d": i * 0.07 } as CSSProperties}>
          <circle r={r} pathLength={1} className={c} /><circle r={r + l + 2} pathLength={1} className={c} />
          <Petals n={n} r={r} l={l} className={c} />
          <Petals n={n} r={r + 4} l={l * 0.55} className={c} strokeOpacity={0.7} />
          <g transform={`rotate(${180 / n})`}><Petals n={n} r={r + l * 0.35} l={l * 0.65} w={0.2} className={c} strokeOpacity={0.6} /></g>
          {Array.from({ length: n }, (_, k) => <circle key={k} r={1.8} transform={`rotate(${(k / n) * 360 + 180 / n}) translate(0 ${-(r + l - 4)})`} fill={stroke} stroke="none" opacity={0.75} />)}
        </g>
      ))}
    </svg>
  );
}

export function Lotus({ className, a = "#f3c9b8", b = "#b8586a", line = "#7a2136", ...rest }: { a?: string; b?: string; line?: string } & React.SVGProps<SVGSVGElement>) {
  const id = `lt${a.slice(1)}${b.slice(1)}`;
  return (
    <svg viewBox="-100 -92 200 112" className={className} {...rest} aria-hidden>
      <defs><linearGradient id={id} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
      {[[-78, 76, 17], [78, 76, 17], [-54, 82, 20], [54, 82, 20], [-28, 86, 22], [28, 86, 22], [0, 88, 24]].map(([r, l, w], i) => (
        <path key={i} transform={`rotate(${r})`} d={`M0,0C${w},-${l * 0.3} ${w * 0.9},-${l * 0.72} 0,-${l}C-${w * 0.9},-${l * 0.72} -${w},-${l * 0.3} 0,0Z`} fill={`url(#${id})`} stroke={line} strokeWidth={1.2} />
      ))}
      <path d="M-92,6Q-46,20 0,8Q46,20 92,6Q46,0 0,0Q-46,0 -92,6Z" fill={b} stroke={line} strokeWidth={1} />
    </svg>
  );
}

export function Divider({ className = "", color = "#c9973f" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 480 60" className={className} fill="none" stroke={color} strokeWidth={1.4} aria-hidden>
      {[1, -1].map((s) => (
        <g key={s} transform={`translate(240 34) scale(${s} 1)`}>
          <path d="M40,0C80,-22 96,14 128,0S176,-8 232,0" /><path d="M128,0q-12-18-28-8q14-4 18 12M176,-3q10-16 24-8q-12 0-14 12" /><circle cx="234" r="3" fill={color} /><circle cx="84" cy="-5" r="2.4" fill={color} /><circle cx="150" cy="0" r="2.4" fill={color} />
        </g>
      ))}
      <g transform="translate(240 44)">{[-64, -38, 0, 38, 64].map((r, i) => <path key={i} transform={`rotate(${r})`} d="M0,0C9,-10 8,-24 0,-34C-8,-24 -9,-10 0,0Z" fill={color} fillOpacity={0.28} />)}</g>
    </svg>
  );
}

export function Diya({ className, lit = true, ...rest }: { lit?: boolean } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 80 90" className={className} {...rest} aria-hidden>
      <defs><radialGradient id="dyg"><stop offset="0" stopColor="#ffd27a" stopOpacity=".8" /><stop offset="1" stopColor="#ff9a2a" stopOpacity="0" /></radialGradient><linearGradient id="dyb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f1cf86" /><stop offset=".5" stopColor="#b47a2c" /><stop offset="1" stopColor="#5d3410" /></linearGradient></defs>
      <g style={{ opacity: lit ? 1 : 0, transition: "opacity .8s" }}><circle cx="40" cy="38" r="38" fill="url(#dyg)" /><g className="flame"><path d="M40,12C50,30 52,40 40,56C28,40 30,30 40,12Z" fill="#ff9d2e" /><path d="M40,28C45,38 46,46 40,55C34,46 35,38 40,28Z" fill="#fff4c4" /></g></g>
      <path d="M6,54Q40,66 74,54Q70,82 40,84Q10,82 6,54Z" fill="url(#dyb)" /><ellipse cx="40" cy="55" rx="34" ry="6" fill="#7a4a18" stroke="#f1cf86" strokeWidth="1.4" />
    </svg>
  );
}

export function Bell({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 60 220" className={className} style={{ transformOrigin: "50% 0", animation: "sway 3.4s ease-in-out infinite alternate", ...style }} aria-hidden>
      <defs><linearGradient id="blg" x1="0" x2="1"><stop offset="0" stopColor="#7a4a18" /><stop offset=".35" stopColor="#f6dc9a" /><stop offset=".6" stopColor="#c08a38" /><stop offset="1" stopColor="#5d3410" /></linearGradient></defs>
      {Array.from({ length: 18 }, (_, i) => <ellipse key={i} cx="30" cy={4 + i * 8} rx={i % 2 ? 1.6 : 3} ry="4.6" fill="none" stroke="#d9ae5c" strokeWidth="1.6" />)}
      <path d="M24,152h12v6C46,164 46,186 54,200Q30,208 6,200C14,186 14,164 24,158Z" fill="url(#blg)" /><path d="M10,192Q30,199 50,192" fill="none" stroke="#5d3410" /><circle cx="30" cy="208" r="6" fill="url(#blg)" />
    </svg>
  );
}

export function Kalash({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 170" className={className} aria-hidden>
      <defs><linearGradient id="kg" x1="0" x2="1"><stop offset="0" stopColor="#7d4d1a" /><stop offset=".3" stopColor="#f7e0a3" /><stop offset=".62" stopColor="#c28d3b" /><stop offset="1" stopColor="#603711" /></linearGradient></defs>
      {[-58, -34, -12, 12, 34, 58].map((r, i) => <path key={i} transform={`translate(60 66) rotate(${r})`} d="M0,0C10,-14 10,-32 0,-50C-10,-32 -10,-14 0,0Z" fill={i % 2 ? "#2f6b4d" : "#1e5440"} stroke="#0d3b30" />)}
      <ellipse cx="60" cy="38" rx="17" ry="22" fill="#8a5428" stroke="#5d3410" /><path d="M60,16q-8,10 0,44M60,16q8,10 0,44" stroke="#b98350" fill="none" />
      <path d="M38,64h44l-6,10q34,14 34,44q0,34-38,40h-24q-38-6-38-40q0-30 34-44Z" fill="url(#kg)" /><path d="M14,108q46,16 92,0M14,122q46,16 92,0" stroke="#5a1022" strokeWidth="3" fill="none" /><path d="M36,158h48l6,10H30Z" fill="url(#kg)" />
      <g transform="translate(60 132)">{[-60, -30, 0, 30, 60].map((r) => <path key={r} transform={`rotate(${r})`} d="M0,0q5-9 0-18q-5,9 0,18Z" fill="#5a1022" />)}</g>
    </svg>
  );
}

/** strand of marigolds */
export function Garland({ n = 10, className, style, colors = ["#f59a1b", "#ffbf3a", "#e8760f"] }: { n?: number; className?: string; style?: CSSProperties; colors?: string[] }) {
  return (
    <svg viewBox={`0 0 40 ${n * 30 + 34}`} className={className} style={{ transformOrigin: "50% 0", animation: "sway 4s ease-in-out infinite alternate", ...style }} aria-hidden>
      {Array.from({ length: n }, (_, i) => {
        const c = colors[i % colors.length];
        return <g key={i} transform={`translate(20 ${18 + i * 30})`}>{[16, 12, 8, 4].map((r, k) => <g key={k}>{Array.from({ length: 11 - k * 2 }, (_, j) => <circle key={j} r={r * 0.36} cx={cos((j / (11 - k * 2)) * 6.283 + k) * r * 0.78} cy={sin((j / (11 - k * 2)) * 6.283 + k) * r * 0.78} fill={c} stroke="#00000022" strokeWidth=".6" style={{ filter: `brightness(${0.82 + k * 0.12})` }} />)}</g>)}</g>;
      })}
      <path d={`M20,${n * 30 + 2}q8,14 0,30q-8-16 0-30Z`} fill="#2f6b4d" />
    </svg>
  );
}

/** carved gold arch frame laid over a .jh window */
export function ArchFrame({ draw }: { draw?: boolean }) {
  return (
    <svg viewBox="0 0 300 420" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" fill="none" aria-hidden>
      <defs><linearGradient id="afg" x1="0" x2="1" y2="1"><stop offset="0" stopColor="#8f6626" /><stop offset=".25" stopColor="#f5dd9c" /><stop offset=".5" stopColor="#b98434" /><stop offset=".75" stopColor="#fff0c4" /><stop offset="1" stopColor="#8f6626" /></linearGradient></defs>
      {[[0, 6], [9, 1.6], [14, 1]].map(([i, w]) => <path key={i} d={archPath(300, 420, 150, 9, i)} stroke="url(#afg)" strokeWidth={w} pathLength={1} className={draw ? "draw" : undefined} vectorEffect="non-scaling-stroke" />)}
      <g transform="translate(150 -4)" fill="url(#afg)"><path d="M0,-34C10,-22 9,-10 0,0C-9,-10 -10,-22 0,-34Z" /><circle cy="-40" r="4" /></g>
      <path d="M-8,420h316v8h-316z" fill="url(#afg)" /><path d="M8,428h284l-14,16H22z" fill="url(#afg)" opacity=".8" />
    </svg>
  );
}

/* ── painted stand-ins shown until photographs are added ─────────────────── */

const sky: Record<string, [string, string, string]> = { dawn: ["#f6c9a0", "#e88f7a", "#7a3f52"], day: ["#f4dfae", "#8fc0a8", "#2d6a5a"], dusk: ["#f0a356", "#a83a44", "#4a1430"], night: ["#34406e", "#1b1d45", "#0d0d26"] };
/** miniature-painting landscape: lake palace, hills, moon/sun, and a motif */
export function Miniature({ mood, motif, className }: { mood: keyof typeof sky | string; motif: number; className?: string }) {
  const [a, b, c] = sky[mood] ?? sky.dawn, id = `mn${mood}`;
  const win = (x: number, y: number, s = 1) => <path key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${s})`} d="M-7,18V2Q-6,-8 0,-11Q6,-8 7,2V18Z" fill="#ffd98c" opacity=".9" />;
  return (
    <svg viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} /><stop offset=".5" stopColor={b} /><stop offset=".8" stopColor={a} /></linearGradient></defs>
      <rect width="300" height="420" fill={`url(#${id})`} />
      <circle cx={mood === "night" ? 214 : 150} cy={mood === "night" ? 96 : 196} r={mood === "night" ? 30 : 52} fill={mood === "night" ? "#f7ecd0" : "#ffe9b5"} opacity=".92" />
      {mood === "night" && Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 73) % 300} cy={(i * 41) % 200} r={(i % 3) * 0.5 + 0.5} fill="#fff3cf" />)}
      {["#00000022", "#00000030"].map((f, i) => <path key={i} d={`M0,${262 + i * 18}Q50,${212 + i * 26} 110,${258 + i * 16}T220,${248 + i * 18}T300,${262 + i * 14}V330H0Z`} fill={f} />)}
      {/* palace */}
      <g fill="#f7ead0" stroke="#a8752a" strokeWidth="1">
        <path d="M30,300V236h34v-22h30v-18h112v18h30v22h34v64Z" />
        {[47, 79, 221, 253].map((x, i) => <path key={x} d={`M${x - 14},${i === 0 || i === 3 ? 236 : 214}q-5-18 14-32q19,14 14,32Z`} fill="#e4b765" />)}
        <path d="M112,196q-12-40 38-70q50,30 38,70Z" fill="#e4b765" /><path d="M150,126v-18" strokeWidth="2.5" />
        <path d="M128,300v-52q2-22 22-32q20,10 22,32v52Z" fill="#6d1a2a" />
      </g>
      {[[48, 258], [80, 240], [104, 226], [196, 226], [220, 240], [252, 258], [104, 268], [196, 268]].map(([x, y]) => win(x, y, 0.8))}
      <rect y="300" width="300" height="120" fill={c} opacity=".85" />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${(i * 57) % 260},${312 + i * 9}q14,-5 28,0t28,0`} stroke={a} strokeOpacity=".5" fill="none" />)}
      {motif === 0 && [-1, 1].map((s) => <g key={s} transform={`translate(${150 + s * 34} 352) scale(${s * 1.15} 1.15)`}><path d="M-4,0C-26,4 -34,-14 -16,-20C-4,-24 6,-18 2,-38C0,-52 -14,-54 -18,-44C-30,-40 -20,-38 -16,-40C-10,-40 -12,-30 -18,-26C-40,-18 -44,10 -10,14C20,18 40,4 44,-12C30,-2 12,-2 -4,0Z" fill="#fffaf0" stroke="#a8752a" /><circle cx="-13" cy="-45" r="1.4" /></g>)}
      {motif === 1 && [80, 150, 220].map((x, i) => <Lotus key={x} x={x - 36} y={318 + (i % 2) * 16} width={72} height={40} />)}
      {motif === 2 && <g transform="translate(150 356)" fill="none"><circle cx="-16" r="30" stroke="#f2d27f" strokeWidth="7" /><circle cx="18" r="30" stroke="#f8e6b0" strokeWidth="7" /><path d="M-26,-34l10,-12l10,12l-10,10Z" fill="#fff" stroke="#f2d27f" /></g>}
      {motif === 3 && [60, 105, 150, 195, 240].map((x, i) => <Diya key={x} x={x - 18} y={322 + Math.abs(2 - i) * 8} width={36} height={40} />)}
    </svg>
  );
}

/** Groom: embroidered safa with kalgi and pearls */
export function Safa({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs><radialGradient id="sfbg" cy=".45"><stop offset="0" stopColor="#2f7a62" /><stop offset="1" stopColor="#06231b" /></radialGradient>{["a", "b", "c"].map((k, i) => <linearGradient key={k} id={`sf${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={["#d8465a", "#b92c44", "#e87a6a"][i]} /><stop offset=".55" stopColor={["#9c1c34", "#7d1429", "#b23a48"][i]} /><stop offset="1" stopColor="#4a0a1a" /></linearGradient>)}</defs>
      <rect width="300" height="420" fill="url(#sfbg)" /><g transform="translate(150 225)" color="#d3a24c" opacity=".3"><g transform="scale(.78)"><Petals n={32} r={150} l={60} fill="none" stroke="#d3a24c" /><Petals n={24} r={96} l={60} fill="none" stroke="#d3a24c" /></g></g>
      <g transform="translate(150 222) scale(.84) translate(-150 -222)">
      {/* tail cloth */}
      <path d="M218,238C262,262 252,320 268,376L226,388C222,330 206,300 190,262Z" fill="url(#sfb)" stroke="#e0b25a" strokeWidth="2" />
      <path d="M232,384l32,-8" stroke="#f3d68f" strokeWidth="6" />
      <ellipse cx="150" cy="296" rx="100" ry="18" fill="#000" opacity=".35" />
      <defs><clipPath id="sfclip"><path d="M50,288C34,226 62,152 150,142C238,152 266,226 250,288C222,314 78,314 50,288Z" /></clipPath><clipPath id="sfr"><path d="M150,100H300V340H196Z" /></clipPath><radialGradient id="sfsh" cx=".4" cy=".3"><stop offset=".2" stopColor="#ffd9c8" stopOpacity=".28" /><stop offset=".65" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#1a0208" stopOpacity=".6" /></radialGradient></defs>
      <g clipPath="url(#sfclip)" fill="none">
        <rect x="30" y="130" width="240" height="190" fill="#8f1b35" />
        {Array.from({ length: 11 }, (_, i) => <g key={i}><path d={`M20,${206 + i * 17}Q130,${150 + i * 19} 280,${96 + i * 19}`} stroke={["#b92c44", "#8f1b35", "#d24a5a"][i % 3]} strokeWidth="18" /><path d={`M20,${215 + i * 17}Q130,${159 + i * 19} 280,${105 + i * 19}`} stroke="#4a0a1a" strokeWidth="1.6" /><path d={`M20,${212 + i * 17}Q130,${156 + i * 19} 280,${102 + i * 19}`} stroke="#e9c274" strokeWidth="1.3" /></g>)}
        <g clipPath="url(#sfr)">{Array.from({ length: 11 }, (_, i) => <g key={i}><path d={`M280,${206 + i * 17}Q170,${150 + i * 19} 20,${96 + i * 19}`} stroke={["#c9384c", "#a02339", "#dc6468"][i % 3]} strokeWidth="18" /><path d={`M280,${215 + i * 17}Q170,${159 + i * 19} 20,${105 + i * 19}`} stroke="#4a0a1a" strokeWidth="1.6" /><path d={`M280,${212 + i * 17}Q170,${156 + i * 19} 20,${102 + i * 19}`} stroke="#e9c274" strokeWidth="1.3" /></g>)}</g>
        <path d="M150,100L196,340" stroke="#4a0a1a" strokeWidth="3" />
        <rect x="30" y="130" width="240" height="190" fill="url(#sfsh)" />
      </g>
      <path d="M46,284C80,312 220,312 254,284L250,306C216,330 84,330 50,306Z" fill="#e0ad55" stroke="#7d4d1a" />
      {/* kalgi */}
      <g transform="translate(150 176)">{[-16, -8, 0, 8, 16].map((r) => <path key={r} transform={`rotate(${r})`} d={`M0,0C-10,-40 -8,-96 ${r * 0.5},-132C12,-96 10,-40 0,0Z`} fill="#f9ecd2" stroke="#b98434" strokeWidth=".8" />)}
        <path d="M0,-58C26,-34 28,6 0,42C-28,6 -26,-34 0,-58Z" fill="#e4b765" stroke="#7d4d1a" strokeWidth="1.5" /><path d="M0,-34C14,-18 14,4 0,24C-14,4 -14,-18 0,-34Z" fill="#0d5a45" stroke="#fff0c4" strokeWidth="1.5" /><circle cy="-4" r="5" fill="#7fd1b5" opacity=".8" />
        {[-24, -12, 0, 12, 24].map((x) => <g key={x}>{Array.from({ length: 4 }, (_, j) => <circle key={j} cx={x} cy={46 + j * 8 - Math.abs(x) * 0.5} r="3.2" fill="#fff6e4" stroke="#b98434" strokeWidth=".5" />)}</g>)}</g>
      {[0, 1].map((row) => Array.from({ length: 25 }, (_, i) => { const t = i / 24; return <circle key={`${row}${i}`} cx={58 + t * 184} cy={222 + row * 12 + sin(t * Math.PI) * (26 + row * 14)} r={row ? 3.4 : 2.8} fill="#fff6e4" stroke="#b98434" strokeWidth=".5" />; }))}
      </g>
    </svg>
  );
}

/** Bride: rani haar, choker, jhumke and maang tikka */

export function Jewels({ className }: { className?: string }) {
  const arc = (r: number, n: number, dy: number, sp: number) => Array.from({ length: n }, (_, i) => { const a = Math.PI * (0.5 - sp / 2 + (i / (n - 1)) * sp); return [150 + cos(a) * r, dy + sin(a) * r] as const; });
  const gem = (x: number, y: number, r: number, c: string, k: string) => <g key={k} transform={`translate(${x} ${y})`}><Petals n={8} r={r * 0.4} l={r * 0.9} w={0.5} fill="#e9bf6d" stroke="#8f6626" strokeWidth=".6" /><circle r={r * 0.6} fill={c} stroke="#fff0c4" strokeWidth="1" /><circle cx={-r * 0.2} cy={-r * 0.2} r={r * 0.16} fill="#fff" opacity=".7" /></g>;
  return (
    <svg viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs><radialGradient id="jwbg" cy=".5"><stop offset="0" stopColor="#8e2239" /><stop offset="1" stopColor="#2a0711" /></radialGradient></defs>
      <rect width="300" height="420" fill="url(#jwbg)" /><g transform="translate(150 225) scale(.78)" opacity=".28"><Petals n={32} r={150} l={60} fill="none" stroke="#d3a24c" /><Petals n={24} r={96} l={60} fill="none" stroke="#d3a24c" /></g>
      <g transform="translate(150 224) scale(.78) translate(-150 -230)">
      {/* maang tikka */}
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx="150" cy={88 + i * 7} r="2.6" fill="#f3d68f" />)}{gem(150, 160, 15, "#b31f3a", "mt")}{[-8, 0, 8].map((x) => <circle key={x} cx={150 + x} cy={184 - Math.abs(x) * 0.5} r="3.4" fill="#fff6e4" />)}
      {/* choker */}
      {arc(74, 23, 168, 0.8).map(([x, y], i) => gem(x, y, i % 2 ? 6.5 : 9, i % 2 ? "#0d5a45" : "#b31f3a", `c${i}`))}
      {arc(88, 31, 168, 0.8).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.2" fill="#fff6e4" stroke="#b98434" strokeWidth=".5" />)}
      {/* rani haar, three strands */}
      {[112, 128, 144].map((r, k) => arc(r, 40 + k * 6, 168, 0.86).map(([x, y], i) => <circle key={`${k}${i}`} cx={150 + (x - 150) * 0.82} cy={y + (y - 168) * 0.12} r={k === 1 ? 3.6 : 2.6} fill={k === 1 ? "#e9bf6d" : "#fff6e4"} stroke="#8f6626" strokeWidth=".5" />))}
      {gem(150, 346, 24, "#0d5a45", "p")}{[-20, -10, 0, 10, 20].map((x) => Array.from({ length: 3 }, (_, j) => <circle key={`${x}${j}`} cx={150 + x} cy={376 + j * 8 - Math.abs(x) * 0.5} r="3.2" fill={j === 2 ? "#b31f3a" : "#fff6e4"} />))}
      {/* jhumke */}
      {[46, 254].map((x) => <g key={x} transform={`translate(${x} 130)`}>{gem(0, 0, 11, "#b31f3a", `j${x}`)}<path d="M-20,42C-20,20 -10,14 0,14C10,14 20,20 20,42Z" fill="#e0ad55" stroke="#8f6626" /><path d="M-18,32h36M-14,24h28" stroke="#8f6626" />{[-18, -9, 0, 9, 18].map((a) => <circle key={a} cx={a} cy="48" r="3.4" fill="#fff6e4" />)}</g>)}
      </g>
    </svg>
  );
}
