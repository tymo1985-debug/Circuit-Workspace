// app/dashboard.js — Обзор: этапы школы и дашборд.
// Классический сценарий: общая глобальная область с js/app.js и соседями (js/app/*.js); порядок — index.html.

// ---------- ОБЗОР (Ф4): этапы школы ----------
// Доска «0 · Мастер-макет › Stages». Решения Алекса 15.11.2026: этапы
// вычисляются по данным (PSOverview.stages), экран заменил прежние пять
// карточек с цифрами. Кнопка «Что сделать сейчас» ведёт в раздел этапа.

// Дата для показа: ISO-время журнала или YYYY-MM-DD рассылки.
function psDate(iso) {
  if (!iso) return '—';
  const value = String(iso);
  const d = new Date(value.length === 10 ? value + 'T00:00:00' : value);
  return isNaN(d.getTime()) ? value : d.toLocaleDateString(document.documentElement.lang || 'ru');
}

function navLabel(route) {
  const btn = document.querySelector(`.nav-item[data-route="${route}"]`);
  return btn ? btn.textContent.trim() : route;
}

function stageNote(stage) {
  const d = stage.data;
  switch (stage.key) {
    case 'assignment':
      return d.start || d.location
        ? T('ps.stage.note.assignment', { dates: [psDate(d.start), d.end ? psDate(d.end) : ''].filter(Boolean).join(' – '), location: d.location || '—' })
        : T('ps.stage.note.assignment_empty');
    case 'dispatch':
      return T('ps.stage.note.dispatch', d) + (d.orphans ? ' · ' + T('ps.stage.note.dispatch_orphans', { n: d.orphans }) : '');
    case 'answers':
      return T('ps.stage.note.answers', d) + (d.overdue ? ' · ' + T('ps.stage.note.answers_overdue', { n: d.overdue }) : '');
    case 'report':
      return T(stage.state === 'done' ? 'ps.stage.note.report_done' : 'ps.stage.note.report');
    default:
      return T('ps.stage.note.' + stage.key, d);
  }
}

function stageExtra(stage) {
  if (stage.key !== 'answers' || !stage.data.total) return '';
  const d = stage.data;
  const pct = (n) => Math.round((n / d.total) * 100);
  return `<div class="ps-ov-bar" aria-hidden="true">
      <span class="ps-ov-bar__ok" style="width:${pct(d.coming)}%"></span>
      <span class="ps-ov-bar__bad" style="width:${pct(d.refused)}%"></span>
    </div>
    <div class="ps-card-chips">
      <span class="ps-status ps-status--willCome">${esc(T('ps.stage.chip.coming', { n: d.coming }))}</span>
      <span class="ps-status ps-status--wontCome">${esc(T('ps.stage.chip.refused', { n: d.refused }))}</span>
      <span class="ps-status ps-status--invited">${esc(T('ps.stage.chip.waiting', { n: d.waiting }))}</span>
    </div>`;
}

const OV_EDIT_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>';

function stageChecksHtml(stage) {
  return `<ul class="ps-ov-checks">${stage.checks.map((c) => `
      <li class="ps-ov-check ps-ov-check--${c.ok ? 'ok' : 'no'}">
        <span class="ps-ov-check__mark" aria-hidden="true">${c.ok ? '✓' : '✗'}</span>
        <span>${esc(T('ps.stage.check.' + c.key))}<span class="sr-only"> — ${esc(T(c.ok ? 'ps.stage.check_ok' : 'ps.stage.check_no'))}</span></span>
      </li>`).join('')}</ul>`;
}

