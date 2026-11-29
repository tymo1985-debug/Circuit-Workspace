#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/live-ios-icon.mjs
 *
 * Аудит 09, Ф5 п.5 (iPhone). WebKit в среде нет, поэтому iOS имитируется:
 * navigator.standalone = true. Модуль со «своего значка» (в хранилище нет
 * метки хаба cw-hub-seen) показывает полосу «Этот значок не видит данные
 * хаба», «Понятно» убирает её насовсем; модуль внутри хаба (метка есть) и
 * обычный браузер (standalone нет) — без полосы. Хаб ставит метку только в
 * режиме приложения. Плюс R5: строка про OpenStreetMap в настройках хаба.
 *
 *   node scripts/live-ios-icon.mjs   (playwright-core + Chromium)
 */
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
const MODULES = ['circuit-planner', 'congress-project', 'pioneer-school', 'appointments', 'documents', 'journal', 'archive'];
const STANDALONE = "Object.defineProperty(Navigator.prototype, 'standalone', { get: () => true, configurable: true });";

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const errors = [];
async function context({ standalone, hubSeen, width = 390 }) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, locale: 'ru-RU', serviceWorkers: 'block' });
  if (standalone) await ctx.addInitScript(STANDALONE);
  if (hubSeen) await ctx.addInitScript("try { localStorage.setItem('cw-hub-seen', '1'); } catch (e) {}");
  return ctx;
}
async function open(ctx, url) {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(url + ': ' + e));
  await page.goto(BASE + url, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  return page;
}
const bar = (page) => page.locator('#cwIosIconBar');

console.log('\n1. Модуль со своего значка: полоса есть, «Понятно» убирает насовсем');
for (const id of MODULES) {
  const ctx = await context({ standalone: true });
  const page = await open(ctx, '/' + id + '/index.html');
  const visible = await bar(page).isVisible();
  const text = visible ? (await bar(page).innerText()) : '';
  ok(id + ': полоса видна, текст и «Понятно»', visible && /не видит данные хаба/.test(text) && /Понятно/.test(text), text);
  if (id === 'congress-project') await page.screenshot({ path: '/tmp/ios-icon-bar.png' });
  if (visible) {
    const box = await bar(page).boundingBox();
    ok(id + ': полоса в пределах экрана', box && box.x >= 0 && box.x + box.width <= 390 && box.y + box.height <= 844);
    await page.click('#cwIosIconOk');
    ok(id + ': «Понятно» убирает полосу', (await bar(page).count()) === 0);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(500);
    ok(id + ': после перезагрузки полосы нет', (await bar(page).count()) === 0);
  }
  await ctx.close();
}

console.log('\n2. Модуль внутри хаба и обычный браузер: полосы нет');
for (const id of MODULES) {
  const a = await context({ standalone: true, hubSeen: true });
  ok(id + ': в хранилище хаба — без полосы', (await bar(await open(a, '/' + id + '/index.html')).count()) === 0);
  await a.close();
  const b = await context({ standalone: false });
  ok(id + ': в браузере — без полосы', (await bar(await open(b, '/' + id + '/index.html')).count()) === 0);
  await b.close();
}

console.log('\n3. Хаб ставит метку только в режиме приложения; строка про OpenStreetMap');
{
  const ctx = await context({ standalone: true, width: 1280 });
  const hub = await open(ctx, '/index.html');
  ok('хаб-приложение: метка cw-hub-seen поставлена', (await hub.evaluate(() => localStorage.getItem('cw-hub-seen'))) === '1');
  const mod = await open(ctx, '/journal/index.html');
  ok('после хаба модуль в том же хранилище — без полосы', (await bar(mod).count()) === 0);
  await hub.goto(BASE + '/index.html#settings', { waitUntil: 'load' });
  await hub.waitForTimeout(500);
  const hint = hub.locator('[data-i18n="profile.home_osm"]');
  ok('настройки: строка про OpenStreetMap видна', await hint.isVisible() && /OpenStreetMap/.test(await hint.innerText()));
  await ctx.close();
  const br = await context({ standalone: false, width: 1280 });
  const hub2 = await open(br, '/index.html');
  ok('хаб в браузере метку не ставит', (await hub2.evaluate(() => localStorage.getItem('cw-hub-seen'))) === null);
  await br.close();
}

ok('ошибок на страницах нет', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
server.close();
console.log(failed ? `\n✗ Провалов: ${failed}` : '\n✓ iPhone: полоса «своего значка» и строка OpenStreetMap работают');
process.exit(failed ? 1 : 0);
