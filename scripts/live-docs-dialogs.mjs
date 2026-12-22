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

/* ───────────── Переменные — блоки (фаза 1б, 22.12.2026) ───────────── */
console.log('\n4б. Документы: переменные — блоки');
const VISIT = 'sys.visit.group.letter';
const bodyOf = (p, id, lang) => p.evaluate(([i, l]) => CWDB.templates.get(i).then((r) => (r && r.translations[l] && r.translations[l].body) || null), [id, lang]);
/* fill() пишет в первый абзац письма — обёртка <div> остаётся. */
const lineOf = async (p, id, lang) => ((await bodyOf(p, id, lang)) || '').replace(/^<div>([^]*)<\/div>$/, '$1').replace(/&nbsp;/g, ' ');
const openTpl = async (p, id) => {
  await p.goto(BASE + '/documents/index.html#template/' + id, { waitUntil: 'load' });
  await p.reload({ waitUntil: 'load' });
  await p.waitForSelector('#screenEditor:not([hidden])');
  await settle(400);
};
const langOf = (p) => p.evaluate(() => document.querySelector('#edLangMenuCurrent').textContent.toLowerCase());
const save = async (p) => { await p.click('#edSaveBtn'); await p.waitForFunction(() => { const el = document.querySelector('#edSaveStatus'); return el.textContent.trim() && !el.dataset.state; }); };
const caretAt = (p, sel, text, off) => p.evaluate(([s, t, o]) => {
  const w = document.createTreeWalker(document.querySelector(s), 4);
  while (w.nextNode()) {
    const i = w.currentNode.data.indexOf(t);
    if (i < 0) continue;
    document.querySelector(s).focus();
    getSelection().collapse(w.currentNode, i + o);
    return true;
  }
  return false;
}, [sel, text, off]);
const pal = (token) => '#edVarsList [data-ed-token="' + token + '"]';
const drag = async (p, from, x, y) => {
  const a = await p.locator(from).boundingBox();
  await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await p.mouse.down();
  await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2 + 12, { steps: 3 });
  await p.mouse.move(x, y, { steps: 6 });
};

await openTpl(page, VISIT);
const VL = await langOf(page);
const original = await page.evaluate(([i, l]) => CW_BUILTIN_TEMPLATES.find((x) => x.id === i).translations[l].body, [VISIT, VL]);
ok('старые записи {start_date} показаны названиями', (await page.locator('#edRte .ed-var').count()) >= 2 && !/[{}]/.test(await page.innerText('#edRte')));
await save(page);
ok('«открыл — сохранил»: в базе та же строка', (await bodyOf(page, VISIT, VL)) === original);

await page.fill('#edRte', 'Начало конец');
await caretAt(page, '#edRte', 'Начало ', 7);
await page.click(pal('{{congregation.name}}'));
await page.keyboard.type('и ');
await save(page);
ok('нажатие вставило у курсора, печать продолжается после блока', (await lineOf(page, VISIT, VL)) === 'Начало {{congregation.name}}и конец', await lineOf(page, VISIT, VL));
await page.click('#edVarsSearch');
await page.keyboard.type('окончан');
ok('поиск сузил панель', (await page.locator('#edVarsList [data-ed-token]').count()) === 1);
await page.locator('#edVarsList [data-ed-token]').first().click();
const live = () => page.evaluate(() => { const c = document.querySelector('#edRte').cloneNode(true); c.querySelectorAll('.ed-var').forEach((v) => v.replaceWith('[' + v.getAttribute('data-ed-token').slice(2, -2) + ']')); return c.textContent; });
ok('после поиска вставка — туда же, где был курсор', (await live()) === 'Начало [congregation.name]и [visit.endDate]конец', await live());
await page.keyboard.press('Backspace');
ok('Backspace стёр блок целиком', (await live()) === 'Начало [congregation.name]и конец', await live());
await page.keyboard.press('Control+z');
ok('Ctrl+Z вернул блок', (await page.locator('#edRte .ed-var').count()) === 2);
await page.keyboard.press('Control+Shift+z');
ok('Ctrl+Shift+Z — снова стёрт', (await page.locator('#edRte .ed-var').count()) === 1);
await page.fill('#edVarsSearch', '');

