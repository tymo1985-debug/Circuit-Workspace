/**
 * Circuit Workspace — shared/combobox.js (CWCombobox)
 * Поле выбора с поиском вместо <datalist> (шаг 2 «Справочники», 02.12.2026).
 *
 * ЗАЧЕМ: нативный datalist на телефоне и в Safari показывает подсказки плохо
 * или не показывает вовсе, не ищет без диакритики («lodz» ≠ «Łódź») и не
 * умеет «Создать новое».
 *
 * ПОДКЛЮЧЕНИЕ. Поле размечается атрибутом, источник регистрирует модуль:
 *
 *   <input data-combo="speakers">
 *   CWCombobox.register('speakers', {
 *     items: () => [{ value: 'Іван', hint: 'Łódź-Ukraiński (9484)' }],
 *     onCreate: (value, input) => { ... добавить в справочник ... },
 *   });
 *
 * Обработчики делегированы на document: строки, созданные через innerHTML,
 * подхватываются без повторной привязки.
 *
 * ВЫБОР = обычный ввод: значение пишется в поле и порождает события input и
 * change. Модуль сохраняет поле так же, как при наборе руками; своей модели
 * данных у компонента нет.
 *
 * ВЕРХНИЙ СЛОЙ. Окно <dialog> через showModal() лежит в top layer, и список,
 * вставленный в body, оказался бы под ним. Поэтому список вставляется в
 * ближайший открытый <dialog> поля.
 *
 * Тексты значений — только textContent: экранировать нечего.
 */
