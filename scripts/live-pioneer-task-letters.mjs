#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/live-pioneer-task-letters.mjs
 *
 * Письма-задания Школы (1.36.0) в живом Chromium: кнопка «Загрузить
 * официальные тексты» (подтверждение → 18 заданий с практическими занятиями),
 * контакты преподавателей в классе, выбор подписывающего, «Письмо-задание
 * (PDF)» — файл скачивается, A4, кириллица и снимок в архиве выданных.
 *
 *   node scripts/live-pioneer-task-letters.mjs   (playwright-core + Chromium)
 */
import { onCwDialog } from './lib/cw-dialog.mjs';
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ico': 'image/x-icon',
};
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'ru-RU', serviceWorkers: 'block', acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
const dialogs = [];
page.on('pageerror', (e) => errors.push(String(e)));
await onCwDialog(page, ({ type, message }) => { dialogs.push({ type, message }); return true; });
await page.goto(BASE + '/pioneer-school/index.html#tasks', { waitUntil: 'load' });
await page.waitForSelector('#te-official', { timeout: 15000 });

console.log('\n1. Официальные тексты');
await page.click('#te-official');
await page.waitForFunction(() => /18/.test((document.querySelector('#task-status') || {}).textContent || ''), null, { timeout: 15000 });
ok('подтверждение спросили (18 заданий, напоминание о копии)', dialogs.some((d) => d.type === 'confirm' && /18/.test(d.message) && /копи/.test(d.message)));
const lib = await page.evaluate(async () => (await PSTasks.library()).map((t) => ({ p: t.practical, l: t.lesson, k: ((t.texts || {}).ru || {}).kind || '' })));
ok('18 заданий с занятием и уроком', lib.length === 18 && lib.every((t) => t.p >= 1 && t.p <= 4 && t.l));
ok('вид задания проставлен', lib[0].k === '1 (демонстрация)');
ok('поля «Вид», «Время», «Примечание» в редакторе', await page.locator('#te-kind').inputValue() !== '' && await page.locator('#te-time').count() === 1 && await page.locator('#te-note').count() === 1);

console.log('\n1a. Библиотека: полное название и PDF без класса (01.12.2026)');
await page.screenshot({ path: '/tmp/live-task-library.png', fullPage: false });
ok('название не обрезано многоточием', await page.evaluate(() => [...document.querySelectorAll('.ps-task-li span')].every((el) => el.scrollWidth <= el.clientWidth + 1 && getComputedStyle(el).textOverflow !== 'ellipsis')));
ok('кнопка PDF у каждого из 18 заданий', await page.locator('.ps-task-dl').count() === 18);
const [blankDl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('.ps-task-dl[data-no="5"]')]);
await blankDl.saveAs('/tmp/live-task-blank.pdf');
ok('пустое письмо: «Задание 05.pdf», без имени', /Задание 05\.pdf/.test(await page.locator('#task-status').textContent()));
ok('пустое письмо — PDF', fs.readFileSync('/tmp/live-task-blank.pdf').subarray(0, 5).toString() === '%PDF-');

console.log('\n2. Класс, контакты, участники');
await page.evaluate(async () => {
  const cls = await PSClasses.add('Класс 1');
  await PSClasses.update(cls.id, { teacherA: 'Иван Петров', teacherAEmail: 'ivan@example.com', teacherAPhone: '+420 600 000 000' });
  const a = await Students.save({ values: { lastName: 'Новак', firstName: 'Анна' }, status: 'willCome', gender: 'sister', classId: cls.id });
  const b = await Students.save({ values: { lastName: 'Новак', firstName: 'Мария' }, status: 'willCome', gender: 'sister', classId: cls.id });
  const all = PSTasks.setSlot(await PSTasks.assignments(), cls.id, 1, { people: [a.id, b.id], teacher: 'A' });
  await PSTasks.saveAssignments(all);
});
await page.goto(BASE + '/pioneer-school/index.html#textbooks', { waitUntil: 'load' });
await page.waitForSelector('.ps-cls-contacts', { state: 'attached', timeout: 15000 });
ok('карточка класса: контакты преподавателя А', await page.locator('input[data-key="teacherAEmail"]').inputValue() === 'ivan@example.com');
await page.goto(BASE + '/pioneer-school/index.html#tasks', { waitUntil: 'load' });
await page.waitForSelector('.td-letter', { state: 'attached', timeout: 15000 });
const signer = page.locator('.td-signer[data-no="1"]');
ok('подписывающий по умолчанию — преподаватель урока (А)', await signer.inputValue() === 'A');
ok('варианты: Я, А, Б', (await signer.locator('option').allTextContents()).length === 3);

console.log('\n3. Письмо-задание (PDF)');
await page.evaluate(() => { document.querySelector('.ps-task-slot').open = true; });
const [download] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('.td-letter[data-no="1"]')]);
const file = '/tmp/live-task-letter.pdf';
await download.saveAs(file);
const pdf = fs.readFileSync(file);
/* Имя с кириллицей headless-Chromium у blob-загрузки не отдаёт (suggestedFilename
   = «download», проверено и на голом jsPDF) — сверяем имя, которое дало приложение. */
