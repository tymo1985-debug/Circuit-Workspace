/** Журнал — Обзор (O2): живая сводка стартового экрана.
 *
 * Данные — только публичные границы: снимок CWJournal.overview.read() (районы,
 * открытые задачи, перенос, активные проекты, посещения — отбор, порядок и
 * архивный контекст держит data.js) и CWJournal.roster.read() (собрания,
 * группы и предгруппы Журнала — плашки сводки; календарь не читается).
 * Точечно — CWJournal.nodes.get() для подписей не более чем девяти
 * показанных строк. Ничего не пишется и не кэшируется.
 *
 * Показ: не больше PREVIEW строк в секции, счётчик — полный. Ссылки — только
 * существующие маршруты; строка, для которой безопасного маршрута нет, в
 * превью не попадает.
 *
 * Асинхронность и J8: каждая отрисовка получает поколение
 * (overviewRenderSeq). Вставка в DOM — только если поколение последнее и
 * маршрут всё ещё #overview; отрисовка, собранная с раскрытым текстом, не
 * вставляется, если к моменту вставки сессия заблокирована. При старте
 * отрисовки в заблокированной сессии секции, где был раскрытый текст,
 * очищаются сразу — не дожидаясь чтения.
 *
 * Свежесть без опроса: CWJournal.integration.onChange
 * (записи и узлы, эта и соседние вкладки); CWDirectory.onChange и смена
 * блокировки приходят через app.js/protection.js в тот же renderOverview. */
