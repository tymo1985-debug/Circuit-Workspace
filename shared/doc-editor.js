/**
 * Circuit Workspace — shared/doc-editor.js
 * Общий редактор шаблонов документов. Единственное место, где в интерфейсе
 * правится текст из `CWDB.templates`.
 *
 * ОТКУДА ВЗЯЛСЯ. Вынесен из documents/js/app.js 22.12.2026 (фаза 1а «Редактор
 * шаблонов»): тот же редактор нужен в окне поверх Клиндария, Конгрессов, Школы
 * и Журнала. Разметку строит сам, поэтому модулю достаточно пустого контейнера.
 *
 * ПОДКЛЮЧЕНИЕ. shared/doc-editor.css, shared/i18n/doceditor.js,
 * templates/namespaces.js, templates/builtin.js, templates/variables.js,
 * templates.js, doc-format.js, doc-surface.js, dialog.js, escape.js — и всё это
 * же в прекэше модуля.
 *
 * ПЕРЕМЕННЫЕ — БЛОКИ. Поля правки (текст и страницы) — shared/doc-surface.js:
 * он показывает `{{ns.field}}` блоком и возвращает исходную запись. Здесь —
 * панель переменных и решение, какая переменная этому шаблону известна.
 *
 *   var editor = CWDocEditor.mount(hostElement, { onClose, onDeleted });
 *   editor.open(templateId).then(function (opened) { … });
 *
 * В ОКНЕ поверх модуля (фаза 2) — тот же редактор, монтировать не нужно:
 *
 *   CWDocEditor.openWindow(templateId, {
 *     label,               // чьи данные в предпросмотре: «Собрание · 12 января»
 *     lang, view,          // колонка языка; 'edit' (по умолчанию) или 'pages'
 *     data(text, lang),    // настоящие значения переменных
 *     frame(html, lang),   // { before, after } — готовая разметка вокруг текста
 *     html(text, lang),    // вместо data и frame: модуль сам собирает из текста
 *                          // готовую (экранированную) разметку — как в письме
 *     onClose(saved),      // saved — было ли хоть одно сохранение
 *   }).then(function (opened) { … });
 *
 * Один экземпляр на страницу: внутри есть id (все с префиксом `ed`).
 *
 * ЗАЩИТА ОТ ЗАТИРАНИЯ. Перед показом текста хранилище перечитывается, а при
 * сохранении передаётся `expect` — что было показано. Если за это время тот же
 * текст изменили в другом окне, CWTemplates.save() ничего не пишет и отвечает
 * ошибкой `code: 'conflict'`; решение принимает человек.
 */
