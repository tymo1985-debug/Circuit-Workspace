// app/registration.js — Анкета, назначение, регистрация (формуляр), замены.
// Классический сценарий: общая глобальная область с js/app.js и соседями (js/app/*.js); порядок — index.html.

// ---------- ANKETA ----------
async function renderAnketa() {
  const data = await Anketa.get();
  $('#location-requirements').innerHTML = Anketa.LOCATION_REQUIREMENTS.map((r) => `<li>${r}</li>`).join('');
  $('#substitute-requirements').innerHTML = Anketa.SUBSTITUTE_REQUIREMENTS.map((r) => `<li>${r}</li>`).join('');
  $('#unavailable-dates').value = data.unavailableDates || '';
  renderLocationsList(data.proposedLocations || []);

  $('#add-location-btn').onclick = async () => {
    const name = await Dlg.prompt(T('ps.app.nazvanie_zala_carstva'));
    if (!name) return;
    const number = (await Dlg.prompt(T('ps.app.nomer_sobraniya_odno_sobranie'))) || '';
    const d = await Anketa.get();
    d.proposedLocations = d.proposedLocations || [];
    d.proposedLocations.push({ hallName: name, hallNumber: number, notes: '' });
    await Anketa.save(d);
    renderLocationsList(d.proposedLocations);
  };

  $('#save-anketa-btn').onclick = async () => {
    const d = await Anketa.get();
    d.unavailableDates = $('#unavailable-dates').value;
    await Anketa.save(d);
    Dlg.alert(T('ps.app.anketa_sohranena'));
  };
}

function renderLocationsList(locations) {
  const el = $('#locations-list');
  if (!locations.length) { el.innerHTML = `<p class="hint">${T('ps.app.mest_poka_ne_dobavleno')}</p>`; return; }
  el.innerHTML = locations.map((l, i) => `
    <div class="list-row">
      <span>${esc(l.hallName)} ${l.hallNumber ? '(' + esc(l.hallNumber) + ')' : ''}</span>
      <button class="md-btn md-btn-text remove-location" data-index="${i}">${T('ps.app.udalit')}</button>
    </div>`).join('');
  $all('.remove-location', el).forEach((btn) => {
    btn.onclick = async () => {
      const d = await Anketa.get();
      d.proposedLocations.splice(Number(btn.dataset.index), 1);
      await Anketa.save(d);
      renderLocationsList(d.proposedLocations);
    };
  });
}

// ---------- ASSIGNMENT ----------
async function renderAssignment() {
  const data = await Assignment.get();
  $('#a-start').value = data.startDate || '';
  $('#a-end').value = data.endDate || '';
  $('#a-location').value = data.location || '';
  $('#a-teacherA').value = data.teacherA || '';
  $('#a-teacherB').value = data.teacherB || '';
  $('#a-teacherB-branch').checked = !!data.teacherBAssignedByBranch;
  $('#second-teacher-note').textContent = data.secondTeacherNote || '';

  $('#save-assignment-btn').onclick = async () => {
    const payload = {
      startDate: $('#a-start').value,
      endDate: $('#a-end').value,
      location: $('#a-location').value,
      teacherA: $('#a-teacherA').value,
      teacherB: $('#a-teacherB').value,
      teacherBAssignedByBranch: $('#a-teacherB-branch').checked,
      secondTeacherNote: data.secondTeacherNote
    };
    const errors = Assignment.validate(payload);
    if (errors.length) return Validators.showErrors(errors);
    await Assignment.save(payload);
    Dlg.alert(T('ps.app.naznachenie_sohraneno'));
    renderDashboard();
  };

  await renderAssignmentDocMenu();
}

