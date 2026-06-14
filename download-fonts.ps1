# Downloads the bundled open-source, metric-compatible fonts into ./fonts
# so the site works fully offline (no CDN dependency). Run once before deploy:
#   powershell -ExecutionPolicy Bypass -File download-fonts.ps1
# If any URL 404s, the site still works via the CDN fallback in styles.css.

$ErrorActionPreference = 'Continue'
$dir = Join-Path $PSScriptRoot 'fonts'
New-Item -ItemType Directory -Force -Path $dir | Out-Null

$base = 'https://cdn.jsdelivr.net/npm/@fontsource'
$map = @{
  'arimo-400.woff2'        = "$base/arimo/files/arimo-latin-400-normal.woff2"
  'arimo-700.woff2'        = "$base/arimo/files/arimo-latin-700-normal.woff2"
  'arimo-400i.woff2'       = "$base/arimo/files/arimo-latin-400-italic.woff2"
  'arimo-700i.woff2'       = "$base/arimo/files/arimo-latin-700-italic.woff2"
  'carlito-400.woff2'      = "$base/carlito/files/carlito-latin-400-normal.woff2"
  'carlito-700.woff2'      = "$base/carlito/files/carlito-latin-700-normal.woff2"
  'carlito-400i.woff2'     = "$base/carlito/files/carlito-latin-400-italic.woff2"
  'carlito-700i.woff2'     = "$base/carlito/files/carlito-latin-700-italic.woff2"
  'tinos-400.woff2'        = "$base/tinos/files/tinos-latin-400-normal.woff2"
  'tinos-700.woff2'        = "$base/tinos/files/tinos-latin-700-normal.woff2"
  'tinos-400i.woff2'       = "$base/tinos/files/tinos-latin-400-italic.woff2"
  'cousine-400.woff2'      = "$base/cousine/files/cousine-latin-400-normal.woff2"
  'notosanstc-400.woff2'   = "$base/noto-sans-tc/files/noto-sans-tc-chinese-traditional-400-normal.woff2"
  'notosanstc-700.woff2'   = "$base/noto-sans-tc/files/noto-sans-tc-chinese-traditional-700-normal.woff2"
  'notoseriftc-400.woff2'  = "$base/noto-serif-tc/files/noto-serif-tc-chinese-traditional-400-normal.woff2"
}

foreach ($name in $map.Keys) {
  $out = Join-Path $dir $name
  try {
    Invoke-WebRequest -Uri $map[$name] -OutFile $out -UseBasicParsing
    Write-Host "OK   $name"
  } catch {
    Write-Host "MISS $name  ($($map[$name]))  -- CDN fallback will be used"
  }
}
Write-Host "Done. Fonts in: $dir"
