// app/schools.js — Школы: переключатель, архив, корзина, режим «только чтение».
// Классический сценарий: общая глобальная область с js/app.js и соседями (js/app/*.js); порядок — index.html.

// ---------- ШКОЛЫ (Ф1) ----------
// Переключатель в шапке, окно «Школы», баннер и режим «только чтение».
// Правила — js/modules/schools.js, хранение — js/db.js.

// Экраны, которые в завершённой школе остаются живыми: копия всей базы и
// архив выданных документов к данным школы не относятся.
const RO_EXEMPT_ROUTES = ['backup', 'docsarchive'];
// Кнопки и поля, которые только читают: документы, печать, выгрузка.
const RO_ALLOW = '[id^="export-"], #assignment-doc-btn, #assignment-doc-menu button, #generate-interactive-pdf-btn, '
  + '#download-reg-blank-pdf, #open-export-picker-btn, #doc-language, .row-card, .row-doc, .row-formulaire, [data-ro-allow]';

function applyReadOnly(route) {
  const ro = DB.isReadOnly();
  document.body.classList.toggle('ps-readonly', ro);
  const section = document.getElementById('route-' + route);
  if (!section) return;
  const lock = ro && !RO_EXEMPT_ROUTES.includes(route);
  section.querySelectorAll('input, select, textarea, button').forEach((el) => {
    if (lock && !el.matches(RO_ALLOW)) {
      if (!el.disabled) { el.disabled = true; el.dataset.roLocked = '1'; }
    } else if (el.dataset.roLocked) {
      el.disabled = false;
      delete el.dataset.roLocked;
    }
  });
}

function schoolLanguageOptions(selected) {
  const codes = Students.LANGUAGE_PRESETS.slice();
  if (selected && !codes.includes(selected)) codes.push(selected);
  return codes.map((code) => `<option value="${esc(code)}" ${code === selected ? 'selected' : ''}>${esc(Students.languageName(code))}</option>`).join('');
}

function renderSchoolSwitch() {
  const select = document.getElementById('ps-school-select');
  if (!select) return;
  const current = Schools.current();
  const opt = (school) => `<option value="${esc(school.id)}" ${current && school.id === current.id ? 'selected' : ''}>${esc(Schools.fullLabel(school))}</option>`;
  // Архив — отдельной группой в конце: просмотр без лишних шагов, но рабочие
  // школы не тонут среди прошлых.
  const archived = Schools.archived().slice().reverse();
  select.innerHTML = Schools.active().slice().reverse().map(opt).join('')
    + (archived.length ? `<optgroup label="${esc(T('ps.school.archive_group'))}">${archived.map(opt).join('')}</optgroup>` : '');
  const banner = document.getElementById('ps-school-banner');
  if (banner) {
    const ro = current && current.completed;
    banner.hidden = !ro;
    banner.textContent = !ro ? ''
      : T(Schools.isArchived(current) ? 'ps.school.banner_archived' : 'ps.school.banner_readonly', { school: Schools.label(current) });
  }
  document.body.classList.toggle('ps-readonly', !!(current && current.completed));
}

function rerenderCurrentRoute() {
  renderSchoolSwitch();
  const current = $all('.route').find((el) => !el.classList.contains('hidden'));
  showRoute(current ? current.id.replace('route-', '') : DEFAULT_ROUTE);
}

async function switchSchool(schoolId) {
  await Schools.switchTo(schoolId);
  closeModal();
  rerenderCurrentRoute();
}

