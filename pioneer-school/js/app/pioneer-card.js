// app/pioneer-card.js — Карточка пионера: путь и история.
// Классический сценарий: общая глобальная область с js/app.js и соседями (js/app/*.js); порядок — index.html.

// ---------- КАРТОЧКА ПИОНЕРА (Ф1; Ф4 — путь и история) ----------

// Текст строки истории: ключ ps.hist.<kind>, подписи статусов и происхождения.
function historyText(item) {
  const p = item.params || {};
  const params = {
    ...p,
    origin: Students.originLabel(p.origin),
    from: Students.statusLabel(p.from),
    to: Students.statusLabel(p.to),
    answer: Students.statusLabel(p.answer),
    deadline: p.deadline ? psDate(p.deadline) : ''
  };
  const text = T('ps.hist.' + item.kind, params);
  return item.kind === 'status' && p.reason ? `${text}: ${p.reason}` : text;
}

function pioneerPathHtml(steps) {
  return `<ol class="ps-path" aria-label="${esc(T('ps.path.title'))}">${steps.map((st, i) => {
    const note = st.key === 'answered' && st.note ? Students.statusLabel(st.note) : st.note;
    const sub = [st.at ? psDate(st.at) : '', note].filter(Boolean).join(' · ') || (st.state === 'skip' ? '—' : '');
    return `<li class="ps-path__step ps-path__step--${st.state}" ${st.state === 'current' ? 'aria-current="step"' : ''}>
      <span class="ps-ov-dot ps-ov-dot--${st.state}" aria-hidden="true">${st.state === 'done' ? '✓' : (st.state === 'bad' ? '✕' : i + 1)}</span>
      <span class="ps-path__label">${esc(T('ps.path.' + st.key))}</span>
      ${sub ? `<span class="ps-path__sub">${esc(sub)}</span>` : ''}
      <span class="sr-only">${esc(T('ps.stage.state.' + (st.state === 'bad' ? 'todo' : st.state === 'skip' ? 'later' : st.state)))}</span>
    </li>`;
  }).join('')}</ol>`;
}

function pioneerHistoryHtml(items) {
  if (!items.length) return `<p class="hint">${esc(T('ps.hist.empty'))}</p>`;
  return `<ul class="ps-history">${items.map((it) => `
    <li><b>${esc(psDate(it.at))}</b><span>${esc(historyText(it))}</span></li>`).join('')}</ul>`;
}

