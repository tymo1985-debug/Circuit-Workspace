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
 * templates.js, dialog.js, escape.js — и всё это же в прекэше модуля.
 *
 *   var editor = CWDocEditor.mount(hostElement, { onClose, onDeleted });
 *   editor.open(templateId).then(function (opened) { … });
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
    undo: function (m, run) { if (global.CWDialog) global.CWDialog.toast(m, { onAction: run }); },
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
          <div class="ed__format" id="edTextToolbar" hidden>
            <button type="button" class="md-btn md-btn-text md-state-layer" data-mark="**" title="Ctrl+B"><b>Ж</b></button>
            <button type="button" class="md-btn md-btn-text md-state-layer" data-mark="*" title="Ctrl+I"><i>К</i></button>
            <button type="button" class="md-btn md-btn-text md-state-layer" data-mark="__" title="Ctrl+U"><u>Ч</u></button>
          </div>
          <div class="ed__format" id="edRteToolbar" hidden>
            <button type="button" class="md-btn md-btn-text md-state-layer" data-cmd="bold" title="Ctrl+B"><b>Ж</b></button>
            <button type="button" class="md-btn md-btn-text md-state-layer" data-cmd="italic" title="Ctrl+I"><i>К</i></button>
            <button type="button" class="md-btn md-btn-text md-state-layer" data-cmd="underline" title="Ctrl+U"><u>Ч</u></button>
          </div>
          <span class="ed__toolbar-spacer"></span>
          <div class="md-menu">
            <button type="button" class="md-btn md-btn-outlined md-state-layer" id="edInsertBtn" aria-haspopup="true" aria-expanded="false">
              <span data-i18n="doc.insert_menu">Вставка</span>
            </button>
            <div class="md-menu__panel" id="edInsertMenu" role="menu" hidden>
              <button type="button" class="md-menu__item" id="edInsertVarItem" role="menuitem" data-i18n="doc.insert_menu_variable">Переменная…</button>
            </div>
          </div>
        </div>
        <p class="ed__hint" id="edPreviewHint" data-i18n="doc.preview_hint" hidden>Переменные подставлены примерами значений — так документ будет выглядеть в готовом виде.</p>
        <div class="ed__view" id="edViewEdit">
          <textarea class="ed__area" id="edArea" hidden></textarea>
          <div class="ed__rte" id="edRte" contenteditable="true" hidden></div>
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
    <dialog id="edVarsDialog" class="md-dialog ed-vars" aria-labelledby="edVarsTitle">
      <div class="ed-vars__head">
        <h3 class="md-title-small" id="edVarsTitle" data-i18n="doc.variables">Переменные</h3>
        <button type="button" class="md-btn md-btn-text md-state-layer md-icon-btn" id="edVarsClose" aria-label="Закрыть" data-i18n-aria-label="doc.close">
          <span aria-hidden="true">✕</span>
        </button>
      </div>
      <label class="md-field ed-vars__search">
        <span data-i18n="doc.variables_search_label">Поиск переменной</span>
        <input id="edVarsSearch" type="search" autocomplete="off" data-i18n-placeholder="doc.variables_search_placeholder" placeholder="Поиск переменной...">
      </label>
      <div class="ed-vars__list" id="edVarsList"></div>
    </dialog>
  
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

    /* ─── Drag-позиция picker'а переменных ───
       `null` — пользователь ещё не двигал диалог в текущей сессии, значит при
       следующем открытии применяется дефолтная right-side позиция заново
       (computeDefaultVarsDialogPos). Не пустая строка/0 — именно `null`,
       чтобы отличать «ещё не трогали» от «подвинули ровно в дефолтную точку».
       Живёт только в памяти вкладки: перезагрузка страницы сбрасывает его —
       персистентность между сессиями не требуется на этой фазе (решение
       02.09.2026). Mobile эту переменную не читает и не пишет вовсе. */
    var varsDialogPos = null;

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

    /* isHtml() — источник истины для UI (тулбар, textarea/RTE видимость).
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
        время открыли другой — false). */
    function open(id) {
      var my = ++openSeq;
      return fresh().then(function () { return my === openSeq && show(id); });
    }

    function show(id) {
      var tpl = self.CWTemplates.get(id);
      if (!tpl) return false;
      state.id = id;
      state.dirty = false;
      var langs = Object.keys(tpl.translations || {});
      var wanted = self.CWDocLang ? self.CWDocLang.get() : null;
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
      setView('edit');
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
      closeVarsDialog();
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
      $('#edRteToolbar').hidden = !html;
      $('#edTextToolbar').hidden = html;
      $('#edArea').hidden = html;
      $('#edRte').hidden = !html;
      if (html) $('#edRte').innerHTML = body; else $('#edArea').value = body;
      renderPages();
      renderPreview();
      baseline = self.CWTemplates.snapshot(state.id, state.lang);
      pagesShown = JSON.stringify(collectPages());
    }

    function editorValue() {
      var tpl = currentTpl();
      return isHtml(tpl) ? $('#edRte').innerHTML : $('#edArea').value;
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
         #edViewPreview структурно, чтобы верхний край textarea слева и
         preview-card справа совпадали на split). Видна ровно на вкладке
         «Предпросмотр», независимо от wide/mobile — тот же экран
         концептуально, просто разной ширины. */
      $('#edPreviewHint').hidden = view !== 'preview';

      /* Класс включает grid-раскладку в две колонки — только когда реально
         нужен split (wide + «Текст»). CSS ничего не решает о видимости сам;
         hidden выше — единственный источник правды, класс лишь говорит, как
         расположить то, что уже видимо (см. shared/doc-editor.css). */
      $('#edViewEdit').closest('.ed__main').classList.toggle('ed__main--split', wide && view === 'edit');

      /* Меню «Вставка» и picker относятся ИСКЛЮЧИТЕЛЬНО к вкладке «Текст» —
         источник истины здесь `view === 'edit'` напрямую, а не видимость
         `#edViewEdit`. Раньше (до удаления отдельной кнопки 02.09.2026) здесь
         стояло `$('#edViewEdit').hidden` — ошибка: `#edViewEdit.hidden` описывает
         РАСКЛАДКУ (что показано рядом с чем на экране), а не то, разрешено ли
         редактирование. Split-view держит #edViewEdit видимым одновременно с
         #edViewPreview именно на вкладке «Текст» — это единственный случай, где
         оба совпадают. Но смешивать эти два понятия хрупко: split не должен
         превращать Preview в editable режим ни при каком будущем изменении
         раскладки. */
      var editable = view === 'edit';
      /* Меню «Вставка» — единственная точка входа в variable picker (отдельная
         кнопка «+ Вставить переменную» убрана 02.09.2026, реальный тест
         показал, что меню полностью её заменяет). */
      $('#edInsertBtn').closest('.md-menu').hidden = !editable;
      /* Уход с «Текста» закрывает диалог переменных, если он был открыт —
         иначе он остался бы открытым поверх Preview/Pages, где вставлять
         уже некуда. На wide-split редактор остаётся виден вместе с preview,
         поэтому диалог здесь не закрывается сам по себе — только когда
         вкладка реально не «Текст» (editable === false). Меню «Вставка»
         закрывается тем же условием — не должно оставаться открытым при
         переходе на Preview/Pages. */
      if (!editable) { closeVarsDialog(); closeInsertMenu(); }
      if (view === 'preview' || (wide && view === 'edit')) renderPreview();
    }

    /* ─── Предпросмотр ─── */

    /** Демонстрационные значения из реестра переменных — не выдуманные здесь. */
    function demoData() {
      var registry = self.CW_TEMPLATE_NAMESPACES || {};
      var data = {};
      Object.keys(registry).forEach(function (ns) {
        var fields = registry[ns].fields || {};
        data[ns] = {};
        Object.keys(fields).forEach(function (f) { data[ns][f] = fields[f].example || ''; });
      });
      if (self.CWSender) {
        var sender = self.CWSender.get();
        Object.keys(sender).forEach(function (k) { if (sender[k]) data.sender[k] = sender[k]; });
      }
      return data;
    }

    /** Текстовый формат: те же правила, что при печати письма в Конгрессах. */
    function plainToHtml(text) {
      return escapeHtml(text)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .split(/\n\s*\n/).map(function (p) { return '<p>' + p.replace(/\n/g, '<br>') + '</p>'; }).join('');
    }

    function renderPreview() {
      var tpl = currentTpl();
      if (!tpl) return;
      /* Экранирование ЗНАЧЕНИЙ включается только для html-шаблонов: результат
         текстового и так проходит через plainToHtml(), а двойное экранирование
         показало бы `&amp;` вместо `&`. Флаг ставится по формату шаблона —
         движку формат неизвестен. */
      var html = isHtml(tpl);
      var body = self.CWTemplates.render(editorValue(), demoData(), { escape: html });
      $('#edPreview').innerHTML = html ? body : plainToHtml(body);
    }

    /* ─── Сохранение позиции курсора редактора ───
       ПОЧЕМУ ЭТО НУЖНО. insertToken() ниже читает `window.getSelection()` для
       RTE-режима — а это ГЛОБАЛЬНЫЙ Selection API, один на весь документ.
       `openVarsDialog()` намеренно переводит фокус в поле поиска (диалог открыт
       именно ради поиска), и как только фокус уходит из #edRte, его Range
       перестаёт быть текущим выделением документа: `rte.contains(sel.anchorNode)`
       в insertToken() перестаёт быть истиной, и функция молча уходит в свою
       аварийную ветку `else` — дописывает токен в КОНЕЦ редактора вместо места,
       где стоял курсор. Проверено экспериментом на jsdom (см. журнал 01.09.2026):
       `sel.rangeCount` остаётся 1 после фокуса на другом поле, но `anchorNode`
       перестаёт быть внутри #edRte. Для textarea риска нет: `selectionStart`/
       `selectionEnd` — свойства самого элемента, фокус на другом поле их не
       трогает.
       Решение — не трогать insertToken() (он и раньше вставлял верно, когда
       фокус не уходил), а вокруг него сохранять и восстанавливать позицию:
       сохранить перед открытием диалога, восстановить непосредственно перед
       каждым вызовом insertToken(). */
    var savedCaret = null;

    function saveEditorCaret() {
      var tpl = currentTpl();
      if (isHtml(tpl)) {
        var sel = window.getSelection();
        var rte = $('#edRte');
        if (sel && sel.rangeCount && rte.contains(sel.anchorNode)) {
          savedCaret = { html: true, range: sel.getRangeAt(0).cloneRange() };
        } else {
          /* Курсора в редакторе не было (например, фокус уже был не там) —
             вставлять в конец безопаснее, чем гадать. */
          savedCaret = { html: true, range: null };
        }
      } else {
        var area = $('#edArea');
        savedCaret = { html: false, start: area.selectionStart || 0, end: area.selectionEnd || 0 };
      }
    }

    /** Восстанавливает сохранённую позицию курсора НЕПОСРЕДСТВЕННО перед
        вставкой — insertToken() сам не трогается, он снова читает актуальное
        выделение/selectionStart, которое мы только что вернули на место. */
    function restoreEditorCaret() {
      if (!savedCaret) return;
      if (savedCaret.html) {
        if (!savedCaret.range) return;
        var rte = $('#edRte');
        rte.focus();
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(savedCaret.range);
      } else {
        var area = $('#edArea');
        area.focus();
        area.selectionStart = savedCaret.start;
        area.selectionEnd = savedCaret.end;
      }
    }

    /* ─── Селектор переменных ───
       UX-переделка 01.09.2026: постоянная колонка `<aside class="vars">`
       заменена на один `<dialog>` (desktop — компактное окно, mobile — bottom
       sheet через CSS, разметка и логика общие). Три источника данных, как и
       раньше:
         - self.CWTemplates.tokens(list) — какие поля вообще существуют и
           разрешены текущему module (без изменений, как в старой renderVars());
         - self.CWDocVariables — presentation-слой: человеческое название поля
           и что из списка скрыть (visit.type/typeLabel, doc.lang — решение
           01.09.2026, полей в реестре и в движке это не касается);
         - state.varsQuery — текст в поле поиска, ищет по label/ns.field/
           token/aliases (aliases только для поиска, в карточке не показываются).
       insertToken() ниже не тронут: вставка по курсору уже работала верно —
       проблему с потерей caret в RTE-режиме решает обвязка
       saveEditorCaret()/restoreEditorCaret() выше, а не сама функция вставки. */

    var varsAll = [];

    /** Строит плоский список видимых переменных для текущего шаблона.
        Скрытые поля (CWDocVariables.isHidden) выпадают здесь же, до рендера —
        это единственное место, которое их фильтрует. */
    function collectVars() {
      var tpl = currentTpl();
      var list = NAMESPACES_BY_MODULE[tpl.module] || ['sender', 'doc'];
      var registry = self.CWDocVariables;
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
          /* Без i18n-ключа (пока не покрыт перевод) — токен как запасной
             вариант названия, чтобы карточка не осталась пустой. */
          label: labelKey ? t(labelKey) : v.token,
          nsLabel: nsLabelKey ? t(nsLabelKey) : v.ns,
        };
      });
    }

    /** Совпадение с поисковой строкой: по человеческому названию, ns.field,
        текущему token и старым aliases (алиасы участвуют в поиске, но не
        выводятся в карточке — п.7 утверждённого плана). */
    function matchesVarQuery(v, q) {
      if (!q) return true;
      q = q.toLowerCase();
      if (v.label.toLowerCase().indexOf(q) >= 0) return true;
      if ((v.ns + '.' + v.field).toLowerCase().indexOf(q) >= 0) return true;
      if (v.token.toLowerCase().indexOf(q) >= 0) return true;
      return v.aliases.some(function (a) { return a.toLowerCase().indexOf(q) >= 0; });
    }

    function renderVarsList() {
      var q = (state.varsQuery || '').trim();
      var rows = varsAll.filter(function (v) { return matchesVarQuery(v, q); });
      if (!rows.length) {
        $('#edVarsList').innerHTML = '<div class="md-empty">' + escapeHtml(t('doc.variables_not_found')) + '</div>';
        return;
      }
      var groups = {};
      var order = [];
      rows.forEach(function (v) {
        if (!groups[v.ns]) { groups[v.ns] = []; order.push(v.ns); }
        groups[v.ns].push(v);
      });
      $('#edVarsList').innerHTML = order.map(function (ns) {
        var items = groups[ns].map(function (v) {
          return '<button type="button" data-token="' + escapeHtml(v.token) + '">'
            + '<span class="ed-vars__item-label">' + escapeHtml(v.label) + '</span>'
            + '<span class="ed-vars__item-token">' + escapeHtml(v.token) + '</span>'
            + '</button>';
        }).join('');
        return '<h4>' + escapeHtml(groups[ns][0].nsLabel) + '</h4>' + items;
      }).join('');
    }

    /* ─── Позиционирование и drag диалога переменных (desktop-only) ───
       Активно только при isWide() — на mobile ничего из этого не вызывается
       и не задаёт inline-стили, существующий bottom-sheet CSS (@media
       max-width:900px) остаётся единственным источником позиции там. */

    var MIN_VISIBLE_PX = 80; /* минимум шапки, который обязан остаться в
      границах viewport с любой стороны — требование «нельзя утащить
      полностью за край» (п.2/5 утверждённого плана). */

    /** Дефолтная позиция при первом открытии в сессии (или после
        close→reopen, если пользователь ещё не двигал): справа от рабочей
        области, над правой (preview) колонкой — редактор слева остаётся
        максимально открытым. Вычисляется от фактической ширины/высоты
        диалога и текущего viewport, а не хардкодом — чтобы корректно
        работать на разных размерах окна и при разной ширине diалога
        (min(420px, calc(100vw - 32px)) в CSS). */
    function computeDefaultVarsDialogPos() {
      var dlg = $('#edVarsDialog');
      var w = dlg.offsetWidth || 420;
      var margin = 24;
      return {
        left: Math.max(margin, window.innerWidth - w - margin),
        top: 96, /* чуть ниже тулбара редактора — не наезжает на кнопку
          «Вставить переменную» и заголовок документа сверху. */
      };
    }

    /** Не даёт окну уехать полностью за viewport ни с одной стороны:
        минимум MIN_VISIBLE_PX шапки должен остаться видимым. Переиспользуется
        и после drag (pointerup), и на resize — единая логика ограничения,
        как и требовалось (п.5). */
    function clampVarsDialogPos(pos) {
      var dlg = $('#edVarsDialog');
      var w = dlg.offsetWidth || 420;
      var h = dlg.offsetHeight || 200;
      var maxLeft = window.innerWidth - MIN_VISIBLE_PX;
      var maxTop = window.innerHeight - MIN_VISIBLE_PX;
      var minLeft = MIN_VISIBLE_PX - w;
      var minTop = 0; /* шапка — верхний край диалога; тащить его выше
        верхней границы экрана незачем, там и так некуда вставлять. */
      return {
        left: Math.min(Math.max(pos.left, minLeft), maxLeft),
        top: Math.min(Math.max(pos.top, minTop), maxTop),
      };
    }

    function applyVarsDialogPos(pos) {
      var dlg = $('#edVarsDialog');
      dlg.style.left = pos.left + 'px';
      dlg.style.top = pos.top + 'px';
    }

    /** Навешивается один раз (bind()). Drag активен только при isWide() —
        проверяется заново на каждый pointerdown, а не один раз при навеске,
        чтобы переход wide→mobile во время открытого диалога не оставлял
        «залипший» обработчик, ожидающий pointermove, которого на mobile быть
        не должно. */
    function bindVarsDialogDrag() {
      var head = $('#edVarsDialog .ed-vars__head');
      var dragging = false;
      var startX = 0, startY = 0, origLeft = 0, origTop = 0;

      head.addEventListener('pointerdown', function (e) {
        if (!isWide()) return;
        /* Клик по кнопке закрытия (или любой другой интерактивный элемент,
           если он появится в шапке в будущем) не должен инициировать drag —
           п.3 утверждённого плана. Поиск/список физически вне .ed-vars__head,
           так что для них проверка не нужна: pointerdown там просто не
           долетает до этого обработчика. */
        if (e.target.closest('button')) return;
        dragging = true;
        var dlg = $('#edVarsDialog');
        var rect = dlg.getBoundingClientRect();
        origLeft = rect.left;
        origTop = rect.top;
        startX = e.clientX;
        startY = e.clientY;
        head.classList.add('is-dragging');
        head.setPointerCapture(e.pointerId);
      });

      head.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        var pos = clampVarsDialogPos({
          left: origLeft + (e.clientX - startX),
          top: origTop + (e.clientY - startY),
        });
        applyVarsDialogPos(pos);
      });

      function endDrag(e) {
        if (!dragging) return;
        dragging = false;
        head.classList.remove('is-dragging');
        try { head.releasePointerCapture(e.pointerId); } catch (err) { /* уже отпущен браузером — не критично */ }
        var dlg = $('#edVarsDialog');
        /* Позиция фиксируется как «пользователь уже двигал» только здесь, по
           отпусканию — не на каждый pointermove, чтобы промежуточные кадры
           drag не считались завершённым перемещением сами по себе. */
        varsDialogPos = clampVarsDialogPos({ left: dlg.offsetLeft, top: dlg.offsetTop });
        applyVarsDialogPos(varsDialogPos);
      }
      head.addEventListener('pointerup', endDrag);
      head.addEventListener('pointercancel', endDrag);
    }

    /** При изменении размеров окна: если пользователь уже задавал позицию
        вручную в этой сессии, зажимаем её обратно в границы — иначе окно
        могло бы остаться за пределами уменьшенного viewport (п.5). Дефолтная
        (ещё не тронутая) позиция ничего не зажимает: она пересчитывается
        заново при каждом следующем открытии (computeDefaultVarsDialogPos),
        поэтому нет смысла подстраивать её, пока диалог даже не открыт.
        Переход в mobile — отдельный случай: inline left/top от desktop-drag
        должны быть явно сняты, иначе их специфичность (inline style всегда
        выше любого класса/@media) перебила бы mobile-раскладку bottom-sheet
        целиком, даже если внешне кажется, что mobile CSS «просто должен
        сработать сам». varsDialogPos-состояние (последняя desktop-позиция)
        при этом НЕ обнуляется — она понадобится, когда пользователь вернётся
        на wide (п.6: «mobile → wide → корректный desktop default/last
        position»). */
    function reclampVarsDialogIfNeeded() {
      var dlg = $('#edVarsDialog');
      if (!isWide()) {
        dlg.style.left = '';
        dlg.style.top = '';
        return;
      }
      if (!varsDialogPos) return;
      if (!dlg.open) return;
      varsDialogPos = clampVarsDialogPos(varsDialogPos);
      applyVarsDialogPos(varsDialogPos);
    }

    /** Пересобрать список переменных для текущего шаблона и открыть диалог.
        Курсор редактора сохраняется ПЕРВЫМ действием — до того, как что-либо
        ещё (включая showModal()) успеет сдвинуть фокус или изменить DOM. */
    /* ─── Меню «Вставка» ───
       Второй способ вызвать существующий variable picker — не новая логика,
       переиспользует openVarsDialog() как есть. Поведение (open/close, клик
       мимо, Esc, стрелки) — тот же паттерн, что уже есть в
       congress-project/js/topbar-menu.js для общего примитива .md-menu
       (shared/style.css, раздел 5.2a): там это отдельный ES-модуль, здесь —
       часть общего IIFE Documents, стиль этого файла. Правило второго
       применения (см. комментарий в shared/style.css) не требует выносить
       JS-поведение в shared — оно всё ещё специфично каждому модулю. */
    function isInsertMenuOpen() {
      var panel = $('#edInsertMenu');
      return !!(panel && !panel.hidden);
    }

    function openInsertMenu() {
      var panel = $('#edInsertMenu');
      var trigger = $('#edInsertBtn');
      if (!panel || !trigger) return;
      /* Взаимоисключение с языковым меню (решение 02.09.2026, найдено
         финальным UX-аудитом): раньше оба .md-menu могли быть открыты
         одновременно, если пользователь открывал одно, не закрыв другое.
         Минимальная правка — закрыть другое меню перед открытием этого,
         без общего menu-controller. */
      closeLangMenu(false);
      panel.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      var first = panel.querySelector('.md-menu__item');
      if (first) first.focus();
    }

    function closeInsertMenu(returnFocus) {
      var panel = $('#edInsertMenu');
      var trigger = $('#edInsertBtn');
      if (!panel || panel.hidden) return;
      panel.hidden = true;
      if (trigger) {
        trigger.setAttribute('aria-expanded', 'false');
        if (returnFocus) trigger.focus();
      }
    }

    /* ─── Меню выбора языка документа ───
       Тот же .md-menu примитив и тот же паттерн open/close, что и у меню
       «Вставка» выше — не язык интерфейса (CWDocLang/CWI18n), а язык КОНКРЕТНОГО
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
      /* Взаимоисключение с меню «Вставка» — см. симметричную заметку в
         openInsertMenu() выше. */
      closeInsertMenu(false);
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

    /** Пересобрать список переменных для текущего шаблона и открыть диалог.
        Курсор редактора сохраняется ПЕРВЫМ действием — до того, как что-либо
        ещё (включая showModal()) успеет сдвинуть фокус или изменить DOM. */
    function openVarsDialog() {
      saveEditorCaret();
      varsAll = collectVars();
      state.varsQuery = '';
      $('#edVarsSearch').value = '';
      renderVarsList();
      var dlg = $('#edVarsDialog');
      if (dlg && !dlg.open) dlg.showModal();
      /* Позиция — только на desktop: mobile держит bottom-sheet целиком через
         CSS (@media max-width:900px), никаких inline left/top там не нужно и
         не должно быть — оставлять их означало бы тянуть desktop-координаты
         в mobile-раскладку при последующем resize обратно на wide. */
      if (dlg && isWide()) {
        applyVarsDialogPos(varsDialogPos || computeDefaultVarsDialogPos());
      }
      /* Фокус в поиск сразу — диалог открыт специально ради поиска переменной. */
      if (dlg) $('#edVarsSearch').focus();
    }

    function closeVarsDialog() {
      var dlg = $('#edVarsDialog');
      if (dlg && dlg.open) dlg.close();
    }

    /** Точка входа из клика по карточке переменной: восстанавливает курсор
        редактора и только потом зовёт insertToken() — саму функцию вставки
        это не меняет. Позиция пересохраняется СРАЗУ после вставки: диалог
        остаётся открытым (можно вставить несколько переменных подряд), а
        следующая вставка обязана попасть туда, где курсор оказался ПОСЛЕ
        этой вставки (insertToken() сам ставит его туда через
        range.setStartAfter/collapse для RTE, или selectionStart/End для
        textarea), а не туда, где он был до неё. */
    function insertTokenAtSavedCaret(token) {
      restoreEditorCaret();
      insertToken(token);
      saveEditorCaret();
      /* Вставка через picker — одиночное дискретное действие, не поток
         input-событий, поэтому без debounce: обновляем preview сразу, но
         только когда wide-split реально показан (иначе лишняя работа). */
      if (isWide() && state.view === 'edit') renderPreview();
    }

    function insertToken(token) {
      var tpl = currentTpl();
      if (isHtml(tpl)) {
        var rte = $('#edRte');
        rte.focus();
        var sel = window.getSelection();
        if (sel && sel.rangeCount && rte.contains(sel.anchorNode)) {
          var range = sel.getRangeAt(0);
          range.deleteContents();
          var node = document.createTextNode(token);
          range.insertNode(node);
          range.setStartAfter(node);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
        } else {
          rte.appendChild(document.createTextNode(token));
        }
      } else {
        var area = $('#edArea');
        var a = area.selectionStart || 0;
        var b = area.selectionEnd || 0;
        area.value = area.value.slice(0, a) + token + area.value.slice(b);
        area.focus();
        area.selectionStart = area.selectionEnd = a + token.length;
      }
      markDirty();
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
        + '<div class="ed-page__text" contenteditable="true" data-page-html="' + escapeHtml(page.id) + '">' + page.html + '</div>'
        + '</div>';
    }

    /** Перерисовка списка страниц из черновика — без чтения из хранилища. */
    function renderPagesFromDraft() {
      $('#edPagesCount').textContent = pagesDraft.length ? '(' + pagesDraft.length + ')' : '';
      $('#edPagesList').innerHTML = pagesDraft.length
        ? pagesDraft.map(pageCardHtml).join('')
        : '<div class="md-empty">' + escapeHtml(t('doc.no_pages')) + '</div>';
    }

    /** Загрузка страниц из хранилища в черновик и отрисовка. */
    function renderPages() {
      var tpl = currentTpl();
      if (!isHtml(tpl)) { pagesDraft = []; $('#edPagesCount').textContent = ''; return; }
      pagesDraft = pagesOf();
      renderPagesFromDraft();
    }

    /* ─── Сохранение ─── */

    function markDirty() {
      state.dirty = true;
      editorStatus('doc.status_unsaved', 'dirty');
    }

    function collectPages() {
      return pagesDraft.map(function (page) {
        var titleEl = root.querySelector('[data-page-title="' + page.id + '"]');
        var htmlEl = root.querySelector('[data-page-html="' + page.id + '"]');
        return {
          id: page.id,
          title: titleEl ? titleEl.value : page.title,
          html: htmlEl ? htmlEl.innerHTML : page.html,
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

    /** Оборачивает выделение markdown-подобной разметкой Congress text.
        Пустое выделение получает пару маркеров и caret между ними. Повторное
        применение к уже обёрнутому выделению снимает внешний слой; вложенные
        разные стили не затрагиваются. */
    function wrapTextSelection(mark) {
      var area = $('#edArea');
      var start = area.selectionStart == null ? area.value.length : area.selectionStart;
      var end = area.selectionEnd == null ? start : area.selectionEnd;
      var selected = area.value.slice(start, end);
      var before = area.value.slice(0, start);
      var after = area.value.slice(end);
      var wrapped = mark + selected + mark;
      if (selected && before.slice(-mark.length) === mark && after.slice(0, mark.length) === mark) {
        area.value = before.slice(0, -mark.length) + selected + after.slice(mark.length);
        area.selectionStart = start - mark.length;
        area.selectionEnd = end - mark.length;
      } else {
        area.value = before + wrapped + after;
        area.selectionStart = start + mark.length;
        area.selectionEnd = selected ? end + mark.length : start + mark.length;
      }
      area.focus();
      markDirty();
      if (isWide() && state.view === 'edit') renderPreview();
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
      document.addEventListener('keydown', function (e) {
        if (!isLangMenuOpen()) return;
        if (e.key === 'Escape') {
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

      $('#edArea').addEventListener('input', markDirty);
      $('#edRte').addEventListener('input', markDirty);

      /* Live preview на wide-split: debounce, чтобы не гонять render на каждую
         букву (regex в plainToHtml() + innerHTML на длинном письме заметны).
         Работает только когда сплит реально показан — на mobile и на full
         Preview/Pages это лишняя работа впустую, поэтому проверяем условие
         заново на каждый input, а не полагаемся на то, что был верно в момент
         навешивания слушателя. renderPreview() не меняется, вызывается как есть. */
      var livePreviewTimer = null;
      function scheduleLivePreview() {
        if (!(isWide() && state.view === 'edit')) return;
        if (livePreviewTimer) clearTimeout(livePreviewTimer);
        livePreviewTimer = setTimeout(renderPreview, 200);
      }
      $('#edArea').addEventListener('input', scheduleLivePreview);
      $('#edRte').addEventListener('input', scheduleLivePreview);

      $('#edRteToolbar').addEventListener('click', function (e) {
        var btn = e.target.closest('[data-cmd]');
        if (!btn) return;
        $('#edRte').focus();
        document.execCommand(btn.dataset.cmd, false, null);
        markDirty();
      });
      $('#edTextToolbar').addEventListener('mousedown', function (e) {
        /* Не отдаём фокус кнопке: Safari/iOS иначе теряет selection textarea
           до click. Форматирование выполняем сразу на pointer-down. */
        var btn = e.target.closest('[data-mark]');
        if (!btn) return;
        e.preventDefault();
        wrapTextSelection(btn.dataset.mark);
      });
      $('#edArea').addEventListener('keydown', function (e) {
        if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
        var mark = ({ b: '**', i: '*', u: '__' })[String(e.key || '').toLowerCase()];
        if (!mark) return;
        e.preventDefault();
        wrapTextSelection(mark);
      });

      $('#edVarsList').addEventListener('click', function (e) {
        var btn = e.target.closest('[data-token]');
        if (btn) insertTokenAtSavedCaret(btn.dataset.token);
      });

      /* Диалог остаётся открытым после вставки: типичный сценарий — вставить
         подряд несколько переменных (имя, потом адрес, потом телефон), и
         закрывать/переоткрывать окно на каждую было бы лишним трением. */
      $('#edVarsClose').addEventListener('click', closeVarsDialog);
      $('#edVarsSearch').addEventListener('input', function (e) {
        state.varsQuery = e.target.value;
        renderVarsList();
      });
      /* Клик по backdrop нативного <dialog> попадает в сам элемент (не в его
         детей): проверяем e.target === dialog, а не closest(). */
      $('#edVarsDialog').addEventListener('click', function (e) {
        if (e.target === e.currentTarget) closeVarsDialog();
      });
      bindVarsDialogDrag();

      /* Меню «Вставка» — второй вход в тот же variable picker. Клик по пункту
         «Переменная…» закрывает меню и зовёт РОВНО ту же openVarsDialog(),
         что и существующая кнопка «+ Вставить переменную» — никакой новой
         caret-логики здесь нет и не нужно: saveEditorCaret() внутри
         openVarsDialog() сохраняет позицию курсора независимо от того, что
         именно вызвало открытие диалога. */
      $('#edInsertBtn').addEventListener('click', function (e) {
        e.stopPropagation();
        if (isInsertMenuOpen()) closeInsertMenu(false); else openInsertMenu();
      });
      $('#edInsertVarItem').addEventListener('click', function () {
        closeInsertMenu(false);
        openVarsDialog();
      });
      document.addEventListener('click', function (e) {
        if (!isInsertMenuOpen()) return;
        if (e.target.closest('.md-menu')) return;
        closeInsertMenu(false);
      });
      document.addEventListener('keydown', function (e) {
        if (!isInsertMenuOpen()) return;
        if (e.key === 'Escape') {
          e.stopPropagation();
          closeInsertMenu(true);
          return;
        }
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        var list = Array.prototype.filter.call(
          $('#edInsertMenu').querySelectorAll('.md-menu__item'),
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
        });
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
          reclampVarsDialogIfNeeded();
        };
        if (wideQuery.addEventListener) wideQuery.addEventListener('change', onWideChange);
        else if (wideQuery.addListener) wideQuery.addListener(onWideChange); // Safari < 14
      }
      /* Resize внутри wide-диапазона (окно сужается, но остаётся ≥1201px) не
         пересекает порог matchMedia выше — нужен отдельный listener, иначе
         перетащенный диалог мог бы остаться за пределами уменьшенного
         viewport, пока пользователь не сделает что-то ещё (п.5 плана). */
      window.addEventListener('resize', reclampVarsDialogIfNeeded);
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

  global.CWDocEditor = { mount: mount, nameOf: nameOf };
})(typeof self !== 'undefined' ? self : this);
