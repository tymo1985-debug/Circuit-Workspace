#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/check-doc-format.mjs
 *
 * Оформление текстовых писем (shared/doc-format.js). Риск бесшумный: разбор
 * съест знак или потеряет строку — и испорченный текст уйдёт в базу и в письмо.
 * Проверяет: системные тексты возвращаются дословно; запись, собранная заново,
 * читается так же (случайные строки); знаки без пары остаются символами.
 *
 *   node scripts/check-doc-format.mjs
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = vm.createContext({ console });
ctx.self = ctx;
['shared/escape.js', 'shared/templates/builtin.js', 'shared/doc-format.js']
  .forEach((f) => vm.runInContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ctx));
const F = ctx.CWDocFormat;
const ALL = { lists: true, align: true };

let failed = 0;
const ok = (label, cond, extra) => {
  if (cond) { console.log('  ✓ ' + label); return; }
  failed++;
  console.log('  ✗ ' + label + (extra === undefined ? '' : ' — ' + extra));
};
const is = (label, got, want) => ok(label, got === want, JSON.stringify(got));

console.log('\n1. Системные письма');
const broken = [];
let count = 0;
ctx.CW_BUILTIN_TEMPLATES.filter((t) => t.format === 'text').forEach((t) => Object.keys(t.translations).forEach((lang) => {
  const body = t.translations[lang].body || '';
  count++;
  if (F.stringify(F.parse(body, ALL)) !== body) broken.push(t.id + '/' + lang + ': текст изменился');
  const again = F.stringify(F.parse(body, ALL).map((line) => ({ ...line, raw: null })));
  if (F.html(again, ALL) !== F.html(body, ALL)) broken.push(t.id + '/' + lang + ': после записи заново вид другой');
}));
ok(count + ' текстов', count > 10 && !broken.length, broken.join('; '));

console.log('\n2. Знаки');
is('вложенные', F.inline('**bold *italic*** and __under__'), '<strong>bold <em>italic</em></strong> and <u>under</u>');
is('жирный вплотную к курсиву', F.inline('**a***b* *c***d**'), '<strong>a</strong><em>b</em> <em>c</em><strong>d</strong>');
is('через строки абзаца', F.inline('**a\nb**'), '<strong>a</strong><br><strong>b</strong>');
is('без пары — символ', F.inline('**a и 5 * 3 * 2'), '**a и 5 * 3 * 2');
is('линейка для подписи цела', F.inline('Подпись: ________'), 'Подпись: ________');
is('пустая переменная в жирном не оставляет знаков', F.inline('a ****b'), 'a b');
is('html в тексте экранирован', F.inline('**<b>&**'), '<strong>&lt;b&gt;&amp;</strong>');
is('пустая строка кончает жирный', F.html('**a\n\nb**', ALL), '<p>**a</p><p>b**</p>');

console.log('\n3. Списки и выравнивание');
is('списки', F.html('- a\n• b\n1. c\n2. d\n\n3. e', ALL), '<ul><li>a</li><li>b</li></ul><ol><li>c</li><li>d</li></ol><ol start="3"><li>e</li></ol>');
is('дата в начале строки — не список', F.html('12. Dezember\n5. Mai', ALL), '<p>12. Dezember<br>5. Mai</p>');
is('выравнивание', F.html('>> a\n>> b\n>< c\n<> d', ALL),
  '<p style="text-align:right">a<br>b</p><p style="text-align:center">c</p><p style="text-align:justify">d</p>');
is('не включены — остаются текстом', F.html('- a\n>> b', {}), '<p>- a<br>&gt;&gt; b</p>');

is('строка в строку: пустые не теряются', F.html('a\n\n\n>< b\n- c', { ...ALL, lines: true }),
  '<div>a</div><div><br></div><div><br></div><div style="text-align:center">b</div><ul style="margin:0;padding-left:2em;list-style:disc"><li>c</li></ul>');

console.log('\n3б. Шапка письма Конгрессов: первый абзац — вправо сам');
const HEAD = { ...ALL, head: true };
const side = (text) => F.parse(text, HEAD).map((l) => l.align || 'left').join();
is('до пустой строки', side('Имя\nАдрес\n\nТекст'), 'right,right,right,left');
is('пустой первый абзац — шапки нет', side('\n\nТекст'), 'right,right,left');
is('влево, по центру, список', side('<< a\n>< b\n- c\nd'), 'left,center,left,right');
is('без шапки «<<» — символы', F.html('<< a', ALL), '<p>&lt;&lt; a</p>');
is('на листе', F.html('<< a\nb\n\nc', HEAD),
  '<p class="letter-header" style="text-align:left;margin-bottom:0">a</p><p class="letter-header" style="text-align:right">b</p><p>c</p>');
const moved = F.parse('Имя\n\nТекст', HEAD);
is('слились с шапкой — вид прежний', F.stringify([moved[0], moved[2]], HEAD), 'Имя\n<< Текст');
is('отделились от шапки — вид прежний', F.stringify([moved[2], moved[1], moved[0]], HEAD), '<< Текст\n\n>> Имя');
is('чистый текст', F.plain('<< a\nb', HEAD), 'a\nb');

console.log('\n3а. Без разметки: e-mail и WhatsApp');
const SRC = '>> **Дата**\n\n- *раз* и __два__\n1. **три *четыре***\n5 * 3';
is('чистый текст', F.plain(SRC, ALL), 'Дата\n\n• раз и два\n1. три четыре\n5 * 3');
is('WhatsApp', F.whatsapp(SRC, ALL), '*Дата*\n\n- _раз_ и два\n1. *три _четыре_*\n5 * 3');
is('WhatsApp: выделение через строки — в каждой', F.whatsapp('**a\nb**', ALL), '*a*\n*b*');
is('WhatsApp: часть слова — без знаков', F.whatsapp('**сл**ово, **да**!', ALL), 'слово, *да*!');
is('WhatsApp: курсив переходит границу жирного', F.whatsapp('*a **b*** c', ALL), '_a_ *_b_* c');
is('модули', [F.forModule('pioneer-school').align, F.forModule('journal').lists, F.forModule('congress-project').head, F.forModule('circuit-planner')].join(), 'true,true,true,');

console.log('\n4. Записал — прочитал: случайные строки');
let seed = 20261222;
const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const WORDS = ['а', 'б ', ' ', 'сл', '{{x.y}}', '{a_b}', '5', '.', ' в', '\u00a0'];
const view = (lines) => JSON.stringify(lines.map((l) => [l.list, l.align, l.n, F.tidy(l.runs)]));
let bad = '';
for (let k = 0; k < 40000 && !bad; k++) {
  let n = 0;
  const lines = Array.from({ length: 1 + rnd(4) }, () => {
    const list = ['', '', 'ul', 'ol'][rnd(4)];
    return {
      list, align: list ? '' : ['', '', 'right', 'center', 'justify'][rnd(5)], n: list === 'ol' ? ++n : 0,
      runs: Array.from({ length: rnd(5) }, () => ({ text: WORDS[rnd(WORDS.length)], b: !rnd(3), i: !rnd(3), u: !rnd(3) })),
    };
  });
  [ALL, HEAD].forEach((o) => {
    const text = F.stringify(lines, o);
    if (view(F.parse(text, o)) !== view(lines) || F.stringify(F.parse(text, o), o) !== text) bad = JSON.stringify(text);
  });
}
ok('40 000 писем', !bad, bad);

console.log(failed ? '\n✗ Провалов: ' + failed : '\n✓ Оформление читается и записывается без потерь');
process.exit(failed ? 1 : 0);
