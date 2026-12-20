#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/build-congress-pdf-glyphs.mjs
 *
 * Пополнение таблицы распознавания кириллицы PDF-программок
 * (congress-project/js/pdf-glyphs.js). НЕ входит в гейт: нужен образец PDF и
 * его эталонный текст, а они в репозитории не хранятся (публикации jw.org).
 *
 * Шрифты WtCy* в программках кодируют буквы по-своему, а заглавные получают
 * коды заново в каждом документе. Поэтому ключ таблицы — отпечаток контура
 * глифа (pathHash из js/pdf-extract.js): у буквы одного шрифта он одинаков в
 * любом документе. Скрипт сопоставляет глифы образца с эталонным текстом
 * построчно и дописывает новые контуры; противоречие с уже записанным —
 * ошибка, таблица не меняется.
 *
 *   npm i --no-save pdfjs-dist@2.16.105   (та же версия, что shared/vendor)
 *   node scripts/build-congress-pdf-glyphs.mjs образец.pdf эталон.txt [--write]
 *
 * Эталон: «#N» — начало страницы N, дальше по строке на каждую строку PDF,
 * в которой есть кириллический шрифт, сверху вниз, как она напечатана
 * (вертикальной черты «|» в PDF нет — её не писать). Страницы без «#N»
 * пропускаются.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TABLE = path.join(ROOT, 'congress-project/js/pdf-glyphs.js');
const require = createRequire(import.meta.url);
const [pdfFile, truthFile] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const WRITE = process.argv.includes('--write');
if (!pdfFile || !truthFile) { console.error('usage: build-congress-pdf-glyphs.mjs file.pdf truth.txt [--write]'); process.exit(2); }

let lib;
try { lib = require('pdfjs-dist/legacy/build/pdf.js'); } catch (e) { console.error('нужен pdfjs-dist@2.16.105: npm i --no-save pdfjs-dist@2.16.105'); process.exit(2); }
const { extractPdf } = await import(pathToFileURL(path.join(ROOT, 'congress-project/js/pdf-extract.js')));
const { pageLines, isCyFont } = await import(pathToFileURL(path.join(ROOT, 'congress-project/js/pdf-program.js')));
const { GLYPHS } = await import(pathToFileURL(TABLE));

const table = { ...GLYPHS };
const doc = await extractPdf(lib, fs.readFileSync(pdfFile));
const truth = {};
let cur = null;
for (const l of fs.readFileSync(truthFile, 'utf8').split('\n')) {
  if (/^#\d+$/.test(l.trim())) { cur = +l.trim().slice(1); truth[cur] = []; continue; }
  if (cur != null && l.trim()) truth[cur].push(l.trim());
}
const DECOMP = { 'ї': 'і', 'Ї': 'І', 'ё': 'е', 'Ё': 'Е' };
let errors = 0, added = 0;
const put = (h, ch, ctx) => {
  if (table[h] !== undefined && table[h] !== ch) { console.log(`ПРОТИВОРЕЧИЕ ${h}: «${table[h]}» ≠ «${ch}» — ${ctx}`); errors++; return; }
  if (table[h] === undefined) added++;
  table[h] = ch;
};
// Диакритика (ї, ё) стоит отдельным глифом над строкой: короткая «строка»
// из одинаковых глифов кириллицы прямо над другой строкой.
for (const p of doc.pages) {
  const pre = pageLines(p, table);
  for (const L of pre) {
    if (L.glyphs.length > 4 || !L.glyphs.every(g => isCyFont(g.font) && g.hash === L.glyphs[0].hash)) continue;
    if (table[L.glyphs[0].hash] !== undefined && table[L.glyphs[0].hash] !== '\u0308') continue;
    if (pre.some(B => B !== L && B.glyphs.length > 4 && L.y - B.y > 0.2 * B.size && L.y - B.y < 1.1 * B.size)) put(L.glyphs[0].hash, '\u0308', 'диакритика');
  }
}
for (const p of doc.pages) {
  const T = truth[p.num];
  if (!T) continue;
  const lines = pageLines(p, table).filter(L => L.cy && !L.orphanAccent);
  if (lines.length !== T.length) { console.log(`стр. ${p.num}: строк в PDF ${lines.length}, в эталоне ${T.length}`); errors++; continue; }
  lines.forEach((L, i) => {
    const chars = [...T[i].replace(/\s+/g, '')];
    if (chars.length !== L.glyphs.length) { console.log(`стр. ${p.num}, строка ${i + 1}: глифов ${L.glyphs.length}, букв ${chars.length} — «${T[i]}»`); errors++; return; }
    L.glyphs.forEach((g, j) => {
      if (!isCyFont(g.font)) return;
      let ch = chars[j];
      if (g.accents && DECOMP[ch]) ch = DECOMP[ch];
      put(g.hash, ch, T[i]);
    });
  });
}
console.log(`новых контуров: ${added}, всего: ${Object.keys(table).length}, ошибок: ${errors}`);
if (errors) process.exit(1);
if (WRITE && added) {
  const keys = Object.keys(table).sort((a, b) => table[a].localeCompare(table[b]) || a.localeCompare(b));
  const body = keys.map(k => `  "${k}": ${JSON.stringify(table[k])},`).join('\n');
  const head = fs.readFileSync(TABLE, 'utf8').split('export const GLYPHS')[0];
  fs.writeFileSync(TABLE, `${head}export const GLYPHS = {\n${body}\n};\n`);
  console.log('записано:', path.relative(ROOT, TABLE));
}
