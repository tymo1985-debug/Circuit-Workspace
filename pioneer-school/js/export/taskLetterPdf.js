// taskLetterPdf.js — письмо-задание учащемуся в формате оригинала (30.11.2026).
//
// Оригинал — «PSS assignment letter_U_NN.docx» (см. js/modules/taskSource.js):
// A4, поля 1,9 / 1,7 / 2,01 / 2,01 см, Arial 12 pt, заголовок 14 pt жирный и
// по центру, дата по центру, таблица «метка — значение» (3,44 см под метку,
// 6 pt до и после абзаца в ячейке), обращение, просьба ответить, подпись с
// отступом 8,8 см; внизу каждой страницы — код формы слева и «Урок …» справа.
// Arial в PDF не встроить — общий шрифт PDF приложения Noto Sans (обычный,
// жирный, курсив) тех же пропорций; кегль и межстрочный (1,15) — как в Word.
//
// PDF собирается ТЕКСТОМ (как письма Конгрессов и бланки Школы): текст
// выделяется, файл лёгкий, перенос страницы — между строками, не посреди.
// Вписанное приложением (дата, участники, подпись, контакты) — чёрным
// (решение Алекса 30.11.2026).
//
// Разметка указаний (taskSource.js и библиотека): абзацы — с новой строки,
// «• » в начале строки — пункт списка, *так* — курсив.
//
// Грузится лениво, набор `taskletter` (js/pdfstack.js).