function schoolRow(school, current) {
  const isCurrent = current && school.id === current.id;
  const archived = Schools.isArchived(school);
  const actions = [];
  if (!isCurrent) actions.push(`<button type="button" class="md-btn md-btn-text" data-school-open="${esc(school.id)}">${T('ps.school.open')}</button>`);
  if (!school.completed) actions.push(`<button type="button" class="md-btn md-btn-outlined" data-school-complete="${esc(school.id)}">${T('ps.school.complete')}</button>`);
  if (Schools.canReopen(school)) actions.push(`<button type="button" class="md-btn md-btn-text" data-school-reopen="${esc(school.id)}">${T('ps.school.reopen')}</button>`);
  if (Schools.canArchive(school)) actions.push(`<button type="button" class="md-btn md-btn-text" data-school-archive="${esc(school.id)}">${T('ps.school.archive')}</button>`);
  if (Schools.canUnarchive(school)) actions.push(`<button type="button" class="md-btn md-btn-text" data-school-unarchive="${esc(school.id)}">${T('ps.school.unarchive')}</button>`);
  if (Schools.canAnonymize(school)) actions.push(`<button type="button" class="md-btn md-btn-text ps-btn-danger-text" data-school-anonymize="${esc(school.id)}">${T('ps.school.anonymize')}</button>`);
  if (Schools.canTrash(school)) actions.push(`<button type="button" class="md-btn md-btn-text ps-btn-danger-text" data-school-trash="${esc(school.id)}">${T('ps.school.delete')}</button>`);
  const lang = school.completed
    ? `<span class="hint">${esc(T('ps.school.language'))}: ${esc(Students.languageName(school.language))}</span>`
    : `<label class="ps-school-lang">${esc(T('ps.school.language'))} <select data-school-lang="${esc(school.id)}">${schoolLanguageOptions(school.language)}</select></label>`;
  const stateClass = archived ? 'ps-status--archived' : (school.completed ? 'ps-status--attended' : 'ps-status--willCome');
  return `<div class="ps-school-row${isCurrent ? ' is-current' : ''}">
      <div class="ps-school-row__main">
        <b>${esc(Schools.label(school))} · ${esc(school.year)}</b>
        <span class="ps-status ${stateClass}">${esc(Schools.stateLabel(school))}</span>
        ${isCurrent ? `<span class="hint">${esc(T('ps.school.current'))}</span>` : ''}
        ${Schools.isAnonymized(school) ? `<span class="hint">${esc(T('ps.school.anonymized_on', { date: DateUtils.formatRu(school.anonymizedAt) }))}</span>` : ''}
      </div>
      <div class="ps-school-row__side">${lang}<span class="btn-row">${actions.join('')}</span></div>
    </div>`;
}

function trashRow(school) {
  const date = Schools.purgeDate(school);
  return `<div class="ps-school-row">
      <div class="ps-school-row__main">
        <b>${esc(Schools.label(school))} · ${esc(school.year)}</b>
        <span class="ps-status ps-status--wontCome">${esc(Schools.stateLabel(school))}</span>
        <span class="hint">${esc(T('ps.school.trash_until', { date: date ? DateUtils.formatRu(date.toISOString()) : '—' }))}</span>
      </div>
      <div class="ps-school-row__side"><span class="btn-row">
        <button type="button" class="md-btn md-btn-text" data-school-restore="${esc(school.id)}">${T('ps.school.trash_restore')}</button>
        <button type="button" class="md-btn md-btn-text ps-btn-danger-text" data-school-purge="${esc(school.id)}">${T('ps.school.trash_purge')}</button>
      </span></div>
    </div>`;
}

