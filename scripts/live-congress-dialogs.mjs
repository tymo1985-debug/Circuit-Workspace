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

console.log('\n0. Честное пустое состояние (U1)');
ok('выбор конгресса — «Конгрессов пока нет», не прочерк', (await page.locator('#mCongressName').textContent()) === 'Конгрессов пока нет');
ok('без конгресса метки «Язык писем» скрыты', await page.locator('[data-screen-panel="program"] .doclang-chip').isHidden());
await page.click('#congScreens [data-screen="letters"]');
await settle(200);
ok('«Письма» без конгресса — объяснение и «Создать», печать скрыта', await page.locator('#lettersEmptyNoCongress').isVisible() && await page.locator('#lettersEmptyNewBtn').isVisible() && await page.locator('.letters-toolbar').isHidden());
await page.click('#congScreens [data-screen="program"]');

console.log('\n1. Конгресс из шаблона');
await openPicker();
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
await openPicker();
await page.click('#newSeriesBtn');
await page.fill('#newSeriesName', 'Серия U5');
await page.click('#createSeriesBtn');
await settle(400);
/* После новой серии модуль сразу предлагает создать в ней конгресс — закрываем. */
await page.evaluate(() => { const d = document.getElementById('newCongressDialog'); if (d.open) d.close(); });
const seriesCount = () => page.locator('#congressList [data-delseries]').count();
const s0 = await seriesCount();
ok('серия создана', s0 === 1, s0);
await openPicker();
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

console.log('\n4а. Разделы модуля (U2)');
const shown = (name) => page.evaluate((n) => [...document.querySelectorAll('[data-screen-panel]')].filter((p) => !p.hidden).map((p) => p.dataset.screenPanel).join() === n, name);
ok('боковая панель на широком экране', await page.locator('#congScreens').isVisible() && await page.locator('#congScreensBottom').isHidden());
ok('в шапке нет кнопок с подписью', (await page.locator('.md-topbar-v2__actions span[data-i18n]:visible').count()) === 0);
await page.click('#congScreens [data-screen="letters"]');
ok('«Письма» — раздел со списком писем', (await shown('letters')) && (await page.locator('#lettersList .letter-row').count()) > 0);
ok('плавающая «Задание» вне «Программы» скрыта', await page.locator('#mAddTaskBtn').isHidden());
await page.click('#congScreens [data-screen="directory"]');
ok('«Справочник» — три справочника', (await shown('directory')) && await page.locator('#typesBtn').isVisible());
await page.click('#typesBtn');
await settle(300);
ok('справочник открывается тем же окном', await page.locator('#listDialog').evaluate((d) => d.open));
await page.evaluate(() => document.getElementById('listDialog').close());
await page.click('#congScreens [data-screen="settings"]');
ok('«Настройки» — конгресс, шаблон письма и данные', (await shown('settings')) && await page.locator('#letterSettingsBtn').isVisible() && await page.locator('#resetAppBtn').isVisible());
await page.click('#congScreens [data-screen="program"]');
ok('назад в «Программу»', (await shown('program')) && (await page.locator('#congScreens [aria-current="page"]').getAttribute('data-screen')) === 'program');

