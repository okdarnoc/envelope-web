# Envelope Address Line-Break Tool (web)

A self-contained, **client-side** web app that wraps a CSV address column to a
physical envelope width for **Microsoft Word mail merge** — without changing the
number of columns. Bilingual (English / 繁體中文), runs entirely in the browser
(your CSV is never uploaded). This is the web sibling of the `envelope_merge.py`
CLI in the parent folder; the Python tool is unchanged and independent.

## Files

| File | Purpose |
|---|---|
| `index.html` | UI + SEO (hreflang, JSON-LD, Open Graph) + bilingual use-case section |
| `styles.css` | light theme styling + `@font-face` for the bundled fonts (local first, CDN fallback) |
| `app.js` | all logic: CSV parse (BOM/UTF-16 aware), Canvas width measurement, wrapping, download, i18n (EN/繁中, emoji-labelled) |
| `img/` | use-case illustrations shown on the page (`usecase-envelopes.png`, `usecase-csv.png`, `usecase-privacy.png`) |
| `download-fonts.ps1` / `.sh` | fetch the open-source fonts into `./fonts` for true offline bundling |
| `_headers` | Cloudflare Pages caching + security headers (incl. Content-Security-Policy) |
| `robots.txt`, `sitemap.xml` | SEO |
| `.gitignore` | excludes `fonts/`, `.wrangler/`, and any `*.merged.csv` |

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

This site is live on Cloudflare Pages (project **`envelope-tool`**):

- Default URL: <https://envelope-tool.pages.dev>
- Custom domain: <https://envelope.techiteasy.online> (canonical/hreflang/SEO all point here)

No build step required (it's static). To redeploy from this folder:

```bash
npx wrangler pages deploy . --project-name envelope-tool --branch main
```

(Optional) run a `download-fonts` script first to bundle fonts for full offline use.

### Custom domain notes

The domain must be attached **on the Pages project** (Workers & Pages → `envelope-tool`
→ *Custom domains*), not just as a bare DNS record — a DNS record alone won't route to Pages.

If the custom domain returns a `403` with a "Just a moment…" interstitial
(`Cf-Mitigated: challenge`), that's a **zone security challenge**, not a Pages problem:
in the `techiteasy.online` zone, set **Security → Settings → Security Level** to Medium
(not "I'm Under Attack") and turn **Bot Fight Mode** off.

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
