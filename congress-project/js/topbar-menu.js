// Фабрика выпадающих меню .md-menu модуля: «Печать», «⋮» конгресса,
// «Дублировать» в окне задания.
//
// Разметка и стили — общий компонент .md-menu (shared/style.css, раздел 5.2a).
// Здесь только поведение: открыть/закрыть, клик мимо, Esc, клавиатура.
//
// Своего меню инструментов в шапке больше нет (аудит 09, U2): справочники —
// раздел «Справочник», шаблон письма и данные — раздел «Настройки»
// (js/screens.js), а «⋮» шапки с версией модуля заводит shared/nav.js.

import { $ } from "./dom.js";

export function initMenu(triggerSel, panelSel) {
  const trigger = $(triggerSel);
  const panel = $(panelSel);
  if (!trigger || !panel) return;

  const items = () =>
    Array.from(panel.querySelectorAll(".md-menu__item")).filter(
      (el) => !el.hidden && el.offsetParent !== null
    );

  function open() {
    panel.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    const first = items()[0];
    if (first) first.focus();
  }

  function close(returnFocus) {
    if (panel.hidden) return;
    panel.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (returnFocus) trigger.focus();
  }

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    panel.hidden ? open() : close(false);
  });

  // Клик по пункту закрывает меню. Обработчик самого действия висит на
  // элементе отдельно (main.js) и отрабатывает до этого — порядок не важен,
  // потому что закрытие ничего не отменяет.
  panel.addEventListener("click", (e) => {
    const item = e.target.closest(".md-menu__item");
    if (!item) return;
    // Импорт — это <label> с невидимым <input type="file">. Закрывать меню
    // сразу нельзя: скрытие панели с display:none отменило бы клик по label
    // и файловый диалог не открылся бы. Даём браузеру дойти до input.
    if (item.tagName === "LABEL") {
      setTimeout(() => close(false), 0);
      return;
    }
    close(false);
  });

  // Клик мимо. Слушаем на document, но не мешаем clearSelectionIfOutside
  // из main.js: тот отдельно проверяет свои цели и на меню не реагирует.
  document.addEventListener("click", (e) => {
    if (panel.hidden) return;
    if (e.target.closest(".md-menu")) return;
    close(false);
  });

  document.addEventListener("keydown", (e) => {
    if (panel.hidden) return;
    if (e.key === "Escape") {
      e.stopPropagation();
      close(true);
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const list = items();
    if (!list.length) return;
    e.preventDefault();
    const i = list.indexOf(document.activeElement);
    const next =
      e.key === "ArrowDown"
        ? list[(i + 1) % list.length]
        : list[(i - 1 + list.length) % list.length];
    next.focus();
  });
}