// Подтверждение удаления (Ф3): цифры, копия школы в JSON, срок корзины.
async function openTrashConfirm(school) {
  const c = await DB.countSchool(school.id);
  const date = DateUtils.formatRu(new Date(Date.now() + Schools.TRASH_DAYS * 86400000).toISOString());
  openModal(`
    <h2>${esc(T('ps.school.delete_title', { school: Schools.label(school) + ' · ' + school.year }))}</h2>
    <ul class="ps-delete-counts">
      <li>${esc(T('ps.school.count_students', { n: c.students }))}</li>
      <li>${esc(T('ps.school.count_classes', { n: c.classes }))}</li>
      <li>${esc(T('ps.school.count_registrations', { n: c.registrations }))}</li>
      <li>${esc(T('ps.school.count_documents', { n: c.documents }))}</li>
    </ul>
    <p>${esc(T('ps.school.delete_trash_note', { days: Schools.TRASH_DAYS, date }))}</p>
    <p class="hint">${esc(T('ps.school.delete_export_hint'))}</p>
    <div class="btn-row">
      <button type="button" class="md-btn md-btn-outlined" id="ps-trash-export">${T('ps.school.export_json')}</button>
    </div>
    <div class="modal-close-row btn-row">
      <button type="button" class="md-btn md-btn-text" id="ps-trash-cancel">${T('ps.app.otmena')}</button>
      <button type="button" class="md-btn md-btn-danger" id="ps-trash-ok">${T('ps.school.delete')}</button>
    </div>
  `);
  $('#ps-trash-export').onclick = async () => {
    downloadJson(await DB.exportSchool(school.id), `pioneer-school-${school.year}-${school.number}-${DateUtils.todayIso()}.json`);
  };
  $('#ps-trash-cancel').onclick = openSchoolsModal;
  $('#ps-trash-ok').onclick = async () => {
    try { await Schools.trash(school.id); } catch (e) { return void Dlg.alert(e.message); }
    psTrashOpen = true;
    openSchoolsModal();
    rerenderCurrentRoute();
  };
}

// Подтверждение обезличивания (Ф4): цифры, что стирается и что остаётся.
async function openAnonymizeConfirm(school) {
  const c = await DB.countSchool(school.id);
  // Аудит 09, R4: снимки выданных писем школы удаляются вместе с обезличиванием.
  const letters = await Schools.countLetters(school.id, await Schools.pioneerIndex(school.id)).catch(() => 0);
  openModal(`
    <h2>${esc(T('ps.school.anonymize_title', { school: Schools.label(school) + ' · ' + school.year }))}</h2>
    <ul class="ps-delete-counts">
      <li>${esc(T('ps.school.count_students', { n: c.students }))}</li>
      <li>${esc(T('ps.school.count_registrations', { n: c.registrations }))}</li>
      ${letters ? `<li>${esc(T('ps.school.count_letters_removed', { n: letters }))}</li>` : ''}
    </ul>
    <p><b>${esc(T('ps.school.anonymize_removed_h'))}</b> ${esc(T('ps.school.anonymize_removed'))}</p>
    <p><b>${esc(T('ps.school.anonymize_kept_h'))}</b> ${esc(T('ps.school.anonymize_kept'))}</p>
    <p class="ps-anon-warning">${esc(T('ps.school.anonymize_irreversible'))}</p>
    <div class="modal-close-row btn-row">
      <button type="button" class="md-btn md-btn-text" id="ps-anon-cancel">${T('ps.app.otmena')}</button>
      <button type="button" class="md-btn md-btn-danger" id="ps-anon-ok">${T('ps.school.anonymize')}</button>
    </div>
  `);
  $('#ps-anon-cancel').onclick = openSchoolsModal;
  $('#ps-anon-ok').onclick = async () => {
    const btn = $('#ps-anon-ok');
    btn.disabled = true;
    try { await Schools.anonymize(school.id); } catch (e) { btn.disabled = false; return void Dlg.alert(e.message); }
    psArchiveOpen = true;
    openSchoolsModal();
    rerenderCurrentRoute();
  };
}

let psArchiveOpen = false;
let psTrashOpen = false;

