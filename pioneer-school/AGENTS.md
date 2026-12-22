# Школа пионеров — локальные правила

Читать вместе с корневым `AGENTS.md`.

## Где что лежит

| Файл | Размер | Как читать |
|---|---:|---|
| `js/app.js` | 11 КБ | маршруты, `Dlg`, `$`/`esc`, копия, запуск |
| `js/app/*.js` | 6–21 КБ | экраны, ниже карта |
| `i18n/dict.js` | 141 КБ | только `grep` по ключу |
| `../shared/fonts/noto-sans-pdf-*.js` | ~90 КБ | **не открывать** — base64 |

## Карта `js/app/*.js` (разрезка 1.35.1)

Классические сценарии с общей глобальной областью, подключены в `index.html`
до `js/app.js`; имя объявляется в одном файле (`check-pioneer-app-split.mjs`).
`documents` — архив выданных и композер писем · `dashboard` — этапы, обзор ·
`registration` — анкета, назначение, вкладка «Ответы», замены · `students` —
вкладки «Все пионеры / Рассылка / Ответы / Таблица» · `import-export` — импорт PDF, выгрузка · `dispatch` —
рассылка · `textbooks` — классы и учебники · `tasks` — задания · `schedule` —
расписание и «сейчас» · `afterschool` — после школы, язык жестов · `schools` —
школы, архив, корзина, `RO_ALLOW` · `pioneer-card` — карточка пионера.
Новый экран — новый файл в `js/app/`, в `index.html` и `sw.js`.

## Особенности модуля

- **Версия — только в `shared/version.js`** (`CW_MODULES`): `js/app.js` и `sw.js`
  читают `APP_VERSION` оттуда, своих чисел у них нет.
- Вопросы и сообщения — только через `Dlg` (`js/app.js`, общий `shared/dialog.js`);
  системные alert/confirm/prompt запрещены храповиком `check-native-dialogs.mjs`.
- Cache-first: правка `shared/*` требует патч-бампа.
- Шрифт PDF — субсет Noto Sans (общий для всех модулей, Ф6), 900 глифов,
  пересобирается `scripts/build-pdf-font-subset.mjs`. **Урезанный шрифт молча
  обрезает строку** на символе вне субсета — см. `docs/journal/traps.md`.
- Интерактивные PDF-формы с кириллицей — только через pdf-lib, не jsPDF.
- «Язык документа» (`shared/doclang.js`) подключён целиком с v1.9.0.
- Структура анкеты описана **один раз** — `js/modules/registrationSchema.js`:
  из неё строятся онлайн-форма, интерактивный PDF и (с 1.25.1) печатный бланк.
  Координаты бланка — подсказки `pdf` у полей; новое поле без подсказок ляжет
  на бумагу само. Проверка — `scripts/check-pioneer-blank.mjs`.

## Школы года (Ф1, 14.11.2026) — инварианты

- Каждая запись принадлежит школе: ключ `<schoolId>|<id>` + поле `schoolId`.
  Модули зовут `DB.*` с короткими id — префикс добавляет и снимает `js/db.js`.
  **Не писать в IndexedDB мимо `DB`**, не строить ключи с `|` вручную.
- Общее для всех школ — только `GLOBAL_META` в `js/db.js` (реестр школ,
  выбранная школа, `studentColumns`, `studentExportColumns`). Новый общий
  ключ — туда же, иначе он станет данными одной школы.
- Схема базы — версия 2; поднимать нельзя без сверки с потолком версии в
  `shared/backup.js`. Записи без префикса = старая копия → «Школа 1».
- Завершённая школа — только чтение (`PS_READONLY`). Кнопка, которая лишь
  читает (документ, печать, выгрузка), должна попасть в `RO_ALLOW` в `js/app/schools.js`.
- Модель пионера — поля вне столбцов (`origin`, `status`, `statusReason`,
  `gender`, `congregationId`, `relations`, `textbookLanguages`,
  `previousInvites`), описание — шапка `js/modules/students.js`. «Ждём ли
  пионера» — только `Students.isExpected()`. Связи меняются только через
  `Students.saveCard()` / `remove()` — они взаимные.
- Проверка — `scripts/check-pioneer-schools.mjs`; подробности —
  `docs/journal/db.md` (14.11.2026).

## Архив и корзина школ (27.11.2026) — инварианты

