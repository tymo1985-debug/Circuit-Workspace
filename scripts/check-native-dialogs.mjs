#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/check-native-dialogs.mjs
 *
 * Храповик системных окон браузера alert/confirm/prompt (аудит 09, U5).
 * Модули переходят на общий диалог `shared/dialog.js` (CWDialog) по одному
 * за выпуск. Перешедший модуль — ноль вызовов навсегда; у остальных число
 * вызовов может только уменьшаться: подняли — провал, снизили — опустите
 * потолок здесь же в том же выпуске.
 *
 * Зачем: в Chrome с «запретить диалоги на этой странице» confirm() молча
 * отвечает «нет», а alert() с текстом ошибки исчезает; кнопки — на языке
 * браузера, а не интерфейса.
 *
 *   node scripts/check-native-dialogs.mjs
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Потолок вызовов на модуль. 0 — модуль переведён на CWDialog. */
const CEILING = {
  journal: 0,
  'pioneer-school': 62,
  'congress-project': 30,
  'circuit-planner': 0,
  documents: 9,
  appointments: 1,
  archive: 1,
};

const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
/* Через глобальный объект тоже: `root.confirm(` в archive-year.js Клиндария
   прежний шаблон (только `window.`) не видел. */
const CALL = /(^|[^\w.$])(?:(?:window|self|root|global|globalThis|top|parent)\.)?(alert|confirm|prompt)\s*\(/g;

function files(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name === 'vendor' || name === 'node_modules' || name.startsWith('.')) continue;
    const st = statSync(p);
    if (st.isDirectory()) out.push(...files(p));
    else if (/\.(js|html)$/.test(name) && !/\.min\.js$/.test(name) && !/^(sw|service-worker)\.js$/.test(name)) out.push(p);
  }
  return out;
}

let failed = 0;
console.log('\nСистемные окна alert/confirm/prompt по модулям');
for (const [mod, ceiling] of Object.entries(CEILING)) {
  let n = 0;
  const where = [];
  for (const f of files(join(ROOT, mod))) {
    const src = strip(readFileSync(f, 'utf8'));
    const hits = [...src.matchAll(CALL)];
    if (hits.length) { n += hits.length; where.push(relative(ROOT, f) + ' ×' + hits.length); }
  }
  const okDone = n <= ceiling;
  if (!okDone) failed++;
  const label = mod + ': ' + n + (ceiling === 0 ? ' (переведён на CWDialog — должно быть 0)' : ' из потолка ' + ceiling);
  console.log((okDone ? '  ✓ ' : '  ✗ ') + label + (okDone ? '' : ' — ' + where.join(', ')));
  if (okDone && n < ceiling) console.log('    ↓ можно опустить потолок до ' + n);
}

console.log(failed ? '\n✗ Провалов: ' + failed : '\n✓ Храповик системных окон соблюдён');
process.exit(failed ? 1 : 0);
