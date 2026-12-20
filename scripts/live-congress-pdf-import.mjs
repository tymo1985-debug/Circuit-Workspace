#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/live-congress-pdf-import.mjs
 *
 * Конгрессы 4.60.0: импорт программы из PDF-программки вживую — pdf.js
 * догружается, окно сверки, автопроверки, замена программы с подтверждением,
 * перенос назначения, «Отменить». Образцы PDF в репозитории не хранятся
 * (публикации jw.org): папка задаётся CW_PDF_SAMPLES, в ней CA-copgm27_K.pdf,
 * CA-copgm27_X.pdf и CA-brpgm27_U.pdf. Нет папки — код 2 («не проверено», не успех).
 *
 *   CW_PDF_SAMPLES=/путь node scripts/live-congress-pdf-import.mjs
 */
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { onCwDialog } from './lib/cw-dialog.mjs';

const SAMPLES = process.env.CW_PDF_SAMPLES;
const pick = (re) => SAMPLES && fs.existsSync(SAMPLES) ? fs.readdirSync(SAMPLES).filter((f) => re.test(f)).map((f) => path.join(SAMPLES, f))[0] : null;
const PDF_K = pick(/copgm27[_-]K\.pdf$/i), PDF_X = pick(/copgm27[_-]X\.pdf$/i), PDF_U = pick(/brpgm27[_-]U\.pdf$/i);
if (!PDF_K || !PDF_X || !PDF_U) { console.log('ПРОПУЩЕНО: нет образцов (CW_PDF_SAMPLES с CA-copgm27_K.pdf, CA-copgm27_X.pdf, CA-brpgm27_U.pdf)'); process.exit(2); }

const ROOT = process.cwd();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const CHROME = process.env.CHROME_PATH || (() => {
  try {
    const dir = fs.readdirSync('/opt/pw-browsers').find((d) => /^chromium-\d+$/.test(d));
    if (dir) return ['chrome-linux64', 'chrome-linux'].map((sub) => path.join('/opt/pw-browsers', dir, sub, 'chrome')).find((p) => fs.existsSync(p));
  } catch (e) { /* нет сборки Playwright */ }
  return undefined;
})();

let failed = 0;
const ok = (label, cond, extra) => {
  if (cond) { console.log('  ✓ ' + label); return; }
  failed++;
  console.log('  ✗ ' + label + (extra === undefined ? '' : ' — ' + extra));
};
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'ru-RU' });
const errors = [], cw = [];
let cwAnswer = true;
await onCwDialog(ctx, (d) => { cw.push(d); return cwAnswer; });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
const settle = (ms = 400) => page.waitForTimeout(ms);
const tasks = () => page.evaluate(() => new Promise((r) => setTimeout(r, 700)).then(() => CWDB.state.get('congress-project')).then((rec) => JSON.parse(rec.payload).congresses.find((c) => c.name === 'PDF').tasks));
const congress = () => page.evaluate(() => CWDB.state.get('congress-project').then((rec) => JSON.parse(rec.payload).congresses.find((c) => c.name === 'PDF')));

await page.goto(BASE + '/congress-project/index.html', { waitUntil: 'load' });
await page.waitForFunction(() => !!window.CWDialog && !!document.getElementById('newCongressBtn'));
await settle(800);

