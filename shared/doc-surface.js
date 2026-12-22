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
 * ДВА ФОРМАТА, ОДНО ПОЛЕ. `html` — письма Клиндария; `text` — Конгрессы, Школа,
 * Журнал: на экране тоже contenteditable, но в значении только символы и `\n`.
 *
 * СВОЯ ИСТОРИЯ (Ctrl+Z). Штатная отмена браузера не знает о блоках, которые
 * поставил скрипт, и портила бы текст, поэтому она заменена снимками значения.
 *
 *   var s = CWDocSurface.create(el, { format, describe, onChange });
 *   s.setValue(raw);  s.value();  s.insertToken('{{visit.startDate}}');
 *   CWDocSurface.enableDrag(root);   // блоки `[data-ed-token]` внутри root
 */
(function (global) {
  'use strict';

  var CHIP = 'data-ed-token';
  var TAIL = 'data-ed-tail';
  var HISTORY_LIMIT = 100;
  var TYPING_PAUSE = 800;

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

    function read() { return isText ? readText(el) : readHtml(el); }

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

    function travel(step) {
      if (!history[at + step]) return;
      at += step;
      lastKind = '';
      var state = history[at];
      render(state.value === shown ? raw : state.value);
      var place = unitsToCaret(state.caret);
      setCaret(place[0], place[1], true);
      options.onChange();
    }

    /* ─── Правка ─── */

    function changed(kind) {
      ensureTail();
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
      if (!isText) return;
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
      if (isText && (type === 'insertParagraph' || type === 'insertLineBreak')) {
        e.preventDefault();
        insertBreak();
        return;
      }
      if (type !== 'deleteContentBackward' && type !== 'deleteContentForward') return;
      var sel = global.getSelection();
      if (!sel || !sel.isCollapsed || !el.contains(sel.anchorNode)) return;
      var chip = neighbourChip(sel.getRangeAt(0), type === 'deleteContentBackward');
      if (!chip) return;
      e.preventDefault();
      removeChip(chip, true);
      changed('deleteVariable');
    });

    el.addEventListener('input', function (e) {
      /* Пока слово составляется (телефон, IME), DOM не трогать. */
      if (e.isComposing) { options.onChange(); return; }
      chipifyTyped();
      changed(e.inputType || 'input');
    });
    el.addEventListener('compositionend', function () {
      chipifyTyped();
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
      var box = document.createElement('div');
      box.appendChild(outsideChips(sel.getRangeAt(0).cloneRange()).cloneContents());
      e.clipboardData.setData('text/plain', readText(box));
      if (!isText) e.clipboardData.setData('text/html', readHtml(box));
      e.preventDefault();
      if (e.type === 'cut') document.execCommand('delete');
    }
    el.addEventListener('copy', copy);
    el.addEventListener('cut', copy);

    if (isText) {
      el.addEventListener('paste', function (e) {
        e.preventDefault();
        insertPlain((e.clipboardData.getData('text/plain') || '').replace(/\r\n?/g, '\n'));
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
      wrap: wrap,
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
