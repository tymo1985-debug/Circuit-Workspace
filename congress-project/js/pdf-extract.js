// Конгрессы — извлечение глифов из PDF-программки (pdf.js, офлайн).
//
// Зачем не getTextContent(): в программках jw.org кириллица набрана шрифтами
// WtCy* с собственной кодировкой — ToUnicode и имена глифов подменены, а
// заглавные буквы получают коды 1…31 и старшие коды заново в каждом документе
// (подмножество шрифта). Поэтому буква определяется по контуру глифа: контур
// у одной и той же буквы одного шрифта одинаков в любом документе. Здесь —
// только сбор глифов с позициями и отпечатком контура; распознавание —
// js/pdf-program.js.
//
// pdf.js открывается с disableFontFace:true и isEvalSupported:false: тогда
// воркер присылает контуры глифов массивом команд (commonObjs
// «<шрифт>_path_<символ>»), а не функцией.

/* Отпечаток контура: две FNV-1a по округлённым координатам — 16 hex. */
function fnv(str, seed) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
export function pathHash(cmds) {
  if (!Array.isArray(cmds)) return "";
  let s = "";
  for (const c of cmds) {
    if (!c || c.cmd === "save" || c.cmd === "restore" || c.cmd === "transform" || c.cmd === "scale") continue;
    s += c.cmd[0] + (c.args || []).map(n => Math.round(+n)).join(",") + ";";
  }
  if (!s) return "empty";
  return fnv(s, 2166136261) + fnv(s, 0x9747b28c);
}

const mul = (a, b) => [
  a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
];

async function pageGlyphs(lib, page) {
  const O = lib.OPS;
  const ol = await page.getOperatorList();
  const out = [];
  const fonts = {};
  const pathCache = {};
  let ctm = [1, 0, 0, 1, 0, 0], stack = [];
  let tm = [1, 0, 0, 1, 0, 0], tlm = tm.slice();
  let font = null, size = 0, cs = 0, ws = 0, hs = 1, lead = 0;
  for (let i = 0; i < ol.fnArray.length; i++) {
    const f = ol.fnArray[i], a = ol.argsArray[i];
    if (f === O.save) { stack.push([ctm, font, size, cs, ws, hs, lead]); continue; }
    if (f === O.restore) { if (stack.length) [ctm, font, size, cs, ws, hs, lead] = stack.pop(); continue; }
    if (f === O.transform) { ctm = mul(ctm, a); continue; }
    if (f === O.beginText) { tm = [1, 0, 0, 1, 0, 0]; tlm = tm.slice(); continue; }
    if (f === O.setFont) {
      if (!fonts[a[0]]) {
        let fo = null;
        try { fo = page.commonObjs.get(a[0]); } catch (e) { fo = null; }
        fonts[a[0]] = { ref: a[0], loaded: fo ? fo.loadedName : a[0], name: String(fo && fo.name || a[0]).replace(/^[A-Z]{6}\+/, "") };
      }
      font = fonts[a[0]]; size = a[1]; continue;
    }
    if (f === O.setCharSpacing) { cs = a[0]; continue; }
    if (f === O.setWordSpacing) { ws = a[0]; continue; }
    if (f === O.setHScale) { hs = a[0] / 100; continue; }
    if (f === O.setLeading) { lead = a[0]; continue; }
    if (f === O.setTextMatrix) { tm = a.slice(); tlm = a.slice(); continue; }
    if (f === O.moveText) { tlm = mul(tlm, [1, 0, 0, 1, a[0], a[1]]); tm = tlm.slice(); continue; }
    if (f === O.setLeadingMoveText) { lead = -a[1]; tlm = mul(tlm, [1, 0, 0, 1, a[0], a[1]]); tm = tlm.slice(); continue; }
    if (f === O.nextLine) { tlm = mul(tlm, [1, 0, 0, 1, 0, -lead]); tm = tlm.slice(); continue; }
    if (f !== O.showText && f !== O.showSpacedText && f !== O.nextLineShowText && f !== O.nextLineSetSpacingShowText) continue;
    let arr = a[0];
    if (f === O.nextLineSetSpacingShowText) { ws = a[0]; cs = a[1]; arr = a[2]; }
    if (f === O.nextLineShowText || f === O.nextLineSetSpacingShowText) { tlm = mul(tlm, [1, 0, 0, 1, 0, -lead]); tm = tlm.slice(); }
    if (!Array.isArray(arr) || !font) continue;
    for (const g of arr) {
      if (typeof g === "number") { tm = mul(tm, [1, 0, 0, 1, -g / 1000 * size * hs, 0]); continue; }
      if (!g) continue;
      const m = mul(ctm, tm);
      const scale = Math.hypot(m[2], m[3]) || Math.abs(size);
      const key = font.loaded + "_path_" + g.fontChar;
      if (!(key in pathCache)) {
        let p = null;
        try { if (page.commonObjs.has(key)) p = page.commonObjs.get(key); } catch (e) { p = null; }
        pathCache[key] = pathHash(p);
      }
      const adv = (g.width / 1000 * size + cs + (g.originalCharCode === 32 ? ws : 0)) * hs;
      out.push({
        x: m[4], y: m[5], size: scale,
        w: Math.abs(g.width / 1000 * size * hs * (m[0] || 1)),
        font: font.name, code: g.originalCharCode, u: g.unicode || "", hash: pathCache[key],
      });
      tm = mul(tm, [1, 0, 0, 1, adv, 0]);
    }
  }
  return out;
}

/** data — Uint8Array/ArrayBuffer файла. Возвращает { pages: [{ num, glyphs }] }. */
export async function extractPdf(lib, data) {
  const task = lib.getDocument({
    data: data instanceof Uint8Array ? data : new Uint8Array(data),
    disableFontFace: true, isEvalSupported: false, fontExtraProperties: true, verbosity: 0,
  });
  const doc = await task.promise;
  try {
    const pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      pages.push({ num: n, glyphs: await pageGlyphs(lib, page) });
      page.cleanup();
    }
    return { pages };
  } finally {
    try { await doc.destroy(); } catch (e) { /* ignore */ }
  }
}
