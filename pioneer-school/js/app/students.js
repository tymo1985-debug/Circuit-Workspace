// app/students.js — Все пионеры: список с фильтрами и редактируемая таблица.
// Классический сценарий: общая глобальная область с js/app.js и соседями (js/app/*.js); порядок — index.html.

// ---------- ВСЕ ПИОНЕРЫ (Ф4): список с фильтрами ----------
// Доска «List». Решение Алекса 15.11.2026: просмотр с фильтрами и счётчиками,
// строка → карточка; прежняя редактируемая таблица — вкладка «Редактирование».

let studentsTab = 'overview';
const ovFilter = {};
const OV_FILTERS = ['congregation', 'status', 'classId', 'gender', 'language', 'format', 'transport', 'lodging', 'origin'];

// Вкладки раздела «Учащиеся»: «Все пионеры», «Рассылка» (бывший раздел),
// «Ответы» (бывшая «Регистрация учащихся», вариант B 02.12.2026) и «Таблица»
// (прежнее «Редактирование»).
const STUDENTS_TABS = ['overview', 'dispatch', 'answers', 'edit'];

function setStudentsTab(tab) {
  studentsTab = STUDENTS_TABS.includes(tab) ? tab : 'overview';
  STUDENTS_TABS.forEach((name) => {
    $('#students-' + name).hidden = name !== studentsTab;
    const btn = $('#st-tab-' + name);
    btn.setAttribute('aria-selected', name === studentsTab ? 'true' : 'false');
    btn.tabIndex = name === studentsTab ? 0 : -1;
  });
}

// Число «не разобранных» ответов — на ярлыке вкладки.
async function renderAnswersCount() {
  const n = (await Registration.list()).filter((r) => !r.convertedToStudentId).length;
  $('#st-answers-count').textContent = n ? ' (' + n + ')' : '';
}

async function showStudentsTab(tab) {
  setStudentsTab(tab);
  // Правки в «Таблице» перерисовывают только её таблицу — список
  // пересобирается из базы при возврате на «Все пионеры».
  if (studentsTab === 'overview') {
    const [list, cls, cols] = await Promise.all([Students.list(), DB.list('classes'), Students.getColumns()]);
    renderStudentsOverview(list, cls, cols);
  } else if (studentsTab === 'dispatch') {
    await renderDispatch();
  } else if (studentsTab === 'answers') {
    await renderRegistration();
  }
  applyReadOnly('students');
}

function bindStudentsTabs() {
  const tabs = STUDENTS_TABS.map((name) => $('#st-tab-' + name));
  tabs.forEach((btn, i) => {
    // Ярлык «Ответы» — все ответы; фильтр по собранию ставит только «Рассылка».
    btn.onclick = () => { answersFilter = null; showStudentsTab(STUDENTS_TABS[i]); };
    btn.onkeydown = (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const j = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
      answersFilter = null;
      showStudentsTab(STUDENTS_TABS[j]);
      tabs[j].focus();
    };
  });
  setStudentsTab(studentsTab);
}

function ovYesNo(value) {
  return value === 'yes' ? T('ps.ui.da') : (value === 'no' ? T('ps.ui.net') : '—');
}

function ovFilterOptions(key, students, classes, columns) {
  const opt = (value, label) => ({ value, label });
  const data = PSOverview.options(students);
  switch (key) {
    case 'congregation': return data.congregation.map((c) => opt(c, c));
    case 'status': return [opt('_waiting', T('ps.ov.waiting'))].concat(Students.STATUSES.map((v) => opt(v, Students.statusLabel(v))));
    case 'classId': return classes.map((c) => opt(c.id, c.name)).concat(opt('_none', T('ps.app.bez_klassa')));
    case 'gender': return Students.GENDERS.map((v) => opt(v, Students.genderLabel(v))).concat(opt('_none', T('ps.ov.not_set')));
    case 'language': return data.language.map((l) => opt(l, Students.languageName(l)));
    case 'format': {
      const col = columns.find((c) => c.key === 'textbookFormat');
      return ((col && col.options) || []).map((o) => opt(o.value, Students.optionLabel(o)));
    }
    case 'transport':
    case 'lodging': return [opt('yes', T('ps.ui.da')), opt('no', T('ps.ui.net'))];
    case 'origin': return Students.ORIGINS.map((v) => opt(v, Students.originLabel(v)));
    default: return [];
  }
}

