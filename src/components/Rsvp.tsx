"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { wedding, events } from "@/wedding.config";
import { sound } from "@/lib/audio";
import { useProgress } from "@/lib/scroll";
import { SealLotus } from "./ornaments";

type State = { k: "idle" } | { k: "busy" } | { k: "done"; msg: string } | { k: "err"; msg: string };

export default function Rsvp({ guest }: { guest: string }) {
  const ref = useRef<HTMLElement>(null);
  const [st, setSt] = useState<State>({ k: "idle" }), [name, setName] = useState("");
  useEffect(() => { if (guest) setName(guest); }, [guest]);
  useProgress(ref, undefined, { start: "top 80%", end: "top 10%" });

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), functions = f.getAll("functions").join(", ");
    const data = { name: String(f.get("name")), phone: String(f.get("phone")), attending: String(f.get("attending")), guests: String(f.get("guests")), functions, message: String(f.get("message")) };
    const { endpoint, whatsapp } = wedding.rsvp;
    if (endpoint) {
      setSt({ k: "busy" });
      try {
        const r = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: new URLSearchParams(data) });
        if (!r.ok) throw new Error();
        sound.bell(0.14); setSt({ k: "done", msg: "Your reply has reached the family." });
      } catch { setSt({ k: "err", msg: "Your reply did not go through. Check your connection and press Send reply again." }); }
    } else if (whatsapp) {
      const t = `RSVP: ${wedding.groom.name} & ${wedding.bride.name}\n\nName: ${data.name}\nPhone: ${data.phone}\nAttending: ${data.attending}\nGuests: ${data.guests}\nFunctions: ${functions || "-"}${data.message ? `\n\n${data.message}` : ""}`;
      window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(t)}`, "_blank", "noopener");
      sound.bell(0.14); setSt({ k: "done", msg: "WhatsApp has opened with your reply written out. Press send there to deliver it." });
    } else setSt({ k: "err", msg: "Replies are not connected yet. Add a WhatsApp number or form address under rsvp in wedding.config.ts." });
  }
  const label = "block text-left text-[.98rem] text-ink";
  return (
    <section ref={ref} id="rsvp" className="room sheet bg-blush px-4 py-[16svh]">
      <div className="mx-auto max-w-2xl" style={{ perspective: 1600 }}>
        <div className="relative rounded-[32px] bg-ivory px-6 py-14 text-ink shadow-[0_18px_50px_#7a1b3422] md:px-16" style={{ transformOrigin: "50% 100%", willChange: "transform", transform: "rotateX(calc((1 - var(--p,0)) * 20deg))" }}>
          <div className="relative text-center">
            <h2 className="display text-[clamp(2.8rem,7vw,4.6rem)] text-wine">Will you be with us?</h2>
            {wedding.rsvp.deadline && <p className="mt-2 italic">Kindly reply by {wedding.rsvp.deadline}</p>}
            <AnimatePresence mode="wait">
              {st.k === "done" ? (
                <motion.div key="d" initial={{ scale: 2.2, opacity: 0, rotate: -14 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 16 }} className="py-10" role="status">
                  <div className="mx-auto grid h-32 w-32 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#d4485f,#8f1d35_55%,#5a0d20)] shadow-[0_10px_30px_#5a102288,inset_0_0_0_6px_#7a1629,inset_0_0_0_8px_#c23c54]"><SealLotus className="w-20" /></div>
                  <p className="display mt-6 text-[2.4rem]">Thank you{name && `, ${name}`}</p><p className="mx-auto mt-2 max-w-[36ch]">{st.msg}</p>
                  <button className="mt-4 min-h-11 cursor-pointer underline underline-offset-4" onClick={() => setSt({ k: "idle" })}>Change my reply</button>
                </motion.div>
              ) : (
                <motion.form key="f" exit={{ opacity: 0, scale: 0.94 }} onSubmit={submit} className="mt-8 grid gap-5">
                  <label className={label}>Your name<input id="r-name" name="name" required autoComplete="name" className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} /></label>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className={label}>Phone number<input id="r-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required className="field mt-1" /></label>
                    <label className={label}>Number of guests<input id="r-guests" name="guests" type="number" min={1} max={30} defaultValue={2} className="field mt-1" /></label>
                  </div>
                  <fieldset className="text-left"><legend className={label}>Will you attend?</legend>
                    <div className="mt-2 flex flex-wrap gap-3">{["Joyfully accept", "Regretfully decline"].map((o, i) => <label key={o} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#d9b9ac] px-4 has-checked:bg-wine has-checked:text-[#ffeec4]"><input type="radio" name="attending" value={o} defaultChecked={!i} className="accent-[#d9b9ac]" />{o}</label>)}</div></fieldset>
                  <fieldset className="text-left"><legend className={label}>Which functions will you join?</legend>
                    <div className="mt-2 flex flex-wrap gap-2">{events.map((e) => <label key={e.name} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#d9b9ac] px-4 text-[.95rem] has-checked:bg-wine has-checked:text-[#f2e6c4]"><input type="checkbox" name="functions" value={e.name} className="accent-[#d9b9ac]" />{e.name}</label>)}</div></fieldset>
                  <label className={label}>A blessing for the couple<textarea id="r-msg" name="message" rows={3} className="field mt-1" /></label>
                  {st.k === "err" && <p role="alert" className="rounded bg-[#8f1d35] px-4 py-3 text-left text-[#fff0dc]">{st.msg}</p>}
                  <button className="btn justify-self-center" disabled={st.k === "busy"}>{st.k === "busy" ? "Sending…" : "Send reply"}</button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
