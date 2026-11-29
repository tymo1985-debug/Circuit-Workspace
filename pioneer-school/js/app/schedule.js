// app/schedule.js — Расписание и «сейчас».
// Классический сценарий: общая глобальная область с js/app.js и соседями (js/app/*.js); порядок — index.html.

// ---------- SCHEDULE / LESSONS ----------
async function loadLessonsSeed() {
  if (LESSONS_SEED) return LESSONS_SEED;
  const res = await fetch('data/seed-lessons.json');
  // Без проверки res.ok ответ 404 уходил в res.json(), падал с невнятной
  // ошибкой парсинга и оставлял раздел «Расписание» пустым.
  if (!res.ok) throw new Error(T('ps.app.lessons_seed_missing', { error: res.status }));
  LESSONS_SEED = await res.json();
  return LESSONS_SEED;
}

// Ф6a (20.11.2026): расписание — только чтение (js/modules/schedule.js);
// своё время у слота — редкое исключение одной школы, хранится отличием.
const schUi = { classId: null, edit: false, day: null };

function schLocale() { return document.documentElement.lang || 'ru'; }

/** Короткое название дня недели на языке интерфейса (или документа). */
function schDayName(iso, locale) {
  try { return new Date(iso + 'T00:00:00').toLocaleDateString(locale || schLocale(), { weekday: 'short' }); } catch (e) { return ''; }
}

// «Сейчас» (20.11.2026, варианты A + C): статусы уроков и полоса «сейчас и
// далее» по местному времени; пересчёт раз в 30 с, пока экран открыт.
const schLive = { timer: null, ctx: null, fn: null };

function schLiveStart(fn) {
  schLiveStop();
  schLive.fn = fn;
  schLive.timer = setInterval(fn, 30000);
}
function schLiveStop() {
  if (schLive.timer) clearInterval(schLive.timer);
  schLive.timer = null; schLive.fn = null;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && schLive.fn) schLive.fn(); });

function schNowStatus(days) {
  const d = new Date();
  return PSSchedule.status(days, DateUtils.todayIso(), d.getHours() * 60 + d.getMinutes());
}

/** «5б · Практ. занятие 1 · 2 зад.», «Обед 12:00–13:00»; другой день — с днём недели. */
function schItemText(it, st, library) {
  const day = it.date !== st.date ? schDayName(it.date) + ' ' : '';
  if (it.kind !== 'lesson') return day + T(it.kind === 'lunch' ? 'ps.sch.lunch' : 'ps.sch.break', { n: it.minutes }) + ' · ' + it.start + '–' + it.end;
  const n = it.practical ? (library || []).filter((t) => t.practical === it.practical).length : 0;
  return [day + it.start + ' · ' + it.label, it.title, it.practical ? T('ps.sch.practical_n', { n: it.practical }) : '', n ? T('ps.sch.now.tasks', { n }) : '']
    .filter(Boolean).join(' · ');
}

/** Вариант C: полоса «сейчас и далее». Пустая строка — показывать нечего. */
function schNowHtml(st, days, library) {
  if (st.phase === 'nodate') return '';
  if (st.phase === 'before') return `<b>${esc(T('ps.sch.now.before', { n: st.daysUntil }))}</b>`;
  if (st.phase === 'after') return `<b>${esc(T('ps.sch.now.after'))}</b>`;
  const segs = days.map((d) => `<b class="ps-sch-seg--${st.dayStates[d.day]}"></b>`).join('');
  let now;
  if (st.current) {
    const it = st.current.item;
    now = `<p class="ps-sch-now__cur">${esc(it.kind === 'lesson'
      ? T('ps.sch.now.current', { label: it.label, end: it.end })
      : T(it.kind === 'lunch' ? 'ps.sch.now.lunch' : 'ps.sch.now.break', { end: it.end }))}</p>
      <p class="ps-sch-now__left">${esc(T('ps.sch.now.left', { n: st.current.left }))}</p>
      ${it.kind === 'lesson' && it.title ? `<p class="ps-sch-now__title">${esc(it.title)}</p>` : ''}`;
  } else {
    now = `<p class="ps-sch-now__cur">${esc(st.dayState === 'done' ? T('ps.sch.now.day_done') : T('ps.sch.now.day_starts', { start: st.next ? st.next.start : '' }))}</p>`;
  }
  return `<p class="ps-sch-now__day">${esc(T('ps.sch.now.day', { n: st.day, total: days.length, date: schDayName(st.date) + ', ' + psDate(st.date) }))}</p>
    <div class="ps-sch-seg" aria-hidden="true">${segs}</div>${now}
    ${st.next ? `<p>${esc(T('ps.sch.now.next', { what: schItemText(st.next, st, library) }))}</p>` : ''}
    ${st.then ? `<p class="ps-sch-now__then">${esc(T('ps.sch.now.then', { what: schItemText(st.then, st, library) }))}</p>` : ''}`;
}

