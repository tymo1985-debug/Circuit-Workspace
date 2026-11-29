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
  const [library, all, classes, students, assignment, times] = await Promise.all([
    PSTasks.library(), PSTasks.assignments(), PSClasses.list(), Students.list(), Assignment.get(), PSSchedule.times()
  ]);
  const days = PSSchedule.build(assignment.startDate || '', times, taskSchoolLang());
  return { library, all, classes, students, assignment, days };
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
    return `<li><button type="button" class="ps-task-li${t.no === taskUi.no ? ' ps-task-li--on' : ''}" data-no="${t.no}" data-ro-allow aria-current="${t.no === taskUi.no}">
      <b>${t.no}</b><span>${esc(txt.title || T('ps.task.untitled'))}</span>${t.practical ? `<small>${esc(T('ps.sch.practical_n', { n: t.practical }))}</small>` : t.lesson ? `<small>${esc(T('ps.task.lesson_n', { n: t.lesson }))}</small>` : ''}</button></li>`;
  }).join('');
  $all('.ps-task-li').forEach((b) => { b.onclick = () => { taskUi.no = Number(b.dataset.no); renderTasks(); }; });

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
    <label><span>${esc(T('ps.task.f.description'))}</span><textarea id="te-description" rows="5">${esc(own.description || '')}</textarea></label>
    <div class="ps-task-row">
      <label><span>${esc(T('ps.task.f.lesson'))}</span><select id="te-lesson">${opt('', '—', t.lesson || '')}${Array.from({ length: PSTasks.LESSONS }, (_, i) => opt(i + 1, String(i + 1), t.lesson)).join('')}</select></label>
      <label><span>${esc(T('ps.task.f.participants'))}</span><select id="te-count">${[2, 3, 4].map((n) => opt(n, String(n), t.participants)).join('')}</select></label>
    </div>
    <label><span>${esc(T('ps.sch.f.practical'))}</span><select id="te-practical">${opt('', T('ps.sch.practical_none'), t.practical || '')}${PSTasks.PRACTICALS.map((n) => {
      const at = PSSchedule.practical(n);
      return opt(n, T('ps.sch.practical_n', { n }) + ' · ' + T('ps.sch.lesson_label', { n: PSSchedule.label(at.id) }) + ' · ' + T('ps.task.day_n', { n: at.day }), t.practical);
    }).join('')}</select></label>
    <label><span>${esc(T('ps.task.f.rule'))}</span><select id="te-rule">${PSTasks.RULES.map((r) => opt(r, T('ps.task.rule.' + r), t.rule)).join('')}</select></label>
    <p class="hint">${esc(T('ps.task.shared_hint'))}</p>`;
  $('#te-lang').onchange = (e) => { taskUi.lang = e.target.value; renderTasks(); };
  const save = async () => {
    const texts = { ...(t.texts || {}) };
    texts[lang] = { title: $('#te-title').value.trim(), situation: $('#te-situation').value.trim(), description: $('#te-description').value.trim() };
    await PSTasks.saveTask({ ...t, texts, lesson: Number($('#te-lesson').value) || null, practical: Number($('#te-practical').value) || null, participants: Number($('#te-count').value), rule: $('#te-rule').value });
    renderTasks();
  };
  ['#te-title', '#te-situation', '#te-description', '#te-lesson', '#te-practical', '#te-count', '#te-rule'].forEach((id) => { $(id).onchange = save; });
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
    return `<details class="ps-task-slot">
      <summary><b>${esc(T('ps.task.short', { n: t.no }))}</b> <span>${esc(names.join(' + ') || '—')}</span>
        <span class="ps-task-slot__meta">${esc(when)}</span> ${chips}</summary>
      ${txt.title ? `<p class="hint">${esc(txt.title)}${txt.fallback ? ' · ' + esc(T('ps.task.fallback', { lang: Students.languageName(txt.lang) })) : ''}</p>` : `<p class="hint">${esc(T('ps.task.no_text'))}</p>`}
      <p class="hint">${esc(T('ps.task.rule_label', { rule: T('ps.task.rule.' + t.rule) }))}</p>
      <div class="ps-task-row">${pickers}</div>
      <div class="ps-task-row">
        <label><span>${esc(T('ps.task.f.teacher'))}</span><select class="td-teacher" data-no="${t.no}">
          ${dayOpt('', T('ps.task.auto_value', { v: res.autoTeacher ? taskTeacherLabel(res.autoTeacher) : '—' }), slot.teacher || '')}
          ${PSTasks.TEACHERS.map((l) => dayOpt(l, taskTeacherLabel(l) + (taskTeacherName(cls, l, ctx.assignment) ? ' · ' + taskTeacherName(cls, l, ctx.assignment) : ''), slot.teacher)).join('')}</select></label>
      </div>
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