function stageBody(stage) {
  const okCount = stage.checks.filter((c) => c.ok).length;
  const total = stage.checks.length;
  const canManual = !PSOverview.NO_MANUAL.includes(stage.key);
  if (stage.state === 'current') {
    return stageChecksHtml(stage) + (canManual ? `<div class="ps-ov-stage__actions">
        <button type="button" class="md-btn md-btn-outlined" data-stage-close="${esc(stage.key)}">${esc(T('ps.stage.close'))}</button></div>` : '');
  }
  if (stage.state !== 'done') return '';
  if (stage.manual) {
    return `<p class="ps-ov-count">${esc(T('ps.stage.count_manual', { ok: okCount, total, date: psDate(stage.manual) }))}</p>
      <div class="ps-ov-stage__actions">
        <button type="button" class="md-btn md-btn-text" data-stage-reopen="${esc(stage.key)}">${esc(T('ps.stage.reopen'))}</button></div>`;
  }
  return `<p class="ps-ov-count">${esc(T('ps.stage.count', { ok: okCount, total }))}</p>`;
}

async function stageClose(stage) {
  const school = Schools.current();
  if (!school) return;
  const missing = stage.checks.filter((c) => !c.ok).map((c) => '• ' + T('ps.stage.check.' + c.key)).join('\n');
  const name = T('ps.stage.' + stage.key);
  const ok = await Dlg.confirm(T('ps.stage.close_confirm', { missing }), {
    title: T('ps.stage.close_title', { name }), okLabel: T('ps.stage.close_ok')
  });
  if (!ok) return;
  await Schools.setStageManual(school.id, stage.key, new Date().toISOString());
  await renderDashboard();
}

async function stageReopen(stage) {
  const school = Schools.current();
  if (!school) return;
  const name = T('ps.stage.' + stage.key);
  if (!(await Dlg.confirm(T('ps.stage.reopen_confirm', { name }), { okLabel: T('ps.stage.reopen') }))) return;
  await Schools.setStageManual(school.id, stage.key, null);
  await renderDashboard();
}

async function schoolRename() {
  const school = Schools.current();
  if (!school) return;
  const value = await Dlg.prompt(T('ps.school.rename_hint', { label: T('ps.school.label', { n: school.number }) }), {
    title: T('ps.school.rename_title'), value: school.title || '', okLabel: T('ps.school.rename_ok')
  });
  if (value === null) return;
  await Schools.setTitle(school.id, value);
  renderSchoolSwitch();
  await renderDashboard();
}

