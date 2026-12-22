// app/dispatch.js — Рассылка писем старейшинам (вкладка «Учащиеся › Рассылка» с 02.12.2026).
// Классический сценарий: общая глобальная область с js/app.js и соседями (js/app/*.js); порядок — index.html.

// ---------- РАССЫЛКА (Ф3) ----------
// Экран «0 · Мастер-макет › Dispatch». Решения Алекса 14.11.2026: пакет —
// ZIP с отдельными PDF; «Напомнить» — готовый текст старейшинам (WhatsApp,
// почта, копирование); «письмо отправлено» — только кнопкой; срок ответа —
// срок формуляра с правкой по собранию. Логика и хранение — Dispatch.

let dispatchSelected = null;

function dispatchDate(iso) {
  if (!iso) return '—';
  const d = new Date(String(iso) + 'T00:00:00');
  return isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString(document.documentElement.lang || 'ru');
}

function dispatchContact(group) {
  const rec = group.record;
  if (!rec) return '';
  return [rec.contactName, rec.contactPhone, rec.contactEmail].filter(Boolean).join(' · ');
}

// Настройки анкеты (срок, контакты, язык документа, заголовок) — здесь с
// 02.12.2026 (вариант B): раньше жили в «Регистрации учащихся». Данные те же
// (Registration.getConfig/saveConfig), ids полей прежние. Пустой срок —
// панель раскрыта: без него у рассылки нет срока ответа.
async function bindFormSettings() {
  const cfg = await Registration.getConfig();
  $('#reg-cfg-deadline').value = cfg.deadline || '';
  $('#reg-cfg-email').value = cfg.email || '';
  $('#reg-cfg-phone').value = cfg.phone || '';
  $('#reg-cfg-whatsapp').value = cfg.whatsapp || '';
  $('#reg-cfg-title').value = cfg.title || '';
  $('#reg-cfg-extra').value = cfg.extraInstructions || '';

  // Язык документа. Меняется здесь, а не в шапке: это свойство рассылаемых
  // бумаг, а не оболочки. Ссылка на онлайн-анкету получает тот же язык
  // параметром ?lang= — иначе пионер увидел бы форму на языке своего браузера.
  const docLangSelect = $('#doc-language');
  PSDocLang.fillSelect(docLangSelect);
  const renderDocLangHint = () => {
    const lang = PSDocLang.get();
    const url = new URL('register.html', location.href);
    url.searchParams.set('lang', lang);
    $('#doc-language-hint').textContent = T('ps.ui.doc_lang_hint', { link: url.href });
  };
  renderDocLangHint();
  docLangSelect.onchange = () => {
    PSDocLang.set(docLangSelect.value, { scope: 'module' });
    PSDocLang.fillSelect(docLangSelect);
    renderDocLangHint();
  };

  const collectConfig = () => ({
    deadline: $('#reg-cfg-deadline').value,
    email: $('#reg-cfg-email').value,
    phone: $('#reg-cfg-phone').value,
    whatsapp: $('#reg-cfg-whatsapp').value,
    title: $('#reg-cfg-title').value,
    extraInstructions: $('#reg-cfg-extra').value
  });

  $('#save-reg-config-btn').onclick = async () => {
    await Registration.saveConfig(collectConfig());
    Dlg.alert(T('ps.app.nastroyki_sohraneny'));
  };

  $('#generate-interactive-pdf-btn').onclick = async () => {
    const status = $('#pdf-form-status');
    const btn = $('#generate-interactive-pdf-btn');
    btn.disabled = true;
    status.textContent = T('ps.app.formiruyu_pdf_anketu');
    try {
      // Сохраняем настройки заодно — чтобы сгенерированный файл всегда
      // соответствовал тому, что организатор видит на экране.
      const current = collectConfig();
      await Registration.saveConfig(current);
      if (!(await PSPdf.ensure('form'))) return;
      await PdfFormExport.download(current, RegistrationSchema);
      status.textContent = T('ps.app.gotovo_pdf_anketa_skachana');
    } catch (e) {
      status.textContent = T('ps.app.pdf_form_failed', { error: e.message });
    } finally {
      btn.disabled = false;
    }
  };

  $('#download-reg-blank-pdf').onclick = async () => {
    try {
      if (!(await PSPdf.ensure('pdf'))) return;
      await PdfExport.downloadRegistrationBlankForm(await Registration.getConfig());
    } catch (e) {
      Dlg.alert(T('ps.app.pdf_failed', { error: e.message }));
    }
  };
  $('#dispatch-form-settings').open = !cfg.deadline;
}

