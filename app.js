/* Envelope address line-break tool — client-side, runs entirely in the browser.
   Mirrors the Python CLI: BOM/UTF-16 aware read, font-metric width measurement
   (via Canvas), comma-preferred wrapping, Vertical-Tab line breaks, UTF-8+BOM out. */

'use strict';

const VT = '\x0b';                 // Word "manual line break"
const PX_PER_CM = 96 / 2.54;       // CSS pixels per cm at 96 dpi
const PX_PER_PT = 96 / 72;         // CSS pixels per point

// ---------------------------------------------------------------- i18n
const I18N = {
  en: {
    title: '✉️ Envelope Address Line-Break Tool',
    subtitle: 'Auto-wrap a CSV address column to your envelope width for Microsoft Word mail merge — the number of columns never changes, and your file never leaves your browser.',
    step1: '1️⃣ Choose your CSV', dropHint: '📂 Drag & drop a CSV here, or click to browse',
    delimiter: 'Delimiter', column: 'Address column',
    step2: '2️⃣ Envelope & font', widthCm: 'Width (cm)', marginCm: 'Margin / side (cm)',
    font: 'Font', uploadFont: '⬆️ Upload a .ttf font…', noUpload: '(none uploaded)',
    ogLatin: 'Latin', ogTC: 'Traditional Chinese', ogUpload: 'Uploaded',
    sizePt: 'Size (pt)', bold: 'Bold', italic: 'Italic',
    step3: '3️⃣ Comma handling',
    preferComma: 'Prefer breaking at commas (recommended)',
    breakAtComma: 'New line after every comma',
    ignoreComma: 'Ignore commas (pure width)',
    preview: '👀 Preview', download: '⬇️ Download merged CSV',
    wordTip: 'In Word: connect to the downloaded CSV, put the «Address» field on its own line. The embedded breaks render automatically. Always run one test merge first.',
    ucTitle: '✨ What you can do with it',
    uc1Title: '📬 Bulk envelopes & labels',
    uc1Text: 'Print a whole address list on DL/C5 envelopes from Word mail merge — every line wraps to fit the envelope width instead of running off the edge.',
    uc2Title: '📊 One column in, merge-ready CSV out',
    uc2Text: 'Point it at your address column. It adds the line breaks inside that one column and keeps every other column exactly as it was — your merge template still works.',
    uc3Title: '🔒 100% private, in your browser',
    uc3Text: 'Your CSV is parsed and wrapped locally with JavaScript. Nothing is ever uploaded to a server — ideal for customer and member address lists.',
    aboutTitle: 'ℹ️ About this tool',
    stat: (r, w, enc) => `Rows: ${r}   ·   Widest line: ${w.toFixed(2)} cm   ·   Encoding: ${enc}`,
    chooseCol: 'Select the address column above to preview.',
    overflow: n => `⚠ ${n} line(s) contain a single word wider than the envelope and cannot be broken.`,
    fontMiss: f => `⚠ Font "${f}" did not load; measurement may be inaccurate. Try uploading the .ttf.`,
    loaded: f => `Loaded "${f}".`,
    rulerLabel: cm => `↓ visible width: ${cm} cm ↓`,
  },
  'zh-Hant': {
    title: '✉️ 信封地址自動換行工具',
    subtitle: '為 Microsoft Word 合併列印，將 CSV 地址欄位自動換行以配合信封闊度——欄位數目不變，檔案不會離開您的瀏覽器。',
    step1: '1️⃣ 選擇 CSV 檔案', dropHint: '📂 將 CSV 拖放到此，或按此選擇',
    delimiter: '分隔符號', column: '地址欄位',
    step2: '2️⃣ 信封與字型', widthCm: '闊度（厘米）', marginCm: '每邊邊距（厘米）',
    font: '字型', uploadFont: '⬆️ 上載 .ttf 字型…', noUpload: '（未上載）',
    ogLatin: '拉丁字母', ogTC: '繁體中文', ogUpload: '已上載',
    sizePt: '字級（pt）', bold: '粗體', italic: '斜體',
    step3: '3️⃣ 逗號處理',
    preferComma: '優先在逗號處換行（建議）',
    breakAtComma: '每個逗號後換行',
    ignoreComma: '忽略逗號（純按闊度）',
    preview: '👀 預覽', download: '⬇️ 下載合併後的 CSV',
    wordTip: '在 Word：連接下載的 CSV，將「地址」欄位獨立成行，嵌入的換行會自動顯示。請先試做一次合併列印。',
    ucTitle: '✨ 可以用來做甚麼',
    uc1Title: '📬 大量信封與標籤',
    uc1Text: '由 Word 合併列印整份地址清單到 DL／C5 信封——每行都會自動換行配合信封闊度，不會超出邊界。',
    uc2Title: '📊 輸入一欄，輸出可合併的 CSV',
    uc2Text: '只需選擇地址欄位，工具會在該欄位內加入換行，其他欄位原封不動——你的合併範本照常運作。',
    uc3Title: '🔒 100% 私隱，於瀏覽器內運行',
    uc3Text: '你的 CSV 完全在本機以 JavaScript 解析及換行，絕不會上載到伺服器——最適合客戶及會員地址清單。',
    aboutTitle: 'ℹ️ 關於此工具',
    stat: (r, w, enc) => `列數：${r}   ·   最闊行：${w.toFixed(2)} 厘米   ·   編碼：${enc}`,
    chooseCol: '請於上方選擇地址欄位以預覽。',
    overflow: n => `⚠ 有 ${n} 行包含單一字詞闊於信封，無法換行。`,
    fontMiss: f => `⚠ 字型「${f}」未能載入，量度可能不準確。可嘗試上載 .ttf。`,
    loaded: f => `已載入「${f}」。`,
    rulerLabel: cm => `↓可見闊度：${cm} 厘米↓`,
  },
};

