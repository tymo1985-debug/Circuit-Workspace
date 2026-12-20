#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/check-congress-pdf-import.mjs
 *
 * Импорт программы из PDF (Конгрессы 4.60.0): разбор и автопроверки на
 * синтетических документах — глифы собираются из таблицы контуров
 * (js/pdf-glyphs.js), образцов PDF в репозитории нет. Стережёт:
 *   • таблица: ключ — 16 hex, значение — одна буква или U+0308;
 *   • кириллица только по контуру: незнакомый контур — «не распознано» и
 *     ошибка проверки, а не догадка; строка не теряется молча;
 *   • диакритика над буквой (ї, ü) прикрепляется к букве;
 *   • разбор: сессии, время, жирный префикс, песни, подпункты симпозиума,
 *     длительности, тема и стих с обложки, код публикации и язык;
 *   • автопроверки: порядок времени, номер песни, число сессий по типу.
 */
import { GLYPHS } from '../congress-project/js/pdf-glyphs.js';
import { parseProgram, pageLines, parseCode, resolveType, UNKNOWN, pickMainPdf, serviceYearCodes, yearLabel, jwQueryUrl, JW_SERIES } from '../congress-project/js/pdf-program.js';
import { pathHash } from '../congress-project/js/pdf-extract.js';

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('  ✗ ' + msg); } };

// 1. Таблица
const entries = Object.entries(GLYPHS);
ok(entries.length > 100, 'в таблице меньше 100 контуров');
ok(entries.every(([k, v]) => /^[0-9a-f]{16}$/.test(k) && typeof v === 'string' && [...v].length === 1), 'ключ не 16 hex или значение не одна буква');
ok(pathHash([{ cmd: 'moveTo', args: [1, 2] }]) === pathHash([{ cmd: 'save' }, { cmd: 'moveTo', args: [1.2, 2.4] }]), 'pathHash зависит от save/дробей');

