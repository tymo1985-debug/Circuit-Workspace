#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/check-pioneer-app-split.mjs
 *
 * Разрезка pioneer-school/js/app.js (аудит 09, Ф5 п.3, Школа 1.35.1): экраны —
 * классические сценарии js/app/*.js с общей глобальной областью, js/app.js —
 * маршруты, общие помощники и запуск. Проверка стережёт то, что при такой форме
 * ломается молча:
 *  - каждый файл ниже порога крупного файла (150K символов), в KNOWN_LARGE нет;
 *  - index.html подключает каждый файл ровно один раз, экраны — до app.js,
 *    sw.js кладёт каждый в прекэш; на диске нет файла, которого нет в разметке;
 *  - верхнеуровневое имя объявлено ровно в одном файле (повтор function —
 *    тихая подмена, повтор let/const — SyntaxError на старте);
 *  - при загрузке (инициализаторы и выражения верхнего уровня) не зовётся
 *    функция из ДРУГОГО файла — порядок подключения не должен ничего решать;
 *  - запуск — DOMContentLoaded и CWUpdate.init ровно по одному разу, в app.js.
 *
 *   node scripts/check-pioneer-app-split.mjs   (acorn)
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as acorn from 'acorn';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let failed = 0;
const ok = (label, cond, extra) => {
  if (cond) { console.log('  ✓ ' + label); return; }
  failed++;
  console.log('  ✗ ' + label + (extra === undefined ? '' : ' — ' + extra));
};
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

const SCREENS = readdirSync(join(ROOT, 'pioneer-school/js/app')).filter((n) => n.endsWith('.js')).sort()
  .map((n) => 'pioneer-school/js/app/' + n);
const FILES = SCREENS.concat(['pioneer-school/js/app.js']);
const rel = (f) => f.replace('pioneer-school/', '');
const LIMIT = 150 * 1024; // порог JS_WARN check-context-budget.mjs (символы)

console.log('\n1. Файлы и бюджет контекста');
ok('экранов не меньше десяти (разрезка не откатилась)', SCREENS.length >= 10, String(SCREENS.length));
const known = (read('scripts/check-context-budget.mjs').match(/const KNOWN_LARGE = new Set\(\[([\s\S]*?)\]\)/) || [])[1] || '';
for (const f of FILES) ok(`${f}: ${(read(f).length / 1024).toFixed(1)}K символов < 150K`, read(f).length < LIMIT);
ok('файлы Школы не в KNOWN_LARGE (кроме словаря)', !/pioneer-school\/js\//.test(strip(known)));
ok('js/app.js — компактный (< 30K)', read('pioneer-school/js/app.js').length < 30 * 1024);

console.log('\n2. Подключение и прекэш');
const html = read('pioneer-school/index.html').replace(/<!--[\s\S]*?-->/g, '');
const srcs = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map((m) => m[1]);
const pos = (s) => srcs.indexOf(s);
for (const f of FILES) ok('index.html: ' + rel(f) + ' ровно один раз', srcs.filter((s) => s === rel(f)).length === 1);
ok('index.html: каждый js/app/*.js на диске подключён (нет сирот)', srcs.filter((s) => s.startsWith('js/app/')).length === SCREENS.length);
ok('порядок: экраны → app.js', SCREENS.every((f) => pos(rel(f)) < pos('js/app.js')));
ok('экраны — после модулей данных (js/modules/*, js/db.js)', SCREENS.every((f) => pos(rel(f)) > pos('js/db.js') && pos(rel(f)) > pos('js/modules/schools.js')));
ok('ни один файл не подключён как модуль/defer/async', !FILES.some((f) => new RegExp('<script[^>]*src="' + rel(f) + '"[^>]*(type="module"|defer|async)').test(html)));
const sw = read('pioneer-school/sw.js');
for (const f of FILES) ok('sw.js прекэширует ' + rel(f), sw.includes("'./" + rel(f) + "'"));

console.log('\n3. Имена: объявлены один раз, при загрузке не зовутся чужие');
const owner = {}; // имя → файлы
const parsed = {};
for (const f of FILES) {
  const ast = acorn.parse(read(f), { ecmaVersion: 2022 });
  parsed[f] = ast;
  for (const n of ast.body) {
    const names = n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration' ? [n.id.name]
      : n.type === 'VariableDeclaration' ? n.declarations.map((d) => d.id.name).filter(Boolean) : [];
    for (const name of names) (owner[name] = owner[name] || []).push(f);
  }
}
const dupes = Object.entries(owner).filter(([, fs]) => fs.length > 1).map(([n, fs]) => n + ' ← ' + fs.map(rel).join(', '));
ok('верхнеуровневое имя объявлено ровно в одном файле', dupes.length === 0, dupes.join('; '));
ok('верхний уровень без import/export', FILES.every((f) => parsed[f].body.every((n) => !/^(Import|Export)/.test(n.type))));

// Код, выполняемый при загрузке: инициализаторы и выражения верхнего уровня, без тел функций.
const loadCalls = (node, out) => {
  if (!node || typeof node.type !== 'string') return out;
  if (/^(Function|Arrow)/.test(node.type)) return out;
  if (node.type === 'CallExpression' && node.callee.type === 'Identifier') out.push(node.callee.name);
  for (const k of Object.keys(node)) {
    const v = node[k];
    if (Array.isArray(v)) v.forEach((c) => loadCalls(c, out));
    else if (v && typeof v.type === 'string') loadCalls(v, out);
  }
  return out;
};
for (const f of FILES) {
  const calls = [];
  for (const n of parsed[f].body) {
    if (n.type === 'VariableDeclaration') n.declarations.forEach((d) => loadCalls(d.init, calls));
    else if (n.type === 'ExpressionStatement') loadCalls(n.expression, calls);
  }
  const foreign = [...new Set(calls)].filter((c) => owner[c] && !owner[c].includes(f));
  ok(f + ': при загрузке не зовёт функции из других файлов', foreign.length === 0, foreign.join(', '));
}

console.log('\n4. Запуск — один раз, в app.js');
const all = FILES.map((f) => strip(read(f))).join('\n');
const appCode = strip(read('pioneer-school/js/app.js'));
ok('DOMContentLoaded — ровно один раз (app.js)', (all.match(/DOMContentLoaded/g) || []).length === 1 && /DOMContentLoaded/.test(appCode));
ok('CWUpdate.init — ровно один раз (app.js)', (all.match(/CWUpdate\.init\(/g) || []).length === 1 && /CWUpdate\.init\(/.test(appCode));
ok('hashchange слушается один раз (app.js)', (all.match(/addEventListener\('hashchange'/g) || []).length === 1 && /addEventListener\('hashchange'/.test(appCode));
ok('APP_VERSION — только из CW_MODULES, одно объявление (app.js)', owner.APP_VERSION && owner.APP_VERSION.length === 1 && owner.APP_VERSION[0] === 'pioneer-school/js/app.js');

console.log(failed ? `\n✗ Провалов: ${failed}` : '\n✓ Разрезка app.js Школы — все проверки пройдены');
process.exit(failed ? 1 : 0);
