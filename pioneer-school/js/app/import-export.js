// app/import-export.js — Импорт из PDF и окно выгрузки.
// Классический сценарий: общая глобальная область с js/app.js и соседями (js/app/*.js); порядок — index.html.

// ---------- PDF IMPORT WIZARD ----------
let importState = null;

async function handlePdfImportParse() {
  const input = $('#pdf-import-input');
  const status = $('#pdf-import-status');
  const file = input.files[0];
  if (!file) { Dlg.alert(T('ps.app.vyberite_pdf_fayl')); return; }
  status.textContent = T('ps.app.razbirayu_pdf');
  if (!(await PSPdf.ensure('import'))) { status.textContent = ''; return; }
  try {
    const { headers, rows, anomalies, usedLineDetection } = await PdfImport.extractTable(file);
    if (!headers.length) { status.textContent = T('ps.app.ne_udalos_nayti_tablicu'); return; }
    const existingColumns = await Students.getColumns();
    const norm = (s) => String(s || '').replace(/[\u00A0\u2007\u202F]/g, ' ').normalize('NFC').trim().toLowerCase();
    importState = {
      headers,
      rows,
      anomalies,
      mappings: headers.map((h) => {
        const match = existingColumns.find((c) => norm(Students.label(c)) === norm(h) || norm(c.label) === norm(h));
        return match ? match.key : '__new__';
      })
    };
    status.textContent = usedLineDetection
      ? T('ps.app.import_lines_found', { rows: rows.length })
      : T('ps.app.import_lines_missing', { rows: rows.length });
    await openImportPreviewModal(existingColumns);
  } catch (e) {
    status.textContent = T('ps.app.pdf_read_failed', { error: e.message });
  }
}

async function openImportPreviewModal(existingColumns) {
  renderImportModal(existingColumns);
}

function currentMappingHasNameFields() {
  const keys = importState.mappings.map((m, i) => (m === '__new__' ? null : m));
  return keys.includes('lastName') && keys.includes('firstName');
}

