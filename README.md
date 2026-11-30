# Saloni & Abhay wedding invitation

**Edit everything in `src/wedding.config.ts`**: names, dates, functions, venue, photos, RSVP number, web address.
The venue and RSVP sections appear by themselves once their details are filled in.

| To do | Command |
| --- | --- |
| See it as guests will (smooth) | `npm start` then open http://localhost:3417 |
| Preview while editing (slower, not for judging smoothness) | `npm run dev` then open http://localhost:3000 |
| Build the finished site | `npm run build` (creates `out/`) |

Upload the `out/` folder to any static host (Netlify Drop, Vercel, Cloudflare Pages). Serve it from the root of a domain, then set `siteUrl` to that address and build once more so WhatsApp previews work.

- **Personal links:** open `/share` on the site, paste guest names, send each person their own link (`?to=Name`).
- **Photos:** put them in `public/photos/` (about 1200px wide, JPG or WebP) and write `/photos/file.jpg` in the config.
- **Music:** generated in the browser. To use a recording you have rights to, put the MP3 in `public/` and set `music.src`.
- **Preview picture:** `public/og.jpg` (1200x630) is what WhatsApp shows.
- **Ornament pictures:** `public/art/` is rendered from the vector originals in `tools/`.
