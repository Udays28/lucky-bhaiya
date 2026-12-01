import type { Metadata, Viewport } from "next";
import { Amita, Great_Vibes, Marcellus, Rozha_One, Tiro_Devanagari_Sanskrit } from "next/font/google";
import { wedding, fmtDate } from "@/wedding.config";
import "./globals.css";

const display = Great_Vibes({ weight: "400", subsets: ["latin"], variable: "--f-display", adjustFontFallback: false });
const sans = Marcellus({ weight: "400", subsets: ["latin"], variable: "--f-sans", adjustFontFallback: false });
const mantra = Rozha_One({ weight: "400", subsets: ["devanagari"], variable: "--f-mantra", adjustFontFallback: false, preload: false });
const meaning = Tiro_Devanagari_Sanskrit({ weight: "400", subsets: ["devanagari"], variable: "--f-mean", adjustFontFallback: false, preload: false });
const tiro = Amita({ weight: ["400", "700"], subsets: ["devanagari"], variable: "--f-tiro", adjustFontFallback: false });

const title = `${wedding.bride.name} & ${wedding.groom.name} | Wedding Invitation`;
const description = `${wedding.heading}. Join us on ${fmtDate(wedding.weddingDate)}${wedding.venue.name ? ` at ${wedding.venue.name}` : ""}.`;

export const metadata: Metadata = {
  metadataBase: new URL(wedding.siteUrl),
  title,
  description,
  openGraph: { title, description, type: "website", locale: "en_IN", images: [{ url: "/og.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title, description, images: ["/og.jpg"] },
};
export const viewport: Viewport = { themeColor: "#f7e6df", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${tiro.variable} ${mantra.variable} ${meaning.variable}`}>
      <body>{children}</body>
    </html>
  );
}
