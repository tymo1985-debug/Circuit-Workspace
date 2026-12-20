// Конгрессы — разбор PDF-программки jw.org в программу конгресса.
// Чистая логика без DOM: глифы (js/pdf-extract.js) → строки → программа →
// автопроверки. Проверяется scripts/check-congress-pdf-import.mjs.
import { GLYPHS } from "./pdf-glyphs.js";

/* Пробельные диакритики латинских шрифтов → комбинирующие. */
const SPACING_ACCENT = { "¨": "\u0308", "´": "\u0301", "`": "\u0300", "ˆ": "\u0302", "˜": "\u0303", "˘": "\u0306", "ˇ": "\u030C", "˚": "\u030A" };
export const UNKNOWN = "\uFFFD";
const isCombining = ch => /^[\u0300-\u036f]$/.test(ch);
export const isCyFont = f => /WtCy/i.test(f || "");
const isOrnament = f => /Ornament/i.test(f || "");
const isBold = f => /DemiBold|Bold|Heavy|Black/i.test(f || "");
const isItalic = f => /Italic|Oblique/i.test(f || "");

/* Глиф → символ. Кириллица WtCy* — только по отпечатку контура; незнакомый
   контур — UNKNOWN, а не догадка по коду. */
export function glyphChar(g, table) {
  const t = table || GLYPHS;
  if (isOrnament(g.font)) return "•";
  if (isCyFont(g.font)) return Object.prototype.hasOwnProperty.call(t, g.hash) ? t[g.hash] : UNKNOWN;
  const u = g.u || "";
  if (SPACING_ACCENT[u]) return SPACING_ACCENT[u];
  if (/^\s+$/.test(u)) return " ";
  return u.normalize("NFC");
}

/* Глифы страницы → строки. Диакритика стоит в PDF отдельным глифом над
   буквой («ї», «ü»): она прикрепляется к букве под ней по горизонтали. */
export function pageLines(page, table) {
  const all = (page.glyphs || []).map(g => ({ ...g, ch: glyphChar(g, table) })).filter(g => g.ch !== " " && g.ch !== "");
  const accents = all.filter(g => isCombining(g.ch));
  const base = all.filter(g => !isCombining(g.ch));
  base.sort((a, b) => b.y - a.y || a.x - b.x);
  const lines = [];
  for (const g of base) {
    let L = lines.find(l => Math.abs(l.y - g.y) <= Math.max(1.2, 0.2 * Math.min(l.size, g.size)));
    if (!L) { L = { page: page.num, y: g.y, size: g.size, glyphs: [] }; lines.push(L); }
    L.glyphs.push(g);
    if (g.size > L.size) L.size = g.size;
  }
  const orphan = [];
  for (const a of accents) {
    const cx = a.x + a.w / 2;
    let best = null, bd = Infinity;
    for (const L of lines) {
      const dy = a.y - L.y;
      if (dy < -0.2 * L.size || dy > 1.1 * L.size) continue;
      for (const g of L.glyphs) {
        const d = Math.abs(g.x + g.w / 2 - cx);
        if (d < bd && d <= Math.max(g.w, a.w) * 0.9 + 0.5) { bd = d; best = g; }
      }
    }
    if (best) best.accents = (best.accents || "") + a.ch; else orphan.push(a);
  }
  for (const L of lines) {
    L.glyphs.sort((a, b) => a.x - b.x);
    let text = "", segs = [], unknown = 0, prev = null;
    for (const g of L.glyphs) {
      if (prev) {
        const gap = g.x - (prev.x + prev.w);
        if (gap > 0.17 * Math.min(prev.size, g.size)) text += " ";
      }
      let ch = (g.ch + (g.accents || "")).normalize("NFC");
      if (g.ch === UNKNOWN) unknown++;
      const b = isBold(g.font), it = isItalic(g.font);
      const last = segs[segs.length - 1];
      const sp = text.length && text[text.length - 1] === " " ? " " : "";
      if (last && last.bold === b) last.t += sp + ch;
      else segs.push({ t: (last ? sp : "") + ch, bold: b, italic: it });
      text += ch;
      prev = g;
    }
    L.text = text;
    L.segs = segs.map(s => ({ ...s, t: s.t }));
    L.unknown = unknown;
    L.x = L.glyphs.length ? L.glyphs[0].x : 0;
    L.bold = L.glyphs.length > 0 && L.glyphs.every(g => isBold(g.font) || isOrnament(g.font));
    L.cy = L.glyphs.some(g => isCyFont(g.font));
    L.bullet = L.glyphs.length > 0 && isOrnament(L.glyphs[0].font);
  }
  for (const a of orphan) {
    lines.push({ page: page.num, y: a.y, size: a.size, x: a.x, glyphs: [a], text: UNKNOWN, segs: [{ t: UNKNOWN, bold: false }], unknown: 1, orphanAccent: true });
  }
  lines.sort((a, b) => b.y - a.y || a.x - b.x);
  return lines;
}

