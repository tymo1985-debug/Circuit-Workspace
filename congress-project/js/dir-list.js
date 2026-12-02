/**
 * Circuit Workspace — congress-project/js/dir-list.js
 * Справочник как список (шаг 1 «Справочники», 02.12.2026): поиск, фильтры,
 * счётчики использования, переименование во всех заданиях, удаление.
 * Текстовый режим (прежний textarea) остаётся для массовой вставки.
 *
 * Логика без DOM — dir-logic.js. Здесь только показ и обработчики.
 *
 * ОТМЕНА. dialog.undo() живёт в body и из открытого модального окна не
 * нажимается (congress-project/AGENTS.md), поэтому у окна своя полоса
 * «Отменить». Она действует, пока окно открыто.
 */
import { $, dialog } from "./dom.js";
import { icon } from "./icons.js";
import { t } from "./i18n.js";
import { esc } from "./utils.js";
import { S, save, store } from "./state.js";
import { render, renderLists, directoryCongregations } from "./render.js";
import { applyDegradedUI } from "./degraded.js";
import { openSpeakerCard } from "./speaker-card.js";
import { addValues, buildRows, hasProfile, matchesQuery, normValue, removeValue, renameValue } from "./dir-logic.js";

const view = { filter: "all", q: "", editing: null, undo: null, rows: [] };

function mode() {
  return store.listMode;
}

function sharedValues() {
  return mode() === "groups" ? directoryCongregations() : [];
}

export function resetListView() {
  view.filter = "all";
  view.q = "";
  view.editing = null;
  view.undo = null;
  $("#dlSearch").value = "";
  $("#dlSearch").placeholder = t(mode() === "groups" ? "cong.dl.search_ph_groups" : "cong.dl.search_ph");
  showUndo(null);
}

function commit(msg, res) {
  save();
  renderLists();
  render();
  view.undo = res && res.undo ? res.undo : null;
  showUndo(view.undo ? msg : null);
  renderListView();
}

function showUndo(msg) {
  let bar = $("#dlUndo");
  bar.hidden = !msg;
  $("#dlUndoText").textContent = msg || "";
}

/* Список изменили не отсюда (текстовый режим, контакты докладчиков):
   снимок для «Отменить» устарел — откат затёр бы эти правки. */
export function listChangedOutside() {
  view.undo = null;
  showUndo(null);
  renderListView();
}

export function undoLast() {
  if (!view.undo) return;
  view.undo();
  view.undo = null;
  save();
  renderLists();
  render();
  showUndo(null);
  renderListView();
}

function filterDefs() {
  let defs = [["all"], ["used"], ["unused"]];
  if (mode() === "groups") defs.push(["module"]);
  defs.push(["program"]);
  return defs.map((d) => d[0]);
}

function passFilter(r, f) {
  if (f === "used") return r.tasks > 0;
  if (f === "unused") return r.tasks === 0;
  if (f === "module") return r.kind === "list" && !r.shared;
  if (f === "program") return r.kind === "program";
  return true;
}

function usageText(r) {
  if (!r.tasks) return `<span class="dl-tag dl-tag--warn">${esc(t("cong.dl.tag_unused"))}</span>`;
  return `<span class="dl-cnt">${esc(t("cong.dl.usage", { congresses: r.congresses, tasks: r.tasks }))}</span>`;
}

function tagsHTML(r) {
  let out = "";
  if (r.shared) out += `<span class="dl-tag dl-tag--shared">${esc(t("cong.dl.tag_shared"))}</span>`;
  else if (r.kind === "list" && mode() === "groups") out += `<span class="dl-tag">${esc(t("cong.dl.tag_module"))}</span>`;
  if (r.kind === "program") out += `<span class="dl-tag">${esc(t("cong.dl.tag_program"))}</span>`;
  return out;
}

function btn(act, i, ic, key) {
  let label = esc(t(key));
  return `<button type="button" class="light icon-btn dl-act" data-act="${act}" data-i="${i}" title="${label}" aria-label="${label}">${icon(ic)}</button>`;
}

function rowHTML(r, i) {
  if (view.editing === i) {
    return `<div class="dl-row dl-row--edit" role="listitem"><input class="dl-edit" value="${esc(r.value)}" aria-label="${esc(t("cong.dl.rename"))}">`
      + btn("apply", i, "check", "cong.dl.apply") + btn("cancel", i, "close", "cong.btn.cancel") + `</div>`;
  }
  /* Значение общего справочника правится в общем справочнике, не здесь. */
  let acts = "";
  if (r.kind !== "shared") acts += btn("rename", i, "edit", "cong.dl.rename");
  if (r.kind === "program") acts += btn("add", i, "plus", "cong.dl.add_to_list");
  if (r.kind === "list" && !r.shared) acts += btn("delete", i, "trash", "cong.dl.delete");
  let val = mode() === "speakers" ? `<button type="button" class="dl-val dl-val--link" data-act="card" data-i="${i}" title="${esc(t("cong.sc.open"))}">${esc(r.value)}</button>` : `<span class="dl-val">${esc(r.value)}</span>`;
  return `<div class="dl-row" role="listitem">${val}${tagsHTML(r)}<span class="dl-meta">${usageText(r)}</span><span class="dl-acts">${acts}</span></div>`;
}