const box = await page.evaluate(() => { const r = document.createRange(); let el = document.querySelector('#edRte'); while (el.nodeType !== 3) el = el.firstChild; r.setStart(el, 3); r.setEnd(el, 4); const b = r.getBoundingClientRect(); return { x: b.left + 1, y: b.top + b.height / 2 }; });
await drag(page, pal('{{visit.startDate}}'), box.x, box.y);
ok('во время перетаскивания видно место вставки', await page.locator('.ed-drop').isVisible());
await page.mouse.up();
await save(page);
ok('блок мышью встал в указанное место', (await lineOf(page, VISIT, VL)) === 'Нач{{visit.startDate}}ало {{congregation.name}}и конец', await lineOf(page, VISIT, VL));
ok('следов перетаскивания не осталось', (await page.locator('.ed-drop, .ed-var--ghost').count()) === 0);
const tail = await page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('#edRte')); const b = r.getBoundingClientRect(); return { x: b.right - 1, y: b.bottom - 6 }; });
await drag(page, '#edRte .ed-var >> nth=0', tail.x, tail.y);
await page.mouse.up();
await save(page);
ok('блок внутри текста переехал, а не размножился', (await lineOf(page, VISIT, VL)) === 'Начало {{congregation.name}}и конец{{visit.startDate}}', await lineOf(page, VISIT, VL));
await drag(page, pal('{{visit.startDate}}'), 5, 5);
await page.mouse.up();
ok('бросили мимо текста — ничего не вставлено', (await page.locator('#edRte .ed-var').count()) === 2);

await page.fill('#edRte', 'Дата {{visit.startDat}} и {{assignment.title}} и {{ visit.endDate }}');
ok('опечатка и чужая переменная — красные, известная — нет',
  (await page.locator('#edRte .ed-var').count()) === 3 && (await page.locator('#edRte .ed-var--unknown').count()) === 2);
await save(page);
ok('запись с пробелами и неизвестные сохранены дословно', (await lineOf(page, VISIT, VL)) === 'Дата {{visit.startDat}} и {{assignment.title}} и {{ visit.endDate }}', await lineOf(page, VISIT, VL));
await page.fill('#edRte', '');
await page.focus('#edRte');
await page.keyboard.type('А {{today}} Б');
ok('набранная руками переменная стала блоком', (await page.locator('#edRte .ed-var').count()) === 1 && !/[{}]/.test(await page.innerText('#edRte')), await page.innerHTML('#edRte'));
await save(page);
ok('и записана как набрана', (await lineOf(page, VISIT, VL)) === 'А {{today}} Б', await lineOf(page, VISIT, VL));

await page.click('#edTabPages');
await page.locator('#edPagesList .ed-page__text').first().fill('Памятка ');
await page.click(pal('{{visit.endDate}}'));
await save(page);
ok('переменная вставлена и на странице', (await page.evaluate((i) => CWDB.templates.get(i).then((r) => r.pages[0].html), VISIT)).includes('{{visit.endDate}}'));

