/**
 * Circuit Workspace — shared/doc-format.js
 * Единственный разбор оформления в письмах формата `text`: жирный, курсив,
 * подчёркнутый, списки, выравнивание. В базе лежит обычный текст со знаками
 * (решение Алекса 22.12.2026: «оформление поверх текста», без переноса данных),
 * а редактор, предпросмотр, печать и PDF читают его через этот файл.
 *
 *   **жирный**  *курсив*  __подчёркнутый__      — внутри абзаца
 *   «- » или «• »  «1. »                        — строка списка
 *   «>> »  «>< »  «<> »                         — вправо, по центру, по ширине
 *
 * СТРОКА — ЕДИНИЦА. Список и выравнивание принадлежат строке, жирный и прочее
 * могут идти через несколько строк абзаца (так писали письма Конгрессов).
 *
 * ЗНАК БЕЗ ПАРЫ — ПРОСТО СИМВОЛ. «5 * 3» и «Подпись: ______» печатаются как
 * есть. Строка «12. Dezember» — не список: нумерация начинается с 1 и идёт
 * подряд.
 *
 *   CWDocFormat.parse(text, { lists, align }) → [{ align, list, n, runs, raw }]
 *   CWDocFormat.stringify(lines)              → text (нетронутые строки — дословно)
 *   CWDocFormat.inline(text)                  → html абзаца, экранированный
 *   CWDocFormat.html(text, { lists, align, lines }) → html письма, экранированный;
 *                                               `lines` — строка в строку, без склейки
 *                                               пустых (родителю нужен pre-wrap)
 *   CWDocFormat.plain(text, …)                → чистый текст: e-mail, буфер обмена
 *   CWDocFormat.whatsapp(text, …)             → текст со знаками WhatsApp
 *   CWDocFormat.forModule('pioneer-school')   → { lists, align, lines } или null
 *
 * `lists` и `align` включает только тот, чей вывод умеет их показать: иначе «- »
 * остаётся текстом.
 */
