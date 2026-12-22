/**
 * Документы — словарь модуля.
 *
 * ГРАНИЦА: здесь переводится только интерфейс. Тексты самих документов —
 * писем, памяток, обращений — живут в общем слое (`shared/templates/builtin.js`
 * и `CWDB.templates`) и к этому файлу отношения не имеют. Язык интерфейса и
 * язык документа независимы: секретарь может работать в польском интерфейсе и
 * править украинское письмо.
 *
 * ЯЗЫКИ. Все пять колонок заполнены носителями языка (17.08.2026). Раньше
 * uk/en/pl/de собирались функцией `blank()` из массива `KEYS` — заготовка под
 * перевод. Оба удалены вместе с заливкой: список ключей теперь существует
 * ровно в одном месте (блок `ru` ниже), а не в двух, которые расходились бы
 * молча.
 *
 * КАК ДОБАВЛЯТЬ КЛЮЧ: во все пять блоков, на одну и ту же позицию. Если для
 * нового языка текста пока нет, строку лучше не заводить вовсе, чем заводить
 * пустой: `CWI18n.t()` берёт русский запасной вариант (см. `lookup(key,
 * active) || lookup(key, FALLBACK)` в shared/i18n.js), и модуль честно
 * говорит по-русски вместо того, чтобы показывать ключи.
 *
 * Тексты редактора и названия переменных — в shared/i18n/doceditor.js.
 *
 * Название и описание модуля здесь отсутствуют намеренно: они лежат в
 * shared/i18n/common.js под ключами module.documents.title/desc — одно место
 * и для плитки хаба, и для шапки модуля.
 */