// Меню «Создать документ» на экране «Назначение». Пунктами идут учащиеся:
// тип документа здесь один, а адресат без выбора неизвестен. Выбывшие в меню
// не попадают — им письмо не рассылают.
async function renderAssignmentDocMenu() {
  const btn = $('#assignment-doc-btn');
  const menu = $('#assignment-doc-menu');
  if (!btn || !menu) return;

  const fill = async () => {
    const students = (await Students.list())
      .filter((s) => Students.isExpected(s));
    if (!students.length) {
      menu.innerHTML = `<div class="doc-menu-empty">${esc(T('ps.docs.no_students'))}</div>`;
      return;
    }
    menu.innerHTML = students.map((s) => {
      const values = s.values || {};
      const name = `${values.lastName || ''} ${values.firstName || ''}`.trim() || T('ps.docs.no_name');
      return `<button type="button" role="menuitem" data-id="${esc(s.id)}">
        <span class="doc-mi-name">${esc(name)}</span>
        <span class="doc-mi-sub">${esc(values.congregation || '—')}</span>
      </button>`;
    }).join('');
    $all('[data-id]', menu).forEach((item) => {
      item.onclick = async (e) => {
        e.stopPropagation();
        closeAssignmentDocMenu();
        const student = (await Students.list()).find((s) => s.id === item.dataset.id);
        if (student) await openLetterComposer(student);
      };
    });
  };

  btn.onclick = async (e) => {
    e.stopPropagation();
    if (!menu.hidden) return closeAssignmentDocMenu();
    // Список читается в момент открытия, а не при отрисовке экрана: учащегося
    // могли добавить на соседнем экране, не возвращаясь сюда.
    await fill();
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
  };
  // Обработчик вешается один раз на документ, а не при каждой отрисовке
  // экрана: renderAssignment() зовётся при каждой смене языка, и накопленные
  // копии закрывали бы меню по нескольку раз подряд.
  if (!renderAssignmentDocMenu._bound) {
    document.addEventListener('click', closeAssignmentDocMenu);
    renderAssignmentDocMenu._bound = true;
  }
  closeAssignmentDocMenu();
}

function closeAssignmentDocMenu() {
  const btn = $('#assignment-doc-btn');
  const menu = $('#assignment-doc-menu');
  if (menu) menu.hidden = true;
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

// ---------- ОТВЕТЫ (вкладка «Учащиеся › Ответы», бывшая «Регистрация») ----------
async function renderRegistration() {
  $('#add-registration-btn').onclick = async () => {
    const reg = {
      id: DB.uid(),
      lastName: $('#reg-lastname').value,
      firstName: $('#reg-firstname').value,
      email: $('#reg-email').value,
      phone: $('#reg-phone').value,
      address: $('#reg-address').value,
      congregation: $('#reg-congregation').value.trim(),
      attending: $('#reg-attending').value,
      attendReason: $('#reg-attending').value === 'no' ? $('#reg-reason').value.trim() : '',
      transport: $('#reg-transport').value,
      lodging: $('#reg-lodging').value,
      languages: [$('#reg-language').value],
      specialNeeds: $('#reg-special-needs').value.trim(),
      notes: $('#reg-notes').value,
      format: [],
      schemaVersion: RegistrationSchema.version
    };
    const errors = Registration.validate(reg);
    if (errors.length) return void Dlg.alert(errors.join('; '));
    const status = $('#import-filled-pdf-status');
    try {
      const student = await applyIncomingRegistration(reg, () => Registration.save(reg));
      if (!student) return;
      status.textContent = T('ps.reg.manual_done', { name: Students.fullName(student) });
      ['#reg-lastname', '#reg-firstname', '#reg-email', '#reg-phone', '#reg-address', '#reg-congregation', '#reg-reason', '#reg-special-needs', '#reg-notes'].forEach((s) => $(s).value = '');
    } catch (e) { Dlg.alert(e.message); }
  };

  // Причина — только при «Нет» (Ф2: тогда она обязательна, см. validate).
  const syncManualReason = () => { $('#reg-reason-wrap').hidden = $('#reg-attending').value !== 'no'; };
  $('#reg-attending').onchange = syncManualReason;
  syncManualReason();

  // Ф2: заполненная PDF-анкета → регистрация → карточка пионера.
  $('#import-filled-pdf-btn').onclick = () => $('#import-filled-pdf-input').click();
  $('#import-filled-pdf-input').onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (file) await importFilledRegistrationPdf(file);
  };

  renderRegistrationsTable(await Registration.list());
}

// Ф2: импорт заполненной PDF-анкеты. Совпадение по фамилии и имени с
// пионером этой школы — спросить: обновить его карточку или завести нового.
// Молча не сливаем: однофамильцы и ошибки в имени бывают.
// status — куда писать итог: «Ответы» или карточка собрания в «Рассылке».
async function importFilledRegistrationPdf(file, status = $('#import-filled-pdf-status')) {
  status.textContent = '';
  let parsed;
  try {
    if (!(await PSPdf.ensure('form'))) return;
    parsed = await PdfFormExport.readFilled(await file.arrayBuffer(), RegistrationSchema);
  } catch (err) {
    status.textContent = T('ps.reg.import.failed', { error: err.message });
    return;
  }
  if (!parsed.fields) { status.textContent = T('ps.reg.import.not_form'); return; }
  const record = parsed.record;
  if (!String(record.lastName || '').trim() || !String(record.firstName || '').trim()) {
    status.textContent = T('ps.reg.import.empty');
    return;
  }
  try {
    const student = await applyIncomingRegistration(record, () => Registration.saveImported(record, file.name), (w) => {
      status.textContent = T('ps.reg.import.done', { name: Students.fullName(w.student) })
        + (w.warnings.length ? ' ' + T('ps.reg.import.check', { list: w.warnings.join('; ') }) : '');
    });
    if (student) await openPioneerCard(student.id);
  } catch (err) {
    status.textContent = T('ps.reg.import.failed', { error: err.message });
  }
}