// 2. Синтетический документ: буква → контур из таблицы.
const inv = {};
for (const [k, v] of entries) if (!(v in inv)) inv[v] = k;
const CY = 'WtCyKnollTextMediumMP1BEuw', CYB = 'WtCyKnollTextDemiBoldMP1BEuw', LAT = 'WtKnollTextMedium01', LATB = 'WtKnollTextDemiBold01';
const ACC = { 'ї': 'і', 'Ї': 'І', 'ё': 'е', 'Ё': 'Е', 'ü': 'u', 'ö': 'o', 'ä': 'a', 'Ü': 'U', 'Ö': 'O', 'Ä': 'A' };
function glyphsOf(text, x, y, size, font, out) {
  const cy = /WtCy/.test(font);
  for (const ch0 of text) {
    if (ch0 === ' ') { x += size * 0.3; continue; }
    const base = ACC[ch0] || ch0;
    const w = size * 0.5;
    if (cy) {
      const h = base === '�' ? 'ffffffffffffffff' : inv[base];
      if (!h) throw new Error('нет контура для «' + base + '»');
      out.push({ x, y, size, w, font, code: 1, u: '', hash: h });
      if (ACC[ch0]) out.push({ x: x + w * 0.2, y: y + size * 0.45, size, w: w * 0.6, font, code: 2, u: '', hash: inv['\u0308'] });
    } else {
      out.push({ x, y, size, w, font, code: base.charCodeAt(0), u: base, hash: '' });
      if (ACC[ch0]) out.push({ x: x + w * 0.2, y: y + size * 0.45, size, w: w * 0.6, font, code: 168, u: '¨', hash: '' });
    }
    x += w + 0.2;
  }
}
/* lines: [y, text, {bold, x, size, time, bullet}] */
function page(num, lines, lat) {
  const g = [];
  for (const [y, text, o = {}] of lines) {
    const size = o.size || 9, x = o.x || 40;
    const reg = lat ? LAT : CY, bold = lat ? LATB : CYB;
    let cx = x;
    if (o.time) { glyphsOf(o.time, cx, y, size, lat ? LAT : CY, g); cx = x + 34; }
    if (o.bullet) { g.push({ x: cx, y, size, w: 3, font: 'WtOnOrnamentMP1BEuw', code: 250, u: '˙', hash: '' }); cx += 10; }
    if (o.prefix) { glyphsOf(o.prefix, cx, y, size, bold, g); cx += [...o.prefix].length * (size * 0.5 + 0.2) + size * 0.3; }
    glyphsOf(text, cx, y, size, o.bold ? bold : reg, g);
  }
  return { num, glyphs: g };
}
const UK = {
  pages: [
    page(1, [[366, 'Щасливий той,', { bold: 1, size: 18 }], [344, 'хто покладається', { bold: 1, size: 18 }], [321, 'на Єгову', { bold: 1, size: 18 }], [303, 'ПРИСЛІВ’Я 16:20', { bold: 1, size: 8 }], [70, 'Районний конгрес Свідків Єгови', { bold: 1, size: 10 }]]),
    page(2, [
      [363, 'РАНКОВА ПРОГРАМА', { bold: 1, size: 10 }],
      [342, 'Музика', { time: '9:40' }],
      [321, 'Пісня № 31 і молитва', { time: '9:50' }],
      [301, '«Надійся на Єгову всім своїм серцем»', { time: '10:00' }],
      [280, 'Берімо приклад з тих,', { time: '10:15', prefix: 'Серія промов.' }],
      [268, 'хто покладався на Єгову', { x: 74 }],
      [254, 'Барак', { x: 75, bullet: 1 }],
      [237, 'Даниїл, Хананія, Мисаїл та Азарія', { x: 75, bullet: 1 }],
      [197, 'Пісня № 57 та оголошення', { time: '11:05' }],
      [100, 'Пісня № 29', { time: '12:05' }],
    ]),
    page(3, [
      [363, 'ПОПОЛУДНЕВА ПРОГРАМА', { bold: 1, size: 10 }],
      [342, 'Музика', { time: '13:20' }],
      [321, 'Пісня № 8 і молитва', { time: '13:30' }],
      [301, 'Кому можна довіряти?', { time: '13:35', prefix: 'Публічна біблійна промова.' }],
      [112, 'Пісня № 54 і молитва', { time: '16:00' }],
    ]),
    page(4, [[380, 'Ви почуєте відповіді на такі запитання:', { bold: 1 }]]),
  ],
};
// Код публикации набран латиницей.
glyphsOf('CA-copgm27-K', 40, 33, 7, 'MEPSNimbusSans', UK.pages[3].glyphs);

const r = parseProgram(UK);
ok(r.meta.theme === 'Щасливий той, хто покладається на Єгову', 'тема: ' + r.meta.theme);
ok(r.meta.verse === 'ПРИСЛІВ’Я 16:20', 'стих: ' + r.meta.verse);
ok(r.meta.code && r.meta.code.kind === 'ca-co' && r.meta.lang === 'uk' && r.meta.year === '2026/2027', 'код/язык/год');
ok(r.meta.sessions === 2, 'сессий ' + r.meta.sessions);
const it = r.items.filter(i => i.kind === 'item');
ok(it.length === 10, 'пунктов ' + it.length);
const ser = it.find(i => i.time === '10:15');
ok(ser && ser.cls === 'series' && ser.prefix === 'Серія промов.' && ser.subs.length === 2, 'симпозиум');
ok(ser && ser.title === 'Серія промов. Берімо приклад з тих, хто покладався на Єгову', 'продолжение строки: ' + (ser && ser.title));
ok(ser && ser.subs[1].title === 'Даниїл, Хананія, Мисаїл та Азарія', 'диакритика ї: ' + (ser && ser.subs[1].title));
ok(ser && ser.duration === '50', 'длительность симпозиума ' + (ser && ser.duration));
ok(it[0].cls === 'music' && it[1].cls === 'songPrayer' && it[1].songs[0] === 31, 'музыка/песня с молитвой');
ok(it.find(i => i.time === '11:05').cls === 'songAnn', 'песня с объявлениями');
ok(it.find(i => i.time === '12:05').duration === '', 'последний пункт сессии без длительности');
ok(it.find(i => i.time === '13:35').prefix === 'Публічна біблійна промова.', 'жирный префикс');
ok(r.checks.length === 0, 'лишние замечания: ' + JSON.stringify(r.checks));
ok(r.lines.every(l => l.status), 'строка без статуса');
ok(r.lines.filter(l => l.status === 'skipped').length >= 1 && r.lines.some(l => l.status === 'code'), 'страница вопросов');

