// pdfFormExport.js — генерация ИНТЕРАКТИВНОЙ PDF-анкеты (AcroForm).
//
// Почему не jsPDF (которым сделан остальной экспорт в проекте):
// у jsPDF нет способа объявить встроенный кириллический шрифт в словаре /DR
// самой формы. Без /DR просмотрщик не знает, каким шрифтом рисовать текст,
// который пользователь ВВОДИТ сам — поле либо пустое, либо с «кракозябрами».
// Проверено на практике, поэтому здесь используется pdf-lib, где /DR можно
// задать явно (см. _finalizeForm ниже — это ключевой шаг всей задачи).
//
// Структура анкеты берётся из общей схемы (js/modules/registrationSchema.js),
// настройки школы — из настроек приложения. Шаблон при этом не меняется.

const PdfFormExport = {
  PAGE_W: 595.28,
  PAGE_H: 841.89,
  MARGIN: 36,
  // Анкета обязана умещаться на ОДИН лист A4 (решение Алекса 30.11.2026):
  // её печатают и отправляют фото/сканом. Раскладка компактная (подпись и
  // поле в одну строку, пары полей по `pdf.sameRow` схемы, «Да/Нет» рядом с
  // вопросом), а если длинный перевод или доп. инструкции школы всё же не
  // влезают — та же раскладка повторяется с меньшим масштабом шрифта и
  // интервалов. Нижняя граница масштаба — читаемость; ниже неё анкета
  // честно переносится на второй лист в обычном масштабе.
  FIT_SCALES: [1, 0.93, 0.87, 0.82],

  _b64ToUint8(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  },

  // Дата в языке ДОКУМЕНТА: анкета на польском с русским «12 марта 2026 г.»
  // выглядит как недоделка.
  _fmtDate(iso) {
    if (!iso) return null;
    return (typeof PSDocLang !== 'undefined') ? PSDocLang.date(iso) : String(iso);
  },

  // prefill (Ф3) — { [ключ текстового поля]: значение }: формуляр в пакете
  // собранию приходит с уже вписанными именем и собранием. Пионер может
  // исправить их сам — поле остаётся обычным редактируемым.
  async generate(config, schema, prefill = null) {
    if (!window.PDFLib) throw new Error('Библиотека pdf-lib не загрузилась — обновите страницу.');
    if (!window.fontkit) throw new Error('Библиотека fontkit не загрузилась — обновите страницу.');
    if (!window.PDF_FONT_NOTO_SANS) throw new Error('Шрифт для PDF-анкеты не загрузился.');

    const fontBytes = this._b64ToUint8(window.PDF_FONT_NOTO_SANS);
    let first = null;
    for (const k of this.FIT_SCALES) {
      const state = await this._build(config, schema, prefill, fontBytes, k);
      if (state.doc.getPageCount() === 1) return state.doc.save();
      if (!first) first = state;
    }
    return first.doc.save();
  },

  async _build(config, schema, prefill, fontBytes, k) {
    const { PDFDocument, PDFName, PDFString, rgb } = window.PDFLib;
    const doc = await PDFDocument.create();
    doc.registerFontkit(window.fontkit);

    // subset: false — принципиально. Если урезать шрифт под уже использованные
    // символы, пионер не сможет напечатать буквы, которых не было в шаблоне.
    const font = await doc.embedFont(fontBytes, { subset: false });

    const state = {
      doc, font, rgb, PDFName, PDFString, k,
      page: doc.addPage([this.PAGE_W, this.PAGE_H]),
      y: this.PAGE_H - this.MARGIN - 8 * k,
      form: doc.getForm(),
      fieldCount: 0,
      prefill: prefill || {}
    };

    this._drawHeader(state, config);
    schema.sections.forEach((section) => this._drawSection(state, section));
    this._drawClosing(state, config, schema);
    this._finalizeForm(state);
    return state;
  },

  get _contentWidth() { return this.PAGE_W - this.MARGIN * 2; },

  _ensureSpace(state, needed) {
    if (state.y - needed < this.MARGIN) {
      state.page = state.doc.addPage([this.PAGE_W, this.PAGE_H]);
      state.y = this.PAGE_H - this.MARGIN - 8 * state.k;
    }
  },

  _text(state, text, { x = this.MARGIN, y = state.y, size = 10, color = 0.12 } = {}) {
    state.page.drawText(String(text ?? ''), {
      x, y, size: size * state.k, font: state.font, color: state.rgb(color, color, color)
    });
  },

  _width(state, text, size) {
    return state.font.widthOfTextAtSize(String(text ?? ''), size * state.k);
  },

  // size — базовый (до масштаба), maxWidth — в точках страницы.
  _wrapLines(state, text, size, maxWidth) {
    const words = String(text ?? '').split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    words.forEach((w) => {
      const candidate = line ? line + ' ' + w : w;
      if (this._width(state, candidate, size) <= maxWidth) line = candidate;
      else { if (line) lines.push(line); line = w; }
    });
    if (line) lines.push(line);
    return lines;
  },

  _boxStyle(state) {
    return {
      borderWidth: 0.7, borderColor: state.rgb(0.62, 0.6, 0.55),
      backgroundColor: state.rgb(0.99, 0.985, 0.97)
    };
  },

  _drawHeader(state, config) {
    const k = state.k;
    const cw = this._contentWidth;
    const title = config.title || D('doc.ps.reg.title');
    this._wrapLines(state, title, 15, cw).forEach((line) => {
      this._text(state, line, { size: 15 });
      state.y -= 18 * k;
    });
    state.y -= 1 * k;
    this._wrapLines(state, D('doc.ps.pdf.lead'), 9, cw)
      .forEach((line) => { this._text(state, line, { size: 9, color: 0.42 }); state.y -= 11 * k; });

    if (config.extraInstructions && config.extraInstructions.trim()) {
      state.y -= 3 * k;
      this._wrapLines(state, config.extraInstructions.trim(), 9, cw).forEach((line) => {
        this._ensureSpace(state, 14 * k);
        this._text(state, line, { size: 9, color: 0.25 });
        state.y -= 11 * k;
      });
    }
    state.y -= 6 * k;
  },

  _drawSectionTitle(state, title) {
    const k = state.k;
    this._ensureSpace(state, 46 * k);
    this._text(state, title, { size: 11.5 });
    state.y -= 4.5 * k;
    state.page.drawLine({
      start: { x: this.MARGIN, y: state.y },
      end: { x: this.PAGE_W - this.MARGIN, y: state.y },
      thickness: 0.7, color: state.rgb(0.78, 0.76, 0.7)
    });
    state.y -= 13 * k;
  },

  _drawSection(state, section) {
    // heading — название с номером раздела. Номер приписывает схема, а не
    // словарь: переводчик не должен отвечать за нумерацию.
    this._drawSectionTitle(state, section.heading);
    // Ряды: поле с `pdf.sameRow` встаёт рядом с предыдущим — та же подсказка,
    // по которой раскладывается печатный бланк (Фамилия | Имя, Телефон | WhatsApp).
    const rows = [];
    section.fields.forEach((field) => {
      if (field.pdf && field.pdf.sameRow && rows.length) rows[rows.length - 1].push(field);
      else rows.push([field]);
    });
    rows.forEach((row) => this._drawRow(state, row));
    state.y -= 6 * state.k;
  },

  _drawRow(state, row) {
    const gap = 16;
    const cw = this._contentWidth;
    if (row.length === 1) {
      this._ensureSpace(state, this._fieldHeight(state, row[0], cw));
      this._drawField(state, row[0], this.MARGIN, cw);
      return;
    }
    const colW = (cw - gap * (row.length - 1)) / row.length;
    const need = Math.max(...row.map((f) => this._fieldHeight(state, f, colW)));
    this._ensureSpace(state, need);
    const top = state.y;
    let bottom = top;
    row.forEach((field, i) => {
      state.y = top;
      this._drawField(state, field, this.MARGIN + i * (colW + gap), colW);
      bottom = Math.min(bottom, state.y);
    });
    state.y = bottom;
  },

  _label(field) {
    let label = field.label || '';
    if (field.showIf) {
      const S = window.RegistrationSchema;
      const parentLabel = S.labelForValue(field.showIf.field, S.conditionValue(field.showIf));
      label = `${label} ${D('doc.ps.reg.cond_hint', { option: parentLabel })}`;
    }
    if (field.required) label += ' *';
    return label;
  },

  // Грубая оценка высоты — только чтобы не разрывать поле переносом страницы.
  _fieldHeight(state, field, width) {
    const k = state.k;
    if (field.type === 'textarea') return (14 + 13 * (field.pdfLines || 1) + 12) * k;
    if (field.type === 'radio' || field.type === 'checkboxes') return 36 * k;
    return 34 * k;
  },

  // Подпись слева и поле справа в одну строку, если подписи хватает места;
  // иначе подпись над полем.
  _inlineFits(state, label, size, width, minBox = 120) {
    return this._width(state, label, size) + 6 + minBox <= width;
  },

  _drawField(state, field, x, width) {
    const k = state.k;
    const label = this._label(field);
    const box = 10 * k;
    const style = this._boxStyle(state);

    if (field.type === 'check') {
      // Одна галочка с подписью справа (Ф2: «номер есть в WhatsApp»).
      const cb = state.form.createCheckBox(this._fieldName(field.key));
      cb.addToPage(state.page, { x, y: state.y - 1.5 * k, width: box, height: box, ...style });
      state.fieldCount++;
      this._wrapLines(state, label, 10, width - box - 5).forEach((line) => {
        this._text(state, line, { x: x + box + 5, size: 10 });
        state.y -= 12.5 * k;
      });
      state.y -= 8 * k;
      return;
    }

    if (field.type === 'radio' || field.type === 'checkboxes') {
      const optsW = this._optionsWidth(state, field);
      if (this._width(state, label, 10) + 14 + optsW <= width) {
        this._text(state, label, { x, size: 10 });
        this._drawOptions(state, field, x + this._width(state, label, 10) + 14, x + width);
      } else {
        this._wrapLines(state, label, 10, width).forEach((line) => {
          this._text(state, line, { x, size: 10 });
          state.y -= 13.5 * k;
        });
        this._drawOptions(state, field, x, x + width);
      }
      state.y -= 18 * k;
      return;
    }

    // Текстовые поля
    const isArea = field.type === 'textarea';
    const lines = isArea ? (field.pdfLines || 1) : 1;
    const boxHeight = isArea ? (13 * lines + 4) * k : 15 * k;
    let boxX = x;
    let boxW = width;

    if (!isArea && this._inlineFits(state, label, 10, width)) {
      this._text(state, label, { x, size: 10 });
      boxX = x + this._width(state, label, 10) + 6;
      boxW = x + width - boxX;
      // Короткие поля (Email, Собрание) не тянуть до правого края, если
      // схема не просит полную ширину.
      if (!field.pdfWidth && width === this._contentWidth) boxW = Math.min(boxW, Math.max(260, width * 0.6));
    } else {
      this._wrapLines(state, label, 10, width).forEach((line) => {
        this._text(state, line, { x, size: 10 });
        state.y -= 12.5 * k;
      });
      state.y -= 1 * k;
      if (!isArea && !field.pdfWidth && width === this._contentWidth) boxW = Math.min(width, 300);
      // Поле под подписью: верх поля — на уровне верха следующей строки.
      state.y -= boxHeight - 11 * k;
    }

    const tf = state.form.createTextField(this._fieldName(field.key));
    if (isArea) tf.enableMultiline();
    tf.addToPage(state.page, {
      x: boxX, y: state.y - 4 * k, width: boxW, height: boxHeight, font: state.font, ...style
    });
    // Размер шрифта задаётся ПОСЛЕ addToPage: запись /DA, которую он правит,
    // создаётся только при размещении поля на странице.
    tf.setFontSize(Math.round(10 * k * 10) / 10);
    const preset = state.prefill[field.key];
    if (preset) tf.setText(String(preset));
    state.fieldCount++;
    state.y -= 21 * k;

    if (field.hint) {
      this._wrapLines(state, field.hint, 8.5, width).forEach((line) => {
        this._text(state, line, { x, y: state.y + 5 * k, size: 8.5, color: 0.5 });
        state.y -= 10 * k;
      });
    }
  },

  _optionsWidth(state, field) {
    const box = 10 * state.k;
    return field.options.reduce((sum, opt) => sum + box + 4 + this._width(state, opt.label, 10) + 14, 0) - 14;
  },

  _drawOptions(state, field, startX, maxX) {
    const k = state.k;
    const box = 10 * k;
    const gap = 14;
    let x = startX;
    const style = this._boxStyle(state);

    // Радиокнопки одной группы должны создаваться как ОДНА group —
    // иначе просмотрщик позволит выбрать несколько взаимоисключающих ответов.
    let radioGroup = null;
    if (field.type === 'radio') {
      radioGroup = state.form.createRadioGroup(this._fieldName(field.key));
    }

    field.options.forEach((opt) => {
      const labelWidth = this._width(state, opt.label, 10);
      const itemWidth = box + 4 + labelWidth;
      if (x > startX && x + itemWidth > maxX) {
        x = this.MARGIN;
        state.y -= 16 * k;
      }

      if (field.type === 'radio') {
        // Экспортное значение радиокнопки — КЛЮЧ ('yes'), а не подпись ('Да').
        // Раньше сюда шла подпись, и в польской анкете в самом PDF сохранялось
        // бы «Tak»: значение документа начинало зависеть от языка документа.
        // Ключи опций не переводятся нигде — здесь то же правило.
        radioGroup.addOptionToPage(opt.value, state.page, {
          x, y: state.y - 1.5 * k, width: box, height: box, ...style
        });
      } else {
        const cb = state.form.createCheckBox(this._fieldName(field.key + '_' + opt.value));
        cb.addToPage(state.page, { x, y: state.y - 1.5 * k, width: box, height: box, ...style });
      }
      state.fieldCount++;

      this._text(state, opt.label, { x: x + box + 4, size: 10 });
      x += itemWidth + gap;
    });
  },

  // Имена полей PDF: латиницей, без пробелов — так надёжнее для любых
  // просмотрщиков и для последующего автоматического чтения ответов.
  _fieldName(key) {
    return String(key).replace(/[^A-Za-z0-9_]/g, '_');
  },

  _drawClosing(state, config, schema) {
    const k = state.k;
    const cw = this._contentWidth;
    this._ensureSpace(state, 90 * k);
    state.y -= 1 * k;
    state.page.drawLine({
      start: { x: this.MARGIN, y: state.y },
      end: { x: this.PAGE_W - this.MARGIN, y: state.y },
      thickness: 0.7, color: state.rgb(0.82, 0.8, 0.75)
    });
    state.y -= 12 * k;

    this._wrapLines(state, schema.closingText, 9, cw).forEach((line) => {
      this._ensureSpace(state, 14 * k);
      this._text(state, line, { size: 9, color: 0.3 });
      state.y -= 11 * k;
    });
    state.y -= 4 * k;

    const deadline = this._fmtDate(config.deadline) || D('doc.ps.send.ask_elder');
    this._ensureSpace(state, 40 * k);
    // Пунктуация и значение — здесь, в словаре лежит чистая подпись, общая
    // с печатным бланком и онлайн-страницей.
    this._text(state, `${D('doc.ps.send.deadline')}: ${deadline}`, { size: 10 });
    state.y -= 14 * k;

    const contacts = [
      [D('doc.ps.pdf.contact.email'), config.email],
      [D('doc.ps.field.phone'), config.phone],
      [D('doc.ps.pdf.contact.whatsapp'), config.whatsapp || config.phone]
    ].filter(([, v]) => v && String(v).trim());

    const how = `${D('doc.ps.send.how')}:`;
    const items = contacts.length
      ? contacts.map(([label, value]) => D('doc.ps.pdf.contact_line', { label, value }).replace(/^\s*-\s*/, ''))
      : [D('doc.ps.send.ask_elder')];
    // Контакты — одной строкой рядом с «Способ отправки:», если влезают;
    // иначе прежним списком.
    const oneLine = `${how} ${items.join('   ·   ')}`;
    if (this._width(state, oneLine, 9.5) <= cw) {
      this._text(state, how, { size: 10 });
      this._text(state, items.join('   ·   '), { x: this.MARGIN + this._width(state, how, 10) + 6, size: 9.5, color: 0.2 });
      state.y -= 13 * k;
    } else {
      this._text(state, how, { size: 10 });
      state.y -= 13 * k;
      items.forEach((item) => {
        this._ensureSpace(state, 14 * k);
        this._text(state, `- ${item}`, { x: this.MARGIN + 10, size: 9.5, color: 0.2 });
        state.y -= 12 * k;
      });
    }
  },

  // ★ КЛЮЧЕВОЙ ШАГ. Без него интерактивный PDF с кириллицей не работает:
  // поле ссылается на шрифт по имени, но само имя нигде не объявлено, и
  // просмотрщик не может отрисовать вводимый пользователем текст.
  _finalizeForm(state) {
    const { doc, font, form, PDFName, PDFString } = state;
    form.updateFieldAppearances(font);

    const acro = form.acroForm.dict;
    const fontDict = doc.context.obj({});
    fontDict.set(PDFName.of(font.name), font.ref);
    const dr = doc.context.obj({});
    dr.set(PDFName.of('Font'), fontDict);
    acro.set(PDFName.of('DR'), dr);
    acro.set(PDFName.of('DA'), PDFString.of(`/${font.name} 11 Tf 0 g`));
    // Просим просмотрщик перестроить внешний вид полей по нашим DR/DA —
    // страхует на случай, если он игнорирует заранее сгенерированные appearance.
    acro.set(PDFName.of('NeedAppearances'), doc.context.obj(true));
  },

  // ---------- Чтение ЗАПОЛНЕННОЙ анкеты (Ф2, 14.11.2026) ----------
  // Живёт рядом с генератором намеренно: имена полей PDF (_fieldName,
  // `<key>_<value>` у групп галочек, экспортное значение радиокнопки = ключ
  // варианта) — контракт между тем, кто пишет, и тем, кто читает.
  //
  // Читает по схеме, а не по списку имён: поле, которого в файле нет (анкета
  // разослана до Ф2), просто пропускается. Одна поправка на старые анкеты —
  // язык учебника был одной радиогруппой `language`; он становится
  // `languages` из одного элемента.
  //
  // @returns {{ record: Object, filled: number }} filled — сколько полей
  //   анкеты в файле заполнено; 0 у пустой или чужой формы.
  async readFilled(bytes, schema) {
    if (!window.PDFLib) throw new Error('Библиотека pdf-lib не загрузилась — обновите страницу.');
    const doc = await window.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
    const form = doc.getForm();
    const names = new Set(form.getFields().map((f) => f.getName()));
    const get = (name, kind) => {
      if (!names.has(name)) return null;
      try { return form['get' + kind](name); } catch (e) { return null; }
    };
    const entries = [];
    schema.allFields().forEach((field) => {
      const name = this._fieldName(field.key);
      if (field.type === 'radio') {
        const g = get(name, 'RadioGroup');
        const v = g && g.getSelected();
        if (v) entries.push([field.key, String(v)]);
      } else if (field.type === 'checkboxes') {
        (field.options || []).forEach((opt) => {
          const cb = get(this._fieldName(field.key + '_' + opt.value), 'CheckBox');
          if (cb && cb.isChecked()) entries.push([field.key, opt.value]);
        });
      } else if (field.type === 'check') {
        const cb = get(name, 'CheckBox');
        if (cb && cb.isChecked()) entries.push([field.key, 'yes']);
      } else {
        const tf = get(name, 'TextField');
        const v = tf && tf.getText();
        if (v && String(v).trim()) entries.push([field.key, String(v)]);
      }
    });
    // Анкета версии 1: один язык радиогруппой `language`.
    const legacy = get('language', 'RadioGroup');
    const legacyValue = legacy && legacy.getSelected();
    if (legacyValue) entries.push(['languages', String(legacyValue)]);

    return { record: schema.recordFromEntries(entries), filled: entries.length, fields: names.size };
  },

  async download(config, schema) {
    const bytes = await this.generate(config, schema);
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'anketa-pioneer-school.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
};

window.PdfFormExport = PdfFormExport;