export function docLines(doc, table) {
  return (doc.pages || []).flatMap(p => pageLines(p, table));
}

// ── Код публикации, язык, тип ──────────────────────────────────────────────
// CA-brpgm27-U: CA-brpgm — районный с представителем филиала, CA-copgm — с
// районным надзирателем, CO-pgm — региональный (3 дня); 27 — год 2026/27;
// последняя буква — язык публикации.
export const LANG_CODES = { U: "ru", K: "uk", X: "de" };
export const KINDS = {
  "CA-brpgm": { kind: "ca-br", sessions: 2, days: 1 },
  "CA-copgm": { kind: "ca-co", sessions: 2, days: 1 },
  "CO-pgm": { kind: "co", sessions: 6, days: 3 },
};
const CODE_RE = /\b(C[AO]-[a-z]+?)(\d{2})-([A-Z]{1,3})\b/;
export function parseCode(text) {
  const m = CODE_RE.exec(String(text || ""));
  if (!m) return null;
  const yy = +m[2];
  // У районных — служебный год (27 = 2026/27), у региональных — календарный
  // (CO-pgm26 = 2026; проверено по jw.org 20.12.2026).
  return {
    code: m[0], series: m[1], lang: LANG_CODES[m[3]] || null, langLetter: m[3],
    year: /^CO-/.test(m[1]) ? "20" + String(yy).padStart(2, "0") : "20" + String(yy - 1).padStart(2, "0") + "/20" + String(yy).padStart(2, "0"),
    ...(KINDS[m[1]] || { kind: null, sessions: null, days: null }),
  };
}
/* Запасной способ — по набору букв. */
export function guessLang(text) {
  const s = String(text || "");
  if (/[іїєґІЇЄҐ]/.test(s)) return "uk";
  if (/[ыэъёЫЭЪЁ]/.test(s)) return "ru";
  if (/[а-яА-Я]/.test(s)) return null;
  if (/[äöüßÄÖÜ]|\b(und|der|die|das)\b/.test(s)) return "de";
  return null;
}

// ── Классы пунктов программы ───────────────────────────────────────────────
const RX = {
  music: /^(музика|музыка|musik)\.?$/i,
  song: /(пісня|песня|lied)\s*(№\s*)?(\d+)/i,
  prayer: /(молитв|gebet)/i,
  ann: /(оголошен|объявлен|bekanntmach)/i,
  series: /(серія промов|серия речей|vortragsreihe|симпозіум|симпозиум|symposium)/i,
  baptism: /(хрещенн|крещени|taufe)/i,
  publicTalk: /(публічна|публичная|öffentlicher vortrag)/i,
  watchtower: /(вартової башти|сторожевой башни|wachtturm)/i,
};
/* Значения справочника «Типы» для класса: синонимы на RU/UK/DE; первым — то,
   что уже есть в справочнике пользователя, иначе базовое значение модуля. */
