import { wedding, events, fmtDate, eventTime } from "@/wedding.config";

/** Reads ?to=Name (or ?guest=Name) from the link. */
export function guestName() {
  const q = new URLSearchParams(location.search);
  return (q.get("to") ?? q.get("guest") ?? "").replace(/[<>]/g, "").trim().slice(0, 60);
}
export const siteBase = () => (wedding.siteUrl.includes("localhost") ? location.origin + location.pathname.replace(/share\/?$/, "").replace(/\/$/, "") : wedding.siteUrl);
export const inviteLink = (guest?: string) => siteBase() + "/" + (guest ? `?to=${encodeURIComponent(guest)}` : "");
export function inviteText(guest?: string) {
  return `${guest ? `Dear ${guest},\n\n` : ""}${wedding.heading}\n\n${wedding.bride.name} & ${wedding.groom.name}\n${fmtDate(wedding.weddingDate)}\n${wedding.venue.name ? wedding.venue.name + "\n" : ""}\nWith love, we invite you to our wedding:\n${inviteLink(guest)}`;
}
export const whatsappShare = (guest?: string) => `https://wa.me/?text=${encodeURIComponent(inviteText(guest))}`;

function save(blob: Blob, name: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export function downloadCalendar() {
  const z = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1");
  const body = events.map((e, i) => {
    const timed = e.start.includes("T"), d = e.start.slice(0, 10).replace(/-/g, ""), next = new Date(Date.parse(e.start.slice(0, 10)) + 864e5).toISOString().slice(0, 10).replace(/-/g, "");
    const when = timed ? [`DTSTART:${z(new Date(e.start))}`, `DTEND:${z(new Date(Date.parse(e.start) + 3 * 3600e3))}`] : [`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${next}`];
    const loc = [e.venue, e.address].filter(Boolean).join(", ");
    return ["BEGIN:VEVENT", `UID:wedding-${i}-${d}@invitation`, `DTSTAMP:${z(new Date())}`, ...when, `SUMMARY:${esc(`${e.name}${e.timeText ? ` (${e.timeText})` : ""}: ${wedding.bride.first} & ${wedding.groom.first}`)}`, ...(loc ? [`LOCATION:${esc(loc)}`] : []), "END:VEVENT"].join("\r\n");
  });
  save(new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Wedding//Invitation//EN", ...body, "END:VCALENDAR"].join("\r\n")], { type: "text/calendar" }), "wedding-functions.ics");
}

/** Draws a 1080×1920 invitation and downloads it. */
export async function downloadCard(guest?: string) {
  const css = getComputedStyle(document.documentElement), fam = (v: string) => css.getPropertyValue(v).trim() || "serif";
  const F = { d: fam("--f-display"), s: fam("--f-sans"), h: fam("--f-tiro") };
  await Promise.all([document.fonts.load(`italic 40px ${F.d}`), document.fonts.load(`300 40px ${F.s}`), document.fonts.load(`500 40px ${F.s}`), document.fonts.load(`40px ${F.h}`, "श्री")]);
  const pic = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const [corner, cluster, pair] = await Promise.all([pic("/art/corner-rose.webp"), pic("/art/cluster-rose.webp"), pic("/art/toy/couple-phere.webp")]);
  const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#fdf8f2"); bg.addColorStop(1, "#f8e3dc"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#c9a06c"; g.lineWidth = 2; g.beginPath(); g.moveTo(64, H - 64); g.lineTo(64, 530); g.arc(W / 2, 530, W / 2 - 64, Math.PI, 0); g.lineTo(W - 64, H - 64); g.closePath(); g.stroke();
  g.drawImage(corner, -60, -60, 470, 470); g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(corner, -60, -60, 470, 470); g.restore();
  g.drawImage(pair, W / 2 - 180, H - 348, 360, 324); g.drawImage(cluster, W / 2 - 560, H - 215, 1120, 598); g.textAlign = "center";
  const line = (s: string, y: number, font: string, size: number, color: string, max = 800) => { let z = size; do { g.font = font.replace("$", `${z}px`); z -= 2; } while (g.measureText(s).width > max && z > 16); g.fillStyle = color; g.fillText(s, W / 2, y); };
  const wrap = (s: string, y: number, font: string, size: number, color: string, max: number, lh: number) => { g.font = font.replace("$", `${size}px`); let l = ""; for (const w of s.split(" ")) { if (g.measureText(l + w).width > max) { line(l.trim(), y, font, size, color, max + 20); y += lh; l = ""; } l += w + " "; } line(l.trim(), y, font, size, color, max + 20); return y + lh; };
  const I = `italic 400 $ ${F.d}`, T = `300 $ ${F.s}`, M = `500 $ ${F.s}`, wine = "#7a1b34", ink = "#4b2730";
  line("॥ श्री गणेशाय नमः ॥", 330, `400 $ ${F.h}`, 38, wine); line(guest ? `Dear ${guest}` : wedding.opening, 400, T, 34, ink);
  line(wedding.bride.name, 530, I, 120, wine); line(`${wedding.bride.relation} ${wedding.bride.parents}`, 588, T, 30, ink);
  line("&", 672, I, 70, "#b98b54"); line(wedding.groom.name, 792, I, 120, wine); line(`${wedding.groom.relation} ${wedding.groom.parents}`, 850, T, 30, ink);
  line(fmtDate(wedding.weddingDate), 970, M, 44, wine); if (wedding.venue.name) line([wedding.venue.name, wedding.venue.address].filter(Boolean).join(", "), 1020, T, 30, ink);
  let y = wrap(wedding.blessing, 1084, T, 31, ink, 760, 44) + 30;
  const step = Math.min(74, (1520 - y) / Math.max(1, events.length)); for (const e of events) { line([eventTime(e), e.name].filter(Boolean).join("  ·  "), y, M, 35, wine); y += step; }
  line(wedding.families, 1540, I, 52, wine);
  await new Promise<void>((res) => c.toBlob((b) => { if (b) save(b, "wedding-invitation.png"); res(); }, "image/png"));
}
