// app/tasks.js — Задания.
// Классический сценарий: общая глобальная область с js/app.js и соседями (js/app/*.js); порядок — index.html.

// ---------- ЗАДАНИЯ (Ф6) ----------
// Доска «Tasks» и раздел G мастер-макета. Решения Алекса 15.11.2026: правило
// участников — на задание; каждое задание один раз в каждом классе; библиотека
// общая, тексты всегда текущие. Ф6a (20.11): день и время — из расписания по
// практическому занятию задания; преподаватель — ручная правка → буква части
// урока. Логика — js/modules/tasks.js, js/modules/schedule.js.

const taskUi = { no: 1, classId: null, lang: null };

function taskStatus(text) { const el = $('#task-status'); if (el) el.textContent = text || ''; }

function taskSchoolLang() { return Students._schoolLanguage() || PSTasks.FALLBACK_LANG; }

function taskTeacherName(cls, letter, assignment) {
  if (!letter) return '';
  const own = String((cls || {})[letter === 'A' ? 'teacherA' : 'teacherB'] || '').trim();
  if (own) return own;
  return String((assignment || {})[letter === 'A' ? 'teacherA' : 'teacherB'] || '').trim();
}

function taskTeacherLabel(letter) {
  return letter === 'A' ? T('ps.app.prepodavatel_a') : letter === 'Б' ? T('ps.ui.prepodavatel_b') : '—';
}

async function taskContext() {
  const [library, all, classes, students, assignment, times, issued] = await Promise.all([
    PSTasks.library(), PSTasks.assignments(), PSClasses.list(), Students.list(), Assignment.get(), PSSchedule.times(), taskIssued()
  ]);
  const days = PSSchedule.build(assignment.startDate || '', times, taskSchoolLang());
  return { library, all, classes, students, assignment, days, issued };
}

/** Выданные письма-задания текущей школы из общего архива документов:
    Map «<classId>:<no>» → последний снимок (идея 01.12.2026 — показать учёт,
    который taskLetterSnapshot уже пишет). Без архива — пустая карта. */
async function taskIssued() {
  const map = new Map();
  if (!Letters.archiveAvailable()) return map;
  const school = Letters.currentSchoolId();
  const rows = await CWDocs.listAll({ module: Letters.MODULE });
  for (const row of rows) {
    const ref = row.ref || {};
    if (ref.entity !== 'task' || !ref.id) continue;
    const tag = row.data && row.data._school;
    if (tag && school && tag !== school) continue;
    if (!map.has(ref.id)) map.set(ref.id, row); // listAll — от новых к старым
  }
  return map;
}

/** Чип «выдано 12.12» у задания; состав изменился после выдачи — предупреждение. */
function taskIssuedChip(row, names) {
  if (!row) return '';
  let date = '';
  try { date = new Date(row.lastAt || row.createdAt).toLocaleDateString(document.documentElement.lang || 'ru', { day: '2-digit', month: '2-digit' }); } catch (e) { date = ''; }
  const changed = String(row.entityTitle || '') !== names.join(', ');
  return `<span class="ps-chip ${changed ? 'ps-chip--warn' : 'ps-chip--ok'}">✉ ${esc(T(changed ? 'ps.task.issued_changed' : 'ps.task.issued', { date }))}</span>`;
}

/** «Поделиться» с файлом (идея 01.12.2026): только где браузер принимает PDF. */
function taskCanShare() {
  try {
    const nav = navigator;
    if (typeof nav.share !== 'function' || typeof nav.canShare !== 'function' || typeof File !== 'function') return false;
    return !!nav.canShare({ files: [new File(['%PDF'], 'probe.pdf', { type: 'application/pdf' })] });
  } catch (e) { return false; }
}