function renderImportModal(existingColumns, resultPanelHtml) {
  const { headers, rows, mappings, anomalies } = importState;
  const mappingOptions = (currentKey) => {
    const opts = existingColumns.map((c) => `<option value="${esc(c.key)}" ${c.key === currentKey ? 'selected' : ''}>${esc(Students.label(c))}</option>`).join('');
    return `<option value="__new__" ${currentKey === '__new__' ? 'selected' : ''}>${T('ps.app.novyy_stolbec')}</option>${opts}`;
  };

  const headerRow = headers.map((h, i) => `
    <th>
      <div contenteditable="true" class="import-header-edit" data-idx="${i}">${esc(h)}</div>
      <select class="import-mapping-select" data-idx="${i}" style="width:100%;font-size:11px;border:none;border-top:1px solid var(--md-outline-variant);">
        ${mappingOptions(mappings[i])}
      </select>
      <button class="md-btn md-btn-text import-remove-col" data-idx="${i}" style="font-size:10px;">${T('ps.app.udalit_stolbec')}</button>
    </th>`).join('') + '<th class="col-remove-cell"></th>';

  const bodyRows = rows.map((row, rIdx) => `
    <tr data-row="${rIdx}">
      ${headers.map((_, cIdx) => {
        const isAnomaly = anomalies && anomalies[rIdx] && anomalies[rIdx][cIdx];
        return `<td class="${isAnomaly ? 'import-anomaly-cell' : ''}" ${isAnomaly ? `title="${T('ps.app.pohozhe_na_skleyku_dvuh')}"` : ''}><div contenteditable="true" class="import-cell" data-row="${rIdx}" data-col="${cIdx}">${esc(row[cIdx] || '')}</div></td>`;
      }).join('')}
      <td class="row-remove-cell"><button class="md-btn md-btn-text import-remove-row" data-idx="${rIdx}">✕</button></td>
    </tr>`).join('');

  const hasNameMapping = currentMappingHasNameFields();
  const anyAnomalies = anomalies && anomalies.some((rowFlags) => rowFlags.some(Boolean));

  openModal(`
    <h2>${T('ps.app.proverte_raspoznannuyu_tablicu')}</h2>
    <p class="hint">${T('ps.app.avtomaticheskoe_raspoznavanie_mozhet_o')}</p>
    ${anyAnomalies ? `<p class="hint" style="color:var(--md-error);">${T('ps.app.yacheyki_s_oranzhevym_fonom')}</p>` : ''}
    ${!hasNameMapping ? `<p class="hint" style="color:var(--md-error);">${T('ps.app.sopostavte_odin_iz_stolbcov')}</p>` : ''}
    <div class="editable-table-wrap">
      <table class="editable-table">
        <thead><tr>${headerRow}</tr></thead>
        <tbody>${bodyRows}</tbody>
      </table>
    </div>
    <div class="btn-row">
      <button class="md-btn md-btn-outlined" id="import-add-row">${T('ps.app.stroka')}</button>
      <button class="md-btn md-btn-outlined" id="import-add-col">${T('ps.app.stolbec')}</button>
    </div>
    ${resultPanelHtml || ''}
    <div class="modal-close-row">
      <button class="md-btn md-btn-outlined" id="import-cancel-btn">${resultPanelHtml ? T('ps.app.zakryt') : T('ps.app.otmena')}</button>
      ${resultPanelHtml ? '' : `<button class="md-btn md-btn-filled" id="import-confirm-btn" ${hasNameMapping ? '' : 'disabled'}>${T('ps.app.import_btn', { n: rows.length })}</button>`}
    </div>
  `);

  $all('.import-header-edit').forEach((el) => {
    el.onblur = () => { importState.headers[Number(el.dataset.idx)] = el.textContent.trim(); };
  });
  $all('.import-mapping-select').forEach((sel) => {
    sel.onchange = () => {
      importState.mappings[Number(sel.dataset.idx)] = sel.value;
      renderImportModal(existingColumns); // перерисовать, чтобы обновить блокировку кнопки импорта
    };
  });
  $all('.import-cell').forEach((el) => {
    el.onblur = () => { importState.rows[Number(el.dataset.row)][Number(el.dataset.col)] = el.textContent; };
  });
  $all('.import-remove-row').forEach((btn) => {
    btn.onclick = () => {
      importState.rows.splice(Number(btn.dataset.idx), 1);
      importState.anomalies.splice(Number(btn.dataset.idx), 1);
      renderImportModal(existingColumns);
    };
  });
  $all('.import-remove-col').forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.idx);
      importState.headers.splice(idx, 1);
      importState.mappings.splice(idx, 1);
      importState.rows.forEach((r) => r.splice(idx, 1));
      importState.anomalies.forEach((r) => r.splice(idx, 1));
      renderImportModal(existingColumns);
    };
  });
  $('#import-add-row').onclick = () => {
    importState.rows.push(new Array(importState.headers.length).fill(''));
    importState.anomalies.push(new Array(importState.headers.length).fill(false));
    renderImportModal(existingColumns);
  };
  $('#import-add-col').onclick = () => {
    importState.headers.push(T('ps.app.column_new'));
    importState.mappings.push('__new__');
    importState.rows.forEach((r) => r.push(''));
    importState.anomalies.forEach((r) => r.push(false));
    renderImportModal(existingColumns);
  };
  $('#import-cancel-btn').onclick = () => { importState = null; closeModal(); };
  if (!resultPanelHtml) {
    const confirmBtn = $('#import-confirm-btn');
    if (confirmBtn) confirmBtn.onclick = () => confirmPdfImport(existingColumns);
  }
}