- Путь: завершена → в архиве (`archivedAt`) → в корзине (`trashedAt`,
  `Schools.TRASH_DAYS` = 30) → удалена навсегда. Правила и переходы — только
  `js/modules/schools.js` (`archive` / `unarchive` / `trash` /
  `restoreFromTrash` / `purge` / `purgeExpired`); в реестр руками не писать.
- `Schools.list()` — без корзины; полный реестр — `DB.schools()`. Школа в
  корзине не выбирается (`setCurrentSchool` — отказ, `DB.reconcile` выбирает
  рабочую или заводит новую).
- Физическое удаление — только `DB.purgeSchool` (одна транзакция, мимо
  `PS_READONLY`). `previousInvites` — снимок (номер, год), ссылкой не является:
  удаление старой школы его не ломает.
- Экран (Ф2): «Школы…» — рабочие школы списком, архив — `<details>`
  `#ps-school-archive` (строки — `schoolRow`); переключатель — архив группой.
- Удаление (Ф3): только из архива через окно с цифрами (`DB.countSchool`)
  и копией `DB.exportSchool` (`_kind: 'school'` — `importAll` её отклоняет);
  `Schools.purgeExpired()` — при старте в `initSchools`.
- Обезличивание (Ф4): только архивной, вручную, один раз — `Schools.anonymize`
  → `DB.anonymizeSchool` (одна транзакция, мимо `PS_READONLY`). Что стирается —
  только белый список `js/modules/anonymize.js`: новое личное поле пионера или
  анкеты стирается само; новое НЕличное поле, которое должно остаться, —
  добавить в `KEEP_*`. Реестр `anonymizedSchools` (GLOBAL_META + localStorage
  `pioneer-school:anonymizedSchools`) — повтор при открытии базы после
  восстановления старой копии (`reapplyAnonymization`).
- Снимки писем школы в `CWDocs` при обезличивании удаляются целиком
  (1.33.0) — `Letters.schoolSnapshots`: метка `data._school` (пишет
  `Letters.snapshotFor`), короткий id пионера школы в `ref.id`, у старых писем
  собраниям — имена пионеров до стирания (`Schools.pioneerIndex`). Порядок:
  снимки → стирание. Повтор при старте — `Schools.purgeAnonymizedLetters`
  (без имён).
- Удаление навсегда (вручную и по сроку корзины, аудит 09 Ф5, 29.11.2026) —
  тоже сначала снимки писем школы (`Schools.purge` → `purgeLetters` →
  `DB.purgeSchool`); окно называет их число. Сбой удаления писем — школа
  остаётся в корзине.
- Проверка — `check-pioneer-schools.mjs` §7–9.

## Формуляр (Ф2, 14.11.2026) — инварианты

- Ключи полей анкеты — контракт с IndexedDB, копиями и именами полей PDF
  (`<key>`, у групп галочек `<key>_<value>`). Генератор и разборщик PDF —
  в одном файле `js/export/pdfFormExport.js` (`generate` / `readFilled`).
- Языки учебника — массив `languages`; записи и анкеты v1 с одиночным
  `language` читать только через `RegistrationSchema.languagesOf()`.
- Анкета → карточка — только `Registration.applyToStudent()`: пустой ответ
  не стирает карточку, `attended`/`notAttended` не переписываются, слияние с
  существующим пионером — только по выбору пользователя.
- Проверка — `scripts/check-pioneer-form.mjs`.

## Рассылка (Ф3, 14.11.2026) — инварианты

- Состояние — meta-ключ `dispatch` школы: `{ [groupKey]: { sentAt, deadline,
  remindedAt } }`; группа — `congregationId` или `name:<название>`. Логика —
  только `js/modules/dispatch.js`.
- «Письмо отправлено» — только кнопкой (`Dispatch.markSent`); снятие отметки
  возвращает в «Приглашён» лишь `letterSent`. Пакет — только `isExpected()`.
- Тексты писем старейшинам — шаблоны общего слоя
  (`sys.school.congregation.letter` / `.reminder`), правятся в «Документах».
- Проверка — `scripts/check-pioneer-dispatch.mjs`.

## Обзор (Ф4, 15.11.2026) — инварианты

- Журнал — поле `history` записи пионера; пишет только `PioneerHistory.stamp`
  внутри `Students.save` / `saveCard` / `setClass` / `reinvite` (параметр
  `source`). Смены статуса из рассылки (`dispatch`) и формуляра (`form`) в
  журнал не идут — восстанавливаются из `dispatch` и `registrations`.
