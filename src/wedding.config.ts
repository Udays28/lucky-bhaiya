/* ────────────────────────────────────────────────────────────────────────
   EVERYTHING THE FAMILY NEEDS TO EDIT IS IN THIS ONE FILE.

   1. Replace the sample values below with the real ones.
   2. Delete (or set enabled: false on) any function you are not hosting.
   3. Put photos in  public/photos/  and write their path, e.g. "/photos/groom.jpg".
      Leave a photo as "" and an illustrated artwork is shown instead.
   4. isDraft: true shows a "sample details" ribbon; keep it false for
      the real invitation.
   ──────────────────────────────────────────────────────────────────────── */

export type EventStyle = "ganesh" | "mehendi" | "haldi" | "sangeet" | "vivah" | "phere" | "reception";

export interface WeddingEvent {
  enabled: boolean;
  style: EventStyle;     // which visual world this event uses
  name: string;
  nameHi: string;
  start: string;         // date, e.g. "2027-01-23", or with a time "2027-01-23T10:30:00+05:30"
  timeText?: string;     // printed instead of a clock time, e.g. "Morning"
  venue?: string;        // leave out until decided; the card simply omits it
  address?: string;
  note?: string;
}

export const wedding = {
  isDraft: false,

  /** The auspicious line at the gate and on the downloaded invitation. */
  invocation: "॥ श्री महावीराय नमः ॥",

  bride: { name: "Saloni Jain", first: "Saloni", relation: "Daughter of", parents: "Prabhat Kumar Jain & Seema Jain", photo: "" },
  groom: { name: "Abhay Pal", first: "Abhay", relation: "Son of", parents: "Ramkishore Pal & Leela Pal", photo: "" },
  couplePhoto: "",

  opening: "With the blessings of our families",
  heading: "Two Souls, One Beautiful Journey",
  blessing: "With immense joy, we invite you to join us in celebrating the beginning of our beautiful journey together. Your presence and blessings will make our special day even more memorable.",
  closingLine: "Your Presence Is Our Greatest Gift",
  signOff: "With love and warm regards",
  families: "The Jain & Pal Families",

  /** The countdown runs to this moment (start of the wedding day until you add a time). */
  weddingDate: "2027-01-23T00:00:00+05:30",

  events: [
    { enabled: true, style: "haldi", name: "Haldi Ceremony", nameHi: "हल्दी", start: "2027-01-23", timeText: "Morning" },
    { enabled: true, style: "phere", name: "Phere", nameHi: "मंगल फेरे", start: "2027-01-23", timeText: "Afternoon" },
    { enabled: true, style: "reception", name: "Reception", nameHi: "स्वागत समारोह", start: "2027-01-23", timeText: "Evening" },
  ] as WeddingEvent[],

  /** The venue section appears once a name is filled in. */
  venue: {
    name: "Aamra Palace",
    address: "511, DPS Square, in front of UNI Homes, Bairagarh Chichli, Main Kolar Road, Bhopal, Madhya Pradesh",
    /** What Google Maps should search for: a precise name + city, or "lat,lng". */
    mapQuery: "Aamra Palace - Hotel & Wedding Destination, Banquets, Kolar Road, Bhopal",
    photos: [] as string[],
  },

  /** The RSVP section appears once one of these is filled in. */
  rsvp: {
    /** WhatsApp number that receives RSVPs: country code + number, digits only, e.g. "919876543210". */
    whatsapp: "",
    /** Or a Formspree / Google Apps Script URL. */
    endpoint: "",
    deadline: "",
  },

  music: {
    /** Leave "" for the built-in generated santoor and flute.
        Or put a licensed recording in public/ and write its path, e.g. "/music.mp3". */
    src: "/music.m4a",
  },

  /** Your final web address, no trailing slash. Needed for the WhatsApp preview image. */
  siteUrl: "https://lucky-bhaiya.onrender.com",
};

export const events = wedding.events.filter((e) => e.enabled);

const TZ = "Asia/Kolkata";
export const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(new Date(iso));
const hasTime = (iso: string) => iso.includes("T");
export const eventTime = (e: WeddingEvent) => e.timeText ?? (hasTime(e.start) ? fmtTime(e.start) : "");
export const hasVenue = () => Boolean(wedding.venue.name);
export const hasRsvp = () => Boolean(wedding.rsvp.whatsapp || wedding.rsvp.endpoint);
export const fmtTime = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ }).format(new Date(iso)).toUpperCase();
export const mapsDir = (q: string) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;
export const mapsEmbed = (q: string) => `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed`;