async function renderDashboard() {
  const [anketa, substitutes, assignment, students, classes, order, state, config] = await Promise.all([
    Anketa.get(), Substitutes.list(), Assignment.get(), Students.list(), DB.list('classes'),
    Textbooks.getOrder(), Dispatch.getState(), Registration.getConfig()
  ]);
  const taskProgress = PSTasks.progress(await PSTasks.library(), await PSTasks.assignments(), classes);
  const groups = Dispatch.groups(students, state, config);
  const school = Schools.current();
  const orderQty = Textbooks.compute({ students, classes, order, schoolLanguage: Students._schoolLanguage() }).total.order;
  const { stages, current } = PSOverview.stages({
    anketa, substitutes, assignment, students, groups, orphans: Dispatch.orphans(students), classes, orderQty, school, taskProgress,
    manual: (school && school.stageManual) || {}
  });
  const cur = stages.find((st) => st.key === current);

  const dates = assignment.startDate ? [psDate(assignment.startDate), assignment.endDate ? psDate(assignment.endDate) : ''].filter(Boolean).join(' – ') : '';
  const title = [Schools.label(school), dates, assignment.location].filter(Boolean).join(' · ');
  const teachers = [assignment.teacherA, assignment.teacherB].map((t) => String(t || '').trim()).filter(Boolean);
  const chip = cur ? T('ps.stage.chip', { n: cur.n, total: stages.length, name: T('ps.stage.' + cur.key) }) : T('ps.stage.all_done');
  const hasTitle = !!(school && String(school.title || '').trim());
  const renameLabel = T('ps.school.rename_title');
  $('#ov-head').innerHTML = `
    <div class="ps-ov-head__text">
      <div class="ps-ov-title">
        <h2>${esc(title || T('ps.app.ne_zapolneno'))}</h2>
        ${school ? `<button type="button" class="md-icon-btn" id="ov-rename" title="${esc(renameLabel)}" aria-label="${esc(renameLabel)}">${OV_EDIT_ICON}</button>` : ''}
      </div>
      ${hasTitle ? `<p class="hint">${esc(T('ps.school.service_hint', { service: Schools.serviceLabel(school) }))}</p>` : ''}
      ${teachers.length ? `<p class="hint">${esc(T('ps.stage.teachers', { names: teachers.join(', ') }))}</p>` : ''}
    </div>
    <span class="ps-chip ps-chip--accent">${esc(chip)}</span>`;
  const renameBtn = $('#ov-rename');
  if (renameBtn) renameBtn.onclick = () => schoolRename().catch((e) => Dlg.alert(e.message));

  const nowBox = $('#ov-now');
  if (cur) {
    const route = PSOverview.STAGE_ROUTE[cur.key];
    nowBox.innerHTML = `
      <div>
        <h3>${esc(T('ps.stage.now_title'))}</h3>
        <p class="hint">${esc(T('ps.stage.now.' + cur.key, cur.data))}</p>
      </div>
      <button type="button" class="md-btn md-btn-filled" id="ov-now-go" data-ro-allow>${esc(T('ps.stage.go', { screen: navLabel(route) }))}</button>`;
    $('#ov-now-go').onclick = () => {
      if (cur.key === 'list') studentsTab = 'overview';
      showRoute(route);
    };
  } else {
    nowBox.innerHTML = `<div><h3>${esc(T('ps.stage.all_done'))}</h3></div>`;
  }

  // «Сейчас» во время школы (вариант C) — та же полоса, что в расписании.
  const ovNow = async () => {
    const days = PSSchedule.build(assignment.startDate || '', await PSSchedule.times(), taskSchoolLang());
    const st = schNowStatus(days);
    const box = $('#ov-sch-now');
    if (!box) return;
    box.hidden = st.phase !== 'during';
    box.innerHTML = st.phase === 'during' ? schNowHtml(st, days, await PSTasks.library())
      + `<button type="button" class="md-btn md-btn-text" id="ov-sch-go" data-ro-allow>${esc(T('ps.stage.go', { screen: navLabel('schedule') }))}</button>` : '';
    const go = $('#ov-sch-go');
    if (go) go.onclick = () => showRoute('schedule');
  };
  await ovNow();
  schLiveStart(ovNow);

  $('#ov-stages').innerHTML = stages.map((st) => `
    <li class="ps-ov-stage ps-ov-stage--${st.state}" ${st.state === 'current' ? 'aria-current="step"' : ''}>
      <div class="ps-ov-stage__top">
        <span class="ps-ov-dot ps-ov-dot--${st.state}" aria-hidden="true">${st.state === 'done' ? '✓' : st.n}</span>
        <h3>${st.n} · ${esc(T('ps.stage.' + st.key))}</h3>
        ${st.manual ? `<span class="ps-ov-manual">${esc(T('ps.stage.manual'))}</span>` : ''}
        <span class="sr-only">${esc(T('ps.stage.state.' + st.state))}</span>
      </div>
      <p class="hint">${esc(stageNote(st))}</p>
      ${stageExtra(st)}
      ${stageBody(st)}
    </li>`).join('');
  const byKey = (key) => stages.find((st) => st.key === key);
  $all('#ov-stages [data-stage-close]').forEach((btn) => {
    btn.onclick = () => stageClose(byKey(btn.dataset.stageClose)).catch((e) => Dlg.alert(e.message));
  });
  $all('#ov-stages [data-stage-reopen]').forEach((btn) => {
    btn.onclick = () => stageReopen(byKey(btn.dataset.stageReopen)).catch((e) => Dlg.alert(e.message));
  });
}