async function confirmPdfImport(existingColumns) {
  try {
    const { headers, rows, mappings } = importState;
    const keys = [];
    for (let i = 0; i < headers.length; i++) {
      if (mappings[i] === '__new__') {
        keys.push(await Students.resolveColumnByLabel(headers[i] || T('ps.app.column_n', { n: i + 1 })));
      } else {
        keys.push(mappings[i]);
      }
    }
    let imported = 0;
    const errors = [];
    for (const row of rows) {
      if (row.every((cell) => !cell || !cell.trim())) continue;
      const values = {};
      keys.forEach((key, idx) => { values[key] = row[idx] || ''; });
      try {
        await Students.save({ id: DB.uid(), classId: null, values }, { source: 'import' });
        imported++;
      } catch (e) {
        errors.push(`«${values.lastName || row[0] || '?'} ${values.firstName || ''}»: ${e.message}`);
      }
    }

    const cols = await Students.getColumns();
    renderStudentFormFields(cols);
    renderColumnsManager(cols);
    const classesAfterImport = await DB.list('classes');
    renderClassSelect(classesAfterImport); // см. комментарий в #add-student-btn
    renderStudentsTableHead(cols);
    renderStudentsTable(await Students.list(), classesAfterImport, cols);
    renderDashboard();

    const resultHtml = `
      <div class="panel" style="margin-top:14px;background:${errors.length ? '#FBEFE9' : '#EAF3EC'};">
        <h3 style="margin-top:0;">${T('ps.app.import_zavershen')}</h3>
        <p>${T('ps.app.imported_ok', { ok: imported, total: rows.length })}</p>
        ${errors.length ? `<p>${T('ps.app.not_imported', { n: errors.length })}</p><ul class="simple-list">${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
      </div>`;
    $('#pdf-import-status').textContent = (errors.length ? T('ps.app.import_summary_errors', { ok: imported, err: errors.length }) : T('ps.app.import_summary', { ok: imported })) + '.';
    renderImportModal(existingColumns, resultHtml);
  } catch (e) {
    // Любая непредвиденная ошибка теперь видна пользователю внутри окна,
    // а не приводит к «зависшему» модальному окну без обратной связи.
    renderImportModal(existingColumns, `
      <div class="panel" style="margin-top:14px;background:#FBEFE9;">
        <h3 style="margin-top:0;">${T('ps.app.ne_udalos_zavershit_import')}</h3>
        <p>${esc(e.message)}</p>
      </div>`);
  }
}

// ---------- EXPORT PICKER ----------
async function openExportPicker() {
  const columns = Students.exportColumns(await Students.getColumns());
  const saved = await DB.getMeta('studentExportColumns', columns.map((c) => c.key));
  openModal(`
    <h2>${T('ps.app.eksport_spiska_uchaschihsya')}</h2>
    <p class="hint">${T('ps.app.vyberite_kakie_stolbcy_vklyuchit')}</p>
    <div class="export-columns-grid">
      ${columns.map((c) => `
        <label class="export-col-check">
          <input type="checkbox" class="export-col-cb" value="${esc(c.key)}" ${saved.includes(c.key) ? 'checked' : ''}>
          ${esc(Students.label(c))}
        </label>`).join('')}
    </div>
    <div class="btn-row">
      <button class="md-btn md-btn-filled" id="export-do-pdf">${T('ps.app.skachat_pdf_spisok')}</button>
      <button class="md-btn md-btn-filled" id="export-do-xlsx">${T('ps.app.skachat_excel_xlsx')}</button>
      <button class="md-btn md-btn-outlined" id="export-do-csv">${T('ps.app.skachat_csv')}</button>
    </div>
    <p class="hint">${T('ps.app.fayl_xlsx_otkryvaetsya_v')}</p>
    <div class="modal-close-row"><button class="md-btn md-btn-outlined" id="export-close-btn">${T('ps.app.zakryt')}</button></div>
  `);

  const getSelectedColumns = async () => {
    const keys = $all('.export-col-cb').filter((cb) => cb.checked).map((cb) => cb.value);
    await DB.setMeta('studentExportColumns', keys);
    return columns.filter((c) => keys.includes(c.key));
  };

  const getClassesById = async () => {
    const cls = await DB.list('classes');
    return Object.fromEntries(cls.map((c) => [c.id, c]));
  };

  $('#export-do-pdf').onclick = async () => {
    const cols = await getSelectedColumns();
    const students = await Students.list();
    if (!(await PSPdf.ensure('pdf'))) return;
    await PdfExport.downloadStudentList(students, cols, await getClassesById());
  };
  $('#export-do-xlsx').onclick = async () => {
    const cols = await getSelectedColumns();
    const students = await Students.list();
    if (!(await PSPdf.ensure('excel'))) return;
    XlsxExport.downloadStudents(students, cols, await getClassesById());
  };
  $('#export-do-csv').onclick = async () => {
    const cols = await getSelectedColumns();
    const students = await Students.list();
    ExcelExport.downloadStudentsCsv(students, cols, await getClassesById());
  };
  $('#export-close-btn').onclick = closeModal;
}
