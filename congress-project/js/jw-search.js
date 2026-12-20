// Конгрессы — поиск PDF-программок районного конгресса на jw.org (этап 3).
// Только при наличии сети. Список берётся с b.jw-cdn.org (единственный адрес,
// разрешённый странице сверх общей политики — scripts/check-csp.mjs,
// PAGE_CONNECT); PDF открывается ссылкой, скачанный файл выбирается кнопкой и
// идёт в ту же сверку, что и «Выбрать файл».
import { $ } from "./dom.js";
import { t } from "./i18n.js";
import { docLang } from "./state.js";
import { esc } from "./utils.js";
import { openPdfImport } from "./pdf-import.js";
import { JW_SERIES, LETTER_OF, jwFinderUrl, jwQueryUrl, pickMainPdf, serviceYearCodes, yearLabel } from "./pdf-program.js";

const KIND_KEY = { "CA-brpgm": "cong.pdf.kind.ca-br", "CA-copgm": "cong.pdf.kind.ca-co" };
let seq = 0;

async function fetchJson(url, ms) {
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), ms) : 0;
  try {
    const res = await fetch(url, ctl ? { signal: ctl.signal } : undefined);
    if (res.status === 400 || res.status === 404) return null;   // такой публикации нет
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.json();
  } finally { if (timer) clearTimeout(timer); }
}

function finderLinks(L, codes) {
  return codes.flatMap(yy => JW_SERIES.map(s => `<li><a href="${esc(jwFinderUrl(s + yy, L))}" target="_blank" rel="noopener">${esc(t(KIND_KEY[s]))} · ${esc(yearLabel(yy))}</a></li>`)).join("");
}

async function search() {
  const my = ++seq;
  const lang = $("#jwLang").value, L = LETTER_OF[lang];
  const codes = serviceYearCodes(new Date());
  const status = $("#jwStatus"), list = $("#jwResults");
  list.innerHTML = "";
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    status.className = "issue warn";
    status.textContent = t("cong.jw.offline");
    return;
  }
  status.className = "issue";
  status.textContent = t("cong.jw.searching");
  const jobs = codes.flatMap(yy => JW_SERIES.map(s => ({ yy, s, pub: s + yy })));
  let failed = false;
  const found = await Promise.all(jobs.map(async j => {
    try { return { ...j, pdf: pickMainPdf(await fetchJson(jwQueryUrl(j.pub, L), 10000), j.pub, L) }; }
    catch (e) { failed = true; return { ...j, pdf: null }; }
  }));
  if (my !== seq) return;
  const hits = found.filter(x => x.pdf);
  if (failed && !hits.length) {
    status.className = "issue warn";
    status.innerHTML = esc(t("cong.jw.error")) + `<ul class="jw-finder">${finderLinks(L, codes)}</ul>`;
    return;
  }
  status.className = "issue";
  status.textContent = hits.length ? t("cong.jw.hint") : t("cong.jw.none");
  list.innerHTML = hits.map(x => `<div class="jw-row"><div class="jw-row__text"><b>${esc(t(KIND_KEY[x.s]))} · ${esc(yearLabel(x.yy))}</b><span>${esc(x.pdf.title)}</span><span class="jw-row__meta">${esc(x.pub)}-${esc(L)}${x.pdf.size ? " · " + esc(t("cong.jw.size", { n: Math.round(x.pdf.size / 1024) })) : ""}${x.pdf.date ? " · " + esc(x.pdf.date) : ""}</span></div><a class="md-btn md-btn-outlined jw-row__open" href="${esc(x.pdf.url)}" target="_blank" rel="noopener">${esc(t("cong.jw.open"))}</a></div>`).join("");
}

export function openJwSearch() {
  const lang = docLang();
  const sel = $("#jwLang");
  sel.value = [...sel.options].some(o => o.value === lang) ? lang : "ru";
  $("#jwSearchDialog").showModal();
  search();
}

export function initJwSearch() {
  if (!$("#jwSearchDialog")) return;
  $("#jwLang").onchange = search;
  $("#jwPickFileBtn").onclick = () => { $("#jwSearchDialog").close(); openPdfImport(); };
}