console.log('\n4в. Документы: текстовый формат');
const SCHOOL = 'sys.school.student.invitation';
await openTpl(page, SCHOOL);
const SL = await langOf(page);
const sText = await page.evaluate(([i, l]) => CW_BUILTIN_TEMPLATES.find((x) => x.id === i).translations[l].body, [SCHOOL, SL]);
await save(page);
ok('«открыл — сохранил»: в базе та же строка', (await bodyOf(page, SCHOOL, SL)) === sText);
await page.fill('#edArea', '');
await page.focus('#edArea');
await page.keyboard.type('раз');
await page.keyboard.press('Enter');
await page.keyboard.press('Enter');
await page.click(pal('{{school.place}}'));
await page.keyboard.press('Enter');
await page.keyboard.type('два');
await save(page);
ok('Enter — это \\n, блок между строками', (await bodyOf(page, SCHOOL, SL)) === 'раз\n\n{{school.place}}\nдва', JSON.stringify(await bodyOf(page, SCHOOL, SL)));
await page.keyboard.press('Control+z');
await page.keyboard.press('Control+z');
await page.keyboard.press('Control+z');
await save(page);
ok('Ctrl+Z по шагам', (await bodyOf(page, SCHOOL, SL)) === 'раз\n\n', JSON.stringify(await bodyOf(page, SCHOOL, SL)));
await page.evaluate(() => {
  const data = new DataTransfer();
  data.setData('text/plain', 'строка 1\r\n{{school.hours}}');
  data.setData('text/html', '<b>строка 1</b><div>{{school.hours}}</div>');
  document.querySelector('#edArea').dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
});
await save(page);
ok('вставка из буфера — только текст, переменная блоком', (await bodyOf(page, SCHOOL, SL)) === 'раз\n\nстрока 1\n{{school.hours}}' && (await page.locator('#edArea .ed-var').count()) === 1, JSON.stringify(await bodyOf(page, SCHOOL, SL)));
const copied = await page.evaluate(() => {
  const el = document.querySelector('#edArea');
  el.focus(); getSelection().selectAllChildren(el);
  const data = new DataTransfer();
  el.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }));
  return data.getData('text/plain');
});
ok('в буфер уходит запись переменной', copied === 'раз\n\nстрока 1\n{{school.hours}}', JSON.stringify(copied));

console.log('\n4г. Документы: письмо с оформлением (Конгрессы)');
const CONG = 'sys.congress.assignment.invitation';
await openTpl(page, CONG);
const CL = await langOf(page);
const cText = await page.evaluate(([i, l]) => CW_BUILTIN_TEMPLATES.find((x) => x.id === i).translations[l].body, [CONG, CL]);
const act = (name) => page.click('[data-ed-act="' + name + '"]');
const raw = () => bodyOf(page, CONG, CL);
ok('знаков не видно, жирный виден', !(await page.innerText('#edArea')).includes('**') && (await page.locator('#edArea b').count()) > 3);
ok('списки и выравнивание есть, шапка стоит вправо сама', (await page.isVisible('#edLists')) && (await page.isVisible('#edAlign')) && await page.evaluate(() => getComputedStyle(document.querySelector('#edArea > div')).textAlign === 'right'));
ok('отменять нечего — кнопки выключены', (await page.isDisabled('[data-ed-act="undo"]')) && (await page.isDisabled('[data-ed-act="redo"]')));
await save(page);
ok('«открыл — сохранил»: в базе та же строка', (await raw()) === cText);
await page.evaluate(() => { const el = document.querySelector('#edArea').lastElementChild; el.parentNode.focus(); getSelection().selectAllChildren(el); getSelection().collapseToEnd(); });
await page.keyboard.press('Enter');
await page.keyboard.type('P. S.');
await save(page);
ok('дописана строка — остальные дословно', (await raw()) === cText + '\nP. S.', JSON.stringify((await raw()).slice(-60)));
await act('undo');
await save(page);
ok('кнопка «Отменить»', (await raw()) === cText + '\n' || (await raw()) === cText, JSON.stringify((await raw()).slice(-40)));
await act('redo');
await save(page);
ok('кнопка «Повторить»', (await raw()) === cText + '\nP. S.');
await page.fill('#edArea', '');
await page.focus('#edArea');
await page.keyboard.type('Дорогой ');
await act('b');
await page.keyboard.type('брат');
await act('b');
await page.keyboard.type(', до ');
await page.click(pal('{{congress.date}}'));
await page.keyboard.type(' **важно** 5 * 3');
await save(page);
ok('жирный кнопкой и набранными знаками', (await raw()) === 'Дорогой **брат**, до {{congress.date}} **важно** 5 * 3' && (await page.locator('#edArea b').count()) === 2, JSON.stringify(await raw()));
await page.focus('#edArea');
await page.keyboard.press('Control+a');
await act('i');
await save(page);
ok('курсив на всё, вместе с переменной', (await raw()) === '*Дорогой **брат**, до {{congress.date}} **важно** 5 * 3*', JSON.stringify(await raw()));
await page.waitForTimeout(300);
ok('предпросмотр рядом — тот же курсив', (await page.locator('#edPreview em').count()) > 0 && !(await page.innerText('#edPreview')).includes('**'), await page.innerHTML('#edPreview'));
await act('i');
await save(page);
ok('повторное нажатие сняло', (await raw()) === 'Дорогой **брат**, до {{congress.date}} **важно** 5 * 3', JSON.stringify(await raw()));