function openSchoolsModal() {
  const list = Schools.list();
  const current = Schools.current();
  const open = Schools.openSchool();
  const rows = Schools.active().slice().reverse().map((school) => schoolRow(school, current)).join('');
  const archived = Schools.archived().slice().reverse();
  // Свёрнут по умолчанию; раскрыт, если открытая сейчас школа — архивная.
  const archiveOpen = psArchiveOpen || Schools.isArchived(current);
  const archiveBlock = archived.length
    ? `<details class="ps-school-archive" id="ps-school-archive"${archiveOpen ? ' open' : ''}>
        <summary>${esc(T('ps.school.archive_section', { n: archived.length }))}</summary>
        <p class="hint">${esc(T('ps.school.archive_hint'))}</p>
        <div class="ps-school-list">${archived.map((school) => schoolRow(school, current)).join('')}</div>
      </details>`
    : '';
  const trashed = Schools.trashed().slice().reverse();
  const trashBlock = trashed.length
    ? `<details class="ps-school-archive" id="ps-school-trash"${psTrashOpen ? ' open' : ''}>
        <summary>${esc(T('ps.school.trash_section', { n: trashed.length }))}</summary>
        <p class="hint">${esc(T('ps.school.trash_hint', { days: Schools.TRASH_DAYS }))}</p>
        <div class="ps-school-list">${trashed.map(trashRow).join('')}</div>
      </details>`
    : '';

  const createBlock = open
    ? `<p class="hint">${esc(T('ps.school.create_blocked', { school: Schools.label(open) }))}</p>`
    : `<div class="inline-form">
        <label>${esc(T('ps.school.new_language'))} <select id="ps-new-school-lang">${schoolLanguageOptions((current && current.language) || 'ru')}</select></label>
        <input type="text" id="ps-new-school-lang-other" placeholder="${esc(T('ps.school.language_other_ph'))}" aria-label="${esc(T('ps.school.language_other_ph'))}">
        <button type="button" class="md-btn md-btn-filled" id="ps-new-school-btn">${T('ps.school.create')}</button>
      </div>`;

  openModal(`
    <h2>${T('ps.school.title')}</h2>
    <p class="hint">${T('ps.school.hint')}</p>
    <div class="ps-school-list">${rows}</div>
    ${archiveBlock}
    ${trashBlock}
    <h3>${T('ps.school.new')}</h3>
    ${createBlock}
    <div class="modal-close-row"><button type="button" class="md-btn md-btn-outlined" id="ps-schools-close">${T('ps.app.zakryt')}</button></div>
  `);

  const box = $('#active-modal');
  $('#ps-schools-close').onclick = closeModal;
  $all('[data-school-open]', box).forEach((btn) => { btn.onclick = () => switchSchool(btn.dataset.schoolOpen); });
  $all('[data-school-complete]', box).forEach((btn) => {
    btn.onclick = async () => {
      const school = list.find((x) => x.id === btn.dataset.schoolComplete);
      if (!(await Dlg.confirm(T('ps.school.complete_confirm', { school: Schools.label(school) })))) return;
      await Schools.complete(school.id);
      openSchoolsModal();
      rerenderCurrentRoute();
    };
  });
  $all('[data-school-reopen]', box).forEach((btn) => {
    btn.onclick = async () => {
      const school = list.find((x) => x.id === btn.dataset.schoolReopen);
      if (!(await Dlg.confirm(T('ps.school.reopen_confirm', { school: Schools.label(school) })))) return;
      try { await Schools.reopen(school.id); } catch (e) { return void Dlg.alert(e.message); }
      openSchoolsModal();
      rerenderCurrentRoute();
    };
  });
  const archiveDetails = $('#ps-school-archive');
  if (archiveDetails) archiveDetails.ontoggle = () => { psArchiveOpen = archiveDetails.open; };
  $all('[data-school-archive]', box).forEach((btn) => {
    btn.onclick = async () => {
      const school = list.find((x) => x.id === btn.dataset.schoolArchive);
      if (!(await Dlg.confirm(T('ps.school.archive_confirm', { school: Schools.label(school) })))) return;
      try { await Schools.archive(school.id); } catch (e) { return void Dlg.alert(e.message); }
      openSchoolsModal();
      rerenderCurrentRoute();
    };
  });
  $all('[data-school-unarchive]', box).forEach((btn) => {
    btn.onclick = async () => {
      const school = list.find((x) => x.id === btn.dataset.schoolUnarchive);
      try { await Schools.unarchive(school.id); } catch (e) { return void Dlg.alert(e.message); }
      openSchoolsModal();
      rerenderCurrentRoute();
    };
  });
  const trashDetails = $('#ps-school-trash');
  if (trashDetails) trashDetails.ontoggle = () => { psTrashOpen = trashDetails.open; };
  $all('[data-school-trash]', box).forEach((btn) => {
    btn.onclick = () => openTrashConfirm(Schools.archived().find((x) => x.id === btn.dataset.schoolTrash));
  });
  $all('[data-school-anonymize]', box).forEach((btn) => {
    btn.onclick = () => openAnonymizeConfirm(Schools.archived().find((x) => x.id === btn.dataset.schoolAnonymize));
  });
  $all('[data-school-restore]', box).forEach((btn) => {
    btn.onclick = async () => {
      try { await Schools.restoreFromTrash(btn.dataset.schoolRestore); } catch (e) { return void Dlg.alert(e.message); }
      psArchiveOpen = true;
      openSchoolsModal();
      rerenderCurrentRoute();
    };
  });
  $all('[data-school-purge]', box).forEach((btn) => {
    btn.onclick = async () => {
      const school = Schools.trashed().find((x) => x.id === btn.dataset.schoolPurge);
      if (!school) return;
      // Ф5: вместе со школой удаляются её выданные письма — назвать их число.
      const letters = await Schools.countLetters(school.id, await Schools.pioneerIndex(school.id)).catch(() => 0);
      const name = Schools.label(school) + ' · ' + school.year;
      const msg = letters ? T('ps.school.purge_confirm_letters', { school: name, n: letters }) : T('ps.school.purge_confirm', { school: name });
      if (!(await Dlg.confirm(msg, { danger: true }))) return;
      try { await Schools.purge(school.id); } catch (e) { return void Dlg.alert(e.message); }
      openSchoolsModal();
      rerenderCurrentRoute();
    };
  });
  $all('[data-school-lang]', box).forEach((sel) => {
    sel.onchange = async () => {
      try { await Schools.setLanguage(sel.dataset.schoolLang, sel.value); } catch (e) { return void Dlg.alert(e.message); }
      renderSchoolSwitch();
    };
  });
  const createBtn = $('#ps-new-school-btn');
  if (createBtn) {
    createBtn.onclick = async () => {
      const other = $('#ps-new-school-lang-other').value.trim();
      const language = other || $('#ps-new-school-lang').value;
      try {
        const school = await Schools.create({ language });
        await switchSchool(school.id);
      } catch (e) { Dlg.alert(e.message); }
    };
  }
}

