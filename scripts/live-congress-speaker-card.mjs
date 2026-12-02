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
const st = () => page.evaluate(async () => { const m = await import('/congress-project/js/state.js'); return JSON.parse(JSON.stringify(m.S())); });
await openPicker();
await page.click('#newCongressBtn');
await page.fill('#newCongressName', 'Card live');
await page.selectOption('#newCongressMode', 'demo');
await page.click('#createCongressBtn');
await settle(600);
await page.evaluate(async () => {
  const m = await import('/congress-project/js/state.js');
  const r = await import('/congress-project/js/render.js');
  const c = m.A();
  c.date = '2026-12-13';
  const ts = c.tasks.filter((x) => !x.isSection && x.type !== 'section');
  ts[0].participants = [{ name: 'Іван Петренко', congregation: 'Łódź-Ukraiński (9484)', phone: '+48 600' }];
  ts[1].participants = [{ name: 'іван петренко', congregation: '', phone: '' }];
  const s = m.S();
  s.speakers = ['Іван Петренко', 'Anna'];
  s.speakerProfiles = [];
  m.save(); r.render();
});
console.log('\n1. Карточка из списка');
await page.click('[data-screen="directory"]');
await page.click('#speakersBtn');
await settle(300);
await page.locator('#dlRows [data-act="card"]', { hasText: 'Іван Петренко' }).click();
await settle(300);
ok('карточка открыта поверх списка', await page.locator('#speakerCardDialog').evaluate((e) => e.open) && await page.locator('#listDialog').evaluate((e) => e.open));
ok('инициалы и имя', (await page.locator('#scAvatar').textContent()) === 'ІП' && (await page.locator('#scName').textContent()) === 'Іван Петренко');
ok('история: 2 задания', (await page.locator('#scHistory .sc-hist__row').count()) === 2, await page.locator('#scHistory .sc-hist__row').count());
ok('телефон из задания — подсказкой', (await page.locator('#sc_phone').getAttribute('placeholder')) === '+48 600');
await page.click('#sc_congregation');
await page.fill('#sc_congregation', 'Łódź-Ukraiński (9484)');
await page.fill('#sc_email', 'ivan@example.org');
if (shots) await page.screenshot({ path: shots + '/card-desktop.png' });
await page.click('#saveSpeakerCardBtn');
await settle(300);
let s = await st();
ok('профиль создан', s.speakerProfiles.length === 1 && s.speakerProfiles[0].email === 'ivan@example.org' && s.speakerProfiles[0].congregation === 'Łódź-Ukraiński (9484)', JSON.stringify(s.speakerProfiles));
ok('карточка закрыта, список открыт', !(await page.locator('#speakerCardDialog').evaluate((e) => e.open)) && await page.locator('#listDialog').evaluate((e) => e.open));
console.log('\n2. Пустая карточка не создаёт профиль');
await page.locator('#dlRows [data-act="card"]', { hasText: 'Anna' }).click();
await settle(200);
ok('нет истории — подсказка', (await page.locator('#scHistory .hint').count()) === 1);
await page.click('#saveSpeakerCardBtn');
await settle(200);
ok('профиль не создан', (await st()).speakerProfiles.length === 1);
console.log('\n3. Телефон');
await page.setViewportSize({ width: 430, height: 900 });
await page.locator('#dlRows [data-act="card"]', { hasText: 'Іван Петренко' }).click();
await settle(300);
const over = await page.evaluate(() => { const m = document.querySelector('#speakerCardDialog .modal'); return m.scrollWidth - m.clientWidth; });
ok('на 430px без горизонтальной прокрутки', over <= 1, over);
ok('сохранённые данные в карточке', (await page.locator('#sc_email').inputValue()) === 'ivan@example.org');
if (shots) await page.screenshot({ path: shots + '/card-phone.png' });
ok('ошибок на странице нет', errors.length === 0, errors.join(' | '));
ok('системных окон нет', native === 0);
await browser.close();
server.close();
console.log(failed ? '\n✗ провалов: ' + failed : '\n✓ Карточка докладчика: всё работает');
process.exit(failed ? 1 : 0);
