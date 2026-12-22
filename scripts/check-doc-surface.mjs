#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/check-doc-surface.mjs
 *
 * Переменные-блоки редактора шаблонов (shared/doc-surface.js, фаза 1б). Риск
 * один: показ блоком меняет текст в базе. Поэтому на КАЖДОМ системном шаблоне,
 * каждом языке и каждой странице:
 *   — «открыл — сохранил» возвращает ту же строку символ в символ;
 *   — правка в конце не трогает ничего, кроме конца.
 * Плюс: разбор `CWTemplates.parse` склеивается без потерь; у каждой переменной
 * панели есть название на пяти языках.
 *
 *   node scripts/check-doc-surface.mjs   (jsdom)
 */
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const ROOT = new URL('..', import.meta.url);
let failed = 0;
const ok = (label, cond, extra) => {
  if (cond) { console.log('  ✓ ' + label); return; }
  failed++;
  console.log('  ✗ ' + label + (extra === undefined ? '' : ' — ' + extra));
};

const dom = new JSDOM('<!doctype html><div id="text"></div><div id="html"></div>', { runScripts: 'outside-only', url: 'http://localhost/' });
const w = dom.window;
w.eval('self = window');
['shared/i18n.js', 'shared/i18n/common.js', 'shared/i18n/doceditor.js', 'shared/templates/namespaces.js', 'shared/templates/builtin.js',
  'shared/templates/variables.js', 'shared/templates.js', 'shared/doc-surface.js']
  .forEach((f) => w.eval(readFileSync(new URL(f, ROOT), 'utf8')));

const surface = (format) => w.CWDocSurface.create(w.document.getElementById(format), {
  format,
  describe: (p) => ({ known: !!p.ns, key: null, label: p.name, unknownTitle: '?' }),
  onChange() {},
});
const S = { text: surface('text'), html: surface('html') };
const chips = (s) => s.el.querySelectorAll('.ed-var');
/** Правка пользователя: дописать символ в конец, минуя историю браузера. */
const append = (s, ch) => {
  const tail = s.el.lastChild && s.el.lastChild.nodeName === 'BR' && s.el.lastChild.hasAttribute('data-ed-tail') ? s.el.lastChild : null;
  s.el.insertBefore(w.document.createTextNode(ch), tail);
};
const normal = (html) => { const d = w.document.createElement('div'); d.innerHTML = html; return d.innerHTML; };

console.log('\n1. Системные шаблоны: текст в базе не меняется');
let count = 0;
let vars = 0;
const broken = [];
const check = (id, format, raw) => {
  const s = S[format];
  count++;
  s.setValue(raw);
  if (s.value() !== raw) broken.push(id + ': открыл — сохранил');
  const tokens = w.CWTemplates.parse(raw).filter((p) => p.token);
  vars += tokens.length;
  if (w.CWTemplates.parse(raw).map((p) => p.token || p.text).join('') !== raw) broken.push(id + ': parse() теряет текст');
  if (chips(s).length !== tokens.length) broken.push(id + ': блоков ' + chips(s).length + ', переменных ' + tokens.length);
  if (s.el.querySelector('.ed-var--unknown')) broken.push(id + ': неизвестная переменная в системном тексте');
  append(s, '¶');
  const want = (format === 'html' ? normal(raw) : raw) + '¶';
  if (s.value() !== want) broken.push(id + ': правка в конце изменила остальное');
};
w.CW_BUILTIN_TEMPLATES.forEach((tpl) => {
  Object.keys(tpl.translations).forEach((lang) => check(tpl.id + '/' + lang, tpl.format, tpl.translations[lang].body || ''));
  (tpl.pages || []).forEach((page) => check(tpl.id + '#' + page.id, 'html', page.html));
});
ok(count + ' текстов, ' + vars + ' переменных', count > 30 && vars > 100 && !broken.length, broken.join('; '));

console.log('\n2. Трудные строки');
const same = (label, format, raw, blocks) => {
  S[format].setValue(raw);
  const plain = S[format].value();
  const n = chips(S[format]).length;
  append(S[format], '¶');
  ok(label, plain === raw && n === blocks && (format === 'html' || S.text.value() === raw + '¶'), JSON.stringify([plain, n, S[format].value()]));
};
same('пробелы внутри скобок', 'text', 'a {{ visit.endDate }} b', 1);
same('два блока подряд', 'text', '{{congregation.name}}{{congregation.numberSuffix}}', 2);
same('переносы в начале и в конце', 'text', '\n\nабв\n\n', 0);
same('CRLF и неразрывный пробел', 'text', 'а\r\nб\u00a0в', 0);
same('скобки, которые не переменная', 'text', '{Имя} { x } {{}} {{a.b.c}} }{', 0);
same('угловые скобки в тексте — текст', 'text', '<b>{{today}}</b> &amp; <', 1);
same('разметка не в виде браузера', 'html', "<DIV class='x'>a&nbsp;{today}<br/>&quot;</DIV>", 1);
same('пусто', 'html', '', 0);
S.html.setValue('<p title="{{today}}">x</p>');
ok('переменная в атрибуте блоком не становится', chips(S.html).length === 0 && S.html.value() === '<p title="{{today}}">x</p>');
S.html.setValue('{{&nbsp;today }} {{visit.nope}} {nope}');
ok('не подставится — красный блок', S.html.el.querySelectorAll('.ed-var--unknown').length === 3);

console.log('\n3. Названия переменных');
const V = w.CWDocVariables;
const missing = [];
w.CWTemplates.tokens().filter((v) => !V.isHidden(v.ns, v.field)).forEach((v) => {
  [V.labelKey(v.ns, v.field), V.namespaceLabelKey(v.ns)].forEach((key) => {
    ['ru', 'uk', 'en', 'pl', 'de'].forEach((lang) => { if (!key || w.CWI18n.t(key, null, lang) === key) missing.push(v.ns + '.' + v.field + ' ' + lang); });
  });
});
ok('у каждой переменной и группы — пять языков', !missing.length, missing.join(', '));

console.log(failed ? '\n✗ Провалов: ' + failed : '\n✓ Блоки переменных не меняют сохранённый текст');
process.exit(failed ? 1 : 0);
