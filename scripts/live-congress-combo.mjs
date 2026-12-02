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
const st = () => page.evaluate(async () => { const m = await import('/congress-project/js/state.js'); return JSON.parse(JSON.stringify({ c: m.A(), s: m.S() })); });
const opts = () => page.locator('.cw-combo:not([hidden]) .cw-combo__opt');

console.log('\n1. Данные');
await openPicker();
await page.click('#newCongressBtn');
await page.fill('#newCongressName', 'Combo live');
await page.selectOption('#newCongressMode', 'demo');
await page.click('#createCongressBtn');
await settle(600);
await page.evaluate(async () => {
  const m = await import('/congress-project/js/state.js');
  const r = await import('/congress-project/js/render.js');
  const t = m.A().tasks.find((x) => !x.isSection && x.type !== 'section');
  t.participants = [{ name: '', congregation: '', phone: '' }, { name: '', congregation: '', phone: '' }];
  const s = m.S();
  s.speakers = ['Петренко Іван', 'Сергій Петров', 'Anna'];
  s.congregations = ['Łódź-Ukraiński (9484)', 'Wien-Ukrainisch (35600)'];
  s.speakerProfiles = [{ name: 'Петренко Іван', congregation: 'Łódź-Ukraiński (9484)', email: '', phone: '', whatsapp: '', notes: '' }];
  m.save(); r.render();
});
await page.evaluate(() => document.querySelector('#tasksBody .ed').click());
await settle(400);
ok('окно задания открыто', await page.locator('#editDialog').evaluate((e) => e.open));
ok('datalist больше нет у полей', (await page.locator('#editDialog input[list="speakerDatalist"], #editDialog input[list="typeDatalist"]').count()) === 0);

console.log('\n2. Докладчик');
const name0 = page.locator('#editParticipants .epart__name').first();
const cong0 = page.locator('#editParticipants .epart__cong').first();
await name0.click();
await name0.pressSequentially('петр');
await settle(200);
ok('список открыт, 2 совпадения + «Создать»', (await opts().count()) === 3, await opts().count());
ok('подсказка — собрание из контактов', (await opts().first().innerText()).includes('Łódź'));
ok('совпадение подсвечено', (await page.locator('.cw-combo__opt b').first().textContent()).toLowerCase() === 'петр');
if (shots) await page.screenshot({ path: shots + '/combo-desktop.png' });
await page.keyboard.press('Enter');
await settle(200);
ok('Enter выбрал «Петренко Іван»', (await name0.inputValue()) === 'Петренко Іван');
ok('собрание подставлено', (await cong0.inputValue()) === 'Łódź-Ukraiński (9484)', await cong0.inputValue());
ok('список закрыт', (await opts().count()) === 0);

console.log('\n3. Собрание без диакритики, Esc');
const cong1 = page.locator('#editParticipants .epart__cong').nth(1);
await cong1.click();
await cong1.pressSequentially('lodz');
await settle(200);
ok('«lodz» находит Łódź', (await opts().first().innerText()).includes('Łódź'));
await page.keyboard.press('Escape');
await settle(150);
ok('Esc закрыл список, окно открыто', (await opts().count()) === 0 && await page.locator('#editDialog').evaluate((e) => e.open));
await cong1.fill('9484');
await settle(200);
ok('поиск по номеру', (await opts().first().innerText()).includes('9484'));
await opts().first().click();
ok('клик выбрал', (await cong1.inputValue()) === 'Łódź-Ukraiński (9484)');

console.log('\n4. Создать');
const name1 = page.locator('#editParticipants .epart__name').nth(1);
await name1.click();
await name1.pressSequentially('Олег Коваль');
await settle(200);
await page.locator('.cw-combo__create').click();
await settle(300);
ok('значение в поле', (await name1.inputValue()) === 'Олег Коваль');
ok('сразу в справочнике, без вопроса', (await st()).s.speakers.includes('Олег Коваль') && cw.length === 0);

console.log('\n5. Тип');
await page.click('#eType');
await page.fill('#eType', '');
await settle(200);
ok('тип: список значений', (await opts().count()) > 2, await opts().count());
await page.keyboard.press('Escape');

console.log('\n6. Сохранение');
await page.click('#saveEditBtn');
await settle(400);
const d = await st();
const tk = d.c.tasks.find((x) => (x.participants || []).length === 2);
ok('участники сохранены', tk && tk.participants[0].name === 'Петренко Іван' && tk.participants[1].congregation === 'Łódź-Ukraiński (9484)' && tk.participants[1].name === 'Олег Коваль', JSON.stringify(tk && tk.participants));

console.log('\n7. Телефон');
await page.setViewportSize({ width: 430, height: 900 });
await page.evaluate(() => document.querySelector('#tasksBody .ed').click());
await settle(400);
const n2 = page.locator('#editParticipants .epart__name').first();
await n2.scrollIntoViewIfNeeded();
await n2.click();
await n2.fill('');
await n2.pressSequentially('а');
await settle(200);
const box = await page.locator('.cw-combo:not([hidden])').boundingBox();
ok('на 430px список в пределах экрана', box && box.x >= 0 && box.x + box.width <= 430, JSON.stringify(box));
if (shots) await page.screenshot({ path: shots + '/combo-phone.png' });
ok('ошибок на странице нет', errors.length === 0, errors.join(' | '));
ok('системных окон нет', native === 0);
await browser.close();
server.close();
console.log(failed ? '\n✗ провалов: ' + failed : '\n✓ Поле выбора: всё работает');
process.exit(failed ? 1 : 0);
