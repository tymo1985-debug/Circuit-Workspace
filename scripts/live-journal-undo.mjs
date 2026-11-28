#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/live-journal-undo.mjs
 *
 * Аудит 09 U5, вариант А: в Журнале нет системных окон браузера. Обратимое
 * удаление — сразу и полоса «Удалено · Отменить»; «Отменить» возвращает ту
 * же строку с тем же id. Необратимое (узел) — общий диалог CWDialog.
 * Правила возврата держит слой данных (CWJournal.undo).
 *
 *   node scripts/live-journal-undo.mjs   (playwright-core + Chromium)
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
await onCwDialog(ctx, (d) => { cw.push(d); return cwAnswer; });
const pj = await ctx.newPage();
pj.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
pj.on('pageerror', (e) => errors.push(String(e)));
pj.on('dialog', (d) => { native++; d.dismiss(); });
const J_URL = BASE + '/journal/index.html';
const settle = (ms = 400) => pj.waitForTimeout(ms);
await pj.goto(J_URL); await pj.waitForFunction(() => window.CWJournal && window.CWDialog); await settle(800);

const ids = await pj.evaluate(async () => {
  const J = CWJournal;
  const c = await J.nodes.add({ kind: 'circuit', parentId: J.ROOT_PARENT, label: 'Район U5' });
  const n = await J.nodes.add({ kind: 'congregation', parentId: c, label: 'Пустое U5' });
  const p = await J.projects.add({ circuitId: c, title: 'Тайное имя проекта', body: 'Текст' });
  const v = await J.visits.add({ nodeId: n, dateFrom: '2027-03-14', dateTo: '2027-03-19' });
  const r = await J.visitRecords.add(v, { type: 'note', body: 'Запись посещения' });
  return { c, n, p, v, r };
});
const toastText = () => pj.evaluate(() => { const t = document.querySelector('#cwToastHost .cw-toast'); return t ? t.textContent : ''; });

console.log('\n1. Проект: удаление без вопроса, «Отменить»');
await pj.goto(J_URL + '#districts/' + encodeURIComponent(ids.c) + '/project/' + encodeURIComponent(ids.p)); await settle(800);
const before = await pj.evaluate((id) => CWDB.journalEntries.get(id), ids.p);
await pj.click('#moreBtn'); await pj.click('#moreMenuPanel [data-action="delete"]'); await settle(600);
ok('вопроса нет — ни системного, ни своего', native === 0 && cw.length === 0, native + '/' + cw.length);
ok('проект удалён', (await pj.evaluate((id) => CWDB.journalEntries.get(id), ids.p)) == null);
const tt = await toastText();
ok('полоса «Запись удалена · Отменить»', /Запись удалена/.test(tt) && /Отменить/.test(tt), tt);
ok('в полосе нет названия записи', !/Тайное/.test(tt));
await pj.click('#cwToastHost .cw-toast__action'); await settle(800);
const after = await pj.evaluate((id) => CWDB.journalEntries.get(id), ids.p);
ok('«Отменить» вернул ту же строку', !!after && JSON.stringify(after) === JSON.stringify(before));
ok('экран вернулся на проект', (await pj.evaluate(() => location.hash)).includes('/project/' + ids.p));

console.log('\n2. Слой данных: правила возврата');
const rules = await pj.evaluate(async (ids) => {
  const J = CWJournal, out = {};
  const code = async (f) => { try { await f(); return 'ok'; } catch (e) { return e.message; } };
  const p = await J.undo.take(ids.p);
  out.exists = await code(() => J.undo.restoreEntry(p));
  out.invalid = await code(() => J.undo.restoreEntry({ id: 'x', type: 'alien' }));
  const rec = await J.undo.take(ids.r);
  await J.visitRecords.remove(ids.r);
  await J.visits.complete(ids.v);
  out.readonly = await code(() => J.undo.restoreEntry(rec));
  await J.visits.reopen(ids.v);
  out.reopened = await code(() => J.undo.restoreEntry(rec));
  const orphan = Object.assign({}, rec, { id: rec.id + 'z', nodeId: 'jn_missing' });
  out.gone = await code(() => J.undo.restoreEntry(orphan));
  return out;
}, ids);
ok('занятый id — отказ', rules.exists === 'journal-undo-exists', rules.exists);
ok('чужой тип — отказ', rules.invalid === 'journal-undo-invalid', rules.invalid);
ok('в закрытое посещение — отказ', rules.readonly === 'journal-visit-readonly', rules.readonly);
ok('в открытое посещение — возврат', rules.reopened === 'ok', rules.reopened);
ok('без узла — отказ', rules.gone === 'journal-undo-parent-gone', rules.gone);

console.log('\n3. Узел: свой диалог, «Отмена» ничего не трогает');
await pj.goto(J_URL + '#districts/' + encodeURIComponent(ids.c) + '/congregation/' + encodeURIComponent(ids.n)); await settle(800);
await pj.evaluate(async (ids) => { const rows = await CWDB.journalEntries.getAll(); for (const r of rows) if (r.nodeId === ids.n && r.fields && r.fields.visitId) await CWJournal.visitRecords.remove(r.id); await CWJournal.visits.remove(ids.v); }, ids);
await pj.reload(); await settle(800);
cw.length = 0; cwAnswer = false;
await pj.click('#moreBtn'); await pj.click('#moreMenuPanel [data-action="delete"]'); await settle(600);
ok('показан общий диалог подтверждения', cw.length === 1 && cw[0].type === 'confirm' && /Пустое U5/.test(cw[0].message), JSON.stringify(cw));
ok('«Отмена» — узел цел', !!(await pj.evaluate((id) => CWDB.journalNodes.get(id), ids.n)));
ok('системных окон не было', native === 0, native);
ok('ошибок консоли нет', errors.length === 0, errors.join(' | '));

await browser.close();
server.close();
console.log(failed ? '\n✗ live-journal-undo: провалов ' + failed : '\n✓ live-journal-undo: всё прошло');
process.exit(failed ? 1 : 0);