// Вариант B (02.12.2026): любой полученный ответ — PDF, ручной ввод, перенос
// «не разобранной» регистрации — сразу ложится в карточку пионера. Совпадение
// по фамилии и имени — спросить: обновить или завести нового (молча не
// сливаем: однофамильцы бывают). Нового нет в списке филиала → пометка
// originUnconfirmed (Registration.applyToStudent).
// persist() сохраняет регистрацию и возвращает её (или undefined — тогда
// берётся reg); вызывается только после выбора, «Отмена» ничего не пишет.
// Возвращает пионера или null.
async function applyIncomingRegistration(reg, persist, onDone) {
  const match = await Registration.findStudentMatch(reg);
  const choice = match ? await askImportTarget(Students.fullName(match)) : 'create';
  if (choice === 'cancel') return null;
  const saved = persist ? await persist() : null;
  const target = saved && saved.id ? saved : reg;
  const result = await Registration.applyToStudent(target, choice === 'update' ? match.id : null);
  if (onDone) onDone(result);
  renderRegistrationsTable(await Registration.list());
  renderAnswersCount();
  renderDashboard();
  return result.student;
}

function askImportTarget(name) {
  return new Promise((resolve) => {
    openModal(`
      <h2>${T('ps.reg.import.match_title')}</h2>
      <p>${esc(T('ps.reg.import.match_text', { name }))}</p>
      <div class="modal-close-row">
        <button type="button" class="md-btn md-btn-text" data-choice="cancel">${T('ps.app.otmena')}</button>
        <button type="button" class="md-btn md-btn-outlined" data-choice="create">${T('ps.reg.import.create')}</button>
        <button type="button" class="md-btn md-btn-filled" data-choice="update">${T('ps.reg.import.update')}</button>
      </div>
    `);
    const root = $('#active-modal');
    root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-choice]');
      if (e.target.id === 'active-modal') { resolve('cancel'); return; }
      if (!btn) return;
      closeModal();
      resolve(btn.dataset.choice);
    });
  });
}

// Фильтр «Ответов» по собранию — ставит ссылка «Ответили n из m →» в
// «Рассылке»: { name, ids } — разобранная анкета по пионеру собрания,
// неразобранная — по названию собрания в самой анкете.
let answersFilter = null;

function answersFilterMatch(r) {
  if (!answersFilter) return true;
  if (r.convertedToStudentId) return answersFilter.ids.has(r.convertedToStudentId);
  return String(r.congregation || '').trim().toLowerCase() === answersFilter.name.trim().toLowerCase();
}