console.log('\n1. Пустой конгресс ← UK-программка');
if (await page.locator('#mCongressMenu').isHidden()) await page.click('#mCongressBtn');
await page.click('#newCongressBtn');
await page.fill('#newCongressName', 'PDF');
await page.selectOption('#newCongressMode', 'blank');
await page.click('#createCongressBtn');
await settle(600);
ok('кнопка «Из PDF» видна', await page.locator('#importPdfBtn').isVisible());
await page.setInputFiles('#pdfImportInput', PDF_K);
await page.waitForSelector('#pdfImportDialog[open]', { timeout: 20000 }).catch(() => {});
ok('окно сверки открылось', await page.locator('#pdfImportDialog').evaluate((d) => d.open));
const facts = await page.locator('#pdfImportFacts').innerText();
ok('код, язык, тема распознаны', /CA-copgm27-K/.test(facts) && /UK/.test(facts) && /Щасливий той, хто покладається на Єгову/.test(facts) && /ПРИСЛІВ’Я 16:20/.test(facts), facts);
ok('автопроверки без замечаний', (await page.locator('#pdfImportChecks .issue.err, #pdfImportChecks .issue.warn').count()) === 0, await page.locator('#pdfImportChecks').innerText());
ok('нет нераспознанных строк', (await page.locator('.pdfimp-line--err').count()) === 0);
const review = await page.locator('#pdfImportReview').innerText();
ok('симпозиум с подпунктами в сверке', /Шунамітянка/.test(review) && /Даниїл, Хананія, Мисаїл та Азарія/.test(review));
await page.screenshot({ path: '/tmp/pdfimp-desktop.png' });
const startCw = cw.length;
await page.click('#pdfImportApplyBtn');
await settle(800);
ok('импорт в пустой конгресс — без подтверждения', cw.length === startCw, JSON.stringify(cw.slice(startCw)));
let tk = await tasks();
ok('строк программы 24 (2 раздела, 16 пунктов, 6 подпунктов)', tk.length === 24, tk.length);
const ser = tk.find((t) => t.time === '10:15');
ok('симпозиум: тип «Серія промов», 50 мин', ser && ser.type === 'Серія промов' && ser.duration === '50', JSON.stringify(ser && { type: ser.type, duration: ser.duration }));
ok('подпункт сразу за симпозиумом', tk[tk.indexOf(ser) + 1].title === 'Барак');
ok('раздел — section', tk[0].section === true && tk[0].title === 'РАНКОВА ПРОГРАМА');
let c = await congress();
ok('тема и стих записаны', c.theme === 'Щасливий той, хто покладається на Єгову' && c.themeVerse === 'ПРИСЛІВ’Я 16:20');

console.log('\n2. Назначение и замена DE-программкой');
await page.evaluate(() => {
  const tr = [...document.querySelectorAll('#tasksBody tr')].find((r) => r.innerText.includes('10:00'));
  tr.querySelector('.ed').click();
});
await settle(300);
await page.fill('#editParticipants .epart__name', 'Иван Петров');
await page.click('#saveEditBtn');
await settle(400);
await page.setInputFiles('#pdfImportInput', PDF_X);
await page.waitForSelector('#pdfImportDialog[open]', { timeout: 20000 }).catch(() => {});
ok('кнопка — «Заменить программу»', /Заменить/.test(await page.locator('#pdfImportApplyBtn').innerText()));
cwAnswer = false;
const n1 = cw.length;
await page.click('#pdfImportApplyBtn');
await settle(500);
ok('спросил подтверждение замены', cw.length === n1 + 1 && /заменена целиком/.test(cw[n1].message) && /перенесено.*: 1/.test(cw[n1].message), JSON.stringify(cw.slice(n1)));
ok('«Отмена» — программа прежняя', (await tasks()).length === 24);
cwAnswer = true;
await page.click('#pdfImportApplyBtn');
await settle(900);
tk = await tasks();
const t10 = tk.find((t) => t.time === '10:00');
ok('DE-программа на месте', /Warum sollten wir mit ganzem Herzen auf Jehova vertrauen\?/.test(t10 && t10.title), t10 && t10.title);
ok('назначение перенесено по времени', t10 && t10.participants[0].name === 'Иван Петров');
c = await congress();
ok('тема DE', c.theme === 'Glücklich ist, wer auf Jehova vertraut' && c.themeVerse === 'SPRÜCHE 16:20', c.theme + ' / ' + c.themeVerse);
ok('полоса «Отменить» показана', await page.locator('.cw-toast .cw-toast__action').isVisible());
await page.click('.cw-toast .cw-toast__action');
await settle(900);
tk = await tasks();
c = await congress();
ok('«Отменить» — UK-программа и тема вернулись', /Надійся/.test(tk.find((t) => t.time === '10:00').title) && c.theme === 'Щасливий той, хто покладається на Єгову');

console.log('\n2а. RU-программка (CA-brpgm27-U)');
await page.setInputFiles('#pdfImportInput', PDF_U);
await page.waitForSelector('#pdfImportDialog[open]', { timeout: 20000 }).catch(() => {});
await settle(300);
const factsU = await page.locator('#pdfImportFacts').innerText();
ok('RU: код, язык, тема', /CA-brpgm27-U/.test(factsU) && /RU/.test(factsU) && /Пусть Иегова будет для тебя самой большой радостью/.test(factsU), factsU);
ok('RU: без замечаний и нераспознанного', (await page.locator('#pdfImportChecks .issue.err, #pdfImportChecks .issue.warn').count()) === 0 && (await page.locator('.pdfimp-line--err').count()) === 0, await page.locator('#pdfImportChecks').innerText());
ok('RU: ы, ъ, ё в сверке', /Музыка/.test(await page.locator('#pdfImportReview').innerText()) && /объявления/.test(await page.locator('#pdfImportReview').innerText()) && /Сплочённая семья/.test(await page.locator('#pdfImportReview').innerText()));
await page.evaluate(() => document.getElementById('pdfImportDialog').close());