/** «Практ. 1 · Вт, 02.02 · 13:00–14:25» */
function taskWhen(res, opts = {}) {
  if (!res.practical) return '';
  const T2 = opts.L || T;
  const day = res.date ? schDayName(res.date, opts.locale) + ', ' + (opts.date ? opts.date(res.date) : psDate(res.date)) : T2(opts.L ? 'doc.ps.task.day' : 'ps.task.day_n', { n: res.day });
  return [T2(opts.L ? 'doc.ps.sch.practical' : 'ps.sch.practical_n', { n: res.practical }), day, res.start + '–' + res.end].join(' · ');
}

function taskMembers(ctx, classId) {
  return ctx.students.filter((s) => s.classId === classId && PSClasses.isConfirmed(s));
}

async function renderTasks() {
  const ctx = await taskContext();
  if (!taskUi.lang) taskUi.lang = taskSchoolLang();
  if (!ctx.classes.some((c) => c.id === taskUi.classId)) taskUi.classId = ctx.classes.length ? ctx.classes[0].id : null;
  const cls = ctx.classes.find((c) => c.id === taskUi.classId) || null;

  const sel = $('#task-class');
  sel.innerHTML = ctx.classes.length
    ? ctx.classes.map((c) => `<option value="${esc(c.id)}" ${c.id === taskUi.classId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')
    : `<option value="">${esc(T('ps.task.no_classes'))}</option>`;
  sel.disabled = !ctx.classes.length;
  sel.onchange = () => { taskUi.classId = sel.value; renderTasks(); };
  $('#task-auto').disabled = !cls;
  $('#export-task-slips').disabled = !cls;
  $('#task-auto').onclick = () => taskAutoFill(ctx, cls);
  $('#export-task-slips').onclick = () => taskPrintSlips(ctx, cls);

  const lang = taskSchoolLang();
  $('#task-list').innerHTML = ctx.library.map((t) => {
    const txt = PSTasks.text(t, lang);
    return `<li class="ps-task-item"><button type="button" class="ps-task-li${t.no === taskUi.no ? ' ps-task-li--on' : ''}" data-no="${t.no}" data-ro-allow aria-current="${t.no === taskUi.no}">
      <b>${t.no}</b><span title="${esc(txt.title || '')}">${esc(txt.title || T('ps.task.untitled'))}</span>${t.practical ? `<small>${esc(T('ps.sch.practical_n', { n: t.practical }))}</small>` : t.lesson ? `<small>${esc(T('ps.task.lesson_n', { n: t.lesson }))}</small>` : ''}</button>
      <button type="button" class="md-icon-btn ps-task-dl" data-no="${t.no}" data-ro-allow title="${esc(T('ps.task.pdf_one', { n: t.no }))}" aria-label="${esc(T('ps.task.pdf_one', { n: t.no }))}">${TASK_DL_ICON}</button></li>`;
  }).join('');
  $all('.ps-task-li').forEach((b) => { b.onclick = () => { taskUi.no = Number(b.dataset.no); renderTasks(); }; });
  $all('.ps-task-dl').forEach((b) => { b.onclick = () => taskIssueLetter(cls, Number(b.dataset.no)); });
  $('#task-zip-all').onclick = () => taskDownloadAll(cls);

  renderTaskEditor(ctx);
  renderTaskDistribution(ctx, cls);
  applyReadOnly('tasks');
}

function renderTaskEditor(ctx) {
  const t = ctx.library.find((x) => x.no === taskUi.no) || ctx.library[0];
  const lang = taskUi.lang;
  const own = (t.texts || {})[lang] || {};
  const langs = Students.LANGUAGE_PRESETS.slice();
  if (!langs.includes(lang)) langs.push(lang);
  const opt = (v, label, cur) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(label)}</option>`;
  $('#task-edit').innerHTML = `
    <h3>${esc(T('ps.task.edit_title', { n: t.no }))}</h3>
    <label><span>${esc(T('ps.task.text_lang'))}</span><select id="te-lang" data-ro-allow>${langs.map((c) => opt(c, Students.languageName(c), lang)).join('')}</select></label>
    <label><span>${esc(T('ps.task.f.title'))}</span><input type="text" id="te-title" value="${esc(own.title || '')}"></label>
    <label><span>${esc(T('ps.task.f.situation'))}</span><textarea id="te-situation" rows="3">${esc(own.situation || '')}</textarea></label>
    <div class="ps-task-row">
      <label><span>${esc(T('ps.task.f.kind'))}</span><input type="text" id="te-kind" value="${esc(own.kind || '')}"></label>
      <label><span>${esc(T('ps.task.f.time'))}</span><input type="text" id="te-time" value="${esc(own.time || '')}"></label>
    </div>
    <label><span>${esc(T('ps.task.f.note'))}</span><textarea id="te-note" rows="2">${esc(own.note || '')}</textarea></label>
    <label><span>${esc(T('ps.task.f.description'))}</span><textarea id="te-description" rows="7">${esc(own.description || '')}</textarea></label>
    <p class="hint">${esc(T('ps.task.markup_hint'))}</p>
    <div class="ps-task-row">
      <label><span>${esc(T('ps.task.f.lesson'))}</span><select id="te-lesson">${opt('', '—', t.lesson || '')}${Array.from({ length: PSTasks.LESSONS }, (_, i) => opt(i + 1, String(i + 1), t.lesson)).join('')}</select></label>
      <label><span>${esc(T('ps.task.f.participants'))}</span><select id="te-count">${[2, 3, 4].map((n) => opt(n, String(n), t.participants)).join('')}</select></label>
    </div>
    <label><span>${esc(T('ps.sch.f.practical'))}</span><select id="te-practical">${opt('', T('ps.sch.practical_none'), t.practical || '')}${PSTasks.PRACTICALS.map((n) => {
      const at = PSSchedule.practical(n);
      return opt(n, T('ps.sch.practical_n', { n }) + ' · ' + T('ps.sch.lesson_label', { n: PSSchedule.label(at.id) }) + ' · ' + T('ps.task.day_n', { n: at.day }), t.practical);
    }).join('')}</select></label>
    <label><span>${esc(T('ps.task.f.rule'))}</span><select id="te-rule">${PSTasks.RULES.map((r) => opt(r, T('ps.task.rule.' + r), t.rule)).join('')}</select></label>
    <p class="hint">${esc(T('ps.task.shared_hint'))}</p>
    <div class="btn-row"><button type="button" class="md-btn md-btn-outlined" id="te-official">${esc(T('ps.task.official'))}</button></div>`;
  $('#te-official').onclick = () => taskLoadOfficial();
  $('#te-lang').onchange = (e) => { taskUi.lang = e.target.value; renderTasks(); };
  const save = async () => {
    const texts = { ...(t.texts || {}) };
    texts[lang] = {
      title: $('#te-title').value.trim(), situation: $('#te-situation').value.trim(), description: $('#te-description').value.trim(),
      kind: $('#te-kind').value.trim(), time: $('#te-time').value.trim(), note: $('#te-note').value.trim()
    };
    await PSTasks.saveTask({ ...t, texts, lesson: Number($('#te-lesson').value) || null, practical: Number($('#te-practical').value) || null, participants: Number($('#te-count').value), rule: $('#te-rule').value });
    renderTasks();
  };
  ['#te-title', '#te-situation', '#te-description', '#te-kind', '#te-time', '#te-note', '#te-lesson', '#te-practical', '#te-count', '#te-rule'].forEach((id) => { $(id).onchange = save; });
}

function renderTaskDistribution(ctx, cls) {
  const box = $('#task-dist');
  $('#task-dist-title').textContent = cls ? T('ps.task.dist_title', { name: cls.name }) : T('ps.task.dist');
  if (!cls) { box.innerHTML = `<p class="hint">${esc(T('ps.task.no_classes_hint'))}</p>`; return; }
  const members = taskMembers(ctx, cls.id);
  const byId = new Map(members.map((s) => [s.id, s]));
  const allById = new Map(ctx.students.map((s) => [s.id, s]));
  const lang = taskSchoolLang();
  const dayOpt = (v, label, cur) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(label)}</option>`;

  // Перерисовка после выбора/выдачи не должна сворачивать открытые задания.
  const open = new Set(Array.from(box.querySelectorAll('.ps-task-slot[open]')).map((d) => d.dataset.no));
  const share = taskCanShare();
  box.innerHTML = ctx.library.map((t) => {
    const slot = PSTasks.slot(ctx.all, cls.id, t.no);
    const res = PSTasks.resolve(t, slot, ctx.days);
    const probs = PSTasks.problems(t, slot, byId);
    const names = slot.people.map((id) => allById.get(id)).filter(Boolean).map((s) => Students.fullName(s));
    const txt = PSTasks.text(t, lang);
    const chips = probs.length
      ? probs.map((p) => `<span class="ps-chip ps-chip--warn">${esc(T('ps.task.prob.' + p))}</span>`).join('')
      : `<span class="ps-chip ps-chip--ok">✓</span>`;
    const when = [taskWhen(res) || T('ps.sch.practical_none'), res.teacher ? taskTeacherName(cls, res.teacher, ctx.assignment) || taskTeacherLabel(res.teacher) : ''].filter(Boolean).join(' · ');
    const pickers = Array.from({ length: t.participants }, (_, i) => {
      const cur = slot.people[i] || '';
      const opts = [`<option value="">—</option>`].concat(members.map((s) => `<option value="${esc(s.id)}" ${s.id === cur ? 'selected' : ''}>${esc(Students.fullName(s))}</option>`));
      if (cur && !byId.has(cur)) opts.push(`<option value="${esc(cur)}" selected>${esc(allById.has(cur) ? Students.fullName(allById.get(cur)) : '?')}</option>`);
      return `<label><span>${esc(T(i === 0 ? 'ps.task.role.main' : 'ps.task.role.helper'))}</span><select class="td-person" data-no="${t.no}" data-i="${i}">${opts.join('')}</select></label>`;
    }).join('');
    const issued = taskIssuedChip(ctx.issued.get(cls.id + ':' + t.no), names);
    return `<details class="ps-task-slot" data-no="${t.no}" ${open.has(String(t.no)) ? 'open' : ''}>
      <summary><b>${esc(T('ps.task.short', { n: t.no }))}</b> <span>${esc(names.join(' + ') || '—')}</span>
        <span class="ps-task-slot__meta">${esc(when)}</span> ${chips} ${issued}</summary>
      ${txt.title ? `<p class="hint">${esc(txt.title)}${txt.fallback ? ' · ' + esc(T('ps.task.fallback', { lang: Students.languageName(txt.lang) })) : ''}</p>` : `<p class="hint">${esc(T('ps.task.no_text'))}</p>`}
      <p class="hint">${esc(T('ps.task.rule_label', { rule: T('ps.task.rule.' + t.rule) }))}</p>
      <div class="ps-task-row">${pickers}</div>
      <div class="ps-task-row">
        <label><span>${esc(T('ps.task.f.teacher'))}</span><select class="td-teacher" data-no="${t.no}">
          ${dayOpt('', T('ps.task.auto_value', { v: res.autoTeacher ? taskTeacherLabel(res.autoTeacher) : '—' }), slot.teacher || '')}
          ${PSTasks.TEACHERS.map((l) => dayOpt(l, taskTeacherLabel(l) + (taskTeacherName(cls, l, ctx.assignment) ? ' · ' + taskTeacherName(cls, l, ctx.assignment) : ''), slot.teacher)).join('')}</select></label>
        <label><span>${esc(T('ps.task.f.signer'))}</span><select class="td-signer" data-no="${t.no}">
          ${PSTasks.SIGNERS.map((w) => dayOpt(w, taskSignerLabel(cls, w, ctx.assignment), PSTasks.signerOf(slot, res))).join('')}</select></label>
      </div>
      <div class="btn-row"><button type="button" class="md-btn md-btn-tonal td-letter" data-no="${t.no}" data-ro-allow ${slot.people.length ? '' : 'disabled'}>${esc(T('ps.task.letter'))}</button>${share ? `<button type="button" class="md-btn md-btn-outlined td-share" data-no="${t.no}" data-ro-allow ${slot.people.length ? '' : 'disabled'}>${esc(T('ps.task.share'))}</button>` : ''}</div>
    </details>`;
  }).join('');

  const update = async (no, fn) => {
    const all = await PSTasks.assignments();
    const slot = PSTasks.slot(all, cls.id, no);
    fn(slot);
    await PSTasks.saveAssignments(PSTasks.setSlot(all, cls.id, no, slot));
    renderTasks();
  };
  $all('.td-person', box).forEach((s) => {
    s.onchange = () => update(Number(s.dataset.no), (slot) => {
      const i = Number(s.dataset.i);
      const people = slot.people.slice();
      while (people.length <= i) people.push('');
      const prev = people.indexOf(s.value);
      if (s.value && prev >= 0 && prev !== i) people[prev] = people[i];
      people[i] = s.value;
      slot.people = people.filter(Boolean);
    });
  });
  $all('.td-teacher', box).forEach((s) => { s.onchange = () => update(Number(s.dataset.no), (slot) => { slot.teacher = s.value || null; }); });
  $all('.td-signer', box).forEach((s) => { s.onchange = () => update(Number(s.dataset.no), (slot) => { slot.signer = s.value || null; }); });
  $all('.td-letter', box).forEach((b) => { b.onclick = () => taskIssueLetter(cls, Number(b.dataset.no)); });
  $all('.td-share', box).forEach((b) => { b.onclick = () => taskShareLetter(cls, Number(b.dataset.no)); });
}

// ---------- ПИСЬМА-ЗАДАНИЯ (30.11.2026) ----------
// Формат оригинала — js/export/taskLetterPdf.js, тексты — js/modules/taskSource.js
// (решения Алекса там же). Один PDF на задание, все участники в нём.

function taskSignerLabel(cls, who, assignment) {
  if (who === 'me') return T('ps.task.signer.me');
  const name = taskTeacherName(cls, who, assignment);
  return taskTeacherLabel(who) + (name ? ' · ' + name : '');
}

/** Кто подписывает: { name, email, phone }. 'me' — отправитель хаба. */
async function taskSigner(cls, who, assignment) {
  if (who === 'me') {
    if (self.CWSender) { try { await self.CWSender.ready(); } catch (e) { /* деградация — прежний снимок */ } }
    const s = (self.CWSender && self.CWSender.get()) || {};
    return { name: String(s.name || '').trim(), email: String(s.email || '').trim(), phone: String(s.phone1 || s.phone2 || '').trim(), who };
  }
  const L = who === 'A' ? 'A' : 'B';
  return {
    name: taskTeacherName(cls, who, assignment),
    email: String((cls || {})['teacher' + L + 'Email'] || '').trim(),
    phone: String((cls || {})['teacher' + L + 'Phone'] || '').trim(),
    who
  };
}

/** Данные письма. Язык — языка школы, если письма на нём загружены, иначе русский. */
function taskLetterPayload(ctx, cls, t, signer) {
  const schoolLang = taskSchoolLang();
  const lang = PSTaskSource.has(schoolLang) ? schoolLang : PSTaskSource.FALLBACK_LANG;
  const pack = PSTaskSource.pack(lang);
  const meta = PSTaskSource.META[t.no] || {};
  const own = (pack.tasks || {})[t.no] || {};
  const txt = PSTasks.text(t, lang);
  const slot = cls ? PSTasks.slot(ctx.all, cls.id, t.no) : { people: [] };
  const byId = new Map(ctx.students.map((s) => [s.id, s]));
  const locale = (PSDocLang.LOCALES || {})[lang] || 'ru-RU';
  let date = '';
  try { date = new Date().toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { date = psDate(self.CWDates ? self.CWDates.today() : ''); }
  const practical = t.practical || meta.practical;
  return {
    lang, schoolLang, fallback: lang !== schoolLang, pack, no: t.no,
    form: own.form || '', code: meta.code || '',
    date,
    day: (pack.days || {})[practical] || '',
    lessonTitle: own.lessonTitle || '',
    kind: txt.kind, time: txt.time, situation: txt.situation, note: txt.note, description: txt.description,
    people: slot.people.map((id) => byId.get(id)).filter(Boolean).map((s) => Students.fullName(s)),
    signer
  };
}

const TASK_DL_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z"/></svg>';

/** Письмо одного задания. Есть участники в выбранном классе — письмо с
    именами; нет класса или участников — пустое письмо, имена и подпись
    вписываются от руки (решение Алекса 01.12.2026).
    → { doc, p, filename, cls, t, who } или { error: ключ перевода }. */
async function taskBuildLetter(ctx, cls, t) {
  if (!(await PSPdf.ensure('taskletter'))) return { abort: true };
  const slot = cls ? PSTasks.slot(ctx.all, cls.id, t.no) : { people: [] };
  const blank = !slot.people.length;
  const res = PSTasks.resolve(t, slot, ctx.days);
  const who = cls ? PSTasks.signerOf(slot, res) : 'me';
  const signer = await taskSigner(cls, who, ctx.assignment);
  if (!blank && !signer.name) return { error: who === 'me' ? 'ps.task.letter_no_sender' : 'ps.task.letter_no_teacher' };
  const p = taskLetterPayload(ctx, cls, t, signer);
  p.blank = blank;
  if (!p.situation && !p.description) return { error: 'ps.task.letter_no_text' };
  const doc = PSTaskLetter.build(p);
  return { doc, p, filename: PSTaskLetter.filename(p, T('ps.task.letter_file')), text: PSTaskLetter.plainText(p), cls, t, who };
}

/** Учёт выданного — только письмо с именами (пустое никому не выдано).
    reason: 'print' — скачан PDF, 'send' — ушёл через «Поделиться». */
function taskLetterSnapshot(r, reason) {
  if (r.p.blank || !r.cls) return Promise.resolve(null);
  return Letters.snapshotFor({
    templateId: 'ps-task-letter', context: 'school.task.letter',
    title: T('ps.task.letter_title', { n: r.t.no }), lang: r.p.lang, format: 'text', subject: '',
    body: r.text,
    data: { task: r.t.no, classId: r.cls.id, signer: r.who }
  }, { entity: 'task', id: r.cls.id + ':' + r.t.no, title: (r.p.people || []).join(', ') }, reason || 'print', false);
}

/** Собрать письмо одного задания; ошибки показывает сам → r или null. */
async function taskPrepareLetter(cls, no) {
  if (!(await PSPdf.ensure('taskletter'))) return null;
  const ctx = await taskContext();
  const t = ctx.library.find((x) => x.no === no);
  if (!t) return null;
  let r;
  try { r = await taskBuildLetter(ctx, cls, t); } catch (error) {
    Dlg.alert(T('ps.app.pdf_failed', { error: error.message }));
    return null;
  }
  if (r.abort) return null;
  if (r.error) { Dlg.alert(T(r.error)); return null; }
  return r;
}

async function taskIssueLetter(cls, no) {
  const r = await taskPrepareLetter(cls, no);
  if (!r) return;
  try { r.doc.save(r.filename); } catch (error) {
    return void Dlg.alert(T('ps.app.pdf_failed', { error: error.message }));
  }
  taskStatus(r.p.fallback ? T('ps.task.letter_fallback', { lang: Students.languageName(r.p.schoolLang) }) : T('ps.task.letter_done', { file: r.filename }));
  await taskLetterSnapshot(r, 'print');
  if (!r.p.blank) renderTasks();
}

/** «Поделиться» письмом: PDF вложением в почту/WhatsApp/Telegram.
    iOS Safari теряет жест нажатия, пока собирается PDF (NotAllowedError) —
    тогда второе нажатие в окне «Письмо готово» (как с копией в хабе). */
async function taskShareLetter(cls, no) {
  const r = await taskPrepareLetter(cls, no);
  if (!r) return;
  let file;
  try { file = new File([r.doc.output('blob')], r.filename, { type: 'application/pdf' }); } catch (error) {
    return void Dlg.alert(T('ps.app.pdf_failed', { error: error.message }));
  }
  const share = () => navigator.share({ files: [file], title: r.filename });
  try {
    await share();
  } catch (error) {
    if (error && error.name === 'AbortError') return;
    if (!error || error.name !== 'NotAllowedError') return void Dlg.alert(T('ps.app.pdf_failed', { error: error ? error.message : '' }));
    if (!(await Dlg.confirm(T('ps.task.share_again'), { okLabel: T('ps.task.share') }))) return;
    try { await share(); } catch (again) {
      if (again && again.name === 'AbortError') return;
      return void Dlg.alert(T('ps.app.pdf_failed', { error: again ? again.message : '' }));
    }
  }
  taskStatus(T('ps.task.shared', { file: r.filename }));
  await taskLetterSnapshot(r, 'send');
  renderTasks();
}

/** «Скачать все письма»: ZIP, отдельный PDF на каждое задание
    (решение Алекса 01.12.2026). Неготовые задания перечисляются заранее. */
async function taskDownloadAll(cls) {
  if (!(await PSPdf.ensure('taskletter'))) return;
  const ctx = await taskContext();
  const built = [];
  const problems = [];
  try {
    for (const t of ctx.library) {
      const r = await taskBuildLetter(ctx, cls, t);
      if (r.abort) return;
      if (r.error) problems.push(T('ps.task.zip_line', { n: t.no, reason: T(r.error) }));
      else built.push(r);
    }
  } catch (error) {
    return void Dlg.alert(T('ps.task.zip_failed', { error: error.message }));
  }
  if (!built.length) return void Dlg.alert(T('ps.task.zip_none') + (problems.length ? '\n\n' + problems.join('\n') : ''));
  if (problems.length) {
    const ok = await Dlg.confirm(T('ps.task.zip_problems', { list: problems.join('\n') }), { okLabel: T('ps.task.zip_ok') });
    if (!ok) return;
  }
  try {
    const files = built.map((r) => ({ name: PSZip.safeName(r.filename.replace(/\.pdf$/i, '')) + '.pdf', data: new Uint8Array(r.doc.output('arraybuffer')) }));
    // Имя архива — латиницей (см. dispatch.js: кириллицу в download часть браузеров теряет)
    PSZip.download(PSZip.build(files), 'pioneer-school-tasks.zip');
  } catch (error) {
    return void Dlg.alert(T('ps.task.zip_failed', { error: error.message }));
  }
  await Promise.all(built.map((r) => taskLetterSnapshot(r, 'print')));
  renderTasks();
  const fb = built.find((r) => r.p.fallback);
  taskStatus(T('ps.task.zip_done', { n: built.length }) + (fb ? ' ' + T('ps.task.letter_fallback', { lang: Students.languageName(fb.p.schoolLang) }) : ''));
}

/** «Загрузить официальные тексты» — русские тексты библиотеки заменяются (решение Алекса). */
async function taskLoadOfficial() {
  if (!(await PSPdf.ensure('tasksrc'))) return;
  const lang = PSTaskSource.FALLBACK_LANG;
  const lib = await PSTasks.library();
  const { library, changed } = PSTasks.applyOfficial(lib, PSTaskSource, lang);
  if (!changed.length) return void Dlg.alert(T('ps.task.official_same'));
  const filled = lib.filter((t) => changed.includes(t.no) && PSTasks.TEXT_FIELDS.some((k) => String(((t.texts || {})[lang] || {})[k] || '').trim())).length;
  const ok = await Dlg.confirm(T('ps.task.official_confirm', { n: changed.length, own: filled }), { okLabel: T('ps.task.official_ok'), danger: filled > 0 });
  if (!ok) return;
  await DB.setMeta(PSTasks.KEYS.library, library);
  taskUi.lang = lang;
  await renderTasks();
  taskStatus(T('ps.task.official_done', { n: changed.length }));
}

async function taskAutoFill(ctx, cls) {
  if (!cls) return;
  const members = taskMembers(ctx, cls.id);
  const all = await PSTasks.assignments();
  const { slots, filled } = PSTasks.propose(ctx.library, all[cls.id] || {}, members);
  await PSTasks.saveAssignments({ ...all, [cls.id]: slots });
  await renderTasks();
  taskStatus(T('ps.task.auto_done', { n: filled }));
}

function taskPrintSlips(ctx, cls) {
  if (!cls) return;
  const lang = taskSchoolLang();
  const docLang = PSDocLang.LANGS.includes(lang) ? lang : PSDocLang.get();
  const L = (k, v) => (typeof CWI18n !== 'undefined' ? CWI18n.t(k, v, docLang) : k);
  const byId = new Map(ctx.students.map((s) => [s.id, s]));
  const date = (iso) => { try { return iso ? new Date(iso + 'T00:00:00').toLocaleDateString(PSDocLang.LOCALES[docLang] || 'ru-RU') : ''; } catch (e) { return iso; } };
  const slips = ctx.library.map((t) => {
    const slot = PSTasks.slot(ctx.all, cls.id, t.no);
    if (!slot.people.length) return '';
    const res = PSTasks.resolve(t, slot, ctx.days);
    const txt = PSTasks.text(t, lang);
    const people = slot.people.map((id) => byId.get(id)).filter(Boolean).map((s) => esc(Students.fullName(s)));
    const when = [t.lesson ? L('doc.ps.task.lesson', { n: t.lesson }) : '', taskWhen(res, { L, date, locale: PSDocLang.LOCALES[docLang] })].filter(Boolean).join(' · ');
    const teacher = taskTeacherName(cls, res.teacher, ctx.assignment);
    return `<section class="slip">
      <h2>${esc(L('doc.ps.task.head', { n: t.no }))}${txt.title ? ' · ' + esc(txt.title) : ''}</h2>
      <p class="ln"><b>${esc(L('doc.ps.task.people'))}:</b> ${people.join(', ')}</p>
      ${when ? `<p class="ln">${esc(when)}</p>` : ''}
      ${teacher ? `<p class="ln"><b>${esc(L('doc.ps.task.teacher'))}:</b> ${esc(teacher)}</p>` : ''}
      ${txt.situation ? `<p><b>${esc(L('doc.ps.task.situation'))}:</b> ${esc(txt.situation)}</p>` : ''}
      ${txt.description ? `<p class="pre">${esc(txt.description)}</p>` : ''}
    </section>`;
  }).filter(Boolean);
  if (!slips.length) return void Dlg.alert(T('ps.task.print_empty'));
  CWPrint.document({
    title: L('doc.ps.task.title') + ' · ' + cls.name,
    lang: docLang,
    css: '.slip{border:1px solid #999;border-radius:6px;padding:10pt 12pt;margin:0 0 10pt;break-inside:avoid}'
      + '.slip h2{font-size:12pt;margin:0 0 6pt}.slip p{margin:0 0 4pt}.slip .ln{border-bottom:1px solid #ccc;padding-bottom:3pt}.pre{white-space:pre-wrap}',
    html: slips.join(''),
    onBlocked: () => Dlg.alert(T('ps.docs.print_blocked')),
  });
}