export const TYPE_SYNONYMS = {
  music: ["Музика", "Музыка", "Musik"],
  songPrayer: ["Пісня і молитва", "Песня и молитва", "Lied und Gebet"],
  songAnn: ["Оголошення", "Объявления", "Bekanntmachungen"],
  series: ["Серія промов", "Серия речей", "Vortragsreihe", "Симпозиум", "Symposium"],
  talk: ["Промова", "Речь", "Доклад", "Vortrag"],
  item: ["Пункт програми", "Пункт программы", "Programmpunkt"],
  section: ["Раздел", "Розділ", "Abschnitt"],
};
export function resolveType(cls, directory) {
  const syn = TYPE_SYNONYMS[cls] || TYPE_SYNONYMS.item;
  const dir = (directory || []).map(x => String(x || "").trim()).filter(Boolean);
  for (const s of syn) {
    const hit = dir.find(d => d.toLowerCase() === s.toLowerCase());
    if (hit) return hit;
  }
  return syn[0];
}
export function classify(title, prefix, hasSubs) {
  const t = String(title || ""), p = String(prefix || "");
  if (RX.music.test(t.trim())) return "music";
  if (hasSubs || RX.series.test(p)) return "series";
  if (RX.song.test(t)) {
    if (RX.prayer.test(t)) return "songPrayer";
    if (RX.ann.test(t)) return "songAnn";
    return "song";
  }
  return "talk";
}
export function songNumbers(title) {
  const out = [];
  const re = /(пісня|песня|lied)\s*(№\s*)?(\d+)/gi;
  let m;
  while ((m = re.exec(String(title || "")))) out.push(+m[3]);
  return out;
}

