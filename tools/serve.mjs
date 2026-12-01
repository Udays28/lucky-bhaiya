// Serves the finished site from out/ with compression.  node tools/serve.mjs [port]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../out"), port = +(process.argv[2] ?? 3417);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".mp3": "audio/mpeg", ".m4a": "audio/mp4" };
const zipped = new Map();
http.createServer((req, res) => {
  let f;
  try { f = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch { res.writeHead(400).end(); return; }
  if (f !== root && !f.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) { res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found"); return; }
  const ext = path.extname(f), h = { "Content-Type": types[ext] ?? "application/octet-stream", "Cache-Control": f.includes(`${path.sep}_next${path.sep}`) ? "public, max-age=31536000, immutable" : "no-cache" };
  let body = fs.readFileSync(f);
  if (/html|javascript|css|json|svg|plain/.test(h["Content-Type"]) && /gzip/.test(req.headers["accept-encoding"] ?? "")) {
    const key = f + fs.statSync(f).mtimeMs; if (!zipped.has(key)) zipped.set(key, zlib.gzipSync(body)); body = zipped.get(key); h["Content-Encoding"] = "gzip"; h.Vary = "Accept-Encoding";
  }
  res.writeHead(200, h).end(body);
}).listen(port, () => console.log(`Invitation ready: http://localhost:${port}`));
