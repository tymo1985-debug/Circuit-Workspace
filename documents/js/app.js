/**
 * Документы — библиотека шаблонов и общий редактор.
 *
 * ЧТО ЭТОТ МОДУЛЬ ЕСТЬ И ЧЕГО В НЁМ НЕТ. Он не хранит ничего своего: данные
 * лежат в общем слое (`CWDB.templates` + системные тексты в
 * `shared/templates/builtin.js`), а модуль — это интерфейс к ним. Поэтому
 * своего localStorage-ключа у него нет вовсе, и в резервной копии он
 * представлен хранилищем `templates`, а не собственными данными.
 *
 * ГРАНИЦА, КОТОРУЮ НЕЛЬЗЯ РАЗМЫВАТЬ: здесь правится текст, ПРИНАДЛЕЖАЩИЙ
 * ПОЛЬЗОВАТЕЛЮ. Письмо «Назначений» и формуляры Школы пионеров сюда не
 * попадают и попадать не должны — их формулировку правит носитель языка в
 * словаре, а не пользователь в браузере.
 *
 * ЯЗЫК ИНТЕРФЕЙСА И ЯЗЫК ДОКУМЕНТА — РАЗНЫЕ ВЕЩИ. Секретарь может работать в
 * польском интерфейсе и править украинское письмо; переключатель языка
 * документа отдельный и на интерфейс не влияет.
 */