(function (global) {
  'use strict';

  var doc = global.document;
  if (!doc) return;

  var sources = {};
  var box = null;
  var state = { input: null, items: [], active: -1, createValue: '' };
  var uid = 0;
  var MAX = 60;

  function tr(key, vars, fallback) {
    var I = global.CWI18n;
    var s = I && I.t ? I.t(key, vars) : '';
    return s && s !== key ? s : fallback;
  }

  /* Свёртка по символам: длина свёрнутой строки и карта индексов нужны, чтобы
     подсветить совпадение в исходном тексте. */
  function foldChar(c) {
    var f = c.normalize ? c.normalize('NFD').replace(/[̀-ͯ]/g, '') : c;
    if (f === 'ł' || f === 'Ł') f = 'l';
    if (f === 'đ' || f === 'Đ') f = 'd';
    return f.toLowerCase();
  }
  function fold(s) {
    var out = '', map = [];
    s = String(s == null ? '' : s);
    for (var i = 0; i < s.length; i++) {
      var f = foldChar(s[i]);
      for (var j = 0; j < f.length; j++) {
        out += f[j];
        map.push(i);
      }
    }
    return { text: out, map: map };
  }

  function ensureBox() {
    if (box) return box;
    box = doc.createElement('div');
    box.className = 'cw-combo';
    box.id = 'cwComboList';
    box.setAttribute('role', 'listbox');
    box.hidden = true;
    /* mousedown не должен уводить фокус из поля — иначе focusout закроет
       список раньше, чем сработает click. */
    box.addEventListener('mousedown', function (e) { e.preventDefault(); });
    box.addEventListener('click', function (e) {
      var o = e.target.closest('[data-i]');
      if (o) choose(+o.getAttribute('data-i'));
    });
    return box;
  }

  function sourceOf(input) {
    var name = input && input.getAttribute('data-combo');
    return name ? sources[name] : null;
  }

  function collect(input) {
    var src = sourceOf(input), list = [];
    try { list = (src && src.items && src.items()) || []; } catch (e) { list = []; }
    var q = fold(input.value.trim()).text, seen = {}, hit = [], exact = false;
    list.forEach(function (it) {
      if (typeof it === 'string') it = { value: it };
      var v = String(it.value || '').trim();
      var k = v.toLowerCase();
      if (!v || seen[k]) return;
      seen[k] = 1;
      var f = fold(v), at = q ? f.text.indexOf(q) : 0;
      if (q && at < 0 && fold(it.hint || '').text.indexOf(q) < 0) return;
      if (q && f.text === q) exact = true;
      hit.push({ value: v, hint: it.hint || '', tag: it.tag || '', at: at, f: f, qlen: q.length });
    });
    /* Начало слова — выше, потом по алфавиту. */
    hit.sort(function (a, b) {
      var ra = a.at === 0 ? 0 : 1, rb = b.at === 0 ? 0 : 1;
      return ra - rb || a.value.localeCompare(b.value, undefined, { sensitivity: 'base' });
    });
    var raw = input.value.trim();
    var create = src && src.onCreate && raw && !exact && !seen[raw.toLowerCase()] ? raw : '';
    return { items: hit.slice(0, MAX), create: create };
  }

  function labelNode(it) {
    var span = doc.createElement('span');
    span.className = 'cw-combo__value';
    if (it.qlen && it.at >= 0 && it.at < it.f.map.length) {
      var s = it.f.map[it.at];
      var endIdx = Math.min(it.at + it.qlen - 1, it.f.map.length - 1);
      var e = it.f.map[endIdx] + 1;
      span.appendChild(doc.createTextNode(it.value.slice(0, s)));
      var b = doc.createElement('b');
      b.textContent = it.value.slice(s, e);
      span.appendChild(b);
      span.appendChild(doc.createTextNode(it.value.slice(e)));
    } else {
      span.textContent = it.value;
    }
    return span;
  }

  function draw() {
    var input = state.input;
    var r = collect(input);
    state.items = r.items;
    state.createValue = r.create;
    var total = r.items.length + (r.create ? 1 : 0);
    if (!total) return close();
    if (state.active >= total) state.active = total - 1;
    var b = ensureBox();
    b.textContent = '';
    r.items.forEach(function (it, i) {
      var o = doc.createElement('div');
      o.className = 'cw-combo__opt';
      o.id = 'cwComboOpt' + i;
      o.setAttribute('role', 'option');
      o.setAttribute('data-i', String(i));
      o.setAttribute('aria-selected', String(i === state.active));
      var line = doc.createElement('div');
      line.className = 'cw-combo__line';
      line.appendChild(labelNode(it));
      if (it.tag) {
        var tg = doc.createElement('span');
        tg.className = 'cw-combo__tag';
        tg.textContent = it.tag;
        line.appendChild(tg);
      }
      o.appendChild(line);
      if (it.hint) {
        var h = doc.createElement('div');
        h.className = 'cw-combo__hint';
        h.textContent = it.hint;
        o.appendChild(h);
      }
      b.appendChild(o);
    });
    if (r.create) {
      var c = doc.createElement('div');
      var ci = r.items.length;
      c.className = 'cw-combo__opt cw-combo__create';
      c.id = 'cwComboOpt' + ci;
      c.setAttribute('role', 'option');
      c.setAttribute('data-i', String(ci));
      c.setAttribute('aria-selected', String(ci === state.active));
      c.textContent = '+ ' + tr('combo.create', { value: r.create }, 'Создать «' + r.create + '»');
      b.appendChild(c);
    }
    var host = input.closest('dialog[open]') || doc.body;
    if (b.parentNode !== host) host.appendChild(b);
    b.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (state.active >= 0) input.setAttribute('aria-activedescendant', 'cwComboOpt' + state.active);
    else input.removeAttribute('aria-activedescendant');
    place();
    var act = b.querySelector('[aria-selected="true"]');
    if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest' });
  }

  /* position: fixed по координатам поля. Если у предка-диалога есть
     transform, fixed отсчитывается от него — поправка на его прямоугольник. */
  function place() {
    if (!box || box.hidden || !state.input) return;
    var r = state.input.getBoundingClientRect();
    var host = box.parentNode, ox = 0, oy = 0;
    if (host && host !== doc.body) {
      var hs = global.getComputedStyle(host);
      if (hs.transform && hs.transform !== 'none') {
        var hr = host.getBoundingClientRect();
        ox = hr.left;
        oy = hr.top;
      }
    }
    var vv = global.visualViewport;
    var vh = vv ? vv.height + vv.offsetTop : global.innerHeight;
    var vw = global.innerWidth;
    var phone = vw <= 680;
    var below = vh - r.bottom - 8, above = r.top - 8;
    var up = below < 160 && above > below;
    var maxH = Math.max(120, Math.min(phone ? 360 : 320, up ? above : below));
    var left = phone ? 8 : r.left;
    var width = phone ? vw - 16 : Math.max(r.width, 240);
    if (left + width > vw - 8) left = Math.max(8, vw - 8 - width);
    box.style.left = (left - ox) + 'px';
    box.style.width = width + 'px';
    box.style.maxHeight = maxH + 'px';
    if (up) {
      box.style.top = '';
      box.style.bottom = (global.innerHeight - r.top + 4 + oy) + 'px';
    } else {
      box.style.bottom = '';
      box.style.top = (r.bottom + 4 - oy) + 'px';
    }
  }

  function close() {
    if (box) box.hidden = true;
    if (state.input) {
      state.input.setAttribute('aria-expanded', 'false');
      state.input.removeAttribute('aria-activedescendant');
    }
    state.active = -1;
  }

  function isOpen() {
    return !!box && !box.hidden;
  }

  function fire(input) {
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function choose(i) {
    var input = state.input;
    if (!input) return;
    var value;
    if (i < state.items.length) {
      value = state.items[i].value;
    } else if (state.createValue) {
      value = state.createValue;
      var src = sourceOf(input);
      try { src.onCreate(value, input); } catch (e) { if (global.console) console.warn('CWCombobox: onCreate', e); }
    } else {
      return;
    }
    input.value = value;
    close();
    state.picking = true;
    fire(input);
    state.picking = false;
  }

  function prepare(input) {
    if (input.getAttribute('role') === 'combobox') return;
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', 'cwComboList');
    input.setAttribute('autocomplete', 'off');
    if (!input.id) input.id = 'cwCombo' + (++uid);
  }

  function target(e) {
    var el = e.target;
    return el && el.matches && el.matches('input[data-combo]') && sourceOf(el) && !el.readOnly && !el.disabled ? el : null;
  }

  doc.addEventListener('focusin', function (e) {
    var input = target(e);
    if (!input) return;
    prepare(input);
    state.input = input;
    state.active = -1;
    draw();
  });

  doc.addEventListener('input', function (e) {
    var input = target(e);
    if (!input || state.picking) return;
    state.input = input;
    state.active = state.input.value.trim() ? 0 : -1;
    draw();
  });

  doc.addEventListener('focusout', function (e) {
    if (target(e) && e.target === state.input) close();
  });

  doc.addEventListener('keydown', function (e) {
    var input = target(e);
    if (!input || input !== state.input) return;
    var total = state.items.length + (state.createValue ? 1 : 0);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen()) return draw();
      if (!total) return;
      var d = e.key === 'ArrowDown' ? 1 : -1;
      state.active = (state.active + d + total) % total;
      draw();
    } else if (e.key === 'Enter') {
      if (isOpen() && state.active >= 0) {
        e.preventDefault();
        choose(state.active);
      }
    } else if (e.key === 'Escape') {
      /* Esc закрывает список, а не окно, в котором стоит поле. */
      if (isOpen()) {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    } else if (e.key === 'Tab') {
      close();
    }
  }, true);

  global.addEventListener('resize', place);
  doc.addEventListener('scroll', function (e) {
    if (box && e.target !== box) place();
  }, true);
  if (global.visualViewport) global.visualViewport.addEventListener('resize', place);

  global.CWCombobox = {
    register: function (name, opts) { sources[name] = opts || {}; },
    close: close,
    _fold: function (s) { return fold(s).text; },
  };
})(typeof window !== 'undefined' ? window : this);