(function (global) {
  'use strict';

  if (!global.CWI18n) {
    console.error('documents/i18n/dict.js подключён раньше shared/i18n.js');
    return;
  }


  global.CWI18n.register({
    ru: {
      'doc.search_label': 'Поиск по названию и тексту',
      'doc.doclang_label': 'Язык документа по умолчанию',
      'doc.filters_label': 'Фильтр по модулю',
      'doc.filter_all': 'Все',
      'doc.archive_one_entity': 'Только эта запись',
      'doc.filter_custom': 'Изменённые',
      'doc.new_type_template': 'Шаблон для типа задания',
      'doc.new_type_prompt': 'Для какого типа задания? Например: Промова',
      'doc.new_type_exists': 'Для этого типа задания шаблон уже есть — открываю его.',
      'doc.name.congress_type_template': 'Письмо для типа задания: {type}',
      'doc.extra_pages': 'ещё {n} стр.',
      'doc.nothing_found': 'Ничего не найдено.',
      'doc.loading': 'Загружаем документы…',
      'doc.storage_failed': 'Не удалось открыть хранилище документов. Правки могут быть не видны — перезагрузите страницу.',
      'doc.status_template_deleted': 'шаблон удалён',
      'doc.screens_label': 'Раздел модуля',
      'doc.tab_library': 'Шаблоны',
      'doc.copied': 'скопировано',
    },

    uk: {
      'doc.search_label': 'Пошук за назвою та текстом',
      'doc.doclang_label': 'Мова документа за замовчуванням',
      'doc.filters_label': 'Фільтр по модулю',
      'doc.filter_all': 'Усі',
      'doc.archive_one_entity': 'Лише цей запис',
      'doc.filter_custom': 'Змінені',
      'doc.new_type_template': 'Шаблон для типу завдання',
      'doc.new_type_prompt': 'Для якого типу завдання? Наприклад: Промова',
      'doc.new_type_exists': 'Для цього типу завдання шаблон вже є — відкриваю його.',
      'doc.name.congress_type_template': 'Лист для типу завдання: {type}',
      'doc.extra_pages': 'ще {n} стор.',
      'doc.nothing_found': 'Нічого не знайдено.',
      'doc.loading': 'Завантажуємо документи…',
      'doc.storage_failed': 'Не вдалося відкрити сховище документів. Правки можуть бути не видимі — перезавантажте сторінку.',
      'doc.status_template_deleted': 'шаблон видалено',
      'doc.screens_label': 'Розділ модуля',
      'doc.tab_library': 'Шаблони',
      'doc.copied': 'скопійовано',
    },
    en: {
      'doc.search_label': 'Search by name and text',
      'doc.doclang_label': 'Default document language',
      'doc.filters_label': 'Filter by module',
      'doc.filter_all': 'All',
      'doc.archive_one_entity': 'This item only',
      'doc.filter_custom': 'Modified',
      'doc.new_type_template': 'Template for task type',
      'doc.new_type_prompt': 'For what type of task? For example: Speech',
      'doc.new_type_exists': 'There\'s already a template for this type of task — I\'m opening it.',
      'doc.name.congress_type_template': 'Email for task type: {type}',
      'doc.extra_pages': 'more {n} pages',
      'doc.nothing_found': 'Nothing found.',
      'doc.loading': 'Uploading documents…',
      'doc.storage_failed': 'Failed to open the document storage. Edits may not be visible — reload the page.',
      'doc.status_template_deleted': 'template deleted',
      'doc.screens_label': 'Module section',
      'doc.tab_library': 'Templates',
      'doc.copied': 'copied',
    },
    pl: {
      'doc.search_label': 'Wyszukiwanie po nazwie i tekście',
      'doc.doclang_label': 'Domyślny język dokumentu',
      'doc.filters_label': 'Filtr według modułu',
      'doc.filter_all': 'Wszystko',
      'doc.archive_one_entity': 'Tylko ten element',
      'doc.filter_custom': 'Zmodyfikowane',
      'doc.new_type_template': 'Szablon dla typu zadania',
      'doc.new_type_prompt': 'Dla jakiego typu zadania? Na przykład: Przemowa',
      'doc.new_type_exists': 'Dla tego typu zadania szablon już istnieje — otwieram go.',
      'doc.name.congress_type_template': 'List dla typu zadania: {type}',
      'doc.extra_pages': 'i jeszcze {n} str.',
      'doc.nothing_found': 'Nic nie znaleziono.',
      'doc.loading': 'Ładujemy dokumenty…',
      'doc.storage_failed': 'Nie udało się otworzyć repozytorium dokumentów. Zmiany mogą być niewidoczne — odśwież stronę.',
      'doc.status_template_deleted': 'szablon usunięty',
      'doc.screens_label': 'Sekcja modułu',
      'doc.tab_library': 'Szablony',
      'doc.copied': 'skopiowano',
    },
    de: {
      'doc.search_label': 'Suche nach Name und Text',
      'doc.doclang_label': 'Standard-Dokumentsprache',
      'doc.filters_label': 'Modul-Filter',
      'doc.filter_all': 'Alle',
      'doc.archive_one_entity': 'Nur dieser Eintrag',
      'doc.filter_custom': 'Geändert',
      'doc.new_type_template': 'Vorlage für Aufgabentyp',
      'doc.new_type_prompt': 'Für welchen Aufgabentyp? Zum Beispiel: Rede',
      'doc.new_type_exists': 'Für diesen Aufgabentyp gibt es bereits eine Vorlage – ich öffne sie.',
      'doc.name.congress_type_template': 'Brief für Aufgabentyp: {type}',
      'doc.extra_pages': 'noch {n} Seiten',
      'doc.nothing_found': 'Nichts gefunden.',
      'doc.loading': 'Dokumente werden hochgeladen…',
      'doc.storage_failed': 'Dokumentspeicher konnte nicht geöffnet werden. Änderungen sind möglicherweise nicht sichtbar – bitte Seite neu laden.',
      'doc.status_template_deleted': 'Vorlage gelöscht',
      'doc.screens_label': 'Modulabschnitt',
      'doc.tab_library': 'Vorlagen',
      'doc.copied': 'kopiert',
    },
  });
})(typeof self !== 'undefined' ? self : this);
