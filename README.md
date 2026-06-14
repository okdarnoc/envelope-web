# Envelope Address Line-Break Tool (web)

A self-contained, **client-side** web app that wraps a CSV address column to a
physical envelope width for **Microsoft Word mail merge** — without changing the
number of columns. Bilingual (English / 繁體中文), runs entirely in the browser
(your CSV is never uploaded). This is the web sibling of the `envelope_merge.py`
CLI in the parent folder; the Python tool is unchanged and independent.

## Files

| File | Purpose |
|---|---|
| `index.html` | UI + SEO (hreflang, JSON-LD, Open Graph) |
| `styles.css` | styling + `@font-face` for the bundled fonts (local first, CDN fallback) |
| `app.js` | all logic: CSV parse (BOM/UTF-16 aware), Canvas width measurement, wrapping, download |
| `download-fonts.ps1` / `.sh` | fetch the open-source fonts into `./fonts` for true offline bundling |
| `_headers` | Cloudflare Pages caching + security headers |
| `robots.txt`, `sitemap.xml` | SEO |

## How it works

- **Width** is measured with the browser's Canvas `measureText()` using the chosen
  font + point size (kerning off, to match Word). `10.5 cm → 396.85 px` at 96 dpi.
- **Line breaks** are embedded as the **Vertical Tab** (`\x0b`) character — Word's
  "manual line break" — so they survive mail merge and don't break CSV parsing.
- Output is written **UTF-8 with a BOM**, RFC-4180 quoted, so Word/Excel detect it.
- **Commas**: by default it *prefers* breaking after a comma (natural address
  seams) when a line wraps, but never forces it on `City, ST ZIP` style internal
  commas. Modes: prefer / break-after-every-comma / ignore.

## Fonts

Bundled metric-compatible clones (so wrapping matches the real Office font):

| Choose | ≈ Word font | Script |
|---|---|---|
| Arimo | Arial / Helvetica | Latin |
| Carlito | Calibri | Latin |
| Tinos | Times New Roman | Latin |
| Cousine | Courier New | Latin |
| Noto Sans TC / Serif TC | (黑體 / 明體) | Traditional Chinese |

Plus **Upload a .ttf** for an exact font (e.g. the real Arial, or any CJK font).

`styles.css` references `./fonts/*.woff2` first and falls back to the jsDelivr
Fontsource CDN, so it **works out of the box**. To bundle the fonts for full
offline use, run once before deploying:

```powershell
powershell -ExecutionPolicy Bypass -File download-fonts.ps1   # Windows
```
```bash
bash download-fonts.sh                                         # macOS/Linux
```

## Deploy to Cloudflare Pages

1. Replace `envelope.example.com` with your real domain in `index.html`,
   `robots.txt`, and `sitemap.xml` (for correct canonical/hreflang/SEO).
2. (Optional) run a `download-fonts` script to bundle fonts.
3. Deploy this `web/` folder. Either:
   - **Dashboard:** Cloudflare → Pages → *Create* → *Direct Upload* → drag this folder.
   - **Wrangler:** `npx wrangler pages deploy web --project-name envelope-tool`
   No build step required (it's static).

## Test locally

```bash
cd web
python -m http.server 8000
# open http://localhost:8000
```
(Use a server, not `file://`, so font loading and TextDecoder behave correctly.)

## Note

Always run **one test mail merge** in your target Word version before a bulk run —
the Vertical-Tab break is the community-proven method but rendering can vary by
Word build.
