/**
 * Circuit Workspace — shared/doc-surface.js
 * Поле правки шаблона, где переменные показаны блоками в рамке, а не текстом
 * `{{ns.field}}`. Используется только общим редактором (shared/doc-editor.js).
 *
 * БЛОК — ТОЛЬКО ВИД. В хранилище уходит ровно то, что там лежало: `value()`
 * возвращает переменную её исходной записью, включая старые имена
 * (`{congregation}`, `{{senderName}}`). Если текст не правили, возвращается
 * сама загруженная строка, а не пересобранная из DOM: браузер по-своему пишет
 * кавычки и сущности, и «открыл — сохранил» иначе меняло бы текст.
 *
 * Что считать переменной, решает движок (`CWTemplates.parse`), второго
 * регулярного выражения здесь нет.
 *
 * ТРИ ФОРМАТА, ОДНО ПОЛЕ. `html` — письма Клиндария; `text` — простой текст:
 * на экране тоже contenteditable, но в значении только символы и `\n`; `rich` —
 * тот же простой текст в базе, а на экране — оформление (shared/doc-format.js):
 * строка значения = `<div data-ed-line>`, знаков `**` и «- » человек не видит.
 * Нетронутая строка возвращается дословно; что шапка Конгрессов стоит вправо
 * сама (`head`), знает doc-format.js — здесь только видимое выравнивание. `text` ↔ `rich` — setRich().
 *
 * СВОЯ ИСТОРИЯ (Ctrl+Z). Штатная отмена браузера не знает о блоках, которые
 * поставил скрипт, и портила бы текст, поэтому она заменена снимками значения.
 *
 *   var s = CWDocSurface.create(el, { format, describe, onChange });
 *   s.setValue(raw);  s.value();  s.insertToken('{{visit.startDate}}');
 *   s.format('b' | 'i' | 'u');  s.block('ul' | 'ol' | 'left' | 'center' | …);
 *   s.undo();  s.redo();
 *   CWDocSurface.enableDrag(root);   // блоки `[data-ed-token]` внутри root
 */
