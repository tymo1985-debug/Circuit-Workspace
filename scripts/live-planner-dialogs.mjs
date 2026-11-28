#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/live-planner-dialogs.mjs
 *
 * Аудит 09 U5, срез 2: в Клиндарии нет системных окон браузера. Каждый
 * вопрос — общий диалог CWDialog; «Отмена» ничего не меняет, «ОК» выполняет
 * действие. Ответ на диалог — со стороны теста (scripts/lib/cw-dialog.mjs).
 *
 *   node scripts/live-planner-dialogs.mjs   (playwright-core + Chromium)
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
const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, locale: 'ru-RU' });
const errors = [];
let native = 0;
const cw = [];
let cwAnswer = true;
let shot = null;
let page = null;
await onCwDialog(ctx, async (d) => {
  cw.push(d);
  if (shot) { await page.screenshot({ path: shot }); shot = null; }
  return cwAnswer;
});
page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('dialog', (d) => { native++; d.dismiss(); });

const settle = (ms = 400) => page.waitForTimeout(ms);
await page.goto(BASE + '/circuit-planner/index.html', { waitUntil: 'load' });
await page.waitForFunction(() => !!window.App && !!window.App.state && !!window.App.state.app && !!window.CWDialog);
await settle(600);

await page.evaluate(() => {
  App.state.app.events.push({ id: 'evt_dlg_a', name: 'Собрание А', color: '#1f7a45', address: '', schedule: '' });
  App.state.app.events.push({ id: 'evt_dlg_b', name: 'Собрание Б', color: '#2563eb', address: '', schedule: '' });
  App.store.save(); App.ui.renderAll();
});
const hasEvent = (id) => page.evaluate((x) => !!App.data.getEventById(x), id);

console.log('\n1. Удаление собрания — общий диалог');
cwAnswer = false;
await page.evaluate(() => App.actions.deleteEventTemplate('evt_dlg_a'));
ok('спросил общий диалог (confirm)', cw.length === 1 && cw[0].type === 'confirm' && /Собрание А/.test(cw[0].message), JSON.stringify(cw));
ok('«Отмена» — собрание на месте', await hasEvent('evt_dlg_a'));
cwAnswer = true;
await page.evaluate(() => App.actions.deleteEventTemplate('evt_dlg_a'));
ok('«ОК» — собрание удалено', !(await hasEvent('evt_dlg_a')));

console.log('\n2. Кнопка «Удалить» в форме собрания');
shot = '/tmp/planner-dialog.png';
cwAnswer = false;
await page.evaluate(() => { App.state.editingEventId = 'evt_dlg_b'; App.els.deleteEventBtn.click(); });
await page.waitForFunction(() => !document.querySelector('dialog.cw-dialog'));
ok('диалог открыт кнопкой и закрыт «Отменой»', cw.length === 3 && (await hasEvent('evt_dlg_b')), cw.length);

console.log('\n3. Сброс — «Отмена» ничего не трогает');
cwAnswer = false;
const reset = await page.evaluate(() => App.actions.resetAppSafely());
ok('resetAppSafely → false, данные на месте', reset === false && (await hasEvent('evt_dlg_b')));

console.log('\n4. Удалить все собрания — «ОК»');
cwAnswer = true;
await page.evaluate(() => App.actions.deleteAllEventTemplates());
ok('все собрания удалены после «ОК»', await page.evaluate(() => App.state.app.events.length === 0));

console.log('\n5. Без системных окон');
ok('системных alert/confirm/prompt не было', native === 0, native);
ok('ошибок на странице нет', errors.length === 0, errors.join(' | '));
ok('скриншот диалога 430×900', fs.existsSync('/tmp/planner-dialog.png'));

await browser.close();
server.close();
console.log(failed ? '\n✗ Провалов: ' + failed : '\n✓ Клиндарий: системных окон нет, общий диалог работает');
process.exit(failed ? 1 : 0);