// 3. Незнакомый контур → «не распознано», а не догадка.
const bad = JSON.parse(JSON.stringify(UK));
bad.pages[1].glyphs.find(g => g.y === 342 && g.x > 70).hash = '0123456789abcdef';
const rb = parseProgram(bad);
ok(rb.items.find(i => i.time === '9:40').title.includes(UNKNOWN), 'незнакомый контур не помечен');
ok(rb.checks.some(c => c.key === 'cong.pdf.chk.unknown_chars' && c.level === 'err'), 'нет ошибки о нераспознанных символах');
const lone = JSON.parse(JSON.stringify(UK));
lone.pages[1].glyphs.push({ x: 300, y: 330, size: 9, w: 4, font: CY, code: 5, u: '', hash: 'fedcba9876543210' });
ok(parseProgram(lone).lines.some(l => l.status === 'unknown'), 'нераспознанная строка потеряна молча');

// 4. Автопроверки.
const order = JSON.parse(JSON.stringify(UK));
order.pages[1].glyphs = order.pages[1].glyphs.filter(g => g.y !== 197);
glyphsOf('9:45', 40, 197, 9, CY, order.pages[1].glyphs);
glyphsOf('Пісня № 57 та оголошення', 74, 197, 9, CY, order.pages[1].glyphs);
ok(parseProgram(order).checks.some(c => c.key === 'cong.pdf.chk.time_order'), 'нарушение порядка времени не найдено');
const song = JSON.parse(JSON.stringify(UK));
song.pages[1].glyphs = song.pages[1].glyphs.filter(g => g.y !== 100);
glyphsOf('12:05', 40, 100, 9, CY, song.pages[1].glyphs);
glyphsOf('Пісня № 290', 74, 100, 9, CY, song.pages[1].glyphs);
ok(parseProgram(song).checks.some(c => c.key === 'cong.pdf.chk.song_range'), 'песня вне диапазона не найдена');
const one = JSON.parse(JSON.stringify(UK));
one.pages[2].glyphs = one.pages[2].glyphs.filter(g => g.y !== 363);
ok(parseProgram(one).checks.some(c => c.key === 'cong.pdf.chk.sessions'), 'неверное число сессий не найдено');

// 5. Немецкая программка: латиница как есть, умлаут отдельным глифом.
const DE = { pages: [
  page(1, [[366, '„Glücklich ist, wer', { bold: 1, size: 18 }], [344, 'auf Jehova vertraut“', { bold: 1, size: 18 }], [325, '(SPRÜCHE 16:20)', { bold: 1, size: 8 }]], true),
  page(2, [[363, 'VORMITTAG', { bold: 1, size: 10 }], [342, 'Musik', { time: '9:40' }], [321, 'Lied 31 und Gebet', { time: '9:50' }], [132, '„Dann wird dich dein Vater belohnen“', { time: '11:35', prefix: 'Taufe:' }]], true),
  page(3, [[363, 'NACHMITTAG', { bold: 1, size: 10 }], [301, 'Wem kann man wirklich vertrauen?', { time: '13:35', prefix: 'Öffentlicher Vortrag:' }]], true),
  page(4, [[33, 'CA-copgm27-X']], true),
] };
const rd = parseProgram(DE);
ok(rd.meta.theme === 'Glücklich ist, wer auf Jehova vertraut', 'DE тема: ' + rd.meta.theme);
ok(rd.meta.verse === 'SPRÜCHE 16:20', 'DE стих: ' + rd.meta.verse);
ok(rd.meta.lang === 'de' && rd.meta.sessions === 2, 'DE язык/сессии');
ok(rd.items.find(i => i.time === '13:35')?.prefix === 'Öffentlicher Vortrag:', 'DE префикс с умлаутом');
ok(rd.checks.length === 0, 'DE замечания: ' + JSON.stringify(rd.checks));