console.log('\n4д. Поле с оформлением: списки и выравнивание');
await page.evaluate(() => {
  const el = document.createElement('div');
  el.id = 'rich'; el.className = 'ed__area'; el.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#fff';
  document.body.appendChild(el);
  self.R = CWDocSurface.create(el, { format: 'text', describe: (p) => ({ known: !!p.ns, key: null, label: p.name, unknownTitle: '?' }), onChange() {} });
  R.setRich({ lists: true, align: true });
});
const set = (v) => page.evaluate((x) => { R.setValue(x); R.el.focus(); getSelection().selectAllChildren(R.el); getSelection().collapseToEnd(); }, v);
const val = () => page.evaluate(() => R.value());
const block = (k) => page.evaluate((x) => R.block(x), k);
const step = async (label, want) => { const got = await val(); ok(label, got === want, JSON.stringify(got)); };
await set('Возьми:');
await page.keyboard.press('Enter');
await page.keyboard.type('- Библию');
await page.keyboard.press('Enter');
await page.keyboard.type('учебник');
await step('«- » начал список, Enter продолжил', 'Возьми:\n- Библию\n- учебник');
await page.keyboard.press('Enter');
await page.keyboard.press('Enter');
await page.keyboard.type('Пока');
await step('Enter в пустом пункте кончил список', 'Возьми:\n- Библию\n- учебник\nПока');
await set('а\n{{today}}\nв');
await page.evaluate(() => getSelection().selectAllChildren(R.el));
await block('ol');
await step('нумерованный список', '1. а\n2. {{today}}\n3. в');
await page.evaluate(() => { const n = R.el.children[1]; getSelection().collapse(n, 0); });
await page.keyboard.press('Backspace');
await step('Backspace в начале пункта снял его', '1. а\n{{today}}\n2. в');
await page.evaluate(() => R.undo());
await step('и отменяется', '1. а\n2. {{today}}\n3. в');
await page.evaluate(() => { const n = R.el.children[2]; getSelection().collapse(n.firstChild, 0); });
await page.keyboard.press('Backspace');
await page.keyboard.press('Backspace');
await step('второй Backspace слил строки', '1. а\n2. {{today}}в');
await set('шапка\nтекст');
await page.evaluate(() => getSelection().collapse(R.el.firstChild.firstChild, 2));
await block('right');
await step('вправо — только эта строка', '>> шапка\nтекст');
await page.keyboard.press('End');
await page.keyboard.press('Enter');
await page.keyboard.type('ещё');
await step('Enter сохранил выравнивание', '>> шапка\n>> ещё\nтекст');
await block('center'); await block('left');
await step('влево — знака нет', '>> шапка\nещё\nтекст');
await set('раз **два** три\n1. пункт\n2. ещё');
const clip = await page.evaluate(() => {
  const data = new DataTransfer();
  const a = R.el.children[0].childNodes[1].firstChild; const b = R.el.children[1].firstChild;
  getSelection().setBaseAndExtent(a, 1, b, 3);
  R.el.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }));
  getSelection().selectAllChildren(R.el); getSelection().collapseToEnd();
  R.el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  return [data.getData('text/plain'), data.getData('application/x-cw-doc')];
});
ok('наружу — без знаков, внутрь — со знаками', JSON.stringify(clip) === JSON.stringify(['ва три\n1. пун', '**ва** три\n1. пун']), JSON.stringify(clip));
await step('вставлено с оформлением', 'раз **два** три\n1. пункт\n2. ещё**ва** три\n3. пун');
await set('**{{today}}**.');
await page.evaluate(() => getSelection().collapse(R.el.firstChild, 1));
await page.keyboard.press('Backspace');
await step('стёрт единственный жирный блок — строка цела', '.');
await set('**раз\nдва** *x*\n  отступ');
await page.keyboard.type('!');
await step('знак через две строки записан в каждой', '**раз**\n**два** *x*\n  отступ!');
await page.evaluate(() => document.querySelector('#rich').remove());