let lang = 'en';

function applyLang() {
  const t = I18N[lang];
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    if (t[k] !== undefined && typeof t[k] === 'string') el.textContent = t[k];
  });
  document.querySelectorAll('[data-i18n-label]').forEach(el => {
    const k = el.getAttribute('data-i18n-label');
    if (t[k]) el.label = t[k];
  });
  const enBtn = document.getElementById('lang-en'), zhBtn = document.getElementById('lang-zh');
  enBtn.classList.toggle('active', lang === 'en');
  zhBtn.classList.toggle('active', lang === 'zh-Hant');
  enBtn.setAttribute('aria-pressed', lang === 'en');
  zhBtn.setAttribute('aria-pressed', lang === 'zh-Hant');
  document.querySelector('.seo-en').style.display = lang === 'en' ? '' : 'none';
  document.querySelector('.seo-zh').style.display = lang === 'zh-Hant' ? '' : 'none';
  render();
}

// ---------------------------------------------------------------- CSV
function decodeBytes(buf) {
  const b = new Uint8Array(buf);
  let enc = 'utf-8';
  if (b[0] === 0xFF && b[1] === 0xFE) enc = 'utf-16le';
  else if (b[0] === 0xFE && b[1] === 0xFF) enc = 'utf-16be';
  let text;
  try { text = new TextDecoder(enc).decode(buf); }
  catch { text = new TextDecoder('utf-8').decode(buf); enc = 'utf-8'; }
  return { text: text.replace(/\u0000/g, ''), enc };
}

function parseCSV(text, delim) {
  const rows = []; let field = '', row = [], inQ = false, i = 0;
  while (i < text.length) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i += 2; continue; } inQ = false; i++; continue; }
      field += c; i++; continue;
    }
    if (c === '"') { inQ = true; i++; continue; }
    if (c === delim) { row.push(field); field = ''; i++; continue; }
    if (c === '\r') { if (text[i + 1] === '\n') i++; row.push(field); field = ''; rows.push(row); row = []; i++; continue; }
    if (c === '\n') { row.push(field); field = ''; rows.push(row); row = []; i++; continue; }
    field += c; i++;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  // drop a trailing fully-empty row (from a final newline)
  if (rows.length && rows[rows.length - 1].every(c => c === '')) rows.pop();
  return rows;
}

