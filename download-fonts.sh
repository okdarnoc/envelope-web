#!/usr/bin/env bash
# Downloads the bundled open-source, metric-compatible fonts into ./fonts so the
# site works fully offline. Run once before deploy:  bash download-fonts.sh
# If any URL 404s, the site still works via the CDN fallback in styles.css.
set -u
dir="$(cd "$(dirname "$0")" && pwd)/fonts"
mkdir -p "$dir"
base="https://cdn.jsdelivr.net/npm/@fontsource"

fetch() { # name url
  if curl -fsSL "$2" -o "$dir/$1"; then echo "OK   $1"; else echo "MISS $1 ($2) -- CDN fallback"; fi
}

fetch arimo-400.woff2       "$base/arimo/files/arimo-latin-400-normal.woff2"
fetch arimo-700.woff2       "$base/arimo/files/arimo-latin-700-normal.woff2"
fetch arimo-400i.woff2      "$base/arimo/files/arimo-latin-400-italic.woff2"
fetch arimo-700i.woff2      "$base/arimo/files/arimo-latin-700-italic.woff2"
fetch carlito-400.woff2     "$base/carlito/files/carlito-latin-400-normal.woff2"
fetch carlito-700.woff2     "$base/carlito/files/carlito-latin-700-normal.woff2"
fetch carlito-400i.woff2    "$base/carlito/files/carlito-latin-400-italic.woff2"
fetch carlito-700i.woff2    "$base/carlito/files/carlito-latin-700-italic.woff2"
fetch tinos-400.woff2       "$base/tinos/files/tinos-latin-400-normal.woff2"
fetch tinos-700.woff2       "$base/tinos/files/tinos-latin-700-normal.woff2"
fetch tinos-400i.woff2      "$base/tinos/files/tinos-latin-400-italic.woff2"
fetch cousine-400.woff2     "$base/cousine/files/cousine-latin-400-normal.woff2"
fetch notosanstc-400.woff2  "$base/noto-sans-tc/files/noto-sans-tc-chinese-traditional-400-normal.woff2"
fetch notosanstc-700.woff2  "$base/noto-sans-tc/files/noto-sans-tc-chinese-traditional-700-normal.woff2"
fetch notoseriftc-400.woff2 "$base/noto-serif-tc/files/noto-serif-tc-chinese-traditional-400-normal.woff2"
echo "Done. Fonts in: $dir"
