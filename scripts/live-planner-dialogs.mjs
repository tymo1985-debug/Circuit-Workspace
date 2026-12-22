#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/live-planner-dialogs.mjs
 *
 * Аудит 09 U5, срез 2: в Клиндарии нет системных окон браузера. Каждый
 * вопрос — общий диалог CWDialog; «Отмена» ничего не меняет, «ОК» выполняет
 * действие. Ответ на диалог — со стороны теста (scripts/lib/cw-dialog.mjs).
 * Разделы 5–9 — окно «Шаблон для всех» (фаза 2 редактора шаблонов).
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

/* ─── Окно «Шаблон для всех» ─── */
const LETTER = 'sys.visit.congregation.letter';
const EMAIL = 'sys.visit.congregation.email';
await page.waitForFunction(() => CWTemplates.stored);
await page.evaluate(() => {
  App.state.app.events.push({ id: 'evt_tpl', name: 'Пример-Север', color: '#1f7a45', visitType: 'congregation', congNumber: '12345' });
  App.state.app.entries.push({ id: 'en_tpl', eventId: 'evt_tpl', title: 'Пример-Север', start: '2027-01-12', end: '2027-01-17', note: '', flags: {}, source: 'entry' });
  App.store.save(); App.ui.renderAll();
  App.ui.openComposer('entry:en_tpl', 'letter');
});
const winOpen = () => page.evaluate(() => !!document.querySelector('dialog.ed-window[open]'));
const shown = (sel) => page.evaluate((s) => !document.querySelector(s).hidden, sel);
const stored = (id, lang) => page.evaluate(([i, l]) => CWDB.templates.get(i).then((r) => (r && r.translations[l] ? r.translations[l].body : null)), [id, lang]);
const openWin = async (btn) => { await page.click(btn); await page.waitForSelector('dialog.ed-window[open]'); await settle(200); };
const closeWin = async () => { await page.click('#edWindowClose'); await page.waitForSelector('dialog.ed-window', { state: 'hidden' }); await settle(150); };
/* Курсор в начало текста и печать. */
const typeAtStart = async (text) => {
  await page.evaluate(() => {
    const el = document.querySelector('#edRte'); el.focus();
    const r = document.createRange(); r.selectNodeContents(el.firstElementChild || el); r.collapse(true);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  });
  await page.keyboard.type(text);
};
const save = async () => { await page.click('#edSaveBtn'); await page.waitForFunction(() => /сохранено/.test(document.querySelector('#edSaveStatus').textContent)); };

console.log('\n5. Окно из письма: настоящие данные');
await openWin('#composerTemplateBtn');
const lang = await page.evaluate(() => document.querySelector('#edLangMenuCurrent').textContent.toLowerCase());
ok('переменные — блоки', (await page.locator('.ed-window #edRte .ed-var').count()) >= 2);
await page.click('.ed-window .ed__tab[data-view=preview]');
const preview = await page.innerText('#edPreview');
ok('в предпросмотре — этот визит, скобок нет', /Пример-Север \(12345\)/.test(preview) && /2027/.test(preview) && !/[{}]/.test(preview), preview.slice(0, 200));
ok('и страницы письма', (await page.locator('#edPreview .ed__page-break').count()) >= 1);
await page.screenshot({ path: '/tmp/planner-template-window.png' });
await page.click('.ed-window .ed__tab[data-view=edit]');

console.log('\n6. Escape и «назад»: правка не теряется, окно письма остаётся');
await typeAtStart('ПРОБА ');
cw.length = 0; cwAnswer = false;
await page.keyboard.press('Escape');
await page.waitForFunction(() => !document.querySelector('dialog.cw-dialog')); await settle(150);
ok('Escape — вопрос, «Отмена» оставила окно', cw.length === 1 && (await winOpen()), JSON.stringify(cw));
cw.length = 0;
await page.evaluate(() => document.querySelector('dialog.ed-window').close());
await settle(400);
ok('закрыл сам браузер — окно вернулось с текстом', cw.length === 1 && (await winOpen()) && /ПРОБА/.test(await page.innerText('#edRte')), JSON.stringify(cw));
ok('окно письма на месте', await shown('#composerModal'));

console.log('\n7. Сохранение — для всех; переменные перетаскиваются внутри окна');
const from = await page.locator('#edVarsList [data-ed-token*="congregation.name"]').boundingBox();
const to = await page.evaluate(() => { const r = document.createRange(); const n = document.createTreeWalker(document.querySelector('#edRte'), 4).nextNode(); r.setStart(n, 0); r.setEnd(n, 1); const b = r.getBoundingClientRect(); return { x: b.left + 1, y: b.top + b.height / 2 }; });
const blocks = await page.locator('#edRte .ed-var').count();
await page.mouse.move(from.x + 20, from.y + from.height / 2); await page.mouse.down();
await page.mouse.move(to.x, to.y - 20, { steps: 4 }); await page.mouse.move(to.x, to.y, { steps: 4 }); await page.mouse.up();
ok('блок встал в текст', (await page.locator('#edRte .ed-var').count()) === blocks + 1);
await save();
const body = await stored(LETTER, lang);
ok('в базе — переменная, а не имя собрания', /ПРОБА/.test(body) && /congregation\.name/.test(body) && !/Пример-Север/.test(body), String(body).slice(0, 120));
await closeWin();
ok('письмо обновилось само', /^\s*Пример-Север\s*ПРОБА/.test(await page.innerText('#composerPaper')), (await page.innerText('#composerPaper')).slice(0, 80));

