# Конгрессы — локальные правила

Читать вместе с корневым `AGENTS.md`.

## Устройство

15 ES-модулей, точка входа `js/main.js`. Словарь `i18n/dict.js` — 112 КБ,
читать только `grep` по ключу.

## Особенности модуля

- **Версия — `service-worker.js`, `APP_VERSION`.** Файл называется
  `service-worker.js`, а не `sw.js` (как у трёх других модулей).
- Cache-first: правка `shared/*` требует патч-бампа.
- **Формат кода (4.56.6, аудит 09 Ф5 п.4):** операторы и тела блоков — по
  строкам; длинными остаются только HTML-шаблоны и таблицы данных. Шапка
  «Auto-generated module» историческая — файлы правятся руками. Текстовая
  проверка по коду модуля сверяет `compactJs(src)` (`scripts/lib/compact-js.mjs`),
  а не переносы и отступы.
- **Затенение `t()` — отдельный класс багов этого модуля.** Локальная
  переменная или импорт с тем же именем перекрывает функцию перевода, и строки
  молча остаются непереведёнными. Ловится `check-i18n-shadow.mjs`, разбор — в
  `docs/journal/i18n.md`.
- **CSS вставляется строкой** из `plan-fit.js` и `printing.js` — при правке
  переменных помнить, что `check-css-vars.mjs` видит и этот CSS.
- **Системных alert/confirm/prompt нет** (4.54.0, аудит 09 U5-А; храповик
  `check-native-dialogs.mjs` = 0). Обёртка — `dialog` в `js/dom.js`:
  `dialog.alert`, `await dialog.confirm(текст, { danger })` (без CWDialog —
  «нет»), `dialog.undo(текст, вернуть)`. Обратимое удаление (строка — `removeTask`,
  серия — `removeSeries`) — сразу и «Отменить»; полоса живёт в `body`, поэтому
  из открытого модального окна (`showModal`) «Отменить» не нажать — там только
  диалог (очистка списка, отвязка).
- `letterLanguage` — язык **письма**, не интерфейса. Путать нельзя. Метки
  «Язык писем: UK ▾» (`[data-doclang-chip]`, U4, 4.56.0) — `js/doclang-chip.js`,
  синхронизация через `CWDocLang.onChange`.
- `settings.language` собственный, к общему слою не приведён: «язык документа»
  здесь ещё не подключён.
- **Архив (A4):** `js/archive-logic.js` (чистая логика) + `js/archive-congress.js` (меню «В архив», баннер; A5 — «Убрать из Конгрессов» и восстановление по `#archive-restore=`, §13 схемы архива). Проверка — `scripts/check-archive-congress.mjs`.
- **Разделы (U2, 4.55.0):** `js/screens.js` — «Программа · Письма · Справочник ·
  Настройки» (`[data-screen]` в `.md-sidenav` и `.md-bottomnav`,
  `<section data-screen-panel>` в `<main>`). Раздел — вид, не данные. «Письма» —
  раздел (`renderLetters`), не окно. Список конгрессов стоит в `#mCongressMenu`
  разметкой; `js/mobile.js` переносит только поля и действия в лист на ≤680px.
- **Справочники (4.57.0):** `js/dir-logic.js` — чистая логика (счётчики, поиск
  без диакритики, `renameValue` по всем заданиям + профили, отмена снимком);
  `js/dir-list.js` — окно списком, своя полоса «Отменить» (из модального окна
  тост body не нажать). Значения общего справочника собраний — только чтение.
  Прогон — `scripts/live-congress-dirlist.mjs`.
- **Поле выбора (4.58.0):** `<input data-combo="speakers|groups|types|kinds">` +
  источники в `js/combo.js` поверх общего `shared/combobox.js` (`CWCombobox`,
  делегирование на document, список вставляется в открытый `<dialog>`).
  Выбор порождает `input` + `change`. Прогон — `scripts/live-congress-combo.mjs`.
- **Карточка докладчика (4.59.0):** `js/speaker-card.js`, `#speakerCardDialog` —
  контакты (`speakerProfiles`) + история заданий; открывается из списка
  докладчиков (`data-act="card"`). Прогон — `scripts/live-congress-speaker-card.mjs`.
- **Импорт из PDF (4.60.0):** `js/pdf-extract.js` (глифы + отпечаток контура,
  pdf.js с `disableFontFace`) → `js/pdf-program.js` (чистый разбор и
  автопроверки) → `js/pdf-import.js` (окно сверки `#pdfImportDialog`, замена
  программы). Кириллица WtCy* — **только по контуру** из `js/pdf-glyphs.js`
  (генерируется `scripts/build-congress-pdf-glyphs.mjs`, руками не править);
  код символа ключом быть не может. Разбор — `docs/journal/pdf-print.md`.
- **Поиск на jw.org (4.61.0):** `js/jw-search.js`, `#jwSearchDialog`; только
  районные (`CA-brpgm`, `CA-copgm`). Странице разрешён один внешний адрес —
  `b.jw-cdn.org` (список, только чтение; `PAGE_CONNECT` в
  `scripts/check-csp.mjs`). PDF с `cfp2.jw-cdn.org` CORS не отдаёт — только
  ссылка, скачанный файл идёт через «Выбрать файл».

