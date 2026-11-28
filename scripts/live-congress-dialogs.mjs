#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/live-congress-dialogs.mjs
 *
 * Аудит 09 U5, срез 3: в Конгрессах нет системных окон браузера. Удаление
 * строки и серии — сразу и «Отменить» (та же строка на том же месте);
 * необратимое (конгресс) — общий диалог CWDialog. Ответ на диалог — со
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

console.log('\n1. Конгресс из шаблона');
await page.click('#newCongressBtn');
await page.fill('#newCongressName', 'Живой конгресс U5');
await page.selectOption('#newCongressMode', 'demo');
await page.click('#createCongressBtn');
await settle(600);
const rows = () => page.locator('#tasksBody .rm').count();
const firstTitle = () => page.evaluate(() => { const r = document.querySelector('#tasksBody tr'); return r ? r.innerText : ''; });
const n0 = await rows();
/* «Удалить» — пункт меню «⋯» строки; меню здесь не цель проверки. */
const removeFirstRow = () => page.evaluate(() => document.querySelector('#tasksBody .rm').click());
ok('программа из шаблона есть', n0 > 2, n0);

console.log('\n2. Удаление строки — сразу и «Отменить»');
const before = await firstTitle();
await removeFirstRow();
await settle(300);
ok('строка удалена сразу, без вопроса', (await rows()) === n0 - 1 && cw.length === 0, cw.length);
ok('полоса «Отменить» показана', await page.locator('.cw-toast .cw-toast__action').isVisible());
await page.click('.cw-toast .cw-toast__action');
await settle(400);
ok('«Отменить» — строка на прежнем месте', (await rows()) === n0 && (await firstTitle()) === before);
const persisted = await page.evaluate(() => new Promise((r) => setTimeout(r, 700)).then(() => CWDB.state.get('congress-project')).then((rec) => rec && JSON.parse(rec.payload).congresses.find((c) => c.name === 'Живой конгресс U5').tasks.length));
ok('возврат записан в хранилище', persisted === n0, persisted);

console.log('\n3. Серия — удаление и «Отменить»');
await page.click('#newSeriesBtn');
await page.fill('#newSeriesName', 'Серия U5');
await page.click('#createSeriesBtn');
await settle(400);
/* После новой серии модуль сразу предлагает создать в ней конгресс — закрываем. */
await page.evaluate(() => { const d = document.getElementById('newCongressDialog'); if (d.open) d.close(); });
const seriesCount = () => page.locator('#congressList [data-delseries]').count();
const s0 = await seriesCount();
ok('серия создана', s0 === 1, s0);
await page.locator('#congressList [data-delseries]').first().click();
await settle(300);
ok('серия удалена сразу', (await seriesCount()) === 0 && cw.length === 0);
await page.click('.cw-toast .cw-toast__action');
await settle(300);
ok('«Отменить» — серия вернулась', (await seriesCount()) === 1);

console.log('\n4. Удаление конгресса — общий диалог');
cwAnswer = false;
await page.click('#deleteCongressBtn', { force: true }).catch(() => page.evaluate(() => document.getElementById('deleteCongressBtn').click()));
await settle(400);
ok('спросил общий диалог', cw.length === 1 && cw[0].type === 'confirm' && /Живой конгресс U5/.test(cw[0].message), JSON.stringify(cw));
ok('«Отмена» — конгресс на месте', (await rows()) === n0);

console.log('\n5. Телефон: полоса «Отменить» над навигацией');
await page.setViewportSize({ width: 430, height: 900 });
await settle(500);
await removeFirstRow();
await settle(300);
await page.screenshot({ path: '/tmp/congress-undo.png' });
ok('на телефоне полоса видна', await page.locator('.cw-toast .cw-toast__action').isVisible());
await page.click('.cw-toast .cw-toast__action');
await settle(300);
ok('и «Отменить» работает', (await rows()) === n0);

console.log('\n6. Без системных окон');
ok('системных alert/confirm/prompt не было', native === 0, native);
ok('ошибок на странице нет', errors.length === 0, errors.join(' | '));

await browser.close();
server.close();
console.log(failed ? '\n✗ Провалов: ' + failed : '\n✓ Конгрессы: системных окон нет, «Отменить» и общий диалог работают');
process.exit(failed ? 1 : 0);
