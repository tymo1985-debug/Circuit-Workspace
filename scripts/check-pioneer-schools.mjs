#!/usr/bin/env node
/**
 * Школа пионеров — школы года и модель пионера (Ф1, 14.11.2026).
 *
 * ЗАЧЕМ. С Ф1 каждая запись модуля принадлежит школе (префикс ключа, см.
 * «ШКОЛЫ» в pioneer-school/js/db.js). Отказы здесь необратимы для данных:
 * школа перезаписывает соседнюю по фиксированному ключу ('main', ключ урока),
 * старая копия восстанавливается «в никуда», завершённая школа молча меняется.
 * Сценарии гоняют настоящие db.js / students.js / schools.js на fake-indexeddb,
 * каждая «страница» — свой vm-контекст над одной и той же базой.
 */
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const idb = new IDBFactory();
let fails = 0;
const LS = new Map();
const localStorage = { getItem: (k) => (LS.has(k) ? LS.get(k) : null), setItem: (k, v) => LS.set(k, String(v)), removeItem: (k) => LS.delete(k) };
const ok = (name, cond, extra) => { console.log((cond ? '  ✓ ' : '  ✗ ') + name + (cond ? '' : ' — ' + (extra || ''))); if (!cond) fails++; };

function page(extra = {}) {
  const ctx = {
    ...extra,
    indexedDB: idb, IDBKeyRange, localStorage, console, Intl, Date, Math, JSON, Promise, Error, setTimeout,
    T: (k, v) => k + (v ? JSON.stringify(v) : ''),
    PSDocLang: { get: () => 'ru' },
    CWI18n: { lang: 'ru' },
  };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  const files = ['js/db.js', 'js/modules/history.js', 'js/modules/students.js', 'js/modules/schools.js', 'js/modules/anonymize.js'];
  if (extra.CWDocs) files.push('js/modules/letters.js');
  for (const f of files) {
    vm.runInContext(readFileSync(join(ROOT, 'pioneer-school', f), 'utf8'), ctx, { filename: f });
  }
  return ctx;
}