(function () {
  'use strict';

  var A = self.CWJournalApp;

  /* Общие константы других файлов (объекты неизменяемы по смыслу). */
  var ICON = A.ICON;

  /* Функции других файлов — позднее связывание через CWJournalApp. */
  function $() { return A.$.apply(this, arguments); }
  function buildOverviewProjects() { return A.buildOverviewProjects.apply(this, arguments); }
  function capitalize() { return A.capitalize.apply(this, arguments); }
  function ddmm() { return A.ddmm.apply(this, arguments); }
  function esc() { return A.esc.apply(this, arguments); }
  function el() { return A.el.apply(this, arguments); }
  function formatRange() { return A.formatRange.apply(this, arguments); }
  function isLockedRow() { return A.isLockedRow.apply(this, arguments); }
  function isProtectedRow() { return A.isProtectedRow.apply(this, arguments); }
  function lockMark() { return A.lockMark.apply(this, arguments); }
  function nodeName() { return A.nodeName.apply(this, arguments); }
  function parseHash() { return A.parseHash.apply(this, arguments); }
  function seasonLabel() { return A.seasonLabel.apply(this, arguments); }
  function svg() { return A.svg.apply(this, arguments); }
  function t() { return A.t.apply(this, arguments); }
  function textOr() { return A.textOr.apply(this, arguments); }
  function todayIso() { return A.todayIso.apply(this, arguments); }
  function visitStatusView() { return A.visitStatusView.apply(this, arguments); }
  function errorMessage() { return A.errorMessage.apply(this, arguments); }
  function notify() { return A.notify.apply(this, arguments); }
  function noteScope() { return A.noteScope.apply(this, arguments); }
  function openNoteDialog() { return A.openNoteDialog.apply(this, arguments); }
  function refreshCurrentView() { return A.refreshCurrentView.apply(this, arguments); }
  function runAction() { return A.runAction.apply(this, arguments); }
  function areTasksMasked() { return A.areTasksMasked.apply(this, arguments); }
  function maskedTitleHtml() { return A.maskedTitleHtml.apply(this, arguments); }
  function syncMaskButtons() { return A.syncMaskButtons.apply(this, arguments); }

  var PREVIEW = 3;
  var OV_ICON = {
    carry: '<path d="M4 21V4h11l-1.5 4L15 12H4"/>',
    task: '<path d="m3 8 3 3 5-5"/><path d="m3 17 3 3 5-5"/><path d="M14 8h7M14 18h7"/>',
    visit: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/>',
  };
  /* Секции со строками, где может оказаться раскрытый текст (J8). */
  var PLAIN_BOXES = ['overviewTasks', 'overviewProjects'];

  var overviewRenderSeq = 0;
  var overviewUi = { loaded: false, bound: false };

  function isCurrent(gen) { return gen === overviewRenderSeq && parseHash().route === 'overview'; }
  function unlocked() { return !!CWJournal.protection.isUnlocked(); }
  function plainIn(list) { return list.some(function (r) { return isProtectedRow(r) && !isLockedRow(r); }); }

  /* ═══ Сводка ═══════════════════════════════════════════════════════════ */
  function statItem(labelKey, value, href, title) {
    var label = t(labelKey);
    var item = el(href ? 'a' : 'span', 'j-ovstat');
    if (href) item.href = href;
    if (title) item.title = title;
    /* Доступное имя начинается с видимого текста «5 Районы» (WCAG 2.5.3,
       аудит 08, п.13); подсказка, если есть, идёт после. */
    item.setAttribute('aria-label', value + ' ' + label + (title ? ': ' + title : ''));
    item.appendChild(el('b', 'j-ovstat__value', value));
    item.appendChild(el('span', 'j-ovstat__label', label));
    return item;
  }
  /** Плашки сводки: районы — из снимка Обзора, остальные — из состава
   *  Журнала (R1). Не прочитано — «—» с подсказкой, пока читается — «…». */
  function buildStats(data, failed, roster) {
    var frag = document.createDocumentFragment();
    var circuits = failed ? '—' : data ? String(data.circuits.length) : '…';
    frag.appendChild(statItem('j.nav.districts', circuits, '#districts', failed ? t('j.overview.unavailable') : null));
    [['congregations', 'j.overview.stat.congregations', '#roster'],
     ['groups', 'j.overview.stat.groups', '#roster/groups'],
     ['pregroups', 'j.overview.stat.pregroups', '#roster/pregroups']].forEach(function (x) {
      var value = failed ? '—' : roster ? String(roster[x[0]].length) : '…';
      frag.appendChild(statItem(x[1], value, x[2], failed ? t('j.overview.unavailable') : null));
    });
    return frag;
  }

  /* ═══ Строки ═══════════════════════════════════════════════════════════ */
  function linkRow(href, icon, accent) {
    var row = el('a', 'j-row j-row--link j-ovrow');
    row.href = href;
    var ico = el('div', 'j-row__ico' + (accent ? ' j-row__ico--accent' : ''));
    ico.innerHTML = svg(icon);
    row.appendChild(ico);
    return row;
  }
  function finishRow(row, body) {
    row.appendChild(body);
    var end = el('div', 'j-row__end');
    end.innerHTML = svg(ICON.chevron, 'width="18" height="18"');
    row.appendChild(end);
    return row;
  }
  function textTitle(r) {
    var p = el('p', 'j-row__title' + (isLockedRow(r) ? ' u-muted' : ''), textOr(r, 'body'));
    if (isProtectedRow(r)) p.insertAdjacentHTML('beforeend', lockMark(r));
    return p;
  }
  function meta(parts) {
    var m = el('p', 'j-row__meta');
    parts.filter(Boolean).forEach(function (part, i) {
      if (i) m.appendChild(el('span', 'j-dot', '·'));
      if (typeof part === 'string') m.appendChild(el('span', '', part)); else m.appendChild(part);
    });
    return m;
  }
  function label(nodes, id) { var n = nodes[id]; return n ? nodeName(n) : ''; }

  /** Существующий маршрут посещения — как у поиска (destFor): посещение
   *  собрания открывается само, группы/предгруппы — вкладкой «Посещения»
   *  собрания-родителя. Нет контекста — null (строка не показывается). */
  function visitDest(item) {
    if (!item || !item.circuitId || !item.congregationId) return null;
    if (item.nodeKind === 'congregation' || item.congregationId === item.nodeId) return CWJournalRoute.build.visit(item.circuitId, item.congregationId, item.visit.id);
    if (item.nodeKind === 'group' || item.nodeKind === 'pregroup') return CWJournalRoute.build.visits(item.circuitId, item.congregationId);
    return null;
  }

  function taskRow(r, nodes, today, masked) {
    var row = linkRow(CWJournalRoute.build.task(r.id), OV_ICON.task, false);
    var body = el('div', 'j-row__body');
    if (masked) body.insertAdjacentHTML('beforeend', maskedTitleHtml()); else body.appendChild(textTitle(r));
    var due = null;
    if (r.dueDate) due = el('span', 'md-status ' + (r.dueDate <= today ? 'md-status-important' : 'md-status-normal'), t('j.task.due_short').replace('%s', ddmm(r.dueDate)));
    body.appendChild(meta([due, label(nodes, r.nodeId)]));
    return finishRow(row, body);
  }
  function visitRow(item, dest, nodes) {
    var v = item.visit;
    var row = linkRow(dest, OV_ICON.visit, false);
    var body = el('div', 'j-row__body');
    var name = label(nodes, item.nodeId);
    var title = el('p', 'j-row__title');
    title.appendChild(el('b', '', (name ? name + ' — ' : '') + capitalize(seasonLabel(v.dateFrom))));
    body.appendChild(title);
    var status = el('span', '');
    status.innerHTML = visitStatusView(v).html;
    body.appendChild(meta([formatRange(v.dateFrom, v.dateTo, true), status]));
    return finishRow(row, body);
  }

  function hint(key) { return el('p', 'j-sec__hint', t(key)); }

  /* ═══ Баннер ближайшего посещения (J10) ═══════════════════════════════════
   * Показывается только при реальном открытом посещении с датой начала не
   * раньше сегодня — ничего «для красоты» не выводится. Клик открывает
   * посещение (для группы/предгруппы — вкладку «Посещения» собрания-
   * родителя, как и остальной Обзор). */
  function nearestUpcoming(visits, today) {
    var open = visits.filter(function (x) { return x.visit.status === 'open' && x.visit.dateFrom >= today; });
    if (!open.length) return null;
    open.sort(function (a, b) { return a.visit.dateFrom < b.visit.dateFrom ? -1 : a.visit.dateFrom > b.visit.dateFrom ? 1 : 0; });
    return open[0];
  }
  async function renderNextVisitBanner(data, today, gen) {
    var box = $('#overviewNextVisit');
    var item = data ? nearestUpcoming(data.visits, today) : null;
    var dest = item ? visitDest(item) : null;
    if (!item || !dest) { if (isCurrent(gen)) { box.hidden = true; box.replaceChildren(); } return; }
    var node = await CWJournal.nodes.get(item.nodeId);
    if (!isCurrent(gen)) return;
    var name = node ? nodeName(node) : '';
    box.innerHTML = '<a class="md-banner" href="' + dest + '">' +
      '<span class="md-banner__icon">' + svg(OV_ICON.visit, 'width="20" height="20"') + '</span>' +
      '<div class="md-banner__body">' +
      '<p class="md-banner__title">' + esc((name ? name + ' — ' : '') + capitalize(seasonLabel(item.visit.dateFrom))) + '</p>' +
      '<p class="j-banner__text">' + esc(formatRange(item.visit.dateFrom, item.visit.dateTo, true)) + '</p>' +
      '</div></a>';
    box.hidden = false;
  }

  /** Все секции — во фрагменты, без вставки. */
  async function buildSections(data) {
    var visits = data.visits.map(function (x) { return { item: x, dest: visitDest(x) }; }).filter(function (x) { return !!x.dest; });
    var tasks = data.tasks;

    var taskShown = tasks.slice(0, PREVIEW), visitShown = visits.slice(0, PREVIEW);
    var ids = {};
    taskShown.forEach(function (r) { ids[r.nodeId] = true; });
    visitShown.forEach(function (x) { ids[x.item.nodeId] = true; });
    var nodes = {};
    await Promise.all(Object.keys(ids).map(async function (id) { nodes[id] = await CWJournal.nodes.get(id); }));

    var today = todayIso();
    var out = { plain: {} };
    var f;

    /* O4/O5: здесь только задачи района; текст скрыт, пока не нажат «глаз».
       Задач и пунктов «на следующее посещение» собраний, групп и предгрупп
       на Обзоре нет вовсе — они в карточках объектов (решение 22.10.2026). */
    var masked = areTasksMasked();
    f = document.createDocumentFragment();
    taskShown.forEach(function (r) { f.appendChild(taskRow(r, nodes, today, masked)); });
    out.tasks = { count: tasks.length, content: tasks.length ? f : hint('j.overview.empty_tasks') };
    out.plain.overviewTasks = !masked && plainIn(taskShown);

    out.projects = await buildOverviewProjects(data, PREVIEW);
    out.plain.overviewProjects = plainIn(data.projects.slice(0, PREVIEW));

    f = document.createDocumentFragment();
    visitShown.forEach(function (x) { f.appendChild(visitRow(x.item, x.dest, nodes)); });
    out.visits = { count: visits.length, content: visits.length ? f : hint('j.overview.empty_visits') };
    return out;
  }

  /* ═══ Вставка ══════════════════════════════════════════════════════════ */
  var SECTIONS = [['tasks', 'overviewTasks'], ['projects', 'overviewProjects'], ['visits', 'overviewVisits']];

  function setSection(box, count, content, busy) {
    $('#' + box + 'Count').textContent = count;
    var sec = $('#' + box + 'Sec');
    if (busy) sec.setAttribute('aria-busy', 'true'); else sec.removeAttribute('aria-busy');
    if (content) $('#' + box).replaceChildren(content); else $('#' + box).replaceChildren();
  }
  function showLoading() {
    $('#overviewStats').replaceChildren(buildStats(null, false, null));
    SECTIONS.forEach(function (s) { setSection(s[1], '…', null, true); });
    syncMaskButtons();
    $('#overviewNextVisit').hidden = true;
  }
  /** Заблокировано: секции, где был раскрытый текст, очищаются сразу. */
  function dropPlain() {
    PLAIN_BOXES.forEach(function (id) {
      var box = $('#' + id);
      if (box && box.hasAttribute('data-ov-plain')) { box.replaceChildren(); box.removeAttribute('data-ov-plain'); }
    });
  }
  /* Честное пустое состояние (аудит 09, U1): в Журнале нет ни одного района —
     ни рабочего, ни архивного. Нулевые плашки и три пустые секции «района,
     которого нет» заменяет приглашение создать первый район: тот же блок и
     то же действие, что в «Районах» (districts.js, renderCircuitsList). */
  function showEmpty(on) {
    var box = $('#overviewEmpty');
    if (!box) return;
    box.replaceChildren();
    if (on) {
      var wrap = el('div', 'md-emptystate');
      var icon = el('div', 'md-emptystate__icon');
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = svg(ICON.circuit, 'width="32" height="32"');
      wrap.appendChild(icon);
      wrap.appendChild(el('p', 'md-emptystate__title', t('j.empty.circuits_title')));
      wrap.appendChild(el('p', 'md-emptystate__text', t('j.empty.circuits_text')));
      var btn = el('button', 'md-btn md-btn-filled', t('j.fab.new_circuit'));
      btn.type = 'button';
      btn.addEventListener('click', function () { runAction('new-circuit'); });
      wrap.appendChild(btn);
      box.appendChild(wrap);
    }
    box.hidden = !on;
    $('#overviewStats').hidden = on;
    SECTIONS.forEach(function (s) { $('#' + s[1] + 'Sec').hidden = on; });
    if (on) $('#overviewNextVisit').hidden = true;
  }
  async function noCircuitsAtAll(data) {
    if (!data || data.circuits.length) return false;
    var root = await CWJournal.nodes.byParent(CWJournal.ROOT_PARENT);
    return !root.some(function (n) { return n.kind === 'circuit'; });
  }

  function commit(view, failed, data, roster, empty) {
    showEmpty(!!empty);
    $('#overviewStats').replaceChildren(buildStats(data, failed, roster));
    syncMaskButtons();
    SECTIONS.forEach(function (s) {
      var box = $('#' + s[1]);
      if (failed) {
        setSection(s[1], '—', hint('j.overview.unavailable'), false);
        box.removeAttribute('data-ov-plain');
        return;
      }
      setSection(s[1], String(view[s[0]].count), view[s[0]].content, false);
      if (view.plain[s[1]]) box.setAttribute('data-ov-plain', ''); else box.removeAttribute('data-ov-plain');
    });
    overviewUi.loaded = true;
  }

  async function renderOverview() {
    var gen = ++overviewRenderSeq;
    if (!unlocked()) dropPlain();
    if (!overviewUi.loaded) showLoading();
    var data = null, roster = null, failed = false;
    try {
      data = await CWJournal.overview.read();
      roster = await CWJournal.roster.read();
    } catch (e) {
      failed = true;
      console.error('Журнал: данные Обзора не прочитаны', e);
    }
    if (!isCurrent(gen)) return;
    var view = null, empty = false;
    if (!failed) {
      try { view = await buildSections(data); } catch (e) {
        failed = true;
        console.error('Журнал: Обзор не собран', e);
      }
      if (!failed) { try { empty = await noCircuitsAtAll(data); } catch (e) { empty = false; } }
    }
    if (!isCurrent(gen)) return;
    // Собрано с раскрытым текстом, а сессия уже заблокирована — не вставлять:
    // отрисовку без текста запустила смена блокировки.
    if (view && Object.keys(view.plain).some(function (k) { return view.plain[k]; }) && !unlocked()) return;
    await renderNextVisitBanner(failed ? null : data, todayIso(), gen);
    if (!isCurrent(gen)) return;
    commit(view, failed, data, roster, empty);
  }

  /* ═══ Обзор узла (0.27.0): вкладка «Обзор» собрания и группы ════════════
   * Только чтение через публичные фасады CWJournal: visits.byNode,
   * carry.openForNode/markedIn, tasks.list, congregationNotes.list.
   * Единственная запись — visits.complete по явному нажатию в подсказке
   * «Посещение закончилось…» (решение Алекса 20.10.2026: подсказка с
   * подтверждением, без автозавершения). Календарь не читается.
   * J8: строки берутся из раскрывающих фасадов; собранное с раскрытым
   * текстом не вставляется, если к моменту вставки сессия заблокирована. */
  var NODE_PREVIEW = 5;
  var nodeOvSeq = 0;

  function nodeOvCurrent(gen, nodeId) {
    var st = parseHash();
    return gen === nodeOvSeq && st.congregationId === nodeId && !st.visitId && (st.congTab || 'overview') === 'overview';
  }
  function secHead(titleText, count, moreHref) {
    var head = el('div', 'j-sec__head');
    head.appendChild(el('span', 'j-sec__title', titleText));
    if (count != null) head.appendChild(el('span', 'j-sec__count', String(count)));
    if (moreHref) {
      var a = el('a', 'j-sec__more', t('j.link.all'));
      a.href = moreHref;
      head.appendChild(a);
    }
    return head;
  }
  function pickVisit(list, today) {
    var live = list.filter(function (v) { return v.status !== 'archived'; });
    var current = live.filter(function (v) { return v.status === 'open' && v.dateFrom <= today && v.dateTo >= today; })[0];
    if (current) return { visit: current, key: 'j.nov.current' };
    var upcoming = live.filter(function (v) { return v.status === 'open' && v.dateFrom > today; });
    if (upcoming.length) return { visit: upcoming[upcoming.length - 1], key: 'j.nov.upcoming' };
    var past = live.filter(function (v) { return v.dateFrom <= today; })[0];
    return past ? { visit: past, key: 'j.nov.last' } : null;
  }
  function endedHint(visit, node) {
    var box = el('div', 'md-banner md-banner--warn j-nov__hint');
    box.innerHTML = '<span class="md-banner__icon">' + svg(OV_ICON.visit, 'width="20" height="20"') + '</span>';
    var body = el('div', 'md-banner__body');
    body.appendChild(el('p', 'md-banner__title', t('j.nov.ended_title').replace('%s', formatRange(visit.dateTo, visit.dateTo, false))));
    body.appendChild(el('p', 'j-banner__text', capitalize(seasonLabel(visit.dateFrom)) + ' · ' + t('j.nov.ended_text')));
    box.appendChild(body);
    var actions = el('div', 'md-banner__actions');
    var btn = el('button', 'md-btn md-btn-tonal', t('j.action.complete'));
    btn.type = 'button';
    btn.addEventListener('click', async function () {
      btn.disabled = true;
      try { await CWJournal.visits.complete(visit.id); }
      catch (err) { btn.disabled = false; notify(errorMessage(err)); return; }
      refreshCurrentView();
    });
    actions.appendChild(btn);
    box.appendChild(actions);
    return box;
  }

  async function renderNodeOverview(node) {
    var gen = ++nodeOvSeq;
    var box = $('#congNodeOverview');
    if (!box) return;
    if (!unlocked() && box.querySelector('[data-plain]')) box.replaceChildren();
    var today = todayIso();
    var visits, carry, tasks, notes, scope, childCarry = [];
    try {
      visits = await CWJournal.visits.byNode(node.id);
      carry = await CWJournal.carry.openForNode(node.id);
      /* O5: у вложенной группы/предгруппы своей страницы нет — её пункты
         «на следующее посещение» видны здесь, в карточке собрания-родителя. */
      if (node.kind === 'congregation') {
        var kids = (await CWJournal.nodes.byCircuit(node.circuitId)).filter(function (n) {
          return n.parentId === node.id && (n.kind === 'group' || n.kind === 'pregroup') && n.status !== 'archived';
        });
        for (var k = 0; k < kids.length; k++) {
          var kv = {};
          (await CWJournal.visits.byNode(kids[k].id)).forEach(function (v) { kv[v.id] = v; });
          (await CWJournal.carry.openForNode(kids[k].id)).forEach(function (r) {
            var o = kv[r.fields.visitId];
            if (o && o.status !== 'archived') childCarry.push({ row: r, origin: o, child: kids[k] });
          });
        }
      }
      tasks = (await CWJournal.tasks.list()).filter(function (r) { return r.nodeId === node.id; });
      notes = await CWJournal.congregationNotes.list(node.id);
      scope = await noteScope(node);
    } catch (err) {
      if (nodeOvCurrent(gen, node.id)) box.replaceChildren(hint('j.overview.unavailable'));
      return;
    }
    var visitById = {};
    visits.forEach(function (v) { visitById[v.id] = v; });
    carry = carry.filter(function (r) { var o = visitById[r.fields.visitId]; return o && o.status !== 'archived'; });
    var openTasks = tasks.filter(function (r) { return r.status !== 'done'; });
    var picked = pickVisit(visits, today);
    var marked = picked ? await CWJournal.carry.markedIn(picked.visit.id) : [];
    var childRows = childCarry.map(function (x) { return x.row; });
    var plain = plainIn(carry) || plainIn(childRows) || plainIn(openTasks.slice(0, NODE_PREVIEW)) || plainIn(notes.slice(0, 3));
    if (!nodeOvCurrent(gen, node.id)) return;
    if (plain && !unlocked()) return;

    var f = document.createDocumentFragment();
    var circuitId = node.circuitId;

    /* На следующее посещение (O5) — первым и выделенным: открыл карточку —
       сразу видно, что сделать в следующий раз. Свои пункты + пункты
       вложенных групп/предгрупп (с подписью; ведут на «Посещения»
       собрания, как и остальной Журнал для вложенных групп). */
    var total = carry.length + childCarry.length;
    var csec = el('div', 'j-sec j-sec--next');
    var chead = secHead(t('j.nov.carry_title'), total, null);
    var flag = el('span', 'j-sec__ico');
    flag.innerHTML = svg(OV_ICON.carry, 'width="18" height="18"');
    chead.insertBefore(flag, chead.firstChild);
    csec.appendChild(chead);
    if (!total) csec.appendChild(hint('j.nov.carry_empty'));
    carry.forEach(function (r) {
      var o = visitById[r.fields.visitId];
      var crow = linkRow(CWJournalRoute.build.visit(circuitId, node.id, o.id), OV_ICON.carry, true);
      var cb = el('div', 'j-row__body');
      cb.appendChild(textTitle(r));
      cb.appendChild(meta([capitalize(seasonLabel(o.dateFrom))]));
      csec.appendChild(finishRow(crow, cb));
    });
    childCarry.forEach(function (x) {
      var crow = linkRow(CWJournalRoute.build.visits(circuitId, node.id), OV_ICON.carry, true);
      var cb = el('div', 'j-row__body');
      cb.appendChild(textTitle(x.row));
      var who = t(x.child.kind === 'pregroup' ? 'j.search.kind.pregroup' : 'j.search.kind.group') + ' ' + nodeName(x.child);
      cb.appendChild(meta([capitalize(who), capitalize(seasonLabel(x.origin.dateFrom))]));
      csec.appendChild(finishRow(crow, cb));
    });
    if (plainIn(carry) || plainIn(childRows)) csec.setAttribute('data-plain', '');
    f.appendChild(csec);

    /* Быстрые действия. */
    var quick = el('div', 'j-chip-row j-nov__quick');
    [['j.dnote.new_note', function () { openNoteDialog(scope, null, 'note'); }],
     ['j.dnote.new_question', function () { openNoteDialog(scope, null, 'question'); }],
     ['j.task.new', function () { runAction('new-congregation-task'); }]].forEach(function (q) {
      var b = el('button', 'md-btn md-btn-tonal', t(q[0]));
      b.type = 'button';
      b.disabled = !!scope.readonly && q[0] !== 'j.task.new';
      b.addEventListener('click', q[1]);
      quick.appendChild(b);
    });
    f.appendChild(quick);

    /* Подсказки о завершении: открытые посещения, чьи даты прошли. */
    visits.filter(function (v) { return v.status === 'open' && v.dateTo < today; })
      .forEach(function (v) { f.appendChild(endedHint(v, node)); });

    /* Текущее / ближайшее / последнее посещение + итоги. */
    var vsec = el('div', 'j-sec');
    if (picked) {
      var v = picked.visit;
      vsec.appendChild(secHead(t(picked.key), null, null));
      var row = linkRow(CWJournalRoute.build.visit(circuitId, node.id, v.id), OV_ICON.visit, true);
      var body = el('div', 'j-row__body');
      var title = el('p', 'j-row__title');
      title.appendChild(el('b', '', capitalize(seasonLabel(v.dateFrom))));
      body.appendChild(title);
      var status = el('span', '');
      status.innerHTML = visitStatusView(v).html;
      body.appendChild(meta([formatRange(v.dateFrom, v.dateTo, true), status]));
      var fromVisit = tasks.filter(function (r) { return r.fields && r.fields.visitId === v.id; }).length;
      body.appendChild(meta([t('j.nov.summary_line').replace('%d', String(fromVisit)).replace('%d', String(marked.length))]));
      vsec.appendChild(finishRow(row, body));
      var last = visits.filter(function (x) { return x.status !== 'archived' && x.dateFrom <= today; })[0];
      vsec.appendChild(el('p', 'j-sec__hint', t('j.nov.facts').replace('%d', String(visits.length))
        .replace('%s', last ? formatRange(last.dateFrom, last.dateTo, true) : '—')));
    } else {
      vsec.appendChild(secHead(t('j.tab.visits'), 0, null));
      vsec.appendChild(hint('j.nov.no_visits'));
      var add = el('button', 'md-btn md-btn-filled', t('j.fab.new_visit'));
      add.type = 'button';
      add.addEventListener('click', function () { runAction('new-visit'); });
      vsec.appendChild(add);
    }
    f.appendChild(vsec);

    /* Открытые задачи. */
    if (openTasks.length) {
      var tsec = el('div', 'j-sec');
      tsec.appendChild(secHead(t('j.section.tasks_open'), openTasks.length, CWJournalRoute.build.congTasks(circuitId, node.id)));
      var nodesMap = {}; nodesMap[node.id] = null;
      openTasks.slice(0, NODE_PREVIEW).forEach(function (r) { tsec.appendChild(taskRow(r, nodesMap, today)); });
      if (plainIn(openTasks.slice(0, NODE_PREVIEW))) tsec.setAttribute('data-plain', '');
      f.appendChild(tsec);
    }

    /* Последние записи узла. */
    if (notes.length) {
      var nsec = el('div', 'j-sec');
      var entriesHref = CWJournalRoute.build.congEntries(circuitId, node.id);
      nsec.appendChild(secHead(t('j.nov.notes_title'), notes.length, entriesHref));
      notes.slice(0, 3).forEach(function (r) {
        var nrow = linkRow(entriesHref, OV_ICON.task, false);
        nrow.querySelector('.j-row__ico').innerHTML = svg('<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>');
        var nb = el('div', 'j-row__body');
        nb.appendChild(textTitle(r));
        nb.appendChild(meta([t(r.type === 'question' ? 'j.dnote.type_question' : 'j.dnote.type_note')]));
        nsec.appendChild(finishRow(nrow, nb));
      });
      if (plainIn(notes.slice(0, 3))) nsec.setAttribute('data-plain', '');
      f.appendChild(nsec);
    }

    box.replaceChildren(f);
  }

  function onSourceChange() { if (parseHash().route === 'overview') renderOverview(); }

  /** Подписки — один раз, до первой отрисовки маршрута (app.js). */
  function wireOverviewChrome() {
    if (overviewUi.bound) return;
    overviewUi.bound = true;
    CWJournal.integration.onChange(onSourceChange);
  }

  /* Публикация для других файлов Журнала. */
  A.dropPlain = dropPlain;
  A.renderOverview = renderOverview;
  A.renderNodeOverview = renderNodeOverview;
  A.wireOverviewChrome = wireOverviewChrome;
})();
