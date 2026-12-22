/**
 * Circuit Workspace — shared/dialog.js
 * Общий диалог MD3 и полоса «Удалено · Отменить» вместо alert/confirm/prompt
 * браузера (аудит 09, U5; решение Алекса 28.11.2026 — вариант А).
 *
 * ЗАЧЕМ: системные окна браузера пишут кнопки на языке браузера, а не
 * интерфейса; если в Chrome отметить «запретить диалоги на странице»,
 * confirm() молча отвечает «нет», а alert() с текстом ошибки исчезает.
 *
 * ПРАВИЛО (вариант А): обратимое удаление — без вопроса, сразу, и полоса
 * «Удалено · Отменить» на 10 секунд. Свой диалог confirm — только для
 * необратимого (сброс, удаление с содержимым, снятие защиты).
 *
 * API (все функции без исключений; текст — только textContent):
 *   CWDialog.alert(message, { title, okLabel })            → Promise<void>
 *   CWDialog.confirm(message, { title, okLabel, danger })  → Promise<boolean>
 *   CWDialog.prompt(message, { title, value, okLabel })    → Promise<string|null>
 *   CWDialog.toast(message, { actionLabel, onAction, timeout, container }) → { dismiss }
 *     container — открытый <dialog>, из которого показана полоса: снаружи она
 *     лежала бы под ним и не нажималась. По умолчанию — body.
 *
 * Диалоги идут по очереди: следующий открывается, когда закрыт предыдущий.
 * Esc и клик мимо = «Отмена». Полоса — одна: новая заменяет прежнюю.
 * Подписи — общий словарь (`dialog.*`, `common.cancel`).
 */
(function (global) {
  'use strict';

  var doc = global.document;
  var queue = [];
  var active = false;
  var toastState = null;

  function t(key) {
    var v = global.CWI18n ? global.CWI18n.t(key) : key;
    return v && v !== key ? v : ({ 'dialog.ok': 'OK', 'common.cancel': 'Cancel', 'dialog.undo': 'Undo' }[key] || key);
  }
  function str(v) { return v == null ? '' : String(v); }

  function button(cls, label) {
    var b = doc.createElement('button');
    b.type = 'button';
    b.className = 'md-btn md-state-layer ' + cls;
    b.textContent = label;
    return b;
  }

  function build(kind, message, opts) {
    var dlg = doc.createElement('dialog');
    dlg.className = 'md-dialog cw-dialog';
    dlg.setAttribute('aria-modal', 'true');
    var form = doc.createElement('form');
    form.method = 'dialog';
    if (opts.title) {
      var head = doc.createElement('div');
      head.className = 'md-dialog-head';
      var h = doc.createElement('h3');
      h.className = 'md-title-medium';
      h.id = 'cwDialogTitle';
      h.textContent = str(opts.title);
      head.appendChild(h);
      form.appendChild(head);
      dlg.setAttribute('aria-labelledby', h.id);
    }
    var body = doc.createElement('div');
    body.className = 'md-dialog-body' + (opts.title ? '' : ' cw-dialog__body--solo');
    var p = doc.createElement('p');
    p.className = 'cw-dialog__text';
    p.id = 'cwDialogText';
    p.textContent = str(message);
    body.appendChild(p);
    dlg.setAttribute('aria-describedby', p.id);
    var input = null;
    if (kind === 'prompt') {
      input = doc.createElement('input');
      input.type = 'text';
      input.value = str(opts.value);
      input.setAttribute('aria-labelledby', p.id);
      var field = doc.createElement('div');
      field.className = 'md-field cw-dialog__field';
      field.appendChild(input);
      body.appendChild(field);
    }
    form.appendChild(body);
    var actions = doc.createElement('div');
    actions.className = 'md-dialog-actions';
    var cancel = null;
    if (kind !== 'alert') {
      cancel = button('md-btn-text', opts.cancelLabel || t('common.cancel'));
      cancel.addEventListener('click', function () { dlg.close('cancel'); });
      actions.appendChild(cancel);
    }
    var ok = button(opts.danger ? 'md-btn-filled cw-dialog__danger' : 'md-btn-filled', opts.okLabel || t('dialog.ok'));
    ok.type = 'submit';
    ok.value = 'ok';
    actions.appendChild(ok);
    form.appendChild(actions);
    dlg.appendChild(form);
    return { dlg: dlg, form: form, ok: ok, cancel: cancel, input: input };
  }

  function next() {
    if (active || !queue.length) return;
    active = true;
    var job = queue.shift();
    var parts = build(job.kind, job.message, job.opts);
    parts.dlg.addEventListener('close', function () {
      var result = parts.dlg.returnValue === 'ok' ? 'ok' : 'cancel';
      parts.dlg.remove();
      active = false;
      if (job.kind === 'alert') job.resolve();
      else if (job.kind === 'confirm') job.resolve(result === 'ok');
      else job.resolve(result === 'ok' ? parts.input.value : null);
      next();
    });
    parts.dlg.addEventListener('click', function (e) {
      if (e.target === parts.dlg) parts.dlg.close();
    });
    doc.body.appendChild(parts.dlg);
    try { parts.dlg.showModal(); } catch (e) { parts.dlg.setAttribute('open', ''); }
    var focus = parts.input || (job.opts.danger && parts.cancel) || parts.ok;
    try { focus.focus(); if (parts.input) parts.input.select(); } catch (e) { /* фокус не обязателен */ }
  }

  function enqueue(kind, message, opts) {
    return new Promise(function (resolve) {
      queue.push({ kind: kind, message: message, opts: opts || {}, resolve: resolve });
      next();
    });
  }

  function host(container) {
    var h = doc.getElementById('cwToastHost');
    if (h) {
      if (h.parentNode !== (container || doc.body)) (container || doc.body).appendChild(h);
      return h;
    }
    h = doc.createElement('div');
    h.id = 'cwToastHost';
    h.className = 'cw-toast-host';
    h.setAttribute('role', 'status');
    h.setAttribute('aria-live', 'polite');
    (container || doc.body).appendChild(h);
    return h;
  }

  function dismissToast() {
    if (!toastState) return;
    clearTimeout(toastState.timer);
    toastState.el.remove();
    toastState = null;
  }

  function toast(message, opts) {
    opts = opts || {};
    dismissToast();
    var el = doc.createElement('div');
    el.className = 'md-snackbar cw-toast';
    var text = doc.createElement('span');
    text.className = 'cw-toast__text';
    text.textContent = str(message);
    el.appendChild(text);
    var state = { el: el, timer: null };
    if (typeof opts.onAction === 'function') {
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'cw-toast__action';
      b.textContent = opts.actionLabel || t('dialog.undo');
      b.addEventListener('click', function () {
        if (toastState !== state) return;
        dismissToast();
        opts.onAction();
      });
      el.appendChild(b);
    }
    host(opts.container).appendChild(el);
    toastState = state;
    var ms = typeof opts.timeout === 'number' ? opts.timeout : (opts.onAction ? 10000 : 4000);
    state.timer = setTimeout(function () { if (toastState === state) dismissToast(); }, ms);
    return { dismiss: function () { if (toastState === state) dismissToast(); } };
  }

  global.CWDialog = {
    alert: function (message, opts) { return enqueue('alert', message, opts); },
    confirm: function (message, opts) { return enqueue('confirm', message, opts); },
    prompt: function (message, opts) { return enqueue('prompt', message, opts); },
    toast: toast,
  };
})(typeof self !== 'undefined' ? self : globalThis);
