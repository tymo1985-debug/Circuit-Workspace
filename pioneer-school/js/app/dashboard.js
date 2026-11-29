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
    anketa, substitutes, assignment, students, groups, orphans: Dispatch.orphans(students), classes, orderQty, school, taskProgress
  });
  const cur = stages.find((st) => st.key === current);

  const dates = assignment.startDate ? [psDate(assignment.startDate), assignment.endDate ? psDate(assignment.endDate) : ''].filter(Boolean).join(' – ') : '';
  const title = [Schools.label(school), dates, assignment.location].filter(Boolean).join(' · ');
  const teachers = [assignment.teacherA, assignment.teacherB].map((t) => String(t || '').trim()).filter(Boolean);
  const chip = cur ? T('ps.stage.chip', { n: cur.n, total: stages.length, name: T('ps.stage.' + cur.key) }) : T('ps.stage.all_done');
  $('#ov-head').innerHTML = `
    <div class="ps-ov-head__text">
      <h2>${esc(title || T('ps.app.ne_zapolneno'))}</h2>
      ${teachers.length ? `<p class="hint">${esc(T('ps.stage.teachers', { names: teachers.join(', ') }))}</p>` : ''}
    </div>
    <span class="ps-chip ps-chip--accent">${esc(chip)}</span>`;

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
        <span class="sr-only">${esc(T('ps.stage.state.' + st.state))}</span>
      </div>
      <p class="hint">${esc(stageNote(st))}</p>
      ${stageExtra(st)}
    </li>`).join('');
}
