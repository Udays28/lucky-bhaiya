import type { NextConfig } from "next";
const config: NextConfig = {
  output: "export", // plain static files in /out: host anywhere (Netlify, Vercel, GitHub Pages…)
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: { root: __dirname },
  devIndicators: false,
};
export default config;