// Карточка собрания: путь «не отправлено → ждём → (просрочено) → все
// ответили» — то, что раньше было строкой таблицы + чипом «n / m».
function dispatchStage(g) {
  if (g.overdue) return { mod: 'bad', label: T('ps.dispatch.st_overdue') };
  if (!g.invitees.length && !g.sent && !g.responded) return { mod: 'idle', label: T('ps.dispatch.st_empty') };
  if (g.complete) return { mod: 'ok', label: T('ps.dispatch.st_done') };
  if (g.sent) return { mod: 'warn', label: T('ps.dispatch.st_wait') };
  return { mod: 'idle', label: T('ps.dispatch.st_idle') };
}

function dispatchCard(g) {
  const stage = dispatchStage(g);
  const pct = g.total ? Math.round(g.responded / g.total * 100) : 0;
  const silent = g.sent && !g.complete ? Dispatch.pending(g).map((s) => Students.fullName(s)) : [];
  const key = esc(g.key);
  return `<article class="ps-dispatch-card ps-dispatch-card--${stage.mod}${g.key === dispatchSelected ? ' ps-dispatch-card--sel' : ''}">
    <div class="ps-dispatch-card__head">
      <button type="button" class="md-btn md-btn-text dispatch-pick ps-dispatch-card__name" data-ro-allow data-key="${key}" aria-pressed="${g.key === dispatchSelected}">${esc(g.name)}</button>
      <span class="ps-dispatch-chip ps-dispatch-chip--${stage.mod}">${esc(stage.label)}</span>
    </div>
    <p class="hint">${esc(g.sent
      ? T('ps.dispatch.sent_line', { sent: dispatchDate(g.entry.sentAt), deadline: dispatchDate(g.deadline) })
      : T('ps.dispatch.idle_line', { n: g.invitees.length }))}${g.record ? '' : ` · <span class="ps-reason">${esc(T('ps.dispatch.no_contact'))}</span>`}</p>
    ${g.sent || g.responded ? `<div class="ps-dispatch-card__bar" role="progressbar" aria-valuemin="0" aria-valuemax="${g.total}" aria-valuenow="${g.responded}"><span style="width:${pct}%"></span></div>` : ''}
    ${silent.length ? `<p class="hint ps-dispatch-card__silent">${esc(T('ps.dispatch.silent', { names: silent.join(', ') }))}</p>` : ''}
    <div class="ps-dispatch-card__foot">
      ${g.sent || g.responded ? `<button type="button" class="md-btn md-btn-text dispatch-answers" data-ro-allow data-key="${key}">${esc(T('ps.dispatch.answered', { a: g.responded, b: g.total }))}</button>` : '<span></span>'}
      <span class="ps-dispatch-card__actions">
        ${g.overdue ? `<button type="button" class="md-btn md-btn-outlined dispatch-card-remind" data-key="${key}">${esc(T('ps.dispatch.remind'))}</button>` : ''}
        ${g.sent && !g.complete ? `<button type="button" class="md-btn md-btn-outlined dispatch-upload" data-key="${key}">${esc(T('ps.dispatch.upload'))}</button>` : ''}
        <button type="button" class="md-btn md-btn-tonal dispatch-pick" data-ro-allow data-key="${key}">${esc(T('ps.dispatch.open'))}</button>
      </span>
    </div>
  </article>`;
}

