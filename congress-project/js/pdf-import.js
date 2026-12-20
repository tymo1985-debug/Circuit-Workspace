// Конгрессы — импорт программы из PDF-программки jw.org (этап 1, офлайн).
// Файл → pdf.js (догружается по требованию) → js/pdf-extract.js → разбор
// js/pdf-program.js → окно сверки (строки PDF ↔ распознанная программа +
// автопроверки) → импорт в текущий конгресс. Программа уже есть — только
// «заменить целиком» с подтверждением; назначения докладчиков переносятся
// на совпавшие пункты, автокопия до замены и «Отменить».
import { $, dialog } from "./dom.js";
import { t } from "./i18n.js";
import { render } from "./render.js";
import { A, S, addList, cleanupLinks, makeBackup, row, save, store } from "./state.js";
import { esc, isSection } from "./utils.js";
import { extractPdf } from "./pdf-extract.js";
import { parseProgram, resolveType } from "./pdf-program.js";

const STACK = {
  tag: "Конгрессы/PDF",
  SETS: { import: ["../shared/vendor/pdf.min.js"] },
  onReady() {
    if (self.pdfjsLib) self.pdfjsLib.GlobalWorkerOptions.workerSrc = "../shared/vendor/pdf.worker.min.js";
  },
};
let parsed = null, fileName = "";

const CLASS_TYPE = { music: "music", songPrayer: "songPrayer", songAnn: "songAnn", song: "item", series: "series", talk: "talk" };

/* Разобранная программа → строки таблицы конгресса (row() модуля). */
export function buildRows(p, directory) {
  const rows = [];
  for (const it of p.items) {
    if (it.kind === "section") {
      rows.push(row({ title: it.title, type: resolveType("section", directory), section: true, recordingMedia: "", recordingKind: "" }));
      continue;
    }
    const type = resolveType(CLASS_TYPE[it.cls] || "item", directory);
    if (it.cls === "music") {
      rows.push(row({ time: it.time, title: it.title, type, duration: it.duration }));
      continue;
    }
    const talk = it.cls === "talk" || it.cls === "series";
    rows.push(row({ time: it.time, title: it.title, type, duration: it.duration, participants: [{ name: "", congregation: "" }], recordingKind: talk ? "промову" : "інтерв’ю" }));
    for (const s of it.subs) rows.push(row({ title: s.title, type: resolveType("talk", directory), participants: [{ name: "", congregation: "" }], recordingKind: "промову" }));
  }
  return rows;
}

/* Назначения прежней программы → совпавшие пункты новой: по времени, затем
   по теме. Возвращает { kept, lost[] }; переносятся только назначенные. */
const ASSIGN_FIELDS = ["participants", "status", "confirmed", "rehearsal", "notes", "letterSent", "letterSentDate", "letterTemplateId"];
const norm = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export function carryAssignments(oldTasks, rows) {
  const used = new Set();
  let kept = 0;
  const lost = [];
  for (const o of oldTasks || []) {
    if (isSection(o)) continue;
    if (!(o.participants || []).some(p => p && String(p.name || "").trim())) continue;
    let hit = o.time ? rows.find(r => !used.has(r) && !r.section && r.time && r.time === o.time) : null;
    if (!hit) hit = rows.find(r => !used.has(r) && !r.section && norm(r.title) && norm(r.title) === norm(o.title));
    if (!hit) { lost.push(o); continue; }
    used.add(hit);
    for (const f of ASSIGN_FIELDS) if (o[f] !== undefined) hit[f] = JSON.parse(JSON.stringify(o[f]));
    kept++;
  }
  return { kept, lost };
}

export function openPdfImport() {
  if (!A()) { dialog.alert(t("cong.pdf.no_congress")); return; }
  const inp = $("#pdfImportInput");
  inp.value = "";
  inp.click();
}