function renderRegistrationsTable(all) {
  const tbody = $('#registrations-table tbody');
  const list = all.filter(answersFilterMatch);
  $('#answers-filter').hidden = !answersFilter;
  $('#answers-filter-label').textContent = answersFilter ? T('ps.reg.filter', { name: answersFilter.name }) : '';
  $('#answers-filter-clear').onclick = () => { answersFilter = null; renderRegistrationsTable(all); };
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="hint">${T('ps.app.registraciy_poka_net')}</td></tr>`;
    return;
  }
  /* Подписи для режима карточек (.md-table--cards): на узком экране шапка
     таблицы скрыта, и каждая ячейка подписывается сама через
     `td::before { content: attr(data-label) }`. Берутся из тех же ключей
     перевода, что и <th>, — иначе на телефоне и на десктопе колонка
     называлась бы по-разному, и это разошлось бы молча при первой же правке
     формулировки. */
  const L = {
    name: T('ps.ui.familiya_imya'),
    contacts: T('ps.ui.kontakty'),
    attending: T('ps.ui.prisutstvie'),
    transport: T('ps.ui.transport_nochleg'),
    book: T('ps.ui.uchebnik'),
  };
  tbody.innerHTML = list.map((r) => `
    <tr>
      <td data-label="${esc(L.name)}">${esc(r.lastName)} ${esc(r.firstName)}${r.convertedToStudentId ? ` <span class="badge-warn" style="background:#3E6B4F;">${T('ps.app.uchaschiysya')}</span>` : ` <span class="ps-chip ps-chip--warn">${esc(T('ps.reg.unsorted'))}</span>`}</td>
      <td data-label="${esc(L.contacts)}">${esc(r.email || '')}<br>${esc(r.phone || '')}</td>
      <td data-label="${esc(L.attending)}">${esc(Registration.YES_NO_LABELS[r.attending] || '—')}${r.attending === 'no' && r.attendReason ? ' — ' + esc(r.attendReason) : ''}</td>
      <td data-label="${esc(L.transport)}">${esc(T('ps.app.reg_transport', { car: Registration.YES_NO_LABELS[r.transport] || '—', lodging: Registration.YES_NO_LABELS[r.lodging] || '—' }))}</td>
      <td data-label="${esc(L.book)}">${esc(Registration.languageText(r) || '—')}${(r.format || []).length ? ' · ' + r.format.map((f) => esc(Registration.FORMAT_LABELS[f] || f)).join(', ') : ''}</td>
      <td class="md-table__rowactions">
        ${r.convertedToStudentId ? '' : `<button class="md-btn md-btn-text convert-reg" data-id="${esc(r.id)}" style="color:var(--md-primary);">${T('ps.app.v_uchaschiesya')}</button>`}
        <button class="md-btn md-btn-text remove-reg" data-id="${esc(r.id)}">${T('ps.app.udalit')}</button>
      </td>
    </tr>`).join('');

  $all('.remove-reg', tbody).forEach((btn) => {
    btn.onclick = async () => {
      await Registration.remove(btn.dataset.id);
      renderRegistrationsTable(await Registration.list());
      renderAnswersCount();
      renderDashboard();
    };
  });
  $all('.convert-reg', tbody).forEach((btn) => {
    btn.onclick = async () => {
      const list = await Registration.list();
      const reg = list.find((r) => r.id === btn.dataset.id);
      if (!reg) return;
      if (!reg.congregation) {
        const congregation = await Dlg.prompt(T('ps.app.v_formulyare_net_polya'));
        if (congregation === null) return;
        reg.congregation = congregation;
      }
      const student = await applyIncomingRegistration(reg, null);
      if (student) Dlg.alert(T('ps.app.uchaschiysya_dobavlen_v_razdel'));
    };
  });
}

// ---------- SUBSTITUTES ----------
async function renderSubstitutes() {
  const list = await Substitutes.list();
  $('#substitute-checklist').innerHTML = Substitutes.NOTIFICATION_CHECKLIST.map((r) => `<li>${r}</li>`).join('');
  renderSubstitutesList(list);

  $('#add-substitute-btn').onclick = async () => {
    const sub = {
      id: DB.uid(),
      fullName: $('#s-name').value,
      age: $('#s-age').value ? Number($('#s-age').value) : null,
      rank: $('#s-rank').value ? Number($('#s-rank').value) : null,
      approvedByBranch: $('#s-approved').value === 'true'
    };
    try {
      await Substitutes.save(sub);
      $('#s-name').value = ''; $('#s-age').value = ''; $('#s-rank').value = ''; $('#s-approved').value = 'false';
      renderSubstitutesList(await Substitutes.list());
    } catch (e) {
      Dlg.alert(e.message);
    }
  };
}

function renderSubstitutesList(list) {
  const el = $('#substitutes-list');
  if (!list.length) { el.innerHTML = `<p class="hint">${T('ps.app.zamestiteli_poka_ne_dobavleny')}</p>`; return; }
  el.innerHTML = `<div class="panel"><table class="md-table"><thead><tr><th>#</th><th>${T('ps.ui.imya')}</th><th>${T('ps.ui.vozrast')}</th><th>${T('ps.app.utverzhden')}</th><th></th></tr></thead><tbody>
    ${list.map((s) => `<tr>
      <td>${esc(s.rank ?? '—')}</td>
      <td>${esc(s.fullName)}${s.age >= 80 ? ' <span class="badge-warn">80+</span>' : ''}</td>
      <td>${esc(s.age ?? '—')}</td>
      <td>${s.approvedByBranch ? T('ps.ui.da') : T('ps.ui.net')}</td>
      <td><button class="md-btn md-btn-text remove-sub" data-id="${esc(s.id)}">${T('ps.app.udalit')}</button></td>
    </tr>`).join('')}
  </tbody></table></div>`;
  $all('.remove-sub', el).forEach((btn) => {
    btn.onclick = async () => { await Substitutes.remove(btn.dataset.id); renderSubstitutesList(await Substitutes.list()); };
  });
}
