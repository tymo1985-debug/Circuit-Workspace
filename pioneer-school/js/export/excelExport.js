// excelExport.js — экспорт CSV (открывается в Excel), UTF-8 BOM для корректной кириллицы

const ExcelExport = {
  _download(filename, csvContent) {
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  _escape(value) {
    let str = String(value ?? '');
    // Защита от формульной инъекции: значение, начинающееся с = + - @ (или с
    // табуляции/CR перед ними), Excel и Google Таблицы трактуют как формулу.
    // Данные сюда попадают из ручного ввода и импорта PDF, поэтому нейтрализуем
    // их одинарной кавычкой — она не отображается в ячейке.
    if (/^[\t\r]*[=+\-@]/.test(str)) str = "'" + str;
    if (/[",\n\r]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  },

  toCsv(headers, rows) {
    const lines = [headers.map((h) => this._escape(h)).join(',')];
    rows.forEach((row) => lines.push(row.map((v) => this._escape(v)).join(',')));
    return lines.join('\r\n');
  },

  _formatValue(column, raw) {
    if (raw === undefined || raw === null || raw === '') return '';
    if (column.type === 'select' && Array.isArray(column.options)) {
      const opt = column.options.find((o) => o.value === raw);
      return opt ? opt.label : raw;
    }
    return String(raw);
  },

  _buildStudentAoa(students, columns, classesById) {
    const headers = [...columns.map((c) => c.label), D('doc.ps.list.class')];
    const rows = students.map((s) => [
      ...columns.map((c) => this._formatValue(c, Students.cellValue(s, c))),
      classesById && classesById[s.classId] ? classesById[s.classId].name : ''
    ]);
    return { headers, rows };
  },

  downloadStudentsCsv(students, columns, classesById) {
    const { headers, rows } = this._buildStudentAoa(students, columns, classesById);
    this._download('students.csv', this.toCsv(headers, rows));
  },

  /* downloadStudentsXlsx() переехал в js/export/xlsxExport.js (30.08.2026):
     он единственный здесь требовал SheetJS, а остальные выгрузки —
     чистый CSV и обязаны работать без библиотек. Строки листа он по-прежнему
     берёт отсюда, через _buildStudentAoa(). */

  downloadTextbookOrder(order) {
    const headers = [D('doc.ps.csv.metric'), D('doc.ps.csv.value')];
    const rows = [
      [D('doc.ps.order.requested'), order.requestedByStudents || 0],
      [D('doc.ps.order.in_stock'), order.alreadyInStock || 0],
      [D('doc.ps.order.to_order'), order.orderQuantity ?? Textbooks.calcOrderQuantity(order)],
      [D('doc.ps.order.received'), order.received ? D('doc.ps.yes_short') : D('doc.ps.no_short')]
    ];
    this._download('textbook-order.csv', this.toCsv(headers, rows));
  }
};

window.ExcelExport = ExcelExport;