async function initSchools() {
  await DB.ready();
  // Корзина: школы, пролежавшие TRASH_DAYS, удаляются навсегда при запуске
  // (срок назван в подтверждении удаления). Сбой не мешает работе модуля.
  try {
    const purged = await Schools.purgeExpired();
    if (purged) console.info('pioneer-school: удалено из корзины школ —', purged);
  } catch (error) { console.warn('pioneer-school: очистка корзины не удалась', error); }
  // Аудит 09, R4: копия хаба могла вернуть снимки писем обезличенных школ.
  // Фоном — запуск модуля этого не ждёт.
  Schools.purgeAnonymizedLetters()
    .then((n) => { if (n) console.info('pioneer-school: удалено снимков писем обезличенных школ —', n); })
    .catch((error) => console.warn('pioneer-school: снимки писем обезличенных школ не удалены', error));
  if (typeof CWDirectory !== 'undefined') {
    // Справочник собраний — общий слой; без него карточка честно работает
    // с названием текстом (CWDirectory.ready остаётся false).
    Promise.resolve(CWDirectory.init()).catch((error) => console.warn('pioneer-school: справочник собраний недоступен', error));
  }
  renderSchoolSwitch();
  const select = document.getElementById('ps-school-select');
  if (select) select.onchange = () => switchSchool(select.value);
  const manage = document.getElementById('ps-school-manage');
  if (manage) manage.onclick = openSchoolsModal;
}