(function (global) {
  'use strict';

  var CHIP = 'data-ed-token';
  var TAIL = 'data-ed-tail';
  var HISTORY_LIMIT = 100;
  var TYPING_PAUSE = 800;
  var LINE = 'data-ed-line';
  var LIST = 'data-ed-list';
  var ALIGN = 'data-ed-align';
  var NUMBER = 'data-ed-n';
  var MARKS = { b: '**', i: '*', u: '__' };
  var COMMANDS = { b: 'bold', i: 'italic', u: 'underline' };
  var CARET = '\uE000';                      // место курсора внутри строки при пересборке
  var CLIPBOARD = 'application/x-cw-doc';    // запись со знаками — между шаблонами

  var surfaces = new WeakMap();   // элемент → поле
  var active = null;              // поле, где курсор был последним

  function isChip(node) { return !!node && node.nodeType === 1 && node.hasAttribute(CHIP); }
  function isTail(node) { return !!node && node.nodeType === 1 && node.hasAttribute(TAIL); }
  function indexOf(node) { return Array.prototype.indexOf.call(node.parentNode.childNodes, node); }
  function chipOf(node) {
    var el = node && node.nodeType === 1 ? node : node && node.parentElement;
    return el ? el.closest('[' + CHIP + ']') : null;
  }
  function surfaceOf(node) {
    var el = node && node.nodeType === 1 ? node : node && node.parentElement;
    var host = el && el.closest('[data-ed-surface]');
    return host ? surfaces.get(host) || null : null;
  }

  function create(el, options) {
    var isText = options.format === 'text';
    var rich = null;                // { lists, align, head } — поле `rich`
    var written = new WeakMap();    // строка на экране → { raw, canon, head, blank }
    var raw = '';          // загруженная строка
    var shown = '';        // она же после показа — «не правили» = value() та же
    var last = null;       // последнее место курсора (живой Range)
    var history = [];
    var at = -1;
    var lastKind = '';
    var lastTime = 0;

    el.setAttribute('contenteditable', 'true');
    el.setAttribute('data-ed-surface', options.format);

    /* ─── Показ ─── */

    function makeChip(part) {
      var info = options.describe(part);
      /* `{{&nbsp;имя}}`: на экране пробел, а движок в HTML видит `&nbsp;` и не
         подставит — такой блок тоже красный. */
      var known = info.known && (isText || part.token.indexOf('\u00a0') < 0);
      var chip = document.createElement('span');
      chip.className = 'ed-var' + (known ? '' : ' ed-var--unknown');
      chip.setAttribute(CHIP, part.token);
      chip.setAttribute('contenteditable', 'false');
      chip.title = known ? part.token : info.unknownTitle;
      if (known && info.key) chip.setAttribute('data-i18n', info.key);
      chip.textContent = info.label;
      return chip;
    }

    function fragmentOf(text) {
      var out = document.createDocumentFragment();
      global.CWTemplates.parse(text).forEach(function (part) {
        out.appendChild(part.token ? makeChip(part) : document.createTextNode(part.text));
      });
      return out;
    }

    function textNodes() {
      var walker = document.createTreeWalker(el, 4 /* SHOW_TEXT */);
      var list = [];
      while (walker.nextNode()) {
        if (walker.currentNode.data.indexOf('{') >= 0 && !chipOf(walker.currentNode)) list.push(walker.currentNode);
      }
      return list;
    }

    function render(value) {
      last = null;
      if (rich) { draw(global.CWDocFormat.parse(value, rich)); return; }
      if (isText) {
        el.textContent = '';
        el.appendChild(fragmentOf(value));
        ensureTail();
        return;
      }
      el.innerHTML = value;
      textNodes().forEach(function (node) { node.replaceWith(fragmentOf(node.data)); });
    }

    /* Без <br> в конце браузер не показывает последнюю пустую строку и не
       ставит в неё курсор. Элемент служебный: в значение не входит. */
    function ensureTail() {
      if (!isText) return;
      var tails = el.querySelectorAll('[' + TAIL + ']');
      if (tails.length === 1 && el.lastChild === tails[0]) return;
      Array.prototype.forEach.call(tails, function (tail) { tail.remove(); });
      var br = document.createElement('br');
      br.setAttribute(TAIL, '');
      el.appendChild(br);
    }

    /* ─── Значение ─── */

    /** Текст поля; `marks` — места `{node, offset}`, для которых нужна позиция. */
    function readText(rootNode, marks) {
      var out = '';
      function mark(node, offset) {
        (marks || []).forEach(function (m) {
          if (m.pos === undefined && m.node === node && m.offset === offset) m.pos = out.length;
        });
      }
      (function walk(parent) {
        Array.prototype.forEach.call(parent.childNodes, function (node, i) {
          mark(parent, i);
          if (node.nodeType === 3) {
            (marks || []).forEach(function (m) { if (m.node === node) m.pos = out.length + m.offset; });
            out += node.data;
          } else if (isChip(node)) {
            out += node.getAttribute(CHIP);
          } else if (node.nodeType === 1 && !isTail(node)) {
            if (node.tagName === 'BR') { out += '\n'; return; }
            /* Абзац мог появиться только при вставке в обход paste. */
            if (/^(DIV|P|LI)$/.test(node.tagName) && out && out.slice(-1) !== '\n') out += '\n';
            walk(node);
          }
        });
        mark(parent, parent.childNodes.length);
      })(rootNode);
      return out;
    }

    function readHtml(rootNode) {
      var copy = rootNode.cloneNode(true);
      Array.prototype.forEach.call(copy.querySelectorAll('[' + CHIP + ']'), function (chip) {
        chip.replaceWith(document.createTextNode(chip.getAttribute(CHIP)));
      });
      return copy.innerHTML;
    }

    function read() { return rich ? global.CWDocFormat.stringify(model(), rich) : isText ? readText(el) : readHtml(el); }

    function value() {
      var now = read();
      return now === shown ? raw : now;
    }

    function setValue(next) {
      raw = next || '';
      render(raw);
      shown = read();
      history = [{ value: shown, caret: 0 }];
      at = 0;
      lastKind = '';
      if (active === api) active = null;
    }

    /* ─── `rich`: строки на экране ↔ строки CWDocFormat ─── */

    function lineElement(line) {
      var div = document.createElement('div');
      div.setAttribute(LINE, '');
      if (line.list) div.setAttribute(LIST, line.list);
      if (line.align) div.setAttribute(ALIGN, line.align);
      if (line.list === 'ol') div.setAttribute(NUMBER, line.n);
      line.runs.forEach(function (run) {
        var into = div;
        ['b', 'i', 'u'].forEach(function (k) { if (run[k]) into = into.appendChild(document.createElement(k)); });
        into.appendChild(fragmentOf(run.text));
      });
      if (!div.childNodes.length) div.appendChild(document.createElement('br'));
      var canon = global.CWDocFormat.write(line);
      written.set(div, { raw: typeof line.raw === 'string' ? line.raw : null, canon: canon, head: line.head, blank: line.blank });
      return div;
    }

    function draw(lines) {
      last = null;
      el.textContent = '';
      renumber(lines).forEach(function (line) { el.appendChild(lineElement(line)); });
    }

    /** Нумерация подряд; пункт после перерыва продолжает счёт, если не был первым. */
    function renumber(lines) {
      var number = 0;
      lines.forEach(function (line, i) {
        if (line.list !== 'ol') return;
        var follows = i && lines[i - 1].list === 'ol';
        number = follows || (number && line.n > 1) ? number + 1 : 1;
        line.n = number;
      });
      return lines;
    }

    /** Строки поля. `marks` — места `{node, offset}`: получат `line` и `pos`. */
    function model(marks) {
      var lines = [];
      var runs = null;      // куски текущей строки
      var owner = null;     // её элемент
      var size = 0;
      var found = marks || [];

      function begin(block) { if (!runs) { runs = []; owner = block; size = 0; } }
      function add(text, on) {
        runs.push({ text: text, b: on.b, i: on.i, u: on.u });
        size += text.length;
      }
      function finish() {
        if (!runs) return;
        var tail = runs[runs.length - 1];
        /* <br> в конце строки — служебный: держит её высоту. */
        if (tail && tail.text === '\n') runs.pop();
        var parts = [[]];
        var starts = [0];
        var pos = 0;
        runs.forEach(function (run) {
          run.text.split('\n').forEach(function (text, i) {
            if (i) { pos++; parts.push([]); starts.push(pos); }
            if (text) parts[parts.length - 1].push({ text: text, b: run.b, i: run.i, u: run.u });
            pos += text.length;
          });
        });
        var first = lines.length;
        parts.forEach(function (part) {
          var list = rich.lists && owner.getAttribute(LIST) || '';
          lines.push({ list: list, align: !list && rich.align && owner.getAttribute(ALIGN) || '', n: +owner.getAttribute(NUMBER) || 0, runs: part, raw: null });
        });
        var known = parts.length === 1 && written.get(owner);
        if (known && known.canon === global.CWDocFormat.write(lines[first])) {
          lines[first].raw = known.raw;
          lines[first].head = known.head;
          lines[first].blank = known.blank;
        }
        found.forEach(function (m) {
          if (m.at === undefined || m.line !== undefined) return;
          var k = starts.length - 1;
          while (k && starts[k] > m.at) k--;
          m.line = first + k;
          m.pos = Math.min(m.at, pos) - starts[k];
        });
        runs = null;
      }
      function mark(node, offset) {
        found.forEach(function (m) { if (m.at === undefined && m.node === node && m.offset === offset) m.at = size; });
      }
      function flags(node, on) {
        var tag = node.tagName;
        var style = node.style || {};
        var weight = style.fontWeight;
        var line = style.textDecorationLine || style.textDecoration || '';
        return {
          b: weight ? weight === 'bold' || +weight >= 600 : on.b || tag === 'B' || tag === 'STRONG',
          i: style.fontStyle ? style.fontStyle === 'italic' : on.i || tag === 'I' || tag === 'EM',
          u: on.u || tag === 'U' || /underline/.test(line),
        };
      }
      (function walk(parent, block, on) {
        Array.prototype.forEach.call(parent.childNodes, function (node, i) {
          if (runs) mark(parent, i);
          if (node.nodeType === 3) {
            begin(block);
            mark(parent, i);
            found.forEach(function (m) { if (m.node === node && m.at === undefined) m.at = size + m.offset; });
            add(node.data, on);
          } else if (isChip(node)) {
            begin(block);
            mark(parent, i);
            add(node.getAttribute(CHIP), on);
          } else if (node.nodeName === 'BR') {
            begin(block);
            mark(parent, i);
            add('\n', on);
          } else if (node.nodeType === 1 && /^(DIV|P|LI|UL|OL)$/.test(node.tagName)) {
            finish();
            if (!node.childNodes.length) begin(node);
            walk(node, node, on);
            finish();
          } else if (node.nodeType === 1) {
            begin(block);
            mark(parent, i);
            walk(node, block, flags(node, on));
          }
        });
        if (runs) mark(parent, parent.childNodes.length);
      })(el, el, { b: false, i: false, u: false });
      finish();
      if (!lines.length) lines.push({ list: '', align: '', n: 0, runs: [], raw: null });
      found.forEach(function (m) {
        if (m.line !== undefined) return;
        /* Место между строками — начало следующей или конец последней. */
        var k = m.node === el ? Math.min(m.offset, lines.length - 1) : lines.length - 1;
        m.line = k;
        m.pos = m.node === el && m.offset < lines.length ? 0 : sizeOf(lines[k]);
      });
      return lines;
    }

    function sizeOf(line) { return line.runs.reduce(function (n, run) { return n + run.text.length; }, 0); }

    /** Куски строки между позициями. */
    function cut(line, from, to) {
      var pos = 0;
      var out = [];
      line.runs.forEach(function (run) {
        var text = run.text.slice(Math.max(from - pos, 0), Math.max((to === undefined ? Infinity : to) - pos, 0));
        if (text) out.push({ text: text, b: run.b, i: run.i, u: run.u });
        pos += run.text.length;
      });
      return out;
    }

    /** Выделение строками: { lines, a, b } — начало и конец `{line, pos}`. */
    function selected() {
      var range = currentRange();
      var a = { node: range.startContainer, offset: range.startOffset };
      var b = { node: range.endContainer, offset: range.endOffset };
      return { lines: model([a, b]), a: a, b: b };
    }

    /** Место `{line, pos}` на экране после draw(). */
    function placeOf(point) {
      var div = el.children[point.line];
      var rest = point.pos;
      var place = null;
      (function walk(parent) {
        Array.prototype.some.call(parent.childNodes, function (node, i) {
          var size = node.nodeType === 3 ? node.data.length : isChip(node) ? node.getAttribute(CHIP).length : -1;
          if (size < 0) { if (node.nodeName !== 'BR') walk(node); return !!place; }
          if (node.nodeType === 3 && rest <= size) place = [node, rest];
          else if (rest < size) place = [parent, i];
          else if (rest === size) place = [parent, i + 1];
          rest -= size;
          return !!place;
        });
      })(div);
      return place || [div, 0];
    }

    function redraw(lines, a, b) {
      draw(lines);
      var from = placeOf(a);
      setCaret(from[0], from[1], true);
      if (!b || (a.line === b.line && a.pos === b.pos)) return;
      var to = placeOf(b);
      global.getSelection().extend(to[0], to[1]);
    }

    /** Жирный, курсив, подчёркнутый: снять, если выделено уже всё, иначе поставить. */
    function formatRich(flag) {
      var s = selected();
      if (s.a.line === s.b.line && s.a.pos === s.b.pos) {
        /* Без выделения — для того, что сейчас наберут: это умеет сам браузер. */
        el.focus({ preventScroll: true });
        document.execCommand(COMMANDS[flag], false, null);
        return;
      }
      var parts = s.lines.slice(s.a.line, s.b.line + 1).map(function (line, i, all) {
        var from = i ? 0 : s.a.pos;
        var to = i === all.length - 1 ? s.b.pos : sizeOf(line);
        return { line: line, before: cut(line, 0, from), mid: cut(line, from, to), after: cut(line, to) };
      });
      var on = !parts.every(function (part) {
        return part.mid.every(function (run) { return run[flag] || !run.text.trim(); });
      });
      parts.forEach(function (part) {
        part.mid.forEach(function (run) { run[flag] = on; });
        part.line.runs = part.before.concat(part.mid, part.after);
        part.line.raw = null;
      });
      redraw(s.lines, s.a, s.b);
      changed('format');
    }

    /** Список (`ul`, `ol`) или выравнивание для строк выделения. */
    function block(kind) {
      var isList = kind === 'ul' || kind === 'ol';
      if (options.format === 'html') {
        exec(isList ? { ul: 'insertUnorderedList', ol: 'insertOrderedList' }[kind]
          : { left: 'justifyLeft', center: 'justifyCenter', right: 'justifyRight', justify: 'justifyFull' }[kind]);
        return;
      }
      if (!rich || !(isList ? rich.lists : rich.align)) return;
      var s = selected();
      /* Выделение, кончающееся в начале следующей строки, её не касается. */
      var to = s.b.line > s.a.line && !s.b.pos ? s.b.line - 1 : s.b.line;
      var picked = s.lines.slice(s.a.line, to + 1);
      var off = isList && picked.every(function (line) { return line.list === kind; });
      picked.forEach(function (line) {
        if (isList) {
          line.list = off ? '' : kind;
          line.align = '';
          line.n = 0;
        } else if (!line.list) line.align = kind === 'left' ? '' : kind;
        else return;
        line.raw = null;
      });
      redraw(s.lines, s.a, s.b);
      changed('block');
    }

    /** Вставить текст со знаками вместо выделения. */
    function insertRich(text) {
      var s = selected();
      var head = s.lines[s.a.line];
      /* Вставленное в шапку, стоящую вправо, встаёт вправо; в другом месте первый
         абзац вставки — обычный. */
      var inHead = rich.head && head.align === 'right' && s.a.line < global.CWDocFormat.headSize(s.lines);
      var add = global.CWDocFormat.parse(text, { lists: rich.lists, align: rich.align, head: inHead });
      var left = cut(head, 0, s.a.pos);
      var right = cut(s.lines[s.b.line], s.b.pos);
      var tail = add[add.length - 1];
      var like = left.length || (add.length === 1 && !add[0].list && !add[0].align) ? head : add[0];
      add[0] = { list: like.list, align: like.align, n: like.n, runs: left.concat(add[0].runs), raw: null };
      if (add.length === 1) tail = add[0];
      var at = { line: s.a.line + add.length - 1, pos: sizeOf(tail) };
      tail.runs = tail.runs.concat(right);
      tail.raw = null;
      s.lines.splice.apply(s.lines, [s.a.line, s.b.line - s.a.line + 1].concat(add));
      redraw(s.lines, at);
      changed('insertFromPaste');
    }

    /** Набранные руками знаки («**», «- ») сразу становятся оформлением: иначе
        на экране одно, а в письме другое. */
    function applyTypedMarks() {
      var sel = global.getSelection();
      if (!sel || !sel.isCollapsed || !el.contains(sel.anchorNode)) return;
      var point = { node: sel.anchorNode, offset: sel.anchorOffset };
      var lines = model([point]);
      var line = lines[point.line];
      line.runs = cut(line, 0, point.pos).concat([{ text: CARET }], cut(line, point.pos));
      line.raw = null;
      var next = global.CWDocFormat.parse(global.CWDocFormat.stringify(lines, rich), rich);
      var view = function (list) {
        return JSON.stringify(list.map(function (l) {
          return [l.list, l.align, global.CWDocFormat.tidy(l.runs.map(function (run) {
            return { text: run.text.replace(CARET, ''), b: run.b, i: run.i, u: run.u };
          }))];
        }));
      };
      if (view(next) === view(lines)) return;
      var typing = {};
      next.some(function (l, i) {
        var pos = 0;
        return l.runs.some(function (run) {
          var at = run.text.indexOf(CARET);
          if (at < 0) { pos += run.text.length; return false; }
          run.text = run.text.replace(CARET, '');
          l.raw = null;
          l.runs = l.runs.filter(function (r) { return r.text; });
          point = { line: i, pos: pos + at };
          typing = run;
          return true;
        });
      });
      redraw(next, point);
      /* Знак закрыт — дальше печатается обычным: на краю <b> браузер иначе
         продолжает жирным. */
      Object.keys(COMMANDS).forEach(function (k) {
        if (document.queryCommandState(COMMANDS[k]) !== !!typing[k]) document.execCommand(COMMANDS[k], false, null);
      });
    }

    /** Номера пунктов после штатных Enter и Backspace. */
    function syncNumbers() {
      if (!rich || !rich.lists) return;
      var rows = Array.prototype.map.call(el.children, function (div) {
        return { div: div, list: div.getAttribute(LIST) || '', n: +div.getAttribute(NUMBER) || 0 };
      });
      renumber(rows).forEach(function (row) {
        if (row.list === 'ol' && row.div.getAttribute(NUMBER) !== String(row.n)) row.div.setAttribute(NUMBER, row.n);
      });
    }

    /** Строка списка под курсором, если курсор в её начале (или она пуста). */
    function listLineAtStart() {
      var sel = global.getSelection();
      if (!rich || !sel || !sel.isCollapsed || !el.contains(sel.anchorNode)) return null;
      var node = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
      var div = node.closest('[' + LIST + ']');
      if (!div || !el.contains(div)) return null;
      var probe = document.createRange();
      probe.selectNodeContents(div);
      probe.setEnd(sel.anchorNode, sel.anchorOffset);
      return !probe.toString() && !probe.cloneContents().querySelector('[' + CHIP + ']') ? div : null;
    }

    /** Enter в конце шапки: новая строка — уже текст письма, и вправо не стоит. */
    function leaveHead() {
      var sel = global.getSelection();
      if (!rich || !rich.head || !sel || !el.contains(sel.anchorNode)) return;
      var point = { node: sel.anchorNode, offset: sel.anchorOffset };
      var lines = model([point]);
      var div = el.children[point.line];
      if (point.line !== global.CWDocFormat.headSize(lines) || sizeOf(lines[point.line])) return;
      if (div && div.getAttribute(ALIGN) === 'right') div.removeAttribute(ALIGN);
    }

    function leaveList(div) {
      div.removeAttribute(LIST);
      div.removeAttribute(NUMBER);
      changed('block');
    }

    /* ─── Курсор ─── */

    function setCaret(node, offset, focus) {
      var range = document.createRange();
      range.setStart(node, offset);
      range.collapse(true);
      last = range;
      active = api;
      if (!focus) return;
      el.focus({ preventScroll: true });
      var sel = global.getSelection();
      sel.removeAllRanges();
      sel.addRange(range.cloneRange());
    }

    function caretAfter(node, focus) { setCaret(node.parentNode, indexOf(node) + 1, focus); }

    /** Место вставки: курсор в поле, иначе последнее известное, иначе конец. */
    function currentRange() {
      var sel = global.getSelection();
      if (sel && sel.rangeCount && el.contains(sel.anchorNode) && el.contains(sel.focusNode)) return outsideChips(sel.getRangeAt(0).cloneRange());
      if (last && el.contains(last.startContainer)) return outsideChips(last.cloneRange());
      var host = el;
      if (!isText && el.lastElementChild && el.lastElementChild === el.lastChild && /^(DIV|P)$/.test(el.lastChild.tagName)) host = el.lastChild;
      var end = host.childNodes.length;
      if (end && (isTail(host.lastChild) || (host !== el && host.lastChild.nodeName === 'BR'))) end--;
      var range = document.createRange();
      range.setStart(host, end);
      return range;
    }

    function outsideChips(range) {
      var a = chipOf(range.startContainer);
      var b = chipOf(range.endContainer);
      if (a) range.setStartBefore(a);
      if (b) range.setEndAfter(b);
      if (a && a === b) range.collapse(false);
      return range;
    }

    /* Позиция курсора числом, чтобы пережить перерисовку: символ, блок и <br> —
       по единице, граница элемента — тоже (конец одного абзаца и начало
       следующего — разные места). */
    function caretToUnits(node, offset) {
      var units = 0;
      function walk(parent) {
        for (var i = 0; i < parent.childNodes.length; i++) {
          if (parent === node && i === offset) return true;
          var child = parent.childNodes[i];
          if (child.nodeType === 3) {
            if (child === node) { units += offset; return true; }
            units += child.data.length;
          } else if (isChip(child) || child.nodeName === 'BR') {
            if (child.contains(node)) return true;
            if (!isTail(child)) units++;
          } else if (child.nodeType === 1) {
            units++;
            if (walk(child)) return true;
            units++;
          }
        }
        return parent === node;
      }
      walk(el);
      return units;
    }

    function unitsToCaret(units) {
      function walk(parent) {
        for (var i = 0; i < parent.childNodes.length; i++) {
          var child = parent.childNodes[i];
          if (child.nodeType === 3) {
            if (units <= child.data.length) return [child, units];
            units -= child.data.length;
          } else if (units === 0) {
            return [parent, i];
          } else if (isChip(child) || child.nodeName === 'BR') {
            if (!isTail(child)) units--;
          } else if (child.nodeType === 1) {
            units--;
            var inner = walk(child);
            if (inner) return inner;
            units--;
          }
        }
        return units === 0 ? [parent, parent.childNodes.length] : null;
      }
      return walk(el) || [el, el.childNodes.length];
    }

    /* ─── История ─── */

    function record(kind) {
      var now = read();
      var top = history[at];
      if (now === top.value) return;
      var place = last && el.contains(last.startContainer) ? last : null;
      var sel = global.getSelection();
      if (sel && sel.rangeCount && el.contains(sel.anchorNode)) place = sel.getRangeAt(0);
      var state = { value: now, caret: place ? caretToUnits(place.startContainer, place.startOffset) : 0 };
      var time = Date.now();
      var typing = kind === 'insertText' || kind === 'insertCompositionText' || kind === 'deleteContentBackward';
      var joins = typing && kind === lastKind && time - lastTime < TYPING_PAUSE && at > 0;
      history.length = at + 1;
      if (joins) history[at] = state;
      else {
        history.push(state);
        if (history.length > HISTORY_LIMIT) history.shift();
        at = history.length - 1;
      }
      lastKind = kind;
      lastTime = time;
    }

    function travel(step, keepFocus) {
      if (!history[at + step]) return;
      at += step;
      lastKind = '';
      var state = history[at];
      /* С кнопки на телефоне клавиатура не должна выскакивать сама. */
      var focus = !keepFocus || document.activeElement === el;
      render(state.value === shown ? raw : state.value);
      var place = unitsToCaret(state.caret);
      if (!focus) global.getSelection().removeAllRanges();
      setCaret(place[0], place[1], focus);
      options.onChange();
    }

    /* ─── Правка ─── */

    function changed(kind) {
      ensureTail();
      syncNumbers();
      record(kind);
      options.onChange();
    }

    /** Набранная или вставленная руками переменная тоже становится блоком. */
    function chipifyTyped() {
      if (!textNodes().length) return;
      el.normalize();
      var sel = global.getSelection();
      var inside = sel && sel.rangeCount && el.contains(sel.focusNode);
      var node0 = inside ? sel.focusNode : null;
      var offset0 = inside ? sel.focusOffset : 0;
      textNodes().forEach(function (node) {
        var parts = global.CWTemplates.parse(node.data);
        /* `{{today}` — вторая скобка ещё не набрана: это не старая `{today}`. */
        parts = parts.map(function (part, i) {
          var before = parts[i - 1];
          var half = part.token && part.token.charAt(1) !== '{' && before && before.text && before.text.slice(-1) === '{';
          return half ? { text: part.token } : part;
        });
        if (!parts.some(function (part) { return part.token; })) return;
        var out = document.createDocumentFragment();
        var place = null;
        var pos = 0;
        parts.forEach(function (part) {
          var piece = part.token ? makeChip(part) : document.createTextNode(part.text);
          var end = pos + (part.token || part.text).length;
          if (node === node0 && offset0 > pos && offset0 <= end) {
            place = part.token ? { after: piece } : { node: piece, offset: offset0 - pos };
          }
          out.appendChild(piece);
          pos = end;
        });
        node.replaceWith(out);
        if (place && place.after) caretAfter(place.after, true);
        else if (place) setCaret(place.node, place.offset, true);
      });
    }

    function insertNode(range, node, focus) {
      range.deleteContents();
      range.insertNode(node);
      /* insertNode() рвёт текст и может оставить рядом пустые узлы. */
      [node.previousSibling, node.nextSibling].forEach(function (side) {
        if (side && side.nodeType === 3 && !side.data) side.remove();
      });
      caretAfter(node, focus);
    }

    /** @param {Object} [how] — `{ range, focus }`: место и ставить ли фокус. */
    function insertToken(token, how) {
      var part = global.CWTemplates.parse(token)[0];
      if (!part || !part.token) return;
      var h = how || {};
      insertNode(h.range || currentRange(), makeChip(part), h.focus !== false);
      changed('insertVariable');
    }

    function insertPlain(text) {
      if (!text) return;
      if (rich) { insertRich(text); return; }
      var node = document.createTextNode(text);
      insertNode(currentRange(), node, true);
      setCaret(node, node.data.length, true);
      chipifyTyped();
      changed('insertFromPaste');
    }

    /* Сами, а не insertLineBreak браузера: тот в конце текста и после блока
       вставляет то один перенос, то два. */
    function insertBreak() {
      var node = document.createTextNode('\n');
      insertNode(currentRange(), node, true);
      setCaret(node, 1, true);
      changed('insertLineBreak');
      showCaret();
    }

    /** Свой перенос строки браузер не прокручивает — докрутить до курсора. */
    function showCaret() {
      var box = caretBox(last, api);
      var view = global.visualViewport;
      var bottom = view ? view.offsetTop + view.height : global.innerHeight;
      var over = box.top + box.height * 2 - bottom;
      if (over > 0) scrollerOf(el).scrollTop += over;
    }

    function removeChip(chip, focus) {
      var parent = chip.parentNode;
      var i = indexOf(chip);
      chip.remove();
      /* Опустевший <b> убрать целиком: <br> внутри него разорвал бы строку. */
      while (parent !== el && !parent.childNodes.length && /^(B|I|U|STRONG|EM|SPAN)$/.test(parent.tagName)) {
        i = indexOf(parent);
        parent = parent.parentNode;
        parent.childNodes[i].remove();
      }
      /* Пустой абзац без <br> схлопывается, и курсор в него не поставить. */
      if (parent !== el && !parent.childNodes.length) parent.appendChild(document.createElement('br'));
      setCaret(parent, i, focus);
    }

    /** Блок вплотную к курсору с нужной стороны (через границы <b>, <i>). */
    function neighbourChip(range, back) {
      var node = range.startContainer;
      var offset = range.startOffset;
      if (node.nodeType === 3) {
        if (back ? offset > 0 : offset < node.data.length) return null;
        offset = indexOf(node) + (back ? 0 : 1);
        node = node.parentNode;
      }
      for (;;) {
        var next = node.childNodes[back ? offset - 1 : offset];
        while (next && next.nodeType === 3 && !next.data) next = back ? next.previousSibling : next.nextSibling;
        if (next) {
          if (isChip(next)) return next;
          if (next.nodeType !== 1 || !/^(B|I|U|STRONG|EM|SPAN)$/.test(next.tagName)) return null;
          node = next;
          offset = back ? node.childNodes.length : 0;
          if (!offset && back) return null;
          continue;
        }
        if (node === el || !/^(B|I|U|STRONG|EM|SPAN)$/.test(node.tagName)) return null;
        offset = indexOf(node) + (back ? 0 : 1);
        node = node.parentNode;
      }
    }

    /** Обернуть выделение разметкой Конгрессов (`**`, `*`, `__`) или снять её. */
    function wrap(mark) {
      var range = currentRange();
      var marks = [
        { node: range.startContainer, offset: range.startOffset },
        { node: range.endContainer, offset: range.endOffset },
      ];
      var text = readText(el, marks);
      var start = marks[0].pos === undefined ? text.length : marks[0].pos;
      var end = marks[1].pos === undefined ? start : marks[1].pos;
      var before = text.slice(0, start);
      var selected = text.slice(start, end);
      var after = text.slice(end);
      var n = mark.length;
      if (selected && before.slice(-n) === mark && after.slice(0, n) === mark) {
        text = before.slice(0, -n) + selected + after.slice(n);
        start -= n; end -= n;
      } else {
        text = before + mark + selected + mark + after;
        start += n; end += n;
      }
      render(text);
      select(start, end);
      changed('format');
    }

    function format(flag) {
      if (rich) { formatRich(flag); return; }
      if (isText) { wrap(MARKS[flag]); return; }
      exec(COMMANDS[flag]);
    }

    /** Штатная команда браузера в html-поле, даже если фокус был на кнопке. */
    function exec(command) {
      if (document.activeElement !== el) {
        var place = currentRange();
        setCaret(place.startContainer, place.startOffset, true);
      }
      document.execCommand(command, false, null);
    }

    /** Выделить символы значения (только `text`, сразу после render()). */
    function select(start, end) {
      function place(pos) {
        for (var i = 0; i < el.childNodes.length; i++) {
          var node = el.childNodes[i];
          var len = node.nodeType === 3 ? node.data.length : isChip(node) ? node.getAttribute(CHIP).length : 0;
          if (node.nodeType === 3 && pos <= len) return [node, pos];
          if (pos <= 0) return [el, i];
          pos -= len;
        }
        return [el, el.childNodes.length];
      }
      var a = place(start);
      var b = place(end);
      setCaret(a[0], a[1], true);
      global.getSelection().extend(b[0], b[1]);
    }

    /* ─── События ─── */

    el.addEventListener('beforeinput', function (e) {
      var type = e.inputType || '';
      if (type === 'historyUndo' || type === 'historyRedo') {
        e.preventDefault();
        travel(type === 'historyUndo' ? -1 : 1);
        return;
      }
      if (isText && /^format/.test(type)) { e.preventDefault(); return; }
      if (rich && /^format/.test(type)) {
        var flag = { formatBold: 'b', formatItalic: 'i', formatUnderline: 'u' }[type];
        var now = global.getSelection();
        /* Без выделения — штатно; прочее (зачёркнутый, цвет) в тексте не хранится. */
        if (flag && now && now.isCollapsed) return;
        e.preventDefault();
        if (flag) formatRich(flag);
        return;
      }
      if (rich && (type === 'insertParagraph' || type === 'insertLineBreak')) {
        var item = listLineAtStart();
        /* Enter в пустом пункте кончает список. */
        if (item && !item.textContent) { e.preventDefault(); leaveList(item); return; }
        if (type === 'insertLineBreak') { e.preventDefault(); document.execCommand('insertParagraph'); }
        return;
      }
      if (isText && (type === 'insertParagraph' || type === 'insertLineBreak')) {
        e.preventDefault();
        insertBreak();
        return;
      }
      if (type !== 'deleteContentBackward' && type !== 'deleteContentForward') return;
      var sel = global.getSelection();
      if (!sel || !sel.isCollapsed || !el.contains(sel.anchorNode)) return;
      var start = type === 'deleteContentBackward' && listLineAtStart();
      if (start) { e.preventDefault(); leaveList(start); return; }
      var chip = neighbourChip(sel.getRangeAt(0), type === 'deleteContentBackward');
      if (!chip) return;
      e.preventDefault();
      removeChip(chip, true);
      changed('deleteVariable');
    });

    /** Сняв список, Chromium оборачивает текст в пустые по смыслу
        `<span style="background-color: transparent">` — в письме им не место. */
    function dropEmptySpans() {
      var spans = el.querySelectorAll('span[style="background-color: transparent;"]');
      if (!spans.length) return;
      var sel = global.getSelection();
      var ends = [sel.anchorNode, sel.anchorOffset, sel.focusNode, sel.focusOffset];
      Array.prototype.forEach.call(spans, function (span) {
        if (ends[0] === span || ends[2] === span) return;
        while (span.firstChild) span.parentNode.insertBefore(span.firstChild, span);
        span.remove();
      });
      if (!el.contains(ends[0]) || !el.contains(ends[2])) return;
      var size = function (node) { return node.nodeType === 3 ? node.data.length : node.childNodes.length; };
      sel.setBaseAndExtent(ends[0], Math.min(ends[1], size(ends[0])), ends[2], Math.min(ends[3], size(ends[2])));
    }

    el.addEventListener('input', function (e) {
      /* Пока слово составляется (телефон, IME), DOM не трогать. */
      if (e.isComposing) { options.onChange(); return; }
      if (options.format === 'html') dropEmptySpans();
      chipifyTyped();
      if (rich && (e.inputType === 'insertText' || !e.inputType)) applyTypedMarks();
      if (e.inputType === 'insertParagraph') leaveHead();
      changed(e.inputType || 'input');
    });
    el.addEventListener('compositionend', function () {
      chipifyTyped();
      if (rich) applyTypedMarks();
      changed('insertCompositionText');
    });

    /* e.code, а не e.key: в русской раскладке key — «я», а не «z». */
    el.addEventListener('keydown', function (e) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      if (e.code !== 'KeyZ' && e.code !== 'KeyY') return;
      e.preventDefault();
      travel(e.code === 'KeyY' || e.shiftKey ? 1 : -1);
    });

    /* В буфер уходит запись переменной, а не название блока: вставленная в
       другой шаблон, она снова станет блоком. */
    function copy(e) {
      var sel = global.getSelection();
      if (!sel || sel.isCollapsed || !el.contains(sel.anchorNode)) return;
      if (rich) { copyRich(e.clipboardData); e.preventDefault(); if (e.type === 'cut') document.execCommand('delete'); return; }
      var box = document.createElement('div');
      box.appendChild(outsideChips(sel.getRangeAt(0).cloneRange()).cloneContents());
      e.clipboardData.setData('text/plain', readText(box));
      if (!isText) e.clipboardData.setData('text/html', readHtml(box));
      e.preventDefault();
      if (e.type === 'cut') document.execCommand('delete');
    }
    /** Наружу — чистый текст, в другой шаблон — запись со знаками. */
    function copyRich(data) {
      var s = selected();
      var lines = s.lines.slice(s.a.line, s.b.line + 1).map(function (line, i, all) {
        var from = i ? 0 : s.a.pos;
        var whole = all.length > 1 && !from;
        return { list: whole ? line.list : '', align: whole ? line.align : '', n: line.n, raw: null,
          runs: cut(line, from, i === all.length - 1 ? s.b.pos : undefined) };
      });
      data.setData(CLIPBOARD, global.CWDocFormat.stringify(lines));
      data.setData('text/plain', lines.map(function (line) {
        return (line.list === 'ul' ? '• ' : line.list === 'ol' ? line.n + '. ' : '')
          + line.runs.map(function (run) { return run.text; }).join('');
      }).join('\n'));
    }
    el.addEventListener('copy', copy);
    el.addEventListener('cut', copy);

    if (options.format !== 'html') {
      el.addEventListener('paste', function (e) {
        e.preventDefault();
        insertPlain(((rich && e.clipboardData.getData(CLIPBOARD)) || e.clipboardData.getData('text/plain') || '').replace(/\r\n?/g, '\n'));
      });
      el.addEventListener('drop', function (e) {
        e.preventDefault();
        var range = rangeAt(api, e.clientX, e.clientY);
        if (range) setCaret(range.startContainer, range.startOffset, true);
        insertPlain((e.dataTransfer.getData('text/plain') || '').replace(/\r\n?/g, '\n'));
      });
    }

    var api = {
      el: el,
      setValue: setValue,
      value: value,
      insertToken: insertToken,
      format: format,
      block: block,
      undo: function () { travel(-1, true); },
      redo: function () { travel(1, true); },
      canUndo: function () { return at > 0; },
      canRedo: function () { return at < history.length - 1; },
      /** Как показывать `text`: `{ lists, align, head }` — с оформлением, null — знаками.
          Вызывать до setValue(). */
      setRich: function (features) {
        rich = features || null;
        isText = !rich;
        el.setAttribute('data-ed-surface', rich ? 'rich' : 'text');
      },
      /* Для перетаскивания и слежения за курсором — ниже в этом файле. */
      _remember: function (range) { last = range; active = api; },
      _caret: setCaret,
      _remove: function (chip) { removeChip(chip, false); },
      _changed: changed,
    };
    surfaces.set(el, api);
    return api;
  }

  if (global.document && global.document.addEventListener) {
    document.addEventListener('selectionchange', function () {
      var sel = global.getSelection();
      if (!sel || !sel.rangeCount) return;
      var surface = surfaceOf(sel.anchorNode);
      if (surface) surface._remember(sel.getRangeAt(0).cloneRange());
    });
  }

  /* ─── Перетаскивание: мышь и палец ───
     Pointer Events, а не HTML5 drag&drop: тот на телефоне не работает. */

  /** Место в тексте под точкой экрана; на блоке — до или после него. */
  function rangeAt(surface, x, y) {
    var range = document.createRange();
    var hit = document.elementFromPoint(x, y);
    var chip = chipOf(hit);
    var node = null;
    var offset = 0;
    if (!chip) {
      if (document.caretPositionFromPoint) {
        var pos = document.caretPositionFromPoint(x, y);
        if (pos) { node = pos.offsetNode; offset = pos.offset; }
      } else if (document.caretRangeFromPoint) {
        var found = document.caretRangeFromPoint(x, y);
        if (found) { node = found.startContainer; offset = found.startOffset; }
      }
      chip = chipOf(node);
    }
    if (chip) {
      if (!surface.el.contains(chip)) return null;
      var box = chip.getBoundingClientRect();
      if (x < box.left + box.width / 2) range.setStartBefore(chip); else range.setStartAfter(chip);
      range.collapse(true);
      return range;
    }
    if (!node || !surface.el.contains(node)) return null;
    range.setStart(node, offset);
    return range;
  }

  /** Где нарисовать место вставки. На переносе строки у одного места два края —
      конец верхней строки и начало нижней; `y` выбирает тот, что под рукой. */
  function caretBox(range, surface, y) {
    var node = range.startContainer;
    var offset = range.startOffset;
    var list = [];
    function add(r, left) { if (r && r.height) list.push({ left: left, top: r.top, height: r.height }); }
    function edge(side, end) {
      if (!side || side.nodeName === 'BR') return;
      var probe = document.createRange();
      probe.selectNode(side);
      var rects = probe.getClientRects();
      var r = rects[end ? rects.length - 1 : 0];
      if (r) add(r, end ? r.right : r.left);
    }
    var own = range.getClientRects()[0];
    if (own) add(own, own.left);
    if (node.nodeType === 1) {
      edge(node.childNodes[offset - 1], true);
      edge(node.childNodes[offset], false);
    } else {
      if (offset === node.data.length && isChip(node.nextSibling)) edge(node.nextSibling, false);
      if (offset === 0 && isChip(node.previousSibling)) edge(node.previousSibling, true);
    }
    if (list.length) {
      if (y === undefined) return list[0];
      var away = function (b) { return Math.max(b.top - y, y - b.top - b.height, 0); };
      return list.reduce(function (best, b) { return away(b) < away(best) ? b : best; });
    }
    var host = (node.nodeType === 1 ? node : surface.el).getBoundingClientRect();
    return { left: host.left + 2, top: host.top + 2, height: 20 };
  }

  function scrollerOf(el) {
    for (var node = el; node && node !== document.body; node = node.parentElement) {
      if (/(auto|scroll)/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return node;
    }
    return document.scrollingElement || document.documentElement;
  }

  function enableDrag(root) {
    var EDGE = 56;       // у края экрана текст прокручивается сам
    var FINGER = 26;     // место вставки — над пальцем, иначе его не видно
    var HOLD = 250;      // подержал палец — блок в руке, куда бы ни повёл дальше
    var drag = null;
    var dropped = false;

    function start(e) {
      if (e.button || drag) return;
      var block = chipOf(e.target);
      if (!block || !root.contains(block)) return;
      drag = {
        id: e.pointerId, block: block, from: surfaceOf(block), token: block.getAttribute(CHIP),
        x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY,
        touch: e.pointerType !== 'mouse', strip: getComputedStyle(block).touchAction === 'pan-x' && e.pointerType !== 'mouse',
        live: false, moved: false, range: null, to: null,
      };
      if (drag.touch) drag.hold = setTimeout(function () { begin(); aim(); }, HOLD);
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', finish);
      document.addEventListener('pointercancel', stop);
      document.addEventListener('keydown', escape, true);
    }

    function begin() {
      clearTimeout(drag.hold);
      drag.live = true;
      drag.ghost = drag.block.cloneNode(true);
      drag.ghost.removeAttribute('id');
      drag.ghost.className = 'ed-var ed-var--ghost' + (drag.touch ? ' ed-var--touch' : '')
        + (drag.block.classList.contains('ed-var--unknown') ? ' ed-var--unknown' : '');
      drag.ghost.setAttribute('aria-hidden', 'true');
      drag.mark = document.createElement('div');
      drag.mark.className = 'ed-drop';
      drag.mark.hidden = true;
      root.appendChild(drag.mark);
      root.appendChild(drag.ghost);
      drag.block.classList.add('ed-var--moving');
      drag.scroller = scrollerOf(root);
      drag.timer = setInterval(autoscroll, 16);
    }

    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) {
        var dx = Math.abs(e.clientX - drag.x0);
        var dy = Math.abs(e.clientY - drag.y0);
        if (dx + dy < 6) return;
        /* Лента панели на телефоне: ход вбок — это прокрутка, не блок. */
        if (!drag.live && drag.strip && dx > dy) { stop(); return; }
        drag.moved = true;
        if (!drag.live) begin();
      }
      e.preventDefault();
      drag.x = e.clientX;
      drag.y = e.clientY;
      aim();
    }

    function aim() {
      var y = drag.y - (drag.touch ? FINGER : 0);
      drag.ghost.style.left = drag.x + 'px';
      drag.ghost.style.top = y + 'px';
      var hit = document.elementFromPoint(drag.x, y);
      drag.to = surfaceOf(hit);
      drag.range = drag.to ? rangeAt(drag.to, drag.x, y) : null;
      drag.mark.hidden = !drag.range;
      if (!drag.range) return;
      var box = caretBox(drag.range, drag.to, y);
      drag.mark.style.left = box.left + 'px';
      drag.mark.style.top = box.top + 'px';
      drag.mark.style.height = box.height + 'px';
    }

    function autoscroll() {
      if (!drag || !drag.moved) return;
      var page = drag.scroller === document.scrollingElement || drag.scroller === document.documentElement;
      var box = page ? { top: 0, bottom: global.innerHeight } : drag.scroller.getBoundingClientRect();
      var step = drag.y < box.top + EDGE ? -9 : drag.y > box.bottom - EDGE ? 9 : 0;
      if (!step) return;
      var was = drag.scroller.scrollTop;
      drag.scroller.scrollTop += step;
      if (drag.scroller.scrollTop !== was) aim();
    }

    function finish(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag;
      stop();
      if (!d.moved) {
        /* Нажатие на блок в тексте — курсор вплотную к нему. */
        if (d.from) {
          var near = rangeAt(d.from, e.clientX, e.clientY);
          if (near) d.from._caret(near.startContainer, near.startOffset, true);
        }
        return;
      }
      /* После перетаскивания браузер ещё пришлёт click — это не нажатие. */
      dropped = true;
      setTimeout(function () { dropped = false; }, 0);
      if (!d.range || !d.to || !d.to.el.isConnected) return;
      var range = d.range;
      /* На телефоне фокус открыл бы клавиатуру поверх текста. */
      var focus = !d.touch || d.to.el.contains(document.activeElement);
      if (d.from) {
        if (range.startContainer === d.block.parentNode) {
          var i = indexOf(d.block);
          if (range.startOffset === i || range.startOffset === i + 1) return;
        }
        d.from._remove(d.block);
        if (d.from !== d.to) d.from._changed('moveVariable');
      }
      d.to.insertToken(d.token, { range: range, focus: focus });
    }

    function stop(e) {
      if (!drag || (e && e.pointerId !== undefined && e.pointerId !== drag.id)) return;
      clearTimeout(drag.hold);
      if (drag.live) {
        clearInterval(drag.timer);
        drag.ghost.remove();
        drag.mark.remove();
        drag.block.classList.remove('ed-var--moving');
      }
      drag = null;
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', stop);
      document.removeEventListener('keydown', escape, true);
    }

    function escape(e) {
      if (e.key !== 'Escape' || !drag || !drag.live) return;
      e.preventDefault();
      e.stopPropagation();
      stop();
    }

    root.addEventListener('pointerdown', start);
    /* Блок в руке — страница и лента стоят; меню долгого нажатия не нужно. */
    root.addEventListener('touchmove', function (e) { if (drag && drag.live && e.cancelable) e.preventDefault(); }, { passive: false });
    root.addEventListener('contextmenu', function (e) { if (drag && drag.touch) e.preventDefault(); });
    /* Нажатие на блок не должно уводить курсор из текста и начинать выделение. */
    root.addEventListener('mousedown', function (e) { if (chipOf(e.target) && !e.shiftKey) e.preventDefault(); });
    root.addEventListener('dragstart', function (e) { if (chipOf(e.target)) e.preventDefault(); });
    root.addEventListener('click', function (e) {
      if (!dropped) return;
      dropped = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }

  global.CWDocSurface = {
    create: create,
    enableDrag: enableDrag,
    /** Поле, где курсор был последним (null — ни в одном). */
    active: function () { return active && active.el.isConnected ? active : null; },
  };
})(typeof self !== 'undefined' ? self : this);