async function readFile(file) {
  fileName = file.name || "";
  const ok = self.CWPdfStack && await self.CWPdfStack.ensure(STACK, "import");
  if (!ok || !self.pdfjsLib) { dialog.alert(t("cong.pdf.err_stack")); return; }
  try {
    const doc = await extractPdf(self.pdfjsLib, await file.arrayBuffer());
    parsed = parseProgram(doc);
  } catch (e) {
    console.error("Конгрессы: PDF не разобран", e);
    dialog.alert(t("cong.pdf.err_read"));
    return;
  }
  renderReview();
  $("#pdfImportDialog").showModal();
}

const STATUS_CLASS = { unknown: "err", skipped: "muted", info: "muted", code: "muted" };
function lineHTML(L) {
  const st = L.status;
  return `<div class="pdfimp-line pdfimp-line--${STATUS_CLASS[st] || "ok"}"><span class="pdfimp-tag">${esc(t("cong.pdf.st." + st))}</span><span class="pdfimp-text">${esc(L.text)}</span></div>`;
}
function itemHTML(it) {
  if (it.kind === "section") return `<div class="pdfimp-rec pdfimp-rec--section">${esc(it.title)}</div>`;
  const type = resolveType(CLASS_TYPE[it.cls] || "item", S().assignmentTypes);
  const subs = it.subs.map(s => `<li${s.unknown ? ' class="pdfimp-bad"' : ""}>${esc(s.title)}</li>`).join("");
  const bits = [type];
  if (it.duration) bits.push(t("cong.pdf.min", { n: it.duration }));
  if (it.songs.length) bits.push(t("cong.pdf.songs", { list: it.songs.join(", ") }));
  return `<div class="pdfimp-rec${it.unknown ? " pdfimp-bad" : ""}"><b class="pdfimp-time">${esc(it.time)}</b> <span>${esc(it.title)}</span><div class="pdfimp-meta">${esc(bits.join(" · "))}</div>${subs ? `<ul>${subs}</ul>` : ""}</div>`;
}

function renderReview() {
  const p = parsed, m = p.meta, c = A();
  const code = m.code;
  const facts = [
    [t("cong.pdf.f.file"), fileName],
    [t("cong.pdf.f.code"), code ? code.code : "—"],
    [t("cong.pdf.f.kind"), code && code.kind ? t("cong.pdf.kind." + code.kind) : "—"],
    [t("cong.pdf.f.lang"), m.lang ? m.lang.toUpperCase() : "—"],
    [t("cong.pdf.f.year"), m.year || "—"],
    [t("cong.pdf.f.theme"), m.theme || "—"],
    [t("cong.pdf.f.verse"), m.verse || "—"],
  ];
  $("#pdfImportFacts").innerHTML = facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
  const errs = p.checks.filter(x => x.level === "err");
  $("#pdfImportChecks").innerHTML = p.checks.length
    ? p.checks.map(x => `<div class="issue ${x.level}">${esc(t(x.key, x.params))}</div>`).join("")
    : `<div class="issue">${esc(t("cong.pdf.chk.ok"))}</div>`;
  // Сверка: обложка, затем каждый пункт — его строки PDF слева, результат
  // справа. Подряд идущие строки обложки одного статуса (тема) — одной группой.
  const groups = [];
  let g = null;
  for (const L of p.lines) {
    if (L.status === "skipped" || L.status === "code") continue;
    const key = L.ref != null ? "i" + L.ref : "s" + L.status;
    if (!g || g.key !== key) { g = { key, ref: L.ref, lines: [] }; groups.push(g); }
    g.lines.push(L);
  }
  const rowsHTML = groups.map(gr => {
    const it = gr.ref != null ? p.items[gr.ref] : null;
    let right = "";
    if (it) right = itemHTML(it);
    else if (gr.lines[0].status === "theme") right = `<div class="pdfimp-rec">${esc(t("cong.pdf.f.theme"))}: ${esc(m.theme)}</div>`;
    else if (gr.lines[0].status === "verse") right = `<div class="pdfimp-rec">${esc(t("cong.pdf.f.verse"))}: ${esc(m.verse)}</div>`;
    else if (gr.lines[0].status === "unknown") right = `<div class="pdfimp-rec pdfimp-bad">${esc(t("cong.pdf.st.unknown"))}</div>`;
    else right = `<div class="pdfimp-rec pdfimp-muted">${esc(t("cong.pdf.not_imported"))}</div>`;
    return `<div class="pdfimp-pair"><div class="pdfimp-src">${gr.lines.map(lineHTML).join("")}</div><div class="pdfimp-dst">${right}</div></div>`;
  });
  $("#pdfImportReview").innerHTML = rowsHTML.join("");
  const skipped = p.lines.filter(L => L.status === "skipped" || L.status === "code");
  $("#pdfImportSkipped").hidden = !skipped.length;
  $("#pdfImportSkippedList").innerHTML = skipped.map(lineHTML).join("");
  const replace = !!(c && (c.tasks || []).length);
  $("#pdfImportApplyBtn").textContent = t(replace ? "cong.pdf.btn_replace" : "cong.pdf.btn_import");
  $("#pdfImportApplyBtn").classList.toggle("danger", replace || errs.length > 0);
}