console.log('\n2б. Поиск на jw.org (ответы jw.org подменены, CSP — настоящая)');
const seen = [];
await ctx.route('https://b.jw-cdn.org/**', (route) => {
  const u = new URL(route.request().url());
  seen.push(u.searchParams.get('pub') + '-' + u.searchParams.get('langwritten'));
  if (u.searchParams.get('pub') === 'CA-brpgm27' && u.searchParams.get('langwritten') === 'U') {
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ files: { U: { PDF: [
      { title: 'Программа районного конгресса 2026/27 (с представителем филиала)', filesize: 62613, file: { url: 'https://cfp2.jw-cdn.org/a/45a1997/1/o/CA-brpgm27_U.pdf', modifiedDatetime: '2026-04-14 08:20:14' } },
      { title: 'Программа … - Израиль', filesize: 62879, file: { url: 'https://cfp2.jw-cdn.org/a/bcd09c4/1/o/CA-brpgm27_s-Is_U.pdf' } },
    ] } } }) });
  }
  return route.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*' }, body: '' });
});
await page.click('#importPdfBtn');
ok('меню «Из PDF»: файл и jw.org', await page.locator('#importPdfFileBtn').isVisible() && await page.locator('#importPdfJwBtn').isVisible());
await page.click('#importPdfJwBtn');
await page.selectOption('#jwLang', 'ru');
await page.locator('#jwResults .jw-row').first().waitFor({ timeout: 8000 }).catch(() => {});
const rowsJw = await page.locator('#jwResults .jw-row').count();
ok('найдена одна основная программка (без варианта страны)', rowsJw === 1 && /CA-brpgm27-U/.test(await page.locator('#jwResults').innerText()), rowsJw);
ok('ссылка ведёт на PDF jw.org в новой вкладке', (await page.locator('#jwResults a').getAttribute('href')) === 'https://cfp2.jw-cdn.org/a/45a1997/1/o/CA-brpgm27_U.pdf' && (await page.locator('#jwResults a').getAttribute('target')) === '_blank');
ok('запрошены только районные: 2 серии × 2 года', seen.filter((x) => x.endsWith('-U')).length === 4 && seen.every((x) => /^CA-(br|co)pgm\d\d-/.test(x)), seen.join());
ok('CSP пропустила запрос к b.jw-cdn.org', !errors.some((e) => /Content Security Policy/.test(e)), errors.join(' | '));
await page.screenshot({ path: '/tmp/jw-search.png' });
await ctx.setOffline(true);
await page.selectOption('#jwLang', 'uk');
await settle(500);
ok('без сети — сообщение, без запросов', /Нет сети/.test(await page.locator('#jwStatus').innerText()) && (await page.locator('#jwResults .jw-row').count()) === 0);
await ctx.setOffline(false);
await page.evaluate(() => document.getElementById('jwSearchDialog').close());

console.log('\n3. Мобильная ширина');
await page.setViewportSize({ width: 430, height: 900 });
await page.setInputFiles('#pdfImportInput', PDF_K);
await page.waitForSelector('#pdfImportDialog[open]', { timeout: 20000 }).catch(() => {});
await settle(300);
const overflow = await page.evaluate(() => { const d = document.querySelector('#pdfImportDialog .modal'); return d.scrollWidth - d.clientWidth; });
ok('окно сверки без горизонтальной прокрутки', overflow <= 1, overflow);
await page.screenshot({ path: '/tmp/pdfimp-430.png' });
await page.evaluate(() => document.getElementById('pdfImportDialog').close());

/* jw.org отвечает 400 на ещё не выпущенную программку — браузер сам пишет это
   в консоль; это ожидаемый ответ «такой публикации нет», не ошибка. */
const realErrors = errors.filter((e) => !/status of 400/.test(e));
ok('консоль без ошибок', realErrors.length === 0, realErrors.join(' | '));
await browser.close();
server.close();
console.log(failed ? `\nПРОВАЛ: ${failed}` : '\nOK');
process.exit(failed ? 1 : 0);