export function renderListView() {
  let all = buildRows(store.st, S(), mode(), sharedValues());
  let found = all.filter((r) => matchesQuery(r.value, view.q));
  $("#dlFilters").innerHTML = filterDefs().map((f) => {
    let n = found.filter((r) => passFilter(r, f)).length;
    let on = view.filter === f;
    return `<button type="button" class="dl-filter" data-f="${f}" aria-pressed="${on}">${esc(t("cong.dl.f_" + f))} · ${n}</button>`;
  }).join("");
  view.rows = found.filter((r) => passFilter(r, view.filter));
  $("#dlRows").innerHTML = view.rows.length
    ? view.rows.map(rowHTML).join("")
    : `<p class="hint dl-empty">${esc(t("cong.dl.empty"))}</p>`;
  $("#openProfilesBtn").hidden = mode() !== "speakers";
  let ed = $("#dlRows .dl-edit");
  if (ed) {
    ed.focus();
    ed.select();
  }
  applyDegradedUI();
}

async function doRename(r, to) {
  to = String(to || "").trim();
  view.editing = null;
  if (!to || to === r.value) return renderListView();
  let st = store.st, s = S(), m = mode();
  let target = buildRows(st, s, m, sharedValues()).find((x) => normValue(x.value) === normValue(to) && normValue(x.value) !== normValue(r.value));
  if (r.tasks > 0 || target) {
    let key = target ? "cong.dl.confirm_merge" : "cong.dl.confirm_rename";
    let ok = await dialog.confirm(t(key, { from: r.value, to: target ? target.value : to, tasks: r.tasks, congresses: r.congresses }));
    if (!ok) return renderListView();
  }
  let res = renameValue(st, s, m, r.value, target ? target.value : to);
  commit(t("cong.dl.done_rename", { tasks: res.tasks }), res);
}

async function doDelete(r) {
  let s = S();
  let parts = [];
  if (r.tasks > 0) parts.push(t("cong.dl.confirm_delete_used", { value: r.value, tasks: r.tasks }));
  if (mode() === "speakers" && hasProfile(s, r.value)) parts.push(t("cong.dl.confirm_delete_profile", { value: r.value }));
  if (parts.length && !(await dialog.confirm(parts.join("\n\n"), { danger: true }))) return;
  commit(t("cong.dl.done_delete"), removeValue(s, mode(), r.value));
}

function doAdd(values) {
  values = values.filter(Boolean);
  if (!values.length) return;
  commit(t("cong.dl.done_add", { n: values.length }), addValues(S(), mode(), values));
}

/* «Добавить» берёт текст из поля поиска: одно поле и для поиска, и для
   нового значения — как в макете. */
export async function addFromSearch() {
  let v = $("#dlSearch").value.trim();
  if (!v) {
    $("#dlSearch").focus();
    return dialog.alert(t("cong.dl.add_hint"));
  }
  let exists = buildRows(store.st, S(), mode(), sharedValues()).find((r) => normValue(r.value) === normValue(v));
  if (exists && exists.kind !== "program") return dialog.alert(t("cong.dl.add_exists", { value: exists.value }));
  doAdd([v]);
}

/* «Собрать из программы» в виде списка — все значения «нет в списке» разом. */
export function collectIntoList() {
  doAdd(buildRows(store.st, S(), mode(), sharedValues()).filter((r) => r.kind === "program").map((r) => r.value));
}

export function bindListView() {
  $("#dlSearch").oninput = (e) => {
    view.q = e.target.value;
    view.editing = null;
    renderListView();
  };
  $("#dlSearch").onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addFromSearch();
    }
  };
  $("#dlAddBtn").onclick = addFromSearch;
  $("#dlUndoBtn").onclick = undoLast;
  $("#dlFilters").onclick = (e) => {
    let b = e.target.closest("[data-f]");
    if (!b) return;
    view.filter = b.dataset.f;
    view.editing = null;
    renderListView();
  };
  $("#dlRows").onclick = (e) => {
    let b = e.target.closest("[data-act]");
    if (!b || b.disabled) return;
    let r = view.rows[+b.dataset.i];
    if (!r) return;
    let act = b.dataset.act;
    if (act === "card") {
      openSpeakerCard(r.value);
    } else if (act === "rename") {
      view.editing = +b.dataset.i;
      renderListView();
    } else if (act === "cancel") {
      view.editing = null;
      renderListView();
    } else if (act === "apply") {
      doRename(r, $("#dlRows .dl-edit").value);
    } else if (act === "add") {
      doAdd([r.value]);
    } else if (act === "delete") {
      doDelete(r);
    }
  };
  $("#dlRows").onkeydown = (e) => {
    if (!e.target.classList.contains("dl-edit")) return;
    if (e.key === "Enter") {
      e.preventDefault();
      doRename(view.rows[view.editing], e.target.value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      view.editing = null;
      renderListView();
    }
  };
}

