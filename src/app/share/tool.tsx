"use client";
import { useState } from "react";
import { inviteLink, whatsappShare } from "@/lib/invite";

/** For the family: paste guest names, get one personal link per guest. */
export default function ShareTool() {
  const [names, setNames] = useState(""), [copied, setCopied] = useState("");
  const list = names.split("\n").map((n) => n.trim()).filter(Boolean);
  return (
    <div className="mx-auto min-h-[100svh] max-w-2xl px-5 py-14">
      <h1 className="display text-[3rem] text-wine">Personal invitation links</h1>
      <p className="mt-3">Write one guest or family name per line. Each guest sees their own name on the invitation.</p>
      <label className="mt-8 block">Guest names<textarea id="names" rows={6} className="field mt-2" value={names} onChange={(e) => setNames(e.target.value)} placeholder={"Sharma Parivar\nRahul and Neha"} /></label>
      <ul className="mt-8 grid gap-3">
        {list.map((n, i) => (
          <li key={i} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3cbc0] pb-3"><span className="min-w-0 flex-1 text-[1.15rem] break-words">{n}</span>
            <button className="btn quiet text-wine" onClick={() => navigator.clipboard.writeText(inviteLink(n)).then(() => setCopied(n), () => setCopied(""))}>{copied === n ? "Copied" : "Copy link"}</button>
            <a className="btn" href={whatsappShare(n)} target="_blank" rel="noreferrer">WhatsApp</a></li>
        ))}
      </ul>
    </div>
  );
}