console.log('\n4е. Документы: палец на телефоне');
const phone = await browser.newContext({ viewport: { width: 430, height: 900 }, hasTouch: true, isMobile: true, locale: 'ru-RU' });
const tel = await phone.newPage();
tel.on('pageerror', (e) => errors.push(String(e)));
await openTpl(tel, SCHOOL);
const cdp = await phone.newCDPSession(tel);
const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const swipe = async (x0, y0, x1, y1) => {
  await touch('touchStart', x0, y0);
  for (let i = 1; i <= 10; i++) { await touch('touchMove', x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10); await tel.waitForTimeout(16); }
  await touch('touchEnd');
  await tel.waitForTimeout(300);
};
await tel.fill('#edArea', 'палец');
await tel.evaluate(() => document.activeElement.blur());
const strip = await tel.locator('#edVarsList').boundingBox();
const midY = strip.y + strip.height / 2;
await swipe(strip.x + 300, midY, strip.x + 60, midY);
ok('ход вбок листает ленту, ничего не вставляя', (await tel.evaluate(() => document.querySelector('#edVarsList').scrollLeft)) > 100 && (await tel.locator('#edArea .ed-var').count()) === 0);
await tel.evaluate(() => { document.querySelector('#edVarsList').scrollLeft = 0; });
const word = await tel.evaluate(() => { const r = document.createRange(); r.setStart(document.querySelector('#edArea').firstChild, 0); r.setEnd(document.querySelector('#edArea').firstChild, 1); const b = r.getBoundingClientRect(); return { x: b.left + 1, y: b.top + b.height / 2 }; });
const chip = await tel.locator(pal('{{student.firstName}}')).boundingBox();
const cx = chip.x + chip.width / 2;
const cy = chip.y + chip.height / 2;
await touch('touchStart', cx, cy);
for (let i = 1; i <= 6; i++) { await touch('touchMove', cx, cy + i * 8); await tel.waitForTimeout(16); }
for (let i = 1; i <= 6; i++) { await touch('touchMove', cx + (word.x - cx) * i / 6, cy + 48 + (word.y + 26 - cy - 48) * i / 6); await tel.waitForTimeout(16); }
await touch('touchEnd');
await tel.waitForTimeout(300);
await save(tel);
ok('ход вниз — блок взят и поставлен', (await bodyOf(tel, SCHOOL, await langOf(tel))) === '{{student.firstName}}палец', JSON.stringify(await bodyOf(tel, SCHOOL, await langOf(tel))));
/* После «Сохранить» страница могла прокрутиться — координаты заново. */
const again = await tel.locator(pal('{{student.lastName}}')).boundingBox();
const into = await tel.locator('#edArea').boundingBox();
const hx = again.x + 20;
const hy = again.y + again.height / 2;
await touch('touchStart', hx, hy);
await tel.waitForTimeout(400);
for (let i = 1; i <= 8; i++) { await touch('touchMove', hx + (into.x + 60 - hx) * i / 8, hy + (into.y + 60 - hy) * i / 8); await tel.waitForTimeout(16); }
await touch('touchEnd');
await tel.waitForTimeout(300);
ok('подержал — блок в руке и при ходе наискосок', (await tel.locator('#edArea .ed-var').count()) === 2, await tel.locator('#edArea .ed-var').count());
ok('клавиатура при этом не вызвана', await tel.evaluate(() => !document.activeElement.closest('[data-ed-surface]')));
await phone.close();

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