// ── Разбор ─────────────────────────────────────────────────────────────────
const TIME_RE = /^(\d{1,2})[:.](\d{2})\s+(.*)$/;
const VERSE_RE = /\d+\s*:\s*\d+/;
const isUpperHeading = t => /\p{L}/u.test(t) && t === t.toUpperCase() && !/^\d/.test(t);
const stripQuotes = s => String(s || "").trim().replace(/^[„“"«‚‘']+|[“”"»‘’']+$/g, "").trim();
const joinText = (a, b) => (!a ? b : /[-‐]$/.test(a) && /^\p{Ll}/u.test(b) ? a + b : a + " " + b);
const minutes = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };

/* Жирный префикс после времени («Серия речей.», «Taufe:»). */
function boldPrefix(L, skip) {
  let pos = 0, out = "", started = false;
  for (const s of L.segs || []) {
    const t = s.t;
    for (let i = 0; i < t.length; i++, pos++) {
      if (pos < skip) continue;
      if (!started && t[i] === " ") continue;
      if (s.bold) { started = true; out += t[i]; } else return finishPrefix(out);
    }
  }
  return finishPrefix(out);
}
function finishPrefix(s) {
  s = s.trim();
  const m = /^(.*?[.:])(\s|$)/.exec(s);
  return m ? m[1].trim() : "";
}

/**
 * Документ (из extractPdf) → { meta, items, lines, checks }.
 * lines — все строки PDF со статусом: theme, verse, info, session, item,
 * cont, sub, code, skipped, unknown. Каждая строка либо распознана, либо
 * показана как unknown — молча ничего не теряется.
 */
export function parseProgram(doc, table) {
  const pages = (doc.pages || []).map(p => ({ num: p.num, lines: pageLines(p, table) }));
  const allText = pages.flatMap(p => p.lines.map(l => l.text)).join("\n");
  const code = parseCode(allText);
  const meta = { code, lang: code && code.lang || guessLang(allText), theme: "", verse: "", year: code ? code.year : "" };
  const lines = [];
  const add = (L, status, ref) => { L.status = status; if (ref != null) L.ref = ref; lines.push(L); };
  const hasTimes = p => p.lines.some(l => TIME_RE.test(l.text));
  const progIdx = pages.map((p, i) => (hasTimes(p) ? i : -1)).filter(i => i >= 0);
  const firstProg = progIdx.length ? progIdx[0] : pages.length, lastProg = progIdx.length ? progIdx[progIdx.length - 1] : -1;
  const items = [];
  let session = null, cur = null, sub = null, sessions = 0;

  pages.forEach((p, pi) => {
    if (pi < firstProg) {                                   // обложка
      const ls = p.lines.filter(l => !l.orphanAccent);
      const maxSize = Math.max(0, ...ls.map(l => l.size));
      let themeDone = false, verseDone = false;
      for (const L of p.lines) {
        if (L.unknown) { add(L, "unknown"); continue; }
        if (!themeDone && Math.abs(L.size - maxSize) < 0.5) { meta.theme = joinText(meta.theme, L.text); add(L, "theme"); continue; }
        themeDone = true;
        if (!verseDone && VERSE_RE.test(L.text)) { meta.verse = L.text.replace(/^\(|\)$/g, "").trim(); verseDone = true; add(L, "verse"); continue; }
        add(L, "info");
      }
      return;
    }
    if (pi > lastProg) {                                    // вопросы для повторения
      for (const L of p.lines) add(L, code && L.text.includes(code.code) ? "code" : "skipped");
      return;
    }
    for (const L of p.lines) {
      if (L.orphanAccent || (L.unknown && L.text.replace(/\uFFFD|\s/g, "") === "")) { add(L, "unknown"); continue; }
      const tm = TIME_RE.exec(L.text);
      if (!tm && isUpperHeading(L.text) && L.bold) {
        session = { title: L.text };
        sessions++;
        items.push({ kind: "section", title: L.text, line: lines.length });
        cur = sub = null;
        add(L, "session", items.length - 1);
        continue;
      }
      if (tm) {
        const time = String(+tm[1]) + ":" + tm[2];
        const skip = L.text.length - tm[3].length;
        cur = { kind: "item", time, title: tm[3].trim(), prefix: boldPrefix(L, skip), subs: [], session: sessions, unknown: L.unknown, line: lines.length };
        items.push(cur);
        sub = null;
        add(L, "item", items.length - 1);
        continue;
      }
      if (L.bullet && cur) {
        sub = { title: L.text.replace(/^•\s*/, "").trim(), x: L.x, unknown: L.unknown };
        cur.subs.push(sub);
        add(L, "sub", items.indexOf(cur));
        continue;
      }
      if (cur && sub && L.x > sub.x - 1) { sub.title = joinText(sub.title, L.text); sub.unknown += L.unknown; add(L, "cont", items.indexOf(cur)); continue; }
      if (cur && !sub) { cur.title = joinText(cur.title, L.text); cur.unknown += L.unknown; add(L, "cont", items.indexOf(cur)); continue; }
      add(L, "unknown");
    }
  });
  meta.theme = stripQuotes(meta.theme);
  meta.sessions = sessions;
  // Длительность — до следующего пункта той же сессии.
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.kind !== "item") continue;
    it.cls = classify(it.title, it.prefix, it.subs.length > 0);
    it.songs = songNumbers(it.title);
    const next = items.slice(i + 1).find(x => x.kind === "item");
    const a = minutes(it.time), b = next && next.session === it.session ? minutes(next.time) : null;
    it.duration = a != null && b != null && b > a ? String(b - a) : "";
  }
  return { meta, items, lines, checks: checkParsed(meta, items, lines) };
}