console.log('\n4б. Язык писем (U4)');
const chip = (scope) => page.locator(scope + ' [data-doclang-chip]');
const docLang = () => page.evaluate(() => CWDocLang.get());
ok('метка у программы, писем, предпросмотра и печати плана', (await page.locator('[data-doclang-chip]').count()) === 4);
ok('метка показывает язык писем', (await chip('[data-screen-panel="program"]').inputValue()) === await docLang());
const uiLang = await page.evaluate(() => document.documentElement.lang);
await chip('[data-screen-panel="program"]').selectOption('ru');
await settle(200);
ok('нажатие меняет язык писем, интерфейс не трогает', (await docLang()) === 'ru' && (await page.evaluate(() => document.documentElement.lang)) === uiLang);
ok('все метки и поле «Язык» настроек — одно значение', await page.evaluate(() => [...document.querySelectorAll('[data-doclang-chip]'), document.getElementById('letterLanguage')].every((s) => s.value === 'ru')));
await page.click('#congScreens [data-screen="letters"]');
await page.locator('#lettersList [data-open]').first().click();
await settle(300);
ok('предпросмотр: метка в шапке — RU', await page.locator('#letterDialog').evaluate((d) => d.open) && (await chip('#letterDialog').inputValue()) === 'ru');
await page.click('#composerEditBtn');
cw.length = 0; cwAnswer = false;
await chip('#letterDialog').selectOption('de');
await settle(300);
ok('разовая правка — общий диалог, «Отмена» оставляет язык', cw.length === 1 && cw[0].type === 'confirm' && (await docLang()) === 'ru' && (await chip('#letterDialog').inputValue()) === 'ru', JSON.stringify(cw));
cwAnswer = true;
await chip('#letterDialog').selectOption('de');
await settle(300);
ok('«Да» — язык сменён, письмо перерисовано без правки', (await docLang()) === 'de' && await page.evaluate(() => !document.querySelector('#letterPreview .ed__area') && document.getElementById('composerEditedFlag').hidden));
await page.evaluate(() => document.getElementById('letterDialog').close());
await chip('[data-screen-panel="letters"]').selectOption('uk');
await settle(200);
ok('из раздела «Письма» — тоже', (await docLang()) === 'uk' && (await chip('#printColumnsDialog').inputValue()) === 'uk');
await page.click('#congScreens [data-screen="program"]');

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
ok('на телефоне — нижняя панель разделов', await page.locator('#congScreensBottom').isVisible() && await page.locator('#congScreens').isHidden());
await page.click('#congScreensBottom [data-screen="letters"]');
ok('нижняя панель переключает раздел', await shown('letters'));
const fabOverNav = await page.evaluate(() => { const f = document.getElementById('mAddTaskBtn').getBoundingClientRect(); const n = document.getElementById('congScreensBottom').getBoundingClientRect(); return { f, n }; });
await page.click('#congScreensBottom [data-screen="program"]');
const fab = await page.evaluate(() => { const f = document.getElementById('mAddTaskBtn').getBoundingClientRect(); const n = document.getElementById('congScreensBottom').getBoundingClientRect(); return f.bottom <= n.top; });
ok('плавающая кнопка над нижней панелью', fab, JSON.stringify(fabOverNav.n));
await page.screenshot({ path: '/tmp/congress-u2-phone.png' });
ok('на телефоне метка языка у программы видна', await chip('[data-screen-panel="program"] .head').isVisible());
await page.click('#congScreensBottom [data-screen="letters"]');
await page.locator('#lettersList [data-open]').first().click();
await settle(300);
ok('шапка предпросмотра с меткой не шире экрана', await page.evaluate(() => { const h = document.querySelector('#letterDialog .modal-head'); return h.scrollWidth <= h.clientWidth + 1; }));
await page.screenshot({ path: '/tmp/congress-u4-phone.png' });
await page.evaluate(() => document.getElementById('letterDialog').close());
await page.click('#congScreensBottom [data-screen="program"]');

