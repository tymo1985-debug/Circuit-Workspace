#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/live-congress-dialogs.mjs
 *
 * Аудит 09 U5, срез 3: в Конгрессах нет системных окон браузера. Удаление
 * строки и серии — сразу и «Отменить» (та же строка на том же месте);
 * необратимое (конгресс) — общий диалог CWDialog. U4 — метка «Язык писем».
 * Ответ на диалог — со
 * стороны теста (scripts/lib/cw-dialog.mjs).
 *
 *   node scripts/live-congress-dialogs.mjs   (playwright-core + Chromium)
 */
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { onCwDialog } from './lib/cw-dialog.mjs';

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
await onCwDialog(ctx, (d) => { cw.push(d); return cwAnswer; });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('dialog', (d) => { native++; d.dismiss(); });
const settle = (ms = 400) => page.waitForTimeout(ms);

await page.goto(BASE + '/congress-project/index.html', { waitUntil: 'load' });
await page.waitForFunction(() => !!window.CWDialog && !!document.getElementById('newCongressBtn'));
await settle(800);

/* Список конгрессов и кнопки создания — в выпадашке панели выбора (U2). */
const openPicker = async () => { if (await page.locator('#mCongressMenu').isHidden()) await page.click('#mCongressBtn'); };


const shots = process.env.SHOTS_DIR;
const st = () => page.evaluate(async () => { const m = await import('/congress-project/js/state.js'); return JSON.parse(JSON.stringify({ c: m.store.st.congresses, s: m.S() })); });

console.log('\n1. Данные');
await openPicker();
await page.click('#newCongressBtn');
await page.fill('#newCongressName', 'Справочник live');
await page.selectOption('#newCongressMode', 'demo');
await page.click('#createCongressBtn');
await settle(600);
await page.evaluate(async () => {
  const m = await import('/congress-project/js/state.js');
  const r = await import('/congress-project/js/render.js');
  const c = m.A();
  const ts = c.tasks.filter((t) => t.type !== 'section' && !t.isSection);
  ts[0].participants = [{ name: 'Іван Петренко', congregation: 'Lodz-Ukrainski (9484)' }];
  ts[1].participants = [{ name: 'Ivan Petrenko', congregation: 'Łódź-Ukraiński (9484)' }];
  ts[2].participants = [{ name: 'Петро', congregation: 'lodz-ukrainski (9484)' }];
  const s = m.S();
  s.congregations = ['Lodz-Ukrainski (9484)', 'Łódź-Ukraiński (9484)', 'Group (Ukrainian) Neratovice'];
  s.speakerProfiles = [{ name: 'Ivan Petrenko', congregation: '', email: 'i@x', phone: '', whatsapp: '', notes: '' }];
  m.save(); r.renderLists(); r.render();
});
ok('данные заведены', (await st()).s.congregations.length === 3);

console.log('\n2. Список собраний');
await page.click('[data-screen="directory"]');
await page.click('#directoryBtn');
await settle(300);
ok('окно открыто списком', await page.locator('#dlListView').isVisible() && await page.locator('#dlTextView').isHidden());
const rowCount = () => page.locator('#dlRows .dl-row').count();
ok('строки показаны', (await rowCount()) >= 3, await rowCount());
await page.fill('#dlSearch', 'lodz');
await settle(150);
ok('поиск без диакритики: «lodz» → 2 строки', (await rowCount()) === 2, await rowCount());
ok('счётчик у Lodz: 2 задания', (await page.locator('#dlRows .dl-row', { hasText: 'Lodz-Ukrainski' }).innerText()).includes('2'));
if (shots) await page.screenshot({ path: shots + '/dl-desktop.png' });