(function (global) {
  'use strict';

  var t = function (key, vars) { return global.CWI18n ? global.CWI18n.t(key, vars) : key; };
  function escapeHtml(s) { return global.CWEscape.html(s); }

  /* Нет CWDialog — на вопрос ответ «нет»: без согласия ничего не выполняется. */
  var dialog = {
    confirm: function (m, o) { return global.CWDialog ? global.CWDialog.confirm(m, o) : Promise.resolve(false); },
    /* `host` — редактор: в окне полоса из body лежала бы под ним, ненажимаемая. */
    undo: function (m, run, host) { if (global.CWDialog) global.CWDialog.toast(m, { onAction: run, container: host.closest('dialog') }); },
  };

  /* Человеческие названия системных шаблонов. Записи в builtin.js несут
     техническое `title` для журналов; в интерфейсе показываем переводимое имя.
     У пользовательских шаблонов (например, письмо под конкретный тип задания)
     ключа нет — тогда показывается их собственный title. */
  var NAME_KEYS = {
    'sys.congress.assignment.invitation': 'doc.name.congress_invitation',
    'sys.visit.congregation.letter': 'doc.name.visit_letter_congregation',
    'sys.visit.group.letter': 'doc.name.visit_letter_group',
    'sys.visit.pregroup.letter': 'doc.name.visit_letter_pregroup',
    'sys.visit.congregation.email': 'doc.name.visit_email_congregation',
    'sys.visit.group.email': 'doc.name.visit_email_group',
    'sys.visit.pregroup.email': 'doc.name.visit_email_pregroup',
    'sys.visit.congregation.salutation': 'doc.name.visit_salutation_congregation',
    'sys.visit.group.salutation': 'doc.name.visit_salutation_group',
    'sys.visit.pregroup.salutation': 'doc.name.visit_salutation_pregroup',
    'sys.visit.letter.greeting': 'doc.name.visit_greeting',
    'sys.visit.letter.closing': 'doc.name.visit_closing',
    'sys.journal.project.letter': 'doc.name.journal_project_letter',
  };

  /* Какие пространства переменных показывать. Чужие не предлагаем: движок их
     не подставит (пространство не передано модулем), и предлагать их значило
     бы обманывать. */
  var NAMESPACES_BY_MODULE = {
    'congress-project': ['sender', 'congress', 'assignment', 'doc'],
    'circuit-planner': ['sender', 'congregation', 'visit', 'doc'],
    /* Ф3: письма совету старейшин получают и {{congregation.*}}. */
    'pioneer-school': ['sender', 'student', 'school', 'congregation', 'doc'],
    /* Журнал (J9b) передаёт только { project }; отправителя он не
       подключает, поэтому {{sender.*}} там не подставился бы — не предлагаем. */
    'journal': ['project', 'doc'],
  };

  /* Кнопки над текстом: контуры 24×24 и подпись. */
  var ICONS = {
    undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
    redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
    ul: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
    ol: 'M10 6h10M10 12h10M10 18h10M4 4.5L5.5 4v4.5M4 14.5c0-1.6 2.5-1.6 2.5 0 0 1.2-2.5 1.6-2.5 3h2.5',
    left: 'M4 6h16M4 10h10M4 14h16M4 18h10',
    center: 'M4 6h16M7 10h10M4 14h16M7 18h10',
    right: 'M4 6h16M10 10h10M4 14h16M10 18h10',
    justify: 'M4 6h16M4 10h16M4 14h16M4 18h16',
  };
  var LETTERS = { b: '<b>Ж</b>', i: '<i>К</i>', u: '<u>Ч</u>' };
  var LABELS = {
    undo: 'Отменить', redo: 'Повторить', b: 'Жирный', i: 'Курсив', u: 'Подчёркнутый', ul: 'Список с точками',
    ol: 'Нумерованный список', left: 'По левому краю', center: 'По центру', right: 'По правому краю', justify: 'По ширине',
  };
  function toolGroup(id, acts) {
    return '<div class="ed__format"' + (id ? ' id="' + id + '"' : '') + ' role="group">' + acts.map(function (act) {
      var key = 'doc.tool.' + act;
      return '<button type="button" class="md-btn md-btn-text md-state-layer" data-ed-act="' + act + '"'
        + ' title="' + LABELS[act] + '" aria-label="' + LABELS[act] + '" data-i18n-title="' + key + '" data-i18n-aria-label="' + key + '">'
        + (LETTERS[act] || '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"'
          + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICONS[act] + '"/></svg>')
        + '</button>';
    }).join('') + '</div>';
  }

  /** Кнопки над текстом; `target()` — поле, к которому они относятся. */
  function bindTools(bar, target) {
    /* Нажатие не забирает фокус у текста: иначе выделение теряется до click. */
    bar.addEventListener('mousedown', function (e) {
      if (e.target.closest('[data-ed-act]')) e.preventDefault();
    });
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-ed-act]');
      var surface = btn && target();
      if (!surface) return;
      var act = btn.getAttribute('data-ed-act');
      if (act === 'undo' || act === 'redo') surface[act]();
      else if (LETTERS[act]) surface.format(act);
      else surface.block(act);
    });
  }

  function bindKeys(surface) {
    surface.el.addEventListener('keydown', function (e) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      /* e.code: в русской раскладке e.key — не «b». */
      var flag = ({ KeyB: 'b', KeyI: 'i', KeyU: 'u' })[e.code];
      if (!flag) return;
      e.preventDefault();
      surface.format(flag);
    });
  }

  /**
   * Поле одного готового письма («Только это письмо»): те же кнопки и то же
   * поле, что у шаблона, без переменных и сохранения — их ведёт модуль.
   *
   *   var f = CWDocEditor.letterField(host, { module, value, label });
   *   f.setValue(text);  f.value();  f.focus();
   */
  function letterField(host, options) {
    var rich = global.CWDocFormat.forModule(options.module) || {};
    host.innerHTML = '<div class="ed__toolbar">'
      + toolGroup('', ['undo', 'redo']) + toolGroup('', ['b', 'i', 'u'])
      + (rich.lists ? toolGroup('', ['ul', 'ol']) : '')
      + (rich.align ? toolGroup('', ['left', 'center', 'right', 'justify']) : '')
      + '</div><div class="ed__area ed__area--letter" role="textbox" aria-multiline="true"></div>';
    if (global.CWI18n && global.CWI18n.apply) global.CWI18n.apply(host);
    var area = host.querySelector('.ed__area');
    area.setAttribute('aria-label', options.label || '');
    function sync() {
      host.querySelector('[data-ed-act="undo"]').disabled = !surface.canUndo();
      host.querySelector('[data-ed-act="redo"]').disabled = !surface.canRedo();
    }
    var surface = global.CWDocSurface.create(area, {
      format: 'text',
      /* Подстановка уже сделана: переменная в готовом письме — всегда ошибка. */
      describe: function (part) {
        return { known: false, key: null, label: part.name, unknownTitle: t('doc.var_unknown', { token: part.token }) };
      },
      onChange: sync,
    });
    surface.setRich(rich);
    bindTools(host.querySelector('.ed__toolbar'), function () { return surface; });
    bindKeys(surface);
    function setValue(text) { surface.setValue(text); sync(); }
    setValue(options.value || '');
    return { setValue: setValue, value: surface.value, focus: function () { area.focus({ preventScroll: true }); } };
  }

  /* Язык ДОКУМЕНТА (не язык интерфейса, не путать с CWDocLang, который
     отвечает за отображаемый язык UI хаба). Фиксированный список из пяти
     языков проекта — тот же порядок, что уже используется в
     `CWDocLang.init({langs: [...]})` ниже, для консистентности. Раньше
     доступные для выбора языки строились из `Object.keys(tpl.translations)`
     — при одной колонке (например, только RU у builtin) пользователь видел
     единственный вариант и не мог создать перевод на другой язык вовсе. */
  var LANG_LIST = ['uk', 'ru', 'de', 'pl', 'en'];

  /* Lazy-миграция text→html только для этих трёх email-body шаблонов
     (решение 02.09.2026). НЕ трогает shared/templates.js/effective() —
     решение целиком локально в Documents, чтобы не расширять scope ради
     трёх id. Причина, почему просто поднять base.format до 'html' в
     builtin.js недостаточно: effective() в shared/templates.js мёржит
     own (сохранённый override) ПОВЕРХ base — уже существующий у
     пользователя override с format:'text' продолжил бы победу над новым
     base.format:'html', и RTE не появился бы, пока пользователь не сделает
     Restore original (что стирает его текст — недопустимо, п.2 решения).
     Вместо этого здесь принудительно считаем isHtml()===true для этих id
     ВСЕГДА, а loadColumn() ниже на лету прогоняет старый text-body через
     уже существующий plainToHtml() ТОЛЬКО для отображения — ничего не
     пишется в CWDB, пока пользователь не нажмёт Save явно. */
  var RTE_MIGRATION_IDS = {
    'sys.visit.congregation.email': true,
    'sys.visit.group.email': true,
    'sys.visit.pregroup.email': true,
  };

  function nameOf(tpl) {
    var key = NAME_KEYS[tpl.id];
    return key ? t(key) : (tpl.title || tpl.id);
  }

  var MARKUP = `
    <div class="ed__head">
      <button type="button" class="md-btn md-btn-text md-state-layer" id="edBackBtn">
        <span aria-hidden="true">←</span> <span data-i18n="doc.back_to_list">К списку</span>
      </button>
      <strong id="edTitle" class="ed__title"></strong>
      <span class="md-chip" id="edBadge"></span>
      <div class="md-menu" id="edLangMenu">
        <button type="button" class="md-btn md-btn-outlined md-state-layer" id="edLangMenuBtn" aria-haspopup="true" aria-expanded="false" aria-labelledby="edLangsLabel">
          <span id="edLangMenuCurrent"></span> <span aria-hidden="true">▾</span>
        </button>
        <div class="md-menu__panel" id="edLangMenuPanel" role="menu" hidden></div>
      </div>
      <span class="ed__spacer"></span>
      <button type="button" class="md-btn md-btn-outlined md-state-layer" id="edResetBtn" data-i18n="doc.restore_original">Восстановить оригинал</button>
      <button type="button" class="md-btn md-btn-outlined md-state-layer danger" id="edDeleteBtn" data-i18n="doc.delete_template" hidden>Удалить шаблон</button>
      <div class="ed__save-group">
        <button type="button" class="md-btn md-btn-filled md-state-layer" id="edSaveBtn" data-i18n="doc.save">Сохранить</button>
        <span class="md-savestatus" id="edSaveStatus" aria-live="polite"></span>
      </div>
    </div>
    <span class="sr-only" id="edLangsLabel" data-i18n="doc.lang_columns_label">Языковые версии документа</span>
    <p class="ed__hint" id="edPending" hidden></p>
    <div class="ed">
      <div class="ed__main">
        <div class="ed__tabs" role="tablist">
          <button class="ed__tab" role="tab" data-view="edit" aria-selected="true" data-i18n="doc.tab_text">Текст</button>
          <button class="ed__tab" role="tab" data-view="preview" aria-selected="false" data-i18n="doc.tab_preview">Предпросмотр</button>
          <button class="ed__tab" role="tab" data-view="pages" aria-selected="false" id="edTabPages"><span data-i18n="doc.tab_pages">Страницы</span> <span id="edPagesCount"></span></button>
        </div>
        <div class="ed__toolbar">
          ${toolGroup('edHistory', ['undo', 'redo'])}
          ${toolGroup('edFormat', ['b', 'i', 'u'])}
          ${toolGroup('edLists', ['ul', 'ol'])}
          ${toolGroup('edAlign', ['left', 'center', 'right', 'justify'])}
          <span class="ed__toolbar-spacer"></span>
          <button type="button" class="md-btn md-btn-outlined md-state-layer" id="edVarsBtn" aria-expanded="true" aria-controls="edVars" data-i18n="doc.variables">Переменные</button>
        </div>
        <div class="ed-vars" id="edVars" role="group" aria-labelledby="edVarsBtn">
          <div class="ed-vars__head">
            <span class="ed__hint" data-i18n="doc.vars_hint">Перетащите переменную в текст или нажмите — встанет у курсора.</span>
            <input class="ed-vars__search" id="edVarsSearch" type="search" autocomplete="off" aria-label="Поиск переменной" data-i18n-aria-label="doc.variables_search_label" data-i18n-placeholder="doc.variables_search_placeholder" placeholder="Поиск переменной...">
          </div>
          <div class="ed-vars__list" id="edVarsList"></div>
        </div>
        <p class="ed__hint" id="edPreviewHint" data-i18n="doc.preview_hint" hidden>Переменные подставлены примерами значений — так документ будет выглядеть в готовом виде.</p>
        <div class="ed__view" id="edViewEdit">
          <div class="ed__area" id="edArea" role="textbox" aria-multiline="true" aria-labelledby="edTitle" hidden></div>
          <div class="ed__rte" id="edRte" role="textbox" aria-multiline="true" aria-labelledby="edTitle" hidden></div>
        </div>
        <div class="ed__view" id="edViewPreview" hidden>
          <div class="ed__preview cw-paper cw-paper--a4" id="edPreview"></div>
        </div>
        <div class="ed__view" id="edViewPages" hidden>
          <p class="ed__hint" data-i18n="doc.pages_hint">Дополнительные страницы печатаются после основного текста. У письма перед визитом это памятка координатору.</p>
          <div id="edPagesList"></div>
          <button type="button" class="md-btn md-btn-tonal md-state-layer" id="edAddPageBtn" data-i18n="doc.add_page">Добавить страницу</button>
        </div>
      </div>
    </div>
  
`;

  var mounted = null;

  function mount(host, options) {
    if (mounted) throw new Error('CWDocEditor: редактор на странице уже создан');
    var opts = options || {};
    var root = host;
    root.innerHTML = MARKUP;
    if (global.CWI18n && global.CWI18n.apply) global.CWI18n.apply(root);
    var $ = function (sel) { return root.querySelector(sel); };

    var state = { id: null, lang: null, view: 'edit', dirty: false, varsQuery: '' };

    /* Настоящие данные для предпросмотра (openWindow); null — примеры из реестра. */
    var context = null;

    /* Что было в хранилище, когда текст показали: `expect` для сохранения. */
    var baseline = null;
    var pagesShown = '[]';
    var editSeq = 0;
    var openSeq = 0;
    var saving = false;

    /* ─── Desktop split-view: определение широкого экрана ───
       Порог — 1201px, уже одобренная парная граница «лестницы Клиндария»
       (docs/design-tokens/03-breakpoints.md, раздел «Про пары 767/768,
       1100/1101, 1200/1201»), а не заново введённое число. Ровно `1200px`
       нельзя: `circuit-planner/style.css` уже держит `max-width:1200px` для
       своей раскладки, и `min-width:1200px` здесь пересёкся бы с ним на
       ширине ровно 1200px — гейт `check-breakpoints.mjs` поймал это при первой
       попытке. `.doc-wrap{max-width:1180px}` достигает полной ширины около
       этой точки, то есть 1200/1201px — первая ширина, где на редактор и
       preview реально хватает места для двух читаемых колонок. `900` (tablet,
       уже используется для bottom sheet селектора переменных) для сплита
       тесен. Паттерн `matchMedia` — тот же, что уже используется в
       shared/theme.js для системной тёмной темы. */
    var wideQuery = self.matchMedia ? self.matchMedia('(min-width: 1201px)') : null;
    function isWide() { return !!(wideQuery && wideQuery.matches); }

    /* Панель переменных: показана ли она, помнится до закрытия страницы. */
    var varsShown = true;

    /** Save-статус РЕДАКТОРА — отдельно от status() (topbar), который
        обслуживает несвязанные состояния (копирование в Архиве, ошибка
        создания шаблона до открытия редактора). Один источник истины для
        dirty/saving/saved/error конкретно этого экрана — второй DOM-элемент
        с тем же смыслом появиться не должен. `dataState` включает уже
        существующий CSS `.md-savestatus[data-state="..."]` (shared/style.css,
        раздел 5.11) — цветной индикатор был определён там с самого начала,
        но JS никогда не выставлял атрибут, поэтому визуально не работал. */
    function editorStatus(key, dataState) {
      var el = $('#edSaveStatus');
      if (!el) return;
      el.textContent = key ? t(key) : '';
      if (dataState) el.setAttribute('data-state', dataState);
      else el.removeAttribute('data-state');
    }

    /* ─────────────────────────  Редактор  ───────────────────────── */

    function currentTpl() {
      return state.id && self.CWTemplates ? self.CWTemplates.get(state.id) : null;
    }

    /** Чистый системный (builtin) шаблон по id — БЕЗ слияния с пользовательским
        override, в отличие от currentTpl()/CWTemplates.get(), которые всегда
        возвращают effective() (уже смёрженный результат). Нужен для Restore
        original по одному языку (см. resetToOriginal() ниже): требуется знать,
        что реально было в builtin для конкретного языка, а не то, что сейчас
        видно в объединённой записи. `self.CW_BUILTIN_TEMPLATES` — та же самая
        глобальная переменная, что уже читает приватная builtinById() внутри
        shared/templates.js; здесь просто прямой доступ к ней, без изменения
        публичного API shared-слоя ради одной функции в одном модуле. */
    function builtinTpl(id) {
      var list = self.CW_BUILTIN_TEMPLATES || [];
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return null;
    }

    /* isHtml() — источник истины для UI (тулбар, какое поле видно).
       Для трёх email-body шаблонов ВСЕГДА true, даже если сырой tpl.format
       (после merge в effective()) всё ещё 'text' от старого пользовательского
       override — это и есть принудительная сторона lazy-миграции. Для всех
       остальных шаблонов поведение не изменилось ни на йоту. */
    function isHtml(tpl) {
      if (tpl && RTE_MIGRATION_IDS[tpl.id]) return true;
      return (tpl && tpl.format) === 'html';
    }

    /** true — ровно тот случай, когда body ещё нужно на лету прогнать через
        plainToHtml() перед показом в RTE: это один из трёх мигрируемых id,
        и СЫРОЙ (не принудительный) tpl.format всё ещё 'text' — то есть
        существует старый пользовательский override, сохранённый до перехода
        builtin на html, и он ещё ни разу не проходил через новый Save.
        Чистый новый builtin (own отсутствует, tpl.format уже 'html' из
        builtin.js) и уже смигрированный через Save override (tpl.format
        реально 'html' в записи) оба возвращают false — body в обоих случаях
        уже настоящий HTML, повторный plainToHtml() испортил бы разметку. */
    function needsLazyHtmlMigration(tpl) {
      return !!(tpl && RTE_MIGRATION_IDS[tpl.id] && tpl.format === 'text');
    }

    /** Сырой текст выбранной языковой колонки — БЕЗ подстановки запасного языка:
        в редакторе нужно видеть, что колонка пуста, а не чужой текст. */
    function columnBody(tpl, lang) {
      var entry = (tpl.translations || {})[lang];
      var body = entry && entry.body ? entry.body : '';
      /* Lazy-миграция: старый text-body показывается как HTML только для
         отображения — plainToHtml() экранирует HTML-спецсимволы (значит
         variables/tokens в фигурных скобках не задеты, escapeHtml не трогает
         { }), сохраняет переносы строк через <p>/<br>. Ничего не записывается
         обратно в CWDB здесь — только следующий явный Save (см. save() ниже)
         зафиксирует результат с format:'html'. */
      if (body && needsLazyHtmlMigration(tpl)) body = plainToHtml(body);
      return body;
    }

    /** Перечитать хранилище: текст могли изменить в другом окне. Сбой чтения не
        мешает открыть редактор — остаётся прежний кэш, а save() проверит сам. */
    function fresh() {
      return self.CWTemplates.reload().catch(function (error) {
        console.error('Редактор шаблонов: не удалось перечитать хранилище', error);
      });
    }

    /** @returns {Promise<boolean>} открыт ли шаблон (нет такого id или за это
        время открыли другой — false). `ctx` — поля openWindow(). */
    function open(id, ctx) {
      var my = ++openSeq;
      return fresh().then(function () { return my === openSeq && show(id, ctx || null); });
    }

    function show(id, ctx) {
      var tpl = self.CWTemplates.get(id);
      if (!tpl) return false;
      context = ctx;
      state.id = id;
      state.dirty = false;
      var langs = Object.keys(tpl.translations || {});
      var wanted = (ctx && ctx.lang) || (self.CWDocLang ? self.CWDocLang.get() : null);
      state.lang = langs.indexOf(wanted) >= 0 ? wanted : langs[0];
      $('#edTitle').textContent = nameOf(tpl);
      renderOrigin(tpl);
      /* Вкладка «Страницы» — не просто зеркало isHtml(): три мигрируемых
         email-body шаблона теперь принудительно isHtml()===true (lazy RTE
         migration), но у них никогда не было структуры pages (в отличие от
         sys.visit.*.letter, где memo-страница — часть builtin) и не должно
         появляться пустой вкладки только из-за смены формата отображения. */
      $('#edTabPages').hidden = !isHtml(tpl) || !(tpl.pages && tpl.pages.length);
      /* Открытие шаблона всегда начинается с «чистого» состояния — без этого
         статус от предыдущего открытого шаблона (например, «сохранено»)
         остался бы виден до первого действия в новом. */
      editorStatus(null, null);
      renderLangs();
      loadColumn();
      setView(ctx && ctx.view === 'pages' && !$('#edTabPages').hidden ? 'pages' : 'edit');
      return true;
    }

    /** Происхождение записи: метка и доступные действия. */
    function renderOrigin(tpl) {
      var hasBuiltin = !!builtinTpl(tpl.id);
      $('#edBadge').textContent = t(tpl.custom ? 'doc.badge_custom' : 'doc.badge_system');
      $('#edResetBtn').hidden = !tpl.custom || !hasBuiltin;
      $('#edDeleteBtn').hidden = !tpl.custom || hasBuiltin;
    }

    /** Закрыть без вопросов: спрашивает guardLeave(). */
    function close() {
      openSeq++;
      state.id = null;
      state.dirty = false;
      context = null;
    }

    /** Несохранённая правка теряется безвозвратно — уйти только после согласия.
        Согласие снимает dirty: иначе beforeunload потом предупреждал бы зря. */
    function guardLeave(go) {
      if (!state.dirty) { go(); return; }
      dialog.confirm(t('doc.confirm_leave'), { danger: true }).then(function (yes) {
        if (!yes) return;
        state.dirty = false;
        go();
      });
    }

    /** Показать другую языковую колонку (несохранённое — после вопроса). */
    function setLang(lang) {
      if (!state.id) return;
      guardLeave(function () {
        var id = state.id;
        var my = ++openSeq;
        fresh().then(function () {
          if (my !== openSeq || state.id !== id || !currentTpl()) return;
          state.lang = lang;
          state.dirty = false;
          renderOrigin(currentTpl());
          renderLangs();
          loadColumn();
        });
      });
    }

    function renderLangs() {
      var tpl = currentTpl();
      var tr = tpl.translations || {};
      /* Панель строится из фиксированных 5 языков (LANG_LIST), а не только
         Object.keys(tr) — иначе при одной колонке (например, только RU у
         builtin) пользователь видел бы единственный вариант и не мог создать
         перевод на другой язык вовсе. Каждый пункт помечает, есть ли уже
         колонка и заполнена ли она — но сам список пунктов не сужается. */
      $('#edLangMenuPanel').innerHTML = LANG_LIST.map(function (lang) {
        var on = state.lang === lang;
        var exists = !!tr[lang];
        var filled = !!(tr[lang] && tr[lang].body);
        var suffix = exists
          ? (filled ? '' : ' · ' + escapeHtml(t('doc.lang_empty')))
          : ' · ' + escapeHtml(t('doc.lang_new'));
        return '<button type="button" class="md-menu__item' + (on ? ' selected' : '') + '"'
          + ' role="menuitemradio" aria-checked="' + on + '" data-lang="' + lang + '">' + lang.toUpperCase()
          + suffix + '</button>';
      }).join('');
      $('#edLangMenuCurrent').textContent = state.lang.toUpperCase();

      /* Пустая колонка — не ошибка, а «перевода пока нет» (или «ещё не
         создан», для языка, у которого пока нет записи в translations вовсе —
         columnBody() в обоих случаях честно вернёт '', разница только в
         тексте подсказки). Говорим об этом прямо и называем язык, который
         увидит получатель документа, если он есть. */
      var pending = $('#edPending');
      if (columnBody(tpl, state.lang)) { pending.hidden = true; return; }
      var fallback = Object.keys(tr).filter(function (l) { return tr[l] && tr[l].body; })[0];
      pending.hidden = false;
      pending.textContent = fallback
        ? t('doc.pending_with_fallback', { lang: fallback.toUpperCase() })
        : t('doc.pending_empty');
    }

    function loadColumn() {
      var tpl = currentTpl();
      var body = columnBody(tpl, state.lang);
      var html = isHtml(tpl);
      $('#edArea').hidden = html;
      $('#edRte').hidden = !html;
      if (!html) textSurface.setRich(richOf(tpl));
      mainSurface().setValue(body);
      state.varsQuery = '';
      $('#edVarsSearch').value = '';
      renderVars();
      renderPages();
      renderTools();
      renderPreview();
      baseline = self.CWTemplates.snapshot(state.id, state.lang);
      pagesShown = JSON.stringify(collectPages());
    }

    function editorValue() {
      return mainSurface().value();
    }

    /* ─── Поля правки ─── */

    var textSurface = self.CWDocSurface.create($('#edArea'), { format: 'text', describe: describeVar, onChange: onSurfaceChange });
    var htmlSurface = self.CWDocSurface.create($('#edRte'), { format: 'html', describe: describeVar, onChange: onSurfaceChange });
    var pageSurfaces = [];

    function mainSurface() { return isHtml(currentTpl()) ? htmlSurface : textSurface; }

    /** Показ текстового письма с оформлением: что умеет вывод его модуля. */
    function richOf(tpl) { return isHtml(tpl) ? null : self.CWDocFormat.forModule(tpl.module); }

    /** Списки и выравнивание: у текстовых писем — по их модулю, у html-писем
        Клиндария — всегда, кроме e-mail: он уходит простым текстом. */
    function toolsOf(tpl) {
      if (isHtml(tpl)) return { lists: true, align: !RTE_MIGRATION_IDS[tpl.id] };
      return richOf(tpl) || {};
    }

    /** Строка кнопок: какие группы есть у этого письма и доступна ли отмена. */
    function renderTools() {
      var tpl = currentTpl();
      if (!tpl) return;
      var editable = state.view !== 'preview';
      var tools = toolsOf(tpl);
      $('#edHistory').hidden = !editable;
      $('#edFormat').hidden = !editable;
      $('#edLists').hidden = !editable || !tools.lists;
      $('#edAlign').hidden = !editable || !tools.align;
      var target = targetSurface();
      $('[data-ed-act="undo"]').disabled = !target || !target.canUndo();
      $('[data-ed-act="redo"]').disabled = !target || !target.canRedo();
    }

    function onSurfaceChange() {
      markDirty();
      renderTools();
      scheduleLivePreview();
    }

    /** Поле, куда попадёт переменная по нажатию: где стоял курсор, а если он
        был не на этой вкладке — основной текст или первая страница. */
    function targetSurface() {
      var list = state.view === 'pages' ? pageSurfaces : [mainSurface()];
      var active = self.CWDocSurface.active();
      return list.indexOf(active) >= 0 ? active : list[0];
    }

    /* Live preview на wide-split: debounce, чтобы не гонять render на каждую
       букву. Работает, только когда сплит реально показан. */
    var livePreviewTimer = null;
    function scheduleLivePreview() {
      if (!(isWide() && state.view === 'edit')) return;
      if (livePreviewTimer) clearTimeout(livePreviewTimer);
      livePreviewTimer = setTimeout(renderPreview, 200);
    }

    function setView(view) {
      state.view = view;
      Array.prototype.forEach.call(root.querySelectorAll('.ed__tab'), function (btn) {
        btn.setAttribute('aria-selected', String(btn.dataset.view === view));
      });

      var wide = isWide();
      /* Расклад по ширине и по вкладке — независимые оси. На mobile (не wide)
         ничего не меняется: строго одна вкладка видна за раз, как раньше.
         На wide вкладка «Текст» показывает и редактор, и preview одновременно
         (split), вкладка «Предпросмотр» — preview на всю ширину, «Страницы» —
         без изменений в обоих случаях. */
      if (wide && view === 'edit') {
        $('#edViewEdit').hidden = false;
        $('#edViewPreview').hidden = false;
        $('#edViewPages').hidden = true;
      } else if (wide && view === 'preview') {
        $('#edViewEdit').hidden = true;
        $('#edViewPreview').hidden = false;
        $('#edViewPages').hidden = true;
      } else {
        $('#edViewEdit').hidden = view !== 'edit';
        $('#edViewPreview').hidden = view !== 'preview';
        $('#edViewPages').hidden = view !== 'pages';
      }

      /* Подсказка предпросмотра (см. shared/doc-editor.js — вынесена из
         #edViewPreview структурно, чтобы верхний край поля слева и
         preview-card справа совпадали на split). Видна ровно на вкладке
         «Предпросмотр», независимо от wide/mobile — тот же экран
         концептуально, просто разной ширины. С настоящими данными подсказка
         нужна и рядом с текстом: она объясняет, что в листе правится не здесь. */
      $('#edPreviewHint').hidden = !(view === 'preview' || (context && wide && view === 'edit'));

      /* Класс включает grid-раскладку в две колонки — только когда реально
         нужен split (wide + «Текст»). CSS ничего не решает о видимости сам;
         hidden выше — единственный источник правды, класс лишь говорит, как
         расположить то, что уже видимо (см. shared/doc-editor.css). */
      $('#edViewEdit').closest('.ed__main').classList.toggle('ed__main--split', wide && view === 'edit');

      renderVarsPanel();
      renderTools();
      if (view === 'preview' || (wide && view === 'edit')) renderPreview();
    }

    /* ─── Предпросмотр ─── */

    /** Демонстрационные значения из реестра переменных — не выдуманные здесь.
        Только пространства этого шаблона: чужая переменная (красный блок)
        останется в предпросмотре как есть — так же, как в готовом письме. */
    function demoData() {
      var registry = self.CW_TEMPLATE_NAMESPACES || {};
      var data = { sender: {} };
      allowedNamespaces().forEach(function (ns) {
        var fields = (registry[ns] || {}).fields || {};
        data[ns] = {};
        Object.keys(fields).forEach(function (f) { data[ns][f] = fields[f].example || ''; });
      });
      if (self.CWSender) {
        var sender = self.CWSender.get();
        Object.keys(sender).forEach(function (k) { if (sender[k]) data.sender[k] = sender[k]; });
      }
      return data;
    }

    /** Простой текст без оформления (CWDocFormat.forModule — те письма идут через
        CWDocFormat.html). */
    function plainToHtml(text) {
      return escapeHtml(text)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .split(/\n\s*\n/).map(function (p) { return '<p>' + p.replace(/\n/g, '<br>') + '</p>'; }).join('');
    }

    function renderPreview() {
      var tpl = currentTpl();
      if (!tpl) return;
      if (context && context.html) {
        $('#edPreview').innerHTML = context.html(editorValue(), state.lang);
        return;
      }
      /* Экранирование ЗНАЧЕНИЙ включается только для html-шаблонов: результат
         текстового и так проходит через plainToHtml(), а двойное экранирование
         показало бы `&amp;` вместо `&`. Флаг ставится по формату шаблона —
         движку формат неизвестен. */
      var html = isHtml(tpl);
      var demo = context && context.data ? null : demoData();
      var fill = function (text) {
        return self.CWTemplates.render(text, demo || context.data(text, state.lang), { escape: html });
      };
      var body = fill(editorValue());
      var rich = richOf(tpl);
      var out = html ? body : rich ? self.CWDocFormat.html(body, rich) : plainToHtml(body);
      if (!demo) out = realPreview(out, fill);
      $('#edPreview').innerHTML = out;
    }

    /** Лист целиком, каким его получит адресат: вокруг текста — части из других
        шаблонов (их даёт модуль), после него — страницы этого же. */
    function realPreview(body, fill) {
      var frame = (context.frame && context.frame(body, state.lang)) || {};
      var part = function (html) { return html ? '<div class="ed__frame">' + html + '</div>' : ''; };
      return part(frame.before) + body + part(frame.after) + collectPages().map(function (page, i) {
        return '<div class="ed__page-break">' + escapeHtml(page.title || t('doc.page_n', { n: i + 2 })) + '</div>' + fill(page.html);
      }).join('');
    }

    /* ─── Переменные ───
       Источники: self.CWTemplates.tokens(list) — какие поля существуют и
       разрешены модулю шаблона; self.CWDocVariables — человеческое название и
       что в панели не показывать; state.varsQuery — строка поиска. */

    var varsAll = [];

    function allowedNamespaces() {
      return NAMESPACES_BY_MODULE[currentTpl().module] || ['sender', 'doc'];
    }

    /** Как показать переменную из текста. Неизвестная — нет в реестре ИЛИ
        пространство этому модулю не передаётся: и то и другое уйдёт в готовое
        письмо фигурными скобками, поэтому блок красный. */
    function describeVar(part) {
      var known = !!part.ns && allowedNamespaces().indexOf(part.ns) >= 0;
      var key = known && self.CWDocVariables ? self.CWDocVariables.labelKey(part.ns, part.field) : null;
      return {
        known: known,
        key: key,
        /* Скрытые из панели поля (visit.type…) названия не имеют. */
        label: key ? t(key) : part.name,
        unknownTitle: known ? '' : t('doc.var_unknown', { token: part.token }),
      };
    }

    /** Плоский список переменных панели; скрытые поля отсеиваются только здесь. */
    function collectVars() {
      var registry = self.CWDocVariables;
      /* Сначала то, ради чего письмо пишут; отправитель и дата — в конце. */
      var common = function (ns) { return ns === 'sender' || ns === 'doc'; };
      var list = allowedNamespaces();
      list = list.filter(function (ns) { return !common(ns); }).concat(list.filter(common));
      return self.CWTemplates.tokens(list).filter(function (v) {
        return !(registry && registry.isHidden(v.ns, v.field));
      }).map(function (v) {
        var labelKey = registry && registry.labelKey(v.ns, v.field);
        var nsLabelKey = registry && registry.namespaceLabelKey(v.ns);
        return {
          ns: v.ns,
          field: v.field,
          token: v.token,
          aliases: v.aliases,
          labelKey: labelKey,
          label: labelKey ? t(labelKey) : v.ns + '.' + v.field,
          nsLabelKey: nsLabelKey,
          nsLabel: nsLabelKey ? t(nsLabelKey) : v.ns,
        };
      });
    }

    /** Поиск: название, ns.field, запись целиком и старые имена. */
    function matchesVarQuery(v, q) {
      if (!q) return true;
      q = q.toLowerCase();
      if (v.label.toLowerCase().indexOf(q) >= 0) return true;
      if ((v.ns + '.' + v.field).toLowerCase().indexOf(q) >= 0) return true;
      if (v.token.toLowerCase().indexOf(q) >= 0) return true;
      return v.aliases.some(function (a) { return a.toLowerCase().indexOf(q) >= 0; });
    }

    function renderVars() {
      varsAll = collectVars();
      renderVarsList();
    }

    function renderVarsList() {
      var i18n = function (key) { return key ? ' data-i18n="' + escapeHtml(key) + '"' : ''; };
      var q = (state.varsQuery || '').trim();
      var rows = varsAll.filter(function (v) { return matchesVarQuery(v, q); });
      var ns = null;
      $('#edVarsList').innerHTML = rows.length ? rows.map(function (v) {
        var head = v.ns === ns ? '' : '<span class="ed-vars__ns"' + i18n(v.nsLabelKey) + '>' + escapeHtml(v.nsLabel) + '</span>';
        ns = v.ns;
        return head + '<button type="button" class="ed-var" data-ed-token="' + escapeHtml(v.token) + '"'
          + ' title="' + escapeHtml(v.token) + '"' + i18n(v.labelKey) + '>' + escapeHtml(v.label) + '</button>';
      }).join('') : '<span class="ed__hint">' + escapeHtml(t('doc.variables_not_found')) + '</span>';
    }

    /** Панель нужна там, где правят: «Текст» и «Страницы». */
    function renderVarsPanel() {
      var editable = state.view !== 'preview';
      $('#edVarsBtn').hidden = !editable;
      $('#edVarsBtn').setAttribute('aria-expanded', String(varsShown));
      $('#edVars').hidden = !editable || !varsShown;
    }

    /* ─── Меню выбора языка документа ───
       Общий примитив .md-menu (shared/style.css, раздел 5.2a). Не язык интерфейса (CWDocLang/CWI18n), а язык КОНКРЕТНОГО
       документа (state.lang). Выбор языка не должен трогать язык UI ни при
       каком сценарии. */
    function isLangMenuOpen() {
      var panel = $('#edLangMenuPanel');
      return !!(panel && !panel.hidden);
    }

    function openLangMenu() {
      var panel = $('#edLangMenuPanel');
      var trigger = $('#edLangMenuBtn');
      if (!panel || !trigger) return;
      panel.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      var current = panel.querySelector('.md-menu__item.selected') || panel.querySelector('.md-menu__item');
      if (current) current.focus();
    }

    function closeLangMenu(returnFocus) {
      var panel = $('#edLangMenuPanel');
      var trigger = $('#edLangMenuBtn');
      if (!panel || panel.hidden) return;
      panel.hidden = true;
      if (trigger) {
        trigger.setAttribute('aria-expanded', 'false');
        if (returnFocus) trigger.focus();
      }
    }

    /* ─── Страницы ─── */

    function pagesOf() {
      var tpl = currentTpl();
      return (tpl && tpl.pages ? tpl.pages : []).map(function (p) {
        return { id: p.id, title: p.title || '', html: p.html || '' };
      });
    }

    var pagesDraft = [];

    function pageCardHtml(page, i) {
      return '<div class="ed-page" data-page="' + escapeHtml(page.id) + '">'
        + '<div class="ed-page__head">'
        + '<span class="md-chip">' + escapeHtml(t('doc.page_n', { n: i + 2 })) + '</span>'
        + '<input type="text" class="ed-page__title" value="' + escapeHtml(page.title) + '"'
        + ' placeholder="' + escapeHtml(t('doc.page_title_placeholder')) + '" data-page-title="' + escapeHtml(page.id) + '">'
        + '<button type="button" class="md-btn md-btn-danger md-state-layer" data-remove-page="' + escapeHtml(page.id) + '">'
        + escapeHtml(t('doc.delete_page')) + '</button>'
        + '</div>'
        + '<div class="ed-page__text" role="textbox" aria-multiline="true" aria-label="' + escapeHtml(t('doc.page_n', { n: i + 2 })) + '" data-page-html="' + escapeHtml(page.id) + '"></div>'
        + '</div>';
    }

    /** Перерисовка списка страниц из черновика — без чтения из хранилища. */
    function renderPagesFromDraft() {
      $('#edPagesCount').textContent = pagesDraft.length ? '(' + pagesDraft.length + ')' : '';
      $('#edPagesList').innerHTML = pagesDraft.length
        ? pagesDraft.map(pageCardHtml).join('')
        : '<div class="md-empty">' + escapeHtml(t('doc.no_pages')) + '</div>';
      pageSurfaces = pagesDraft.map(function (page, i) {
        var surface = self.CWDocSurface.create($('#edPagesList').querySelectorAll('[data-page-html]')[i],
          { format: 'html', describe: describeVar, onChange: onSurfaceChange });
        surface.setValue(page.html);
        return surface;
      });
    }

    /** Загрузка страниц из хранилища в черновик и отрисовка. */
    function renderPages() {
      var tpl = currentTpl();
      if (!isHtml(tpl)) { pagesDraft = []; pageSurfaces = []; $('#edPagesList').innerHTML = ''; $('#edPagesCount').textContent = ''; return; }
      pagesDraft = pagesOf();
      renderPagesFromDraft();
    }

    /* ─── Сохранение ─── */

    function markDirty() {
      state.dirty = true;
      editorStatus('doc.status_unsaved', 'dirty');
    }

    function collectPages() {
      return pagesDraft.map(function (page, i) {
        var titleEl = root.querySelector('[data-page-title="' + page.id + '"]');
        return {
          id: page.id,
          title: titleEl ? titleEl.value : page.title,
          html: pageSurfaces[i] ? pageSurfaces[i].value() : page.html,
        };
      });
    }

    function save() {
      var tpl = currentTpl();
      if (!tpl) return;
      var patch = {
        body: editorValue(),
        context: tpl.context,
        module: tpl.module,
        /* Для трёх мигрируемых email-body шаблонов ВСЕГДА пишем 'html',
           даже если сырой tpl.format ещё 'text' от старого override — именно
           этот Save и есть точка, которая необратимо фиксирует миграцию:
           CWTemplates.save() (shared/templates.js) берёт format из patch
           первым приоритетом, значит следующий reopen увидит уже настоящий
           html-override без нужды в needsLazyHtmlMigration()/isHtml()
           принудительной ветке — но эта ветка остаётся безвредной защитой,
           не переписывать effective()/save() в shared ради этого. */
        format: RTE_MIGRATION_IDS[tpl.id] ? 'html' : tpl.format,
        title: tpl.title,
      };
      /* Страницы принадлежат записи целиком, поэтому передаются, только если их
         правили: иначе сохранение текста одного языка вернуло бы прежние
         страницы поверх изменённых в другом окне. */
      if (isHtml(tpl)) {
        var pages = collectPages();
        if (JSON.stringify(pages) !== pagesShown) patch.pages = pages;
      }
      store(patch, function () {
        editorStatus('doc.status_saved', null);
        renderOrigin(currentTpl());
        renderLangs();
      });
    }

    /**
     * Запись с проверкой, что в хранилище всё ещё то, что показали. При
     * расхождении решает человек: записать поверх или вернуться к тексту.
     */
    function store(patch, done, overwrite) {
      if (saving) return;
      var id = state.id;
      var lang = state.lang;
      var seq = editSeq;
      saving = true;
      editorStatus('doc.status_saving', 'saving');
      self.CWTemplates.save(id, lang, patch, overwrite ? null : { expect: baseline }).then(function () {
        saving = false;
        if (state.id !== id || state.lang !== lang) return;
        baseline = self.CWTemplates.snapshot(id, lang);
        if (patch.pages) pagesShown = JSON.stringify(patch.pages);
        /* Печатали, пока шла запись, — эта часть ещё не сохранена. */
        state.dirty = seq !== editSeq;
        done();
        if (opts.onSaved) opts.onSaved();
        if (state.dirty) editorStatus('doc.status_unsaved', 'dirty');
      }).catch(function (error) {
        saving = false;
        if (state.id !== id || state.lang !== lang) return;
        if (error && error.code === 'conflict') {
          editorStatus('doc.status_conflict', 'error');
          dialog.confirm(t('doc.conflict_text'), { danger: true, okLabel: t('doc.conflict_overwrite'), cancelLabel: t('doc.conflict_back') })
            .then(function (yes) {
              if (yes && state.id === id && state.lang === lang) store(patch, done, true);
            });
          return;
        }
        console.error('Редактор шаблонов: не удалось сохранить', error);
        editorStatus('doc.status_save_failed', 'error');
      });
    }

    /** Restore original относится ТОЛЬКО к текущему state.lang (решение
        02.09.2026) — не ко всей записи. CWTemplates.reset(id) больше не
        вызывается из этой кнопки: он удаляет override ВСЕХ языков разом, а
        пользователь просит вернуть то, что он сейчас смотрит, не тронуть
        остальные колонки, которые мог сохранить отдельно. Технически это
        обычный CWTemplates.save() с телом из builtin для текущего языка —
        save() уже устроен так, что переписывает только translations[lang],
        сохраняя остальные ключи как есть (shared/templates.js), поэтому
        shared-слой не менялся вовсе. */
    function resetToOriginal() {
      var tpl = currentTpl();
      if (!tpl || !tpl.custom) return;
      var base = builtinTpl(state.id);
      var baseEntry = base && base.translations && base.translations[state.lang];
      if (!baseEntry) {
        /* Системного оригинала для текущего языка нет — ничего не удаляем и
           не изменяем молча. Раньше (до этого решения) кнопка вызывала
           reset(id) на всю запись и state.lang тихо перескакивал на первый
           доступный builtin-язык — технически без потери данных, но UX вводил
           в заблуждение: пользователь нажимал «восстановить свой язык», а
           получал совсем другой. Теперь — явный выбор. */
        var availableLangs = Object.keys(base && base.translations || {});
        var suggested = availableLangs[0];
        if (!suggested) return; /* у builtin вообще нет ни одного языка — восстанавливать нечего */
        dialog.confirm(t('doc.restore_lang_missing', {
          lang: state.lang.toUpperCase(),
          fallback: suggested.toUpperCase(),
        })).then(function (proceed) {
          if (!proceed || state.id !== tpl.id) return;
          setLang(suggested);
        });
        return;
      }
      /* Своя версия перезаписывается системной — необратимо, поэтому вопрос. */
      dialog.confirm(t('doc.confirm_restore'), { danger: true }).then(function (yes) {
        if (yes && state.id === tpl.id) restoreEntry(tpl, base, baseEntry);
      });
    }

    function restoreEntry(tpl, base, baseEntry) {
      var patch = {
        body: baseEntry.body || '',
        subject: baseEntry.subject !== undefined ? baseEntry.subject : null,
        context: tpl.context,
        module: tpl.module,
        format: RTE_MIGRATION_IDS[tpl.id] ? 'html' : (base.format || tpl.format),
        title: tpl.title,
      };
      /* Дополнительные страницы (памятка координатору у sys.visit.*.letter)
         принадлежат записи целиком, не колонке перевода — при восстановлении
         ОДНОГО языка их трогать незачем, save() и так оставит own.pages как
         есть, если patch.pages не передан (shared/templates.js: `pages !==
         undefined ? patch.pages : ((own && own.pages) || ...)`). */
      store(patch, function () {
        state.dirty = false;
        editorStatus('doc.status_restored', null);
        renderLangs();
        loadColumn();
      });
    }

    /** Полностью пользовательская запись не имеет builtin-основы, поэтому её
        можно удалить целиком. Для builtin+override остаётся только Restore. */
    function deleteTemplate() {
      var tpl = currentTpl();
      if (!tpl || !tpl.custom || builtinTpl(tpl.id)) return;
      /* Запись уходит целиком, со всеми языками и страницами — необратимо. */
      dialog.confirm(t('doc.confirm_delete_template'), { danger: true }).then(function (yes) {
        if (yes && state.id === tpl.id) removeTemplate(tpl);
      });
    }

    function removeTemplate(tpl) {
      self.CWTemplates.reset(tpl.id).then(function () {
        close();
        if (opts.onDeleted) opts.onDeleted();
      }).catch(function (error) {
        console.error('Редактор шаблонов: не удалось удалить шаблон', error);
        editorStatus('doc.status_save_failed', 'error');
      });
    }

    function bind() {
      $('#edBackBtn').addEventListener('click', function () {
        guardLeave(function () { close(); if (opts.onClose) opts.onClose(); });
      });

      $('#edLangMenuBtn').addEventListener('click', function (e) {
        e.stopPropagation();
        if (isLangMenuOpen()) closeLangMenu(false); else openLangMenu();
      });
      $('#edLangMenuPanel').addEventListener('click', function (e) {
        var btn = e.target.closest('[data-lang]');
        if (!btn) return;
        closeLangMenu(false);
        setLang(btn.dataset.lang);
      });
      document.addEventListener('click', function (e) {
        if (!isLangMenuOpen()) return;
        if (e.target.closest('#edLangMenu')) return;
        closeLangMenu(false);
      });
      root.addEventListener('keydown', function (e) {
        if (!isLangMenuOpen()) return;
        if (e.key === 'Escape') {
          /* preventDefault — иначе тем же Escape браузер закроет и окно. */
          e.preventDefault();
          e.stopPropagation();
          closeLangMenu(true);
          return;
        }
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        var list = Array.prototype.filter.call(
          $('#edLangMenuPanel').querySelectorAll('.md-menu__item'),
          function (el) { return !el.hidden; }
        );
        if (!list.length) return;
        e.preventDefault();
        var i = list.indexOf(document.activeElement);
        var next = e.key === 'ArrowDown'
          ? list[(i + 1) % list.length]
          : list[(i - 1 + list.length) % list.length];
        next.focus();
      });

      Array.prototype.forEach.call(root.querySelectorAll('.ed__tab'), function (btn) {
        btn.addEventListener('click', function () { setView(btn.dataset.view); });
      });

      bindTools($('.ed__toolbar'), targetSurface);
      /* Страниц несколько, история у каждой своя. */
      root.addEventListener('focusin', function (e) {
        if (state.id && e.target.hasAttribute('data-ed-surface')) setTimeout(renderTools, 0);
      });
      bindKeys(textSurface);

      $('#edVarsList').addEventListener('click', function (e) {
        var btn = e.target.closest('[data-ed-token]');
        var target = btn && targetSurface();
        if (target) target.insertToken(btn.getAttribute('data-ed-token'));
      });
      $('#edVarsBtn').addEventListener('click', function () {
        varsShown = !varsShown;
        renderVarsPanel();
      });
      $('#edVarsSearch').addEventListener('input', function (e) {
        state.varsQuery = e.target.value;
        renderVarsList();
      });
      self.CWDocSurface.enableDrag(root);

      $('#edPagesList').addEventListener('input', markDirty);
      $('#edPagesList').addEventListener('click', function (e) {
        var btn = e.target.closest('[data-remove-page]');
        if (!btn) return;
        /* Страница уходит только из черновика (до «Сохранить») — обратимо:
           сразу и «Отменить», возврат на прежнее место с набранным текстом. */
        var tplId = state.id;
        var pages = collectPages();
        var at = pages.findIndex(function (p) { return p.id === btn.dataset.removePage; });
        if (at < 0) return;
        var removed = pages[at];
        pagesDraft = pages.filter(function (p) { return p !== removed; });
        renderPagesFromDraft();
        markDirty();
        dialog.undo(t('doc.undo.page_deleted'), function () {
          /* Редактор закрыт или страница уже на месте — возвращать некуда. */
          if (state.id !== tplId) return;
          var now = collectPages();
          if (now.some(function (p) { return p.id === removed.id; })) return;
          now.splice(Math.min(at, now.length), 0, removed);
          pagesDraft = now;
          renderPagesFromDraft();
          markDirty();
        }, root);
      });

      $('#edAddPageBtn').addEventListener('click', function () {
        pagesDraft = collectPages();
        pagesDraft.push({ id: 'lp' + Date.now().toString(36), title: '', html: '<div></div>' });
        renderPagesFromDraft();
        markDirty();
      });

      $('#edSaveBtn').addEventListener('click', save);
      $('#edResetBtn').addEventListener('click', resetToOriginal);
      $('#edDeleteBtn').addEventListener('click', deleteTemplate);

      window.addEventListener('beforeunload', function (e) {
        if (!state.dirty) return;
        e.preventDefault();
        e.returnValue = '';
      });
      /* Пересечение порога wide/mobile при живом resize — не перезагрузка
         страницы, значит раскладку нужно пересчитать на лету. `change` тот же
         паттерн, что уже используется в shared/theme.js для системной тёмной
         темы. Трогаем DOM только если редактор реально открыт: setView() внутри
         и так безопасна (renderPreview() сама проверяет currentTpl()), но нет
         смысла лишний раз переключать hidden/классы на элементах, которые
         сейчас скрыты вместе со всем экраном редактора. */
      if (wideQuery) {
        var onWideChange = function () {
          if (state.id) setView(state.view);
        };
        if (wideQuery.addEventListener) wideQuery.addEventListener('change', onWideChange);
        else if (wideQuery.addListener) wideQuery.addListener(onWideChange); // Safari < 14
      }
    }

    bind();

    mounted = {
      open: open,
      close: close,
      isOpen: function () { return !!state.id; },
      isDirty: function () { return state.dirty; },
      guardLeave: guardLeave,
      /** Язык открытой колонки (после закрытия — последней). */
      lang: function () { return state.lang; },
      setLang: setLang,
    };
    return mounted;
  }

  /* ─── Окно поверх модуля ─── */

  var win = null;

  function buildWindow() {
    var dlg = document.createElement('dialog');
    dlg.className = 'md-dialog ed-window';
    dlg.setAttribute('aria-labelledby', 'edWindowTitle');
    dlg.setAttribute('aria-describedby', 'edWindowSub');
    document.body.appendChild(dlg);

    var box = { dlg: dlg, ctx: null, saved: false, editor: null };

    function finish() {
      var ctx = box.ctx;
      var saved = box.saved;
      box.ctx = null;
      box.editor.close();
      if (dlg.open) dlg.close();
      if (ctx && ctx.onClose) ctx.onClose(saved);
    }
    function leave() { box.editor.guardLeave(finish); }

    box.editor = mount(dlg, {
      onClose: finish,
      onDeleted: function () { box.saved = true; finish(); },
      onSaved: function () { box.saved = true; },
    });
    /* Корень редактора — само окно: «Сохранить» переезжает в его шапку, чтобы
       не уезжать вместе с длинным письмом. */
    var body = document.createElement('div');
    body.className = 'ed-window__body';
    while (dlg.firstChild) body.appendChild(dlg.firstChild);
    var head = document.createElement('div');
    head.className = 'ed-window__head';
    head.innerHTML = '<h2 class="ed-window__title" id="edWindowTitle" data-i18n="doc.win_title">Шаблон для всех</h2>'
      + '<button type="button" class="md-icon-btn md-state-layer" id="edWindowClose" aria-label="Закрыть" data-i18n-aria-label="common.close"><span aria-hidden="true">✕</span></button>';
    head.insertBefore(body.querySelector('.ed__save-group'), head.lastChild);
    var sub = document.createElement('p');
    sub.className = 'ed__hint';
    sub.id = 'edWindowSub';
    body.insertBefore(sub, body.firstChild);
    dlg.appendChild(head);
    dlg.appendChild(body);
    /* Подпись кнопки — часть защиты: из окна письма правится общий текст. */
    dlg.querySelector('#edSaveBtn').setAttribute('data-i18n', 'doc.win_save');
    if (global.CWI18n && global.CWI18n.apply) global.CWI18n.apply(dlg);

    dlg.querySelector('#edWindowClose').addEventListener('click', leave);
    /* Escape не доходит до модуля: там он закрыл бы окно письма под этим. */
    dlg.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      leave();
    });
    dlg.addEventListener('cancel', function (e) {
      if (e.target !== dlg) return;
      e.preventDefault();
      leave();
    });
    /* «Назад» на Android браузер вправе выполнить и без согласия страницы:
       с несохранённой правкой окно возвращается и спрашивает. */
    dlg.addEventListener('close', function (e) {
      if (e.target !== dlg || !box.ctx) return;
      if (!box.editor.isDirty()) { finish(); return; }
      dlg.showModal();
      leave();
    });
    return box;
  }

  /** @returns {Promise<boolean>} открыто ли окно (нет такого шаблона или окно
      уже открыто — false). */
  function openWindow(id, ctx) {
    if (!win) win = buildWindow();
    if (win.ctx) return Promise.resolve(false);
    return win.editor.open(id, ctx || {}).then(function (opened) {
      if (!opened || win.ctx) return false;
      win.ctx = ctx || {};
      win.saved = false;
      win.dlg.querySelector('#edWindowSub').textContent = t(win.ctx.label ? 'doc.win_sub' : 'doc.win_sub_plain', { label: win.ctx.label });
      var hint = win.dlg.querySelector('#edPreviewHint');
      var hintKey = win.ctx.frame ? 'doc.preview_hint_frame' : win.ctx.data || win.ctx.html ? 'doc.preview_hint_real' : 'doc.preview_hint';
      hint.setAttribute('data-i18n', hintKey);
      hint.textContent = t(hintKey);
      win.dlg.showModal();
      win.dlg.querySelector('.ed-window__body').scrollTop = 0;
      return true;
    });
  }

  global.CWDocEditor = { mount: mount, nameOf: nameOf, openWindow: openWindow, letterField: letterField };
})(typeof self !== 'undefined' ? self : this);