/** Вариант A: статусы уроков и дней в сетке + полоса C над ней. */
function schApplyNow() {
  const ctx = schLive.ctx;
  const grid = $('#sch-grid');
  if (!ctx || !grid) return;
  const st = schNowStatus(ctx.days);
  const box = $('#sch-now');
  const html = schNowHtml(st, ctx.days, ctx.library);
  box.hidden = !html;
  // Без живой области: пересчёт раз в 30 с не должен зачитываться вслух.
  if (box.dataset.html !== html) { box.innerHTML = html; box.dataset.html = html; }
  $all('.ps-sch-live', grid).forEach((el) => el.remove());
  $all('[data-sid]', grid).forEach((el) => {
    const state = (st.slots || {})[el.dataset.sid] || '';
    el.classList.toggle('ps-sch--past', state === 'past');
    el.classList.toggle('ps-sch--current', state === 'current');
    if (state === 'current' && el.classList.contains('ps-sch-slot')) {
      el.setAttribute('aria-current', 'time');
      el.insertAdjacentHTML('beforeend', `<span class="ps-sch-live ps-chip ps-chip--accent">${esc(T('ps.sch.now.left', { n: st.current.left }))}</span>
        <span class="ps-sch-live ps-sch-bar" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, st.current.progress))}%"></i></span>`);
    } else {
      el.removeAttribute('aria-current');
    }
    if (state === 'past' && el.classList.contains('ps-sch-slot')) {
      el.querySelector('.ps-sch-label').insertAdjacentHTML('beforeend', `<span class="ps-sch-live" aria-label="${esc(T('ps.sch.now.done_mark'))}"> ✓</span>`);
    }
  });
  $all('.ps-sch-day', grid).forEach((sec) => {
    const ds = (st.dayStates || {})[sec.dataset.day] || '';
    sec.classList.toggle('ps-sch-day--done', ds === 'past');
    sec.classList.toggle('ps-sch-day--today', ds === 'today');
    const lab = sec.querySelector('.ps-sch-day__state');
    lab.textContent = ds === 'past' ? T('ps.sch.now.day_done_short') : ds === 'today' ? T('ps.sch.today') : '';
    lab.className = 'ps-sch-day__state' + (ds === 'past' ? ' ps-chip' : ds === 'today' ? ' ps-chip ps-chip--accent' : '');
  });
  $all('.ps-sch-tab').forEach((b) => {
    const ds = (st.dayStates || {})[b.dataset.day] || '';
    b.classList.toggle('is-done', ds === 'past');
    b.classList.toggle('is-today', ds === 'today');
  });
}

/** Вкладка дня (узкий экран, 27.11.2026): только переключение видимости, без перерисовки. */
function schSelectDay(n, focus) {
  schUi.day = n;
  $all('.ps-sch-tab').forEach((b) => {
    const on = Number(b.dataset.day) === n;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
    if (on && focus) b.focus();
  });
  $all('.ps-sch-day').forEach((sec) => sec.classList.toggle('is-active', Number(sec.dataset.day) === n));
}

async function schContext() {
  const [assignment, times, classes, library, all, students] = await Promise.all([
    Assignment.get(), PSSchedule.times(), PSClasses.list(), PSTasks.library(), PSTasks.assignments(), Students.list()
  ]);
  const lang = taskSchoolLang();
  return { assignment, times, classes, library, all, students, lang, days: PSSchedule.build(assignment.startDate || '', times, lang) };
}

