#!/usr/bin/env node
/**
 * Circuit Workspace — scripts/check-pioneer-task-letters.mjs
 *
 * Письма-задания Школы (30.11.2026, решения Алекса — шапка
 * pioneer-school/js/modules/taskSource.js).
 *  1. Официальные тексты: 18 заданий, занятие 1 — задания 1–3, 2 — 4–6,
 *     3 — 7–14, 4 — 15–18; у каждого форма, урок, вид, время, ситуация,
 *     указания; глифы — в субсете шрифта PDF; курсив *…* парный.
 *  2. applyOfficial: меняет только texts.ru, урок и занятие; другие языки,
 *     участники и правило — как были; повтор ничего не меняет.
 *  3. Кто подписывает: отметка места → преподаватель урока → «Я»; slot/setSlot
 *     хранят signer; чужое значение — null.
 *  4. Контакты преподавателей: правятся через PSClasses.update, стираются
 *     обезличиванием, имена остаются.
 *  5. PDF собирается на всех 18 заданиях (jsPDF в Node), A4, не больше двух
 *     страниц; ленивые наборы и прекэш знают новые файлы.
 *
 *   node scripts/check-pioneer-task-letters.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let failed = 0;
const ok = (label, cond, extra) => {
  if (cond) { console.log('  ✓ ' + label); return; }
  failed++;
  console.log('  ✗ ' + label + (extra === undefined ? '' : ' — ' + extra));
};

const ctx = { console, window: null, Students: { fullName: (s) => s.name }, navigator: { userAgent: 'node' }, atob, btoa, TextEncoder, TextDecoder, setTimeout, clearTimeout };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
const load = (p, expose) => vm.runInContext(read(p) + '\n;' + expose, ctx, { filename: p });
load('pioneer-school/js/modules/taskSource.js', 'this.PSTaskSource = PSTaskSource;');
load('pioneer-school/js/modules/tasks.js', 'this.PSTasks = PSTasks;');
load('pioneer-school/js/modules/anonymize.js', 'this.PSAnonymize = PSAnonymize;');
const S = ctx.PSTaskSource, P = ctx.PSTasks, A = ctx.PSAnonymize;

console.log('\n1. Официальные тексты');
const ru = S.LANGS.ru;
const nums = Object.keys(S.META).map(Number);
ok('18 заданий в META и в ru', nums.length === 18 && Object.keys(ru.tasks).length === 18);
const want = (no) => (no <= 3 ? 1 : no <= 6 ? 2 : no <= 14 ? 3 : 4);
ok('задание → практическое занятие (1–3, 4–6, 7–14, 15–18)', nums.every((n) => S.META[n].practical === want(n)));
ok('урок занятия: 5б, 9а, 12а, 14б', nums.every((n) => S.META[n].code === ['5б', '9а', '12а', '14б'][want(n) - 1]));
const FONT = /^[\x20-\x7E -ſЀ-ӿ–—‘-„…№\n•]*$/;
const fields = ['form', 'lessonTitle', 'kind', 'time', 'situation', 'description'];
ok('у каждого задания все поля', nums.every((n) => fields.every((k) => String(ru.tasks[n][k] || '').trim())));
const glyphBad = nums.filter((n) => !Object.values(ru.tasks[n]).every((v) => FONT.test(String(v))));
ok('глифы — в субсете шрифта PDF', glyphBad.length === 0, glyphBad.join(', '));
ok('курсив *…* парный в каждой строке', nums.every((n) => String(ru.tasks[n].description).split('\n').every((l) => (l.match(/\*/g) || []).length % 2 === 0)));
ok('общие строки письма', ['title', 'salutation', 'intro', 'closing'].every((k) => ru[k]) && ['both', 'email', 'phone', 'none'].every((k) => ru.ask[k]));
ok('просьба: {email}/{phone} на месте', /\{email\}/.test(ru.ask.both) && /\{phone\}/.test(ru.ask.both) && !/\{/.test(ru.ask.none));
ok('задание 10 — с примечанием, задание 6 — со списком', !!ru.tasks[10].note && /^• /m.test(ru.tasks[6].description));

console.log('\n2. applyOfficial');
const lib = P.normalizeLibrary([{ no: 1, participants: 3, rule: 'any', texts: { ru: { title: 'своё' }, uk: { title: 'укр' } } }]);
const r1 = P.applyOfficial(lib, S, 'ru');
const t1 = r1.library[0];
ok('все 18 изменены', r1.changed.length === 18);
ok('ru заменён официальным', t1.texts.ru.situation === ru.tasks[1].situation && t1.texts.ru.kind === ru.tasks[1].kind);
ok('uk, участники и правило — как были', t1.texts.uk.title === 'укр' && t1.participants === 3 && t1.rule === 'any');
ok('урок и занятие проставлены', t1.lesson === 5 && t1.practical === 1 && r1.library[17].practical === 4);
ok('повтор ничего не меняет', P.applyOfficial(r1.library, S, 'ru').changed.length === 0);
ok('text() отдаёт вид, время, примечание', P.text(r1.library[9], 'ru').note === ru.tasks[10].note && P.text(t1, 'de').time === ru.tasks[1].time);

console.log('\n3. Кто подписывает');
ok('отметка места выигрывает', P.signerOf({ signer: 'me' }, { teacher: 'A' }) === 'me');
ok('без отметки — преподаватель урока', P.signerOf({ signer: null }, { teacher: 'Б' }) === 'Б');
ok('без обоих — «Я»', P.signerOf({}, { teacher: null }) === 'me');
const all = P.setSlot({}, 'c', 1, { people: ['x'], signer: 'A' });
ok('setSlot/slot хранят signer', P.slot(all, 'c', 1).signer === 'A');
ok('чужое значение → null', P.slot(P.setSlot({}, 'c', 1, { people: [], signer: 'zz' }), 'c', 1).signer === null);

console.log('\n4. Контакты преподавателей');
const cls = read('pioneer-school/js/modules/classes.js');
ok('PSClasses.CONTACT_KEYS и update их пропускает', /CONTACT_KEYS: \['teacherAEmail', 'teacherAPhone', 'teacherBEmail', 'teacherBPhone'\]/.test(cls) && /concat\(this\.CONTACT_KEYS\)/.test(cls));
const anon = A.classRecord({ id: 'k', teacherA: 'Иван', teacherAEmail: 'a@b', teacherBPhone: '1' });
ok('обезличивание стирает контакты, имя остаётся', anon.teacherA === 'Иван' && anon.teacherAEmail === '' && anon.teacherBPhone === '');
const db = read('pioneer-school/js/db.js');
ok('anonymizeIn пишет classes', /wt\.objectStore\('classes'\)\.put\(A\.classRecord\(c\)\)/.test(db));
ok('экран классов: поля контактов', /data-key="teacher\$\{L\}Email"/.test(read('pioneer-school/js/app/textbooks.js')));

console.log('\n5. PDF и подключение');
vm.runInContext(read('shared/vendor/jspdf.umd.min.js'), ctx, { filename: 'jspdf' });
['regular', 'bold', 'italic'].forEach((f) => vm.runInContext(read('shared/fonts/noto-sans-pdf-' + f + '.js'), ctx));
load('pioneer-school/js/export/taskLetterPdf.js', 'this.PSTaskLetter = PSTaskLetter;');
const L = ctx.PSTaskLetter;
const pages = [];
let err = '';
for (const no of nums) {
  const off = ru.tasks[no];
  try {
    const doc = L.build({ pack: ru, no, form: off.form, code: S.META[no].code, date: '2 марта 2027 г.', day: ru.days[S.META[no].practical],
      lessonTitle: off.lessonTitle, kind: off.kind, time: off.time, situation: off.situation, note: off.note || '', description: off.description,
      people: ['Анна Новак', 'Мария Новак'], signer: { name: 'Иван Петров', email: 'ivan@example.com', phone: '+420 600 000 000' } });
    pages.push(doc.getNumberOfPages());
    const w = doc.internal.pageSize.getWidth(), h = doc.internal.pageSize.getHeight();
    if (Math.abs(w - 595.28) > 1 || Math.abs(h - 841.89) > 1) err = 'не A4: ' + no;
  } catch (e) { err = no + ': ' + e.message; break; }
}
ok('PDF собирается на всех 18 заданиях, A4', !err && pages.length === 18, err);
ok('не больше двух страниц', pages.every((n) => n <= 2), pages.join(','));
ok('просьба без контактов — без пустых мест', L.askText(ru, { name: 'x' }) === ru.ask.none && /ivan@x/.test(L.askText(ru, { email: 'ivan@x' })));
ok('имя файла: «Задание 01 — Анна Новак.pdf»', L.filename({ no: 1, people: ['Анна Новак'] }, 'Задание') === 'Задание 01 — Анна Новак.pdf');
const stack = read('pioneer-school/js/pdfstack.js');
ok('наборы tasksrc и taskletter', /tasksrc: \[\s*'js\/modules\/taskSource\.js',\s*\]/.test(stack) && /taskletter: \[[^\]]*noto-sans-pdf-italic\.js[^\]]*taskLetterPdf\.js/.test(stack));
const sw = read('pioneer-school/sw.js');
ok('прекэш: новые файлы и шрифты', ['./js/export/taskLetterPdf.js', './js/modules/taskSource.js', '../shared/fonts/noto-sans-pdf-bold.js', '../shared/fonts/noto-sans-pdf-italic.js'].every((f) => sw.includes("'" + f + "'")));
const html = read('pioneer-school/index.html');
ok('сборщик и тексты — не в разметке (ленивые)', !/taskLetterPdf\.js|taskSource\.js/.test(html));

console.log(failed ? `\n✗ Провалов: ${failed}` : '\n✓ Письма-задания — все проверки пройдены');
process.exit(failed ? 1 : 0);