function renderDispatchStats(groups) {
  const sum = (f) => groups.reduce((n, g) => n + f(g), 0);
  const tiles = groups.length ? [
    [T('ps.dispatch.stat_congs'), String(groups.length), ''],
    [T('ps.dispatch.stat_sent'), T('ps.dispatch.of', { a: sum((g) => g.sent ? 1 : 0), b: groups.length }), ''],
    [T('ps.dispatch.stat_answered'), T('ps.dispatch.of', { a: sum((g) => g.responded), b: sum((g) => g.total) }), ''],
    [T('ps.dispatch.stat_overdue'), String(sum((g) => g.overdue ? 1 : 0)), sum((g) => g.overdue ? 1 : 0) ? ' ps-dispatch-stat--bad' : '']
  ] : [];
  $('#dispatch-stats').innerHTML = tiles.map(([label, value, mod]) =>
    `<div class="ps-dispatch-stat${mod}"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('');
}

async function renderDispatch() {
  await bindFormSettings();
  const [students, state, config] = await Promise.all([Students.list(), Dispatch.getState(), Registration.getConfig()]);
  const groups = Dispatch.groups(students, state, config);
  const orphans = Dispatch.orphans(students);

  $('#dispatch-hint').textContent = orphans.length ? T('ps.dispatch.orphans', { n: orphans.length }) : '';
  $('#dispatch-zip-all').disabled = !groups.some((g) => g.invitees.length);
  $('#dispatch-zip-all').onclick = () => downloadDispatchZip(groups.filter((g) => g.invitees.length), true);
  $('#dispatch-remind-all').disabled = !groups.some((g) => g.overdue);
  $('#dispatch-remind-all').onclick = () => openDispatchReminder(groups.filter((g) => g.overdue));

  renderDispatchStats(groups);
  if (!groups.length) {
    $('#dispatch-table').innerHTML = `<p class="hint">${esc(T('ps.dispatch.empty'))}</p>`;
    $('#dispatch-detail').innerHTML = '';
    $('#dispatch-detail').hidden = true;
    return;
  }
  $('#dispatch-detail').hidden = false;
  if (!groups.some((g) => g.key === dispatchSelected)) dispatchSelected = groups[0].key;

  $('#dispatch-table').innerHTML = `<div class="ps-dispatch-cards">${groups.map(dispatchCard).join('')}</div>`;

  $all('.dispatch-pick').forEach((btn) => {
    btn.onclick = () => { dispatchSelected = btn.dataset.key; renderDispatch(); };
  });
  const byKey = (btn) => groups.find((g) => g.key === btn.dataset.key);
  $all('.dispatch-answers').forEach((btn) => {
    btn.onclick = () => {
      const g = byKey(btn);
      answersFilter = { name: g.name, ids: new Set(g.members.map((m) => m.id)) };
      showStudentsTab('answers');
    };
  });
  $all('.dispatch-card-remind').forEach((btn) => { btn.onclick = () => openDispatchReminder([byKey(btn)]); });
  $all('.dispatch-upload').forEach((btn) => {
    btn.onclick = () => {
      const input = $('#import-filled-pdf-input');
      input.onchange = async (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (file) await importFilledRegistrationPdf(file, $('#dispatch-import-status'));
        if (studentsTab === 'dispatch') renderDispatch();
      };
      input.click();
    };
  });

  renderDispatchDetail(groups.find((g) => g.key === dispatchSelected), config);
}

function renderDispatchDetail(group, config) {
  const el = $('#dispatch-detail');
  const n = group.invitees.length;
  const contact = dispatchContact(group);
  const sentBlock = group.sent
    ? `<p class="ps-dispatch__status">${esc(T('ps.dispatch.sent_on', { date: dispatchDate(group.entry.sentAt) }))}
        ${group.entry.remindedAt ? `<span class="ps-reason">${esc(T('ps.dispatch.reminded_on', { date: dispatchDate(group.entry.remindedAt) }))}</span>` : ''}</p>
       <div class="ps-dispatch-actions">
         ${group.complete ? '' : `<button type="button" class="md-btn md-btn-tonal" id="dispatch-remind">${esc(T('ps.dispatch.remind'))}</button>`}
         <button type="button" class="md-btn md-btn-text" id="dispatch-unmark">${esc(T('ps.dispatch.unmark'))}</button>
       </div>`
    : `<div class="ps-dispatch-actions ps-dispatch-actions--end">
         <label class="field"><span>${esc(T('ps.dispatch.sent_date'))}</span><input type="date" id="dispatch-sent-date" value="${esc(DateUtils.todayIso())}"></label>
         <button type="button" class="md-btn md-btn-tonal" id="dispatch-mark" ${n ? '' : 'disabled'}>${esc(T('ps.dispatch.mark_sent'))}</button>
       </div>`;

  el.innerHTML = `
    <h3>${esc(T('ps.dispatch.package', { name: group.name }))}</h3>
    ${n ? `<ul class="ps-dispatch__docs">
      <li>${esc(T('ps.dispatch.item_elders', { n }))}</li>
      <li>${esc(T('ps.dispatch.item_invites', { n }))}</li>
      <li>${esc(T('ps.dispatch.item_forms', { n }))}</li>
    </ul>` : `<p class="hint">${esc(T('ps.dispatch.no_invitees'))}</p>`}
    <p class="hint">${esc(contact ? T('ps.dispatch.contact', { contact }) : T('ps.dispatch.contact_missing'))}</p>
    <label class="field"><span>${esc(T('ps.dispatch.deadline_label'))}</span>
      <input type="date" id="dispatch-deadline" value="${esc(group.entry.deadline || '')}"></label>
    <p class="hint">${esc(config.deadline ? T('ps.dispatch.deadline_default', { date: dispatchDate(config.deadline) }) : T('ps.dispatch.deadline_none'))}</p>
    <div class="ps-dispatch-actions">
      <button type="button" class="md-btn md-btn-outlined" id="dispatch-preview" data-ro-allow ${n ? '' : 'disabled'}>${esc(T('ps.dispatch.preview'))}</button>
      <button type="button" class="md-btn md-btn-filled" id="dispatch-zip" data-ro-allow ${n ? '' : 'disabled'}>${esc(T('ps.dispatch.zip'))}</button>
    </div>
    <p class="hint" id="dispatch-status" role="status"></p>
    ${sentBlock}`;

  $('#dispatch-deadline').onchange = async (e) => { await Dispatch.setDeadline(group, e.target.value); renderDispatch(); };
  $('#dispatch-preview').onclick = () => openDispatchPreview(group);
  $('#dispatch-zip').onclick = () => downloadDispatchZip([group], false);
  if ($('#dispatch-mark')) {
    $('#dispatch-mark').onclick = async () => {
      await Dispatch.markSent(group, $('#dispatch-sent-date').value);
      renderDispatch();
    };
  }
  if ($('#dispatch-unmark')) {
    $('#dispatch-unmark').onclick = async () => {
      if (!(await Dlg.confirm(T('ps.dispatch.unmark_confirm')))) return;
      await Dispatch.unmarkSent(group);
      renderDispatch();
    };
  }
  if ($('#dispatch-remind')) $('#dispatch-remind').onclick = () => openDispatchReminder([group]);
  applyReadOnly('students');
}

/** Письмо совету старейшин на экране — то же, что ляжет в пакет. */
async function openDispatchPreview(group) {
  const names = group.invitees.map((s) => Students.fullName(s));
  const doc = await Letters.buildFor(Letters.ELDERS, await Letters.congregationData(group, names, { deadline: group.deadline }));
  if (!doc) return void Dlg.alert(T('ps.docs.build_failed'));
  openModal(`<h2>${esc(doc.title)}</h2><div class="doc-paper" id="doc-paper"></div>
    <div class="modal-close-row">
      <button class="md-btn md-btn-tonal" id="doc-template-btn">${esc(T('doc.win_title'))}</button>
      <button class="md-btn md-btn-text" id="doc-close-btn">${esc(T('common.close'))}</button>
    </div>`);
  $('#doc-paper').innerHTML = Letters.html(doc.body);
  $('#doc-template-btn').onclick = () => openDocTemplate(doc, group.name, () => openDispatchPreview(group));
  $('#doc-close-btn').onclick = closeModal;
}

async function downloadDispatchZip(groups, all) {
  const status = $('#dispatch-status');
  if (status) status.textContent = T('ps.dispatch.building');
  try {
    const files = [];
    const docs = [];
    for (const group of groups) {
      const pack = await Dispatch.packageFiles(group, group.name);
      if (!pack) { if (status) status.textContent = ''; return; }
      files.push(...pack.files);
      docs.push(...pack.docs);
    }
    // Имя архива — латиницей: кириллицу в атрибуте download часть браузеров
    // заменяет на «download» (проверено живым прогоном). Внутри архива
    // папка собрания названа полностью.
    const number = !all && groups[0].record && String(groups[0].record.congNumber || '').replace(/[^0-9A-Za-z-]+/g, '');
    const name = all ? 'pioneer-school-packages.zip' : `pioneer-school-package${number ? '-' + number : ''}.zip`;
    PSZip.download(PSZip.build(files), name);
    Dispatch.snapshot(docs);
    if (status) status.textContent = '';
  } catch (error) {
    console.error(error);
    if (status) status.textContent = '';
    Dlg.alert(T('ps.dispatch.zip_failed', { error: error.message }));
  }
}

async function openDispatchReminder(groups) {
  if (!groups.length) return void Dlg.alert(T('ps.dispatch.no_overdue'));
  const items = [];
  for (const group of groups) {
    const doc = await Dispatch.reminder(group);
    if (!doc) return void Dlg.alert(T('ps.docs.build_failed'));
    items.push({ group, doc, links: Dispatch.links(group, doc) });
  }
  openModal(`
    <h2>${esc(T('ps.dispatch.doc_reminder'))}</h2>
    ${items.map((it, i) => `<section class="ps-dispatch-remind">
      <h3>${esc(it.group.name)}</h3>
      <div class="doc-paper" id="dispatch-remind-text-${i}"></div>
      <div class="ps-dispatch-actions">
        ${it.links.whatsapp ? `<a class="md-btn md-btn-tonal dispatch-send" data-i="${i}" href="${esc(it.links.whatsapp)}" target="_blank" rel="noopener">${esc(T('ps.dispatch.whatsapp'))}</a>` : ''}
        ${it.links.email ? `<a class="md-btn md-btn-tonal dispatch-send" data-i="${i}" href="${esc(it.links.email)}">${esc(T('ps.dispatch.email'))}</a>` : ''}
        <button type="button" class="md-btn md-btn-outlined dispatch-copy" data-i="${i}">${esc(T('ps.dispatch.copy'))}</button>
      </div>
    </section>`).join('')}
    <div class="modal-close-row">
      <button class="md-btn md-btn-tonal" id="doc-template-btn">${esc(T('doc.win_title'))}</button>
      <button class="md-btn md-btn-text" id="doc-close-btn">${esc(T('common.close'))}</button>
    </div>`);

  $('#doc-template-btn').onclick = () => openDocTemplate(items[0].doc, items[0].group.name, () => openDispatchReminder(groups));
  items.forEach((it, i) => { $('#dispatch-remind-text-' + i).innerHTML = Letters.html(it.doc.body); });
  const done = async (i) => {
    await Dispatch.markReminded(items[i].group);
    Letters.snapshotFor(items[i].doc, { entity: Letters.REMINDER.entity, id: items[i].group.key, title: items[i].group.name }, 'manual', false);
  };
  $all('.dispatch-send').forEach((a) => { a.addEventListener('click', () => done(Number(a.dataset.i))); });
  $all('.dispatch-copy').forEach((btn) => {
    btn.onclick = async () => {
      const i = Number(btn.dataset.i);
      try { await navigator.clipboard.writeText(Letters.plain(items[i].doc.body)); } catch (e) { return void Dlg.alert(e.message); }
      btn.textContent = T('ps.dispatch.copied');
      done(i);
    };
  });
  $('#doc-close-btn').onclick = () => { closeModal(); renderDispatch(); };
}
