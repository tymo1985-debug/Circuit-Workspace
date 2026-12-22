// app/documents.js — Архив выданных документов и композер писем (документы модуля).
// Классический сценарий: общая глобальная область с js/app.js и соседями (js/app/*.js); порядок — index.html.


/* ---------- АРХИВ ВЫДАННЫХ ДОКУМЕНТОВ (задача Б3, 25.08.2026) ----------

   Модуль писал снимки в общий архив, но своего экрана не имел: увидеть
   выданное можно было только из «Документов». Карточку рисует общий
   `CWDocsView` — тот же, что в Конгрессах; модуль отвечает за отбор и за то,
   что вокруг карточки.

   Отбор — `listAll({module:'pioneer-school'})`: приглашения учащихся этого
   модуля, свежие сверху. Подпись учащегося стоит НАД карточкой, потому что
   сама карточка общая и про сущность-владельца ничего не знает. */
const docsArchive = { rows: null, search: '', bound: false };

function docsArchiveBox() { return document.getElementById('docs-archive-list'); }

function renderDocsArchiveList() {
  const box = docsArchiveBox();
  if (!box || !self.CWDocsView) return;
  if (!docsArchive.rows) { box.innerHTML = self.CWDocsView.stateHtml('loading'); return; }
  if (!docsArchive.rows.length) { box.innerHTML = self.CWDocsView.stateHtml('empty'); return; }
  const q = docsArchive.search.trim().toLowerCase();
  const rows = q ? docsArchive.rows.filter((d) =>
    String(d.entityTitle || '').toLowerCase().includes(q)
    || String(d.subject || '').toLowerCase().includes(q)
    || String(d.body || '').toLowerCase().includes(q)) : docsArchive.rows;
  if (!rows.length) { box.innerHTML = self.CWDocsView.stateHtml('nothing'); return; }
  box.innerHTML = rows.map((d) => '<div class="docs-arc__item"><div class="docs-arc__owner">'
    + esc(d.entityTitle || T('doc.archive_entity_gone'))
    + '</div>' + self.CWDocsView.cardHtml(d) + '</div>').join('');
}

async function renderDocsArchive() {
  const box = docsArchiveBox();
  if (!box) return;
  if (!self.CWDocs || !self.CWDocs.available() || !self.CWDocsView) {
    docsArchive.rows = [];
    renderDocsArchiveList();
    return;
  }
  /* Обработчики вешаются ОДИН раз за жизнь страницы: экран здесь не
     уничтожается при уходе, а только прячется классом `hidden`, поэтому
     повторный вход не должен добавлять второй слушатель — иначе удаление
     снимка сработало бы столько раз, сколько раз заходили на экран. */
  if (!docsArchive.bound) {
    docsArchive.bound = true;
    const search = document.getElementById('docs-archive-search');
    if (search) search.addEventListener('input', () => {
      docsArchive.search = search.value;
      renderDocsArchiveList();
    });
    self.CWDocsView.bind(box, () => docsArchive.rows || [], {
      /* Тостов у модуля нет, как и в Конгрессах: копирование подтверждается
         самим фактом, что текст оказался в буфере. Заводить ради этого
         механизм уведомлений — отдельная задача, не эта. */
      onCopied: () => {},
      onRemoved: () => { docsArchive.rows = null; renderDocsArchive(); },
    });
  }
  docsArchive.rows = null;
  renderDocsArchiveList();
  try {
    docsArchive.rows = await self.CWDocs.listAll({ module: 'pioneer-school' }) || [];
  } catch (error) {
    console.error('Школа: не удалось прочитать архив документов', error);
    docsArchive.rows = [];
  }
  renderDocsArchiveList();
}

// ---------- ДОКУМЕНТЫ МОДУЛЯ (фаза 6) ----------
// Композер: карточка/строка учащегося → предпросмотр с подставленными данными
// → действия. Три свойства держат проектное требование «не больше двух
// действий от сущности до предпросмотра», и «улучшать» их нельзя:
//   1. Кнопка на верхнем уровне (в строке таблицы и на экране «Назначение»).
//   2. Язык не спрашивается — берётся из PSDocLang.
//   3. Источник данных не выбирается — учащийся уже известен.
//
// Из строки учащегося меню НЕТ намеренно: документ в модуле один, и меню из
// одного пункта было бы лишним кликом. Появится второй документ — появится и
// меню, как в Клиндарии.

let composerState = null;