export const SONG_MIN = 1, SONG_MAX = 180;
/** Автопроверки разбора. level: err — нельзя импортировать молча, warn — внимание. */
export function checkParsed(meta, items, lines) {
  const out = [];
  const push = (level, key, params) => out.push({ level, key, params: params || {} });
  const timed = items.filter(i => i.kind === "item");
  if (!timed.length) push("err", "cong.pdf.chk.no_items");
  let prev = null;
  for (const it of timed) {
    const m = minutes(it.time);
    if (prev && m != null && prev.m != null && m <= prev.m) push("err", "cong.pdf.chk.time_order", { time: it.time, prev: prev.time });
    if (prev && prev.dur && m != null && prev.m + prev.dur > m) push("err", "cong.pdf.chk.time_overlap", { time: it.time, prev: prev.time });
    prev = { m, time: it.time, dur: +it.duration || 0 };
    if (!String(it.title || "").replace(/\uFFFD/g, "").trim()) push("err", "cong.pdf.chk.no_title", { time: it.time });
    if (it.unknown || it.subs.some(s => s.unknown)) push("err", "cong.pdf.chk.unknown_chars", { time: it.time });
    for (const n of it.songs || []) if (n < SONG_MIN || n > SONG_MAX) push("err", "cong.pdf.chk.song_range", { time: it.time, n, max: SONG_MAX });
  }
  const exp = meta.code && meta.code.sessions;
  if (!meta.code) push("warn", "cong.pdf.chk.no_code");
  else if (exp && meta.sessions !== exp) push("err", "cong.pdf.chk.sessions", { found: meta.sessions, expected: exp, days: meta.code.days });
  if (!meta.lang) push("warn", "cong.pdf.chk.no_lang");
  if (!meta.theme) push("warn", "cong.pdf.chk.no_theme");
  const unk = lines.filter(l => l.status === "unknown").length;
  if (unk) push("err", "cong.pdf.chk.unrecognized", { n: unk });
  return out;
}

// ── Поиск программок на jw.org (этап 3) ────────────────────────────────────
// Список публикаций jw.org отдаёт с CORS — его читаем; сами PDF сервер файлов
// чужим сайтам не отдаёт (проверено вживую 20.12.2026), поэтому приложение
// даёт ссылку, а скачанный файл выбирается обычным «Выбрать файл».
// Только районные конгрессы: региональный организует филиал (решение Алекса).
export const JW_API = "https://b.jw-cdn.org/apis/pub-media/GETPUBMEDIALINKS";
export const JW_SERIES = ["CA-brpgm", "CA-copgm"];
/* Языки jw.org. Распознаются (таблица контуров, LANG_CODES) пока RU/UK/DE —
   в окне поиска только они; en/pl — для полноты таблицы языков. */
export const LETTER_OF = { ru: "U", uk: "K", en: "E", pl: "P", de: "X" };
/* Коды служебных лет: текущий и следующий (сентябрь — начало года). */
export function serviceYearCodes(date) {
  const d = date || new Date();
  const y = d.getFullYear() % 100, sy = d.getMonth() >= 8 ? y + 1 : y;
  return [sy, sy + 1];
}
export const yearLabel = yy => "20" + String(yy - 1).padStart(2, "0") + "/" + String(yy).padStart(2, "0");
export const jwQueryUrl = (pub, L) => `${JW_API}?pub=${encodeURIComponent(pub)}&langwritten=${encodeURIComponent(L)}&output=json&fileformat=PDF&alllangs=0`;
export const jwFinderUrl = (pub, L) => `https://www.jw.org/finder?wtlocale=${encodeURIComponent(L)}&pub=${encodeURIComponent(pub)}`;
/* Основная программка из ответа jw.org: файл ровно «<код>_<язык>.pdf»;
   варианты для отдельных стран («…_s-Is_U.pdf») не берутся. */
export function pickMainPdf(json, pub, L) {
  const list = (json && json.files && json.files[L] && json.files[L].PDF) || [];
  const want = "/" + (pub + "_" + L + ".pdf").toLowerCase();
  const f = list.find(x => String(x && x.file && x.file.url || "").toLowerCase().endsWith(want));
  if (!f || !/^https:\/\//.test(f.file.url)) return null;
  return { title: String(f.title || pub), url: f.file.url, size: +f.filesize || 0, date: String(f.file.modifiedDatetime || f.modifiedDatetime || "").slice(0, 10) };
}
