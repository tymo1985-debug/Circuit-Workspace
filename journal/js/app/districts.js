/** Журнал — районы и собрания: списки, карточки, справочник, расписание, меню. */
(function () {
  'use strict';

  var A = self.CWJournalApp;

  /* Подпись под названием узла: «Первое посещение не проводилось» только если посещений
     правда нет; иначе — статус последнего (byNode: новые сверху). Раньше строка стояла
     у каждого собрания постоянным текстом. */
  async function visitMetaText(node) {
    var list = [];
    try { list = await CWJournal.visits.byNode(node.id); } catch (_) { list = []; }
    return list.length ? A.visitStatusView(list[0]).label : t('j.state.no_visit_yet');
  }
  async function visitMetaMap(nodes) {
    var map = {};
    await Promise.all(nodes.map(async function (n) { map[n.id] = await visitMetaText(n); }));
    return map;
  }

  /* Общие константы других файлов (объекты неизменяемы по смыслу). */
  var ICON = A.ICON;

  /* Функции других файлов — позднее связывание через CWJournalApp. */
  function $() { return A.$.apply(this, arguments); }
  function $all() { return A.$all.apply(this, arguments); }
  function bindDialogCleanup() { return A.bindDialogCleanup.apply(this, arguments); }
  function el() { return A.el.apply(this, arguments); }
  function errorMessage() { return A.errorMessage.apply(this, arguments); }
  function notify() { return A.notify.apply(this, arguments); }
  function askConfirm() { return A.askConfirm.apply(this, arguments); }
  function removeWithUndo() { return A.removeWithUndo.apply(this, arguments); }
  function esc() { return A.esc.apply(this, arguments); }
  function isDirectoryReady() { return A.isDirectoryReady.apply(this, arguments); }
  function isHostNode() { return A.isHostNode.apply(this, arguments); }
  function nodeName() { return A.nodeName.apply(this, arguments); }
  function isLockedRow() { return A.isLockedRow.apply(this, arguments); }
  function isProtectedRow() { return A.isProtectedRow.apply(this, arguments); }
  function lockMark() { return A.lockMark.apply(this, arguments); }
  function renderDistrictArchive() { return A.renderDistrictArchive.apply(this, arguments); }
  function renderDistrictTasks() { return A.renderDistrictTasks.apply(this, arguments); }
  function requestUnlock() { return A.requestUnlock.apply(this, arguments); }
  function textOr() { return A.textOr.apply(this, arguments); }
  function toggleProtection() { return A.toggleProtection.apply(this, arguments); }
  function openTaskDialog() { return A.openTaskDialog.apply(this, arguments); }
  function openVisitDialog() { return A.openVisitDialog.apply(this, arguments); }
  function parseHash() { return A.parseHash.apply(this, arguments); }
  function refreshCurrentView() { return A.refreshCurrentView.apply(this, arguments); }
  function renderCongregationArchive() { return A.renderCongregationArchive.apply(this, arguments); }
  function renderCongregationProjects() { return A.renderCongregationProjects.apply(this, arguments); }
  function renderCongregationTasks() { return A.renderCongregationTasks.apply(this, arguments); }
  function renderCongregationVisits() { return A.renderCongregationVisits.apply(this, arguments); }
  function renderDistrictProjects() { return A.renderDistrictProjects.apply(this, arguments); }
  function svg() { return A.svg.apply(this, arguments); }
  function t() { return A.t.apply(this, arguments); }
  function todayIso() { return A.todayIso.apply(this, arguments); }
  function uiLang() { return A.uiLang.apply(this, arguments); }
  function wireMenuToggle() { return A.wireMenuToggle.apply(this, arguments); }
  function renderNodeOverview() { return A.renderNodeOverview.apply(this, arguments); }
  function revealActiveTab() { return A.revealActiveTab.apply(this, arguments); }


  function openNodeDialog(opts) {
    var dlg = $('#nodeDialog');
    var input = $('#nodeDialogLabel');
    $('#nodeDialogTitle').textContent = opts.title;
    input.value = opts.initialValue || '';
    dlg.showModal();
    input.focus();
    input.select();

    var unbindClose;
    function onSubmit(e) {
      e.preventDefault();
      var value = input.value.trim();
      if (!value) { input.focus(); return; }
      cleanup();
      dlg.close();
      opts.onSave(value);
    }
    function onCancel() { cleanup(); dlg.close(); }
    function cleanup() {
      form.removeEventListener('submit', onSubmit);
      $('#nodeDialogCancel').removeEventListener('click', onCancel);
      if (unbindClose) unbindClose();
    }
    var form = $('#nodeDialogForm');
    form.addEventListener('submit', onSubmit);
    $('#nodeDialogCancel').addEventListener('click', onCancel);
    unbindClose = bindDialogCleanup(dlg, cleanup);
  }

  /* ═══ Список районов ═══════════════════════════════════════════════════ */
  async function renderCircuitsList() {
    var body = $('#circuitsListBody');
    var all = (await CWJournal.nodes.byParent(CWJournal.ROOT_PARENT)).filter(function (n) { return n.kind === 'circuit'; });
    var active = CWJournal.sortNodes(all.filter(function (n) { return n.status !== 'archived'; }));
    var archived = CWJournal.sortNodes(all.filter(function (n) { return n.status === 'archived'; }));
    var ordered = active.concat(archived);

    if (!ordered.length) {
      body.innerHTML =
        '<div class="md-emptystate">' +
        '<div class="md-emptystate__icon" aria-hidden="true">' + svg(ICON.circuit, 'width="32" height="32"') + '</div>' +
        '<p class="md-emptystate__title">' + esc(t('j.empty.circuits_title')) + '</p>' +
        '<p class="md-emptystate__text">' + esc(t('j.empty.circuits_text')) + '</p>' +
        '<button type="button" class="md-btn md-btn-filled" id="emptyCreateCircuit">' + esc(t('j.fab.new_circuit')) + '</button>' +
        '</div>';
      $('#emptyCreateCircuit').addEventListener('click', function () { runAction('new-circuit'); });
      return;
    }

    body.innerHTML = '<div class="j-sec" id="circuitsSec"></div>';
    var sec = $('#circuitsSec');
    ordered.forEach(function (node, i) {
      var row = document.createElement('div');
      row.className = 'j-row j-row--link';
      row.dataset.nodeId = node.id;
      var archivedRow = node.status === 'archived';
      row.innerHTML =
        '<div class="j-row__ico">' + svg(ICON.circuit) + '</div>' +
        '<div class="j-row__body">' +
        '<p class="j-row__title">' + (archivedRow ? '<span class="u-muted">' + esc(node.label) + '</span>' : esc(node.label)) + '</p>' +
        '<p class="j-row__meta">' + (archivedRow ? esc(t('j.badge.archive')) : '') + '</p>' +
        '</div>' +
        '<div class="j-row__end">' + rowMenuMarkup('circuit', node, i, ordered.length) + '</div>';
      row.querySelector('.j-row__body').addEventListener('click', function () {
        location.hash = '#districts/' + encodeURIComponent(node.id);
      });
      sec.appendChild(row);
      wireRowMenu(row, node);
    });
  }

  /* Меню действий строки — теперь единственный видимый элемент справа это
     обычный шеврон (как в эталоне 02-district-m.jpg); все действия, включая
     порядок, лежат в его выпадающем меню, а не постоянными кнопками рядом. */
  function rowMenuMarkup(kind, node, index, siblingCount) {
    var items = '';
    if (index > 0) {
      items += '<button type="button" class="md-menu__item" role="menuitem" data-action="move-up">' + esc(t('j.action.move_up')) + '</button>';
    }
    if (index < siblingCount - 1) {
      items += '<button type="button" class="md-menu__item" role="menuitem" data-action="move-down">' + esc(t('j.action.move_down')) + '</button>';
    }
    items += '<button type="button" class="md-menu__item" role="menuitem" data-action="rename">' + esc(t('j.action.rename')) + '</button>';
    if (kind === 'congregation') {
      items += '<button type="button" class="md-menu__item" role="menuitem" data-action="add-group">' + esc(t('j.action.add_group')) + '</button>'
        + '<button type="button" class="md-menu__item" role="menuitem" data-action="add-pregroup">' + esc(t('j.action.add_pregroup')) + '</button>';
    }
    if (kind === 'congregation' || kind === 'group' || kind === 'pregroup') {
      items += '<button type="button" class="md-menu__item" role="menuitem" data-action="relocate">' + esc(t('j.action.relocate')) + '</button>';
    }
    if (kind === 'group' || kind === 'pregroup') {
      items += '<button type="button" class="md-menu__item" role="menuitem" data-action="link-directory">' + esc(t('j.identity.link_action')) + '</button>';
    }
    var archiveLabel = node.status === 'archived' ? t('j.action.unarchive') : t('j.action.archive');
    items += '<button type="button" class="md-menu__item" role="menuitem" data-action="toggle-archive">' + esc(archiveLabel) + '</button>'
      + '<button type="button" class="md-menu__item" role="menuitem" data-action="delete">' + esc(t('j.action.delete')) + '</button>';
    return (
      '<div class="md-menu">' +
      '<button type="button" class="j-row__chevronbtn" aria-label="' + esc(t('j.action.row_menu')) + '" aria-expanded="false">' + svg(ICON.chevron, 'width="18" height="18"') + '</button>' +
      '<div class="md-menu__panel" role="menu" hidden>' + items + '</div>' +
      '</div>'
    );
  }

  function wireRowMenu(row, node) {
    var menuBtn = row.querySelector('.md-menu > .j-row__chevronbtn');
    var panel = row.querySelector('.md-menu__panel');
    wireMenuToggle(menuBtn, panel);
    row.querySelectorAll('.md-menu__item').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        panel.hidden = true;
        handleRowAction(el.dataset.action, node);
      });
    });
  }

  /* ═══ Вид и место узла (0.30.0, решение Алекса 22.10.2026) ════════════
   * Один диалог вместо «Преобразовать в самостоятельную группу»: собрание ↔
   * группа ↔ предгруппа, самостоятельная ↔ при собрании (того же района).
   * Каждое изменение выбора — CWJournal.nodes.inspectRelocate (только
   * чтение): что останется, что мешает. «Скачать копию и изменить» — сначала
   * файл JSON (сырые строки узла, как перед удалением), потом
   * nodes.relocate с подписью проверки (expect). Обратно — тем же пунктом. */
  var RELOCATE_OPTIONS = [
    { key: 'congregation', kind: 'congregation', nested: false },
    { key: 'group_alone', kind: 'group', nested: false },
    { key: 'group_in', kind: 'group', nested: true },
    { key: 'pregroup_alone', kind: 'pregroup', nested: false },
    { key: 'pregroup_in', kind: 'pregroup', nested: true },
  ];
  /* Помехи — своими словами диалога (общий errorMessage говорит об удалении). */
  var RELOCATE_MSG = {
    'journal-node-has-children': 'j.error.relocate_children',
    'journal-node-has-notes': 'j.error.has_notes',
    'journal-node-relocate-parent': 'j.error.relocate_parent',
    'journal-node-relocate-kind': 'j.error.relocate_parent',
    'journal-node-relocate-same': 'j.error.relocate_same',
    'journal-node-archived': 'j.error.relocate_archived',
    'journal-node-community-taken': 'j.error.convert_card_taken',
  };
  var relocateUi = { node: null, plan: null, seq: 0, bound: false, busy: false };
  function relocateCurrentKey(node) {
    var nested = node.parentId !== node.circuitId;
    return node.kind === 'congregation' ? 'congregation' : node.kind + (nested ? '_in' : '_alone');
  }
  function relocateTarget() {
    var picked = document.querySelector('#relocateOptions input[name="relocateKind"]:checked');
    if (!picked) return null;
    var opt = RELOCATE_OPTIONS.filter(function (o) { return o.key === picked.value; })[0];
    var node = relocateUi.node;
    return { kind: opt.kind, parentId: opt.nested ? $('#relocateParent').value : node.circuitId, nested: opt.nested };
  }
  function relocateLine(ok, text) {
    var p = el('p', 'j-relocate__line ' + (ok ? 'j-relocate__line--ok' : 'j-relocate__line--warn'));
    p.innerHTML = svg(ok ? '<path d="m5 12 5 5L20 7"/>' : '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>', 'width="16" height="16"');
    p.appendChild(document.createTextNode(text));
    return p;
  }
  async function refreshRelocateCheck() {
    var gen = ++relocateUi.seq;
    var target = relocateTarget();
    var box = $('#relocateCheck');
    var apply = $('#relocateApply');
    $('#relocateParentField').hidden = !(target && target.nested);
    relocateUi.plan = null;
    apply.disabled = true;
    if (!target) { box.replaceChildren(el('p', 'j-sec__hint', t('j.relocate.pick'))); return; }
    if (target.nested && !target.parentId) { box.replaceChildren(el('p', 'j-sec__hint', t('j.relocate.no_parent'))); return; }
    var plan;
    try { plan = await CWJournal.nodes.inspectRelocate(relocateUi.node.id, target); }
    catch (err) { if (gen === relocateUi.seq) box.replaceChildren(relocateLine(false, errorMessage(err))); return; }
    if (gen !== relocateUi.seq) return;
    var f = document.createDocumentFragment();
    var c = plan.counts;
    f.appendChild(relocateLine(true, t('j.relocate.keep_visits').replace('%d', String(c.visits))));
    f.appendChild(relocateLine(true, t('j.relocate.keep_entries').replace('%d', String(c.records + c.tasks + c.notes))));
    f.appendChild(relocateLine(true, t('j.relocate.keep_carry').replace('%d', String(c.carry))));
    if (c.links) f.appendChild(relocateLine(true, t('j.relocate.keep_links').replace('%d', String(c.links))));
    if (plan.community === 'free') f.appendChild(relocateLine(true, t('j.relocate.card_free')));
    plan.blockers.forEach(function (code) { f.appendChild(relocateLine(false, t(RELOCATE_MSG[code] || '') || errorMessage(new Error(code)))); });
    box.replaceChildren(f);
    relocateUi.plan = plan.blockers.length ? null : plan;
    apply.disabled = !relocateUi.plan;
  }
  function downloadRelocateCopy(plan) {
    downloadNodeExport({ node: plan.node, entries: plan.entries, links: plan.links });
  }
  async function applyRelocate() {
    var plan = relocateUi.plan;
    if (!plan || relocateUi.busy) return;
    relocateUi.busy = true;
    var errEl = $('#relocateError');
    errEl.hidden = true;
    try {
      downloadRelocateCopy(plan);
      await CWJournal.nodes.relocate(plan.node.id, plan.target, { expect: plan.signature });
    } catch (err) {
      relocateUi.busy = false;
      errEl.textContent = errorMessage(err);
      errEl.hidden = false;
      refreshRelocateCheck();
      return;
    }
    relocateUi.busy = false;
    $('#relocateDialog').close();
    // Узел стал вложенной группой — своей страницы у него нет: открыть
    // собрание-родителя. Иначе — перерисовать текущий экран.
    var st = parseHash();
    if (st.congregationId === plan.node.id && plan.nested) location.hash = CWJournalRoute.build.congregation(plan.node.circuitId, plan.target.parentId);
    else refreshCurrentView();
  }
  async function openRelocateDialog(node) {
    var dlg = $('#relocateDialog');
    relocateUi.node = node;
    relocateUi.plan = null;
    relocateUi.busy = false;
    $('#relocateError').hidden = true;
    var current = relocateCurrentKey(node);
    $('#relocateNode').textContent = nodeName(node) + ' · ' + t('j.relocate.current').replace('%s', t('j.relocate.opt.' + current));
    var congs = (await CWJournal.nodes.byCircuit(node.circuitId)).filter(function (n) {
      return n.kind === 'congregation' && n.status !== 'archived' && n.id !== node.id;
    }).sort(function (a, b) { return nodeName(a).localeCompare(nodeName(b)); });
    var sel = $('#relocateParent');
    sel.innerHTML = congs.map(function (n) { return '<option value="' + esc(n.id) + '">' + esc(nodeName(n)) + '</option>'; }).join('');
    // Вложенная сейчас — по умолчанию предложить другое собрание.
    var otherCong = congs.filter(function (n) { return n.id !== node.parentId; })[0];
    if (otherCong && node.parentId !== node.circuitId) sel.value = otherCong.id;
    $('#relocateOptions').innerHTML = RELOCATE_OPTIONS.map(function (o) {
      var isNow = o.key === current;
      var off = o.nested && !congs.length;
      return '<label class="md-radio j-relocate__opt' + (isNow ? ' j-relocate__opt--now' : '') + '">' +
        '<input type="radio" name="relocateKind" value="' + o.key + '"' + (off ? ' disabled' : '') + '>' +
        '<span class="j-relocate__label">' + esc(t('j.relocate.opt.' + o.key)) + '</span>' +
        (isNow ? '<span class="j-relocate__now">' + esc(t('j.relocate.now')) + '</span>' : '') + '</label>';
    }).join('');
    if (!relocateUi.bound) {
      relocateUi.bound = true;
      $('#relocateOptions').addEventListener('change', refreshRelocateCheck);
      sel.addEventListener('change', refreshRelocateCheck);
      $('#relocateApply').addEventListener('click', applyRelocate);
      $('#relocateCancel').addEventListener('click', function () { dlg.close(); });
    }
    await refreshRelocateCheck();
    dlg.showModal();
  }

  /* ═══ Удаление узла (0.24.0) ═══════════════════════════════════════════
   * Пустой узел — прежний путь (nodes.remove). Узел с собственными записями
   * или связями — только явно: счётчики в подтверждении, затем копия в файл
   * JSON, и только потом удаление (nodes.removeWithContents). Не удалось
   * собрать файл — удаление не начинается. Что браузер сохранил файл, из
   * страницы увидеть нельзя: поэтому в тексте подтверждения сказано, куда
   * смотреть. Строки в копии — сырые (защищённый текст — шифротекст). */
  function fillText(template, values) {
    var i = 0;
    return String(template).replace(/%s/g, function () { return String(values[i++]); });
  }
  function downloadNodeExport(plan) {
    var payload = {
      format: 'cw-journal-node-export', version: 1, exportedAt: new Date().toISOString(),
      node: plan.node, entries: plan.entries, links: plan.links,
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var slug = String(plan.node.label || 'node').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 40) || 'node';
    var a = document.createElement('a');
    a.href = url;
    a.download = 'journal-' + slug + '-' + todayIso() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }
  /** → true, если узел удалён. Отказ слоя данных — исключение. */
  async function deleteNode(node) {
    var plan = await CWJournal.nodes.inspectRemoval(node.id);
    if (plan.blockers.length) { notify(errorMessage(new Error(plan.blockers[0]))); return false; }
    var del = { danger: true, okLabel: t('common.delete') };
    if (!plan.entries.length && !plan.links.length) {
      if (!(await askConfirm(t('j.confirm.delete').replace('%s', node.label), del))) return false;
      await CWJournal.nodes.remove(node.id);
    } else {
      var c = plan.counts;
      if (!(await askConfirm(fillText(t('j.confirm.delete_contents'), [node.label, c.notes, c.questions, c.todos, c.links, c.protectedCount]), del))) return false;
      downloadNodeExport(plan);
      await CWJournal.nodes.removeWithContents(node.id, { expect: plan.signature });
    }
    // Слой данных удалил первым (иначе исключение выше); только ПОТОМ судьба
    // общей записи справочника — спецификация п.1D.
    if (node.communityId) await releaseSourceIfUnused(node.communityId, node.id);
    return true;
  }

  /* ═══ Действия над узлом (общие для района/собрания/группы) ═══════════ */
  async function handleRowAction(action, node) {
    try {
      if (action === 'rename') {
        renameNode(node);
        return;
      }
      if (action === 'link-directory') {
        if (!isDirectoryReady()) { notify(t('j.error.directory_write_failed')); return; }
        openLinkDialog(node);
        return;
      }
      if (action === 'toggle-archive') {
        await (node.status === 'archived' ? CWJournal.nodes.unarchive(node.id) : CWJournal.nodes.archive(node.id));
        refreshCurrentView();
        return;
      }
      if (action === 'relocate') {
        await openRelocateDialog(node);
        return;
      }
      if (action === 'delete') {
        if (!(await deleteNode(node))) return;
        refreshCurrentView();
        return;
      }
      if (action === 'add-group' || action === 'add-pregroup') {
        var kind = action === 'add-group' ? 'group' : 'pregroup';
        openNodeDialog({
          title: t(kind === 'group' ? 'j.dialog.new_group' : 'j.dialog.new_pregroup'),
          initialValue: '',
          onSave: async function (value) {
            await CWJournal.nodes.add({ kind: kind, parentId: node.id, label: value });
            refreshCurrentView();
          },
        });
        return;
      }
      if (action === 'move-up' || action === 'move-down') {
        await moveSibling(node, action === 'move-up' ? -1 : 1);
        refreshCurrentView();
        return;
      }
    } catch (err) {
      notify(errorMessage(err));
    }
  }

  /** Обмен `sort` с соседом в направлении dir (-1 вверх, +1 вниз). */
  async function moveSibling(node, dir) {
    var siblings = CWJournal.sortNodes(await CWJournal.nodes.byParent(node.parentId));
    var idx = siblings.findIndex(function (n) { return n.id === node.id; });
    var otherIdx = idx + dir;
    if (idx < 0 || otherIdx < 0 || otherIdx >= siblings.length) return;
    var a = siblings[idx], b = siblings[otherIdx];
    var sortA = typeof a.sort === 'number' ? a.sort : idx;
    var sortB = typeof b.sort === 'number' ? b.sort : otherIdx;
    await CWJournal.nodes.update(a.id, { sort: sortB });
    await CWJournal.nodes.update(b.id, { sort: sortA });
  }

  /* ═══ Экран одного района ═══════════════════════════════════════════════ */
  async function renderDistrictDetail(circuitId) {
    var circuit = await CWJournal.nodes.get(circuitId);
    if (!circuit || circuit.kind !== 'circuit') {
      location.hash = '#districts';
      return;
    }

    $('#districtCrumbLabel').textContent = circuit.label;
    $('#districtTitle').textContent = circuit.label;

    // Внутренняя вкладка района — из маршрута; панели без неё скрыты и не
    // перерисовываются (кроме общей шапки).
    var tab = parseHash().districtTab || 'overview';
    $all('#districtTabs [data-district-tab]').forEach(function (b) {
      var on = b.getAttribute('data-district-tab') === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    revealActiveTab($('#districtTabs'));
    $all('#districtDetailView [data-district-panel]').forEach(function (p) {
      p.hidden = p.getAttribute('data-district-panel').split(' ').indexOf(tab) === -1;
    });

    var congregations = CWJournal.sortNodes(
      (await CWJournal.nodes.byParent(circuitId)).filter(isHostNode)
    );
    var activeCount = congregations.filter(function (n) { return n.kind === 'congregation' && n.status !== 'archived'; }).length;
    var aloneCount = congregations.filter(function (n) { return n.kind !== 'congregation' && n.status !== 'archived'; }).length;
    $('#districtCounts').textContent = ' + ' + activeCount + ' ' + self.CWI18n.tn('j.unit.congregations', activeCount)
      + (aloneCount ? ' + ' + aloneCount + ' ' + t('j.unit.standalone_groups') : '');

    // Карточка «Записи уровня района» — честные реальные счётчики; проекты
    // района (J7) — отдельной секцией ниже.
    var entryCounts = { project: 0, note: 0, todo: 0, question: 0 };
    (await CWJournal.entries.byCircuit(circuitId)).forEach(function (e) {
      if (e.nodeId === circuitId && entryCounts[e.type] !== undefined) entryCounts[e.type]++;
    });
    $('#districtEntryChips').innerHTML =
      chip(ICON.circuit, entryCounts.project + ' ' + esc(self.CWI18n.tn('j.unit.projects', entryCounts.project))) +
      chip('<path d="M14 3v5h5"/><path d="M19 8v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7z"/><path d="M9 13h6M9 17h4"/>', entryCounts.note + ' ' + esc(self.CWI18n.tn('j.unit.notes', entryCounts.note))) +
      chip('<path d="m3 8 3 3 5-5"/><path d="m3 17 3 3 5-5"/><path d="M14 8h7M14 18h7"/>', entryCounts.todo + ' ' + esc(self.CWI18n.tn('j.unit.tasks', entryCounts.todo))) +
      chip('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.3 2.4c-.5.2-.8.7-.8 1.2v.4"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>', entryCounts.question + ' ' + esc(self.CWI18n.tn('j.unit.questions', entryCounts.question)));

    $('#congregationsCount').textContent = String(congregations.length);
    if (tab === 'overview') await renderDistrictProjects(circuit);
    if (tab === 'entries') await renderDistrictNotes(circuit);
    if (tab === 'tasks') await renderDistrictTasks(circuitId);
    if (tab === 'archive') await renderDistrictArchive(circuitId);
    if (tab !== 'overview' && tab !== 'congregations') { wireCircuitMenu(circuit); return; }

    var tree = $('#congregationsTree');
    tree.innerHTML = '';
    if (!congregations.length) {
      tree.innerHTML =
        '<div class="md-emptystate">' +
        '<div class="md-emptystate__icon" aria-hidden="true">' + svg(ICON.congregation, 'width="32" height="32"') + '</div>' +
        '<p class="md-emptystate__title">' + esc(t('j.empty.congregations_title')) + '</p>' +
        '<p class="md-emptystate__text">' + esc(t('j.empty.congregations_text')) + '</p>' +
        '</div>';
    } else {
      for (var i = 0; i < congregations.length; i++) {
        await renderCongregationRow(tree, congregations[i], i, congregations.length);
      }
    }

    wireCircuitMenu(circuit);
  }

  /** label должен прийти уже безопасным (esc(t(...)) на месте вызова) —
   *  сам chip() больше не экранирует, иначе перевод внутри неё удвоил бы
   *  экранирование (см. check-i18n-html.mjs: обёртка засчитывается только
   *  на вызове esc/escapeHtml/tEsc, а не на произвольном хелпере). */
  function chip(paths, safeLabel) {
    return '<span class="md-chip">' + svg(paths, 'width="16" height="16"') + safeLabel + '</span>';
  }

  /** Каноническое отображаемое имя собрания: CWDirectory.name, когда связь
   *  разрешилась, иначе локальный label узла (spec п.2 — оба места,
   *  district-строка и congregation-заголовок/крошка, используют ЭТУ ЖЕ
   *  функцию, не два разных источника истины). directoryReady=false — то
   *  же самое, что «пока не знаем»: не подменяем label раньше времени. */
  function canonicalName(node) {
    if (isDirectoryReady() && node.communityId) {
      var record = CWDirectory.get(node.communityId);
      if (record && record.name) return record.name;
    }
    return node.label;
  }

  async function renderCongregationRow(container, node, index, siblingCount) {
    var archived = node.status === 'archived';
    var displayLabel = nodeName(node);
    var row = document.createElement('div');
    var congMeta = node.kind === 'congregation' && !archived ? await visitMetaText(node) : '';
    row.className = 'j-row';
    row.innerHTML =
      '<div class="j-row__ico">' + svg(ICON[node.kind] || ICON.congregation) + '</div>' +
      '<div class="j-row__body">' +
      '<p class="j-row__title">' + (archived ? '<span class="u-muted">' + esc(displayLabel) + '</span>' : '<b>' + esc(displayLabel) + '</b>') + '</p>' +
      '<p class="j-row__meta">' + (archived ? esc(t('j.badge.archive')) : esc(node.kind === 'congregation' ? congMeta : t('j.search.kind.' + node.kind))) + '</p>' +
      '</div>' +
      '<div class="j-row__end">' + rowMenuMarkup(node.kind, node, index, siblingCount) + '</div>';
    container.appendChild(row);
    wireRowMenu(row, node);
    row.querySelector('.j-row__body').addEventListener('click', function () {
      location.hash = '#districts/' + encodeURIComponent(node.circuitId) + '/congregation/' + encodeURIComponent(node.id);
    });

    var children = CWJournal.sortNodes(await CWJournal.nodes.byParent(node.id));
    var childMeta = await visitMetaMap(children);
    if (children.length) {
      var wrap = document.createElement('div');
      wrap.className = 'j-tree__child';
      container.appendChild(wrap);
      children.forEach(function (child, ci) {
        var cArchived = child.status === 'archived';
        var crow = document.createElement('div');
        crow.className = 'j-row';
        crow.innerHTML =
          '<div class="j-row__ico">' + svg(ICON[child.kind] || ICON.group) + '</div>' +
          '<div class="j-row__body">' +
          '<p class="j-row__title">' + (cArchived ? '<span class="u-muted">' + esc(child.label) + '</span>' : esc(child.label)) + '</p>' +
          '<p class="j-row__meta">' + (cArchived ? esc(t('j.badge.archive')) : esc(childMeta[child.id])) + '</p>' +
          '</div>' +
          '<div class="j-row__end">' + rowMenuMarkup(child.kind, child, ci, children.length) + '</div>';
        wrap.appendChild(crow);
        wireRowMenu(crow, child);
      });
    }
  }

  /** Сколько узлов Журнала (кроме исключённого) всё ещё ссылаются на
   *  communityId — нужен для «отпускать 'journal' только если это была
   *  последняя ссылка» (relink и удаление, см. spec п.1). Считаются ВСЕ виды
   *  узлов: группа/предгруппа (R2) тоже держит источник 'journal'. */
  async function countJournalRefs(communityId, excludeNodeId) {
    if (!communityId) return 0;
    var all = await CWJournal.nodes.getAll();
    return all.filter(function (n) {
      return n.communityId === communityId && n.id !== excludeNodeId;
    }).length;
  }

  /**
   * Единая точка связывания узла Журнала с записью справочника — покрывает
   * link/relink/create→link из spec п.1(A/B/C). Всегда идёт через
   * CWDirectory.attach()/detach(), никогда не пишет raw CWDB.
   *
   * @param {Object} node — текущий узел Журнала (ДО обновления)
   * @param {string} newCommunityId — куда связываем
   * @returns {Promise<{ok:boolean}>}
   */
  async function claimAndLink(node, newCommunityId) {
    var oldCommunityId = node.communityId || null;

    // A/B шаг 1: заявить НОВУЮ запись за 'journal' ПЕРЕД записью на узел —
    // так порядок из spec п.1B («claim the new record first»).
    var claimed = await Promise.resolve(CWDirectory.attach(newCommunityId, 'journal'));
    if (!claimed) return { ok: false }; // новой записи нет/отказ — узел не трогаем

    // Шаг 2: сохранить communityId на узле.
    try {
      await CWJournal.nodes.update(node.id, { communityId: newCommunityId });
    } catch (e) {
      // C: claim прошёл, update узла упал — компенсировать НУЖНО ТОЛЬКО
      // то, что именно ЭТА попытка добавила заново. Если newCommunityId
      // совпадает со старым communityId узла (переcвязывание с той же
      // записью, повторная попытка после отказа и т.п.), 'journal' был
      // легитимным источником ДО этой попытки — attach() выше был
      // идемпотентным no-op (см. CWDirectory.attach), а не новой заявкой,
      // и releaseSourceIfUnused здесь исключил бы САМ узел из подсчёта
      // (excludeNodeId=node.id), ошибочно увидел 0 ссылок и отцепил бы
      // источник, который узел всё ещё легитимно держит (его communityId
      // в БД не менялся — update() ведь упал). Поэтому: компенсация вообще
      // не запускается, когда новая запись — та же, что была уже
      // легитимно связана (spec-3, п.4).
      if (newCommunityId !== oldCommunityId) {
        await releaseSourceIfUnused(newCommunityId, node.id);
      }
      return { ok: false };
    }

    // B/D-симметрия: если это relink (была старая запись, отличная от
    // новой) — отпустить старую, если её больше никто из Журнала не держит.
    if (oldCommunityId && oldCommunityId !== newCommunityId) {
      await releaseSourceIfUnused(oldCommunityId, node.id);
    }
    return { ok: true };
  }

  /** Отпустить 'journal' от communityId, только если ни один ДРУГОЙ узел
   *  Журнала (кроме excludeNodeId, который уже меняет/потерял ссылку) на
   *  него не ссылается. excludeNodeId передаётся, потому что на момент
   *  вызова сам узел мог уже быть обновлён/удалён — считать его
   *  «отпущенным» самим собой. */
  async function releaseSourceIfUnused(communityId, excludeNodeId) {
    if (!communityId) return;
    var stillUsed = await countJournalRefs(communityId, excludeNodeId);
    if (stillUsed > 0) return; // другой узел Журнала всё ещё держит эту запись
    await Promise.resolve(CWDirectory.detach(communityId, 'journal'));
  }

  async function renderCongregationDetail(circuitId, nodeId) {
    var node = await CWJournal.nodes.get(nodeId);
    if (!node || !isHostNode(node) || node.circuitId !== circuitId) {
      location.hash = '#districts/' + encodeURIComponent(circuitId);
      return;
    }
    var circuit = await CWJournal.nodes.get(circuitId);
    if (!circuit) { location.hash = '#districts'; return; }
    /* 0.25.0: самостоятельная группа открывается на той же странице, но без
       блоков собрания — идентичность и дочерние группы. «Записи» у неё есть
       (0.26.0: после преобразования из собрания заметки сохраняются).
       Блоки прячутся, а не удаляются из разметки. */
    var isCong = node.kind === 'congregation';
    $('#congIdentityCard').hidden = !isCong;
    $('#congChildrenSec').hidden = !isCong;
    $('#congEntriesTitle').textContent = t(isCong ? 'j.card.cong_entries_title' : 'j.card.group_entries_title');

    $('#congCrumbCircuit').textContent = circuit.label;
    $('#congCrumbCircuit').onclick = function (e) {
      e.preventDefault();
      location.hash = '#districts/' + encodeURIComponent(circuitId);
    };
    var displayName = nodeName(node);
    $('#congCrumbLabel').textContent = displayName;

    var directoryRecord = (isDirectoryReady() && node.communityId) ? CWDirectory.get(node.communityId) : null;
    $('#congTitle').textContent = displayName;

    if (!isCong) {
      $('#congMeta').textContent = t('j.standalone.meta').replace('%s', t('j.search.kind.' + node.kind));
      await renderCongregationProjects(node);
      wireCongregationMenu(node);
      applyCongregationTab(node);
      return;
    }
    var childCount = (await CWJournal.nodes.byParent(node.id)).filter(function (n) { return n.status !== 'archived'; }).length;
    $('#congMeta').textContent = t('j.identity.title') + ' · ' + t('j.unit.groups_count').replace('%d', childCount);

    renderIdentityCard(node, directoryRecord);

    // Дочерние группы/предгруппы — переиспользуем разметку/обработчики J3a,
    // просто в контейнере congChildrenTree вместо congregationsTree.
    var childrenWrap = $('#congChildrenTree');
    childrenWrap.innerHTML = '';
    var children = CWJournal.sortNodes(await CWJournal.nodes.byParent(node.id));
    var childMeta = await visitMetaMap(children);
    $('#congChildrenCount').textContent = String(children.length);
    if (!children.length) {
      childrenWrap.innerHTML =
        '<div class="md-emptystate">' +
        '<p class="md-emptystate__text">' + esc(t('j.empty.groups_text')) + '</p>' +
        '</div>';
    } else {
      children.forEach(function (child, ci) {
        var cArchived = child.status === 'archived';
        var crow = document.createElement('div');
        crow.className = 'j-row';
        crow.innerHTML =
          '<div class="j-row__ico">' + svg(ICON[child.kind] || ICON.group) + '</div>' +
          '<div class="j-row__body">' +
          '<p class="j-row__title">' + (cArchived ? '<span class="u-muted">' + esc(child.label) + '</span>' : esc(child.label)) + '</p>' +
          '<p class="j-row__meta">' + (cArchived ? esc(t('j.badge.archive')) : esc(childMeta[child.id])) + '</p>' +
          '</div>' +
          '<div class="j-row__end">' + rowMenuMarkup(child.kind, child, ci, children.length) + '</div>';
        childrenWrap.appendChild(crow);
        wireRowMenu(crow, child);
        if (!cArchived) fillChildCounts(crow.querySelector('.j-row__meta'), child);
      });
    }

    await renderCongregationProjects(node);
    wireCongregationMenu(node);
    applyCongregationTab(node);
  }

  /** 0.27.0: счётчики дочерней группы — открытые пункты «на след. визит» и
   *  открытые задачи узла; только чтение, пусто — подпись прежняя. */
  async function fillChildCounts(metaEl, child) {
    try {
      var carryN = (await CWJournal.carry.openForNode(child.id)).length;
      var taskN = (await CWJournal.tasks.list()).filter(function (r) { return r.nodeId === child.id && r.status !== 'done'; }).length;
      if (carryN || taskN) metaEl.textContent = t('j.nov.child_counts').replace('%d', String(carryN)).replace('%d', String(taskN));
    } catch (_) { /* подпись по умолчанию */ }
  }

  /* ═══ Вкладки собрания: «Обзор» (J3b), «Посещения» (J4a), «Записи» ═══════ */
  function applyCongregationTab(node) {
    var state = parseHash();
    var tab = CWJournalRoute.CONG_TABS.indexOf(state.congTab) >= 0 ? state.congTab : 'overview';
    var hashFor = {
      visits: CWJournalRoute.build.visits,
      entries: CWJournalRoute.build.congEntries,
      tasks: CWJournalRoute.build.congTasks,
      archive: CWJournalRoute.build.congArchive,
    };
    $all('#congregationDetailView [data-cong-tab]').forEach(function (btn) {
      var btnTab = btn.getAttribute('data-cong-tab');
      btn.classList.toggle('active', btnTab === tab);
      btn.onclick = function () {
        location.hash = hashFor[btnTab] ? hashFor[btnTab](node.circuitId, node.id) : CWJournalRoute.build.congregation(node.circuitId, node.id);
      };
    });
    var congTabBtn = $('#congregationDetailView [data-cong-tab]');
    if (congTabBtn) revealActiveTab(congTabBtn.parentNode);
    $('#congOverviewPanel').hidden = tab !== 'overview';
    $('#congVisitsPanel').hidden = tab !== 'visits';
    $('#congEntriesPanel').hidden = tab !== 'entries';
    $('#congTasksPanel').hidden = tab !== 'tasks';
    $('#congArchivePanel').hidden = tab !== 'archive';
    if (tab === 'overview') renderNodeOverview(node);
    if (tab === 'visits') renderCongregationVisits(node);
    if (tab === 'entries') renderCongregationNotes(node);
    if (tab === 'tasks') renderCongregationTasks(node);
    if (tab === 'archive') renderCongregationArchive(node);
  }

  /** Три взаимоисключающих состояния карточки идентичности — см.
   *  03-congregation-m.jpg и J3b spec (LINKED/UNLINKED/BROKEN). */
  function renderIdentityCard(node, directoryRecord) {
    var elLinked = $('#congIdentityLinked');
    var elUnlinked = $('#congIdentityUnlinked');
    var elBroken = $('#congIdentityBroken');
    var elUnavailable = $('#congIdentityUnavailable');
    elLinked.hidden = true; elUnlinked.hidden = true; elBroken.hidden = true; elUnavailable.hidden = true;

    if (!isDirectoryReady()) {
      // Справочник недоступен/ещё не прочитан — семантически НЕ то же
      // самое, что «не связано»: там пользователь может сам решить связать,
      // здесь действие было бы основано на неполных данных. communityId не
      // трогаем, активных действий не предлагаем (spec-3, п.2).
      elUnavailable.hidden = false;
      $('#congUnavailableLabel').textContent = node.label;
      return;
    }

    if (node.communityId && directoryRecord) {
      elLinked.hidden = false;
      var line1Parts = [];
      if (directoryRecord.congNumber) line1Parts.push('№ ' + directoryRecord.congNumber);
      if (directoryRecord.address) line1Parts.push(directoryRecord.address);
      $('#congIdentityLine1').textContent = line1Parts.join(' · ');
      var sched = (node.fields && node.fields.schedule) || {};
      var schedParts = [];
      if (sched.midweek) schedParts.push(sched.midweek);
      if (sched.weekend) schedParts.push(sched.weekend);
      $('#congIdentitySchedule').textContent = schedParts.length ? schedParts.join(', ') : '';
      var contactParts = [];
      if (directoryRecord.contactName) contactParts.push(directoryRecord.contactName);
      if (directoryRecord.contactPhone) contactParts.push(directoryRecord.contactPhone);
      if (directoryRecord.contactEmail) contactParts.push(directoryRecord.contactEmail);
      if (directoryRecord.contactNote) contactParts.push(directoryRecord.contactNote);
      $('#congIdentityContact').textContent = contactParts.length ? contactParts.join(' · ') : '';
      $('#congIdentityHint').textContent = t('j.identity.source_hint');
      $('#congEditIdentityBtn').onclick = function () { openEditIdentityDialog(node, directoryRecord); };
      $('#congEditScheduleBtn').onclick = function () { openScheduleDialog(node); };
      return;
    }

    if (node.communityId && !directoryRecord) {
      // BROKEN: ссылка есть, записи нет. НЕ стирать communityId молча.
      elBroken.hidden = false;
      $('#congBrokenLabel').textContent = node.label;
      $('#congRelinkBtn').onclick = function () { openLinkDialog(node); };
      return;
    }

    // UNLINKED
    elUnlinked.hidden = false;
    $('#congUnlinkedLabel').textContent = node.label;
    $('#congLinkBtn').onclick = function () { openLinkDialog(node); };
  }

  /** ЕДИНСТВЕННЫЙ диспетчер переименования узла — для всех входов (строка
   *  района, топбар собрания, топбар района). Собрание в состоянии LINKED
   *  (связь разрешилась в CWDirectory) показывается под canonicalName(), то
   *  есть CWDirectory.name; локальное переименование node.label было бы
   *  невидимым, поэтому открывается редактор общей идентичности. Во всех
   *  остальных случаях (UNLINKED/BROKEN/UNAVAILABLE, район, группа,
   *  предгруппа) — обычное локальное переименование label.
   *  Входы не вызывают друг друга — только эту функцию (нет рекурсии
   *  handleRowAction ↔ renameCongregation, из-за которой два пути разошлись). */
  function renameNode(node) {
    if (node.kind === 'congregation' && isDirectoryReady() && node.communityId) {
      var directoryRecord = CWDirectory.get(node.communityId);
      if (directoryRecord) {
        openEditIdentityDialog(node, directoryRecord);
        return;
      }
    }
    openNodeDialog({
      title: t('j.action.rename'),
      initialValue: node.label,
      onSave: async function (value) {
        try {
          await CWJournal.nodes.update(node.id, { label: value });
          refreshCurrentView();
        } catch (err) { notify(errorMessage(err)); }
      },
    });
  }

  function wireCongregationMenu(node) {
    var btn = $('#moreBtn');
    var panel = $('#moreMenuPanel');
    var isCongNode = node.kind === 'congregation';
    panel.innerHTML =
      (isCongNode ? '<button type="button" class="md-menu__item" role="menuitem" data-action="add-group">' + esc(t('j.action.add_group')) + '</button>' +
      '<button type="button" class="md-menu__item" role="menuitem" data-action="add-pregroup">' + esc(t('j.action.add_pregroup')) + '</button>' : '') +
      '<button type="button" class="md-menu__item" role="menuitem" data-action="rename">' + esc(t('j.action.rename')) + '</button>' +
      '<button type="button" class="md-menu__item" role="menuitem" data-action="relocate">' + esc(t('j.action.relocate')) + '</button>' +
      '<button type="button" class="md-menu__item" role="menuitem" data-action="toggle-archive">' + esc(node.status === 'archived' ? t('j.action.unarchive') : t('j.action.archive')) + '</button>' +
      '<button type="button" class="md-menu__item" role="menuitem" data-action="delete">' + esc(t('j.action.delete')) + '</button>';
    var freshBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(freshBtn, btn);
    wireMenuToggle(freshBtn, panel);
    // Add-group/add-pregroup — тот же путь, что и в district-меню собрания
    // (J3a): handleRowAction уже умеет открывать диалог и звать
    // refreshCurrentView(), который теперь (см. п.3 прошлой правки)
    // корректно перерисовывает именно congregation-detail. Второй CRUD
    // здесь не заводится — только доступ к существующему.
    panel.querySelector('[data-action="relocate"]').onclick = function () {
      panel.hidden = true;
      openRelocateDialog(node).catch(function (err) { notify(errorMessage(err)); });
    };
    if (isCongNode) {
      panel.querySelector('[data-action="add-group"]').onclick = function () {
        panel.hidden = true;
        handleRowAction('add-group', node);
      };
      panel.querySelector('[data-action="add-pregroup"]').onclick = function () {
        panel.hidden = true;
        handleRowAction('add-pregroup', node);
      };
    }
    panel.querySelector('[data-action="rename"]').onclick = function () {
      panel.hidden = true;
      renameNode(node);
    };
    panel.querySelector('[data-action="toggle-archive"]').onclick = function () {
      panel.hidden = true;
      (node.status === 'archived' ? CWJournal.nodes.unarchive(node.id) : CWJournal.nodes.archive(node.id))
        .then(function () { renderCongregationDetail(node.circuitId, node.id); }, function (err) { notify(errorMessage(err)); });
    };
    panel.querySelector('[data-action="delete"]').onclick = function () {
      panel.hidden = true;
      var circuitId = node.circuitId;
      // Тот же путь, что у district-row delete (handleRowAction).
      deleteNode(node).then(function (done) {
        if (done) location.hash = '#districts/' + encodeURIComponent(circuitId);
      }).catch(function (err) { notify(errorMessage(err)); });
    };
  }

  /* ─── Расписание (Journal-owned, поле fields.schedule) ──────────────────
   * Пишет ТОЛЬКО через CWJournal.nodes.update — CWDirectory не трогается.
   * Подсказка из Клиндария (Circuit Planner) идёт ТОЛЬКО через публичную
   * границу shared/planner.js (CWPlanner) — блоб Клиндария этот экран не
   * видит (тот же принцип, что и у карточки посещения, см. visits.js J9a).
   * Совпадение — по communityId узла (id карточки CWDirectory = id события
   * Клиндария, см. заголовок shared/planner.js), без разбора расписания на
   * части: подставляется строкой целиком, в то поле, которое явно выберет
   * человек; ничего не подставляется автоматически и не перезаписывает уже
   * введённое, пока не будет явного клика. */
  var plannerRenderSeq = 0;
  function openScheduleDialog(node) {
    var dlg = $('#scheduleDialog');
    var sched = (node.fields && node.fields.schedule) || {};
    $('#scheduleDialogMidweek').value = sched.midweek || '';
    $('#scheduleDialogWeekend').value = sched.weekend || '';

    var plannerBtn = $('#schedulePlannerBtn');
    var plannerPanel = $('#schedulePlannerPanel');
    plannerPanel.innerHTML = '';
    plannerPanel.hidden = true;
    plannerBtn.setAttribute('aria-expanded', 'false');
    // Кнопка клонируется, чтобы не копить обработчики между открытиями
    // диалога (тот же приём, что и wireCongregationMenu для #moreBtn).
    var freshPlannerBtn = plannerBtn.cloneNode(true);
    plannerBtn.parentNode.replaceChild(freshPlannerBtn, plannerBtn);
    plannerBtn = freshPlannerBtn;
    // Сначала переключатель, затем отрисовка — только если панель теперь
    // открыта. Порядок важен: при настоящем клике микрозадачи выполняются
    // между обработчиками, и чтение CWPlanner иначе завершалось бы, пока
    // панель ещё скрыта.
    wireMenuToggle(plannerBtn, plannerPanel);
    plannerBtn.addEventListener('click', function () {
      if (plannerPanel.hidden) return;
      renderPlannerPanel();
    });

    function paintPlannerMessage(text) {
      plannerPanel.innerHTML = '';
      var row = document.createElement('div');
      row.className = 'md-menu__group';
      row.textContent = text;
      plannerPanel.appendChild(row);
    }

    function paintPlannerResult(ev) {
      if (!ev || !ev.schedule) { paintPlannerMessage(t('j.hint.schedule_planner_none')); return; }
      plannerPanel.innerHTML = '';
      var row = document.createElement('div');
      row.className = 'j-planner-suggestion';
      var label = document.createElement('span');
      label.className = 'j-planner-suggestion__text';
      label.textContent = (ev.name || '') + ' · ' + ev.schedule;
      row.appendChild(label);
      var toMidweek = document.createElement('button');
      toMidweek.type = 'button';
      toMidweek.className = 'md-menu__item';
      toMidweek.setAttribute('data-target', 'midweek');
      toMidweek.textContent = t('j.action.schedule_use_midweek');
      toMidweek.addEventListener('click', function () {
        $('#scheduleDialogMidweek').value = ev.schedule;
        plannerPanel.hidden = true;
        plannerBtn.setAttribute('aria-expanded', 'false');
      });
      var toWeekend = document.createElement('button');
      toWeekend.type = 'button';
      toWeekend.className = 'md-menu__item';
      toWeekend.setAttribute('data-target', 'weekend');
      toWeekend.textContent = t('j.action.schedule_use_weekend');
      toWeekend.addEventListener('click', function () {
        $('#scheduleDialogWeekend').value = ev.schedule;
        plannerPanel.hidden = true;
        plannerBtn.setAttribute('aria-expanded', 'false');
      });
      row.appendChild(toMidweek);
      row.appendChild(toWeekend);
      plannerPanel.appendChild(row);
    }

    function renderPlannerPanel() {
      var mine = ++plannerRenderSeq;
      plannerPanel.innerHTML = ''; // без текста-заглушки на время чтения — чтение локальное и быстрое
      var P = self.CWPlanner;
      if (!P) { paintPlannerMessage(t('j.hint.schedule_planner_empty')); return; }
      Promise.resolve(P.init()).then(function () {
        if (mine !== plannerRenderSeq || plannerPanel.hidden) return; // закрыли/переоткрыли, пока читали
        var status = P.status();
        if (status !== 'ok' || !node.communityId) { paintPlannerMessage(t('j.hint.schedule_planner_empty')); return; }
        var match = P.listCommunities().filter(function (c) { return c.communityId === node.communityId; })[0] || null;
        paintPlannerResult(match);
      });
    }

    dlg.showModal();

    var unbindClose;
    function onSubmit(e) {
      e.preventDefault();
      cleanup();
      dlg.close();
      var fields = Object.assign({}, node.fields || {}, {
        schedule: {
          midweek: $('#scheduleDialogMidweek').value.trim(),
          weekend: $('#scheduleDialogWeekend').value.trim(),
        },
      });
      CWJournal.nodes.update(node.id, { fields: fields }).then(function () {
        renderCongregationDetail(node.circuitId, node.id);
      });
    }
    function onCancel() { cleanup(); dlg.close(); }
    function cleanup() {
      form.removeEventListener('submit', onSubmit);
      $('#scheduleDialogCancel').removeEventListener('click', onCancel);
      if (unbindClose) unbindClose();
    }
    var form = $('#scheduleDialogForm');
    form.addEventListener('submit', onSubmit);
    $('#scheduleDialogCancel').addEventListener('click', onCancel);
    unbindClose = bindDialogCleanup(dlg, cleanup);
  }

  /* ─── Редактирование связанной идентичности — только через CWDirectory ── */
  function openEditIdentityDialog(node, directoryRecord) {
    // Переиспользуем диалог связывания как форму создания/редактирования:
    // здесь — с предзаполненными полями и явным upsert по существующему id,
    // без списка кандидатов (кандидат уже выбран — это сама запись).
    var dlg = $('#linkDialog');
    $('#linkDialogTitle').textContent = t('j.identity.edit');
    $('#linkDialogSearch').closest('.md-field').style.display = 'none';
    $('#linkDialogCandidates').innerHTML = '';
    $('#linkDialogCreate').open = true;
    $('#linkDialogCreate').querySelector('summary').style.display = 'none';
    $('#linkDialogNewName').value = directoryRecord.name || '';
    $('#linkDialogNewNumber').value = directoryRecord.congNumber || '';
    $('#linkDialogNewAddress').value = directoryRecord.address || '';
    $('#linkDialogNewContactName').value = directoryRecord.contactName || '';
    $('#linkDialogNewContactPhone').value = directoryRecord.contactPhone || '';
    $('#linkDialogNewContactEmail').value = directoryRecord.contactEmail || '';
    $('#linkDialogNewContactNote').value = directoryRecord.contactNote || '';
    dlg.showModal();

    var unbindClose;
    function onCreateClick() {
      var patch = Object.assign({}, directoryRecord, {
        name: $('#linkDialogNewName').value.trim(),
        congNumber: $('#linkDialogNewNumber').value.trim(),
        address: $('#linkDialogNewAddress').value.trim(),
        contactName: $('#linkDialogNewContactName').value.trim(),
        contactPhone: $('#linkDialogNewContactPhone').value.trim(),
        contactEmail: $('#linkDialogNewContactEmail').value.trim(),
        contactNote: $('#linkDialogNewContactNote').value.trim(),
      });
      if (!patch.name) { $('#linkDialogNewName').focus(); return; }
      Promise.resolve(CWDirectory.upsert(patch, 'journal')).then(function (record) {
        cleanup();
        dlg.close();
        if (!record) { notify(t('j.error.directory_write_failed')); return; }
        // Правка идентичности открывается и со строки района, и с топбара
        // собрания — перерисовать нужно тот экран, что сейчас открыт.
        refreshCurrentView();
      });
    }
    function onCancel() { cleanup(); dlg.close(); }
    function cleanup() {
      $('#linkDialogCreateBtn').removeEventListener('click', onCreateClick);
      $('#linkDialogCancel').removeEventListener('click', onCancel);
      // Восстановить общий вид диалога linkDialog (используется и как
      // link/create) — иначе Escape оставлял бы поиск скрытым и <details>
      // принудительно открытым для следующего вызова openLinkDialog()
      // (spec-3, п.6: «reopen normal link dialog» после Esc из edit-режима).
      $('#linkDialogSearch').closest('.md-field').style.display = '';
      $('#linkDialogCreate').querySelector('summary').style.display = '';
      if (unbindClose) unbindClose();
    }
    $('#linkDialogCreateBtn').addEventListener('click', onCreateClick);
    $('#linkDialogCancel').addEventListener('click', onCancel);
    unbindClose = bindDialogCleanup(dlg, cleanup);
  }

  /* ─── Связывание с существующей записью / создание новой ────────────────
   * Человек ОБЯЗАН подтвердить выбор — здесь нет автоматического применения
   * слабых/неоднозначных совпадений (см. J3b spec, CWDirectory.matchName). */
  function openLinkDialog(node) {
    var dlg = $('#linkDialog');
    $('#linkDialogTitle').textContent = t('j.dialog.link_title');
    $('#linkDialogNewName').value = node.label || '';
    $('#linkDialogNewNumber').value = '';
    $('#linkDialogNewAddress').value = '';
    $('#linkDialogNewContactName').value = '';
    $('#linkDialogNewContactPhone').value = '';
    $('#linkDialogNewContactEmail').value = '';
    $('#linkDialogNewContactNote').value = '';
    $('#linkDialogCreate').open = false;
    /* R2: группа/предгруппа только связывается с УЖЕ существующей карточкой;
       создавать карточку справочника из группы здесь нельзя. */
    var congOnly = node.kind === 'congregation';
    $('#linkDialogCreate').hidden = !congOnly;
    function afterLink() {
      if (congOnly) renderCongregationDetail(node.circuitId, node.id); else refreshCurrentView();
    }

    function renderCandidates(query) {
      var all = isDirectoryReady() ? CWDirectory.all() : [];
      var needle = (query || '').trim().toLowerCase();
      var list = needle
        ? all.filter(function (r) { return (r.name || '').toLowerCase().indexOf(needle) >= 0; })
        : all;
      var wrap = $('#linkDialogCandidates');
      if (!list.length) {
        wrap.innerHTML = '<p class="j-sec__hint">' + esc(t('j.identity.no_candidates')) + '</p>';
        return;
      }
      wrap.innerHTML = list.slice(0, 20).map(function (r) {
        return '<div class="j-row j-row--link" data-id="' + esc(r.id) + '">' +
          '<div class="j-row__body"><p class="j-row__title">' + esc(r.name) + '</p>' +
          '<p class="j-row__meta">' + esc(r.congNumber ? '№ ' + r.congNumber : '') + '</p></div></div>';
      }).join('');
      wrap.querySelectorAll('.j-row--link').forEach(function (row) {
        row.addEventListener('click', function () { confirmLink(row.dataset.id); });
      });
    }

    async function confirmLink(communityId) {
      /* Одна карточка — один узел группы/предгруппы: иначе «уже есть» при
         импорте (R3) стало бы неоднозначным. */
      if (!congOnly) {
        var taken = (await CWJournal.nodes.getAll()).some(function (n) { return n.id !== node.id && n.communityId === communityId; });
        if (taken) { notify(t('j.error.directory_already_linked')); return; }
      }
      // Явное подтверждение человеком — клик по конкретной карточке
      // кандидата. claimAndLink() заявляет 'journal' за новую запись,
      // сохраняет communityId и отпускает старую (если была и больше не
      // нужна) — весь source lifecycle из spec п.1(A/B), не только id.
      claimAndLink(node, communityId).then(function (result) {
        if (!result.ok) { notify(t('j.error.directory_write_failed')); return; }
        cleanup();
        dlg.close();
        afterLink();
      });
    }

    function onSearchInput() { renderCandidates($('#linkDialogSearch').value); }

    function onCreateClick() {
      var name = $('#linkDialogNewName').value.trim();
      if (!name) { $('#linkDialogNewName').focus(); return; }
      var payload = {
        name: name,
        congNumber: $('#linkDialogNewNumber').value.trim(),
        address: $('#linkDialogNewAddress').value.trim(),
        contactName: $('#linkDialogNewContactName').value.trim(),
        contactPhone: $('#linkDialogNewContactPhone').value.trim(),
        contactEmail: $('#linkDialogNewContactEmail').value.trim(),
        contactNote: $('#linkDialogNewContactNote').value.trim(),
      };
      Promise.resolve(CWDirectory.create(payload, 'journal')).then(function (record) {
        if (!record) {
          // Отказ записи в справочник — communityId НЕ проставляем,
          // локальный узел остаётся как есть (см. J3b spec, «No half-linked state»).
          notify(t('j.error.directory_write_failed'));
          return;
        }
        // create() уже проставил 'journal' в sources новой записи. claimAndLink
        // делает attach() ещё раз (безопасный no-op — attach() не трогает БД,
        // если источник уже там есть), сохраняет communityId на узле и, если
        // это была замена старой связи, отпускает старую запись — тот же
        // путь, что и обычное связывание с существующей записью.
        return claimAndLink(node, record.id).then(function (result) {
          if (!result.ok) {
            // Узел не обновился — компенсация внутри claimAndLink уже
            // отпустила 'journal', но саму СОЗДАННУЮ запись это не удаляет,
            // если её источник был только что добавлен и снят обратно до 0 —
            // releaseSourceIfUnused отработает именно так (0 ссылок → detach
            // → 'removed', т.к. единственный источник был 'journal').
            notify(t('j.error.directory_write_failed'));
            return;
          }
          cleanup();
          dlg.close();
          afterLink();
        });
      });
    }

    function onCancel() { cleanup(); dlg.close(); }
    var unbindClose;
    function cleanup() {
      $('#linkDialogCreate').hidden = false;
      $('#linkDialogSearch').removeEventListener('input', onSearchInput);
      $('#linkDialogCreateBtn').removeEventListener('click', onCreateClick);
      $('#linkDialogCancel').removeEventListener('click', onCancel);
      if (unbindClose) unbindClose();
    }

    $('#linkDialogSearch').value = '';
    $('#linkDialogSearch').addEventListener('input', onSearchInput);
    $('#linkDialogCreateBtn').addEventListener('click', onCreateClick);
    $('#linkDialogCancel').addEventListener('click', onCancel);
    unbindClose = bindDialogCleanup(dlg, cleanup);
    renderCandidates('');
    dlg.showModal();
  }

  function wireCircuitMenu(circuit) {
    var btn = $('#moreBtn');
    var panel = $('#moreMenuPanel');
    // Панель у #moreBtn пуста вне контекста района — наполняется здесь и
    // очищается resetMoreMenu() при уходе с экрана (см. applyRoute()).
    panel.innerHTML =
      '<button type="button" class="md-menu__item" role="menuitem" data-action="rename">' + esc(t('j.action.rename')) + '</button>' +
      '<button type="button" class="md-menu__item" role="menuitem" data-action="toggle-archive">' + esc(circuit.status === 'archived' ? t('j.action.unarchive') : t('j.action.archive')) + '</button>' +
      '<button type="button" class="md-menu__item" role="menuitem" data-action="delete">' + esc(t('j.action.delete')) + '</button>';
    btn.setAttribute('data-i18n-aria-label', 'j.action.circuit_menu');
    btn.setAttribute('aria-label', t('j.action.circuit_menu'));
    // Каждый вызов renderDistrictDetail переиспользует ту же кнопку — старые
    // обработчики снимаются клонированием узла, иначе они копятся при
    // каждом rename/archive и дублируют действия.
    var freshBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(freshBtn, btn);
    wireMenuToggle(freshBtn, panel);
    panel.querySelector('[data-action="rename"]').onclick = function () {
      panel.hidden = true;
      handleRowAction('rename', circuit);
    };
    panel.querySelector('[data-action="toggle-archive"]').onclick = function () {
      panel.hidden = true;
      handleRowAction('toggle-archive', circuit);
    };
    panel.querySelector('[data-action="delete"]').onclick = function () {
      panel.hidden = true;
      var beforeId = circuit.id;
      handleRowAction('delete', circuit).then(function () {
        // Успешное удаление района уводит на список; при отказе (children/
        // entries/links) handleRowAction уже показал alert и не изменил
        // hash — CWJournal.nodes.get ниже подтверждает, какой случай был.
        CWJournal.nodes.get(beforeId).then(function (still) {
          if (!still) location.hash = '#districts';
        });
      });
    };
  }

  /* ═══ Вкладка «Записи» района и собрания: заметки и вопросы ═══════════════
   * Район — CWJournal.districtNotes, собрание — CWJournal.congregationNotes
   * (одна форма строки и одни правила, см. data.js). Список — только чтение
   * раскрытых копий; правка — общий диалог #noteDialog. Защищённая запись при
   * заблокированной сессии открывается через разблокировку (перерисовка — по
   * смене блокировки). */
  var notesRenderSeq = 0;
  var congNotesRenderSeq = 0;
  var NOTE_ICON = {
    note: '<path d="M14 3v5h5"/><path d="M19 8v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7z"/><path d="M9 13h6M9 17h4"/>',
    question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.3 2.4c-.5.2-.8.7-.8 1.2v.4"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
  };

  function noteDay(iso) {
    try { return new Intl.DateTimeFormat(uiLang(), { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso)); }
    catch (_) { return String(iso || '').slice(0, 10); }
  }

  /** Контекст записей узла: фасад, «только чтение» и подписи. Район — сам
   *  узел; собрание — только чтение, если в архиве оно или его район. */
  async function noteScope(node) {
    if (node.kind === 'circuit') {
      return { node: node, facade: CWJournal.districtNotes, readonly: node.status === 'archived',
        editKey: 'j.dnote.edit', readonlyKey: 'j.error.district_note_readonly',
        emptyTitleKey: 'j.dnote.empty_title', emptyTextKey: 'j.dnote.empty_text' };
    }
    var circuit = await CWJournal.nodes.get(node.circuitId);
    return { node: node, facade: CWJournal.congregationNotes,
      readonly: node.status === 'archived' || !circuit || circuit.status === 'archived',
      editKey: 'j.cnote.edit', readonlyKey: 'j.error.cong_note_readonly',
      emptyTitleKey: 'j.cnote.empty_title', emptyTextKey: 'j.cnote.empty_text' };
  }

  /** Список записей в контейнер; ids — { list, count, newNote, newQuestion }. */
  function paintNotes(scope, list, ids) {
    $('#' + ids.newNote).disabled = scope.readonly;
    $('#' + ids.newQuestion).disabled = scope.readonly;
    $('#' + ids.count).textContent = String(list.length);
    var box = $('#' + ids.list);
    if (!list.length) {
      box.innerHTML = '<div class="md-emptystate"><div class="md-emptystate__icon" aria-hidden="true">' +
        svg(NOTE_ICON.note, 'width="32" height="32"') + '</div>' +
        '<p class="md-emptystate__title">' + esc(t(scope.emptyTitleKey)) + '</p>' +
        '<p class="md-emptystate__text">' + esc(t(scope.emptyTextKey)) + '</p></div>';
      return;
    }
    var frag = document.createDocumentFragment();
    list.forEach(function (r) {
      var row = el('div', 'j-row');
      var ico = el('div', 'j-row__ico');
      ico.innerHTML = svg(NOTE_ICON[r.type] || NOTE_ICON.note);
      var body = el('div', 'j-row__body');
      body.setAttribute('role', 'button');
      body.setAttribute('tabindex', '0');
      var title = el('p', 'j-row__title j-dnote__text' + (isLockedRow(r) ? ' u-muted' : ''));
      title.textContent = textOr(r, 'body');
      if (isProtectedRow(r)) title.insertAdjacentHTML('beforeend', lockMark(r));
      var meta = el('p', 'j-row__meta', t(r.type === 'question' ? 'j.dnote.type_question' : 'j.dnote.type_note') +
        ' · ' + noteDay(r.updatedAt || r.createdAt));
      body.appendChild(title); body.appendChild(meta);
      var open = function () {
        if (isLockedRow(r)) { requestUnlock(); return; }
        openNoteDialog(scope, r);
      };
      body.addEventListener('click', open);
      body.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); open(); } });
      row.appendChild(ico); row.appendChild(body);
      frag.appendChild(row);
    });
    box.replaceChildren(frag);
  }

  async function renderDistrictNotes(circuit) {
    var mine = ++notesRenderSeq;
    var scope = await noteScope(circuit);
    var list = await scope.facade.list(circuit.id);
    if (mine !== notesRenderSeq) return;
    paintNotes(scope, list, { list: 'districtNotesList', count: 'districtNotesCount', newNote: 'districtNewNote', newQuestion: 'districtNewQuestion' });
  }

  async function renderCongregationNotes(node) {
    var mine = ++congNotesRenderSeq;
    var scope = await noteScope(node);
    var list = await scope.facade.list(node.id);
    if (mine !== congNotesRenderSeq) return;
    paintNotes(scope, list, { list: 'congNotesList', count: 'congNotesCount', newNote: 'congNewNote', newQuestion: 'congNewQuestion' });
  }

  /** Создание (row = null, type задан) или правка записи района/собрания. */
  function openNoteDialog(scope, row, type) {
    var dlg = $('#noteDialog');
    var form = $('#noteDialogForm');
    var typeSel = $('#noteDialogType');
    var body = $('#noteDialogBody');
    var errEl = $('#noteDialogError');
    var del = $('#noteDialogDelete');
    var protBtn = $('#noteDialogProtect');
    var facade = scope.facade;
    var busy = false;
    var curType = row ? row.type : (type || 'note');
    $('#noteDialogTitle').textContent = t(row ? scope.editKey : curType === 'question' ? 'j.dnote.new_question' : 'j.dnote.new_note');
    typeSel.value = curType;
    body.value = row ? String(row.body || '') : '';
    del.hidden = !row;
    protBtn.hidden = !row;
    if (row) protBtn.textContent = t(isProtectedRow(row) ? 'j.prot.unprotect' : 'j.prot.protect');
    errEl.hidden = true;
    dlg.showModal();
    body.focus();

    function showError(msg) { errEl.textContent = msg; errEl.hidden = false; }
    async function save() {
      if (!row) return facade.add(scope.node.id, { type: typeSel.value, body: body.value });
      var patch = {};
      if (typeSel.value !== row.type) patch.type = typeSel.value;
      if (body.value !== String(row.body || '')) patch.body = body.value;
      if (Object.keys(patch).length) await facade.update(row.id, patch);
    }
    async function onSubmit(e) {
      e.preventDefault();
      if (busy) return;
      if (scope.readonly && !row) { showError(t(scope.readonlyKey)); return; }
      if (!body.value.trim()) { showError(t('j.error.district_note_empty')); return; }
      busy = true;
      try { await save(); } catch (err) { busy = false; showError(errorMessage(err)); return; }
      busy = false;
      cleanup(); dlg.close(); refreshCurrentView();
    }
    async function onDelete() {
      if (!row || busy) return;
      busy = true;
      try { await removeWithUndo(row.id, function (id) { return facade.remove(id); }); } catch (err) { busy = false; showError(errorMessage(err)); return; }
      busy = false;
      cleanup(); dlg.close(); refreshCurrentView();
    }
    /* J8: несохранённая правка — сначала сохранить, затем лист защиты. */
    async function onProtect() {
      if (!row || busy) return;
      if (!body.value.trim()) { showError(t('j.error.district_note_empty')); return; }
      busy = true;
      try { await save(); } catch (err) { busy = false; showError(errorMessage(err)); return; }
      busy = false;
      cleanup(); dlg.close();
      var fresh = await facade.get(row.id);
      if (fresh) await toggleProtection(fresh);
      refreshCurrentView();
    }
    function onCancel() { cleanup(); dlg.close(); }
    var unbindClose;
    function cleanup() {
      form.removeEventListener('submit', onSubmit);
      del.removeEventListener('click', onDelete);
      protBtn.removeEventListener('click', onProtect);
      $('#noteDialogCancel').removeEventListener('click', onCancel);
      body.value = '';
      if (unbindClose) unbindClose();
    }
    form.addEventListener('submit', onSubmit);
    del.addEventListener('click', onDelete);
    protBtn.addEventListener('click', onProtect);
    $('#noteDialogCancel').addEventListener('click', onCancel);
    unbindClose = bindDialogCleanup(dlg, cleanup);
  }

  /* Вкладки и кнопки района — делегирование, один обработчик на документ
     (экран района перерисовывается многократно). */
  document.addEventListener('click', function (e) {
    var target = e.target && e.target.closest ? e.target : null;
    if (!target) return;
    var st;
    var tabBtn = target.closest('#districtTabs [data-district-tab]');
    if (tabBtn) {
      st = parseHash();
      if (!st.circuitId) return;
      var dest = CWJournalRoute.build.circuitTab(st.circuitId, tabBtn.getAttribute('data-district-tab'));
      if (location.hash !== dest) location.hash = dest;
      return;
    }
    if (target.closest('#districtEntriesOpen')) {
      st = parseHash();
      if (st.circuitId) location.hash = CWJournalRoute.build.circuitTab(st.circuitId, 'entries');
      return;
    }
    var newBtn = target.closest('#districtNewNote, #districtNewQuestion');
    if (newBtn) {
      runAction(newBtn.id === 'districtNewQuestion' ? 'new-district-question' : 'new-district-note');
      return;
    }
    var congBtn = target.closest('#congNewNote, #congNewQuestion');
    if (congBtn) runAction(congBtn.id === 'congNewQuestion' ? 'new-congregation-question' : 'new-congregation-note');
  });

  /* ═══ Создание района/собрания по FAB / пустому состоянию ═════════════ */
  async function runAction(action) {
    if (action === 'new-task') { openTaskDialog(null); return; }
    if (action === 'new-district-task') {
      var ts = parseHash();
      if (ts.circuitId) openTaskDialog(null, { circuitId: ts.circuitId, onDone: refreshCurrentView });
      return;
    }
    if (action === 'new-congregation-task') {
      var cts = parseHash();
      if (cts.circuitId && cts.congregationId) {
        openTaskDialog(null, { circuitId: cts.circuitId, nodeId: cts.congregationId, onDone: refreshCurrentView });
      }
      return;
    }
    if (action === 'new-district-note' || action === 'new-district-question') {
      var ns = parseHash();
      var circ = ns.circuitId ? await CWJournal.nodes.get(ns.circuitId) : null;
      if (!circ || circ.kind !== 'circuit') return;
      var dScope = await noteScope(circ);
      if (dScope.readonly) { notify(t(dScope.readonlyKey)); return; }
      openNoteDialog(dScope, null, action === 'new-district-question' ? 'question' : 'note');
      return;
    }
    if (action === 'new-congregation-note' || action === 'new-congregation-question') {
      var cs = parseHash();
      var cong = cs.congregationId ? await CWJournal.nodes.get(cs.congregationId) : null;
      if (!cong || !isHostNode(cong)) return;
      var cScope = await noteScope(cong);
      if (cScope.readonly) { notify(t(cScope.readonlyKey)); return; }
      openNoteDialog(cScope, null, action === 'new-congregation-question' ? 'question' : 'note');
      return;
    }
    if (action === 'new-visit') {
      var vs = parseHash();
      if (!vs.congregationId) return;
      var today = todayIso();
      var vNode = await CWJournal.nodes.get(vs.congregationId);
      openVisitDialog({
        title: t('j.dialog.new_visit'), from: today, to: today,
        planner: vNode ? { node: vNode } : null,
        /* Связь с Клиндарием — тот же слот J9a, что и кнопка на экране
         * посещения. Не записалась — свежее (пустое) посещение убирается,
         * чтобы не осталось «полусозданного» состояния. */
        onSave: async function (f, tt, entryId) {
          var id = await CWJournal.visits.add({ nodeId: vs.congregationId, dateFrom: f, dateTo: tt });
          if (!entryId) return id;
          try { await CWJournal.planner.set(id, entryId); }
          catch (err) {
            try { await CWJournal.visits.remove(id); } catch (_) { /* остаётся без связи */ }
            throw err;
          }
          return id;
        },
        onDone: function (id) { location.hash = CWJournalRoute.build.visit(vs.circuitId, vs.congregationId, id); },
      });
      return;
    }
    if (action === 'new-circuit') {
      openNodeDialog({
        title: t('j.dialog.new_circuit'),
        initialValue: '',
        onSave: async function (value) {
          var id = await CWJournal.nodes.add({ kind: 'circuit', parentId: CWJournal.ROOT_PARENT, label: value });
          location.hash = '#districts/' + encodeURIComponent(id);
        },
      });
      return;
    }
    if (action === 'new-congregation') {
      var state = parseHash();
      if (!state.circuitId) return;
      openNodeDialog({
        title: t('j.dialog.new_congregation'),
        initialValue: '',
        onSave: async function (value) {
          await CWJournal.nodes.add({ kind: 'congregation', parentId: state.circuitId, label: value });
          renderDistrictDetail(state.circuitId);
        },
      });
    }
  }

  /* Публикация для других файлов Журнала. */
  A.canonicalName = canonicalName;
  A.claimAndLink = claimAndLink;
  A.chip = chip;
  A.renderCircuitsList = renderCircuitsList;
  A.renderCongregationDetail = renderCongregationDetail;
  A.renderDistrictDetail = renderDistrictDetail;
  A.noteScope = noteScope;
  A.openNoteDialog = openNoteDialog;
  A.runAction = runAction;
  A.openRelocateDialog = openRelocateDialog;
})();
