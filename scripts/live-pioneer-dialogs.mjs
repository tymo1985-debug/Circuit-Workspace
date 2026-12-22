#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/live-pioneer-dialogs.mjs
 *
 * Аудит 09 U5, срез 5: в Школе пионеров нет системных окон браузера. Ввод —
 * общий prompt (место встречи: два вопроса подряд), сообщения — общее окно,
 * необратимое (удаление столбца, школы из корзины) — общий диалог с опасной кнопкой. Ответ на
 * диалог — со стороны теста (scripts/lib/cw-dialog.mjs).
 *
 *   node scripts/live-pioneer-dialogs.mjs   (playwright-core + Chromium)
 */
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { onCwDialog } from './lib/cw-dialog.mjs';
import { templateWindow } from './lib/template-window.mjs';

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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'ru-RU' });
const errors = [];
let native = 0;
const cw = [];
let cwAnswer = true;
let inputs = [];
let page;
await onCwDialog(ctx, async (d) => {
  cw.push(d);
  if (d.type === 'prompt' && cwAnswer) await page.fill('dialog.cw-dialog[open] input', inputs.shift() || '');
  return cwAnswer;
});
page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('dialog', (d) => { native++; d.dismiss(); });
const settle = (ms = 400) => page.waitForTimeout(ms);
const press = (sel) => page.evaluate((s) => document.querySelector(s).click(), sel);
const go = async (route) => { await page.evaluate((r) => { location.hash = r; }, route); await settle(700); };

await page.goto(BASE + '/pioneer-school/index.html', { waitUntil: 'load' });
await page.waitForFunction(() => !!window.CWDialog && typeof Dlg === 'object');
await settle(800);

console.log('\n1. Место встречи — два общих prompt подряд');
await go('anketa');
const places = () => page.locator('#locations-list .list-row').count();
const p0 = await places();
cw.length = 0; cwAnswer = false;
await press('#add-location-btn');
await settle(400);
ok('«Отмена» на первом вопросе — место не добавлено', cw.length === 1 && cw[0].type === 'prompt' && (await places()) === p0, JSON.stringify(cw));
cw.length = 0; cwAnswer = true; inputs = ['Зал U5', '12345'];
await press('#add-location-btn');
await settle(900);
ok('два вопроса — общий prompt', cw.length === 2 && cw.every((d) => d.type === 'prompt'), JSON.stringify(cw));
ok('место добавлено с номером', (await places()) === p0 + 1 && /Зал U5 \(12345\)/.test(await page.textContent('#locations-list')));

console.log('\n2. Сообщение — общее окно');
cw.length = 0;
await press('#save-anketa-btn');
await settle(700);
ok('«Анкета сохранена» — общее окно', cw.length === 1 && cw[0].type === 'alert', JSON.stringify(cw));

console.log('\n3. Удаление столбца — общий диалог с опасной кнопкой');
await go('students');
await page.evaluate(() => { document.getElementById('new-col-label').value = 'Столбец U5'; });
await press('#add-column-btn');
await settle(700);
const hasCol = () => page.evaluate(() => Students.getColumns().then((c) => c.some((x) => x.label === 'Столбец U5')));
ok('столбец добавлен', await hasCol());
const removeCol = () => page.evaluate(() => Students.getColumns().then((c) => {
  const key = c.find((x) => x.label === 'Столбец U5').key;
  document.querySelector('.col-remove[data-key="' + key + '"]').click();
}));
cw.length = 0; cwAnswer = false;
await removeCol();
await settle(400);
ok('спросил общий диалог', cw.length === 1 && cw[0].type === 'confirm', JSON.stringify(cw));
ok('«Отмена» — столбец на месте', await hasCol());
cw.length = 0; cwAnswer = true;
await removeCol();
await settle(700);
ok('«ОК» — столбец удалён', !(await hasCol()));
cw.length = 0;
await page.evaluate(() => { document.getElementById('new-col-label').value = ''; });
await press('#add-column-btn');
await settle(400);
ok('пустое название — сообщение общим окном', cw.length === 1 && cw[0].type === 'alert', JSON.stringify(cw));
await page.screenshot({ path: '/tmp/pioneer-dialog.png' });

console.log('\n4. Удалить школу навсегда — окно называет письма, письма удаляются (аудит 09, Ф5)');
const schoolId = await page.evaluate(async () => {
  const id = DB.currentSchool().id;
  await Schools.complete(id);
  await Schools.archive(id);
  await Schools.trash(id);
  await CWDocs.save({ templateId: 'sys.school.student.invitation', context: 'school.student.invitation', title: 'Письмо Ф5',
    lang: 'ru', format: 'letter', subject: '', body: 'Текст', pages: [], edited: false,
    ref: { module: 'pioneer-school', entity: 'student', id: 'f5-none' }, entityTitle: 'Ф5', data: { _school: id }, reason: 'manual' });
  return id;
});
const letterCount = () => page.evaluate((id) => CWDocs.listAll({ module: 'pioneer-school' }).then((r) => r.filter((x) => x.data && x.data._school === id).length), schoolId);
ok('письмо школы в архиве документов', (await letterCount()) === 1);
const clickPurge = () => page.evaluate(async (id) => {
  await openSchoolsModal();
  document.querySelector('[data-school-purge="' + id + '"]').click();
}, schoolId);
cw.length = 0; cwAnswer = false;
await clickPurge();
await settle(900);
ok('окно с числом писем и «нельзя отменить»', cw.length === 1 && cw[0].type === 'confirm' && /: 1\./.test(cw[0].message) && /нельзя отменить/.test(cw[0].message), JSON.stringify(cw));
ok('«Отмена» — школа и письмо на месте', (await letterCount()) === 1 && (await page.evaluate((id) => Schools.trashed().some((s) => s.id === id), schoolId)));
cw.length = 0; cwAnswer = true;
await clickPurge();
await settle(1200);
ok('«ОК» — школа и её письмо удалены', (await letterCount()) === 0 && !(await page.evaluate((id) => DB.schools().some((s) => s.id === id), schoolId)));