console.log('\n5а. Окно «Шаблон для всех»');
{
  const w = templateWindow(page);
  const ID = 'sys.congress.assignment.invitation';
  const paper = () => page.innerText('#letterPreview');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() => { CWDocLang.set('uk'); CWSender.set({ name: 'Иван Пример', address: 'Прага, 1' }); });
  await page.click('#congScreens [data-screen="letters"]');
  await page.locator('#lettersList [data-open]').first().click();
  await settle(300);
  await w.open('#composerTemplateBtn');
  await page.screenshot({ path: '/tmp/congress-template-window.png' });
  const lang = await w.lang();
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const seen = await w.preview();
  ok('предпросмотр — то же письмо, что под окном', norm(seen.text) === norm(await paper()), norm(seen.text).slice(0, 160));
  ok('оформление — как в письме, скобок нет', !/[{}]/.test(seen.text) && seen.html.includes((await page.innerHTML('#letterPreview .letter-page')).trim()), seen.html.slice(0, 200));
  await w.type(' ПРОБА-ВСЕМ');
  cw.length = 0; cwAnswer = false;
  await page.keyboard.press('Escape');
  await settle(300);
  ok('Escape — вопрос, окно и письмо на месте', cw.length === 1 && (await w.isOpen()) && await page.locator('#letterDialog').evaluate((d) => d.open), JSON.stringify(cw));
  cwAnswer = true;
  await w.save();
  await w.close();
  ok('письмо обновилось само', /ПРОБА-ВСЕМ/.test(await paper()));
  ok('в базе — шаблон с переменными', /ПРОБА-ВСЕМ/.test(await w.stored(ID, lang)) && /\{\{/.test(await w.stored(ID, lang)));
  await page.click('#composerEditBtn');
  /* Шапка — вправо сама: в поле, как на бумаге; кнопка ставит её влево. */
  const PIECE = (i) => `#letterPreview .ed__area > div:nth-child(${i})`;
  const align = (sel) => page.evaluate((s) => getComputedStyle(document.querySelector(s)).textAlign, sel);
  const caret = (sel, end) => page.evaluate(([s, e]) => {
    const r = document.createRange(); r.selectNodeContents(document.querySelector(s)); r.collapse(!e);
    const g = getSelection(); g.removeAllRanges(); g.addRange(r);
  }, [sel, end]);
  const field = () => page.evaluate(() => [...document.querySelectorAll('#letterPreview .ed__area > div')].map((d) => (d.dataset.edAlign || 'left') + '|' + (d.dataset.edList || '') + '|' + d.textContent));
  const first = await page.evaluate(() => [...document.querySelectorAll('#letterPreview .ed__area > div')].findIndex((d) => !d.textContent));
  ok('шапка в поле — справа, текст — слева', first > 0 && (await align(PIECE(1))) === 'right' && !['right'].includes(await align(PIECE(first + 2))), JSON.stringify(await field()).slice(0, 300));
  await page.screenshot({ path: '/tmp/congress-letter-field.png' });
  await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); await page.keyboard.type('С НУЛЯ');
  ok('очистили и пишут заново — первая строка справа', JSON.stringify(await field()) === '["right||С НУЛЯ"]', JSON.stringify(await field()));
  while (await page.locator('#letterPreview [data-ed-act="undo"]').isEnabled()) await page.click('#letterPreview [data-ed-act="undo"]');
  await caret(PIECE(first), true);
  await page.keyboard.press('Enter'); await page.keyboard.type('ТЕЛ');
  await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await page.keyboard.type('НОВЫЙ АБЗАЦ');
  const typed = await field();
  ok('Enter в шапке — ещё строка справа, после пустой — уже слева', typed.includes('right||ТЕЛ') && typed.includes('left||НОВЫЙ АБЗАЦ'), JSON.stringify(typed).slice(0, 400));
  await page.keyboard.press('Enter'); await page.keyboard.type('- первый'); await page.keyboard.press('Enter'); await page.keyboard.type('второй РАЗОВО');
  await caret(PIECE(1));
  await page.click('#letterPreview [data-ed-act="left"]');
  ok('кнопка ставит строку шапки влево', (await align(PIECE(1))) !== 'right' && (first < 2 || (await align(PIECE(2))) === 'right'));
  await page.click('#composerEditBtn');
  const sheet = await page.innerHTML('#letterPreview .letter-page');
  ok('на листе — то же: влево, вправо, список', (await align('#letterPreview .letter-page p')) === 'left' && /^<p class="letter-header" style="text-align: ?left; ?margin-bottom: ?0(px;)?">/.test(sheet) && /text-align:\s*right/.test(sheet) && /<ul[^>]*><li>первый<\/li><li>второй РАЗОВО<\/li><\/ul>/.test(sheet), sheet.slice(0, 500));
  await page.screenshot({ path: '/tmp/congress-letter-sheet.png' });
  await page.click('#composerSaveBtn'); await settle(400);
  const kept = await page.evaluate(() => CWDocs.listAll({ module: 'congress-project' }).then((l) => { const d = l.find((x) => x.edited); return d && { body: d.body, card: CWDocsView.cardHtml(d), plain: CWDocsView.plainText(d) }; }));
  ok('архив: разовая правка — с оформлением', !!kept && kept.body.startsWith('<< ') && /<li>первый<\/li>/.test(kept.card) && kept.plain.includes('• первый') && !/<<|>>/.test(kept.plain), JSON.stringify(kept).slice(0, 400));
  await w.open('#composerTemplateBtn');
  await w.type(' ЕЩЁ');
  await w.save();
  await w.close();
  ok('разовая правка осталась, об этом сказано', /РАЗОВО/.test(await paper()) && !/ЕЩЁ/.test(await paper()) && await page.locator('#letterDialog .cw-toast').isVisible());
  await page.setViewportSize({ width: 430, height: 900 });
  await settle(200);
  await page.screenshot({ path: '/tmp/congress-composer-phone.png' });
  await w.open('#composerTemplateBtn');
  ok('430: окно не шире экрана', await w.fits());
  await page.screenshot({ path: '/tmp/congress-template-window-phone.png' });
  await w.close();
  await page.evaluate(() => document.getElementById('letterDialog').close());
}

console.log('\n6. Без системных окон');
ok('системных alert/confirm/prompt не было', native === 0, native);
ok('ошибок на странице нет', errors.length === 0, errors.join(' | '));

await browser.close();
server.close();
console.log(failed ? '\n✗ Провалов: ' + failed : '\n✓ Конгрессы: системных окон нет, «Отменить» и общий диалог работают');
process.exit(failed ? 1 : 0);