- Этапы и фильтры — чистые функции `js/modules/overview.js`; этап по данным
  (`checks` — все пройдены). «Задания» закрыты, когда заполнены все места (Ф6).
- Вариант B (05.12.2026): ручное закрытие этапа — поле реестра школы
  `stageManual { [key]: ISO }`, пишет только `Schools.setStageManual`
  (завершённая — отказ); `NO_MANUAL` (`report`) вручную не закрывается.
  Своё название — `title` реестра (`Schools.setTitle`), показ — только
  `Schools.label()`; номер и год остаются служебными (`serviceLabel`).
- Проверка — `scripts/check-pioneer-overview.mjs`.

## Классы и учебники (Ф5, 15.11.2026) — инварианты

- Класс — `{ id, name, teacherA, teacherB }` (+ контакты преподавателей с 1.36.0); логика — `js/modules/classes.js`.
  В классы — только подтвердившие; «Предложить» не трогает распределённых;
  связанные карточки держатся вместе. Запись класса пионера — только
  `Students.setClass` (журнал).
- Заказ — `Textbooks.compute()` (язык × формат, «+5» только к печатным,
  `order.stock` по строке, `order.basis`); суммы — в `requestedByStudents` /
  `alreadyInStock` / `orderQuantity` для PDF/CSV и старых копий.
- Раздел остаётся `#textbooks`. Проверка — `scripts/check-pioneer-classes.mjs`.

## Задания (Ф6, 15.11.2026) — инварианты

- Логика — `js/modules/tasks.js` (`PSTasks`), экран — раздел `#tasks`.
- Общее для всех школ (`GLOBAL_META`): `taskLibrary` (ровно 18, читать только
  через `PSTasks.library()`; поле `practical` 1–4 — из официальных писем, 1.36.0). У школы:
  meta `tasks` (`{ [classId]: { [no]: { people, teacher, day } } }`,
  `people[0]` — главный, `teacher: null` — «как в расписании»).
- Когда и у кого — только `PSTasks.resolve(task, slot, days)`: день и время —
  слот практического занятия задания; преподаватель — ручная правка → буква
  части урока. Имя преподавателя — из `teacherA/teacherB` класса.
- Наследие до Ф6a — `lessonTable`, `schoolPlanTemplate` (GLOBAL_META),
  `schoolPlan`, `slot.day`: в базе и копиях остаются, не читаются, не
  стираются. Ключи из `GLOBAL_META` не убирать — иначе старая копия разложит
  их по школам.
- Правило — одно на задание; нарушение — предупреждение, не запрет. Каждое
  задание — один раз в классе. «Распределить автоматически»
  (`PSTasks.propose`) не трогает заполненные места.
- Тексты библиотеки всегда текущие (снимков нет — решение Алекса).
- Проверка — `scripts/check-pioneer-tasks.mjs`.

## Письма-задания (1.36.0, 30.11.2026) — инварианты

- Официальные тексты — `js/modules/taskSource.js` (`PSTaskSource`: `META` —
  урок и практическое занятие, `LANGS.<язык>` — бланк и 18 текстов; новый
  язык — новый ключ, без кода). Решения Алекса — его шапка.
- Замена русских текстов библиотеки — только кнопкой (`taskLoadOfficial` →
  `PSTasks.applyOfficial`, чистая): меняет `texts.ru`, `lesson`,
  `practical`; другие языки, участники, правило — нет.
- Текст задания: `title`, `situation`, `description` + `kind`, `time`,
  `note` (`PSTasks.TEXT_FIELDS`). Разметка указаний: строка — абзац,
  «• » — пункт, `*…*` — курсив.
- Подпись — `slot.signer` (`'me'` / `'A'` / `'Б'`, null — `signerOf`:
  преподаватель урока → «Я»). Контакты — `teacherAEmail/Phone`,
  `teacherBEmail/Phone` класса (`PSClasses.CONTACT_KEYS`); обезличивание
  стирает их (`PSAnonymize.classRecord`).
- PDF — `js/export/taskLetterPdf.js` (`PSTaskLetter.build`), текстом,
  Noto Sans regular/bold/italic; один файл на задание; снимок в `CWDocs`
  (`school.task.letter`). Проверка — `scripts/check-pioneer-task-letters.mjs`.

## Расписание (Ф6a, 20.11.2026) — инварианты

