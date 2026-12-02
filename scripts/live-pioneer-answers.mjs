#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/live-pioneer-answers.mjs
 *
 * Вариант B (02.12.2026): «Регистрация учащихся» — вкладка «Ответы» раздела
 * «Учащиеся» (старая ссылка #registration ведёт туда); «Рассылка» — тоже вкладка
 * «Учащихся» (#dispatch), карточки собраний «отправлено → все ответили»;
 * настройки анкеты в «Рассылке»; ручной ответ
 * сразу ложится в карточку (новый — с пометкой «нет в списке филиала»,
 * совпадение — с вопросом); «не разобранная» регистрация переносится
 * только кнопкой; пометка снимается сохранением карточки.
 *
 *   node scripts/live-pioneer-answers.mjs   (playwright-core + Chromium)
 */
import { onCwDialog } from './lib/cw-dialog.mjs';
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

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'ru-RU', serviceWorkers: 'block', acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
const dialogs = [];
page.on('pageerror', (e) => errors.push(String(e)));
await onCwDialog(page, ({ type, message }) => { dialogs.push({ type, message }); return true; });
await page.goto(BASE + '/pioneer-school/index.html#dispatch', { waitUntil: 'load' });
await page.waitForSelector('#dispatch-form-settings', { timeout: 15000 });
const go = async (route) => { await page.evaluate((r) => { location.hash = r; }, route); await page.waitForTimeout(400); };
const students = () => page.evaluate(async () => (await Students.list()).map((s) => ({ id: s.id, name: Students.fullName(s), status: s.status, origin: s.origin, unl: s.originUnconfirmed })));

console.log('\n1. Настройки анкеты — в «Рассылке»');
ok('панель раскрыта при пустом сроке', await page.$eval('#dispatch-form-settings', (d) => d.open));
ok('в «Ответах» настроек нет', await page.$eval('#students-answers', (s) => !s.querySelector('#reg-cfg-deadline, #save-reg-config-btn')));
ok('пункта «Регистрация» в меню нет', !(await page.$('.nav-item[data-route="registration"]')));
await page.fill('#reg-cfg-deadline', '2027-02-01');
await page.click('#save-reg-config-btn');
await page.waitForTimeout(300);
ok('срок сохранён', (await page.evaluate(async () => (await Registration.getConfig()).deadline)) === '2027-02-01');
ok('#dispatch → «Учащиеся › Рассылка»', await page.evaluate(() => location.hash === '#students' && !document.querySelector('#students-dispatch').hidden));
ok('пункта «Рассылка» в меню нет', !(await page.$('.nav-item[data-route="dispatch"]')));
ok('отдельного экспорта регистраций нет', !(await page.$('#export-reg-pdf, #export-reg-csv')));

console.log('\n2. Ручной ответ — сразу в карточку');
await page.evaluate(async () => {
  await Students.save({ id: DB.uid(), classId: null, values: { lastName: 'Иванов', firstName: 'Иван' }, origin: 'branchList', status: 'invited', textbookLanguages: ['ru'] });
});
await go('registration');
ok('#registration → «Учащиеся › Ответы»', await page.evaluate(() => location.hash === '#students' && !document.querySelector('#students-answers').hidden));
const fillManual = async (last, first) => {
  await page.fill('#reg-lastname', last); await page.fill('#reg-firstname', first);
  await page.fill('#reg-email', 'a@b.c'); await page.fill('#reg-phone', '+1');
  await page.selectOption('#reg-attending', 'yes');
  await page.click('#add-registration-btn');
};
await fillManual('Петров', 'Пётр');
await page.waitForTimeout(500);
let list = await students();
const petrov = list.find((s) => s.name.includes('Петров'));
ok('новый пионер заведён', !!petrov);
ok('пометка «нет в списке филиала»', petrov && petrov.unl === true && petrov.origin === 'otherCongregation', JSON.stringify(petrov));
ok('статус «придёт»', petrov && petrov.status === 'willCome');

await fillManual('Иванов', 'Иван');
await page.waitForSelector('#active-modal [data-choice="update"]', { timeout: 5000 });
await page.click('#active-modal [data-choice="update"]');
await page.waitForTimeout(500);
list = await students();
const ivanov = list.filter((s) => s.name.includes('Иванов'));
ok('совпадение обновлено, не задвоено', ivanov.length === 1 && ivanov[0].status === 'willCome' && !ivanov[0].unl, JSON.stringify(ivanov));
ok('все регистрации разобраны', await page.evaluate(async () => (await Registration.list()).every((r) => r.convertedToStudentId)));

console.log('\n3. «Не разобрано» — перенос вручную');
await page.evaluate(async () => {
  await DB.put('registrations', { id: DB.uid(), lastName: 'Сидорова', firstName: 'Анна', email: 'x@y.z', phone: '+2', congregation: 'Прага', attending: 'yes', languages: ['ru'], format: [], submittedAt: new Date().toISOString() });
});
await go('dashboard'); await go('students');
ok('на ярлыке «Ответы» — счётчик', (await page.textContent('#st-answers-count')).includes('1'));
await page.click('#st-tab-answers'); await page.waitForTimeout(300);
ok('строка помечена «не разобрано»', await page.$eval('#registrations-table', (t) => /не разобрано/.test(t.textContent)));
ok('карточка не создана молча', !(await students()).some((s) => s.name.includes('Сидорова')));
await page.click('#registrations-table .convert-reg');
await page.waitForTimeout(600);
ok('перенесено по кнопке', (await students()).some((s) => s.name.includes('Сидорова') && s.unl));
ok('счётчик обнулился', (await page.textContent('#st-answers-count')) === '');
ok('один «Экспорт…» в разделе', (await page.$$('#route-students [id$="export-btn"], #open-export-picker-btn')).length === 1);

await page.keyboard.press('Escape').catch(() => {});
console.log('\n4. Происхождение уточняется в карточке');
await page.evaluate((id) => openPioneerCard(id), petrov.id);
await page.waitForSelector('#pc-save');
ok('подсказка в карточке', !!(await page.$('.ps-unlisted-hint')));
await page.selectOption('#pc-origin', 'otherCircuit');
await page.click('#pc-save');
await page.waitForTimeout(500);
const after = (await students()).find((s) => s.id === petrov.id);
ok('пометка снята, происхождение сохранено', after && !after.unl && after.origin === 'otherCircuit', JSON.stringify(after));

console.log('\n5. Карточка собрания в «Рассылке»');
await page.evaluate(async () => {
  for (const s of await Students.list()) await Students.saveCard(s.id, { values: { congregation: 'Вена' } }, { source: 'test' });
  await Students.save({ id: DB.uid(), classId: null, values: { lastName: 'Шмидт', firstName: 'Анна', congregation: 'Вена' }, origin: 'branchList', status: 'invited', textbookLanguages: ['ru'] });
});
await go('dashboard'); await go('dispatch');
await page.waitForSelector('.ps-dispatch-card');
ok('сводка: 1 собрание', (await page.textContent('#dispatch-stats')).includes('1'));
await page.click('.ps-dispatch-card .dispatch-pick');
await page.waitForSelector('#dispatch-mark');
await page.fill('#dispatch-sent-date', '2026-11-01');
await page.click('#dispatch-mark');
await page.waitForTimeout(500);
const cardText = await page.textContent('.ps-dispatch-card');
ok('после отметки — «ждём ответы» и «Молчат: Шмидт»', /ждём ответы|просрочено/.test(cardText) && /Молчат:.*Шмидт/.test(cardText), cardText);
ok('кнопка «Загрузить ответ» в карточке', !!(await page.$('.ps-dispatch-card .dispatch-upload')));
await page.click('.ps-dispatch-card .dispatch-answers');
await page.waitForTimeout(400);
ok('«Ответили n из m →» открывает «Ответы» с фильтром', await page.evaluate(() => !document.querySelector('#students-answers').hidden && !document.querySelector('#answers-filter').hidden && /Вена/.test(document.querySelector('#answers-filter-label').textContent)));
await page.click('#st-tab-answers'); await page.waitForTimeout(300);
ok('ярлык «Ответы» снимает фильтр', await page.$eval('#answers-filter', (e) => e.hidden));

ok('без ошибок страницы', !errors.length, errors.join(' | '));
await browser.close();
server.close();
console.log(failed ? `\n✗ ${failed} провал(ов)` : '\n✓ live-pioneer-answers: всё прошло');
process.exit(failed ? 1 : 0);
