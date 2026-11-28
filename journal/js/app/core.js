/**
 * Журнал — общее ядро экранов (разрезка app.js, 0.9.1).
 *
 * Классические сценарии по порядку: app/core.js → districts.js → visits.js
 * → tasks.js → projects.js → search-archive.js → js/app.js (оркестровка).
 * Один явный общий объект — self.CWJournalApp: каждый файл публикует в нём
 * только то, что зовут другие файлы; всё остальное остаётся приватным в
 * замыкании файла. Состояние экрана живёт в файле своего экрана и наружу
 * отдаётся функциями (isDirectoryReady, setTaskTab, currentEditorVisit,
 * requestSearchFocus/consumeSearchFocus), а не общими переменными.
 * Данные — только через CWJournal (journal/js/data.js); CWDB здесь не
 * используется. Маршрутизатор один — journal/js/route.js.
 */
(function () {
  'use strict';

  var A = self.CWJournalApp = {};

  /* Функции других файлов — позднее связывание через CWJournalApp. */
  function canonicalName() { return A.canonicalName.apply(this, arguments); }
  function renderCircuitsList() { return A.renderCircuitsList.apply(this, arguments); }
  function renderCongregationDetail() { return A.renderCongregationDetail.apply(this, arguments); }
  function renderDistrictDetail() { return A.renderDistrictDetail.apply(this, arguments); }
  function renderProjectDetail() { return A.renderProjectDetail.apply(this, arguments); }
  function renderRoster() { return A.renderRoster.apply(this, arguments); }
  function renderVisitDetail() { return A.renderVisitDetail.apply(this, arguments); }


  var MODULE_ID = 'journal';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function t(key) { return self.CWI18n ? CWI18n.t(key) : key; }
  function esc(s) { return self.CWEscape ? CWEscape.html(s) : String(s == null ? '' : s); }

  /* Разбор маршрута — в journal/js/route.js (чистая функция, покрыта
     тестом). Роутер по-прежнему один: здесь только вызов. */
  function parseHash() { return CWJournalRoute.parse(location.hash); }

  /* ═══ Диалог создания/переименования узла ═════════════════════════════ */

  /**
   * Общий помощник: гарантирует, что cleanup() вызовется РОВНО ОДИН РАЗ,
   * даже если диалог закрылся не через явную кнопку (Escape, клик по
   * backdrop, программный close()) — нативное событие 'close' на <dialog>
   * срабатывает в любом из этих случаев, а явные обработчики кнопок его
   * не вызывают вовсе. Без этого Escape оставлял слушатели/состояние
   * формы висеть до следующего открытия того же диалога, и повторные
   * открытия копили дубли обработчиков (spec-3, п.6).
   *
   * @param {HTMLDialogElement} dlg
   * @param {Function} cleanup — идемпотентна по построению вызывающего кода
   * @returns {Function} снять слушатель 'close' (вызывать из самого cleanup,
   *   чтобы не держать один и тот же listener между открытиями)
   */
  function bindDialogCleanup(dlg, cleanup) {
    var done = false;
    function guarded() {
      if (done) return;
      done = true;
      cleanup();
    }
    dlg.addEventListener('close', guarded);
    return function () { dlg.removeEventListener('close', guarded); };
  }

  /* ═══ Общий примитив .md-menu: один открыт одновременно, Esc/клик-мимо ═
   * Полироль (C): `aria-expanded` кнопки-переключателя (#moreBtn и все
   * .j-row__chevronbtn) синхронизирован с видимостью её панели — раньше
   * атрибута не было вовсе. Разметка одна и та же во всех местах вызова
   * (`.md-menu` = кнопка + `.md-menu__panel` соседями), поэтому кнопка
   * панели находится как previousElementSibling, без нового состояния. */
  function toggleBtnFor(panel) {
    var prev = panel.previousElementSibling;
    return prev && (prev.id === 'moreBtn' || prev.id === 'schedulePlannerBtn' || prev.classList.contains('j-row__chevronbtn')) ? prev : null;
  }
  function closeAllMenus(exceptPanel) {
    $all('.md-menu__panel').forEach(function (p) {
      if (p !== exceptPanel && !p.hidden) {
        p.hidden = true;
        var b = toggleBtnFor(p);
        if (b) b.setAttribute('aria-expanded', 'false');
      }
    });
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('.md-menu')) return;
    closeAllMenus(null);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeAllMenus(null);
  });
  /** JF-4: полоса вкладок шире экрана телефона прокручивается сама по себе,
   *  но выбранная вкладка (в том числе пришедшая по ссылке) должна быть в
   *  поле зрения. Только горизонтальная прокрутка самой полосы — страница не
   *  двигается. Скрытая полоса (нулевые размеры) пропускается. */
  function revealActiveTab(bar) {
    if (!bar) return;
    var run = function () {
      var b = bar.querySelector('.active');
      if (!b || !bar.clientWidth) return;
      var br = bar.getBoundingClientRect(), r = b.getBoundingClientRect();
      if (r.left < br.left) bar.scrollLeft += r.left - br.left - 8;
      else if (r.right > br.right) bar.scrollLeft += r.right - br.right + 8;
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run); else run();
  }

  function wireMenuToggle(btn, panel) {
    if (!btn.hasAttribute('aria-expanded')) btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = panel.hidden;
      // Ф4: общий «⋮» модуля — версия и «Копия модуля» (shared/nav.js)
      // дописываются в конец панели при открытии, когда пункты экрана уже
      // расставлены и подписаны обработчиками.
      if (willOpen && panel.id === 'moreMenuPanel' && window.CWNav) window.CWNav.appendModuleItems(panel);
      closeAllMenus(panel);
      panel.hidden = !willOpen;
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
  }

  /* ═══ Иконки строк дерева (те же контуры, что в J1) ═══════════════════ */
  var ICON = {
    circuit: '<path d="M9 3 3 5v16l6-2 6 2 6-2V3l-6 2z"/><path d="M9 3v16M15 5v16"/>',
    congregation: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    group: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M17 11a3 3 0 1 0-2-5.2M18 20a5 5 0 0 0-2-4"/>',
    pregroup: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M17 11a3 3 0 1 0-2-5.2M18 20a5 5 0 0 0-2-4"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    dots: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
    visit: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/>',
    archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.8-1.2"/>',
  };
  function svg(paths, attrs) {
    return '<svg viewBox="0 0 24 24" ' + (attrs || 'width="17" height="17"')
      + ' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }

  function errorMessage(err) {
    var known = {
      'journal-vault-locked': 'j.prot.err.locked',
      'journal-vault-unlock-failed': 'j.prot.err.wrong',
      'journal-vault-weak-passphrase': 'j.prot.err.weak',
      'journal-vault-changed': 'j.prot.err.changed',
      'journal-vault-exists': 'j.prot.err.changed',
      'journal-vault-missing': 'j.prot.err.broken',
      'journal-vault-invalid': 'j.prot.err.broken',
      'journal-vault-unsupported': 'j.prot.err.broken',
      'journal-vault-off': 'j.prot.err.state',
      'journal-protected-conflict': 'j.prot.err.conflict',
      'journal-protected-plaintext': 'j.prot.err.state',
      'journal-protect-unsupported': 'j.prot.err.state',
      'journal-protect-already': 'j.prot.err.state',
      'journal-protect-not-protected': 'j.prot.err.state',
      'journal-meta-reserved': 'j.prot.err.state',
      'journal-sec-auth-failed': 'j.prot.err.unreadable',
      'journal-sec-malformed': 'j.prot.err.unreadable',
      'journal-sec-unsupported-version': 'j.prot.err.unreadable',
      'journal-sec-unsupported-alg': 'j.prot.err.unreadable',
      'journal-crypto-unavailable': 'j.prot.err.unavailable',
      'journal-node-has-children': 'j.error.has_children',
      'journal-node-has-entries': 'j.error.has_entries',
      'journal-node-has-links': 'j.error.has_links',
      'journal-node-has-visits': 'j.error.node_has_visits',
      'journal-node-has-visit-records': 'j.error.node_has_visits',
      'journal-undo-exists': 'j.error.undo_failed',
      'journal-undo-parent-gone': 'j.error.undo_failed',
      'journal-undo-invalid': 'j.error.undo_failed',
      'journal-node-has-other-entries': 'j.error.node_has_other',
      'journal-node-has-foreign-links': 'j.error.node_foreign_links',
      'journal-node-changed': 'j.error.node_changed',
      'journal-node-convert-kind': 'j.error.convert_kind',
      'journal-node-community-taken': 'j.error.convert_card_taken',
      'journal-node-has-notes': 'j.error.has_notes',
      'journal-node-relocate-parent': 'j.error.relocate_parent',
      'journal-node-relocate-kind': 'j.error.relocate_parent',
      'journal-node-relocate-same': 'j.error.relocate_same',
      'journal-node-archived': 'j.error.relocate_archived',
      'journal-invalid-hierarchy': 'j.error.invalid_hierarchy',
      'journal-immutable-kind': 'j.error.immutable_kind',
      'journal-immutable-parent': 'j.error.immutable_parent',
      'journal-node-use-lifecycle': 'j.error.node_lifecycle',
      'journal-node-invalid-transition': 'j.error.node_transition',
      'journal-node-not-found': 'j.error.node_not_found',
      'journal-visit-invalid-dates': 'j.error.visit_dates',
      'journal-visit-invalid-parent': 'j.error.visit_parent',
      'journal-visit-immutable': 'j.error.visit_immutable',
      'journal-visit-invalid-transition': 'j.error.visit_transition',
      'journal-visit-has-entries': 'j.error.visit_has_entries',
      'journal-visit-has-links': 'j.error.visit_has_links',
      'journal-visit-not-found': 'j.error.visit_not_found',
      'journal-visit-use-facade': 'j.error.visit_use_facade',
      'journal-visit-record-use-facade': 'j.error.visit_record_use_facade',
      'journal-visit-record-empty': 'j.error.visit_record_empty',
      'journal-visit-record-invalid-type': 'j.error.visit_record_type',
      'journal-visit-record-invalid-format': 'j.error.visit_record_format',
      'journal-visit-record-immutable': 'j.error.visit_record_immutable',
      'journal-visit-record-invalid-transition': 'j.error.visit_record_transition',
      'journal-visit-record-has-links': 'j.error.visit_record_has_links',
      'journal-visit-record-not-found': 'j.error.visit_record_not_found',
      'journal-visit-readonly': 'j.error.visit_readonly',
      'journal-district-note-empty': 'j.error.district_note_empty',
      'journal-district-note-invalid-type': 'j.error.district_note_type',
      'journal-district-note-immutable': 'j.error.district_note_type',
      'journal-district-note-not-found': 'j.error.district_note_not_found',
      'journal-district-note-has-links': 'j.error.district_note_has_links',
      'journal-district-note-readonly': 'j.error.district_note_readonly',
      'journal-cong-note-empty': 'j.error.district_note_empty',
      'journal-cong-note-invalid-type': 'j.error.cong_note_type',
      'journal-cong-note-immutable': 'j.error.cong_note_type',
      'journal-cong-note-not-found': 'j.error.district_note_not_found',
      'journal-cong-note-has-links': 'j.error.district_note_has_links',
      'journal-cong-note-readonly': 'j.error.cong_note_readonly',
      'journal-planner-use-facade': 'j.error.planner_use_facade',
      'journal-planner-invalid-id': 'j.error.planner_invalid_id',
      'journal-planner-changed': 'j.error.planner_changed',
      'journal-docs-protected': 'j.pdoc.err.protected',
      'journal-docs-unavailable': 'j.pdoc.err.unavailable',
      'journal-docs-invalid': 'j.pdoc.err.unavailable',
      'journal-docs-invalid-reason': 'j.pdoc.err.unavailable',
      'journal-docs-print-blocked': 'j.pdoc.err.print_blocked',
      'journal-docs-archive-failed': 'j.pdoc.err.archive_failed',
      'journal-docs-changed': 'j.pdoc.err.changed',
      'journal-protect-has-documents': 'j.prot.err.has_documents',
      'journal-protect-docs-unknown': 'j.prot.err.docs_unknown',
      'journal-visit-has-carry': 'j.error.visit_has_carry',
      'journal-task-use-facade': 'j.error.task_use_facade',
      'journal-task-not-found': 'j.error.task_not_found',
      'journal-task-invalid-node': 'j.task.scope_required',
      'journal-task-invalid-due': 'j.error.task_due',
      'journal-task-immutable': 'j.error.task_immutable',
      'journal-task-invalid-transition': 'j.error.visit_record_transition',
      'journal-task-has-links': 'j.error.visit_record_has_links',
      'journal-carry-use-facade': 'j.error.carry_use_facade',
      'journal-carry-has-history': 'j.error.carry_has_history',
      'journal-carry-not-eligible': 'j.error.carry_not_eligible',
      'journal-carry-already-open': 'j.error.carry_state',
      'journal-carry-not-open': 'j.error.carry_state',
      'journal-carry-foreign-visit': 'j.error.carry_foreign',
      'journal-carry-not-incoming': 'j.error.carry_foreign',
      'journal-carry-invalid-action': 'j.error.carry_state',
      'journal-entry-not-found': 'j.error.visit_record_not_found',
      'journal-project-use-facade': 'j.error.project_use_facade',
      'journal-project-not-found': 'j.error.project_not_found',
      'journal-project-empty-title': 'j.error.project_title',
      'journal-project-invalid-body': 'j.error.project_invalid',
      'journal-project-invalid-circuit': 'j.error.project_invalid',
      'journal-project-immutable': 'j.error.project_invalid',
      'journal-project-use-lifecycle': 'j.error.project_invalid',
      'journal-project-invalid-transition': 'j.error.project_transition',
      'journal-project-readonly': 'j.error.project_readonly',
      'journal-project-has-links': 'j.error.project_has_links',
      'journal-project-invalid-target': 'j.error.link_invalid',
      'journal-link-invalid-urn': 'j.error.link_invalid',
      'journal-link-invalid-rel': 'j.error.link_invalid',
      'journal-link-self': 'j.error.link_invalid',
      'journal-link-missing-endpoint': 'j.error.link_missing',
      'journal-link-cross-circuit': 'j.error.link_cross_circuit',
      'journal-link-archived-endpoint': 'j.error.link_archived',
    };
    var key = known[err && err.message];
    return key ? t(key) : (err && err.message) || String(err);
  }

  function refreshCurrentView() {
    var state = parseHash();
    if (state.route === 'roster') { renderRoster(); return; } // R1: название/номер из справочника
    if (state.route !== 'districts') return;
    if (state.projectId) renderProjectDetail(state.circuitId, state.projectId);
    else if (state.visitId) renderVisitDetail(state.circuitId, state.congregationId, state.visitId);
    else if (state.congregationId) renderCongregationDetail(state.circuitId, state.congregationId);
    else if (state.circuitId) renderDistrictDetail(state.circuitId);
    else renderCircuitsList();
  }

  /* ═══ Экран одного собрания (J3b) ═══════════════════════════════════════
   * CWDirectory владеет ИДЕНТИЧНОСТЬЮ (название/номер/адрес/контакт);
   * Журнал владеет расписанием и локальным label. Граница из
   * shared/directory.js — здесь эта граница только отображается, узел
   * данных CWDirectory.communities Журнал напрямую не трогает (см.
   * journal/AGENTS.md и J3b spec). */

  var directoryReady = false; // становится true только когда CWDirectory реально прочитан (см. DOMContentLoaded)
  function isDirectoryReady() { return directoryReady; }
  function setDirectoryReady(v) { directoryReady = !!v; }

  /* ═══ Даты и подписи посещения (производные, не хранятся) ══════════════ */
  function uiLang() { return self.CWI18n ? CWI18n.getLang() : 'ru'; }
  function capitalize(s) { return s ? s.charAt(0).toLocaleUpperCase(uiLang()) + s.slice(1) : s; }
  function isoToDate(iso) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  /** «весна 2028» — сезон по месяцу начала посещения. */
  function seasonLabel(dateFrom) {
    var m = +dateFrom.slice(5, 7);
    var key = m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn';
    return t('j.season.' + key) + ' ' + dateFrom.slice(0, 4);
  }
  /** «9–14 апреля 2028» (withYear) / «9–14 апреля». Хвост «г.»/«р.» у
   *  славянских локалей убирается — в эталоне его нет. */
  function formatRange(from, to, withYear) {
    var opts = { day: 'numeric', month: 'long', timeZone: 'UTC' };
    if (withYear) opts.year = 'numeric';
    var text;
    try {
      var fmt = new Intl.DateTimeFormat(uiLang(), opts);
      text = fmt.formatRange ? fmt.formatRange(isoToDate(from), isoToDate(to)) : fmt.format(isoToDate(from)) + ' – ' + fmt.format(isoToDate(to));
    } catch (_) { text = from + ' – ' + to; }
    return text.replace(/\s(г|р)\.$/, '');
  }
  function visitStatusView(visit) {
    if (visit.status === 'archived') {
      return { label: t('j.badge.archive'), html: '<span class="j-tag">' + svg(ICON.archive, 'width="12" height="12"') + '<span>' + esc(t('j.badge.archive')) + '</span></span>' };
    }
    var key, cls;
    if (visit.status === 'completed') { key = 'j.visit.status.completed'; cls = 'md-status-success'; }
    else if (todayIso() < visit.dateFrom) { key = 'j.visit.status.planned'; cls = 'md-status-important'; }
    /* Дата окончания прошла, а посещение не закрыто: «идёт» было бы ложью навсегда. */
    else if (visit.dateTo && todayIso() > visit.dateTo) { key = 'j.visit.status.unclosed'; cls = 'md-status-important'; }
    else { key = 'j.visit.status.open'; cls = 'md-status-success'; }
    return { label: t(key), html: '<span class="md-status ' + cls + '">' + esc(t(key)) + '</span>' };
  }

  function ddmm(iso) { return iso.slice(8, 10) + '.' + iso.slice(5, 7); }

  /** Вне экрана открытого района у #moreBtn нет пунктов экрана: панель
   *  очищается, обработчики снимаются, подпись возвращается к общей «Ещё».
   *  С Ф4 кнопка не декоративная — в ней общие пункты модуля (версия,
   *  «Копия модуля»), см. wireMenuToggle. Вызывается из applyRoute(). */
  function resetMoreMenu() {
    var btn = $('#moreBtn');
    var panel = $('#moreMenuPanel');
    var cloned = false;
    if (!panel.hidden || panel.innerHTML) {
      panel.hidden = true;
      panel.innerHTML = '';
      var freshBtn = btn.cloneNode(true);
      btn.parentNode.replaceChild(freshBtn, btn);
      cloned = true;
    }
    btn = $('#moreBtn');
    btn.setAttribute('data-i18n-aria-label', 'j.action.more');
    btn.setAttribute('aria-label', t('j.action.more'));
    btn.setAttribute('aria-expanded', 'false');
    // Клон снял все обработчики (и флаг скопировал) — проводим заново.
    if (cloned || !btn.dataset.cwModuleMenu) { btn.dataset.cwModuleMenu = '1'; wireMenuToggle(btn, panel); }
  }

  function resolveCommunity(id) { return isDirectoryReady() && id ? CWDirectory.get(id) : null; }
  function labelVisit(v) { return v && v.dateFrom ? seasonLabel(v.dateFrom) : ''; }
  function nodeName(n) { return n.kind === 'congregation' ? canonicalName(n) : n.label; }
  /* «Хозяин» страницы и посещений: собрание или самостоятельная группа
     (группа/предгруппа прямо под районом, 0.25.0). Вложенная группа своей
     страницы не имеет — её посещения живут на странице собрания. */
  function isHostNode(n) { return !!n && (n.kind === 'congregation' || CWJournal.nodes.isStandalone(n)); }

  /** Куда ведёт результат — только существующие маршруты. Узла больше нет
   *  (устаревшая ссылка) — ближайший безопасный экран, а не ошибка. */
  function destFor(kind, row, chain, visit) {
    if (kind === 'project') return row.circuitId ? CWJournalRoute.build.project(row.circuitId, row.id) : '#districts';
    var node = chain.length ? chain[chain.length - 1] : null;
    if (kind === 'node') node = row;
    if (!node) return '#districts';
    var cong = isHostNode(node) ? node
      : chain.filter(isHostNode)[0] || null;
    var circuitId = node.circuitId;
    if (!circuitId) return '#districts';
    if (kind === 'task' && !visit) return '#tasks';
    if (kind === 'visit' || kind === 'record' || kind === 'task') {
      var v = kind === 'visit' ? row : visit;
      if (!cong) return CWJournalRoute.build.circuit(circuitId);
      if (v && isHostNode(node)) return CWJournalRoute.build.visit(circuitId, node.id, v.id);
      return CWJournalRoute.build.visits(circuitId, cong.id);
    }
    if (node.kind === 'circuit') return kind === 'entry' ? CWJournalRoute.build.circuitTab(node.id, 'entries') : CWJournalRoute.build.circuit(node.id);
    if (kind === 'entry' && node.kind === 'congregation') return CWJournalRoute.build.congEntries(circuitId, node.id);
    if (cong) return CWJournalRoute.build.congregation(circuitId, cong.id);
    return CWJournalRoute.build.circuit(circuitId);
  }

  /* J8: защищённая строка без текста в этой копии (заблокировано или не
     читается) показывается подписью, а не пустотой. Текст — только из
     копии, которую отдал CWJournal; сами экраны ничего не расшифровывают. */
  function isLockedRow(r) { return !!(r && CWJournal.protection.isLocked(r)); }
  function isProtectedRow(r) { return !!(r && CWJournal.protection.isProtected(r)); }
  function lockedLabel(r) { return t(CWJournal.protection.isUnreadable(r) ? 'j.prot.unreadable' : 'j.locked.title'); }
  function textOr(r, field) { return isLockedRow(r) ? lockedLabel(r) : String((r && r[field]) || ''); }
  function lockMark(r) {
    if (!isProtectedRow(r)) return '';
    return '<span class="j-lockmark" role="img" aria-label="' + esc(t('j.locked.title')) + '" title="' + esc(t('j.locked.title')) + '">'
      + svg(ICON.lock, 'width="12" height="12"') + '</span>';
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }

  /* ═══ Общий диалог и «Отменить» (аудит 09 U5, вариант А) ═══════════════
   * Системных alert/confirm в Журнале нет: сообщение — CWDialog.alert,
   * необратимое — CWDialog.confirm, обратимое удаление — сразу и полоса
   * «Удалено · Отменить» (10 с). Текст полосы без названия записи: у
   * защищённой записи название — открытый текст, а полоса живёт вне
   * PLAIN_CONTAINERS. */
  function notify(message) { return self.CWDialog ? CWDialog.alert(message) : Promise.resolve(); }
  function askConfirm(message, opts) { return self.CWDialog ? CWDialog.confirm(message, opts) : Promise.resolve(false); }
  function undoToast(messageKey, run) {
    if (!self.CWDialog) return;
    CWDialog.toast(t(messageKey), {
      actionLabel: t('dialog.undo'),
      onAction: function () {
        Promise.resolve().then(run).catch(function (err) { notify(errorMessage(err)); });
      },
    });
  }
  /** Удалить запись сразу; «Отменить» возвращает ту же строку. Отказ слоя
   *  данных — исключение до полосы. onRestored — куда вернуть экран. */
  async function removeWithUndo(id, remove, onRestored) {
    var snap = await CWJournal.undo.take(id);
    await remove(id);
    if (!snap) return;
    undoToast('j.undo.deleted', async function () {
      await CWJournal.undo.restoreEntry(snap);
      if (onRestored) onRestored(snap); else refreshCurrentView();
    });
  }

  /* Публикация для других файлов Журнала. */
  A.$ = $;
  A.$all = $all;
  A.ICON = ICON;
  A.MODULE_ID = MODULE_ID;
  A.bindDialogCleanup = bindDialogCleanup;
  A.capitalize = capitalize;
  A.ddmm = ddmm;
  A.destFor = destFor;
  A.el = el;
  A.errorMessage = errorMessage;
  A.notify = notify;
  A.askConfirm = askConfirm;
  A.undoToast = undoToast;
  A.removeWithUndo = removeWithUndo;
  A.esc = esc;
  A.formatRange = formatRange;
  A.isDirectoryReady = isDirectoryReady;
  A.isLockedRow = isLockedRow;
  A.isProtectedRow = isProtectedRow;
  A.lockMark = lockMark;
  A.lockedLabel = lockedLabel;
  A.textOr = textOr;
  A.labelVisit = labelVisit;
  A.nodeName = nodeName;
  A.parseHash = parseHash;
  A.refreshCurrentView = refreshCurrentView;
  A.resetMoreMenu = resetMoreMenu;
  A.resolveCommunity = resolveCommunity;
  A.revealActiveTab = revealActiveTab;
  A.seasonLabel = seasonLabel;
  A.setDirectoryReady = setDirectoryReady;
  A.svg = svg;
  A.t = t;
  A.todayIso = todayIso;
  A.isHostNode = isHostNode;
  A.uiLang = uiLang;
  A.visitStatusView = visitStatusView;
  A.wireMenuToggle = wireMenuToggle;
})();
