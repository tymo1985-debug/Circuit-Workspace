#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/live-docs-dialogs.mjs
 *
 * Аудит 09 U5, срез 4: в Документах, Назначениях и Архиве нет системных окон
 * браузера. Документы: удаление страницы черновика — сразу и «Отменить» (та
 * же страница на том же месте); уход с несохранённой правкой, удаление
 * шаблона — общий диалог; ввод типа задания — общий prompt. Назначения:
 * «Новое письмо» — общий диалог. Архив: удаление конверта — общий диалог,
 * «Отменить» после удаления — как было. Плюс защита от затирания: правка того
 * же шаблона в двух вкладках (22.12.2026). Ответ на диалог — со стороны теста
 * (scripts/lib/cw-dialog.mjs).
 *
 *   node scripts/live-docs-dialogs.mjs   (playwright-core + Chromium)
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
let page;
const TYPE = 'Тип U5';
await onCwDialog(ctx, async (d) => {
  cw.push(d);
  if (d.type === 'prompt' && cwAnswer) await page.fill('dialog.cw-dialog[open] input', TYPE);
  return cwAnswer;
});
page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('dialog', (d) => { native++; d.dismiss(); });
const settle = (ms = 400) => page.waitForTimeout(ms);
const visible = (sel) => page.evaluate((s) => { const el = document.querySelector(s); return !!el && !el.hidden; }, sel);

/* ───────────── Документы ───────────── */
await page.goto(BASE + '/documents/index.html', { waitUntil: 'load' });
await page.waitForFunction(() => !!window.CWDialog && !!document.querySelector('#list [data-open]'));
await settle(600);

console.log('\n1. Документы: удаление страницы — сразу и «Отменить»');
await page.click('[data-open="sys.visit.congregation.letter"]');
await settle(500);
await page.click('#edTabPages');
await settle(300);
const cards = () => page.locator('#edPagesList .ed-page').count();
const n0 = await cards();
await page.click('#edAddPageBtn');
await settle(200);
await page.locator('#edPagesList .ed-page__title').last().fill('Страница U5');
ok('страница добавлена', (await cards()) === n0 + 1, await cards());
cw.length = 0;
await page.locator('#edPagesList [data-remove-page]').last().click();
await settle(300);
ok('удалена сразу, без вопроса', (await cards()) === n0 && cw.length === 0, JSON.stringify(cw));
ok('полоса «Отменить» видна', await page.locator('.cw-toast .cw-toast__action').isVisible());
await page.click('.cw-toast .cw-toast__action');
await settle(300);
ok('«Отменить» вернул ту же страницу с текстом',
  (await cards()) === n0 + 1 && (await page.locator('#edPagesList .ed-page__title').last().inputValue()) === 'Страница U5');

console.log('\n2. Документы: уход с несохранённой правкой — общий диалог');
cw.length = 0;
cwAnswer = false;
await page.click('#edBackBtn');
await settle(400);
ok('спросил общий диалог', cw.length === 1 && cw[0].type === 'confirm', JSON.stringify(cw));
ok('«Отмена» — редактор открыт', await visible('#screenEditor'));
cwAnswer = true;
await page.click('#edBackBtn');
await settle(400);
ok('«ОК» — библиотека', (await visible('#screenLibrary')) && !(await visible('#screenEditor')));

console.log('\n3. Документы: шаблон под тип задания — общий prompt и сообщение');
cw.length = 0;
await page.click('#newTypeTplBtn');
await settle(800);
ok('ввод типа — общий prompt', cw.length === 1 && cw[0].type === 'prompt', JSON.stringify(cw));
ok('шаблон создан и открыт', (await visible('#screenEditor')) && (await page.textContent('#edTitle')).includes(TYPE));
await page.click('#edBackBtn');
await settle(400);
cw.length = 0;
await page.click('#newTypeTplBtn');
await settle(800);
ok('повтор — сообщение «уже есть» общим окном', cw.length === 2 && cw[1].type === 'alert', JSON.stringify(cw));
ok('после сообщения открыт тот же шаблон', (await visible('#screenEditor')) && (await page.textContent('#edTitle')).includes(TYPE));

console.log('\n4. Документы: удаление шаблона — общий диалог');
const exists = () => page.evaluate((t) => !!self.CWTemplates.byContext('congress.assignment.invitation:' + t), TYPE);
cw.length = 0;
cwAnswer = false;
await page.click('#edDeleteBtn');
await settle(400);
ok('спросил общий диалог', cw.length === 1 && cw[0].type === 'confirm', JSON.stringify(cw));
ok('«Отмена» — шаблон на месте', await exists());
cwAnswer = true;
await page.click('#edDeleteBtn');
await settle(600);
ok('«ОК» — шаблон удалён, библиотека', !(await exists()) && (await visible('#screenLibrary')));

