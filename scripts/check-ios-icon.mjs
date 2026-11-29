#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/check-ios-icon.mjs
 *
 * Аудит 09, Ф5 п.5 (iPhone) и R5. Статическая часть; живая —
 * scripts/live-ios-icon.mjs (test:release).
 *  - shared/nav.js показывает полосу «своего значка» только при
 *    navigator.standalone === true и без метки хаба `cw-hub-seen`,
 *    «Понятно» пишет `cw-ios-icon-ack`;
 *  - hub.js ставит `cw-hub-seen` только в режиме приложения;
 *  - строки полосы и R5 есть во всех языках общего словаря;
 *  - строка R5 у адреса дома не попадает в сворачиваемые подсказки карточек.
 *
 *   node scripts/check-ios-icon.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let failed = 0;
const ok = (label, cond) => { console.log((cond ? '  ✓ ' : '  ✗ ') + label); if (!cond) failed++; };

const nav = read('shared/nav.js');
ok('nav.js: проверка navigator.standalone === true', /navigator\.standalone !== true\) return/.test(nav));
ok("nav.js: метка хаба 'cw-hub-seen' и «Понятно» 'cw-ios-icon-ack'", nav.includes("'cw-hub-seen'") && nav.includes("'cw-ios-icon-ack'"));
ok('nav.js: полоса запускается вместе с кнопкой возврата', /function start\(\) \{ inject\(true\); iosIconWarning\(\); \}/.test(nav));

const hub = read('hub.js');
ok('hub.js: метка только в режиме приложения', /if \(navigator\.standalone === true\) localStorage\.setItem\('cw-hub-seen', '1'\)/.test(hub));

const dict = read('shared/i18n/common.js');
for (const key of ['common.ios_icon_text', 'common.ios_icon_ok', 'profile.home_osm']) {
  const n = (dict.match(new RegExp("'" + key.replace('.', '\\.') + "':", 'g')) || []).length;
  ok(key + ': во всех пяти языках', n === 5);
}

const html = read('index.html');
const line = (html.match(/<p [^>]*data-i18n="profile\.home_osm"[^>]*>/) || [''])[0];
ok('index.html: строка R5 у адреса дома есть', !!line && html.indexOf(line) > html.indexOf('id="profile-homeAddress"'));
ok('index.html: строка R5 не сворачивается (не cw-syscard__hint)', !!line && !/cw-syscard__hint/.test(line));
ok('hub.css: стиль строки R5', /\.cw-profile-note \{/.test(read('hub.css')));

console.log(failed ? `\n✗ Провалов: ${failed}` : '\n✓ iPhone и R5 — все проверки пройдены');
process.exit(failed ? 1 : 0);