function csvCell(v, delim) {
  v = v == null ? '' : String(v);
  if (v.includes('"') || v.includes(delim) || v.includes('\n') || v.includes('\r') || v.includes(VT))
    return '"' + v.replace(/"/g, '""') + '"';
  return v;
}

// ---------------------------------------------------------------- measure
const _canvas = document.createElement('canvas');
const _ctx = _canvas.getContext('2d');

function fontSpec(family, sizePt, bold, italic) {
  return `${italic ? 'italic ' : ''}${bold ? '700' : '400'} ${sizePt}pt "${family}"`;
}

function makeMeasurer(spec) {
  _ctx.font = spec;
  if ('fontKerning' in _ctx) _ctx.fontKerning = 'none'; // match Word's default (no kerning)
  return s => _ctx.measureText(s).width;
}

// ---------------------------------------------------------------- wrap
function normalize(text) {
  return text.replace(/[\x0b\r\n]/g, ' ').replace(/\s+/g, ' ').trim();
}

function wrapAddress(text, maxPx, measure, opts) {
  text = normalize(text);
  if (!text) return [''];

  if (opts.mode === 'break') {
    const out = [];
    text.split(',').map(s => s.trim()).filter(Boolean).forEach(chunk => {
      wrapAddress(chunk, maxPx, measure, { mode: 'ignore', fill: opts.fill }).forEach(l => out.push(l));
    });
    return out.length ? out : [''];
  }

  const preferComma = opts.mode === 'prefer';
  const words = text.split(' ');
  const lines = [];
  let cur = [], lastComma = -1;
  const join = ws => ws.join(' ');

  for (const word of words) {
    const trial = cur.concat([word]);
    if (cur.length && measure(join(trial)) > maxPx) {
      let broke = false;
      if (preferComma && lastComma >= 0 && lastComma < cur.length - 1) {
        const head = cur.slice(0, lastComma + 1);
        if (measure(join(head)) >= opts.fill * maxPx) {
          lines.push(join(head));
          cur = cur.slice(lastComma + 1);
          broke = true;
        }
      }
      if (!broke) { lines.push(join(cur)); cur = []; }
      lastComma = -1;
      for (let k = 0; k < cur.length; k++) if (cur[k].endsWith(',')) lastComma = k;
      cur.push(word);
    } else {
      cur.push(word);
    }
    if (cur.length && cur[cur.length - 1].endsWith(',')) lastComma = cur.length - 1;
  }
  if (cur.length) lines.push(join(cur));
  return lines.length ? lines : [''];
}

// ---------------------------------------------------------------- state + render
const state = { rows: [], header: [], enc: '', userFontName: null };
const $ = id => document.getElementById(id);

function currentOpts() {
  return {
    column: $('column').value,
    widthCm: parseFloat($('width').value) || 10.5,
    marginCm: parseFloat($('margin').value) || 0,
    family: $('font').value === '__user__' ? state.userFontName : $('font').value,
    sizePt: parseFloat($('size').value) || 12,
    bold: $('bold').checked,
    italic: $('italic').checked,
    mode: document.querySelector('input[name=comma]:checked').value,
    delim: $('delimiter').value === '\\t' ? '\t' : $('delimiter').value,
    fill: 0.6,
  };
}

async function render() {
  const t = I18N[lang];
  const o = currentOpts();
  const status = $('status'), warn = $('warn'), preview = $('preview');
  $('ruler-label').textContent = t.rulerLabel(o.widthCm);
  warn.hidden = true;

  const idx = parseInt(o.column, 10);
  if (!state.rows.length || o.column === '' || isNaN(idx) || !o.family) {
    status.textContent = t.chooseCol;
    preview.innerHTML = '';
    $('download').disabled = true;
    return;
  }

  // ensure the chosen font is actually loaded before measuring
  const spec = fontSpec(o.family, o.sizePt, o.bold, o.italic);
  let fontOk = true;
  try {
    const sample = state.rows.slice(0, 30).map(r => r[idx] || '').join(' ').slice(0, 400);
    await document.fonts.load(spec, sample || 'Ag');
    fontOk = document.fonts.check(spec, sample || 'Ag');
  } catch { fontOk = false; }

  const measure = makeMeasurer(spec);
  const maxPx = o.widthCm * PX_PER_CM - 2 * o.marginCm * PX_PER_CM;

  let widest = 0, overflow = 0;

  // build wrapped output for ALL rows (used for download) + preview for first 8
  state._out = state.rows.map(r => {
    const lines = wrapAddress(r[idx] || '', maxPx, measure, o);
    for (const ln of lines) {
      const w = measure(ln);
      if (w > widest) widest = w;
      if (w > maxPx && !ln.includes(' ')) overflow++;
    }
    return lines;
  });

  status.textContent = t.stat(state.rows.length, widest / PX_PER_CM, state.enc);
  if (!fontOk) { warn.hidden = false; warn.textContent = t.fontMiss(o.family); }
  else if (overflow) { warn.hidden = false; warn.textContent = t.overflow(overflow); }

  // visual preview at true cm width using the same font
  const widthCss = `${(o.widthCm - 2 * o.marginCm)}cm`;
  preview.style.width = widthCss;
  preview.style.fontFamily = `"${o.family}"`;
  preview.style.fontSize = `${o.sizePt}pt`;
  preview.style.fontWeight = o.bold ? '700' : '400';
  preview.style.fontStyle = o.italic ? 'italic' : 'normal';
  preview.innerHTML = state._out.slice(0, 8).map(lines =>
    `<div class="addr-block">` +
    lines.map(l => {
      const over = measure(l) > maxPx && !l.includes(' ');
      return `<div class="addr-line${over ? ' over' : ''}">${escapeHtml(l) || '&nbsp;'}</div>`;
    }).join('') + `</div>`
  ).join('');

  $('download').disabled = false;
}

function escapeHtml(s) {
  return s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

function download() {
  const o = currentOpts();
  const idx = parseInt(o.column, 10);
  const out = state._out || [];
  const lines = [state.header.map(c => csvCell(c, o.delim)).join(o.delim)];
  state.rows.forEach((r, i) => {
    const cells = state.header.map((col, ci) => {
      if (ci === idx) return csvCell(out[i].join(VT), o.delim);
      return csvCell(r[ci] || '', o.delim);
    });
    lines.push(cells.join(o.delim));
  });
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (state.filename || 'addresses').replace(/\.csv$/i, '') + '.merged.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

// ---------------------------------------------------------------- file handling
function loadFile(file) {
  state.filename = file.name;
  $('fileinfo').textContent = file.name;
  const reader = new FileReader();
  reader.onload = () => {
    const { text, enc } = decodeBytes(reader.result);
    state.enc = enc;
    const o = currentOpts();
    const grid = parseCSV(text, o.delim);
    if (!grid.length) return;
    state.header = grid[0];
    // keep rows as raw arrays so duplicate header names don't collapse columns
    state.rows = grid.slice(1);
    // populate column dropdown by index (auto-pick anything containing "address")
    const sel = $('column');
    sel.innerHTML = '';
    state.header.forEach((h, i) => {
      const opt = document.createElement('option');
      opt.value = String(i); opt.textContent = h; sel.appendChild(opt);
    });
    const guess = state.header.findIndex(h => /address|地址/i.test(h));
    sel.value = String(guess >= 0 ? guess : 0);
    sel.disabled = false;
    render();
  };
  reader.readAsArrayBuffer(file);
}

async function loadUserFont(file) {
  const buf = await file.arrayBuffer();
  const name = 'UserFont-' + file.name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9]/gi, '');
  const ff = new FontFace(name, buf);
  await ff.load();
  document.fonts.add(ff);
  state.userFontName = name;
  const opt = $('user-font-opt');
  opt.disabled = false;
  opt.textContent = file.name;
  opt.value = '__user__';
  $('font').value = '__user__';
  $('status').textContent = I18N[lang].loaded(file.name);
  render();
}

// ---------------------------------------------------------------- wiring
function init() {
  // language: ?lang= or browser
  const q = new URLSearchParams(location.search).get('lang');
  if (q && I18N[q]) lang = q;
  else if (/^zh/i.test(navigator.language) && /hant|hk|tw|mo/i.test(navigator.language)) lang = 'zh-Hant';
  applyLang();

  $('lang-en').onclick = () => { lang = 'en'; applyLang(); };
  $('lang-zh').onclick = () => { lang = 'zh-Hant'; applyLang(); };

  const drop = $('drop'), fileInput = $('file');
  drop.onclick = () => fileInput.click();
  drop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } };
  fileInput.onchange = e => e.target.files[0] && loadFile(e.target.files[0]);
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('drag'); }));
  drop.addEventListener('drop', e => e.dataTransfer.files[0] && loadFile(e.dataTransfer.files[0]));

  $('uploadfont').onclick = () => $('fontfile').click();
  $('fontfile').onchange = e => e.target.files[0] && loadUserFont(e.target.files[0]).catch(() => {
    $('status').textContent = 'Could not load that font file.';
  });

  ['column', 'width', 'margin', 'font', 'size', 'bold', 'italic', 'delimiter']
    .forEach(id => { $(id).oninput = render; $(id).onchange = render; });
  document.querySelectorAll('input[name=comma]').forEach(el => el.onchange = render);
  $('download').onclick = download;
}

document.addEventListener('DOMContentLoaded', init);