async function openPioneerCard(studentId) {
  const [students, classes, dispatchState, config, registrations] = await Promise.all([
    Students.list(), DB.list('classes'), Dispatch.getState(), Registration.getConfig(), Registration.list()
  ]);
  const student = students.find((s) => s.id === studentId);
  if (!student) return;
  const groupKey = Dispatch.keyOf(student);
  const dirRec = student.congregationId && typeof CWDirectory !== 'undefined' && CWDirectory.ready ? CWDirectory.get(student.congregationId) : null;
  const historyCtx = {
    classes, dispatchState, registrations, groupKey,
    groupName: (dirRec && dirRec.name) || String(student.values.congregation || '').trim(),
    deadline: ((dispatchState[groupKey] || {}).deadline) || config.deadline || ''
  };
  const school = Schools.current();
  const ro = DB.isReadOnly();
  const others = students.filter((s) => s.id !== studentId);
  const nameOf = (id) => { const o = students.find((s) => s.id === id); return o ? Students.fullName(o) : '—'; };
  const cls = classes.find((c) => c.id === student.classId);
  const directory = (typeof CWDirectory !== 'undefined' && CWDirectory.ready) ? CWDirectory.all() : [];
  const suggested = !student.congregationId && student.values.congregation && directory.length
    ? CWDirectory.byName(student.values.congregation) : null;
  const congId = student.congregationId || (suggested ? suggested.id : '');
  let relations = (student.relations || []).map((r) => ({ ...r }));

  const presets = Students.LANGUAGE_PRESETS.slice();
  if (school && school.language && !presets.includes(school.language)) presets.push(school.language);
  const langs = student.textbookLanguages || [];
  const otherLangs = langs.filter((l) => !presets.includes(l));
  const optionList = (values, fn, selected) => values.map((v) => `<option value="${esc(v)}" ${v === selected ? 'selected' : ''}>${esc(fn.call(Students, v))}</option>`).join('');
  const directoryOptions = `<option value="">${esc(T('ps.pioneer.cong_none'))}</option>` + directory
    .slice().sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ru'))
    .map((c) => `<option value="${esc(c.id)}" ${c.id === congId ? 'selected' : ''}>${esc(c.name)}${c.congNumber ? ' · ' + esc(c.congNumber) : ''}</option>`).join('');
  const open = Schools.openSchool();
  const canReinvite = ro && open && open.id !== (school && school.id) && student.status !== 'attended';

  openModal(`
    <h2>${esc(Students.fullName(student))}</h2>
    <div class="ps-card-chips">
      ${student.gender ? `<span class="ps-chip">${esc(Students.genderLabel(student.gender))}</span>` : ''}
      ${student.values.congregation ? `<span class="ps-chip">${esc(student.values.congregation)}</span>` : ''}
      ${cls ? `<span class="ps-chip">${esc(cls.name)}</span>` : ''}
      <span class="ps-status ps-status--${esc(student.status)}">${esc(Students.statusLabel(student.status))}</span>
    </div>
    ${(student.previousInvites || []).map((p) => `<p class="ps-prev-invite">${esc(Students.previousInviteText(p))}</p>`).join('')}
    <h3>${T('ps.path.title')}</h3>
    ${pioneerPathHtml(PioneerHistory.path(student, historyCtx))}
    ${student.originUnconfirmed ? `<p class="hint ps-unlisted-hint" role="note"><span class="ps-chip ps-chip--warn">${esc(T('ps.pioneer.unlisted'))}</span> ${esc(T('ps.pioneer.unlisted_hint'))}</p>` : ''}
    <fieldset class="ps-card" ${ro ? 'disabled' : ''}>
      <div class="form-grid">
        <label>${T('ps.pioneer.f.origin')}<select id="pc-origin">${optionList(Students.ORIGINS, Students.originLabel, student.origin)}</select></label>
        <label>${T('ps.pioneer.f.status')}<select id="pc-status">${optionList(Students.STATUSES, Students.statusLabel, student.status)}</select></label>
        <label id="pc-reason-wrap">${T('ps.pioneer.f.reason')} *<input type="text" id="pc-reason" value="${esc(student.statusReason || '')}"></label>
        <div class="ps-radio-row" role="radiogroup" aria-label="${esc(T('ps.pioneer.f.gender'))}">
          <span>${T('ps.pioneer.f.gender')}</span>
          ${Students.GENDERS.map((g) => `<label class="ps-inline"><input type="radio" name="pc-gender" value="${g}" ${student.gender === g ? 'checked' : ''}> ${esc(Students.genderLabel(g))}</label>`).join('')}
        </div>
        <label>${T('ps.pioneer.f.congregation_dir')}<select id="pc-cong-id" ${directory.length ? '' : 'disabled'}>${directoryOptions}</select></label>
        <label>${T('ps.pioneer.f.congregation_name')}<input type="text" id="pc-cong-name" value="${esc(student.values.congregation || '')}"></label>
      </div>
      ${directory.length ? '' : `<p class="hint">${esc(T('ps.pioneer.cong_dir_empty'))}</p>`}
      ${suggested ? `<p class="hint">${esc(T('ps.pioneer.cong_suggested', { name: suggested.name }))}</p>` : ''}
      <div class="ps-card-langs" role="group" aria-labelledby="pc-langs-title">
        <span id="pc-langs-title">${T('ps.pioneer.f.languages')} *</span>
        ${presets.map((code) => `<label class="ps-inline"><input type="checkbox" class="pc-lang" value="${esc(code)}" ${langs.includes(code) ? 'checked' : ''}> ${esc(Students.languageName(code))}</label>`).join('')}
        <input type="text" id="pc-lang-other" value="${esc(otherLangs.join(', '))}" placeholder="${esc(T('ps.pioneer.lang_other_ph'))}" aria-label="${esc(T('ps.pioneer.lang_other_ph'))}">
      </div>
      <h3>${T('ps.pioneer.f.relations')}</h3>
      <div id="pc-relations"></div>
      <div class="inline-form" id="pc-rel-add" ${others.length ? '' : 'hidden'}>
        <select id="pc-rel-type" aria-label="${esc(T('ps.pioneer.f.relation_type'))}">${optionList(Students.RELATION_TYPES, Students.relationLabel, 'spouse')}</select>
        <select id="pc-rel-who" aria-label="${esc(T('ps.pioneer.f.relation_who'))}"></select>
        <button type="button" class="md-btn md-btn-outlined" id="pc-rel-add-btn">${T('ps.pioneer.rel_add')}</button>
      </div>
      <p class="hint">${T('ps.pioneer.rel_hint')}</p>
    </fieldset>
    <h3>${T('ps.hist.title')}</h3>
    ${pioneerHistoryHtml(PioneerHistory.timeline(student, historyCtx))}
    <p class="ps-error" id="pc-error" role="alert"></p>
    <div class="modal-close-row">
      ${canReinvite ? `<button type="button" class="md-btn md-btn-tonal" id="pc-reinvite">${T('ps.pioneer.reinvite', { school: Schools.label(open) })}</button>` : ''}
      <button type="button" class="md-btn md-btn-outlined" id="pc-close">${T('ps.app.zakryt')}</button>
      ${ro ? '' : `<button type="button" class="md-btn md-btn-filled" id="pc-save">${T('ps.pioneer.save')}</button>`}
    </div>
  `);

  const syncReason = () => {
    $('#pc-reason-wrap').hidden = !Students.REASON_REQUIRED.includes($('#pc-status').value);
  };
  const syncCong = () => {
    const sel = $('#pc-cong-id');
    const rec = sel.value ? directory.find((c) => c.id === sel.value) : null;
    const input = $('#pc-cong-name');
    if (rec) input.value = rec.name;
    input.readOnly = !!rec;
  };
  const renderRelations = () => {
    $('#pc-relations').innerHTML = relations.length
      ? relations.map((r, i) => `<div class="list-row"><span>${esc(Students.relationLabel(r.type))}: ${esc(nameOf(r.studentId))}</span>${ro ? '' : `<button type="button" class="md-btn md-btn-text" data-rel-remove="${i}">${T('ps.app.udalit')}</button>`}</div>`).join('')
      : `<p class="hint">${T('ps.pioneer.rel_none')}</p>`;
    $all('[data-rel-remove]', $('#pc-relations')).forEach((btn) => {
      btn.onclick = () => { relations.splice(+btn.dataset.relRemove, 1); renderRelations(); };
    });
    const free = others.filter((o) => !relations.some((r) => r.studentId === o.id));
    $('#pc-rel-who').innerHTML = free.map((o) => `<option value="${esc(o.id)}">${esc(Students.fullName(o))}</option>`).join('');
    $('#pc-rel-add-btn').disabled = ro || !free.length;
  };

  syncReason();
  syncCong();
  renderRelations();
  $('#pc-status').onchange = syncReason;
  $('#pc-cong-id').onchange = syncCong;
  $('#pc-rel-add-btn').onclick = () => {
    const who = $('#pc-rel-who').value;
    if (!who) return;
    relations.push({ type: $('#pc-rel-type').value, studentId: who });
    renderRelations();
  };
  $('#pc-close').onclick = closeModal;

  const reinviteBtn = $('#pc-reinvite');
  if (reinviteBtn) {
    reinviteBtn.onclick = async () => {
      try {
        await Students.reinvite(school.id, studentId, open.id);
        $('#pc-error').textContent = '';
        Dlg.alert(T('ps.pioneer.reinvited', { name: Students.fullName(student), school: Schools.label(open) }));
        closeModal();
      } catch (e) { $('#pc-error').textContent = e.message; }
    };
  }

  const saveBtn = $('#pc-save');
  if (saveBtn) {
    saveBtn.onclick = async () => {
      const checked = $all('.pc-lang').filter((cb) => cb.checked).map((cb) => cb.value);
      const typed = Students.parseLanguages($('#pc-lang-other').value);
      const genderEl = document.querySelector('input[name="pc-gender"]:checked');
      const patch = {
        origin: $('#pc-origin').value,
        status: $('#pc-status').value,
        statusReason: $('#pc-reason').value,
        gender: genderEl ? genderEl.value : '',
        congregationId: $('#pc-cong-id').value || null,
        textbookLanguages: [...checked, ...typed],
        relations,
        values: { congregation: $('#pc-cong-name').value.trim() }
      };
      try {
        await Students.saveCard(studentId, patch);
      } catch (e) {
        $('#pc-error').textContent = e.message;
        return;
      }
      closeModal();
      await refreshStudentsViews();
      renderDashboard();
    };
  }
}