/** Задания класса в практическом занятии n: [{ no, title, names, teacher }]. */
function schTasksIn(ctx, cls, n) {
  const byId = new Map(ctx.students.map((s) => [s.id, s]));
  return ctx.library.filter((t) => t.practical === n).map((t) => {
    const slot = cls ? PSTasks.slot(ctx.all, cls.id, t.no) : { people: [], teacher: null };
    const res = PSTasks.resolve(t, slot, ctx.days);
    return {
      no: t.no, title: PSTasks.text(t, ctx.lang).title,
      names: slot.people.map((id) => byId.get(id)).filter(Boolean).map((s) => Students.fullName(s)),
      teacher: res.teacher
    };
  });
}

async function renderSchedule() {
  const ctx = await schContext();
  if (!ctx.classes.some((c) => c.id === schUi.classId)) schUi.classId = ctx.classes.length ? ctx.classes[0].id : null;
  const cls = ctx.classes.find((c) => c.id === schUi.classId) || null;
  const start = ctx.assignment.startDate || '';
  const changed = Object.keys(ctx.times).length;

  const sel = $('#sch-class');
  sel.innerHTML = ctx.classes.length
    ? ctx.classes.map((c) => `<option value="${esc(c.id)}" ${c.id === schUi.classId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')
    : `<option value="">${esc(T('ps.task.no_classes'))}</option>`;
  sel.disabled = !ctx.classes.length;
  sel.onchange = () => { schUi.classId = sel.value; renderSchedule(); };

  const wd = PSSchedule.weekday(start);
  $('#sch-start').textContent = start
    ? T('ps.sch.start', { date: psDate(start) }) + (wd !== 1 ? ' · ' + T('ps.sch.not_monday') : '')
    : T('ps.sch.no_start');
  $('#sch-start').classList.toggle('ps-sch-warn', !start || wd !== 1);
  if (DB.isReadOnly()) schUi.edit = false;
  $('#sch-edit').hidden = DB.isReadOnly();
  $('#sch-edit').textContent = T(schUi.edit ? 'ps.sch.edit_done' : 'ps.sch.edit');
  $('#sch-edit').setAttribute('aria-pressed', String(schUi.edit));
  $('#sch-edit').onclick = () => { schUi.edit = !schUi.edit; renderSchedule(); };
  $('#sch-reset').hidden = !changed;
  $('#sch-reset').textContent = T('ps.sch.reset_all', { n: changed });
  $('#sch-reset').onclick = async () => {
    if (!(await Dlg.confirm(T('ps.sch.reset_all_confirm'), { danger: true }))) return;
    await PSSchedule.resetAll();
    renderSchedule();
  };
  $('#sch-print').onclick = () => schPrint(ctx, cls);

  const teacherName = (l) => (cls ? taskTeacherName(cls, l, ctx.assignment) : '') || taskTeacherLabel(l);
  const media = await schMedia();
  $('#sch-stub').hidden = PSTasks.PRACTICALS.every((n) => ctx.library.some((t) => t.practical === n));

  // 27.11.2026: широкий экран — сетка «время × дни» (строки выровнены
  // subgrid'ом), узкий — вкладки дней. Режим выбирает CSS (@container).
  if (!ctx.days.some((d) => d.day === schUi.day)) {
    const ds = schNowStatus(ctx.days).dayStates || {};
    schUi.day = Number(Object.keys(ds).find((k) => ds[k] === 'today')) || 1;
  }
  const tabs = $('#sch-tabs');
  tabs.setAttribute('aria-label', T('ps.sch.days'));
  tabs.innerHTML = ctx.days.map((d) => {
    const name = T('ps.task.day_n', { n: d.day }) + (d.date ? ', ' + schDayName(d.date) + ', ' + psDate(d.date) : '');
    return `<button type="button" role="tab" class="ps-sch-tab" id="sch-tab-${d.day}" data-day="${d.day}" data-ro-allow
      aria-controls="sch-day-${d.day}" aria-label="${esc(name)}"><b>${d.day}</b>${d.date ? `<small>${esc(schDayName(d.date))}</small>` : ''}</button>`;
  }).join('');
  tabs.onclick = (e) => { const b = e.target.closest('.ps-sch-tab'); if (b) schSelectDay(Number(b.dataset.day)); };
  tabs.onkeydown = (e) => {
    const n = ctx.days.length;
    const to = { ArrowRight: schUi.day % n + 1, ArrowLeft: (schUi.day + n - 2) % n + 1, Home: 1, End: n }[e.key];
    if (to) { e.preventDefault(); schSelectDay(to, true); }
  };

  const rows = Math.max(...ctx.days.map((d) => d.slots.length)) + 2;
  $('#sch-grid').style.setProperty('--sch-rows', rows);
  $('#sch-grid').innerHTML = ctx.days.map((d) => `
    <section class="ps-sch-day" id="sch-day-${d.day}" data-day="${d.day}" aria-label="${esc(T('ps.task.day_n', { n: d.day }))}">
      <header class="ps-sch-day__head"><b>${d.date ? esc(schDayName(d.date) + ', ' + psDate(d.date)) : esc(T('ps.task.day_n', { n: d.day }))}</b>
        <span class="ps-sch-day__state"></span>
        <span class="ps-sch-song">${esc(T('ps.sch.song', { n: d.open }))}</span></header>
      <div class="ps-sch-day__body">
      ${d.slots.map((s) => {
        if (s.kind !== 'lesson') return `<div class="ps-sch-break" data-sid="${esc(s.key)}">${esc(T(s.kind === 'lunch' ? 'ps.sch.lunch' : 'ps.sch.break', { n: s.minutes }))}</div>`;
        const time = schUi.edit
          ? `<span class="ps-sch-time-edit"><input type="time" class="sch-t" data-id="${esc(s.id)}" data-f="start" value="${esc(s.start)}" aria-label="${esc(T('ps.sch.time_from', { n: s.label }))}">–<input type="time" class="sch-t" data-id="${esc(s.id)}" data-f="end" value="${esc(s.end)}" aria-label="${esc(T('ps.sch.time_to', { n: s.label }))}">${s.changed ? `<button type="button" class="md-btn md-btn-text sch-t-reset" data-id="${esc(s.id)}" title="${esc(T('ps.sch.reset_one', { v: s.baseStart + '–' + s.baseEnd }))}" aria-label="${esc(T('ps.sch.reset_one', { v: s.baseStart + '–' + s.baseEnd }))}">↺</button>` : ''}</span>`
          : `<span class="ps-sch-time">${esc(s.start + '–' + s.end)}</span>`;
        const tags = [
          s.practical ? `<span class="ps-chip ps-chip--accent">${esc(T('ps.sch.practical_n', { n: s.practical }))}</span>` : '',
          s.review ? `<span class="ps-chip">${esc(T('ps.sch.review_n', { n: s.review }))}</span>` : '',
          s.label === '18' ? `<span class="ps-chip">${esc(teacherName(s.teacher))}</span>` : '',
          s.changed ? `<span class="ps-chip ps-chip--warn">${esc(T('ps.sch.changed'))}</span>` : ''
        ].join('');
        const tasks = s.practical ? schTasksIn(ctx, cls, s.practical) : null;
        const taskHtml = tasks && tasks.length
          ? `<ul class="ps-sch-tasks">${tasks.map((t) => `<li>${esc(T('ps.task.short', { n: t.no }))}${t.title ? ' · ' + esc(t.title) : ''}${cls ? ' — ' + esc(t.names.join(' + ') || '—') : ''}${t.teacher ? ' · ' + esc(teacherName(t.teacher)) : ''}</li>`).join('')}</ul>`
          : '';
        const m = media[s.id];
        const mediaHtml = !m ? '' : `<details class="ps-sch-media"><summary data-n="${m.count}">${esc(T('ps.sch.media_n', { n: m.count }))}${m.done ? ' ✓' : ''}</summary>${m.html}
          <label class="checkbox-label"><input type="checkbox" class="lesson-done-cb" data-key="${esc(m.key)}" ${m.done ? 'checked' : ''}> ${T('ps.app.provedeno')}</label></details>`;
        return `<div class="ps-sch-slot${s.practical ? ' ps-sch-slot--practical' : ''}" data-sid="${esc(s.id)}">
          <span class="ps-sch-label">${esc(s.label)}</span>${time}
          <span class="ps-sch-title">${esc(s.title)}${s.fallback ? ' <small>(ru)</small>' : ''}</span>${tags ? `<span class="ps-sch-tags">${tags}</span>` : ''}${taskHtml}${mediaHtml}</div>`;
      }).join('')}
      <footer class="ps-sch-song ps-sch-day__foot">${esc(T('ps.sch.song', { n: d.close }))}</footer>
      </div>
    </section>`).join('');
  schSelectDay(schUi.day);

  $all('.sch-t').forEach((inp) => {
    inp.onchange = async () => {
      const id = inp.dataset.id;
      const startEl = $(`.sch-t[data-id="${id}"][data-f="start"]`);
      const endEl = $(`.sch-t[data-id="${id}"][data-f="end"]`);
      if (!PSSchedule.validTime(startEl.value) || !PSSchedule.validTime(endEl.value) || startEl.value >= endEl.value) {
        Dlg.alert(T('ps.sch.time_invalid'));
        return renderSchedule();
      }
      await PSSchedule.setTime(id, startEl.value, endEl.value);
      renderSchedule();
    };
  });
  $all('.sch-t-reset').forEach((b) => { b.onclick = async () => { await PSSchedule.resetTime(b.dataset.id); renderSchedule(); }; });
  $all('.lesson-done-cb', $('#sch-grid')).forEach((cb) => {
    cb.onchange = async () => {
      await DB.put('lessons', { id: cb.dataset.key, key: cb.dataset.key, done: cb.checked });
      const sum = cb.closest('details').querySelector('summary');
      sum.textContent = T('ps.sch.media_n', { n: Number(sum.dataset.n) }) + (cb.checked ? ' ✓' : '');
    };
  });
  schLive.ctx = ctx;
  schApplyNow();
  schLiveStart(schApplyNow);
  await renderVisualRule();
  applyReadOnly('schedule');
}

function schPrint(ctx, cls) {
  const docLang = PSDocLang.LANGS.includes(ctx.lang) ? ctx.lang : PSDocLang.get();
  const L = (k, v) => (typeof CWI18n !== 'undefined' ? CWI18n.t(k, v, docLang) : k);
  const locale = PSDocLang.LOCALES[docLang] || 'ru-RU';
  const date = (iso) => { try { return new Date(iso + 'T00:00:00').toLocaleDateString(locale); } catch (e) { return iso; } };
  const days = PSSchedule.build(ctx.assignment.startDate || '', ctx.times, docLang);
  const teacherName = (l) => (cls ? taskTeacherName(cls, l, ctx.assignment) : '') || L(l === 'A' ? 'doc.ps.sch.teacher_a' : 'doc.ps.sch.teacher_b');
  const head = days.map((d) => `<th>${d.date ? esc(schDayName(d.date, locale) + ', ' + date(d.date)) : esc(L('doc.ps.task.day', { n: d.day }))}</th>`).join('');
  const cell = (d) => `<td><p class="song">${esc(L('doc.ps.sch.song', { n: d.open }))}</p>${d.slots.map((s) => {
    if (s.kind !== 'lesson') return `<p class="brk">${esc(L(s.kind === 'lunch' ? 'doc.ps.sch.lunch' : 'doc.ps.sch.break', { n: s.minutes }))}</p>`;
    const extra = [
      s.practical ? L('doc.ps.sch.practical', { n: s.practical }) : '',
      s.label === '18' ? teacherName(s.teacher) : ''
    ].filter(Boolean).join(' · ');
    const tasks = s.practical ? schTasksIn(ctx, cls, s.practical) : [];
    return `<div class="sl${s.changed ? ' ch' : ''}"><b>${esc(L('doc.ps.sch.lesson', { n: s.label }))}</b> ${esc(s.start + '–' + s.end)}${s.changed ? ' *' : ''}<br>${esc(s.title)}${extra ? `<br><i>${esc(extra)}</i>` : ''}${
      tasks.length ? `<ul>${tasks.map((t) => `<li>${esc(L('doc.ps.task.head', { n: t.no }))}: ${esc(t.names.join(', ') || '—')}</li>`).join('')}</ul>` : ''}</div>`;
  }).join('')}<p class="song">${esc(L('doc.ps.sch.song', { n: d.close }))}</p></td>`;
  const changed = days.some((d) => d.slots.some((s) => s.changed));
  const teachers = cls ? [cls.name, L('doc.ps.sch.teacher_a') + ': ' + teacherName('A'), L('doc.ps.sch.teacher_b') + ': ' + teacherName('Б')].join(' · ') : '';
  CWPrint.document({
    title: L('doc.ps.sch.title') + (cls ? ' · ' + cls.name : ''),
    lang: docLang,
    css: '@page{size:A4 landscape;margin:10mm}body{font-size:8pt}table{width:100%;border-collapse:collapse;table-layout:fixed}'
      + 'th,td{border:1px solid #999;padding:3pt;vertical-align:top}th{font-size:9pt}.sl{margin:0 0 4pt}.ch{background:#f3f3f3}'
      + '.brk,.song{color:#555;margin:0 0 4pt}ul{margin:2pt 0 0 10pt;padding:0}h1{font-size:12pt;margin:0 0 2pt}.sub{margin:0 0 6pt}',
    html: `<h1>${esc(L('doc.ps.sch.title'))}</h1>${teachers ? `<p class="sub">${esc(teachers)}</p>` : ''}<table><thead><tr>${head}</tr></thead><tbody><tr>${days.map(cell).join('')}</tr></tbody></table>${changed ? `<p>* ${esc(L('doc.ps.sch.changed'))}</p>` : ''}`,
    onBlocked: () => Dlg.alert(T('ps.docs.print_blocked')),
  });
}

/**
 * Материалы S-255 (видео, чтения) по слотам расписания (27.11.2026: внутри
 * урока, а не отдельным списком). Ключ отметки «Проведено» — прежний
 * `${number}${letter}` хранилища `lessons`. Урок без буквы (18) — у
 * последней части урока («в конце урока»).
 * → { [slotId]: { key, done, count, html } }
 */
async function schMedia() {
  const seed = await loadLessonsSeed();
  const doneMap = Object.fromEntries((await DB.list('lessons')).map((l) => [l.key, l.done]));
  const parts = PSSchedule.TEMPLATE.flatMap((d) => d.slots).filter((s) => s.id);
  const out = {};
  seed.lessons.forEach((lesson) => {
    const key = `${lesson.number}${lesson.letter || ''}`;
    const sid = lesson.letter
      ? lesson.number + (lesson.letter === 'б' ? 'b' : 'a')
      : (parts.filter((s) => PSSchedule.parseId(s.id).lesson === lesson.number).pop() || {}).id;
    if (!sid) return;
    const items = [];
    if (lesson.videoBefore) items.push(mediaBlock(T('ps.app.video_do_uroka'), lesson.videoBefore));
    if (lesson.videoAfterIntro) items.push(mediaBlock(T('ps.app.video_posle_vstupleniya'), lesson.videoAfterIntro));
    if (lesson.videoBeforeSection) items.push(mediaBlock(T('ps.app.video_pered_razdelom'), lesson.videoBeforeSection));
    if (lesson.videoAfterSection) items.push(mediaBlock(T('ps.app.video_posle_razdela'), lesson.videoAfterSection));
    if (lesson.videoAfter) items.push(mediaBlock(T('ps.app.video_v_konce_uroka'), lesson.videoAfter));
    (lesson.bibleReadings || []).forEach((r) => items.push(mediaBlock(T('ps.app.hudozh_chtenie_biblii'), { title: r.passage, duration: r.duration, cue: r.cue })));
    const notes = [lesson.note, lesson.signLanguageNote].filter(Boolean).map((n) => `<p class="hint">${esc(n)}</p>`).join('');
    out[sid] = { key, done: !!doneMap[key], count: items.length, html: notes + (items.join('') || `<p class="hint">${T('ps.app.naglyadnye_materialy_dlya_etogo')}</p>`) };
  });
  return out;
}

/** Правило по наглядным пособиям — под расписанием. */
async function renderVisualRule() {
  const seed = await loadLessonsSeed();
  $('#lessons-list').innerHTML = `
    <div class="panel">
      <h3>${T('ps.app.pravilo_po_naglyadnym_posobiyam')}</h3>
      <ul class="fact-list">
        <li>${T('ps.app.max_images', { n: seed.visualAidsRule.maxImagesPerLesson })}</li>
        <li>${T('ps.app.video_powerpoint_keynote_zaprescheny')}</li>
        <li>${T('ps.app.markernye_doski_razresheny')}</li>
      </ul>
    </div>`;
}

function mediaBlock(label, media) {
  return `<div class="media-block">
    <div class="media-label">${esc(label)}: ${esc(media.title)}${media.duration ? ' (' + esc(media.duration) + ')' : ''}</div>
    ${media.cue ? `<div class="media-cue">${esc(media.cue)}</div>` : ''}
    ${media.note ? `<div class="media-cue">${esc(media.note)}</div>` : ''}
  </div>`;
}
