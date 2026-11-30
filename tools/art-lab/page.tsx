"use client";
import * as O from "./orn";
import { archPath } from "@/lib/arch";
import type { ReactNode } from "react";
const onion = (x: number, y: number, r: number) => `M${x - r},${y}C${x - r * 1.35},${y - r * 0.8} ${x - r * 0.3},${y - r * 1.25} ${x},${y - r * 1.9}C${x + r * 0.3},${y - r * 1.25} ${x + r * 1.35},${y - r * 0.8} ${x + r},${y}Z`;
const D = (p: { d: string; fill?: string; t?: string; w?: number }) => <path d={p.d} transform={p.t} fill={p.fill} strokeWidth={p.w} />;
const win = (x: number, y: number, w: number, h: number) => <D key={`${x}-${y}`} t={`translate(${x - w / 2} ${y - h})`} d={archPath(w, h, w * 0.55, 7)} fill="#f2c56b22" />;
const Pl = ({ children }: { children: ReactNode }) => <svg viewBox="0 -40 1000 620" width="1000" height="620" fill="#0d3b30" stroke="#e2bd72" strokeWidth={1.8}>{children}</svg>;
const Box = ({ id, w, h, children }: { id: string; w: number; h: number; children: ReactNode }) => <div id={id} className="art" style={{ width: w, height: h, overflow: "hidden" }}>{children}</div>;
const F = "h-full w-full block";
export default function Lab() {
  return (
    <div>
      <style>{`*{animation:none!important} html,body{background:transparent!important} nextjs-portal{display:none!important}`}</style>
      <Box id="mandala" w={700} h={700}><O.Mandala className={F} stroke="#d3a24c" sw={1.1} /></Box>
      <Box id="henna" w={420} h={420}><O.Mandala className={F} stroke="#5a2410" sw={2} /></Box>
      <Box id="lotus" w={200} h={112}><O.Lotus className={F} /></Box>
      <Box id="seal" w={160} h={90}><O.Lotus className={F} a="#c23c54" b="#a32a42" line="#5a0d20" /></Box>
      <Box id="divider-gold" w={480} h={60}><O.Divider className={F} /></Box>
      <Box id="divider-dark" w={480} h={60}><O.Divider className={F} color="#8f6626" /></Box>
      <Box id="kalash" w={180} h={255}><O.Kalash className={F} /></Box>
      <Box id="bell" w={80} h={294}><O.Bell className={F} /></Box>
      <Box id="diya" w={80} h={90}><svg viewBox="0 0 80 90" className={F}><defs><linearGradient id="q" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f1cf86" /><stop offset=".5" stopColor="#b47a2c" /><stop offset="1" stopColor="#5d3410" /></linearGradient></defs><path d="M6,54Q40,66 74,54Q70,82 40,84Q10,82 6,54Z" fill="url(#q)" /><ellipse cx="40" cy="55" rx="34" ry="6" fill="#7a4a18" stroke="#f1cf86" strokeWidth="1.4" /></svg></Box>
      <Box id="flame" w={80} h={90}><svg viewBox="0 0 80 90" className={F}><defs><radialGradient id="qg"><stop offset="0" stopColor="#ffd27a" stopOpacity=".8" /><stop offset="1" stopColor="#ff9a2a" stopOpacity="0" /></radialGradient></defs><circle cx="40" cy="38" r="38" fill="url(#qg)" /><path d="M40,12C50,30 52,40 40,56C28,40 30,30 40,12Z" fill="#ff9d2e" /><path d="M40,28C45,38 46,46 40,55C34,46 35,38 40,28Z" fill="#fff4c4" /></svg></Box>
      {[6, 10, 15].map((n) => ([["a", ["#f0730f", "#ff9a1f", "#e85a08"]], ["b", ["#fff2cf", "#ffd45a"]]] as [string, string[]][]).map(([k, c]) => <Box key={`${n}${k}`} id={`garland-${k}${n}`} w={40} h={n * 30 + 34}><O.Garland n={n} className={F} colors={c} /></Box>))}
      <Box id="frame" w={415} h={625}><div style={{ position: "relative", width: 300, height: 420, transformOrigin: "0 0", transform: "scale(1.25) translate(16px,50px)" }}><O.ArchFrame /></div></Box>
      <Box id="safa" w={420} h={588}><O.Safa className={F} /></Box>
      <Box id="jewels" w={420} h={588}><O.Jewels className={F} /></Box>
      {["dawn", "day", "dusk", "night"].map((m, i) => <Box key={m} id={`mini${i}`} w={420} h={588}><O.Miniature mood={m} motif={i} className={F} /></Box>)}
      <Box id="plane0" w={1000} h={620}><Pl><D d={onion(500, 190, 92)} /><D d="M400,190H600V330H400Z" />{[280, 720].map((x) => <g key={x}><D d={onion(x, 240, 52)} /><D d={`M${x - 60},240h120v120h-120z`} /></g>)}<D d="M500,16V-18M490,0L500,-24L510,0" /></Pl></Box>
      <Box id="plane1" w={1000} h={620}><Pl><D d="M120,300H880V540H120Z" /><D d="M110,286H890V300H110Z" />{Array.from({ length: 26 }, (_, i) => <D key={i} d={`M${114 + i * 30},286v-14q11-20 22,0v14z`} />)}{[190, 270, 350, 650, 730, 810].map((x) => win(x, 390, 46, 66))}{[100, 900].map((x) => <g key={x}><D d={`M${x - 46},200h92V540h-92z`} /><D d={`M${x - 62},188h124v14h-124z`} /><D d={`M${x - 42},188v-54h8v54m26,0v-54h16v54m26,0v-54h8v54`} /><D d={onion(x, 134, 46)} />{win(x, 290, 44, 62)}{win(x, 410, 44, 62)}</g>)}</Pl></Box>
      <Box id="plane2" w={1000} h={620}><Pl><D d="M370,230H630V540H370Z" w={2} /><D d="M358,214H642V230H358Z" /><D d={archPath(170, 270, 92, 9)} t="translate(415 270)" fill="#f2c56b33" w={2.4} /><D d={archPath(200, 290, 108, 9)} t="translate(400 250)" fill="none" />{[190, 270, 350, 650, 730, 810].map((x) => win(x, 540, 62, 118))}{[230, 310, 690, 770].map((x) => <D key={x} d={`M${x - 7},540v-120q7-14 14,0v120z`} />)}<D d="M330,540H670L700,556H300Z" /></Pl></Box>
      <Box id="chandelier" w={760} h={494}><svg viewBox="-200 0 400 260" className={F} fill="none" stroke="#f2d994"><path d="M0,0V40" strokeWidth="3" />{[[150, 120], [104, 84], [58, 52]].map(([r, y], i) => <g key={r}><ellipse cx="0" cy={y} rx={r} ry={r * 0.16} strokeWidth="2" />{Array.from({ length: 15 - i * 4 }, (_, k) => { const n = 15 - i * 4, a = (k / (n - 1)) * Math.PI, x = -Math.cos(a) * r, yy = y + Math.sin(a) * r * 0.16; return <g key={k}><circle cx={x} cy={yy - 12} r="10" fill="#ffd98c" stroke="none" opacity=".18" /><path d={`M${x},${yy - 22}q5,9 0,14q-5,-5 0,-14z`} fill="#ffe9b5" stroke="none" />{[0, 1, 2].map((m) => <path key={m} d={`M${x},${yy + 5 + m * 10}l3,4l-3,5l-3,-5z`} fill="#fff6e0" fillOpacity=".65" stroke="none" />)}</g>; })}</g>)}{[-1, 1].map((s) => <path key={s} d={`M0,30Q${s * 40},36 ${s * 58},52M${s * 20},50Q${s * 80},64 ${s * 104},84M${s * 40},76Q${s * 124},100 ${s * 150},120`} />)}</svg></Box>
    </div>
  );
}
