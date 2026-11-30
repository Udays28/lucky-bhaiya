import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Figtree, Tiro_Devanagari_Hindi } from "next/font/google";
import { wedding, fmtDate } from "@/wedding.config";
import "./globals.css";

const display = Bodoni_Moda({ weight: ["400", "500"], style: ["normal", "italic"], subsets: ["latin"], variable: "--f-display" });
const sans = Figtree({ weight: ["300", "400", "500"], subsets: ["latin"], variable: "--f-sans" });
const tiro = Tiro_Devanagari_Hindi({ weight: "400", subsets: ["devanagari"], variable: "--f-tiro" });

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
    <html lang="en" className={`${display.variable} ${sans.variable} ${tiro.variable}`}>
      <body>{children}</body>
    </html>
  );
}