console.log('\n7а. Списки и выравнивание: поле, письмо, PDF');
{
  await openWin('#composerTemplateBtn');
  const before = await page.innerHTML('#edRte');
  const pick = (i) => page.evaluate((n) => {
    const r = document.createRange(); r.selectNodeContents(document.querySelector('#edRte').children[n]);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }, i);
  const act = (name) => page.click(`.ed-window [data-ed-act="${name}"]`);
  await pick(1); await act('ul');
  ok('список — и снять его без следов', (await page.locator('#edRte ul > li').count()) === 1);
  await act('ul');
  ok('«transparent» в тексте не остаётся', !/background-color/.test(await page.innerHTML('#edRte')) && (await page.locator('#edRte li').count()) === 0);
  await act('ul');
  await pick(2); await act('right');
  await save(); await closeWin();
  const seen = await page.evaluate(() => {
    const blocks = App.ui.parseRichLetterBlocks(document.querySelector('#composerPaper').innerHTML);
    return { li: document.querySelectorAll('#composerPaper li').length, list: blocks.filter((b) => b.list === 'ul').length, right: blocks.filter((b) => b.align === 'right').length, text: App.ui.composerPlainText() };
  });
  ok('письмо, PDF и копия текста — одинаково', seen.li === 1 && seen.list === 1 && seen.right === 1 && /(^|\n)• /.test(seen.text), JSON.stringify(seen).slice(0, 300));
  const parsed = await page.evaluate(() => App.ui.parseRichLetterBlocks('<div>a<br>b</div><ol start="3"><li>x</li><li>y</li></ol><p style="text-align:center">c</p>').map((b) => [b.runs.map((r) => r.text).join(''), b.align, b.list, b.n, b.tight].join('|')).join(' '));
  ok('разбор: перенос, номера, отбивки', parsed === 'a||||true b||||false x||ol|3|true y||ol|4|false c|center|||false'.replace(/\|\|\|\|/g, '|||0|').replace('center|||', 'center||0|'), parsed);
  ok('сохранено не то, что было', before !== await stored(LETTER, lang));
}

console.log('\n8. «Только это письмо» правка шаблона не трогает');
await page.click('#composerEditBtn');
await page.evaluate(() => { document.querySelector('#composerPaper').textContent = 'РАЗОВЫЙ ТЕКСТ'; });
await page.click('#composerEditBtn');
await openWin('#composerTemplateBtn');
ok('в окне — шаблон, а не разовый текст', !/РАЗОВЫЙ/.test(await page.innerText('#edRte')));
await typeAtStart('ЕЩЁ ');
await save(); await closeWin();
ok('разовая правка осталась', (await page.innerText('#composerPaper')).trim() === 'РАЗОВЫЙ ТЕКСТ');
await page.evaluate(() => App.ui.closeComposer());

await page.evaluate(() => { const i = App.ui.docMenuItems(App.state.app.entries.find((e) => e.id === 'en_tpl'), App.data.getEventById('evt_tpl')).find((m) => m.kind === 'page'); App.ui.openComposer('entry:en_tpl', i.key); });
await openWin('#composerTemplateBtn');
ok('у памятки окно сразу на «Страницах»', await shown('#edViewPages'));
const pages = await page.locator('#edPagesList .ed-page').count();
await page.locator('#edPagesList [data-remove-page]').first().click();
await page.click('.ed-window .cw-toast__action', { timeout: 3000 }).catch(() => {});
ok('«Отменить» нажимается поверх окна', (await page.locator('#edPagesList .ed-page').count()) === pages);
cwAnswer = true;
await closeWin();
await page.evaluate(() => App.ui.closeComposer());

console.log('\n9. Текст e-mail из окна отправки');
await page.evaluate(() => App.ui.openLetterModal('entry:en_tpl'));
await openWin('#letterEmailTemplateBtn');
ok('у e-mail — списки есть, выравнивания нет: уходит простым текстом', await shown('#edLists') && !(await shown('#edAlign')));
const mailLang = await page.evaluate(() => document.querySelector('#edLangMenuCurrent').textContent.toLowerCase());
await typeAtStart('ПОЧТА ');
await save(); await closeWin();
ok('шаблон e-mail записан', /ПОЧТА/.test(await stored(EMAIL, mailLang)));
ok('список в e-mail — со знаками', await page.evaluate(() => App.ui.emailToPlain('<p>a</p><ul><li>x</li><li>y</li></ul><p>b</p>') === 'a\n\n• x\n• y\n\nb'));
ok('поле письма обновилось', /^ПОЧТА /.test(await page.inputValue('#letterEmailBodyInput')));
await page.fill('#letterEmailBodyInput', 'СВОЙ ТЕКСТ');
await openWin('#letterEmailTemplateBtn');
await typeAtStart('ВТОРАЯ ');
await save();
await page.keyboard.press('Escape');
await page.waitForSelector('dialog.ed-window', { state: 'hidden' }); await settle(150);
ok('Escape закрыл только окно шаблона', await shown('#letterModal'));
ok('свой текст этого письма остался', (await page.inputValue('#letterEmailBodyInput')) === 'СВОЙ ТЕКСТ');

console.log('\n10. Без системных окон');
ok('системных alert/confirm/prompt не было', native === 0, native);
ok('ошибок на странице нет', errors.length === 0, errors.join(' | '));
ok('скриншот диалога 430×900', fs.existsSync('/tmp/planner-dialog.png'));

await browser.close();
server.close();
console.log(failed ? '\n✗ Провалов: ' + failed : '\n✓ Клиндарий: системных окон нет, общий диалог работает');
process.exit(failed ? 1 : 0);