- Шаблон — `js/modules/schedule.js` (`PSSchedule.TEMPLATE`, `TITLES`),
  перенос PSS-sched_U.docx. **Только чтение** (решение Алекса): уроки,
  порядок, названия, песни (только номер) в интерфейсе не правятся.
- Практические занятия: 5б, 9а, 12а, 14б — `practical` у слота. Повторения —
  метки (`review`); разделов «Практические занятия» и «Ежедневное
  повторение» нет с 1.26.0 (их хранилища в базе остаются).
- Своё время — meta `scheduleTimes` школы, только отличия
  (`normalizeTimes`), пусто — стандарт. Даты — от `Assignment.startDate`.
- Экран — `#schedule`; печать A4 альбом через `CWPrint.document`.
- Вид (1.32.0, 27.11.2026): режим выбирает только CSS — `@container pssch`
  (≥ 960 px — сетка 6 колонок, строки выровнены `subgrid`, число строк —
  `--sch-rows`; уже — вкладки `#sch-tabs`, день `schUi.day`, по умолчанию
  «сегодня»). Слоты дней выравниваются по порядковому номеру: перерывы в
  шаблоне должны стоять на одних позициях во всех днях.
- Материалы S-255 (`data/seed-lessons.json`) — внутри урока (`schMedia`);
  ключ «Проведено» прежний (`${number}${letter}`, хранилище `lessons`).
- «Сейчас» — только `PSSchedule.status(days, today, nowMin)` (чистая, местное
  время; граница урока — уже следующий слот). Экран лишь накладывает классы
  на готовую сетку (`schApplyNow`), таймер — `schLiveStart/Stop`, гасится в
  `showRoute`. Полоса без живой области: пересчёт не зачитывается вслух.
- Проверка — `scripts/check-pioneer-schedule.mjs`.

## После школы (Ф7, 15.11.2026) — инварианты

- Логика — `js/modules/afterSchool.js`, экран — `#afterschool`. Отметка
  присутствия — это статус пионера (`attended` / `notAttended` + причина),
  ставится только `AfterSchool.mark()` (журнал, source `attendance`).
- S-253 — живой расчёт `AfterSchool.report()` (решение Алекса): стр.1 —
  origin `branchList` и не «Был» (без ответа / без отметки — тоже, с
  предупреждением), стр.2 — «Был» и не `branchList`. Meta `afterSchool_s253`
  хранит только ручные строки (`notAttendedFromList` / `attendedNotOnList` —
  имена полей = контракт со старыми копиями), `hidden` и `submitted`.
- Проверка — `scripts/check-pioneer-after.mjs`.

## Ленивая догрузка библиотек (N-3, закрыт 31.08.2026) — инварианты

- Наборы `pdf`, `letter` (письма), `import`, `excel`, `form`, `tasksrc`, `taskletter` — `js/pdfstack.js` (`SETS`)
  поверх общего `shared/pdfstack.js`. Тяжёлым вендорам и сборщикам набора
  (`PdfExport`, `PdfImport`, `XlsxExport`, `PdfFormExport`) не место в
  разметке; каждая точка выдачи — после `ensure()`.
- Статика — `scripts/check-lazy-pdf.mjs` (`DEBT` пуст, только сокращать);
  живой прогон пяти трактов — `scripts/live-tracts.mjs` (вне гейта).
  Подробности — `docs/journal/pdf-print.md`.

## Ответы пионеров (вариант B, 02.12.2026) — инварианты

- Отдельного раздела «Регистрация учащихся» нет: это вкладка «Ответы» в
  «Учащихся»; `#registration` → `students` + `studentsTab = 'answers'`.
  Настройки анкеты (`registrationConfig`) — панель в «Рассылке».
- «Рассылка» — тоже вкладка (`#dispatch` → `studentsTab = 'dispatch'`):
  карточка собрания из `Dispatch.groups()`; «Ответили n из m →» ставит
  `answersFilter` (ярлык «Ответы» его снимает).
- Источник истины — карточка пионера. Любой ответ (PDF, ручной ввод,
  перенос) идёт только через `applyIncomingRegistration()` → совпадение по
  ФИО — вопрос, иначе новый с `originUnconfirmed: true` (временно
  `otherCongregation`); пометку снимает `saveCard` с `origin`.
- Регистрация без `convertedToStudentId` — «не разобрано», карточку
  молча не заводит. Живой прогон — `scripts/live-pioneer-answers.mjs`.
