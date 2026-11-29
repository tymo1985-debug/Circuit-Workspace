// congress-project/js/doclang-chip.js
//
// Метка «Язык писем: UK ▾» (аудит 09, U4) у программы, раздела «Письма»,
// предпросмотра письма и печати плана. Это язык БУМАГИ (CWDocLang), а не
// интерфейса: тот же выбор, что поле «Язык» в «Письмо — настройки и шаблон»,
// только под рукой там, где печатают. Значение не входит в состояние модуля и
// в резервную копию — оно живёт в shared/doclang.js.
//
// Все метки и поле настроек сводятся к одному значению через
// CWDocLang.onChange — в том числе когда язык сменили в другой вкладке.
import { $, $$, dialog } from "./dom.js";
import { docLang, store } from "./state.js";
import { renderComposer } from "./letters.js";
import { t } from "./i18n.js";

function previewOpen() { return !!$("#letterDialog")?.open; }

function sync() {
  const v = docLang();
  $$("[data-doclang-chip]").forEach((sel) => { if (sel.value !== v) sel.value = v; });
  const field = $("#letterLanguage");
  if (field && field.value !== v) field.value = v;
}

/* Открытый предпросмотр перерисовывается на новом языке. Разовая правка при
   этом теряется — спрашиваем, как при смене конгресса (selectTarget). */
async function change(sel) {
  const next = sel.value;
  if (next === docLang()) return;
  if (previewOpen() && store.previewEdited && !(await dialog.confirm(t("cong.doclang.discard_edit"), { danger: true }))) {
    sel.value = docLang();
    return;
  }
  if (previewOpen()) store.previewEdited = false;
  self.CWDocLang?.set(next);
}

export function initDocLangChips() {
  $$("[data-doclang-chip]").forEach((sel) => { sel.onchange = () => change(sel); });
  /* Правленое письмо из чужой вкладки не перерисовываем: правку не теряем,
     а на бумагу уйдёт то, что на экране (printLetter). */
  self.CWDocLang?.onChange(() => { sync(); if (previewOpen() && !store.previewEdited) renderComposer(); });
  sync();
}