async function openLetterComposer(student) {
  if (!Letters.available()) return void Dlg.alert(T('ps.docs.unavailable'));
  let doc;
  try {
    doc = await Letters.build(student);
  } catch (error) {
    console.error(error);
    return void Dlg.alert(T('ps.docs.build_failed'));
  }
  if (!doc) return void Dlg.alert(T('ps.docs.build_failed'));

  composerState = { doc, student, edited: false };

  const pending = doc.pending
    ? `<p class="doc-pending">${esc(T('ps.docs.pending', { lang: doc.lang.toUpperCase() }))}</p>`
    : '';
  openModal(`
    <h2>${esc(doc.title)}</h2>
    <p class="hint">${esc(T('ps.docs.lang_line', {
      entity: Letters.studentName(student),
      lang: doc.lang.toUpperCase()
    }))}</p>
    ${pending}
    <div class="doc-paper" id="doc-paper"></div>
    <p class="hint" id="doc-edit-hint" hidden>${esc(T('ps.docs.edit_hint'))}</p>
    <div class="modal-close-row">
      <button class="md-btn md-btn-tonal" id="doc-edit-btn">${esc(T('ps.docs.edit_once'))}</button>
      <button class="md-btn md-btn-tonal" id="doc-template-btn">${esc(T('doc.win_title'))}</button>
      <button class="md-btn md-btn-outlined" id="doc-history-btn">${esc(T('ps.docs.to_history'))}</button>
      <button class="md-btn md-btn-outlined" id="doc-print-btn">${esc(T('ps.docs.print'))}</button>
      <button class="md-btn md-btn-filled" id="doc-pdf-btn">${esc(T('ps.docs.pdf'))}</button>
      <button class="md-btn md-btn-text" id="doc-close-btn">${esc(T('common.close'))}</button>
    </div>
  `);

  // Текст кладём через textContent, а не в шаблон строки: тело письма —
  // пользовательские данные, и любая угловая скобка в нём не должна стать
  // разметкой.
  $('#doc-paper').textContent = doc.body;

  $('#doc-close-btn').onclick = () => { composerState = null; closeModal(); };
  $('#doc-edit-btn').onclick = () => enableComposerEdit();
  $('#doc-template-btn').onclick = () => {
    const state = composerState;
    openDocTemplate(doc, Letters.studentName(student), () => {
      if (composerState !== state || !$('#doc-paper')) return;
      // Разовую правку шаблон не трогает — человек видит об этом сообщение.
      if (state.edited) Dlg.alert(T('doc.win_kept'));
      else openLetterComposer(student);
    });
  };
  $('#doc-print-btn').onclick = () => printComposerDoc();
  $('#doc-pdf-btn').onclick = () => pdfComposerDoc();
  $('#doc-history-btn').onclick = async () => {
    const saved = await Letters.snapshot(currentComposerDoc(), composerState.student, 'manual', composerState.edited);
    Dlg.alert(saved ? T('ps.docs.saved') : T('ps.docs.build_failed'));
  };
}

/**
 * «Шаблон для всех» — общий редактор (shared/doc-editor.js) поверх письма.
 * Открывается та колонка языка, из которой письмо собрано на деле (doc.lang);
 * предпросмотр — с данными этого письма и той же подстановкой (Letters.fill).
 * Разметки у писем Школы нет: `**` уходит в PDF как есть, так и показываем.
 */
function openDocTemplate(doc, entity, onSaved) {
  if (!self.CWDocEditor || !self.CWDB || !Letters.available()) return void Dlg.alert(T('doc.win_unavailable'));
  self.CWDocEditor.openWindow(doc.templateId, {
    label: entity,
    lang: doc.lang,
    html: (text) => `<div style="white-space:pre-wrap">${esc(Letters.fill(text, doc.data))}</div>`,
    onClose: (saved) => { if (saved) onSaved(); }
  });
}

// Правка помечает снимок edited в момент ВКЛЮЧЕНИЯ, а не по факту различий:
// знать, что документ трогали руками, полезно, даже если текст вернули как был.
function enableComposerEdit() {
  if (!composerState || composerState.edited) return;
  composerState.edited = true;
  const paper = $('#doc-paper');
  paper.contentEditable = 'true';
  paper.focus();
  $('#doc-edit-btn').textContent = T('ps.docs.edit_on');
  $('#doc-edit-btn').disabled = true;
  $('#doc-edit-hint').hidden = false;
}

// Текущее содержимое предпросмотра. После правки берём из DOM: именно
// правленый текст должен уйти и в печать, и в PDF, и в архив.
function currentComposerDoc() {
  if (!composerState) return null;
  const paper = $('#doc-paper');
  if (!composerState.edited || !paper) return composerState.doc;
  return { ...composerState.doc, body: paper.innerText || paper.textContent || '' };
}

// Печать идёт через изолированное окно, а не через @media print приложения:
// у оболочки свои правила печати, и документ в них выглядел бы как экран.
// Само окно, типографика бумаги и задержка перед печатью — в shared/print.js:
// здесь и в композере Клиндария этот код был написан дважды независимо.
function printComposerDoc() {
  const doc = currentComposerDoc();
  if (!doc) return;
  const ok = CWPrint.document({
    title: doc.title,
    lang: PSDocLang.get(),
    // Тело письма — простой текст, поэтому переносы держит сам body.
    // В общий слой это не уехало: у Клиндария документ приходит размеченным.
    css: 'body{white-space:pre-wrap}',
    html: `<h1>${esc(doc.title)}</h1>${esc(doc.body)}`,
    onBlocked: () => Dlg.alert(T('ps.docs.print_blocked')),
  });
  if (!ok) return;
  Letters.snapshot(doc, composerState.student, 'print', composerState.edited);
}

/* Стала асинхронной 30.08.2026: ПДФ-стек догружается по требованию, и ждать
   его нужно ДО сборки письма. Единственный вызывающий — обработчик кнопки
   #doc-pdf-btn, он ничего не делает с возвращаемым значением. */
async function pdfComposerDoc() {
  const doc = currentComposerDoc();
  if (!doc) return;
  if (!(await PSPdf.ensure('pdf'))) return;
  try {
    PdfExport.downloadLetter({
      title: doc.title,
      body: doc.body,
      filename: Letters.filename(composerState.student)
    });
  } catch (error) {
    return void Dlg.alert(T('ps.app.pdf_failed', { error: error.message }));
  }
  Letters.snapshot(doc, composerState.student, 'print', composerState.edited);
}