const PSTaskLetter = {
  PT_PER_CM: 72 / 2.54,
  SIZE: 12,
  TITLE_SIZE: 14,
  FOOT_SIZE: 10,
  LINE: 1.15,
  /* Пустое письмо (01.12.2026): участников и подпись вписывают от руки. */
  BLANK_LINE: '_'.repeat(42),
  BLANK_SIGN: '_'.repeat(26),

  /* Тот же набор глифов, что в субсете шрифта (см. pdfExport.js
     _sanitizeForFont): символ вне набора jsPDF молча обрезает вместе с
     остатком строки. */
  safe(str) {
    return String(str == null ? '' : str).replace(/[^\x20-\x7E -ſЀ-ӿ–—‘-„…№]/g, '-');
  },

  fill(tpl, vars) {
    return String(tpl || '').replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? String(vars[k]) : m));
  },

  /** «Пожалуйста, сообщи…» по тому, что есть у подписывающего. */
  askText(pack, signer) {
    const email = String((signer && signer.email) || '').trim();
    const phone = String((signer && signer.phone) || '').trim();
    const ask = pack.ask || {};
    const tpl = email && phone ? ask.both : email ? ask.email : phone ? ask.phone : ask.none;
    return this.fill(tpl, { email, phone });
  },

  /** Абзац с разметкой → [{ text, italic, bold }]. */
  runs(text, base) {
    const out = [];
    String(text || '').split(/(\*[^*\n]+\*)/).forEach((part) => {
      if (!part) return;
      const it = /^\*[^*\n]+\*$/.test(part);
      out.push({ text: it ? part.slice(1, -1) : part, italic: it || !!(base && base.italic), bold: !!(base && base.bold) });
    });
    return out;
  },

  /** Указания → абзацы { runs, bullet }. */
  blocks(text) {
    return String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
      const bullet = /^•\s*/.test(line);
      return { bullet, runs: this.runs(bullet ? line.replace(/^•\s*/, '') : line) };
    });
  },

  _ensureFonts(doc) {
    const list = typeof doc.getFontList === 'function' ? doc.getFontList() : null;
    if (list && list.NotoSans && list.NotoSans.indexOf('italic') >= 0 && list.NotoSans.indexOf('bold') >= 0) return;
    const fonts = [
      ['NotoSans.ttf', 'normal', 'PDF_FONT_NOTO_SANS'],
      ['NotoSans-Bold.ttf', 'bold', 'PDF_FONT_NOTO_SANS_BOLD'],
      ['NotoSans-Italic.ttf', 'italic', 'PDF_FONT_NOTO_SANS_ITALIC'],
    ];
    fonts.forEach(([file, style, global]) => {
      if (!window[global]) throw new Error('Шрифт для PDF не загрузился: ' + global);
      doc.addFileToVFS(file, window[global]);
      doc.addFont(file, 'NotoSans', style);
    });
  },

  _style(doc, run, size) {
    doc.setFont('NotoSans', run.bold ? 'bold' : run.italic ? 'italic' : 'normal');
    doc.setFontSize(size);
  },

  /**
   * Разбивка на строки по ширине. first — ширина первой строки (отступ первой
   * строки), width — остальных. → [[{ text, run, w }]]
   */
  _lines(doc, runs, first, width, size) {
    const lines = [[]];
    let used = 0;
    let limit = first;
    runs.forEach((run) => {
      this._style(doc, run, size);
      this.safe(run.text).split(/( +)/).forEach((tok) => {
        if (!tok) return;
        const w = doc.getTextWidth(tok);
        const space = /^ +$/.test(tok);
        if (space) {
          if (!lines[lines.length - 1].length) return;
          lines[lines.length - 1].push({ text: tok, run, w, space: true });
          used += w;
          return;
        }
        if (used + w > limit && lines[lines.length - 1].length) {
          const cur = lines[lines.length - 1];
          while (cur.length && cur[cur.length - 1].space) used -= cur.pop().w;
          lines.push([]);
          used = 0;
          limit = width;
        }
        lines[lines.length - 1].push({ text: tok, run, w });
        used += w;
      });
    });
    lines.forEach((line) => { while (line.length && line[line.length - 1].space) line.pop(); });
    return lines.filter((l, i) => l.length || i === 0);
  },

  build(p) {
    if (!window.jspdf || !window.jspdf.jsPDF) throw new Error('Библиотека для PDF не загрузилась.');
    const cm = this.PT_PER_CM;
    const doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait' });
    this._ensureFonts(doc);
    doc.setTextColor(0);
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    const M = { top: 1.9 * cm, bottom: 1.7 * cm, side: 2.01 * cm };
    const contentW = W - 2 * M.side;
    const pack = p.pack;
    const S = this.SIZE;
    const lh = (size) => size * this.LINE;
    let y = M.top;
    /* Интервалы между абзацами не складываются, берётся больший (так
       оригинал и выглядит: «обращение → текст» — 12 pt, а не 24). */
    let lastAfter = 0;

    const newPage = () => { doc.addPage(); y = M.top; };
    const room = (h) => { if (y + h > H - M.bottom) newPage(); };

    /** Абзац: x — левый край, width — ширина, indent — отступ первой строки,
        hang — отступ остальных строк. align: left | center. */
    const para = (runs, { x = M.side, width = contentW, indent = 0, hang = 0, size = S, before = 0, after = 0, align = 'left', bullet = false } = {}) => {
      y += Math.max(0, before - lastAfter);
      const lines = this._lines(doc, runs, width - indent, width - hang, size);
      lines.forEach((line, i) => {
        room(lh(size));
        const lineW = line.reduce((n, t) => n + t.w, 0);
        let cx = align === 'center' ? x + (width - lineW) / 2 : x + (i === 0 ? indent : hang);
        const base = y + size * 0.93;
        if (bullet && i === 0) { doc.setFillColor(0); doc.circle(x + 0.7 * cm - 0.25 * cm, base - size * 0.32, 1.6, 'F'); }
        line.forEach((tok) => {
          this._style(doc, tok.run, size);
          if (!tok.space) doc.text(tok.text, cx, base);
          cx += tok.w;
        });
        y += lh(size);
      });
      y += after;
      lastAfter = after;
    };

    para([{ text: pack.title, bold: true }], { size: this.TITLE_SIZE, align: 'center', after: 12 });
    para([{ text: p.date }], { align: 'center', after: 36 });
    para([{ text: pack.salutation }], { after: 12 });
    para([{ text: pack.intro }], { indent: 1 * cm, before: 12, after: 12 });

    // Таблица «метка — значение»
    const labelW = 1948 / 20;
    const valueX = M.side + labelW;
    const valueW = contentW - labelW;
    const L = pack.labels;
    const rows = [
      [L.day, p.day],
      [L.lesson, p.lessonTitle],
      [L.task, p.kind],
      [L.time, p.time],
      [L.situation, p.situation],
      [L.note, p.note],
      [L.description, p.description],
      [L.participants, (p.people || []).join(', ') || (p.blank ? this.BLANK_LINE : '')],
    ].filter(([, v], i, all) => i === all.length - 1 || String(v || '').trim());
    rows.forEach(([label, value]) => {
      const blocks = this.blocks(value);
      lastAfter = 0; // ячейки таблицы: 6 pt до и после у каждого абзаца
      // метка — первая строка ряда; если ряд уйдёт на новую страницу, метка с ним
      room(lh(S) + 12);
      const rowTop = y;
      const rowPage = doc.getCurrentPageInfo().pageNumber;
      blocks.forEach((b) => {
        para(b.runs, b.bullet
          ? { x: valueX, width: valueW, indent: 1.3 * cm, hang: 1.3 * cm, before: 6, after: 6, bullet: true }
          : { x: valueX, width: valueW, before: 6, after: 6 });
      });
      if (!blocks.length) y += 12 + lh(S);
      lastAfter = 0;
      // метка — на странице, где начался ряд (ряд мог перейти на следующую)
      const curPage = doc.getCurrentPageInfo().pageNumber;
      doc.setPage(rowPage);
      this._style(doc, { bold: true }, S);
      doc.text(this.safe(label), M.side, rowTop + 6 + S * 0.93);
      doc.setPage(curPage);
    });

    para([{ text: this.askText(pack, p.signer) }], { indent: 1 * cm, before: 12, after: 12 });
    room(24 + 2 * lh(S) + 6);
    para([{ text: pack.closing }], { indent: 8.8 * cm, before: 24, after: 6 });
    para([{ text: (p.signer && p.signer.name) || (p.blank ? this.BLANK_SIGN : '') }], { indent: 8.8 * cm });

    // Низ каждой страницы: код формы — слева, урок — справа
    const pages = doc.getNumberOfPages();
    const foot = this.fill(pack.lessonFooter, { code: p.code });
    for (let i = 1; i <= pages; i++) {
      doc.setPage(i);
      this._style(doc, {}, this.FOOT_SIZE);
      const fy = H - M.bottom + (M.bottom - this.FOOT_SIZE) / 2 + this.FOOT_SIZE * 0.5;
      doc.text(this.safe(p.form || ''), M.side, fy);
      doc.text(this.safe(foot), W - M.side, fy, { align: 'right' });
    }
    return doc;
  },

  /** Текст для архива выданных документов (без разметки). */
  plainText(p) {
    const L = p.pack.labels;
    const strip = (s) => String(s || '').replace(/\*([^*\n]+)\*/g, '$1');
    const rows = [[L.day, p.day], [L.lesson, p.lessonTitle], [L.task, p.kind], [L.time, p.time],
      [L.situation, p.situation], [L.note, p.note], [L.description, p.description], [L.participants, (p.people || []).join(', ')]]
      .filter(([, v]) => String(v || '').trim())
      .map(([l, v]) => l + ' ' + strip(v));
    return [p.pack.title, p.date, '', p.pack.salutation, p.pack.intro, '', ...rows, '',
      this.askText(p.pack, p.signer), '', p.pack.closing, (p.signer && p.signer.name) || ''].join('\n');
  },

  /** «Задание 01 — Анна Новак.pdf»: главный участник — первый. */
  filename(p, prefix) {
    const who = String((p.people || [])[0] || '').trim();
    const stem = [String(prefix || '') + ' ' + String(p.no).padStart(2, '0'), who].filter((s) => s.trim()).join(' — ')
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim();
    return (stem || 'task') + '.pdf';
  }
};

window.PSTaskLetter = PSTaskLetter;