async function applyImport() {
  const c = A();
  if (!c || !parsed) return;
  const errs = parsed.checks.filter(x => x.level === "err").length;
  if (errs && !await dialog.confirm(t("cong.pdf.confirm_errors", { n: errs }), { danger: true })) return;
  const directory = S().assignmentTypes;
  const rows = buildRows(parsed, directory);
  const old = { tasks: c.tasks || [], theme: c.theme || "", themeVerse: c.themeVerse || "" };
  const fresh = JSON.parse(JSON.stringify(old.tasks));
  const carry = carryAssignments(fresh, rows);
  if (old.tasks.length) {
    let msg = t("cong.pdf.confirm_replace", { n: old.tasks.length, m: rows.length, kept: carry.kept });
    if (carry.lost.length) msg += "\n\n" + t("cong.pdf.confirm_lost", { n: carry.lost.length, list: carry.lost.map(o => (o.time ? o.time + " " : "") + (o.title || "") + " — " + (o.participants || []).map(x => x.name).filter(Boolean).join(", ")).join("\n") });
    if (!await dialog.confirm(msg, { danger: true })) return;
    await makeBackup("cong.pdf.backup_label");
  }
  const cid = c.id;
  // Связки серии: cleanupLinks() снимет linkId у партнёров в других
  // конгрессах — запоминаем их, чтобы «Отменить» вернуло связки целиком.
  const lids = new Set(old.tasks.map(x => x.linkId).filter(Boolean));
  const partners = [];
  (store.st.congresses || []).forEach(k => (k.tasks || []).forEach(x => { if (x.linkId && lids.has(x.linkId)) partners.push([k.id, x.id, x.linkId]); }));
  c.tasks = rows;
  if (parsed.meta.theme) c.theme = parsed.meta.theme;
  if (parsed.meta.verse) c.themeVerse = parsed.meta.verse;
  addList("assignmentTypes", rows.map(r => r.type));
  cleanupLinks();
  store.sel = rows[0] ? rows[0].id : null;
  save();
  render();
  $("#pdfImportDialog").close();
  parsed = null;
  dialog.undo(t("cong.pdf.done", { n: rows.length }), () => {
    const cc = (store.st.congresses || []).find(x => x.id === cid);
    if (!cc) { dialog.alert(t("cong.undo.failed")); return; }
    cc.tasks = old.tasks;
    cc.theme = old.theme;
    if (old.themeVerse) cc.themeVerse = old.themeVerse; else delete cc.themeVerse;
    partners.forEach(([k, id, lid]) => {
      const x = (store.st.congresses || []).find(y => y.id === k)?.tasks?.find(y => y.id === id);
      if (x) x.linkId = lid;
    });
    cleanupLinks();
    save();
    render();
  });
}

export function initPdfImport() {
  const btn = $("#importPdfFileBtn"), inp = $("#pdfImportInput");
  if (!btn || !inp) return;
  btn.onclick = openPdfImport;
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (f) readFile(f); };
  $("#pdfImportApplyBtn").onclick = applyImport;
}