console.log('\n3. Объединение во всех заданиях');
await page.locator('#dlRows .dl-row', { hasText: 'Lodz-Ukrainski' }).locator('[data-act="rename"]').click();
await page.fill('#dlRows .dl-edit', 'Łódź-Ukraiński (9484)');
await page.press('#dlRows .dl-edit', 'Enter');
await settle(500);
ok('вопрос «Объединить» задан', cw.length === 1 && /Объединить/.test(cw[0].message || cw[0].text || JSON.stringify(cw[0])), JSON.stringify(cw[0]));
let d = await st();
let congs = d.c[0].tasks.flatMap((t) => (t.participants || []).map((p) => p.congregation)).filter(Boolean);
ok('все 3 задания получили «Łódź…»', congs.length === 3 && congs.every((x) => x === 'Łódź-Ukraiński (9484)'), congs.join(' | '));
ok('в списке одна запись Łódź', d.s.congregations.filter((x) => /9484/.test(x)).length === 1, d.s.congregations.join(' | '));
ok('окно не закрылось, полоса «Отменить» с текстом', await page.locator('#listDialog').evaluate((e) => e.open) && await page.locator('#dlUndo').isVisible() && /: 2/.test(await page.locator('#dlUndoText').textContent()));
ok('таблица программы обновлена', (await page.locator('#tasksBody').innerText()).indexOf('Lodz-Ukrainski') < 0);
await page.click('#dlUndoBtn');
await settle(300);
d = await st();
congs = d.c[0].tasks.flatMap((t) => (t.participants || []).map((p) => p.congregation)).filter(Boolean);
ok('«Отменить» вернул прежние значения', congs.join('|') === 'Lodz-Ukrainski (9484)|Łódź-Ukraiński (9484)|lodz-ukrainski (9484)' && d.s.congregations.length === 3, congs.join('|'));

console.log('\n4. Удаление');
await page.fill('#dlSearch', '');
await page.click('#dlFilters [data-f="unused"]');
await settle(150);
const n = cw.length;
await page.locator('#dlRows .dl-row', { hasText: 'Neratovice' }).locator('[data-act="delete"]').click();
await settle(300);
ok('неиспользуемое удалено без вопроса', cw.length === n && !(await st()).s.congregations.includes('Group (Ukrainian) Neratovice'));
await page.click('#dlFilters [data-f="all"]');
await page.locator('#dlRows .dl-row', { hasText: 'Lodz-Ukrainski' }).locator('[data-act="delete"]').click();
await settle(300);
ok('используемое — с предупреждением', cw.length === n + 1);
d = await st();
ok('из списка убрано, в заданиях осталось', !d.s.congregations.includes('Lodz-Ukrainski (9484)') && JSON.stringify(d.c).includes('Lodz-Ukrainski (9484)'));
ok('осталось строкой «нет в списке»', (await page.locator('#dlRows .dl-row', { hasText: 'Lodz-Ukrainski' }).innerText()).length > 0);

console.log('\n5. Текстовый режим');
await page.click('#dlModeBtn');
ok('текстовый режим открыт', await page.locator('#dlTextView').isVisible());
await page.fill('#listEditor', 'Berlin-Ukrainisch (36194)\nŁódź-Ukraiński (9484)');
await page.click('#saveListBtn');
await settle(300);
ok('сохранение вернуло к списку', await page.locator('#dlListView').isVisible() && (await st()).s.congregations.length === 2);

console.log('\n6. Докладчики, типы/виды');
await page.click('#listDialog .modal-head button');
await page.click('#speakersBtn');
await settle(300);
ok('докладчики — тем же списком, «Контакты» видны', await page.locator('#openProfilesBtn').isVisible() && (await rowCount()) >= 3);
await page.locator('#dlRows .dl-row', { hasText: 'Ivan Petrenko' }).locator('[data-act="rename"]').click();
await page.fill('#dlRows .dl-edit', 'Іван Петренко');
await page.press('#dlRows .dl-edit', 'Enter');
await settle(400);
d = await st();
ok('докладчик объединён в задании и профиле', !JSON.stringify(d.c).includes('Ivan Petrenko') && d.s.speakerProfiles.length === 1 && d.s.speakerProfiles[0].name === 'Іван Петренко' && d.s.speakerProfiles[0].email === 'i@x');
await page.click('#listDialog .modal-head button');
await page.click('#typesBtn');
await settle(300);
ok('типы: переключатель «Тип / Интервью» виден', await page.locator('#dlTabs').isVisible());
await page.click('#dlTabs [data-mode="kinds"]');
await settle(200);
ok('переключение на виды', (await page.locator('#listTitle').textContent()) !== 'Тип');
await page.click('#listDialog .modal-head button');

console.log('\n7. Телефон');
await page.setViewportSize({ width: 430, height: 900 });
await page.click('#directoryBtn');
await settle(300);
const over = await page.evaluate(() => document.querySelector('#listDialog .modal').scrollWidth - document.querySelector('#listDialog .modal').clientWidth);
ok('на 430px без горизонтальной прокрутки', over <= 1, over);
if (shots) await page.screenshot({ path: shots + '/dl-phone.png' });
ok('ошибок на странице нет', errors.length === 0, errors.join(' | '));
ok('системных окон нет', native === 0);
await browser.close();
server.close();
console.log(failed ? '\n✗ провалов: ' + failed : '\n✓ Справочник списком: всё работает');
process.exit(failed ? 1 : 0);