(function () {
  'use strict';

  var MODULE_ID = 'documents';

  var $ = function (sel) { return document.querySelector(sel); };
  var t = function (key, vars) { return self.CWI18n ? self.CWI18n.t(key, vars) : key; };

  /* Общий диалог вместо alert/confirm/prompt браузера (аудит 09 U5, срез 4;
     shared/dialog.js). Нет CWDialog — сообщение пропускается, на вопрос ответ
     «нет»: без согласия ничего не выполняется. undo — обратимое удаление:
     сразу и «Отменить» 10 с. */
  var dialog = {
    alert: function (m) { return self.CWDialog ? self.CWDialog.alert(m) : Promise.resolve(); },
    confirm: function (m, o) { return self.CWDialog ? self.CWDialog.confirm(m, o) : Promise.resolve(false); },
    prompt: function (m, o) { return self.CWDialog ? self.CWDialog.prompt(m, o) : Promise.resolve(null); },
    undo: function (m, run) { if (self.CWDialog) self.CWDialog.toast(m, { onAction: run }); },
  };

  var state = { screen: 'library', filter: 'all', search: '' };

  /* Общий редактор (shared/doc-editor.js); создаётся в boot(). */
  var editor = null;

  /* ─────────────────────────  Вспомогательное  ───────────────────────── */

  /* Делегирование в общий слой (28.08.2026). Своя редакция убрана: их было
     шесть, и они расходились — три экранировали апостроф, три нет.
     Обоснование набора символов — в шапке shared/escape.js. */
  function escapeHtml(s) {
    return self.CWEscape.html(s);
  }

  function status(key) {
    var el = $('#saveStatus');
    if (el) el.textContent = key ? t(key) : '';
  }

  function templates() {
    return self.CWTemplates && self.CWTemplates.all ? self.CWTemplates.all() : [];
  }

  /** Вид документа выводится из контекста: …letter / …email / …salutation. */
  function kindOf(tpl) {
    var ctx = String(tpl.context || '');
    if (/\.email$/.test(ctx)) return { key: 'doc.kind.email', icon: 'mail' };
    if (/\.(salutation|greeting|closing)$/.test(ctx)) return { key: 'doc.kind.salutation', icon: 'lines' };
    return { key: 'doc.kind.letter', icon: 'page' };
  }

  function moduleLabel(tpl) {
    return tpl.module ? t('module.' + tpl.module + '.title') : '';
  }

  function icon(name) {
    if (name === 'mail') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
    if (name === 'lines') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h10M4 18h7"/></svg>';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v5h5"/><path d="M19 8v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7z"/></svg>';
  }

  /* ─────────────────────────  Библиотека  ───────────────────────── */

  var FILTERS = [
    { key: 'all', label: 'doc.filter_all' },
    { key: 'congress-project', label: 'module.congress-project.title' },
    { key: 'circuit-planner', label: 'module.circuit-planner.title' },
    { key: 'pioneer-school', label: 'module.pioneer-school.title' },
    { key: 'journal', label: 'module.journal.title' },
    { key: 'custom', label: 'doc.filter_custom' },
  ];

  /* Модульные чипы убраны: список сгруппирован по модулям (renderList).
     Остался один переключатель «Изменённые» — state.filter 'custom' ↔ 'all'. */
  function renderFilters() {
    $('#filters').innerHTML = FILTERS.filter(function (f) { return f.key === 'custom'; }).map(function (f) {
      var on = state.filter === f.key;
      return '<button type="button" class="md-chip' + (on ? ' selected' : '') + '"'
        + ' aria-pressed="' + on + '" data-filter="' + f.key + '">' + escapeHtml(t(f.label)) + '</button>';
    }).join('');
  }

  function matches(tpl) {
    if (state.filter === 'custom' && !tpl.custom) return false;
    if (state.filter !== 'all' && state.filter !== 'custom' && tpl.module !== state.filter) return false;
    if (!state.search) return true;
    var q = state.search.toLowerCase();
    if (self.CWDocEditor.nameOf(tpl).toLowerCase().indexOf(q) >= 0) return true;
    var tr = tpl.translations || {};
    return Object.keys(tr).some(function (lang) {
      var entry = tr[lang] || {};
      return String(entry.body || '').toLowerCase().indexOf(q) >= 0;
    });
  }

  function renderList() {
    var rows = templates().filter(matches).sort(function (a, b) {
      return (a.module || '').localeCompare(b.module || '') || self.CWDocEditor.nameOf(a).localeCompare(self.CWDocEditor.nameOf(b));
    });
    if (!rows.length) {
      $('#list').innerHTML = '<div class="md-empty">' + escapeHtml(t('doc.nothing_found')) + '</div>';
      return;
    }
    var groups = [], byKey = {};
    rows.forEach(function (tpl) {
      var k = tpl.module || '';
      if (!byKey[k]) { byKey[k] = { key: k, label: moduleLabel(tpl) || '—', rows: [] }; groups.push(byKey[k]); }
      byKey[k].rows.push(tpl);
    });
    /* Раскрыта по умолчанию первая группа; при активном поиске/фильтре —
       непосещённые группы тоже раскрываются, чтобы находки не прятались.
       Explicit-состояние в state.openGroups (ключ группы -> true/false)
       пишется ТОЛЬКО кликом по заголовку и с этого момента всегда побеждает
       автораскрытие — иначе повторный рендер (ещё одна буква в поиске)
       снова принудительно открывал бы то, что пользователь только что
       закрыл руками, и клик «на закрытие» выглядел бы нерабочим. */
    var autoOpen = !!state.search || state.filter !== 'all';
    if (!state.openGroups) { state.openGroups = {}; if (groups[0]) state.openGroups[groups[0].key] = true; }
    $('#list').innerHTML = groups.map(function (g) {
      var open = Object.prototype.hasOwnProperty.call(state.openGroups, g.key) ? state.openGroups[g.key] : autoOpen;
      return '<div class="doc-group" data-group="' + escapeHtml(g.key) + '">'
        + '<button type="button" class="doc-group__head" data-group-toggle="' + escapeHtml(g.key) + '" aria-expanded="' + open + '">'
        + '<span class="doc-group__name">' + escapeHtml(g.label) + '</span>'
        + '<span class="doc-group__count">' + g.rows.length + '</span></button>'
        + '<div class="doc-group__rows"' + (open ? '' : ' hidden') + '>' + g.rows.map(rowHtml).join('') + '</div></div>';
    }).join('');
  }

  function rowHtml(tpl) {
    {
      var kind = kindOf(tpl);
      var tr = tpl.translations || {};
      var pills = Object.keys(tr).map(function (lang) {
        var filled = !!(tr[lang] && tr[lang].body);
        return '<span class="lang-pill ' + (filled ? 'lang-pill--filled' : 'lang-pill--pending') + '">'
          + escapeHtml(lang.toUpperCase()) + '</span>';
      }).join('');
      var pages = (tpl.pages || []).length;
      var meta = escapeHtml(t(kind.key))
        + (pages ? ' · ' + escapeHtml(t('doc.extra_pages', { n: pages })) : '');
      return '<button type="button" class="doc-row" data-open="' + escapeHtml(tpl.id) + '">'
        + '<span class="doc-row__icon" aria-hidden="true">' + icon(kind.icon) + '</span>'
        + '<span><span class="doc-row__name">' + escapeHtml(self.CWDocEditor.nameOf(tpl)) + '</span>'
        + '<span class="doc-row__meta">' + escapeHtml(meta) + '</span>'
        + '<span class="doc-row__langs">' + pills + '</span></span>'
        + '<span class="doc-status doc-status--' + (tpl.custom ? 'custom' : 'system') + '">' + escapeHtml(t(tpl.custom ? 'doc.badge_custom' : 'doc.badge_system')) + '</span>'
        + '</button>';
    }
  }

  /* ─────────────────────────  Архив  ─────────────────────────
     Второй раздел модуля: документы, которые УЖЕ покинули приложение.
     Отличие от библиотеки принципиальное и потому вынесено в отдельный экран:
     в библиотеке текст правится, здесь он неизменен. Редактирования тут нет
     вообще — только чтение, копирование и удаление записи.

     Группировка по сущности, а не плоский список: все бумаги одного визита
     нужны вместе, а плоский список из сотен писем нечитаем (правило из
     docs/documents/00-proposal.md, раздел 11). */

  /* entityKey — узкий отбор «документы одной сущности» по глубокой ссылке
     (#archive/<module>/<entity>/<id>); снимается любым чипом фильтра. */
  var archive = { rows: null, search: '', filter: 'all', loading: false, entityKey: null };

  var ARCHIVE_FILTERS = [
    { key: 'all', label: 'doc.filter_all' },
    { key: 'congress-project', label: 'module.congress-project.title' },
    { key: 'circuit-planner', label: 'module.circuit-planner.title' },
    { key: 'pioneer-school', label: 'module.pioneer-school.title' },
    { key: 'journal', label: 'module.journal.title' },
  ];

  function renderArchiveFilters() {
    $('#archiveFilters').innerHTML = ARCHIVE_FILTERS.map(function (f) {
      var on = archive.filter === f.key && !archive.entityKey;
      return '<button type="button" class="md-chip' + (on ? ' selected' : '') + '"'
        + ' aria-pressed="' + on + '" data-afilter="' + f.key + '">' + escapeHtml(t(f.label)) + '</button>';
    }).join('') + (archive.entityKey
      ? '<button type="button" class="md-chip selected" aria-pressed="true" data-afilter="' + escapeHtml(archive.filter) + '">'
        + escapeHtml(t('doc.archive_one_entity')) + ' ✕</button>'
      : '');
  }

  function archiveMatches(doc) {
    if (archive.entityKey && (doc.entityKey || '') !== archive.entityKey) return false;
    if (archive.filter !== 'all' && (doc.module || '') !== archive.filter) return false;
    if (!archive.search) return true;
    var q = archive.search.toLowerCase();
    return String(doc.entityTitle || '').toLowerCase().indexOf(q) >= 0
      || String(doc.subject || '').toLowerCase().indexOf(q) >= 0
      || self.CWDocsView.searchText(doc).toLowerCase().indexOf(q) >= 0;
  }

  /* Вид документа, подпись причины, текст для копирования и сама карточка
     снимка живут в общем `CWDocsView` (shared/docsview.js). Здесь эти
     четыре функции были СВОЕЙ копией — второй в проекте после Клиндария,
     и копии уже разошлись по вёрстке. 25.08.2026 модуль переведён на
     общий слой; отбор (`archiveMatches`) и группировка по сущностям
     остались здесь, потому что они принадлежат этому экрану. */

  function renderArchive() {
    var box = $('#archiveList');
    if (archive.loading) { box.innerHTML = '<div class="md-empty">' + escapeHtml(t('doc.archive_loading')) + '</div>'; return; }
    if (!archive.rows) { box.innerHTML = ''; return; }
    if (!archive.rows.length) { box.innerHTML = '<div class="md-empty">' + escapeHtml(t('doc.archive_empty')) + '</div>'; return; }

    var rows = archive.rows.filter(archiveMatches);
    if (!rows.length) { box.innerHTML = '<div class="md-empty">' + escapeHtml(t('doc.archive_nothing_found')) + '</div>'; return; }

    /* Группы идут в порядке свежести своего последнего документа: сверху то,
       чем занимались только что. */
    var groups = [];
    var index = {};
    rows.forEach(function (doc) {
      var key = doc.entityKey || (doc.ref ? [doc.ref.module, doc.ref.entity, doc.ref.id].join(':') : '');
      if (!index[key]) { index[key] = { key: key, docs: [], doc: doc }; groups.push(index[key]); }
      index[key].docs.push(doc);
    });

    box.innerHTML = groups.map(function (group) {
      var head = group.doc;
      var title = head.entityTitle || escapeHtml(t('doc.archive_entity_gone'));
      var meta = [
        head.module ? escapeHtml(t('module.' + head.module + '.title')) : '',
        escapeHtml(t('doc.archive_docs_count', { n: group.docs.length })),
      ].filter(Boolean).join(' · ');
      return '<section class="arc-group">'
        + '<h3 class="arc-group__title">' + escapeHtml(title) + '</h3>'
        + '<p class="arc-group__meta">' + escapeHtml(meta) + '</p>'
        + group.docs.map(self.CWDocsView.cardHtml).join('')
        + '</section>';
    }).join('');
  }

  function loadArchive(force) {
    if (!self.CWDocs || !self.CWDocs.available()) {
      archive.rows = [];
      renderArchive();
      return;
    }
    if (archive.rows && !force) { renderArchive(); return; }
    archive.loading = true;
    renderArchive();
    self.CWDocs.listAll().then(function (rows) {
      archive.loading = false;
      archive.rows = rows;
      renderArchive();
    }).catch(function (error) {
      console.error('Документы: не удалось прочитать архив', error);
      archive.loading = false;
      archive.rows = [];
      renderArchive();
    });
  }

  function openEditor(id) {
    editor.open(id).then(function (opened) {
      if (!opened) return;
      /* Пока перечитывалось хранилище, ушли в другой раздел. */
      if (state.screen !== 'library') { editor.close(); return; }
      $('#screenLibrary').hidden = true;
      $('#screenEditor').hidden = false;
      window.scrollTo(0, 0);
    });
  }

  function showLibrary() {
    editor.close();
    $('#screenEditor').hidden = true;
    $('#screenLibrary').hidden = false;
    renderList();
  }

  function showScreen(name) {
    /* Редактор — не раздел, а состояние библиотеки: уходя в архив, из него
       выходим, иначе несохранённая правка осталась бы висеть невидимой. */
    if (name !== 'library' && editor.isOpen()) {
      if (editor.isDirty()) { editor.guardLeave(function () { showScreen(name); }); return; }
      showLibrary();
    }
    state.screen = name;
    $('#screenLibrary').hidden = name !== 'library' || editor.isOpen();
    $('#screenEditor').hidden = !(name === 'library' && editor.isOpen());
    $('#screenArchive').hidden = name !== 'archive';
    $('#screenDirectory').hidden = name !== 'directory';
    Array.prototype.forEach.call(document.querySelectorAll('[data-screen]'), function (btn) {
      var on = btn.dataset.screen === name;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    if (name === 'archive') loadArchive(false);
    if (name === 'directory') loadDirectory();
  }

  /* ───────────────────  Общий справочник собраний  ───────────────────

     ТОЛЬКО ПРОСМОТР. Правка и удаление отсюда сделали бы «Документы» вторым
     ПИШУЩИМ модулем справочника — отдельное решение с последствиями (окно
     выбора области удаления Клиндария впервые начало бы срабатывать, четыре
     ключа `cp.delete_*` стали бы видимы на разрушительном действии), а не
     побочный эффект экрана просмотра.

     Экран нужен потому, что до него ВЕСЬ справочник не был виден нигде:
     Клиндарий строит список из своих событий, Конгрессы подмешивают записи
     только в подсказки поля «Собрание». Карточка без своего события в
     Клиндарии не показывалась ни в одном модуле — а появиться она может,
     например, при восстановлении старой резервной копии, где раздел
     `communities` сливается, а не заменяется. */
  var directory = { rows: null, search: '' };

  function dirCardHtml(record) {
    var rows = [
      [t('cong.field.number'), record.congNumber],
      [t('cp.address'), record.address],
      [t('cp.contact_name'), record.contactName],
      [t('cp.contact_phone'), record.contactPhone],
      [t('cp.contact_email'), record.contactEmail],
      [t('cp.contact_note'), record.contactNote],
    ].filter(function (pair) { return String(pair[1] || '').trim(); });
    /* Источники показываем названиями модулей из общего словаря, а не
       идентификаторами: `circuit-planner` в интерфейсе — это протечка
       внутреннего имени наружу. */
    var sources = (record.sources || []).map(function (id) {
      return t('module.' + id + '.title');
    }).filter(Boolean).join(' · ');
    return '<article class="dir-card">'
      + '<h3 class="dir-card__name">' + escapeHtml(record.name || '') + '</h3>'
      + (sources ? '<p class="dir-card__sources">' + escapeHtml(sources) + '</p>' : '')
      + (rows.length ? '<dl class="dir-card__rows">' + rows.map(function (pair) {
          return '<dt>' + escapeHtml(pair[0]) + '</dt><dd>' + escapeHtml(pair[1]) + '</dd>';
        }).join('') + '</dl>' : '')
      + '</article>';
  }

  function renderDirectory() {
    var box = $('#dirList');
    if (!box) return;
    if (!directory.rows) { box.innerHTML = '<div class="md-empty">' + escapeHtml(t('doc.archive_loading')) + '</div>'; return; }
    if (!directory.rows.length) { box.innerHTML = '<div class="md-empty">' + escapeHtml(t('doc.archive_nothing_found')) + '</div>'; return; }
    var q = directory.search.trim().toLowerCase();
    var rows = q ? directory.rows.filter(function (r) {
      return String(r.name || '').toLowerCase().indexOf(q) >= 0
        || String(r.congNumber || '').toLowerCase().indexOf(q) >= 0
        || String(r.address || '').toLowerCase().indexOf(q) >= 0;
    }) : directory.rows;
    if (!rows.length) { box.innerHTML = '<div class="md-empty">' + escapeHtml(t('doc.archive_nothing_found')) + '</div>'; return; }
    box.innerHTML = rows.map(dirCardHtml).join('');
  }

  function loadDirectory() {
    if (!self.CWDirectory || !self.CWDirectory.ready) { directory.rows = []; renderDirectory(); return; }
    /* Сортировка по названию, а не по времени правки: справочник читают как
       список, а не как ленту. Пустое имя вниз — такая карточка это сбой,
       и прятать её в середине списка незачем. */
    directory.rows = self.CWDirectory.all().sort(function (a, b) {
      return String(a.name || '\uffff').localeCompare(String(b.name || '\uffff'),
        self.CWI18n ? self.CWI18n.getLang() : 'ru');
    });
    renderDirectory();
  }

  /* ─────────────────────────  События  ───────────────────────── */

  function bind() {
    $('#filters').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-filter]');
      if (!btn) return;
      state.filter = (btn.dataset.filter === state.filter) ? 'all' : btn.dataset.filter;
      renderFilters();
      renderList();
    });

    $('#list').addEventListener('click', function (e) {
      var head = e.target.closest('[data-group-toggle]');
      if (!head) return;
      var key = head.dataset.groupToggle;
      state.openGroups = state.openGroups || {};
      state.openGroups[key] = head.getAttribute('aria-expanded') !== 'true';
      renderList();
    });

    $('#search').addEventListener('input', function (e) {
      state.search = e.target.value.trim();
      renderList();
    });

    $('#list').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-open]');
      if (btn) openEditor(btn.dataset.open);
    });

    // Боковая (широкий экран) и нижняя (телефон) панели — одни и те же разделы.
    ['#screens', '#screensBottom'].forEach(function (sel) {
      $(sel).addEventListener('click', function (e) {
        var btn = e.target.closest('[data-screen]');
        if (btn) showScreen(btn.dataset.screen);
      });
    });

    $('#dirSearch').addEventListener('input', function (e) {
      directory.search = e.target.value;
      renderDirectory();
    });

    $('#archiveFilters').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-afilter]');
      if (!btn) return;
      archive.filter = btn.dataset.afilter;
      archive.entityKey = null;
      renderArchiveFilters();
      renderArchive();
    });

    $('#archiveSearch').addEventListener('input', function (e) {
      archive.search = e.target.value.trim();
      renderArchive();
    });

    /* Копирование и удаление карточек — тоже общий слой: он же и рисует
       кнопки, поэтому имена data-атрибутов знает только он. Подтверждение
       удаления и сообщение об успехе остаются за модулем — у каждого свой
       способ уведомления. */
    self.CWDocsView.bind($('#archiveList'), function () { return archive.rows || []; }, {
      onCopied: function () { status('doc.copied'); },
      onRemoved: function () { loadArchive(true); },
    });

    $('#newTypeTplBtn').addEventListener('click', createTypeTemplate);
  }

  /**
   * Создать письмо под конкретный тип задания в Конгрессах.
   *
   * Единственный документ, который заводит сам пользователь. Текст берётся из
   * действующего общего письма, а не с чистого листа: на практике нужен тот же
   * текст с парой правок, и пустое поле здесь было бы вредной строгостью.
   */
  function createTypeTemplate() {
    dialog.prompt(t('doc.new_type_prompt')).then(function (answer) {
      var type = (answer || '').trim();
      if (type) createTypeTemplateFor(type);
    });
  }

  /* Хранилище перечитывается: такой шаблон могли завести в другом окне. */
  function createTypeTemplateFor(type) {
    self.CWTemplates.reload().catch(function (error) {
      console.error('Документы: не удалось перечитать хранилище', error);
    }).then(function () { createOrOpenTypeTemplate(type); });
  }

  function createOrOpenTypeTemplate(type) {
    var context = 'congress.assignment.invitation:' + type;
    var existing = self.CWTemplates.byContext(context);
    if (existing) {
      dialog.alert(t('doc.new_type_exists')).then(function () { openEditor(existing.id); });
      return;
    }
    var base = self.CWTemplates.text('congress.assignment.invitation', editor.lang() || 'uk');
    var id = 'usr.congress.assignment.invitation.' + type;
    self.CWTemplates.save(id, (base && base.lang) || 'uk', {
      body: (base && base.body) || '',
      context: context,
      module: 'congress-project',
      format: 'text',
      title: t('doc.name.congress_type_template', { type: type }),
    }).then(function () {
      renderList();
      openEditor(id);
    }).catch(function (error) {
      console.error('Документы: не удалось создать шаблон', error);
      status('doc.status_save_failed');
    });
  }

  /* ─────────────────────────  Запуск  ───────────────────────── */

  function initDocLangSelect() {
    var select = $('#docLang');
    if (!select || !self.CWDocLang) return;
    var langs = ['uk', 'ru', 'de', 'en', 'pl'];
    select.innerHTML = langs.map(function (l) {
      return '<option value="' + l + '">' + l.toUpperCase() + '</option>';
    }).join('');
    select.value = self.CWDocLang.get();
    select.addEventListener('change', function () {
      self.CWDocLang.set(select.value);
      editor.setLang(select.value);
    });
  }

  /* ─────────────────────  Глубокие ссылки (J9b)  ─────────────────────
     #template/<id>                    — редактор шаблона (только существующий);
     #archive                          — архив;
     #archive/<module>/<entity>/<id>   — архив одной сущности.
     Части проверяются белым списком и сравниваются с данными как строки: в
     селектор и разметку они не попадают. Кривая или неизвестная ссылка —
     обычное открытие модуля, без ошибки. */
  /* Пользовательские congress-шаблоны исторически получают id из названия
     типа задания, поэтому в уже сохранённых id законно встречаются пробелы и
     Unicode. Ссылка передаёт такой id через encodeURIComponent(); после
     decodeURIComponent() разрешаем его как непрозрачную строку, но по-прежнему
     отсекаем разделители маршрута, управляющие символы и HTML-метасимволы. */
  var DEEP_ID = /^[^\/<>\\?#\u0000-\u001F\u007F]{1,200}$/u;
  var DEEP_NAME = /^[a-z][a-z0-9-]{0,39}$/;
  function parseDeepLink(hash) {
    var raw = String(hash || '').replace(/^#/, '');
    if (!raw) return null;
    var parts;
    try { parts = raw.split('/').map(decodeURIComponent); } catch (e) { return null; }
    if (parts[0] === 'template' && parts.length === 2 && DEEP_ID.test(parts[1])) return { screen: 'library', templateId: parts[1] };
    if (parts[0] === 'archive' && parts.length === 1) return { screen: 'archive' };
    if (parts[0] === 'archive' && parts.length === 4 && DEEP_NAME.test(parts[1]) && DEEP_NAME.test(parts[2]) && DEEP_ID.test(parts[3])) {
      return { screen: 'archive', module: parts[1], entityKey: parts[1] + ':' + parts[2] + ':' + parts[3] };
    }
    return null;
  }
  function applyArchiveLink(link) {
    if (!link || link.screen !== 'archive') return false;
    var known = ARCHIVE_FILTERS.some(function (f) { return f.key === link.module; });
    archive.filter = known ? link.module : 'all';
    archive.entityKey = link.entityKey || null;
    renderArchiveFilters();
    showScreen('archive');
    renderArchive();
    return true;
  }
  function applyTemplateLink(link) {
    if (!link || link.screen !== 'library') return false;
    var exists = templates().some(function (tpl) { return tpl.id === link.templateId; });
    if (!exists) return false;
    showScreen('library');
    openEditor(link.templateId);
    return true;
  }

  function boot() {
    /* Фаза C1: sender остаётся синхронным (backend не менялся), реального
       ожидания здесь нет — точка нужна заранее для фазы C2. */
    /* ЗАЩИТА ОБНОВЛЕНИЯ: старый shared/sender.js из прежнего кэша не имеет
       ready() — такой sender синхронный и уже готов. */
    if (self.CWSender && typeof self.CWSender.ready === 'function') self.CWSender.ready();
    editor = self.CWDocEditor.mount($('#screenEditor'), {
      onClose: showLibrary,
      onDeleted: function () { showLibrary(); status('doc.status_template_deleted'); },
    });
    if (self.CWI18n) {
      /* ИСПРАВЛЕНО 29.08.2026. Здесь стояло `init({ selectEl })` — опции с
         таким именем у init() нет и не было, поэтому аргумент молча
         игнорировался: `<select id="uiLanguage">` в разметке существовал, но
         НИКОГДА не заполнялся. Переключатель языка Документов стоял пустым, и
         поймать это можно было только глазами — ни одна проверка не смотрит
         на содержимое селектора.
         Заодно модуль впервые получил собственный язык: `init()` звался без
         `module`, то есть выбор в Документах был невозможен в принципе. */
      self.CWI18n.bindModule({
        module: MODULE_ID,
        versionSlot: 'moduleVersion',
        onChange: function () { renderFilters(); renderArchiveFilters(); },
      });
    }
    if (self.CWDocLang) self.CWDocLang.init({ module: MODULE_ID, langs: ['uk', 'ru', 'de', 'en', 'pl'], apply: false });
    var version = (self.CW_MODULES && self.CW_MODULES[MODULE_ID] || {}).version;
    if (version) $('#moduleVersion').textContent = 'v' + version;

    bind();
    initDocLangSelect();
    renderFilters();
    renderArchiveFilters();

    /* Библиотека без хранилища бессмысленна: показать системные тексты и
       промолчать о том, что правок пользователя не видно, было бы хуже, чем
       честное сообщение. */
    $('#list').innerHTML = '<div class="md-empty">' + escapeHtml(t('doc.loading')) + '</div>';
    var deepLink = parseDeepLink(location.hash);
    if (deepLink && deepLink.screen === 'archive') applyArchiveLink(deepLink);
    self.CWTemplates.init().then(function () {
      renderList();
      if (deepLink && deepLink.screen === 'library') applyTemplateLink(deepLink);
    }).catch(function (error) {
      console.error('Документы: хранилище недоступно', error);
      $('#list').innerHTML = '<div class="md-banner md-banner--error">' + escapeHtml(t('doc.storage_failed')) + '</div>';
    });

    /* Справочник читается отдельно от шаблонов и НЕ блокирует их: экран
       «Собрания» — третий по счёту, а библиотека нужна сразу при открытии.
       `init()` обязателен — без него `CWDirectory.ready` остаётся false и
       `all()` отдавать нечего. Поймано живым прогоном: слой был подключён и
       разметка готова, а список выходил пустым.
       Отказ справочника не роняет модуль: экран просто покажет «ничего не
       найдено», как и при пустом справочнике. */
    if (self.CWDirectory) {
      self.CWDirectory.init().then(function () {
        if (state.screen === 'directory') loadDirectory();
      }).catch(function (error) {
        console.error('Документы: общий справочник недоступен', error);
      });
    }

    if (typeof self.CWUpdate !== 'undefined') self.CWUpdate.init({ swUrl: './sw.js', ui: 'silent', hubHref: '../index.html' });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