(function (global) {
  'use strict';

  var FLAGS = ['b', 'i', 'u'];
  var MARK = { b: '**', i: '*', u: '__' };
  var TAG = { b: 'strong', i: 'em', u: 'u' };
  var ALIGN = { '>>': 'right', '><': 'center', '<>': 'justify' };
  /* Модули, чьи текстовые письма показываются с оформлением. Включать модуль —
     только вместе с его печатью, PDF и отправкой: редактор не должен обещать то,
     чего в письме не будет. `lists` и `align` — отдельно. */
  var MODULES = {
    'congress-project': { lists: false, align: false },
    'pioneer-school': { lists: true, align: true, lines: true },
    'journal': { lists: true, align: true, lines: true },
  };
  var ALIGN_MARK = { right: '>> ', center: '>< ', justify: '<> ' };

  function normalize(text) {
    return String(text === null || text === undefined ? '' : text).replace(/\r\n?/g, '\n');
  }

  /* ─── Знаки внутри абзаца ─── */

  /** Знаки, у которых есть пара: позиция → { len, on: ['b', 'i'], text }.
      `text` — часть знака, оставшаяся без пары. Переменные пропускаются. */
  function pairedMarks(src) {
    var found = [];
    src.replace(/\{[^{}\n]*\}|\*+|_{2,}/g, function (m, at) {
      if (m.charAt(0) === '{') return m;
      var kinds = m.charAt(0) === '_'
        ? { 2: ['u'], 4: [] }[m.length]
        : { 1: ['i'], 2: ['b'], 3: ['b', 'i'], 4: [], 6: [] }[m.length];
      /* 4 и 6 знаков подряд — пара вокруг пустой переменной. Прочее — линейка. */
      if (kinds) found.push({ at: at, len: m.length, kinds: kinds, on: [] });
      return m;
    });
    ['b', 'u'].forEach(function (k) {
      var list = found.filter(function (f) { return f.kinds.indexOf(k) >= 0; });
      if (list.length % 2) list.pop();
      list.forEach(function (f) { f.on.push(k); });
    });
    var stars = found.filter(function (f) { return f.kinds.indexOf('i') >= 0; });
    var opens = function (f) { return /\S/.test(src.charAt(f.at + f.len)); };
    var closes = function (f) { return /\S/.test(src.charAt(f.at - 1)); };
    for (var i = 0; i < stars.length; i++) {
      if (!opens(stars[i])) continue;
      var j = i + 1;
      while (j < stars.length && !closes(stars[j])) j++;
      if (j === stars.length) break;
      stars[i].on.push('i');
      stars[j].on.push('i');
      i = j;
    }
    var out = {};
    found.forEach(function (f) {
      var lost = f.kinds.filter(function (k) { return f.on.indexOf(k) < 0; });
      if (lost.length && !f.on.length) return;
      out[f.at] = { len: f.len, on: f.on, text: lost.map(function (k) { return MARK[k]; }).join('') };
    });
    return out;
  }

  /** Текст абзаца → строки кусков [{ text, b, i, u }]. */
  function runsOf(src) {
    var marks = pairedMarks(src);
    var state = { b: false, i: false, u: false };
    var lines = [[]];
    var buffer = '';
    function flush() {
      if (buffer) lines[lines.length - 1].push({ text: buffer, b: state.b, i: state.i, u: state.u });
      buffer = '';
    }
    for (var at = 0; at < src.length; at++) {
      var mark = marks[at];
      if (mark) {
        flush();
        mark.on.forEach(function (k) { state[k] = !state[k]; });
        buffer += mark.text;
        at += mark.len - 1;
      } else if (src.charAt(at) === '\n') {
        flush();
        lines.push([]);
      } else buffer += src.charAt(at);
    }
    flush();
    return lines;
  }

  /** Куски в едином виде: пробелы по краям выделения — вне его, соседи с одним
      оформлением слиты. Без этого «*слово *» не закрылось бы при чтении. */
  function tidy(runs) {
    var chars = [];
    runs.forEach(function (run) {
      for (var i = 0; i < run.text.length; i++) chars.push({ c: run.text.charAt(i), b: !!run.b, i: !!run.i, u: !!run.u });
    });
    FLAGS.forEach(function (k) {
      function trim(from, step) {
        for (var i = from; chars[i] && chars[i][k] && /\s/.test(chars[i].c); i += step) chars[i][k] = false;
      }
      for (var i = 0; i < chars.length; i++) {
        if (chars[i][k] && !(i && chars[i - 1][k])) trim(i, 1);
      }
      for (i = chars.length - 1; i >= 0; i--) {
        if (chars[i][k] && !(chars[i + 1] && chars[i + 1][k])) trim(i, -1);
      }
    });
    var out = [];
    chars.forEach(function (ch) {
      var last = out[out.length - 1];
      if (last && last.b === ch.b && last.i === ch.i && last.u === ch.u) last.text += ch.c;
      else out.push({ text: ch.c, b: ch.b, i: ch.i, u: ch.u });
    });
    return out;
  }

  function same(a, b) { return JSON.stringify(tidy(a)) === JSON.stringify(tidy(b)); }

  /* ─── Строки ─── */

  function parse(text, options) {
    var o = options || {};
    var number = 0;
    var lines = normalize(text).split('\n').map(function (raw) {
      var line = { align: '', list: '', n: 0, runs: [], raw: raw };
      var m = o.align && /^(>>|><|<>)(?: |$)/.exec(raw);
      if (m) line.align = ALIGN[m[1]];
      else if (o.lists && (m = /^[-•] /.exec(raw))) line.list = 'ul';
      else if (o.lists && (m = /^(\d{1,3})\. /.exec(raw)) && (+m[1] === 1 || (number && +m[1] === number + 1))) {
        line.list = 'ol';
        number = line.n = +m[1];
      } else m = null;
      line.rest = m ? raw.slice(m[0].length) : raw;
      return line;
    });
    /* Пустая строка (и пустая с выравниванием) кончает абзац и все знаки в нём. */
    for (var from = 0; from < lines.length; from++) {
      var to = from;
      while (to < lines.length && lines[to].rest.trim()) to++;
      if (to === from) { if (lines[from].rest) lines[from].runs = runsOf(lines[from].rest)[0]; continue; }
      var part = lines.slice(from, to);
      runsOf(part.map(function (line) { return line.rest; }).join('\n')).forEach(function (runs, i) {
        part[i].runs = runs;
        /* Знак открыт в одной строке, закрыт в другой: дословная строка сама по
           себе значила бы другое — такую записываем заново. */
        if (part.length > 1 && !same(runs, runsOf(part[i].rest)[0])) part[i].raw = null;
      });
      from = to - 1;
    }
    lines.forEach(function (line) { delete line.rest; });
    return lines;
  }

  /** Запись одной строки знаками. */
  function write(line) {
    var out = line.list === 'ul' ? '- ' : line.list === 'ol' ? (line.n || 1) + '. ' : ALIGN_MARK[line.align] || '';
    var on = { b: false, i: false, u: false };
    tidy(line.runs).concat([{ text: '' }]).forEach(function (run) {
      /* Сначала закрыть, потом открыть: «***» между жирным и курсивом читается
         одинаково при любом порядке. */
      FLAGS.forEach(function (k) { if (on[k] && !run[k]) { out += MARK[k]; on[k] = false; } });
      FLAGS.forEach(function (k) { if (!on[k] && run[k]) { out += MARK[k]; on[k] = true; } });
      out += run.text;
    });
    return out;
  }

  function stringify(lines) {
    return lines.map(function (line) { return typeof line.raw === 'string' ? line.raw : write(line); }).join('\n');
  }

  /* ─── HTML ─── */

  function runsHtml(runs) {
    var stack = [];
    var out = '';
    tidy(runs).forEach(function (run) {
      while (stack.some(function (k) { return !run[k]; })) out += '</' + TAG[stack.pop()] + '>';
      FLAGS.forEach(function (k) {
        if (!run[k] || stack.indexOf(k) >= 0) return;
        stack.push(k);
        out += '<' + TAG[k] + '>';
      });
      out += global.CWEscape.html(run.text);
    });
    while (stack.length) out += '</' + TAG[stack.pop()] + '>';
    return out;
  }

  function inline(text) {
    return runsOf(normalize(text)).map(runsHtml).join('<br>');
  }

  function html(text, options) {
    var byLine = !!(options && options.lines);
    var out = '';
    var open = null;   // { key, close }
    function close() { if (open) out += open.close; open = null; }
    parse(text, options).forEach(function (line) {
      var body = runsHtml(line.runs);
      if (byLine && !line.list) {
        close();
        out += '<div' + (line.align ? ' style="text-align:' + line.align + '"' : '') + '>' + (body || '<br>') + '</div>';
        return;
      }
      if (!line.list && !body.trim()) { close(); return; }
      var key = line.list || 'p' + line.align;
      if (open && open.key === key && (key !== 'ol' || line.n === open.n + 1)) out += line.list ? '' : '<br>';
      else {
        close();
        if (line.list) out += '<' + line.list + (byLine ? ' style="margin:0;padding-left:2em;list-style:' + (line.list === 'ul' ? 'disc' : 'decimal') + '"' : '') + (line.n > 1 ? ' start="' + line.n + '"' : '') + '>';
        else out += '<p' + (line.align ? ' style="text-align:' + line.align + '"' : '') + '>';
        open = { key: key, close: '</' + (line.list || 'p') + '>' };
      }
      open.n = line.n;
      out += line.list ? '<li>' + body + '</li>' : body;
    });
    close();
    return out;
  }

  /* ─── Без разметки ─── */

  function textOf(line) { return line.runs.map(function (run) { return run.text; }).join(''); }

  function plain(text, options) {
    return parse(text, options).map(function (line) {
      return (line.list === 'ul' ? '• ' : line.list === 'ol' ? line.n + '. ' : '') + textOf(line);
    }).join('\n');
  }

  /** WhatsApp понимает `*жирный*` и `_курсив_` только в пределах строки и целым
      словом; иначе показал бы сами знаки — такое выделение опускаем.
      Подчёркивания у него нет. */
  function whatsapp(text, options) {
    var word = /[\p{L}\p{N}_*]/u;
    return parse(text, options).map(function (line) {
      var all = textOf(line);
      var before = {};
      var after = {};
      function wrap(from, to, mark) {
        while (from < to && /\s/.test(all.charAt(from))) from++;
        while (to > from && /\s/.test(all.charAt(to - 1))) to--;
        if (from === to || word.test(all.charAt(from - 1)) || word.test(all.charAt(to))) return;
        before[from] = (before[from] || '') + mark;
        after[to] = mark + (after[to] || '');
      }
      /** Отрезки с одним значением `key`, где включён `flag`. */
      function spans(flag, mark, key) {
        var pos = 0;
        var start = 0;
        var last = null;
        tidy(line.runs).concat([{ text: '' }]).forEach(function (run) {
          var now = run[flag] ? key(run) : '';
          if (now !== last) {
            if (last) wrap(start, pos, mark);
            start = pos;
            last = now;
          }
          pos += run.text.length;
        });
      }
      spans('b', '*', function () { return 'b'; });
      /* Курсив не пересекает границу жирного: знаки должны закрываться по порядку. */
      spans('i', '_', function (run) { return run.b ? 'ib' : 'i'; });
      var out = '';
      for (var i = 0; i <= all.length; i++) out += (after[i] || '') + (before[i] || '') + all.charAt(i);
      return (line.list === 'ul' ? '- ' : line.list === 'ol' ? line.n + '. ' : '') + out;
    }).join('\n');
  }

  function forModule(id) { return MODULES[id] || null; }

  global.CWDocFormat = {
    parse: parse, stringify: stringify, write: write, tidy: tidy, inline: inline, html: html,
    plain: plain, whatsapp: whatsapp, forModule: forModule,
  };
})(typeof self !== 'undefined' ? self : this);