function rawOpenV2() {
  return new Promise((res, rej) => {
    const r = idb.open('pioneer-school-db', 2);
    r.onupgradeneeded = (e) => {
      const db = e.target.result;
      ['meta','substitutes','students','classes','textbookOrder','lessons','practicalSessions','dailyReviews','afterSchool','documents','registrations']
        .forEach((n) => db.createObjectStore(n, { keyPath: n === 'meta' ? 'key' : 'id' }));
    };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
function rawPut(db, store, rows) {
  return new Promise((res, rej) => {
    const t = db.transaction(store, 'readwrite');
    rows.forEach((r) => t.objectStore(store).put(r));
    t.oncomplete = res; t.onerror = () => rej(t.error);
  });
}
function rawAll(db, store) {
  return new Promise((res) => { const r = db.transaction(store).objectStore(store).getAllKeys(); r.onsuccess = () => res(r.result); });
}
const LEGACY = {
  meta: [
    { key: 'anketa_s257', value: { city: 'Прага' } },
    { key: 'assignment', value: { location: 'Зал', startDate: '2026-12-01' } },
    { key: 'studentColumns', value: [
      { key: 'lastName', label: 'Фамилия', type: 'text', protected: true },
      { key: 'firstName', label: 'Имя', type: 'text', protected: true },
      { key: 'status', label: 'Подтверждение участия', type: 'select', protected: true },
      { key: 'language', label: 'Язык учебника (текстом)', type: 'text' },
      { key: 'congregation', label: 'Собрание', type: 'text' } ] },
  ],
  students: [
    { id: 'id-a', classId: null, values: { lastName: 'Новак', firstName: 'Анна', status: 'listed', language: 'Русский, чешский', congregation: 'Прага' } },
    { id: 'id-b', classId: null, values: { lastName: 'Новак', firstName: 'Пётр', status: 'withdrawn' } },
    { id: 'id-c', classId: null, values: { lastName: 'Ким', firstName: 'Ира', status: 'transferred', language: 'Klingon' } },
  ],
  classes: [{ id: 'id-k1', name: 'Класс 1' }],
  textbookOrder: [{ id: 'main', requestedByStudents: 7 }],
  lessons: [{ id: '1a', key: '1a', done: true }],
};

(async () => {
  console.log('1. Переход текущих данных в «Школу 1»');
  let raw = await rawOpenV2();
  for (const [s, rows] of Object.entries(LEGACY)) await rawPut(raw, s, rows);
  raw.close();
  let p = page();
  await p.DB.ready();
  let schools = p.DB.schools();
  ok('создана одна школа №1', schools.length === 1 && schools[0].number === 1 && !schools[0].completed);
  ok('язык школы по умолчанию', schools[0].language === 'ru');
  const s1 = schools[0].id;
  ok('выбрана Школа 1', p.DB.currentSchool().id === s1);
  raw = await rawOpenV2();
  const sk = await rawAll(raw, 'students');
  ok('ключи учащихся с префиксом школы', sk.every((k) => k.startsWith(s1 + '|')), sk.join());
  const mk = await rawAll(raw, 'meta');
  ok('анкета → ключ школы', mk.includes(s1 + '|anketa_s257') && !mk.includes('anketa_s257'), mk.join());
  ok('столбцы остались общими', mk.includes('studentColumns'));
  raw.close();
  ok('getMeta по короткому ключу', (await p.DB.getMeta('anketa_s257')).city === 'Прага');
  ok('учебники по id main', (await p.DB.get('textbookOrder', 'main')).requestedByStudents === 7);
  const st = await p.Students.list();
  ok('id без префикса', st.every((s) => !s.id.includes('|')));
  const a = st.find((s) => s.id === 'id-a'), b = st.find((s) => s.id === 'id-b'), c = st.find((s) => s.id === 'id-c');
  ok('listed → список филиала / приглашён', a.origin === 'branchList' && a.status === 'invited');
  ok('языки из текста → коды', JSON.stringify(a.textbookLanguages) === '["ru","cs"]', JSON.stringify(a.textbookLanguages));
  ok('withdrawn → не придёт + причина', b.status === 'wontCome' && !!b.statusReason);
  ok('без языка → язык школы', JSON.stringify(b.textbookLanguages) === '["ru"]');
  ok('transferred → другой район; чужой язык текстом', c.origin === 'otherCircuit' && c.textbookLanguages[0] === 'Klingon');
  ok('values.status снят', a.values.status === undefined && a.values.language === undefined);
  const cols = await p.Students.getColumns();
  ok('столбцы status/language убраны', !cols.some((x) => x.key === 'status' || x.key === 'language'));
  const again = await p.Students.list();
  ok('повторное чтение стабильно', JSON.stringify(again) === JSON.stringify(await p.Students.list()));

  console.log('2. Связи');
  await p.Students.saveCard('id-a', { relations: [{ type: 'spouse', studentId: 'id-b' }] });
  let bb = (await p.Students.list()).find((s) => s.id === 'id-b');
  ok('связь взаимная', bb.relations.length === 1 && bb.relations[0].studentId === 'id-a' && bb.relations[0].type === 'spouse');
  let err = null;
  try { await p.Students.saveCard('id-c', { relations: [{ type: 'spouse', studentId: 'id-b' }] }); } catch (e) { err = e.message; }
  ok('второй супруг отклонён', err && err.includes('spouse_taken'), err);
  err = null;
  try { await p.Students.saveCard('id-c', { status: 'wontCome', statusReason: '  ' }); } catch (e) { err = e.message; }
  ok('причина обязательна', err && err.includes('err.reason'), err);
  err = null;
  try { await p.Students.saveCard('id-c', { textbookLanguages: [] }); } catch (e) { err = e.message; }
  ok('минимум один язык', err && err.includes('err.languages'), err);
  await p.Students.saveCard('id-a', { relations: [] });
  bb = (await p.Students.list()).find((s) => s.id === 'id-b');
  ok('связь снята у обоих', bb.relations.length === 0);
  await p.Students.saveCard('id-a', { relations: [{ type: 'relative', studentId: 'id-c' }] });
  await p.Students.remove('id-c');
  const aa = (await p.Students.list()).find((s) => s.id === 'id-a');
  ok('удаление снимает связь у второго', aa.relations.length === 0);

  console.log('3. Вторая школа, только чтение');
  err = null;
  try { await p.Schools.create({ language: 'cs' }); } catch (e) { err = e.message; }
  ok('новая школа при открытой — отказ', err && err.includes('finish_first'));
  await p.Schools.complete(s1);
  ok('Школа 1 только чтение', p.DB.isReadOnly());
  err = null;
  try { await p.DB.put('classes', { name: 'X' }); } catch (e) { err = e; }
  ok('запись в завершённую — PS_READONLY', err && err.code === 'PS_READONLY');
  err = null;
  try { await p.DB.setMeta('assignment', {}); } catch (e) { err = e; }
  ok('мета завершённой — PS_READONLY', err && err.code === 'PS_READONLY');
  await p.DB.setMeta('studentExportColumns', ['lastName']);
  ok('общий ключ пишется и в завершённой', true);
  const sc2 = await p.Schools.create({ language: 'cs' });
  ok('Школа 2 создана и выбрана', sc2.number === 2 && p.DB.currentSchool().id === sc2.id && !p.DB.isReadOnly());
  ok('Школа 2 пуста', (await p.DB.list('students')).length === 0 && !(await p.DB.get('textbookOrder', 'main')));
  await p.DB.put('textbookOrder', { id: 'main', requestedByStudents: 3 });
  ok('Школа 1 не задета', (await p.DB.inSchool(s1).get('textbookOrder', 'main')).requestedByStudents === 7);
  await p.DB.put('lessons', { id: '1a', key: '1a', done: false });
  await p.DB.clearStore('lessons');
  ok('clearStore только своей школы', (await p.DB.inSchool(s1).list('lessons')).length === 1);
  ok('вернуть можно только последнюю', !p.Schools.canReopen(p.DB.schools()[0]));

  console.log('4. Повторное приглашение');
  const rec = await p.Students.reinvite(s1, 'id-b', sc2.id);
  const list2 = await p.Students.list();
  ok('отдельная запись в Школе 2', list2.length === 1 && list2[0].id !== 'id-b' && list2[0].status === 'invited');
  ok('отметка о прошлой школе', list2[0].previousInvites[0].number === 1 && list2[0].previousInvites[0].status === 'wontCome');
  ok('текст отметки', p.Students.previousInviteText(list2[0].previousInvites[0]).includes('prev_invite'));
  err = null;
  try { await p.Students.reinvite(s1, 'id-b', sc2.id); } catch (e) { err = e.message; }
  ok('повтор приглашения — отказ', err && err.includes('already_reinvited'));
  ok('прежняя запись цела', (await p.DB.inSchool(s1).get('students', 'id-b')).status === 'wontCome');

  console.log('5. Копия модуля: новая и старая');
  const dump = await p.DB.exportAll();
  ok('копия помечена _scoped', dump._scoped === 1 && dump._version === 2);
  await p.DB.importAll(dump);
  ok('после восстановления — обе школы', p.DB.schools().length === 2);
  ok('данные Школы 2 на месте', (await p.DB.get('textbookOrder', 'main')).requestedByStudents === 3);
  const legacyDump = { _version: 2, meta: LEGACY.meta, students: LEGACY.students, classes: LEGACY.classes, textbookOrder: LEGACY.textbookOrder, lessons: LEGACY.lessons,
    substitutes: [], practicalSessions: [], dailyReviews: [], afterSchool: [], documents: [], registrations: [] };
  await p.DB.importAll(JSON.parse(JSON.stringify(legacyDump)));
  schools = p.DB.schools();
  ok('старая копия → одна «Школа 1»', schools.length === 1 && schools[0].number === 1 && !schools[0].completed);
  ok('старая копия: данные в Школе 1', (await p.DB.get('textbookOrder', 'main')).requestedByStudents === 7 && (await p.Students.list()).length === 3);

  console.log('6. Старая копия через хаб (сырые записи) и перезапуск страницы');
  raw = await rawOpenV2();
  await new Promise((res) => { const t = raw.transaction(['meta', 'students'], 'readwrite'); t.objectStore('meta').clear(); t.objectStore('students').clear(); t.oncomplete = res; });
  await rawPut(raw, 'meta', LEGACY.meta);
  await rawPut(raw, 'students', LEGACY.students);
  raw.close();
  p = page();
  await p.DB.ready();
  ok('новая страница: Школа 1 и наследие принято', p.DB.schools().length === 1 && (await p.Students.list()).length === 3);
  raw = await rawOpenV2();
  ok('после принятия ключей без префикса нет', (await rawAll(raw, 'students')).every((k) => k.includes('|')));
  raw.close();
  const p2 = page();
  await p2.DB.ready();
  ok('повторный запуск идемпотентен', p2.DB.schools().length === 1 && p2.DB.schools()[0].id === p.DB.schools()[0].id);

  console.log('7. Архив, корзина, удаление навсегда (27.11.2026)');
  {
    const q = page();
    await q.DB.ready();
    const a = q.DB.currentSchool().id;
    await q.DB.put('students', { id: 'arch-1', values: { name: 'А' } });
    await q.DB.setMeta('dispatch', { x: 1 });
    let e7 = null;
    try { await q.Schools.archive(a); } catch (e) { e7 = e.message; }
    ok('активную в архив — отказ', e7 && e7.includes('archive_completed'));
    await q.Schools.complete(a);
    const b = (await q.Schools.create({ language: 'de' })).id;
    await q.DB.put('students', { id: 'keep-1', values: { name: 'Б' } });
    await q.Schools.archive(a);
    let sa = q.DB.schools().find((s) => s.id === a);
    ok('в архиве: отметка и только чтение', !!sa.archivedAt && q.DB.isReadOnly(a));
    ok('архивную не вернуть в работу', !q.Schools.canReopen(sa));
    ok('архивная видна в list()/archived()', q.Schools.list().some((s) => s.id === a) && q.Schools.archived().some((s) => s.id === a));
    e7 = null;
    try { await q.Schools.trash(b); } catch (e) { e7 = e.message; }
    ok('в корзину не из архива — отказ', e7 && e7.includes('trash_archived'));
    await q.DB.setCurrentSchool(a);
    await q.Schools.trash(a);
    ok('в корзине: не в list(), есть в trashed()', !q.Schools.list().some((s) => s.id === a) && q.Schools.trashed().some((s) => s.id === a));
    ok('выбранная ушла в корзину → выбрана рабочая', q.DB.currentSchool().id === b);
    e7 = null;
    try { await q.DB.setCurrentSchool(a); } catch (e) { e7 = e.message; }
    ok('школу из корзины не выбрать', !!e7);
    ok('данные в корзине целы', (await q.DB.inSchool(a).get('students', 'arch-1')) !== null);
    await q.Schools.restoreFromTrash(a);
    sa = q.DB.schools().find((s) => s.id === a);
    ok('из корзины → снова в архиве', !sa.trashedAt && !!sa.archivedAt);
    e7 = null;
    try { await q.Schools.purge(a); } catch (e) { e7 = e.message; }
    ok('удалить навсегда не из корзины — отказ', e7 && e7.includes('not_trashed'));
    await q.Schools.trash(a);
    const cnt = await q.DB.countSchool(a);
    const nA = (await q.DB.inSchool(a).list('students')).length;
    ok('countSchool считает записи школы', nA > 0 && cnt.students === nA, JSON.stringify(cnt) + ' / ' + nA);
    const one = await q.DB.exportSchool(a);
    ok('копия школы: только её записи и реестр', one._kind === 'school' && one._school.id === a
      && one.students.length === nA && one.meta.every((m) => String(m.key).startsWith(a + '|')));
    e7 = null;
    try { await q.DB.importAll(one); } catch (e) { e7 = e.message; }
    ok('копию одной школы importAll не принимает', e7 && e7.includes('school_copy_not_backup') && q.DB.schools().some((s) => s.id === b));
    const dump7 = await q.DB.exportAll();
    ok('копия хранит отметки реестра', dump7.meta.find((m) => m.key === 'schools').value.some((s) => s.id === a && s.trashedAt && s.archivedAt));
    ok('до срока корзина не чистится', (await q.Schools.purgeExpired(new Date())) === 0);
    ok('через 31 день — удалена', (await q.Schools.purgeExpired(new Date(Date.now() + 31 * 86400000))) === 1);
    ok('школы нет в реестре', !q.DB.schools().some((s) => s.id === a));
    raw = await rawOpenV2();
    const left = [];
    for (const n of ['meta', 'students']) left.push(...(await rawAll(raw, n)).filter((k) => String(k).startsWith(a + '|')));
    raw.close();
    ok('ни одной записи удалённой школы', left.length === 0, left.join(','));
    ok('соседняя школа цела', (await q.DB.inSchool(b).get('students', 'keep-1')) !== null);
    await q.Schools.complete(b);
    await q.Schools.archive(b);
    await q.Schools.trash(b);
    const cur = q.DB.currentSchool();
    ok('всё в корзине → новая рабочая школа', cur && cur.id !== b && !cur.completed && !cur.trashedAt);
    await q.DB.importAll(dump7);
    ok('восстановление копии возвращает корзину как есть', q.Schools.trashed().some((s) => s.id === a));
  }

  console.log('8. Обезличивание (Ф4, 27.11.2026)');
  {
    let q = page();
    await q.DB.ready();
    const A = q.DB.currentSchool().id;
    await q.DB.put('students', { id: 'p1', values: { lastName: 'Иванов', firstName: 'Иван', phone: '+420', email: 'i@x', address: 'Praha', notes: 'секрет', congregation: 'Прага-Север', textbookFormat: 'print', custom1: 'текст' },
      origin: 'branchList', status: 'wontCome', statusReason: 'болезнь', gender: 'brother', relations: [], textbookLanguages: ['ru'], previousInvites: [{ schoolId: 'old', number: 1, year: 2025, status: 'wontCome', reason: 'работа' }],
      history: [{ at: '2026-01-01', type: 'status', from: 'invited', to: 'wontCome', reason: 'болезнь' }] });
    await q.DB.put('students', { id: 'p2', values: { lastName: 'Анна', firstName: 'Б', phone: '1' }, origin: 'branchList', status: 'attended', previousInvites: [], history: [] });
    await q.DB.put('registrations', { id: 'r1', studentId: 'p1', lastName: 'Иванов', firstName: 'Иван', phone: '+420', email: 'i@x', address: 'Praha', attending: 'no', attendReason: 'болезнь', specialNeeds: 'x', languages: ['ru'], format: ['print'], submittedAt: '2026-01-01' });
    await q.DB.setMeta('afterSchool_s253', { notAttendedFromList: [{ name: 'Петров', congregation: 'Брно', reason: 'семья' }], attendedNotOnList: [{ name: 'Сидоров', congregation: 'Вена' }], hidden: [], submitted: true });
    await q.Schools.complete(A);
    const B = (await q.Schools.create({ language: 'ru' })).id;
    await q.Students.reinvite(A, 'p1', B);
    const nA8 = (await q.DB.inSchool(A).list('students')).length;
    const beforeDump = await q.DB.exportAll();
    let e8 = null;
    try { await q.Schools.anonymize(A); } catch (e) { e8 = e.message; }
    ok('не из архива — отказ', e8 && e8.includes('anonymize_archived'));
    await q.Schools.archive(A);
    const res = await q.Schools.anonymize(A);
    ok('итог: пионеры, анкеты, другие школы', res.students === nA8 && res.registrations === 1 && res.otherSchools === 1, JSON.stringify(res));
    const sA = q.DB.inSchool(A);
    const a1 = (await sA.list('students')).find((x) => x.id === 'p1');
    const a2 = (await sA.list('students')).find((x) => x.id === 'p2');
    const num = (v) => Number((String(v).match(/"n":(\d+)/) || [])[1]);
    ok('ФИО → «Пионер №N» по алфавиту', a1.values.lastName.includes('anon_name') && num(a2.values.lastName) < num(a1.values.lastName) && a1.values.firstName === '', a1.values.lastName + ' / ' + a2.values.lastName);
    ok('контакты и текст стёрты', !('phone' in a1.values) && !('email' in a1.values) && !('address' in a1.values) && !('notes' in a1.values) && !('custom1' in a1.values));
    ok('статистика осталась', a1.values.congregation === 'Прага-Север' && a1.values.textbookFormat === 'print' && a1.status === 'wontCome' && a1.gender === 'brother');
    ok('причины стёрты: карточка, история, прошлые приглашения', a1.statusReason === '' && a1.history[0].reason === '' && a1.previousInvites[0].reason === '');
    const r1 = (await sA.list('registrations'))[0];
    ok('анкета: только выбор из списка', !r1.lastName && !r1.phone && !r1.attendReason && !r1.specialNeeds && r1.attending === 'no' && r1.languages[0] === 'ru');
    const s253 = await sA.getMeta('afterSchool_s253');
    ok('S-253: имена ручных строк и причины', s253.notAttendedFromList[0].name.includes('anon_manual') && s253.notAttendedFromList[0].reason === '' && s253.attendedNotOnList[0].congregation === 'Вена' && s253.submitted === true);
    const b1 = (await q.DB.inSchool(B).list('students'))[0];
    ok('другая школа: причина в отметке стёрта, имя её пионера цело', b1.previousInvites.find((p) => p.schoolId === A).reason === '' && b1.values.lastName === 'Иванов');
    ok('отметка в реестре и оба реестра обезличенных', !!q.DB.schools().find((x) => x.id === A).anonymizedAt
      && (await q.DB.getMeta('anonymizedSchools')).some((x) => x.id === A) && JSON.parse(LS.get('pioneer-school:anonymizedSchools')).some((x) => x.id === A));
    e8 = null;
    try { await q.Schools.anonymize(A); } catch (e) { e8 = e.message; }
    ok('повторно — отказ', !!e8);
    await q.DB.importAll(JSON.parse(JSON.stringify(beforeDump)));
    const back = (await q.DB.inSchool(A).list('students')).find((x) => x.id === 'p1');
    ok('старая копия модуля → обезличено снова', back.values.lastName.includes('anon_name') && !back.values.phone && !!q.DB.schools().find((x) => x.id === A).anonymizedAt);
    ok('старая копия: реестр в базе восстановлен', (await q.DB.getMeta('anonymizedSchools')).some((x) => x.id === A));
    raw = await rawOpenV2();
    const oldRows = beforeDump.students.filter((r) => String(r.id).startsWith(A + '|'));
    const oldReg = beforeDump.meta.find((m) => m.key === 'schools');
    await rawPut(raw, 'students', oldRows);
    await rawPut(raw, 'meta', [oldReg, { key: 'anonymizedSchools', value: [] }]);
    raw.close();
    q = page();
    await q.DB.ready();
    const back2 = (await q.DB.inSchool(A).list('students')).find((x) => x.id === 'p1');
    ok('сырая копия хаба без реестра в базе → обезличено по localStorage', back2.values.lastName.includes('anon_name') && !back2.values.email);
  }

  console.log('9. Удаление из корзины удаляет письма школы (аудит 09, Ф5, 29.11.2026)');
  {
    const store = new Map();
    let broken = false;
    const CWDocs = {
      available: () => true,
      listAll: async ({ module }) => [...store.values()].filter((r) => r.module === module),
      remove: async (id) => { if (broken) throw new Error('docs-down'); store.delete(id); },
    };
    const q = page({ CWDocs });
    await q.DB.ready();
    const A = q.DB.currentSchool().id;
    await q.DB.put('students', { id: 'lp1', values: { lastName: 'Летов', firstName: 'Пётр' }, origin: 'branchList', status: 'invited', previousInvites: [], history: [] });
    await q.Schools.complete(A);
    const B = (await q.Schools.create({ language: 'ru' })).id;
    const put = (r) => store.set(r.id, { module: 'pioneer-school', ref: {}, data: {}, body: '', ...r });
    put({ id: 'd1', data: { _school: A } });
    put({ id: 'd2', ref: { entity: 'student', id: 'lp1' } });
    put({ id: 'd3', data: { _school: B } });
    put({ id: 'd4', module: 'circuit-planner', data: { _school: A } });
    await q.Schools.archive(A);
    await q.Schools.trash(A);
    ok('счёт писем школы для окна', (await q.Schools.countLetters(A, await q.Schools.pioneerIndex(A))) === 2);
    broken = true;
    let e9 = null;
    try { await q.Schools.purge(A); } catch (e) { e9 = e.message; }
    ok('сбой удаления писем → школа остаётся в корзине', e9 === 'docs-down' && q.Schools.trashed().some((s) => s.id === A));
    const others9 = q.Schools.trashed().filter((s) => s.id !== A).length;
    const n9 = await q.Schools.purgeExpired(new Date(Date.now() + 31 * 86400000));
    ok('корзина по сроку при сбое писем школу не трогает, остальные удаляет', n9 === others9 && q.Schools.trashed().some((s) => s.id === A), n9 + '/' + others9);
    broken = false;
    put({ id: 'd1', data: { _school: A } });
    const res9 = await q.Schools.purge(A);
    ok('удалить навсегда: письма школы удалены, число возвращено', res9.letters === 2 && !store.has('d1') && !store.has('d2'), JSON.stringify(res9));
    ok('чужие письма целы', store.has('d3') && store.has('d4'));
    ok('школы нет в реестре', !q.DB.schools().some((s) => s.id === A));
    await q.Schools.complete(B);
    await q.Schools.archive(B);
    await q.Schools.trash(B);
    ok('корзина по сроку удаляет и письма', (await q.Schools.purgeExpired(new Date(Date.now() + 31 * 86400000))) === 1 && !store.has('d3') && store.has('d4'));
  }

  console.log(fails ? `\nИтого провалено: ${fails}` : '\nИтого: все сценарии пройдены');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