function renderStudentsOverview(students, classes, columns) {
  const classById = Object.fromEntries(classes.map((c) => [c.id, c]));
  const st = PSOverview.stats(students);
  $('#ov-stats').innerHTML = ['coming', 'refused', 'waiting', 'lodging', 'special'].map((k) => `
    <div class="ps-ov-stat"><b>${st[k]}</b><span>${esc(T('ps.ov.stat.' + k))}</span></div>`).join('');

  // Фильтр, чьего значения больше нет в данных (удалённый класс), снимается.
  OV_FILTERS.forEach((key) => {
    if (ovFilter[key] && !ovFilterOptions(key, students, classes, columns).some((o) => o.value === ovFilter[key])) delete ovFilter[key];
  });
  const active = OV_FILTERS.some((k) => ovFilter[k]);
  const activeCount = OV_FILTERS.filter((k) => ovFilter[k]).length;
  // Телефон: девять фильтров свёрнуты, пока ни один не выбран; шире — открыты.
  const box = $('#ov-filterbox');
  if (!box.dataset.touched) box.open = active || window.matchMedia('(min-width: 901px)').matches;
  box.ontoggle = () => { box.dataset.touched = '1'; };
  $('#ov-filters-summary').textContent = activeCount ? T('ps.ov.filters_on', { n: activeCount }) : T('ps.ov.filters');
  $('#ov-filters').innerHTML = OV_FILTERS.map((key) => {
    const options = ovFilterOptions(key, students, classes, columns);
    return `<label class="ps-ov-filter${ovFilter[key] ? ' ps-ov-filter--on' : ''}"><span>${esc(T('ps.ov.f.' + key))}</span>
      <select data-ov-filter="${key}" data-ro-allow>
        <option value="">${esc(T('ps.ov.all'))}</option>
        ${options.map((o) => `<option value="${esc(o.value)}" ${o.value === ovFilter[key] ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
      </select></label>`;
  }).join('') + (active ? `<button type="button" class="md-btn md-btn-text" id="ov-reset" data-ro-allow>${esc(T('ps.ov.reset'))}</button>` : '');
  $all('[data-ov-filter]', $('#ov-filters')).forEach((sel) => {
    sel.onchange = () => {
      if (sel.value) ovFilter[sel.dataset.ovFilter] = sel.value; else delete ovFilter[sel.dataset.ovFilter];
      renderStudentsOverview(students, classes, columns);
      const again = document.querySelector(`[data-ov-filter="${sel.dataset.ovFilter}"]`);
      if (again) again.focus();
    };
  });
  const reset = $('#ov-reset');
  if (reset) reset.onclick = () => { OV_FILTERS.forEach((k) => delete ovFilter[k]); renderStudentsOverview(students, classes, columns); };

  const rows = PSOverview.filter(students, ovFilter);
  $('#ov-list-title').textContent = active
    ? T('ps.ov.title_filtered', { n: rows.length, total: students.length })
    : T('ps.ov.title', { n: students.length });

  const heads = ['name', 'congregation', 'gender', 'origin', 'status', 'class', 'textbook', 'transport', 'lodging'];
  $('#ov-table-head').innerHTML = heads.map((h) => `<th scope="col">${esc(T('ps.ov.col.' + h))}</th>`).join('');
  const formatCol = columns.find((c) => c.key === 'textbookFormat');
  const formatLabel = (value) => {
    const o = ((formatCol && formatCol.options) || []).find((x) => x.value === (value || 'standard'));
    return o ? Students.optionLabel(o) : (value || '');
  };
  const tbody = $('#ov-table tbody');
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="${heads.length}" class="hint">${esc(T(students.length ? 'ps.ov.empty_filtered' : 'ps.app.uchaschihsya_poka_net'))}</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map((s) => {
    const v = s.values || {};
    const cls = classById[s.classId];
    const langs = (s.textbookLanguages || []).join(', ');
    const reason = Students.REASON_REQUIRED.includes(s.status) && s.statusReason ? `<span class="ps-reason">${esc(s.statusReason)}</span>` : '';
    return `<tr>
      <td><button type="button" class="md-btn md-btn-text ov-open" data-id="${esc(s.id)}" data-ro-allow>${esc(Students.fullName(s))}</button></td>
      <td>${esc(v.congregation || '—')}</td>
      <td>${esc(s.gender ? T('ps.ov.gender_short.' + s.gender) : '—')}</td>
      <td>${esc(Students.originLabel(s.origin))}${s.originUnconfirmed ? `<span class="ps-reason">${esc(T('ps.pioneer.unlisted'))}</span>` : ''}</td>
      <td><span class="ps-status ps-status--${esc(s.status)}">${esc(Students.statusLabel(s.status))}</span>${reason}</td>
      <td>${cls ? `<span class="ps-chip">${esc(cls.name)}</span>` : '—'}</td>
      <td class="hint">${esc([formatLabel(v.textbookFormat), langs].filter(Boolean).join(' · '))}</td>
      <td>${esc(ovYesNo(v.transport))}</td>
      <td>${esc(ovYesNo(v.lodging))}</td>
    </tr>`;
  }).join('');
  $all('.ov-open', tbody).forEach((btn) => { btn.onclick = () => openPioneerCard(btn.dataset.id); });
}

async function refreshStudentsViews() {
  if ($('#route-students').classList.contains('hidden')) return;
  const [list, cls, cols] = await Promise.all([Students.list(), DB.list('classes'), Students.getColumns()]);
  renderStudentsOverview(list, cls, cols);
  renderStudentsTable(list, cls, cols);
  applyReadOnly('students');
}

// ---------- STUDENTS ----------
async function renderStudents() {
  const [students, classes, columns] = await Promise.all([Students.list(), DB.list('classes'), Students.getColumns()]);

  bindStudentsTabs();
  renderStudentsOverview(students, classes, columns);
  renderAnswersCount();
  if (studentsTab === 'dispatch') await renderDispatch();
  if (studentsTab === 'answers') await renderRegistration();
  $('#ov-export-btn').onclick = () => openExportPicker();
  $('#ov-add-btn').onclick = () => {
    setStudentsTab('edit');
    const first = $('#student-form-fields input, #student-form-fields select');
    if (first) first.focus();
  };

  renderStudentFormFields(columns);
  renderClassSelect(classes);
  renderColumnsManager(columns);
  renderStudentsTableHead(columns);
  renderStudentsTable(students, classes, columns);

  $('#new-col-type').onchange = () => {
    $('#new-col-options-wrap').classList.toggle('hidden', $('#new-col-type').value !== 'select');
  };

  $('#add-student-btn').onclick = async () => {
    const cols = await Students.getColumns();
    const values = collectStudentFormValues(cols);
    const student = { id: DB.uid(), classId: $('#student-class-select')?.value || null, values };
    try {
      await Students.save(student);
      renderStudentFormFields(cols); // очищаем форму
      // renderStudentFormFields пересоздаёт #student-class-select пустым,
      // поэтому список классов нужно наполнить заново — иначе после первого
      // же добавления учащегося выпадающий список классов оказывался пуст.
      const classesNow = await DB.list('classes');
      renderClassSelect(classesNow);
      const updatedStudents = await Students.list();
      renderStudentsTable(updatedStudents, classesNow, cols);
      renderDashboard();
    } catch (e) { Dlg.alert(e.message); }
  };

  $('#add-column-btn').onclick = async () => {
    const label = $('#new-col-label').value.trim();
    if (!label) return void Dlg.alert(T('ps.app.ukazhite_nazvanie_stolbca'));
    const type = $('#new-col-type').value;
    const options = type === 'select'
      ? $('#new-col-options').value.split(',').map((s) => s.trim()).filter(Boolean).map((s) => ({ value: s, label: s }))
      : [];
    try {
      await Students.addColumn({ label, type, options });
      $('#new-col-label').value = ''; $('#new-col-options').value = '';
      const newCols = await Students.getColumns();
      renderColumnsManager(newCols);
      renderStudentFormFields(newCols);
      const classesForForm = await DB.list('classes');
      renderClassSelect(classesForForm); // см. комментарий в #add-student-btn
      renderStudentsTableHead(newCols);
      renderStudentsTable(await Students.list(), classesForForm, newCols);
    } catch (e) { Dlg.alert(e.message); }
  };

  $('#pdf-import-parse-btn').onclick = () => handlePdfImportParse();
  $('#export-all-formulaires-btn').onclick = async () => {
    const st = await Students.list();
    if (!st.length) return void Dlg.alert(T('ps.app.spisok_uchaschihsya_pust'));
    const cols = await Students.getColumns();
    const cls = await DB.list('classes');
    const byId = Object.fromEntries(cls.map((c) => [c.id, c]));
    if (!(await PSPdf.ensure('pdf'))) return;
    await PdfExport.downloadAllStudentFormulaires(st, Students.exportColumns(cols), byId);
  };
}

function renderStudentFormFields(columns) {
  const el = $('#student-form-fields');
  el.innerHTML = columns.map((c) => renderFieldInput(c, '', 'sf')).join('') +
    `<label>${T('ps.app.klass')} <select id="student-class-select"></select></label>`;
  // класс select наполняется отдельно через renderClassSelect на общий #student-class-select
}

function renderFieldInput(column, value, prefix) {
  const id = `${prefix}-${column.key}`;
  const idAttr = esc(id);
  const keyAttr = esc(column.key);
  const labelHtml = esc(Students.label(column));
  if (column.type === 'select') {
    /* Пустой вариант первым: без него у нового учащегося по умолчанию «Да» (автомобиль,
       ночлег) завышало подсчёты, а у строки без значения таблица показывала «Да» вместо пустоты. */
    const blank = `<option value="" ${!value || !(column.options || []).some((o) => o.value === value) ? 'selected' : ''}>—</option>`;
    const opts = blank + (column.options || []).map((o) => `<option value="${esc(o.value)}" ${o.value === value ? 'selected' : ''}>${esc(Students.optionLabel(o))}</option>`).join('');
    return `<label>${labelHtml}<select id="${idAttr}" data-key="${keyAttr}">${opts}</select></label>`;
  }
  if (column.type === 'textarea') {
    return `<label>${labelHtml}<textarea id="${idAttr}" data-key="${keyAttr}" rows="2">${esc(value || '')}</textarea></label>`;
  }
  return `<label>${labelHtml}<input type="text" id="${idAttr}" data-key="${keyAttr}" value="${esc(value ?? '')}"></label>`;
}

function collectStudentFormValues(columns) {
  const values = {};
  columns.forEach((c) => {
    const el = document.getElementById(`sf-${c.key}`);
    if (el) values[c.key] = el.value;
  });
  return values;
}

function renderClassSelect(classes) {
  const sel = document.getElementById('student-class-select');
  if (!sel) return;
  sel.innerHTML = `<option value="">${T('ps.app.bez_klassa')}</option>` + classes.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
}

function renderColumnsManager(columns) {
  const el = $('#columns-manager');
  el.innerHTML = columns.map((c) => `
    <div class="column-row">
      <input type="text" class="col-rename" data-key="${esc(c.key)}" value="${esc(Students.label(c))}">
      <span class="column-type-badge">${esc({ text: T('ps.app.tekst'), textarea: T('ps.app.dlinnyy_tekst'), select: T('ps.app.spisok') }[c.type] || c.type)}</span>
      ${c.protected ? `<span class="column-protected-badge">${T('ps.app.sistemnyy')}</span>` : `<button class="md-btn md-btn-text col-remove" data-key="${esc(c.key)}">${T('ps.app.udalit')}</button>`}
    </div>`).join('');

  $all('.col-rename', el).forEach((input) => {
    input.onblur = async () => {
      await Students.renameColumn(input.dataset.key, input.value);
      const cols = await Students.getColumns();
      renderStudentFormFields(cols);
      const classes = await DB.list('classes');
      renderClassSelect(classes);
      renderStudentsTableHead(cols);
      renderStudentsTable(await Students.list(), classes, cols);
    };
  });
  $all('.col-remove', el).forEach((btn) => {
    btn.onclick = async () => {
      if (!(await Dlg.confirm(T('ps.app.udalit_etot_stolbec_znacheniya'), { danger: true }))) return;
      try {
        await Students.removeColumn(btn.dataset.key);
        const cols = await Students.getColumns();
        renderColumnsManager(cols);
        renderStudentFormFields(cols);
        const classes = await DB.list('classes');
        renderClassSelect(classes);
        renderStudentsTableHead(cols);
        renderStudentsTable(await Students.list(), classes, cols);
      } catch (e) { Dlg.alert(e.message); }
    };
  });
}

function renderStudentsTableHead(columns) {
  const head = $('#students-table-head');
  head.innerHTML = columns.map((c) => `<th>${esc(Students.label(c))}</th>`).join('')
    + `<th>${esc(T('ps.pioneer.f.origin'))}</th><th>${esc(T('ps.pioneer.f.status'))}</th><th>${T('ps.app.klass')}</th><th></th>`;
}

function renderStudentsTable(students, classes, columns) {
  const classById = Object.fromEntries(classes.map((c) => [c.id, c]));
  const tbody = $('#students-table tbody');
  if (!students.length) {
    tbody.innerHTML = `<tr><td colspan="${columns.length + 4}" class="hint">${T('ps.app.uchaschihsya_poka_net')}</td></tr>`;
    return;
  }
  tbody.innerHTML = students.map((s) => {
    const cells = columns.map((c) => `<td>${renderFieldInput(c, (s.values || {})[c.key], 'row-' + s.id)}</td>`).join('');
    const classOptions = '<option value="">—</option>' + classes.map((cl) => `<option value="${esc(cl.id)}" ${cl.id === s.classId ? 'selected' : ''}>${esc(cl.name)}</option>`).join('');
    const reason = Students.REASON_REQUIRED.includes(s.status) && s.statusReason ? `<span class="ps-reason">${esc(s.statusReason)}</span>` : '';
    return `<tr data-student-id="${esc(s.id)}">
      ${cells}
      <td>${esc(Students.originLabel(s.origin))}${s.originUnconfirmed ? `<span class="ps-reason">${esc(T('ps.pioneer.unlisted'))}</span>` : ''}</td>
      <td><span class="ps-status ps-status--${esc(s.status)}">${esc(Students.statusLabel(s.status))}</span>${reason}</td>
      <td><select class="row-class-select" data-id="${esc(s.id)}">${classOptions}</select></td>
      <td>
        <button class="md-btn md-btn-text row-card" data-id="${esc(s.id)}" style="color:var(--md-primary);">${T('ps.pioneer.card')}</button>
        <button class="md-btn md-btn-text row-doc" data-id="${esc(s.id)}" style="color:var(--md-primary);">${T('ps.docs.document')}</button>
        <button class="md-btn md-btn-text row-formulaire" data-id="${esc(s.id)}" style="color:var(--md-primary);">${T('ps.app.formulyar')}</button>
        <button class="md-btn md-btn-text remove-student" data-id="${esc(s.id)}">${T('ps.app.udalit')}</button>
      </td>
    </tr>`;
  }).join('');

  // убираем обёртку <label> вокруг инпутов внутри ячеек таблицы — там label не нужен
  $all('#students-table tbody label').forEach((label) => {
    const control = label.querySelector('input, select, textarea');
    if (control) label.replaceWith(control);
  });

  columns.forEach((c) => {
    $all(`[id^="row-"][data-key="${c.key}"]`, tbody).forEach((input) => {
      const tr = input.closest('tr');
      const studentId = tr.dataset.studentId;
      const handler = async () => {
        const student = await DB.get('students', studentId);
        if (!student) return;
        student.values = student.values || {};
        student.values[c.key] = input.value;
        // Название собрания правят вручную — связь со справочником снимается,
        // иначе снимок и карточка справочника разошлись бы молча.
        if (c.key === 'congregation') student.congregationId = null;
        try {
          await Students.save(student);
        } catch (e) {
          /* Проверка (например, пустая фамилия) раньше падала молча: поле выглядело
             сохранённым, а в базе оставалось старое. Говорим причину и возвращаем значение. */
          Dlg.alert(e.message);
          const stored = await DB.get('students', studentId);
          input.value = ((stored && stored.values) || {})[c.key] ?? '';
          return;
        }
        if (c.key === 'textbookFormat') renderDashboard();
      };
      input.addEventListener(input.tagName === 'SELECT' ? 'change' : 'blur', handler);
    });
  });

  $all('.row-class-select', tbody).forEach((sel) => {
    sel.onchange = async () => {
      const student = await DB.get('students', sel.dataset.id);
      if (!student) return;
      student.classId = sel.value || null;
      await Students.save(student);
    };
  });

  $all('.row-card', tbody).forEach((btn) => {
    btn.onclick = () => openPioneerCard(btn.dataset.id);
  });

  $all('.remove-student', tbody).forEach((btn) => {
    btn.onclick = async () => {
      await Students.remove(btn.dataset.id);
      renderStudentsTable(await Students.list(), classes, columns);
      renderDashboard();
    };
  });

  $all('.row-doc', tbody).forEach((btn) => {
    btn.onclick = async () => {
      const list = await Students.list();
      const student = list.find((s) => s.id === btn.dataset.id);
      if (student) await openLetterComposer(student);
    };
  });

  $all('.row-formulaire', tbody).forEach((btn) => {
    btn.onclick = async () => {
      const list = await Students.list();
      const student = list.find((s) => s.id === btn.dataset.id);
      if (!student) return;
      const cls = classById[student.classId];
      if (!(await PSPdf.ensure('pdf'))) return;
      await PdfExport.downloadStudentFormulaire(student, Students.exportColumns(columns), cls ? cls.name : '');
    };
  });
}