console.log('\n4а. Окно «Шаблон для всех»');
{
  const w = templateWindow(page);
  const paper = () => page.innerText('#doc-paper');
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  await page.evaluate(() => openLetterComposer({ id: 'live', values: { firstName: 'Анна', lastName: 'Пробная', congregation: 'Север' } }));
  await page.waitForSelector('#doc-template-btn');
  await w.open('#doc-template-btn');
  const lang = await w.lang();
  const seen = await w.preview();
  ok('предпросмотр — то же письмо, что под окном', norm(seen.text) === norm(await paper()) && /Анна/.test(seen.text) && !/[{}]/.test(seen.text), norm(seen.text).slice(0, 160));
  await page.screenshot({ path: '/tmp/pioneer-template-window.png' });
  await w.type(' ПРОБА-ВСЕМ');
  await w.save();
  await w.close();
  ok('письмо обновилось само', /ПРОБА-ВСЕМ/.test(await paper()));
  ok('в базе — переменные, а не имя', /\{\{student\./.test(await w.stored('sys.school.student.invitation', lang)));
  await page.click('#doc-edit-btn');
  await page.keyboard.type('РАЗОВО');
  await w.open('#doc-template-btn');
  await w.type(' ЕЩЁ');
  await w.save();
  cw.length = 0;
  await w.close();
  ok('разовая правка осталась, об этом сказано', /РАЗОВО/.test(await paper()) && !/ЕЩЁ/.test(await paper()) && cw.length === 1, JSON.stringify(cw));
  /* Оформление одного письма: PDF с настоящими начертаниями, печать, архив. */
  await page.evaluate(() => {
    const lines = [...document.querySelectorAll('#doc-paper [data-ed-line]')].filter((l) => l.innerText.trim());
    getSelection().selectAllChildren(lines[1]);
  });
  await page.click('#doc-paper [data-ed-act="b"]');
  await page.click('#doc-paper [data-ed-act="right"]');
  await page.screenshot({ path: '/tmp/pioneer-letter-format.png' });
  const one = await page.evaluate(async () => {
    const doc = currentComposerDoc();
    await PSPdf.ensure('letter');
    const pdf = PdfExport.buildLetterDoc(doc);
    return { body: doc.body, html: Letters.html(doc.body), fonts: pdf.getFontList().NotoSans };
  });
  ok('оформление письма: знаки в тексте, вид на листе', /^>> \*\*.+\*\*$/m.test(one.body) && /text-align:right"><strong>/.test(one.html), one.body.slice(0, 200));
  ok('оформление письма: в PDF — жирное начертание', one.fonts.join() === 'normal,bold', one.fonts.join());
  await page.evaluate(() => closeModal());

  /* Письма старейшинам: предпросмотр пакета и напоминание. */
  await page.evaluate(() => {
    const s = { id: 'live', values: { firstName: 'Анна', lastName: 'Пробная' } };
    window.liveGroup = { key: 'name:Север', name: 'Север', invitees: [s], entry: {}, deadline: '', record: null, students: [s] };
    Dispatch.pending = () => [s];
    return openDispatchPreview(window.liveGroup);
  });
  await w.open('#doc-template-btn');
  ok('письмо старейшинам: список пионеров в предпросмотре', norm((await w.preview()).text) === norm(await paper()) && /Пробная/.test(await paper()));
  await w.type(' ПРОБА-СТ');
  await w.save();
  await w.close();
  ok('письмо старейшинам обновилось', /ПРОБА-СТ/.test(await paper()));
  await page.evaluate(() => openDispatchReminder([window.liveGroup]));
  await page.setViewportSize({ width: 430, height: 900 });
  await w.open('#doc-template-btn');
  ok('430: окно не шире экрана', await w.fits());
  await page.screenshot({ path: '/tmp/pioneer-template-window-phone.png' });
  await w.type(' ПРОБА-НАП');
  await w.save();
  await w.close();
  ok('напоминание обновилось', /ПРОБА-НАП/.test(await page.innerText('#dispatch-remind-text-0')));
  await page.screenshot({ path: '/tmp/pioneer-composer-phone.png' });
  await page.evaluate(() => closeModal());
}

console.log('\n5. Без системных окон');
ok('системных alert/confirm/prompt не было', native === 0, native);
ok('ошибок на странице нет', errors.length === 0, errors.join(' | '));

await browser.close();
server.close();
console.log(failed ? '\n✗ Провалов: ' + failed : '\n✓ Школа пионеров: системных окон нет, общий диалог работает');
process.exit(failed ? 1 : 0);
