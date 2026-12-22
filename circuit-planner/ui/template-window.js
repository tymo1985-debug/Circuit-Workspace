// circuit-planner/ui/template-window.js
//
// «Шаблон для всех» — общий редактор шаблонов в окне поверх письма (фаза 2
// «Редактор шаблонов», 22.12.2026). Само окно, поле правки и защита от чужой
// правки — shared/doc-editor.js; здесь только то, что знает Клиндарий: какой
// шаблон стоит за открытым письмом, данные этого визита для предпросмотра и
// что обновить после закрытия.
//
// ⚠️ Правка шаблона не трогает то, что написано для ОДНОГО письма: ни разовую
// правку в композере, ни свой текст e-mail в записи визита. Человек видит об
// этом сообщение, а не молча потерянный текст.

(window.CPParts = window.CPParts || []).push(function (App) {
  /** Тексты могли остаться в настройках, если их перенос в общую базу сорвался
      (doc-templates.js, adoptDocuments). Окно показало бы тогда не тот текст,
      из которого собрано письмо, — сначала повторяем перенос. */
  function legacyLeft() {
    const s = App.state.app.settings || {};
    return Object.keys(s).some((k) => /^(letterTemplate|emailBody|letterSalutation)/.test(k) && s[k])
      || Object.values(s.letterPages || {}).some((pages) => Array.isArray(pages) && pages.length);
  }

  /**
   * @param {{kind:'letter'|'email', suffix:string, entry:object, event:object,
   *          view?:string, onClose?:(saved:boolean)=>void}} o
   */
  async function openTemplateWindow(o) {
    const unavailable = () => { App.utils.toast(App.utils.t('docs_tpl_unavailable')); return false; };
    if (!self.CWDocEditor || !App.ui.docsReady()) return unavailable();
    if (legacyLeft()) await App.ui.adoptDocuments();
    if (legacyLeft()) return unavailable();
    const { kind, suffix, entry, event } = o;
    const isEmail = kind === 'email';
    /* Открывается та языковая колонка, из которой письмо собрано на деле. */
    const lang = isEmail
      ? App.ui.emailBodyInfo(suffix, App.ui.emailLangOf(entry, event)).lang
      : App.ui.docActualLang('letter', suffix);
    return self.CWDocEditor.openWindow(App.ui.docId(kind, suffix), {
      label: App.ui.docEntityTitle(entry, event),
      lang,
      view: o.view,
      /* Даты — на языке самого текста, как в substitutePlaceholders(). */
      data: (text, colLang) => App.ui.letterData(entry, event,
        isEmail ? colLang : (App.ui.detectTextLanguage(text) || App.ui.docLang())),
      frame: isEmail ? null : (html) => {
        const item = { kind: 'letter', suffix };
        return {
          before: `<div class="cp-doc-head">${App.ui.composerHeadHtml(item, entry, event, html)}</div>`,
          after: App.ui.composerTailHtml(item, entry, event, html),
        };
      },
      onClose: o.onClose,
    });
  }

  /** Текст e-mail в записи, совпадающий с шаблоном, — не ручной (см.
      openLetterModal). Снять его нужно ДО правки шаблона: потом он с шаблоном
      уже не совпадёт и письмо навсегда осталось бы со старым текстом. */
  function dropDefaultEmailBody(entry, event) {
    if (!entry.emailBody || !App.ui.emailBodyIsDefault(entry, event)) return;
    delete entry.emailBody;
    App.store.save();
  }

  function visitOf(entryId) {
    const entry = App.state.app.entries.find((e) => e.id === entryId);
    return entry ? { entry, event: App.data.getEventById(entry.eventId) } : null;
  }

  /** Из композера: письмо, e-mail или отдельная страница письма. */
  function editComposerTemplate() {
    const state = App.state.composer;
    const visit = state && visitOf(state.entryId);
    if (!visit) return Promise.resolve(false);
    const { entry, event } = visit;
    const { kind, suffix, pageIndex } = state.item;
    if (kind === 'email') dropDefaultEmailBody(entry, event);
    const pageId = kind === 'page' ? (App.ui.docPages(suffix)[pageIndex] || {}).id : null;
    return openTemplateWindow({
      kind: kind === 'email' ? 'email' : 'letter',
      suffix, entry, event,
      view: kind === 'page' ? 'pages' : 'edit',
      onClose: (saved) => {
        if (!saved || App.state.composer !== state) return;
        if (state.edited || (kind === 'email' && entry.emailBody)) {
          App.utils.toast(App.utils.t('docs_tpl_kept'));
          return;
        }
        let key = state.key;
        if (kind === 'page') {
          const at = App.ui.docPages(suffix).findIndex((page) => page.id === pageId);
          if (at < 0) { App.ui.closeComposer(); return; } // страницу удалили из шаблона
          key = 'page:' + at;
        }
        App.ui.openComposer(state.itemId, key);
      },
    });
  }

  /** Из окна отправки: текст e-mail. */
  function editLetterEmailTemplate() {
    const entryId = App.state.letterEntryId;
    const visit = visitOf(entryId);
    if (!visit) return Promise.resolve(false);
    const { entry, event } = visit;
    dropDefaultEmailBody(entry, event);
    return openTemplateWindow({
      kind: 'email', suffix: App.ui.letterTypeSuffix(event?.visitType), entry, event,
      onClose: (saved) => {
        if (!saved || App.state.letterEntryId !== entryId) return;
        if (entry.emailBody) App.utils.toast(App.utils.t('docs_tpl_kept'));
        else App.ui.fillEmailForLang?.();
      },
    });
  }

  Object.assign(App.ui, { openTemplateWindow, editComposerTemplate, editLetterEmailTemplate });
});