console.log('\n4а. Документы: тот же шаблон правят в двух вкладках');
const LETTER = 'sys.visit.congregation.letter';
const stored = (p, lang) => p.evaluate(([id, l]) => CWDB.templates.get(id).then((r) => ((r && r.translations[l] && r.translations[l].body) || '').replace(/<[^>]+>/g, '')), [LETTER, lang]);
const openLetter = async (p) => {
  await p.waitForFunction(() => !!document.querySelector('#list [data-group-toggle]'));
  await p.evaluate(() => { document.querySelectorAll('#list [data-group-toggle][aria-expanded="false"]').forEach((el) => el.click()); });
  await p.click('[data-open="' + LETTER + '"]');
  await p.waitForSelector('#screenEditor:not([hidden])');
};
const second = await ctx.newPage();
second.on('pageerror', (e) => errors.push(String(e)));
await second.goto(BASE + '/documents/index.html', { waitUntil: 'load' });
await page.bringToFront(); await openLetter(page);
await second.bringToFront(); await openLetter(second);
await second.fill('#edRte', 'ВТОРАЯ ВКЛАДКА');
await second.click('#edSaveBtn');
await settle(400);
const L = await second.evaluate(() => document.querySelector('#edLangMenuCurrent').textContent.toLowerCase());
ok('вторая вкладка сохранила', (await stored(second, L)) === 'ВТОРАЯ ВКЛАДКА');
await page.bringToFront();
await page.fill('#edRte', 'ПЕРВАЯ ВКЛАДКА');
cw.length = 0; cwAnswer = false;
await page.click('#edSaveBtn');
await settle(500);
ok('первая — вопрос о чужой правке', cw.length === 1 && cw[0].type === 'confirm', JSON.stringify(cw));
ok('«Вернуться» — ничего не записано, текст в редакторе',
  (await stored(page, L)) === 'ВТОРАЯ ВКЛАДКА' && (await page.innerText('#edRte')).trim() === 'ПЕРВАЯ ВКЛАДКА');
ok('статус говорит, что не сохранено', (await page.getAttribute('#edSaveStatus', 'data-state')) === 'error');
cwAnswer = true;
await page.click('#edSaveBtn');
await settle(600);
ok('«Записать мою версию» — записано', (await stored(page, L)) === 'ПЕРВАЯ ВКЛАДКА');
cw.length = 0;
await page.fill('#edRte', 'ЕЩЁ РАЗ');
await page.click('#edSaveBtn');
await settle(400);
ok('повторное сохранение — без вопроса', cw.length === 0 && (await stored(page, L)) === 'ЕЩЁ РАЗ');
await second.click('#edBackBtn'); await second.waitForSelector('#screenLibrary:not([hidden])');
await openLetter(second);
ok('повторное открытие показывает свежий текст', (await second.innerText('#edRte')).trim() === 'ЕЩЁ РАЗ');
await second.close();

/* ───────────── Назначения ───────────── */
console.log('\n5. Назначения: «Новое письмо» — общий диалог');
await page.goto(BASE + '/appointments/index.html', { waitUntil: 'load' });
await page.waitForFunction(() => !!window.CWDialog && !!document.getElementById('newLetterBtn'));
await settle(500);
await page.fill('#congName', 'Собрание U5');
cw.length = 0;
cwAnswer = false;
await page.click('#newLetterBtn');
await settle(400);
ok('спросил общий диалог', cw.length === 1 && cw[0].type === 'confirm', JSON.stringify(cw));
ok('«Отмена» — письмо не тронуто', (await page.inputValue('#congName')) === 'Собрание U5');
cwAnswer = true;
await page.click('#newLetterBtn');
await settle(400);
ok('«ОК» — письмо очищено', (await page.inputValue('#congName')) === '');

/* ───────────── Архив ───────────── */
console.log('\n6. Архив: удаление конверта — общий диалог и «Отменить»');
await page.goto(BASE + '/archive/index.html', { waitUntil: 'load' });
await page.waitForFunction(() => !!window.CWDialog && !!self.CWArchive);
const ENV_ID = 'circuit-planner:serviceYear:2020';
await page.evaluate(() => self.CWArchive.put({
  module: 'circuit-planner', entity: 'serviceYear', sourceId: '2020', serviceYear: 2020,
  title: 'Служебный год U5', display: { sections: [] }, payload: {},
}));
await page.reload({ waitUntil: 'load' });
await page.waitForFunction((id) => !!document.querySelector('[data-open="' + id + '"]'), ENV_ID);
await page.click('[data-open="' + ENV_ID + '"]');
await settle(500);
const has = () => page.evaluate((id) => self.CWArchive.get(id).then((r) => !!r), ENV_ID);
cw.length = 0;
cwAnswer = false;
await page.click('#deleteBtn');
await settle(400);
ok('спросил общий диалог', cw.length === 1 && cw[0].type === 'confirm' && /Служебный год U5/.test(cw[0].message), JSON.stringify(cw));
ok('«Отмена» — конверт на месте', await has());
cwAnswer = true;
await page.click('#deleteBtn');
await settle(600);
ok('«ОК» — конверт удалён', !(await has()));
await page.click('#toast .arc-toast__action');
await settle(600);
ok('«Отменить» вернул конверт', await has());

console.log('\n7. Без системных окон');
ok('системных alert/confirm/prompt не было', native === 0, native);
ok('ошибок на странице нет', errors.length === 0, errors.join(' | '));

await browser.close();
server.close();
console.log(failed ? '\n✗ Провалов: ' + failed : '\n✓ Документы, Назначения, Архив: системных окон нет, «Отменить» и общий диалог работают');
process.exit(failed ? 1 : 0);