ok('имя файла «Задание 01 — Новак Анна.pdf»', /Задание 01 — Новак Анна\.pdf/.test(await page.locator('#task-status').textContent()));
ok('PDF: A4, шрифт Noto Sans встроен', /MediaBox \[0 0 595\.2\d* 841\.8\d*\]/.test(pdf.toString('latin1')) && /NotoSans/.test(pdf.toString('latin1')), String(pdf.length));
await page.waitForTimeout(500);
const snap = await page.evaluate(async () => (await CWDocs.listAll({ module: 'pioneer-school' })).filter((d) => d.context === 'school.task.letter').map((d) => d.body));
ok('снимок в архиве выданных: участники, подпись, контакты', snap.length === 1 && /Новак Анна, Новак Мария/.test(snap[0]) && /Иван Петров/.test(snap[0]) && /ivan@example\.com/.test(snap[0]) && /\+420 600 000 000/.test(snap[0]));
const chip1 = () => page.locator('.ps-task-slot[data-no="1"] summary .ps-chip', { hasText: '✉' });
ok('отметка «выдано» у задания 1, раскрытое задание не свернулось', /выдано \d\d\.\d\d/.test(await chip1().textContent()) && await page.evaluate(() => document.querySelector('.ps-task-slot[data-no="1"]').open));
ok('у невыданного задания 2 отметки нет', await page.locator('.ps-task-slot[data-no="2"] summary .ps-chip', { hasText: '✉' }).count() === 0);

console.log('\n3a. «Поделиться» письмом (17.12.2026)');
ok('без Web Share кнопки нет', await page.locator('.td-share').count() === 0);
await page.evaluate(async () => {
  window.__shared = [];
  let first = true;
  navigator.canShare = (d) => !!(d && d.files && d.files.length);
  // первый вызов — как iOS, у которого жест истёк, пока собирался PDF
  navigator.share = async (d) => {
    if (first) { first = false; const e = new Error('gesture'); e.name = 'NotAllowedError'; throw e; }
    window.__shared.push({ name: d.files[0].name, type: d.files[0].type, size: d.files[0].size });
  };
  await renderTasks();
});
ok('кнопка «Поделиться» есть', await page.locator('.td-share[data-no="1"]').count() === 1);
const shareDialogs = dialogs.length;
await page.click('.td-share[data-no="1"]');
await page.waitForFunction(() => window.__shared.length === 1, null, { timeout: 20000 });
const shared = await page.evaluate(() => window.__shared[0]);
ok('после отказа жеста — окно «Письмо готово» и второе нажатие', dialogs.slice(shareDialogs).some((d) => d.type === 'confirm' && /Письмо готово/.test(d.message)));
ok('отправлен PDF письма', shared.type === 'application/pdf' && /Задание 01 — Новак Анна\.pdf/.test(shared.name) && shared.size > 10000, JSON.stringify(shared));
await page.waitForTimeout(500);
const reasons = await page.evaluate(async () => (await CWDocs.listAll({ module: 'pioneer-school' })).filter((d) => d.context === 'school.task.letter').map((d) => (d.reasons || [d.reason]).join(',')));
ok('учёт: то же письмо, причина «send» добавлена', reasons.length === 1 && /send/.test(reasons[0]) && /print/.test(reasons[0]), reasons.join(' | '));
ok('статус: письмо отправлено', /Письмо отправлено/.test(await page.locator('#task-status').textContent()));

await page.selectOption('.td-signer[data-no="1"]', 'me');
await page.waitForTimeout(400);
ok('выбор «Я» запоминается у места', await page.evaluate(async () => { const c = (await PSClasses.list())[0]; return PSTasks.slot(await PSTasks.assignments(), c.id, 1).signer; }) === 'me');

console.log('\n4. Все письма (ZIP)');
const zipDialogs = dialogs.length;
const [zipDl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#task-zip-all')]);
await zipDl.saveAs('/tmp/live-task-letters.zip');
const zip = fs.readFileSync('/tmp/live-task-letters.zip');
const zipText = zip.toString('utf8');
// у задания 1 подписывает «Я», а имени отправителя в тесте нет → задание не готово
const pdfs = (zipText.match(/\.pdf/g) || []).length;
ok('ZIP: 17 PDF (имя в локальном и центральном заголовке)', zip.subarray(0, 2).toString() === 'PK' && pdfs === 34, String(pdfs));
ok('ZIP: пустые письма по номерам', /Задание 02\.pdf/.test(zipText) && /Задание 18\.pdf/.test(zipText) && !/Задание 01/.test(zipText));
const ask = dialogs.slice(zipDialogs).find((d) => d.type === 'confirm');
ok('заранее перечислено неготовое задание 1', !!ask && /Задание 1:/.test(ask.message) && /отправител/.test(ask.message), ask && ask.message);
ok('статус: 17 писем', /17/.test(await page.locator('#task-status').textContent()));

console.log('\n5. Состав изменился после выдачи');
await page.evaluate(async () => {
  const c = (await PSClasses.list())[0];
  const all = await PSTasks.assignments();
  const slot = PSTasks.slot(all, c.id, 1);
  await PSTasks.saveAssignments(PSTasks.setSlot(all, c.id, 1, Object.assign({}, slot, { people: slot.people.slice(0, 1) })));
  await renderTasks();
});
ok('отметка предупреждает: состав изменился', /состав изменился/.test(await chip1().textContent()) && await chip1().evaluate((el) => el.classList.contains('ps-chip--warn')));

ok('ошибок на странице нет', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
server.close();
console.log(failed ? `\n✗ Провалов: ${failed}` : '\n✓ Письма-задания в браузере работают');
process.exit(failed ? 1 : 0);