// 5а. Русские буквы, которых нет в украинском (образец U, 4.60.1).
const RU = { pages: [page(2, [[363, 'УТРО', { bold: 1, size: 10 }], [342, 'Музыка', { time: '9:40' }], [321, 'Песня № 37 и объявления', { time: '9:50' }], [301, '«Счастливы живущие в твоём доме!»', { time: '10:00' }]])] };
const rr = parseProgram(RU);
ok(rr.items.find(i => i.time === '9:50')?.cls === 'songAnn' && rr.items.find(i => i.time === '9:40')?.cls === 'music', 'RU: ы, ъ в классах пунктов');
ok(rr.lines.every(l => !l.unknown), 'RU: нераспознанные буквы ' + rr.lines.filter(l => l.unknown).map(l => l.text).join(' | '));

// 6. Справочник типов: значение пользователя важнее базового.
ok(resolveType('series', ['Симпозиум']) === 'Симпозиум' && resolveType('series', []) === 'Серія промов', 'resolveType');
ok(parseCode('x CO-pgm27-U y')?.days === 3 && parseCode('CA-brpgm27-U').lang === 'ru', 'parseCode');
ok(parseCode('CO-pgm26-K').year === '2026' && parseCode('CA-copgm27-K').year === '2026/2027', 'год: региональный — календарный, районный — служебный');

// 7. Поиск на jw.org (4.61.0): только районные, только основная программка.
ok(JW_SERIES.join() === 'CA-brpgm,CA-copgm', 'в поиске только районные конгрессы');
ok(serviceYearCodes(new Date(2026, 11, 20)).join() === '27,28' && serviceYearCodes(new Date(2026, 7, 31)).join() === '26,27', 'служебный год: сентябрь — начало');
ok(yearLabel(27) === '2026/27', 'yearLabel');
ok(jwQueryUrl('CA-brpgm27', 'U').startsWith('https://b.jw-cdn.org/apis/pub-media/GETPUBMEDIALINKS?pub=CA-brpgm27&langwritten=U&'), 'адрес запроса — тот, что разрешён в CSP');
const jw = { files: { U: { PDF: [
  { title: 'Вариант', filesize: 1, file: { url: 'https://cfp2.jw-cdn.org/a/x/1/o/CA-brpgm27_s-Is_U.pdf' } },
  { title: 'Основная', filesize: 62613, file: { url: 'https://cfp2.jw-cdn.org/a/y/1/o/CA-brpgm27_U.pdf', modifiedDatetime: '2026-04-14 08:20:14' } },
] } } };
const main = pickMainPdf(jw, 'CA-brpgm27', 'U');
ok(main && main.title === 'Основная' && main.date === '2026-04-14', 'pickMainPdf берёт основную, не вариант страны');
ok(pickMainPdf({ files: { U: { PDF: [jw.files.U.PDF[0]] } } }, 'CA-brpgm27', 'U') === null && pickMainPdf(null, 'x', 'U') === null, 'только вариант / пустой ответ — ничего');
ok(pickMainPdf({ files: { U: { PDF: [{ title: 'x', file: { url: 'javascript:alert(1)//CA-brpgm27_U.pdf' } }] } } }, 'CA-brpgm27', 'U') === null, 'ссылка не https — отбрасывается');
ok(pageLines({ num: 1, glyphs: [] }).length === 0, 'пустая страница');

if (fails) { console.log(`ПРОВАЛ: ${fails}`); process.exit(1); }
console.log('Импорт программы из PDF: OK');
