// pdfExport.js — генерация PDF-отчётов (jsPDF)
// Весь текст — настоящим текстом встроенного шрифта Noto Sans (общий шрифт PDF
// всего приложения, shared/fonts/noto-sans-pdf-regular.js; до Ф6 визуального
// аудита 24.10.2026 — субсет DejaVu). Раньше списки и формуляры рисовались
// построчно картинками через canvas: текст не выделялся, файлы были тяжёлыми
// (список из 12 учащихся — 424 КБ). Решение Алекса 21.10.2026, п.26 аудита.

const PdfExport = {
  // Единая проверка внешней библиотеки. Раньше при недоступном CDN
  // `const { jsPDF } = window.jspdf` падал с TypeError, и кнопка экспорта
  // просто «ничего не делала» — без единого сообщения пользователю
  // (в excelExport такая проверка уже была, здесь её не хватало).
  _requireJsPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      const message = 'Библиотека для PDF не загрузилась. Проверьте подключение к интернету и обновите страницу.';
      if (self.CWDialog) self.CWDialog.alert(message); // общий диалог (аудит 09 U5, срез 5)
      throw new Error(message);
    }
    return window.jspdf.jsPDF;
  },

  /** Новый A4-документ со встроенным кириллическим шрифтом. */
  _textDoc(orientation) {
    const jsPDF = this._requireJsPdf();
    const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: orientation || 'portrait' });
    this._ensureCyrillicFont(doc);
    doc.setFont('NotoSans', 'normal');
    doc.setTextColor(20);
    return doc;
  },

  /**
   * Абзац текстом с переносом по ширине; перенос страницы — между строками,
   * а не посреди строки. Возвращает новый y.
   */
  _para(doc, text, x, y, { size = 11, width = 515, gap = 4, color = 20 } = {}) {
    const pageHeight = doc.internal.pageSize.getHeight();
    const lineH = size * 1.3;
    doc.setFontSize(size);
    doc.setTextColor(color);
    doc.splitTextToSize(this._sanitizeForFont(text), width).forEach((line) => {
      if (y + lineH > pageHeight - 40) { doc.addPage(); y = 50; }
      doc.text(line, x, y, { baseline: 'top' });
      y += lineH;
    });
    return y + gap;
  },

  async buildDocument(title, lines) {
    const doc = this._textDoc();
    let y = this._para(doc, title, 40, 50, { size: 16, gap: 12 });
    for (const line of lines) y = this._para(doc, line, 40, y, { size: 11 });
    return doc;
  },

  // Список учащихся — таблицей, без выбывших (п.26 аудита): раньше это был
  // сплошной текст «столбец: значение · …» по каждому, включая выбывших.
  async downloadStudentList(students, columns, classesById) {
    const cols = columns && columns.length ? columns : await Students.getColumns();
    const byKey = (k) => cols.find((c) => c.key === k);
    const value = (s, k) => { const c = byKey(k); return c ? this._formatValue(c, (s.values || {})[k]) : ''; };
    const active = students.filter((s) => Students.isExpected(s));
    const label = (k, fallback) => { const c = byKey(k); return c ? (Students.label ? Students.label(c) : c.label) : fallback; };
    const head = ['№', `${label('lastName', '')} ${label('firstName', '')}`.trim(), D('doc.ps.list.class'), label('phone', 'Tel.'), label('email', 'E-mail')];
    const rows = active.map((s, i) => [
      String(i + 1),
      `${value(s, 'lastName')} ${value(s, 'firstName')}`.trim(),
      classesById[s.classId] ? classesById[s.classId].name : D('doc.ps.list.no_class'),
      value(s, 'phone'),
      value(s, 'email'),
    ]);
    const doc = this._textDoc();
    let y = this._para(doc, D('doc.ps.list.students_title'), 40, 50, { size: 16, gap: 12 });
    this._table(doc, head, rows, y, [28, 170, 110, 100, 107]);
    doc.save('students-list.pdf');
  },

  /** Простая таблица текстом: перенос внутри ячейки, строка не режется страницей, шапка повторяется. */
  _table(doc, head, rows, y, widths) {
    const x0 = 40, size = 9.5, lineH = size * 1.3, pad = 4;
    const pageHeight = doc.internal.pageSize.getHeight();
    const draw = (cells, isHead) => {
      doc.setFontSize(size);
      const wrapped = cells.map((c, i) => doc.splitTextToSize(this._sanitizeForFont(c || ''), widths[i] - pad * 2));
      const h = Math.max(...wrapped.map((w) => w.length)) * lineH + pad * 2;
      if (y + h > pageHeight - 40) { doc.addPage(); y = 50; if (!isHead) draw(head, true); }
      let x = x0;
      if (isHead) { doc.setFillColor(238, 242, 240); doc.rect(x0, y, widths.reduce((a, b) => a + b, 0), h, 'F'); }
      doc.setDrawColor(200); doc.setTextColor(isHead ? 60 : 20);
      wrapped.forEach((lines, i) => {
        doc.rect(x, y, widths[i], h);
        lines.forEach((line, k) => doc.text(line, x + pad, y + pad + k * lineH, { baseline: 'top' }));
        x += widths[i];
      });
      y += h;
    };
    draw(head, true);
    rows.forEach((r) => draw(r, false));
    return y;
  },

  _formatValue(column, raw) {
    if (raw === undefined || raw === null || raw === '') return '';
    if (column.type === 'select' && Array.isArray(column.options)) {
      const opt = column.options.find((o) => o.value === raw);
      return opt ? opt.label : raw;
    }
    return String(raw);
  },

  // Формуляр одного учащегося — компактная карточка со всеми его данными.
  // Используется как для скачивания по одному студенту, так и как «страница» в общем PDF.
  _renderStudentFormulaire(doc, student, columns, classLabel, startY, pageHeight, marginX) {
    let y = startY;
    const fullName = `${(student.values || {}).lastName || ''} ${(student.values || {}).firstName || ''}`.trim() || D('doc.ps.form.no_name');
    y = this._para(doc, D('doc.ps.form.student_title', { name: fullName }), marginX, y, { size: 15, gap: 8 });
    if (classLabel) y = this._para(doc, `${D('doc.ps.list.class')}: ${classLabel}`, marginX, y, { size: 11, gap: 8 });
    for (const col of columns) {
      const value = this._formatValue(col, Students.cellValue(student, col)) || '—';
      y = this._para(doc, `${col.label}: ${value}`, marginX, y, { size: 11.5, gap: 5 });
    }
    return y;
  },

  async downloadStudentFormulaire(student, columns, classLabel) {
    const doc = this._textDoc();
    const pageHeight = doc.internal.pageSize.getHeight();
    this._renderStudentFormulaire(doc, student, columns, classLabel, 50, pageHeight, 40);
    const fullName = `${(student.values || {}).lastName || ''}-${(student.values || {}).firstName || ''}`.trim() || 'student';
    doc.save(`formulaire-${fullName}.pdf`);
  },

  // Один PDF, одна страница на каждого учащегося — удобно распечатать/разослать всем сразу.
  async downloadAllStudentFormulaires(students, columns, classesById) {
    const doc = this._textDoc();
    const pageHeight = doc.internal.pageSize.getHeight();
    students.forEach((s, idx) => {
      if (idx > 0) doc.addPage();
      const classLabel = classesById && classesById[s.classId] ? classesById[s.classId].name : '';
      this._renderStudentFormulaire(doc, s, columns, classLabel, 50, pageHeight, 40);
    });
    doc.save('formulaires-all.pdf');
  },

  // ——— Формуляр регистрации (register.html) ———
  // Дата в языке документа: у польского и немецкого формуляра русское
  // «12 марта 2026 г.» выглядело бы опечаткой.
  _formatDocDate(value) {
    return (typeof PSDocLang !== 'undefined') ? PSDocLang.date(value) : String(value || '');
  },

  /* buildRegistrationLines() и downloadRegistrationFormulaire() удалены
     30.08.2026 вместе с трактом выдачи PDF на публичной странице анкеты.
     Их вызывали только две кнопки register.html; тракт признан мёртвым
     владельцем проекта. Карточка регистрации как бумага больше не
     существует — анкета уходит письмом и в WhatsApp текстом. */

  async downloadTextbookOrder(order) {
    const yn = (flag) => (flag ? D('doc.ps.yes_short') : D('doc.ps.no_short'));
    const lines = [
      `${D('doc.ps.order.requested')}: ${order.requestedByStudents || 0}`,
      `${D('doc.ps.order.in_stock')}: ${order.alreadyInStock || 0}`,
      `${D('doc.ps.order.to_order_full')}: ${order.orderQuantity ?? Textbooks.calcOrderQuantity(order)}`,
      `${D('doc.ps.order.received')}: ${yn(order.received)}`,
      `${D('doc.ps.order.recounted')}: ${yn(order.recountedOnReceipt)}`,
      '',
      D('doc.ps.order.other_langs'),
      ...(order.otherLanguageRequests || []).map((r) => `  ${r.language}: ${r.qty}`),
      '',
      D('doc.ps.order.braille'),
      ...(order.brailleRequests || []).map((r) => `  ${r.studentName || r.studentId}: ${r.format}`)
    ];
    const doc = await this.buildDocument(D('doc.ps.order.title'), lines);
    doc.save('textbook-order.pdf');
  },

  // ---------- Печатный бланк регистрации (для рассылки пионерам) ----------
  // Как и весь файл, бланк набран встроенным шрифтом Noto Sans (субсет).
  //
  // Важное ограничение (проверено на практике): сделать этот PDF по-настоящему
  // интерактивным (с полями, которые пионер печатает прямо в Adobe/Preview)
  // ненадёжно — у jsPDF нет способа привязать встроенный кириллический шрифт
  // к полю так, чтобы ЛЮБОЙ PDF-редактор корректно показывал вводимый текст
  // (только к содержимому на момент создания). Поэтому бланк — для печати и
  // заполнения от руки, либо как приложение к ссылке на онлайн-формуляр
  // (register.html), а не замена ему.
  // ⚠️ ПРОВЕРКА ИДЁТ ПО ДОКУМЕНТУ, А НЕ ПО ФЛАГУ НА PdfExport. Так было до
  // 14.08.2026: флаг `this._cyrillicFontLoaded` жил на модуле и после первого
  // PDF навсегда оставался true, а addFont() регистрирует шрифт в КОНКРЕТНОМ
  // экземпляре jsPDF. Второй бланк за ту же сессию (без перезагрузки страницы)
  // молча уходил на встроенный `times`, и кириллица в нём ломалась.
  // Воспроизведено на jsPDF 2.5.1: setFont(<встроенный>) во втором документе
  // пишет в консоль «Unable to look up font label» и возвращает `times`.
  _ensureCyrillicFont(doc) {
    var list = typeof doc.getFontList === 'function' ? doc.getFontList() : null;
    if (list && list.NotoSans) return;
    if (!window.PDF_FONT_NOTO_SANS) throw new Error('Шрифт для PDF-бланка не загрузился.');
    doc.addFileToVFS('NotoSans.ttf', window.PDF_FONT_NOTO_SANS);
    doc.addFont('NotoSans.ttf', 'NotoSans', 'normal');
  },

  // Шрифт бланка урезан (см. scripts/build-pdf-font-subset.mjs) до ASCII +
  // Latin-1 Supplement + Latin Extended-A + всей кириллицы + пунктуации. Любой
  // символ ВНЕ этого набора (например, «·», emoji, стрелки) не отрисуется — и,
  // что важнее, jsPDF при этом обрежет ВЕСЬ текстовый вызов начиная с этого
  // символа, без ошибки и без предупреждения (проверено на практике). Эта
  // функция подстраховывает: заменяет неизвестные символы на «-», чтобы одна
  // забытая точка/тире не «съедала» остаток строки.
  //
  // ДИАПАЗОНЫ ЗДЕСЬ И В ШРИФТЕ ДОЛЖНЫ СОВПАДАТЬ. До подключения языка документа
  // whitelist был `\x20-\x7E`, три знака и кириллица — то есть ł ż ą ä ö ü ß
  // превращались в дефисы ещё до шрифта, и польский бланк печатался как
  // «Szko-a». Расширяя набор глифов скриптом scripts/build-pdf-font-subset.mjs,
  // править и эту строку; скрипт предупреждает, если они разошлись.
  //   \u00A0-\u017F — Latin-1 Supplement + Latin Extended-A (de/pl/en)
  //   \u0400-\u04FF — кириллица целиком (ru + uk)
  //   \u2013\u2014\u2018-\u201E\u2026\u2116 — тире, кавычки, многоточие, №
  _sanitizeForFont(str) {
    return String(str ?? '').replace(/[^\x20-\x7E\u00A0-\u017F\u0400-\u04FF\u2013\u2014\u2018-\u201E\u2026\u2116]/g, '-');
  },

  _checkbox(doc, x, y, label, size = 9) {
    doc.setDrawColor(90);
    doc.rect(x, y - size + 2, size, size);
    doc.setFont('NotoSans');
    doc.setFontSize(11);
    doc.setTextColor(20);
    doc.text(this._sanitizeForFont(label), x + size + 4, y);
  },

  _sectionTitle(doc, y, text) {
    doc.setFont('NotoSans');
    doc.setFontSize(13);
    doc.setTextColor(20);
    doc.text(this._sanitizeForFont(text), 40, y);
    doc.setDrawColor(200);
    doc.line(40, y + 4, 555, y + 4);
    return y + 22;
  },

  // Подпись. `maxWidth` — ширина, после которой текст переносится на
  // следующую строку.
  //
  // ЗАЧЕМ ПЕРЕНОС. Без него jsPDF рисует строку одной линией и молча уводит
  // хвост за правое поле — бумага обрезает. Вопрос про автомобиль вылезал на
  // 16 пунктов уже по-русски (531 при 515 доступных); в немецком и польском
  // те же вопросы длиннее ещё на четверть. Соседний _labelLine умеет
  // ужиматься с 09.08.2026, _label — не умел.
  //
  // @returns {number} y последней нарисованной строки: если подпись заняла
  //   две строки, вызывающий код должен знать об этом, иначе следующий
  //   элемент ляжет поверх.
  _label(doc, x, y, text, size = 11, maxWidth = 0) {
    doc.setFont('NotoSans');
    doc.setFontSize(size);
    doc.setTextColor(20);
    const safe = this._sanitizeForFont(text);
    if (!maxWidth) {
      doc.text(safe, x, y);
      return y;
    }
    const lines = doc.splitTextToSize(safe, maxWidth);
    doc.text(lines, x, y);
    return y + (lines.length - 1) * (size + 3);
  },

  // Двоеточие после подписи дорисовывается здесь, а не хранится в словаре:
  // переводчику достаётся чистая подпись без пунктуации, одинаковая для
  // бумаги и онлайн-анкеты. Пустую строку не трогаем — «:» в одиночестве
  // выглядел бы как опечатка.
  _withColon(text) {
    return text ? text + ':' : text;
  },

  _answerLine(doc, x, y, width) {
    doc.setDrawColor(140);
    doc.line(x, y, x + width, y);
  },

  // Подпись и линия для ответа рядом с ней.
  //
  // ЗАЧЕМ НЕ ПРОСТО ДВА ВЫЗОВА. Координаты линий в бланке подобраны на глаз под
  // русские подписи: «Фамилия:» кончается раньше x=100, поэтому линия начинается
  // со 100. В немецком и польском те же подписи длиннее, и линия прошла бы прямо
  // по буквам. Поэтому заданная координата — МИНИМУМ, а не точное место: если
  // подпись шире, линия сдвигается вправо и на столько же укорачивается, не
  // вылезая за правое поле. На русском раскладка не меняется ни на пункт.
  _labelLine(doc, x, y, text, lineX, lineWidth, size = 11) {
    const label = this._withColon(text);
    this._label(doc, x, y, label, size);
    const start = Math.max(lineX, x + doc.getTextWidth(this._sanitizeForFont(label)) + 8);
    const end = lineX + lineWidth;
    if (end > start + 20) this._answerLine(doc, start, y + 2, end - start);
  },

  // Ряд чекбоксов с подписями. `x` каждого элемента — тоже минимум: элементы
  // текут слева направо, и длинная подпись сдвигает следующий, а не оказывается
  // под ним. Если ряд перестаёт помещаться по ширине, он переносится.
  // @returns {number} новый y
  _checkboxRow(doc, y, items, size = 9) {
    const RIGHT = 555;
    let cursor = 0;
    for (const item of items) {
      doc.setFont('NotoSans');
      doc.setFontSize(11);
      const width = size + 4 + doc.getTextWidth(this._sanitizeForFont(item.label)) + 18;
      let x = Math.max(item.x, cursor);
      if (x + width > RIGHT && cursor > 0) { y += 20; x = items[0].x; }
      this._checkbox(doc, x, y, item.label, size);
      cursor = x + width;
    }
    // Правый край последнего элемента: тому, кто дорисовывает линию для
    // ответа следом за рядом («Другой: ______»), нужно знать, где ряд
    // реально кончился. С жёсткой координатой линия заходила под подпись —
    // «Другой:» дотягивался до 506, а линия начиналась с 475.
    this._lastCheckboxRowEnd = cursor;
    return y;
  },

  // Печатный бланк собирается из схемы (RegistrationSchema): разделы, поля и
  // порядок — оттуда, координаты — раскладочные подсказки `pdf` у поля и
  // `pdfBreak` у раздела (описание — в шапке registrationSchema.js). До
  // 18.11.2026 бланк был разложен здесь вручную; подсказки воспроизводят ту
  // раскладку точно — бумага не изменилась ни на пункт ни в одном языке.
  //
  // Поле рисуется одним из пяти способов по типу; каждый возвращает новый y.
  // Шаг после поля (`after`) откладывается до следующего: поле с `sameRow`
  // продолжает ряд предыдущего, а не начинает новый.
  _blankField(doc, y, field, fields) {
    const P = field.pdf || {};
    const x = P.x || 40;
    const label = P.label || field.label;
    const lineEnd = (lineX) => (P.lineW ? lineX + P.lineW : 555);
    const opts = (field.options || []);
    const optLabel = (o) => o.pdfLabel || o.label;

    if (field.type === 'check') {
      return this._checkboxRow(doc, y, [{ x, label }]);
    }
    if (field.type === 'radio' || field.type === 'checkboxes') {
      // Подпись radio — вопрос со своим «?», двоеточие ему не нужно.
      const text = field.type === 'radio' ? label : this._withColon(label);
      // «Да / Нет» — рядом с вопросом, если ряд влезает в ширину (30.11.2026,
      // бланк на одном листе A4). Иначе — прежним рядом под вопросом.
      if (field.type === 'radio') {
        doc.setFont('NotoSans');
        doc.setFontSize(11);
        const labelEnd = 40 + doc.getTextWidth(this._sanitizeForFont(text)) + 18;
        const rowW = opts.reduce((w, o) => w + 13 + doc.getTextWidth(this._sanitizeForFont(optLabel(o))) + 18, 0);
        if (labelEnd + rowW <= 555) {
          this._label(doc, 40, y, text, 11);
          return this._checkboxRow(doc, y, opts.map((o, i) => ({ x: i ? 0 : labelEnd, label: optLabel(o) })));
        }
      }
      y = this._label(doc, 40, y, text, 11, 515);
      y += 20;
      // Вариант, раскрывающий текстовое поле, печатается своим рядом с линией.
      const opener = (o) => fields.find((f) => f.type === 'text' && f.showIf
        && f.showIf.field === field.key && f.showIf.includes === o.value);
      const optionX = P.optionX || [];
      const inline = opts.filter((o) => !opener(o))
        .map((o, i) => ({ x: optionX[i] !== undefined ? optionX[i] : (i ? 0 : 40), label: optLabel(o) }));
      if (inline.length) y = this._checkboxRow(doc, y, inline);
      opts.filter(opener).forEach((o) => {
        const other = opener(o);
        // Тот же ряд, если после него остаётся ≥ 120 пт на «Другой: ____»
        // (бланк на одном листе A4, 30.11.2026); иначе — своим рядом.
        doc.setFont('NotoSans');
        doc.setFontSize(11);
        const ownW = 13 + doc.getTextWidth(this._sanitizeForFont(this._withColon(optLabel(o)))) + 18;
        const sameRow = inline.length && (this._lastCheckboxRowEnd || 0) + ownW + 120 <= 555;
        if (sameRow) {
          y = this._checkboxRow(doc, y, [{ x: this._lastCheckboxRowEnd, label: this._withColon(optLabel(o)) }]);
        } else {
          y += 20;
          y = this._checkboxRow(doc, y, [{ x: 40, label: this._withColon(optLabel(o)) }]);
        }
        // Линия начинается после подписи ряда: свой ряд оставляет ей место
        // при любом переводе («Другой:» / «Andere:»).
        const start = Math.max((other.pdf && other.pdf.lineX) || 40, (this._lastCheckboxRowEnd || 0) - 12);
        if (555 > start + 20) this._answerLine(doc, start, y + 2, 555 - start);
      });
      return y;
    }
    if (field.type === 'textarea' && !P.inline) {
      y = this._label(doc, 40, y, this._withColon(label), 10.5, 515);
      y += 18;
      for (let i = 0; i < (field.pdfLines || 1); i++) {
        this._answerLine(doc, 40, y, 515);
        if (i < (field.pdfLines || 1) - 1) y += 22;
      }
      return y;
    }
    // text | email | tel | textarea с pdf.inline — «подпись: ______»
    const lineX = P.lineX || x;
    this._labelLine(doc, x, y, label, lineX, lineEnd(lineX) - lineX);
    return y;
  },

  _blankAfter(field) {
    const P = field.pdf || {};
    if (P.after !== undefined) return P.after;
    return (field.type === 'textarea' && !P.inline) ? 22 + 6 : 24;
  },

  async downloadRegistrationBlankForm(config) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    this._ensureCyrillicFont(doc);
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let y = 46;

    doc.setFont('NotoSans');
    doc.setFontSize(18);
    doc.setTextColor(20);
    /* Перенос по maxWidth занимает несколько строк: сдвиг считаем по их числу,
       иначе длинный заголовок наезжает на подзаголовок. */
    const titleLines = doc.splitTextToSize(this._sanitizeForFont(config.title || D('doc.ps.reg.title')), pageWidth - 80);
    doc.text(titleLines, 40, y);
    y += 4 + titleLines.length * 21;
    doc.setFontSize(11);
    doc.setTextColor(90);
    const leadLines = doc.splitTextToSize(this._sanitizeForFont(D('doc.ps.blank.lead')), pageWidth - 80);
    doc.text(leadLines, 40, y);
    y += 10 + leadLines.length * 13;

    const S = window.RegistrationSchema;
    for (const section of S.sections) {
      if (section.pdfBreak && y > pageHeight - section.pdfBreak) { doc.addPage(); y = 50; }
      y = this._sectionTitle(doc, y, section.heading) - 2;
      // Текстовое поле, раскрываемое вариантом checkboxes, рисуется в ряду
      // этого варианта (см. _blankField) — отдельно его не печатаем.
      const own = section.fields.filter((f) => !(f.type === 'text' && f.showIf
        && section.fields.some((g) => g.key === f.showIf.field && g.type === 'checkboxes')));
      let pending = 0;
      own.forEach((f) => {
        if (!(f.pdf && f.pdf.sameRow)) y += pending;
        y = this._blankField(doc, y, f, section.fields);
        pending = this._blankAfter(f);
      });
      // Между разделами — шаг последнего поля; линии textarea оставляют место
      // сами (30.11.2026: прежние +8 пунктов сняты — бланк на одном листе A4).
      y += pending;
    }

    // Информация для учащегося. Перенос — только если блок реально не влезает
    // (раньше — с запасом 140 пт, и он один уходил на второй лист).
    doc.setFont('NotoSans');
    doc.setFontSize(10.5);
    const closingLines = doc.splitTextToSize(this._sanitizeForFont(D('doc.ps.reg.closing')), 515);
    y -= 10;
    if (y + 18 + closingLines.length * 13 + 10 + 16 + 28 > pageHeight - 30) { doc.addPage(); y = 50; }
    doc.setDrawColor(210);
    doc.line(40, y, 555, y);
    y += 18;
    doc.setTextColor(70);
    doc.text(closingLines, 40, y);
    y += closingLines.length * 13 + 10;

    const askElder = D('doc.ps.send.ask_elder');
    const deadline = config.deadline ? this._formatDocDate(config.deadline) : askElder;
    doc.setTextColor(20);
    // Двоеточие и значение дорисовываются здесь: в словаре лежит чистая
    // подпись, одинаковая для бланка, онлайн-страницы и интерактивного PDF.
    doc.text(this._sanitizeForFont(`${this._withColon(D('doc.ps.send.deadline'))} ${deadline}`), 40, y);
    y += 16;
    // Дефис списка — тоже разметка, а не текст: он был частью строки словаря
    // и переводчику пришлось бы помнить, что его нельзя терять.
    const how = this._sanitizeForFont(this._withColon(D('doc.ps.send.how')));
    const ways = [
      `${this._withColon(D('doc.ps.send.by_email'))} ${config.email || askElder}`,
      `${this._withColon(D('doc.ps.send.by_whatsapp'))} ${config.whatsapp || askElder}`
    ].map((s) => this._sanitizeForFont(s));
    // Способы отправки — одной строкой, если влезают (бланк на одном листе).
    const oneLine = `${how} ${ways.join(';   ')}`;
    if (doc.getTextWidth(oneLine) <= 515) {
      doc.text(oneLine, 40, y);
    } else {
      doc.text(how, 40, y); y += 14;
      doc.text(`- ${ways[0]}`, 50, y); y += 14;
      doc.text(`- ${ways[1]}`, 50, y);
    }

    doc.save('registration-blank-form.pdf');
  },

  // S-253 (Ф7): две таблицы из AfterSchool.report(); скрытые строки не печатаются.
  async downloadS253(report) {
    const reason = (r) => r.reason || (r.reasonCode ? D('doc.ps.s253.reason.' + r.reasonCode) : D('doc.ps.s253.no_comment'));
    const from = (r) => (r.origin ? D('doc.ps.s253.from.' + r.origin) : '');
    const p1 = (report.page1 || []).filter((r) => !r.hidden);
    const p2 = (report.page2 || []).filter((r) => !r.hidden);
    const doc = this._textDoc();
    let y = this._para(doc, D('doc.ps.s253.title'), 40, 50, { size: 16, gap: 12 });
    y = this._para(doc, D('doc.ps.s253.page1'), 40, y, { size: 11, gap: 6 });
    y = p1.length
      ? this._table(doc, ['№', D('doc.ps.s253.col.name'), D('doc.ps.s253.col.cong'), D('doc.ps.s253.col.reason')],
        p1.map((r, i) => [String(i + 1), r.name, r.congregation || '', reason(r)]), y, [28, 170, 140, 177]) + 18
      : this._para(doc, '—', 40, y, { size: 11, gap: 14 });
    y = this._para(doc, D('doc.ps.s253.page2'), 40, y, { size: 11, gap: 6 });
    if (p2.length) {
      this._table(doc, ['№', D('doc.ps.s253.col.name'), D('doc.ps.s253.col.cong'), D('doc.ps.s253.col.from')],
        p2.map((r, i) => [String(i + 1), r.name, r.congregation || '', from(r)]), y, [28, 170, 160, 157]);
    } else {
      this._para(doc, '—', 40, y, { size: 11 });
    }
    doc.save('s253-report.pdf');
  },

  // ---------- Письмо учащемуся (фаза 6, 14.08.2026) ----------
  // Своя вёрстка, а не buildDocument(): у письма заголовок и абзацы из шаблона,
  // оформление — знаками, которые разбирает общий CWDocFormat (22.12.2026).
  // Начертания лежат в наборе `letter` (js/pdfstack.js).
  LETTER_FONTS: {
    normal: ['NotoSans.ttf', 'PDF_FONT_NOTO_SANS'],
    bold: ['NotoSans-Bold.ttf', 'PDF_FONT_NOTO_SANS_BOLD'],
    italic: ['NotoSans-Italic.ttf', 'PDF_FONT_NOTO_SANS_ITALIC'],
    bolditalic: ['NotoSans-BoldItalic.ttf', 'PDF_FONT_NOTO_SANS_BOLDITALIC']
  },

  /** Включить начертание куска. Шрифт добавляется в документ, только когда он
      понадобился: письмо без выделений весит как раньше. */
  _letterStyle(doc, run, size) {
    const style = (run.b ? 'bold' : '') + (run.i ? 'italic' : '') || 'normal';
    const has = (doc.getFontList().NotoSans || []).includes(style);
    if (!has) {
      const [file, name] = this.LETTER_FONTS[style];
      if (!window[name]) throw new Error('Шрифт для письма не загрузился: ' + name);
      doc.addFileToVFS(file, window[name]);
      doc.addFont(file, 'NotoSans', style);
    }
    doc.setFont('NotoSans', style);
    doc.setFontSize(size);
  },

  /** Куски строки → строки бумаги по ширине: [[{ text, run, w, space }]]. */
  _wrapRuns(doc, runs, width, size) {
    const lines = [[]];
    let used = 0;
    let word = [];   // слово может состоять из кусков разного начертания
    let wordW = 0;
    const put = (piece) => { lines[lines.length - 1].push(piece); used += piece.w; };
    const next = () => {
      const line = lines[lines.length - 1];
      while (line.length && line[line.length - 1].space) line.pop();
      lines.push([]);
      used = 0;
    };
    const flush = () => {
      if (used && used + wordW > width) next();
      word.forEach((piece) => {
        if (used + piece.w <= width) return void put(piece);
        // Длиннее строки (ссылка) — режется по буквам.
        this._letterStyle(doc, piece.run, size);
        let part = '';
        for (const ch of piece.text) {
          if (part && used + doc.getTextWidth(part + ch) > width) {
            put({ text: part, run: piece.run, w: doc.getTextWidth(part) });
            next();
            part = '';
          }
          part += ch;
        }
        if (part) put({ text: part, run: piece.run, w: doc.getTextWidth(part) });
      });
      word = [];
      wordW = 0;
    };
    runs.forEach((run) => {
      this._sanitizeForFont(run.text.replace(/\t/g, ' ')).split(/( +)/).forEach((text) => {
        if (!text) return;
        this._letterStyle(doc, run, size);
        const piece = { text, run, w: doc.getTextWidth(text), space: text[0] === ' ' };
        if (piece.space) { flush(); put(piece); } else { word.push(piece); wordW += piece.w; }
      });
    });
    flush();
    const last = lines[lines.length - 1];
    while (last.length && last[last.length - 1].space) last.pop();
    return lines;
  },

  /** Одна строка бумаги. `extra` — добавка к каждому пробелу (по ширине). */
  _drawPieces(doc, pieces, x, y, size, extra) {
    // Соседи одного начертания — одним вызовом: текст в PDF ищется целиком.
    const parts = [];
    pieces.forEach((piece) => {
      const last = parts[parts.length - 1];
      if (last && last.run === piece.run && !extra) { last.text += piece.text; last.w += piece.w; }
      else parts.push({ text: piece.text, run: piece.run, w: piece.w + (piece.space ? extra : 0) });
    });
    parts.forEach((part) => {
      this._letterStyle(doc, part.run, size);
      doc.text(part.text, x, y);
      if (part.run.u) {
        doc.setDrawColor(20);
        doc.setLineWidth(size * 0.05);
        doc.line(x, y + size * 0.14, x + part.w, y + size * 0.14);
      }
      x += part.w;
    });
  },

  /**
   * @param {Object} input
   *   {string} input.title — заголовок документа (имя из библиотеки шаблонов)
   *   {string} input.body  — ГОТОВЫЙ текст, подстановка уже выполнена
   * @returns {Object} jsPDF
   */
  buildLetterDoc({ title, body }) {
    const jsPDF = this._requireJsPdf();
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    this._ensureCyrillicFont(doc);
    doc.setTextColor(20);

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 56;
    const marginTop = 64;
    const marginBottom = 56;
    const maxWidth = pageWidth - marginX * 2;
    const SIZE = 11.5;
    const LINE = 16;
    const LIST_INDENT = 22;
    let y = marginTop;

    if (title) {
      doc.setFont('NotoSans', 'normal');
      doc.setFontSize(14);
      doc.splitTextToSize(this._sanitizeForFont(title), maxWidth).forEach((line) => {
        doc.text(line, marginX, y);
        y += 19;
      });
      y += 10;
    }

    // Строка шаблона — строка письма: перенос набран человеком осмысленно.
    // Пустая даёт отбивку абзаца, а не полную строку: иначе письмо
    // растягивается на лишний лист.
    CWDocFormat.parse(body ?? '', CWDocFormat.forModule('pioneer-school')).forEach((item) => {
      const blank = !item.runs.some((run) => run.text.trim());
      if (blank && !item.list) { y += LINE * 0.6; return; }
      const indent = item.list ? LIST_INDENT : 0;
      const width = maxWidth - indent;
      this._wrapRuns(doc, item.runs, width, SIZE).forEach((pieces, i, all) => {
        if (y > pageHeight - marginBottom) { doc.addPage(); doc.setTextColor(20); y = marginTop; }
        if (item.list && i === 0) {
          if (item.list === 'ul') {
            doc.setFillColor(20);
            doc.circle(marginX + indent - 11, y - SIZE * 0.3, 1.6, 'F');
          } else {
            this._letterStyle(doc, {}, SIZE);
            doc.text(`${item.n}.`, marginX + indent - 6, y, { align: 'right' });
          }
        }
        const free = width - pieces.reduce((sum, piece) => sum + piece.w, 0);
        const gaps = pieces.filter((piece) => piece.space).length;
        const wide = item.align === 'justify' && gaps && i < all.length - 1;
        const shift = item.align === 'right' ? free : item.align === 'center' ? free / 2 : 0;
        this._drawPieces(doc, pieces, marginX + indent + shift, y, SIZE, wide ? free / gaps : 0);
        y += LINE;
      });
    });

    return doc;
  },

  downloadLetter({ title, body, filename }) {
    const doc = this.buildLetterDoc({ title, body });
    doc.save(filename || 'letter.pdf');
  }
};

window.PdfExport = PdfExport;
