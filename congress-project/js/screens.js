// congress-project/js/screens.js
//
// Разделы модуля (аудит 09, U2): Программа · Письма · Справочник · Настройки.
//
// На широком экране — боковая панель (.md-sidenav), на телефоне — нижняя
// (.md-bottomnav): две панели с одинаковыми кнопками data-screen, какая из
// них видна, решает общий CSS (граница 900px). Раздел — <section
// data-screen-panel> внутри <main>; переключение только показывает и прячет
// разделы и не трогает данные.
//
// Раздел — состояние вида, а не данных: он не попадает ни в состояние, ни в
// резервную копию, после перезагрузки открывается «Программа». Поэтому
// переключение не блокируется и в режиме только чтения (js/degraded.js).
import { $$ } from "./dom.js";

const hooks = {};
let current = "program";

/* Раздел, которому нужна перерисовка при показе («Письма» — список писем
   текущего конгресса), регистрирует её здесь. Так этот файл ничего не знает
   о модели данных и не тянет за собой импорт прикладных модулей. */
export function onScreen(name, fn) { hooks[name] = fn; }

export function showScreen(name) {
  const panels = $$("[data-screen-panel]");
  if (!panels.some((p) => p.dataset.screenPanel === name)) name = "program";
  const changed = name !== current;
  current = name;
  panels.forEach((p) => { p.hidden = p.dataset.screenPanel !== name; });
  $$("[data-screen]").forEach((b) => {
    const on = b.dataset.screen === name;
    b.classList.toggle("active", on);
    if (on) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  /* Атрибут читает CSS: плавающая кнопка «Задание» и лист действий
     программы нужны только в разделе «Программа». */
  document.body.dataset.screen = name;
  hooks[name]?.();
  /* Новый раздел открывается сверху, а не на высоте прокрутки прежнего.
     scrollTop, а не window.scrollTo: jsdom гейта второе не умеет. */
  if (changed) (document.scrollingElement || document.documentElement).scrollTop = 0;
}

/* Перерисовка видимого раздела после render(): сменили конгресс в списке —
   «Письма» показывают письма уже нового. «Программу» рисует сам render(). */
export function refreshScreen() {
  if (current !== "program") hooks[current]?.();
}

export function initScreens() {
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-screen]");
    if (b) showScreen(b.dataset.screen);
  });
  showScreen(current);
}
