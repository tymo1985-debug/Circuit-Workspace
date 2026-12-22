
// Service Year Planner v9.6.0 color names for meetings
(function () {
  'use strict';

  // Inline favicon fallback: prevents /favicon.ico 404 when index.html has no icon.
  if (!document.querySelector('link[rel~="icon"]')) {
    const favicon = document.createElement('link');
    favicon.rel = 'icon';
    favicon.href = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 64 64%22%3E%3Crect width=%2264%22 height=%2264%22 rx=%2214%22 fill=%22%231f7a45%22/%3E%3Ctext x=%2232%22 y=%2242%22 text-anchor=%22middle%22 font-size=%2234%22%3E%F0%9F%93%86%3C/text%3E%3C/svg%3E';
    document.head.appendChild(favicon);
  }

  // Словарь модуля вынесен в i18n/dict.js и живёт в общем слое (префикс `cp.`).
  // Здесь он больше не хранится: раньше это были ~39 КБ внутри app.js, недоступные
  // ни хабу, ни другим модулям, и правились они вручную по индексам.

  // --- Merged from the standalone "Visit Planner / Формуляр посещения" project ---
  // Minimal i18n shim satisfying visit-pdf.js's contract: t(key), lang, WEEKDAYS, MEETING_TYPES, MEAL_DAY_KEYS.
  // Strings copied verbatim from that project's own ru dictionary so the generated PDF matches exactly.
  const VP_I18N_DICTS = {
    ru: {
      visitTypeMeeting: 'Собрание', visitTypeGroup: 'Группа', visitTypePregroup: 'Предгруппа',
      meetingTypeMidweek: 'Встреча середины недели', meetingTypeWeekend: 'Встреча выходного дня', meetingTypeElders: 'Встреча старейшин', meetingTypeWithElders: 'Встреча со старейшинами', meetingTypePioneers: 'Встреча с пионерами', meetingTypeOther: 'Другое',
      meetingTypeLabel: 'Тип встречи', dayLabel: 'День недели', timeLabel: 'Время', placeLabel: 'Место проведения',
      weekdayMon: 'Понедельник', weekdayTue: 'Вторник', weekdayWed: 'Среда', weekdayThu: 'Четверг', weekdayFri: 'Пятница', weekdaySat: 'Суббота', weekdaySun: 'Воскресенье',
      serviceTableTime: 'Время', serviceTablePlace: 'Место проведения встречи', serviceTablePartner: 'С кем (имя/тел.)', serviceTableKind: 'Вид служения',
      pastoralName: 'Имя', pastoralDay: 'День', pastoralTime: 'Время', pastoralReason: 'Причина пастырского посещения',
      mealDay: 'День', mealTime: 'Время', mealPlace: 'Место', mealHost: 'Кто принимает', mealPhone: 'Телефон', mealNote: 'Примечание',
      pdfPageForNamed: 'Формуляр: {name}', pdfPageOverseer: 'Формуляр районного надзирателя', pdfPageWife: 'Формуляр жены', partnerWife: 'жена', partnerHusband: 'муж', pdfVisitTypeLabel: 'Тип посещения:',
      pdfMeetingsSchedule: 'Расписание встреч', pdfServicePlan: 'План служения', pdfPastoralVisits: 'Пастырские посещения', pdfMeals: 'Обеды', pdfNotes: 'Дополнительные заметки',
      pdfManualLinesTitle: 'Для заметок вручную', pdfGeneratedOn: 'Документ сформирован',
    },
    uk: {
      visitTypeMeeting: 'Збори', visitTypeGroup: 'Група', visitTypePregroup: 'Передгрупа',
      meetingTypeMidweek: 'Зустріч серед тижня', meetingTypeWeekend: 'Зустріч на вихідних', meetingTypeElders: 'Зустріч старійшин', meetingTypeWithElders: 'Зустріч зі старійшинами', meetingTypePioneers: 'Зустріч з піонерами', meetingTypeOther: 'Інше',
      meetingTypeLabel: 'Тип зустрічі', dayLabel: 'День тижня', timeLabel: 'Час', placeLabel: 'Місце проведення',
      weekdayMon: 'Понеділок', weekdayTue: 'Вівторок', weekdayWed: 'Середа', weekdayThu: 'Четвер', weekdayFri: "П'ятниця", weekdaySat: 'Субота', weekdaySun: 'Неділя',
      serviceTableTime: 'Час', serviceTablePlace: 'Місце проведення зустрічі', serviceTablePartner: 'З ким (ім\u2019я/тел.)', serviceTableKind: 'Вид служіння',
      pastoralName: "Ім'я", pastoralDay: 'День', pastoralTime: 'Час', pastoralReason: 'Причина пастирського відвідування',
      mealDay: 'День', mealTime: 'Час', mealPlace: 'Місце', mealHost: 'Хто приймає', mealPhone: 'Телефон', mealNote: 'Примітка',
      pdfPageForNamed: 'Формуляр: {name}', pdfPageOverseer: 'Формуляр районного наглядача', pdfPageWife: 'Формуляр дружини', partnerWife: 'дружина', partnerHusband: 'чоловік', pdfVisitTypeLabel: 'Тип відвідування:',
      pdfMeetingsSchedule: 'Розклад зустрічей', pdfServicePlan: 'План служіння', pdfPastoralVisits: 'Пастирські відвідування', pdfMeals: 'Обіди', pdfNotes: 'Додаткові нотатки',
      pdfManualLinesTitle: 'Для нотаток вручну', pdfGeneratedOn: 'Документ сформовано',
    },
    en: {
      visitTypeMeeting: 'Congregation', visitTypeGroup: 'Group', visitTypePregroup: 'Pregroup',
      meetingTypeMidweek: 'Midweek meeting', meetingTypeWeekend: 'Weekend meeting', meetingTypeElders: "Elders' meeting", meetingTypeWithElders: 'Meeting with elders', meetingTypePioneers: 'Meeting with pioneers', meetingTypeOther: 'Other',
      meetingTypeLabel: 'Meeting type', dayLabel: 'Day of week', timeLabel: 'Time', placeLabel: 'Place',
      weekdayMon: 'Monday', weekdayTue: 'Tuesday', weekdayWed: 'Wednesday', weekdayThu: 'Thursday', weekdayFri: 'Friday', weekdaySat: 'Saturday', weekdaySun: 'Sunday',
      serviceTableTime: 'Time', serviceTablePlace: 'Meeting place', serviceTablePartner: 'With whom (name/phone)', serviceTableKind: 'Type of ministry',
      pastoralName: 'Name', pastoralDay: 'Day', pastoralTime: 'Time', pastoralReason: 'Reason for shepherding call',
      mealDay: 'Day', mealTime: 'Time', mealPlace: 'Place', mealHost: 'Host', mealPhone: 'Phone', mealNote: 'Note',
      pdfPageForNamed: 'Form: {name}', pdfPageOverseer: "Circuit overseer's form", pdfPageWife: "Wife's form", partnerWife: 'wife', partnerHusband: 'husband', pdfVisitTypeLabel: 'Visit type:',
      pdfMeetingsSchedule: 'Meeting schedule', pdfServicePlan: 'Field service plan', pdfPastoralVisits: 'Shepherding calls', pdfMeals: 'Meals', pdfNotes: 'Additional notes',
      pdfManualLinesTitle: 'For handwritten notes', pdfGeneratedOn: 'Document generated on',
    },
    pl: {
      visitTypeMeeting: 'Zbór', visitTypeGroup: 'Grupa', visitTypePregroup: 'Pregrupa',
      meetingTypeMidweek: 'Zebranie w tygodniu', meetingTypeWeekend: 'Zebranie weekendowe', meetingTypeElders: 'Zebranie starszych', meetingTypeWithElders: 'Spotkanie ze starszymi', meetingTypePioneers: 'Spotkanie z pionierami', meetingTypeOther: 'Inne',
      meetingTypeLabel: 'Rodzaj spotkania', dayLabel: 'Dzień tygodnia', timeLabel: 'Godzina', placeLabel: 'Miejsce',
      weekdayMon: 'Poniedziałek', weekdayTue: 'Wtorek', weekdayWed: 'Środa', weekdayThu: 'Czwartek', weekdayFri: 'Piątek', weekdaySat: 'Sobota', weekdaySun: 'Niedziela',
      serviceTableTime: 'Godzina', serviceTablePlace: 'Miejsce spotkania', serviceTablePartner: 'Z kim (imi\u0119/tel.)', serviceTableKind: 'Rodzaj słu\u017cby',
      pastoralName: 'Imię', pastoralDay: 'Dzień', pastoralTime: 'Godzina', pastoralReason: 'Powód odwiedzin pasterskich',
      mealDay: 'Dzień', mealTime: 'Godzina', mealPlace: 'Miejsce', mealHost: 'Kto przyjmuje', mealPhone: 'Telefon', mealNote: 'Uwaga',
      pdfPageForNamed: 'Formularz: {name}', pdfPageOverseer: 'Formularz nadzorcy obwodu', pdfPageWife: 'Formularz żony', partnerWife: 'żona', partnerHusband: 'mąż', pdfVisitTypeLabel: 'Rodzaj odwiedzin:',
      pdfMeetingsSchedule: 'Harmonogram spotkań', pdfServicePlan: 'Plan służby', pdfPastoralVisits: 'Odwiedziny pasterskie', pdfMeals: 'Posiłki', pdfNotes: 'Dodatkowe uwagi',
      pdfManualLinesTitle: 'Na notatki odręczne', pdfGeneratedOn: 'Dokument utworzono',
    },
    de: {
      visitTypeMeeting: 'Versammlung', visitTypeGroup: 'Gruppe', visitTypePregroup: 'Vorgruppe',
      meetingTypeMidweek: 'Zusammenkunft unter der Woche', meetingTypeWeekend: 'Zusammenkunft am Wochenende', meetingTypeElders: 'Ältestensitzung', meetingTypeWithElders: 'Zusammenkunft mit den Ältesten', meetingTypePioneers: 'Zusammenkunft mit den Pionieren', meetingTypeOther: 'Sonstiges',
      meetingTypeLabel: 'Art der Zusammenkunft', dayLabel: 'Wochentag', timeLabel: 'Uhrzeit', placeLabel: 'Ort',
      weekdayMon: 'Montag', weekdayTue: 'Dienstag', weekdayWed: 'Mittwoch', weekdayThu: 'Donnerstag', weekdayFri: 'Freitag', weekdaySat: 'Samstag', weekdaySun: 'Sonntag',
      serviceTableTime: 'Uhrzeit', serviceTablePlace: 'Treffpunkt', serviceTablePartner: 'Mit wem (Name/Telefon)', serviceTableKind: 'Art des Dienstes',
      pastoralName: 'Name', pastoralDay: 'Tag', pastoralTime: 'Uhrzeit', pastoralReason: 'Grund für den Hirtenbesuch',
      mealDay: 'Tag', mealTime: 'Uhrzeit', mealPlace: 'Ort', mealHost: 'Gastgeber', mealPhone: 'Telefon', mealNote: 'Anmerkung',
      pdfPageForNamed: 'Formular: {name}', pdfPageOverseer: 'Formular Kreisaufseher', pdfPageWife: 'Formular Ehefrau', partnerWife: 'Ehefrau', partnerHusband: 'Ehemann', pdfVisitTypeLabel: 'Art des Besuchs:',
      pdfMeetingsSchedule: 'Plan der Zusammenkünfte', pdfServicePlan: 'Predigtdienstplan', pdfPastoralVisits: 'Hirtenbesuche', pdfMeals: 'Mahlzeiten', pdfNotes: 'Zusätzliche Notizen',
      pdfManualLinesTitle: 'Für handschriftliche Notizen', pdfGeneratedOn: 'Dokument erstellt am',
    },
  };
  function buildVpI18n(lang) {
    const safeLang = VP_I18N_DICTS[lang] ? lang : 'ru';
    return {
      lang: safeLang,
      WEEKDAYS: ['weekdayMon','weekdayTue','weekdayWed','weekdayThu','weekdayFri','weekdaySat','weekdaySun'],
      MEETING_TYPES: ['meetingTypeMidweek','meetingTypeWeekend','meetingTypeElders','meetingTypeWithElders','meetingTypePioneers','meetingTypeOther'],
      MEAL_DAY_KEYS: ['weekdayWed','weekdayThu','weekdayFri','weekdaySat','weekdaySun'],
      dict: VP_I18N_DICTS[safeLang],
      t(key) {
        /* Имена на двух страницах формуляра и напарник в пятницу утром берутся из
           настроек отправителя (решение Алекса 21.10.2026): в коде имён больше нет.
           Пусто — нейтральные «Формуляр районного надзирателя» / «Формуляр жены». */
        const st = (typeof App !== 'undefined' && App.state && App.state.app && App.state.app.settings) || {};
        /* С 23.10.2026: пустое имя районного = имя отправителя (общий слой). */
        let senderName = '';
        try { senderName = (typeof App !== 'undefined' && App.shared && typeof App.shared.sender === 'function') ? String(App.shared.sender().name || '') : ''; } catch (e) { senderName = ''; }
        /* С 23.10.2026 (фаза 4): имена — из профиля хаба (App.shared.profile()). */
        let prof = { overseerName: st.formNameOverseer, wifeName: st.formNameWife };
        try { if (typeof App !== 'undefined' && App.shared && typeof App.shared.profile === 'function') prof = App.shared.profile(); } catch (e) { /* профиль недоступен — прежние настройки */ }
        const a = String(prof.overseerName || '').trim() || senderName.trim(), b = String(prof.wifeName || '').trim();
        const named = (n) => (this.dict.pdfPageForNamed || '{name}').replace('{name}', n);
        if (key === 'pdfPageForAlex') return a ? named(a) : this.dict.pdfPageOverseer;
        if (key === 'pdfPageForLydia') return b ? named(b) : this.dict.pdfPageWife;
        if (key === 'partnerNameAlex') return a || this.dict.partnerHusband;
        if (key === 'partnerNameLydia') return b || this.dict.partnerWife;
        return this.dict[key] || key;
      },
    };
  }
  const VP_LANG_NAMES = { ru: 'Русский', uk: 'Українська', en: 'English', pl: 'Polski', de: 'Deutsch' };

  /* Системные тексты писем живут в общем слое — shared/templates/builtin.js.
     Здесь остались только чтения: второго экземпляра текста в модуле нет, и
     правка формулировки делается в одном месте, а не в двух.

     `vpEscapeForHtml` оставлен: им пользуется не только шаблон.

     28.08.2026 переведён на общий слой. Это была САМАЯ СЛАБАЯ из семи
     редакций — только `& < >`, без кавычек и апострофа, то есть значение,
     подставленное в атрибут, разрывало его целиком. Нашлась она не глазами,
     а проверкой check-escape.mjs при первом же прогоне. */
  function vpEscapeForHtml(s) { return self.CWEscape.html(s); }
  function builtinDoc(kind, suffix) {
    const type = { Congregation: 'congregation', Group: 'group', Pregroup: 'pregroup' }[suffix] || 'congregation';
    const list = self.CW_BUILTIN_TEMPLATES || [];
    return list.find((t) => t.id === 'sys.visit.' + type + '.' + kind) || null;
  }
  function builtinBody(kind, suffix) {
    const tpl = builtinDoc(kind, suffix);
    if (!tpl) return '';
    const tr = tpl.translations || {};
    const first = Object.keys(tr).map((k) => tr[k]).find((x) => x && x.body);
    return first ? first.body : '';
  }
  const DEFAULT_LETTER_TEMPLATE_HTML = builtinBody('letter', 'Congregation');
  const DEFAULT_EMAIL_BODY_TEMPLATES = {
    Congregation: builtinBody('email', 'Congregation'),
    Group: builtinBody('email', 'Group'),
    Pregroup: builtinBody('email', 'Pregroup'),
  };
  const DEFAULT_LETTER_SALUTATIONS = {
    Congregation: builtinBody('salutation', 'Congregation'),
    Group: builtinBody('salutation', 'Group'),
    Pregroup: builtinBody('salutation', 'Pregroup'),
  };
  /** Страницы письма по умолчанию (памятка координатору). */
  function builtinPages(suffix) {
    const tpl = builtinDoc('letter', suffix);
    return tpl && Array.isArray(tpl.pages) ? JSON.parse(JSON.stringify(tpl.pages)) : [];
  }

  /* Языки, на которых можно отправить письмо визита, и локали для дат. */
  const EMAIL_LANGS = ['uk', 'ru', 'de', 'pl', 'en'];
  const DOC_LOCALES = { uk: 'uk-UA', ru: 'ru-RU', de: 'de-DE', pl: 'pl-PL', en: 'en-GB' };
  const LETTER_SUBJECT_PARTS = {
    ru: { prefix: 'Посещение районного надзирателя', type: { Congregation: 'собрания', Group: 'группы', Pregroup: 'предгруппы' }, from: 'с', to: 'по' },
    uk: { prefix: 'Візит районного наглядача', type: { Congregation: 'збору', Group: 'групи', Pregroup: 'передгрупи' }, from: 'з', to: 'по' },
    en: { prefix: 'Circuit overseer visit to', type: { Congregation: 'congregation', Group: 'group', Pregroup: 'pregroup' }, from: 'from', to: 'to' },
    pl: { prefix: 'Wizyta nadzorcy obwodu w', type: { Congregation: 'zborze', Group: 'grupie', Pregroup: 'przedgrupie' }, from: 'od', to: 'do' },
    de: { prefix: 'Besuch des Kreisaufsehers in', type: { Congregation: 'der Versammlung', Group: 'der Gruppe', Pregroup: 'der Vorgruppe' }, from: 'vom', to: 'bis' },
  };

  const App = {
    config: {
      // Single source of truth for the displayed/stored app version — bump this on
      // every meaningful update so the version badge always reflects what's actually live.
      /* Из единого источника — shared/version.js подключён строкой 355,
         то есть до app.js (он с defer). Литерал здесь был последним местом,
         где версия модуля дублировалась вне реестра. */
      version: (self.CW_MODULES && self.CW_MODULES['circuit-planner']
        ? self.CW_MODULES['circuit-planner'].version
        : ''),
      // NOTE: do NOT change this to match the app version — it is the localStorage key.
      // Changing it will make existing users lose all their saved data on next load.
      storageKey: 'service-year-planner-v9-4-2',
      historyKey: 'service-year-planner-v9-4-2-history',
      snapshotIntervalMs: 5 * 60 * 1000, // at most one checkpoint every 5 minutes
      maxSnapshots: 15,
      twoMonthBreakpoint: 1700, // viewport width at which month view shows two months side by side
      /* Начало служебного года. Источник истины — `shared/serviceyear.js`;
         число 8 здесь только запасное значение на случай, когда общий слой
         не подключён. Читается один раз при построении App.config, поэтому
         serviceyear.js обязан грузиться раньше app.js (см. index.html).
         Само поле оставлено под прежним именем: семь мест внутри модуля
         считают месяцы напрямую от него, и трогать их не потребовалось. */
      serviceYearStartMonth: (typeof self !== 'undefined' && self.CWServiceYear) ? self.CWServiceYear.START_MONTH : 8,
      navItems: [
        // Линейные SVG вместо эмодзи (визуальный аудит 24.10.2026, Ф3):
        // эмодзи на каждой системе рисуются своим художником и спорят с палитрой.
        // «Обзор» — только на ширине ≤900 px (экран телефона, вариант B 02.11.2026);
        // на широком экране обзор живёт в правой колонке календаря (ui/overview.js).
        { id: 'overview', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="8" height="10" rx="1.5"/><rect x="13" y="3" width="8" height="6" rx="1.5"/><rect x="13" y="11" width="8" height="10" rx="1.5"/><rect x="3" y="15" width="8" height="6" rx="1.5"/></svg>', tKey: 'nav_overview' },
        { id: 'calendar', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>', tKey: 'nav_calendar' },
        { id: 'events', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V10l7-5 7 5v11"/><path d="M10 21v-5h4v5"/></svg>', tKey: 'nav_events' },
        { id: 'route', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H16"/></svg>', tKey: 'nav_route' },
        { id: 'settings', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>', tKey: 'nav_settings' }
      ],
      layoutPresets: [
        { value: 'classic', labelKey: 'layout_classic' }, { value: 'compact', labelKey: 'layout_compact' }, { value: 'spacious', labelKey: 'layout_spacious' }
      ],
      monthNames: {
        ru: ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],
        en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
        uk: ['Січень','Лютий','Березень','Квітень','Травень','Червень','Липень','Серпень','Вересень','Жовтень','Листопад','Грудень'],
        pl: ['Styczeń','Luty','Marzec','Kwiecień','Maj','Czerwiec','Lipiec','Sierpień','Wrzesień','Październik','Listopad','Grudzień']
      },
      dayNames: {
        ru: ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'], en: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], uk: ['Пн','Вт','Ср','Чт','Пт','Сб','Нд'], pl: ['Pn','Wt','Śr','Cz','Pt','Sb','Nd']
      },
      priorities: { normal: 'priority_normal', important: 'priority_important', critical: 'priority_critical' }
    },

    els: {},
    state: {
      app: null,
      selectedScreen: 'calendar',
      selectedYear: new Date().getMonth() >= 8 ? new Date().getFullYear() : new Date().getFullYear() - 1,
      selectedWeekId: null,
      editingEventId: null,
      calendarMonth: new Date().getMonth(),
      calendarYear: new Date().getFullYear(),
      calendarDetailId: null,
      calendarEventFilter: 'all',
      calendarEditingTarget: null,
      weekSearch: '',
      noteSearch: '',
      exportType: 'ics',
      pdfExportType: 'month-grid',
      teamPanelHidden: false,
      calendarView: 'month',
      calendarSelectedDateIso: null,
      eventSearch: '',
      eventColorFilter: 'all'
    },

    /**
     * ЛЕНИВАЯ ДОГРУЗКА ПДФ-СТЕКА (29.08.2026).
     *
     * Всё, что нужно только для выдачи бумаги, подключается по требованию, а
     * не при старте модуля. Списки ниже — единственное место, где записано,
     * что какому тракту нужно; `scripts/check-lazy-pdf.mjs` сверяет их с
     * прекэшем service worker'а, потому что связь «догружается, но не
     * кэшируется» иначе порвалась бы молча и обнаружилась бы только офлайн.
     *
     * Порядок внутри набора соблюдается СТРОГО и загрузка идёт по одному:
     * autotable дописывает себя в уже существующий jsPDF, visit-pdf.js читает
     * window.jspdf при разборе. Параллельная загрузка сэкономила бы доли
     * секунды и стоила бы гонки, которая воспроизводится раз в сто запусков.
     */
    /**
     * Сам загрузчик с 30.08.2026 живёт в общем слое (`shared/pdfstack.js`) —
     * там же записано, почему загрузка последовательная и почему обещание
     * снимается при отказе. Здесь остались ровно наборы и две подписи:
     * состав набора — знание модуля о своих трактах, а не общего слоя.
     */
    pdf: {
      FONTS: [
        '../shared/fonts/noto-sans-pdf-regular.js',
        '../shared/fonts/noto-sans-pdf-bold.js',
        '../shared/fonts/noto-sans-pdf-italic.js',
        '../shared/fonts/noto-sans-pdf-bolditalic.js',
      ],
      SETS: {
        /* Письмо и «просто текст на бумаге»: jsPDF, таблицы, все четыре
           начертания Noto Sans (общий шрифт PDF, Ф6 визуального аудита). */
        letter: [
          '../shared/vendor/jspdf.umd.min.js',
          '../shared/vendor/jspdf.plugin.autotable.min.js',
        ],
        /* Расписание визита: то же плюс сам генератор. */
        visit: [
          '../shared/vendor/jspdf.umd.min.js',
          '../shared/vendor/jspdf.plugin.autotable.min.js',
          'visit-pdf.js',
        ],
        /* Формуляр S-302 заполняется поверх настоящего бланка: pdf-lib,
           fontkit для внедрения кириллического шрифта, сам бланк. */
        s302: [
          '../shared/vendor/pdf-lib.min.js',
          '../shared/vendor/fontkit.umd.min.js',
          'forms/s302-form.js',
        ],
      },

      tag: 'Клиндарий',

      /* Подписи загрузчика переехали в общий словарь (`pdf.*`) вместе с самим
         загрузчиком: они дословно те же и у Школы, а дублировать перевод в
         двух словарях значило бы оплатить его дважды и разойтись при первой
         правке. Префикс `cp.` здесь поэтому НЕ подставляется. */
      _t(key) {
        return (typeof CWI18n === 'undefined') ? key : CWI18n.t(key, null, App.utils.lang());
      },
      onStart() { App.utils.toast(this._t('pdf.preparing')); },
      onError() { App.utils.toast(this._t('pdf.not_loaded')); },

      /**
       * @param {'letter'|'visit'|'s302'} kind
       * @returns {Promise<boolean>} удалось ли подготовить стек
       */
      ensure(kind) {
        /* Клиндарий обязан открыться, даже если общий слой сорвался (раздел
           AGENTS.md с тем же названием): без загрузчика выдача бумаги
           невозможна — но остальной модуль работает. */
        if (!self.CWPdfStack) {
          App.utils.toast(this._t('pdf.not_loaded'));
          return Promise.resolve(false);
        }
        return self.CWPdfStack.ensure(this, kind);
      },
    },

    utils: {
      uid(prefix = 'id') { return `${prefix}_${Math.random().toString(36).slice(2, 10)}`; },
      lang() {
        // Язык модуля по-прежнему живёт в его собственных настройках (мост
        // App.i18nBridge держит их в согласии с языком хаба). Здесь только
        // страховка от значения, которого нет в словаре модуля.
        const lang = App.state.app?.settings?.language || 'ru';
        return App.i18nBridge.SUPPORTED.includes(lang) ? lang : 'ru';
      },
      t(key, vars = {}) {
        // Ключи вызовов не менялись — префикс `cp.` подставляется здесь, чтобы
        // перенос словаря не потребовал править сотни мест вызова.
        if (typeof CWI18n === 'undefined') return key;
        const full = `cp.${key}`;
        // Третий аргумент — явный язык: у модуля пока нет немецкого, и при
        // `cw-lang=de` показать нужно ближайший доступный, а не русский.
        let value = CWI18n.t(full, null, this.lang());
        if (value === full) value = key;
        Object.keys(vars).forEach((k) => { value = value.replace(`{${k}}`, String(vars[k])); });
        return value;
      },
      /** Перевод с числом («1 визит», «2 визита», «5 визитов»): формы — ключи `cp.<key>.one|few|many|other`. */
      tn(key, n, vars = {}) {
        if (typeof CWI18n === 'undefined' || !CWI18n.tn) return key;
        return CWI18n.tn(`cp.${key}`, n, vars, this.lang());
      },
      /**
       * Перевод, ГОТОВЫЙ К ВСТАВКЕ В РАЗМЕТКУ (29.08.2026, находка N-7).
       *
       * ЗАЧЕМ. `CWI18n.apply()` намеренно не трогает `innerHTML` — перевод не
       * должен уметь вставлять разметку. Но модуль строит куски интерфейса
       * шаблонными строками, и там перевод уходил в `innerHTML` сырым: тридцать
       * с лишним мест. Пока в словарях нет ни `<`, ни `&`, это ничего не ломает
       * — но словарь правят носители языка, а не программисты, и первое же
       * «M&K» или «<Не выбрано>» в польском или немецком развалило бы разметку
       * молча, причём только на одном языке.
       *
       * Правило: в шаблонную строку идёт `tEsc`, в `textContent` — `t`.
       * Экранировать значение, уходящее в `textContent`, нельзя — там
       * `&amp;` покажется пользователю как есть.
       *
       * ИСКЛЮЧЕНИЕ, ЕДИНСТВЕННОЕ И ОСОЗНАННОЕ: `vf_language_note` и
       * `vf_language_mismatch` содержат `<strong>` во всех пяти языках —
       * разметка там часть формулировки. Эти две строки идут через `t`, а
       * подставляемые в них значения экранируются по отдельности.
       */
      tEsc(key, vars = {}) { return self.CWEscape.html(this.t(key, vars)); },

      /* Названия месяцев и сокращения дней недели.

         Своя таблица (App.config.monthNames/dayNames) имеет приоритет —
         ru/uk/en/pl остаются ровно такими, какими были, и ни один
         существующий экран не меняется. Нет таблицы для языка — берём
         данные локали у браузера через Intl, а не падаем в русский.

         ЗАЧЕМ ТАК, а не пятым блоком в таблице. Календарные названия —
         не перевод в смысле «формулировка, которую пишет носитель», а
         справочные данные локали, и они у браузера уже есть. Немецкий
         запуск 18.08.2026 упирался в заголовок «Август 2026»; вместо
         дописывания 19 строк вручную закрыт весь класс — следующий язык
         получит календарь сразу и без правки кода.

         Первое января взято опорной датой для месяцев, а 5 января 2026 —
         это понедельник, отсюда порядок дней Пн→Вс, как в остальных
         таблицах. Результат кэшируется: Intl.DateTimeFormat создаётся
         недёшево, а сетка календаря зовёт dayNames() на каждую отрисовку. */
      _intlNamesCache: {},
      _intlNames(lang, kind) {
        const cacheKey = lang + ':' + kind;
        if (this._intlNamesCache[cacheKey]) return this._intlNamesCache[cacheKey];
        let out;
        try {
          if (kind === 'month') {
            const fmt = new Intl.DateTimeFormat(lang, { month: 'long' });
            out = Array.from({ length: 12 }, (_, m) => {
              const name = fmt.format(new Date(2026, m, 1));
              return name.charAt(0).toUpperCase() + name.slice(1);
            });
          } else {
            const fmt = new Intl.DateTimeFormat(lang, { weekday: 'short' });
            out = Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2026, 0, 5 + i)));
          }
        } catch (e) {
          // Неизвестный языковой тег — Intl бросает RangeError. Тогда уж русский.
          out = kind === 'month' ? App.config.monthNames.ru : App.config.dayNames.ru;
        }
        this._intlNamesCache[cacheKey] = out;
        return out;
      },
      monthName(index) {
        const lang = this.lang();
        return (App.config.monthNames[lang] || this._intlNames(lang, 'month'))[index];
      },
      dayNames() {
        const lang = this.lang();
        return App.config.dayNames[lang] || this._intlNames(lang, 'day');
      },
      iso(date) {
        // Plain 'YYYY-MM-DD' strings must be parsed as LOCAL dates: `new Date(str)` treats
        // them as UTC midnight, which shifts the day backwards in negative-UTC timezones.
        const d = (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) ? this.parseLocalDate(date) : new Date(date);
        if (!d || Number.isNaN(d.getTime())) return ''; const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2,'0'); const day = String(d.getDate()).padStart(2,'0'); return `${y}-${m}-${day}`;
      },
      parseLocalDate(value) {
        if (!value) return null; const parts = String(value).split('-').map(Number); if (parts.length !== 3 || parts.some(Number.isNaN)) return null; return new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
      },
      addDays(date, days) { const d = new Date(date); d.setDate(d.getDate() + days); return d; },
      startOfWeek(date) { const d = new Date(date); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day); d.setHours(0,0,0,0); return d; },
      endOfWeek(date) { return this.addDays(this.startOfWeek(date), 6); },
      weekIdForDate(date) { return this.iso(this.startOfWeek(date)); },
      weekNumber(date) { const d = this.startOfWeek(date); d.setHours(0,0,0,0); d.setDate(d.getDate() + 3); const firstThursday = new Date(d.getFullYear(),0,4); return 1 + Math.round(((d - this.startOfWeek(firstThursday)) / 86400000 - 3) / 7); },
      daysDiff(a, b) { const da = this.parseLocalDate(this.iso(a)); const db = this.parseLocalDate(this.iso(b)); if (!da || !db) return 0; return Math.round((da - db) / 86400000); },
      overlaps(startA, endA, startB, endB) { return startA <= endB && endA >= startB; },
      /* Служебный год: три функции ниже (`getServiceYearForDate`,
         `serviceYearLabel`, `serviceYearBounds`) и константа
         `App.config.serviceYearStartMonth` переехали в `shared/serviceyear.js`
         24.08.2026. Имена и сигнатуры сохранены НАМЕРЕННО: так все 34 места
         вызова внутри модуля не потребовалось трогать — тот же приём и по той
         же причине, что у `CWSender` и `CWTheme`.
         Запасной путь на случай, если общий слой не подключён: прежняя
         реализация здесь же. Она обязана оставаться зеркалом общего слоя —
         правите там, поправьте и тут, иначе расхождение будет видно только
         без общего файла, то есть практически никогда. */
      getServiceYearForDate(date) {
        if (window.CWServiceYear) return window.CWServiceYear.forDate(date);
        const d = (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) ? this.parseLocalDate(date) : new Date(date);
        return d.getMonth() >= App.config.serviceYearStartMonth ? d.getFullYear() : d.getFullYear() - 1;
      },
      haversineKm(lat1, lng1, lat2, lng2) {
        if ([lat1, lng1, lat2, lng2].some((v) => typeof v !== 'number' || Number.isNaN(v))) return null;
        const R = 6371;
        const toRad = (v) => (v * Math.PI) / 180;
        const dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
        const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      },
      async geocodeAddress(address) {
        if (!address || !address.trim()) return null;
        // Общий слой (фаза 4); shared/geocode.js подключён в index.html и в прекэше sw.js.
        // Своя копия запроса к Nominatim удалена как мёртвая (аудит 09, B8).
        return typeof CWGeocode !== 'undefined' ? CWGeocode.address(address) : null;
      },
      easterDate(year) {
        // Anonymous Gregorian computus
        const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), month = Math.floor((h + l - 7 * m + 114) / 31) - 1, day = ((h + l - 7 * m + 114) % 31) + 1;
        return new Date(year, month, day);
      },
      /* Праздники (23.10.2026): таблица ключей вместо русских строк — название
         переводится при показе, страны выбираются в настройках. Строка:
         [месяц-день или сдвиг от Пасхи, ключ, страны, страны «частично»]. */
      HOLIDAYS: [
        ['01-01', 'new_year', ['CZ', 'AT', 'DE', 'PL']],
        ['01-06', 'epiphany', ['AT', 'PL']],
        [-2, 'good_friday', ['CZ', 'DE']],
        [0, 'easter_sunday', ['PL']],
        [1, 'easter_monday', ['CZ', 'AT', 'DE', 'PL']],
        ['05-01', 'labour', ['CZ', 'AT', 'DE', 'PL']],
        ['05-03', 'constitution_pl', ['PL']],
        ['05-08', 'liberation_cz', ['CZ']],
        [39, 'ascension', ['AT', 'DE']],
        [49, 'pentecost', ['PL']],
        [50, 'whit_monday', ['AT', 'DE']],
        [60, 'corpus_christi', ['AT', 'DE', 'PL'], ['DE']],
        ['07-05', 'cyril_methodius', ['CZ']],
        ['07-06', 'jan_hus', ['CZ']],
        ['08-15', 'assumption', ['AT', 'PL']],
        ['09-28', 'statehood_cz', ['CZ']],
        ['10-03', 'unity_de', ['DE']],
        ['10-26', 'national_at', ['AT']],
        ['10-28', 'independence_cz', ['CZ']],
        ['11-01', 'all_saints', ['AT', 'PL']],
        ['11-11', 'independence_pl', ['PL']],
        ['11-17', 'freedom_cz', ['CZ']],
        ['12-08', 'immaculate', ['AT']],
        ['12-24', 'christmas_eve', ['CZ', 'DE', 'PL'], ['DE']],
        ['12-25', 'christmas', ['CZ', 'AT', 'DE', 'PL']],
        ['12-26', 'christmas2', ['CZ', 'AT', 'DE', 'PL']],
      ],
      HOLIDAY_COUNTRIES: ['CZ', 'AT', 'DE', 'PL'],
      holidayCountries() {
        const v = App.state.app?.settings?.holidayCountries;
        return Array.isArray(v) ? v.filter((c) => this.HOLIDAY_COUNTRIES.includes(c)) : ['CZ', 'AT', 'DE'];
      },
      holidaysForYear(year, countries) {
        const easter = this.easterDate(year);
        const map = {};
        this.HOLIDAYS.forEach(([when, key, cs, partial = []]) => {
          const hit = cs.filter((c) => countries.includes(c));
          if (!hit.length) return;
          let dateIso;
          if (typeof when === 'number') { const d = new Date(easter); d.setDate(d.getDate() + when); dateIso = this.iso(d); }
          else dateIso = `${year}-${when}`;
          (map[dateIso] = map[dateIso] || []).push({ key, cs: hit, partial: partial.filter((c) => hit.includes(c)) });
        });
        return map;
      },
      holidaysCache: {},
      getHolidayNames(dateIso) {
        if (!App.state.app?.settings?.showHolidays) return null;
        const countries = this.holidayCountries();
        if (!countries.length) return null;
        const year = Number(String(dateIso).slice(0, 4));
        const cacheKey = `${year}|${countries.join(',')}`;
        if (!this.holidaysCache[cacheKey]) this.holidaysCache[cacheKey] = this.holidaysForYear(year, countries);
        const list = this.holidaysCache[cacheKey][dateIso];
        if (!list) return null;
        const part = this.t('hol_partial');
        return list.map((h) => `${this.t('hol_' + h.key)} (${h.cs.map((c) => (h.partial.includes(c) ? `${c} ${part}` : c)).join('/')})`);
      },
      /** Срок напоминания о письме, дней (настройка с 23.10.2026; было жёстко 60). */
      letterReminderDays() {
        const v = Number(App.state.app?.settings?.letterReminderDays);
        return [30, 45, 60, 90].includes(v) ? v : 60;
      },
      /** Следующий служебный год, который пора добавить: июнь–август (конец
       *  текущего года), если его ещё нет. С сентября он уже текущий. */
      nextServiceYearDue() {
        const now = new Date();
        if (now.getMonth() < 5 || now.getMonth() > 7) return 0;
        const next = this.getServiceYearForDate(now) + 1;
        return App.state.app?.serviceYears?.[next] ? 0 : next;
      },
      serviceYearLabel(year) { return window.CWServiceYear ? window.CWServiceYear.label(year) : `${year}/${year + 1}`; },
      pdfFilenameSuffix(entry, event) {
        if (event?.visitType === 'congregation') {
          const start = this.parseLocalDate(entry?.start);
          const end = this.parseLocalDate(entry?.end);
          if (!start || !end) return '';
          const dm = (d) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
          return `${dm(start)}.-${dm(end)}.${end.getFullYear()}`;
        }
        const sy = this.getServiceYearForDate(entry?.start || new Date());
        return this.serviceYearLabel(sy).replace('/', '-');
      },
      serviceYearBounds(year) { return window.CWServiceYear ? window.CWServiceYear.bounds(year) : { start: new Date(year, App.config.serviceYearStartMonth, 1), end: new Date(year + 1, App.config.serviceYearStartMonth, 0) }; },
      clampColor(color, fallback = '#1f7a45') { return /^#[0-9a-f]{6}$/i.test(String(color || '')) ? color : fallback; },

      colorName(color) {
        const names = {
          '#1f7a45': { ru:'Зелёный', en:'Green', uk:'Зелений', pl:'Zielony', de:'Grün' },
          '#2563eb': { ru:'Синий', en:'Blue', uk:'Синій', pl:'Niebieski', de:'Blau' },
          '#1976d2': { ru:'Голубой', en:'Sky blue', uk:'Блакитний', pl:'Błękitny', de:'Hellblau' },
          '#d32f2f': { ru:'Красный', en:'Red', uk:'Червоний', pl:'Czerwony', de:'Rot' },
          '#e53935': { ru:'Алый', en:'Scarlet', uk:'Яскраво-червоний', pl:'Szkarłatny', de:'Scharlachrot' },
          '#0097a7': { ru:'Бирюзовый', en:'Turquoise', uk:'Бірюзовий', pl:'Turkusowy', de:'Türkis' },
          '#ef6c00': { ru:'Оранжевый', en:'Orange', uk:'Помаранчевий', pl:'Pomarańczowy', de:'Orange' },
          '#7b1fa2': { ru:'Фиолетовый', en:'Purple', uk:'Фіолетовий', pl:'Fioletowy', de:'Lila' },
          '#5d4037': { ru:'Коричневый', en:'Brown', uk:'Коричневий', pl:'Brązowy', de:'Braun' },
          '#00897b': { ru:'Тёмно-бирюзовый', en:'Teal', uk:'Темно-бірюзовий', pl:'Morski', de:'Dunkeltürkis' },
          '#6d4c41': { ru:'Кофейный', en:'Coffee', uk:'Кавовий', pl:'Kawowy', de:'Kaffeebraun' },
          '#546e7a': { ru:'Серо-синий', en:'Blue gray', uk:'Сіро-синій', pl:'Niebieskoszary', de:'Blaugrau' },
          '#3949ab': { ru:'Индиго', en:'Indigo', uk:'Індиго', pl:'Indygo', de:'Indigo' },
          '#8e24aa': { ru:'Пурпурный', en:'Violet', uk:'Пурпуровий', pl:'Purpurowy', de:'Purpur' },
          '#f4511e': { ru:'Рыжий', en:'Deep orange', uk:'Рудий', pl:'Rudy', de:'Dunkelorange' },
          '#43a047': { ru:'Светло-зелёный', en:'Light green', uk:'Світло-зелений', pl:'Jasnozielony', de:'Hellgrün' }
        };
        const key = String(color || '').toLowerCase();
        const lang = this.lang();
        return names[key]?.[lang] || names[key]?.ru || this.t('color');
      },
      colorOptionsHtml(selectedColor = '') {
        const colors = ['#1f7a45','#2563eb','#1976d2','#d32f2f','#e53935','#0097a7','#ef6c00','#7b1fa2','#5d4037','#00897b','#6d4c41','#546e7a','#3949ab','#8e24aa','#f4511e','#43a047'];
        const icons = { '#1f7a45':'🟢', '#2563eb':'🔵', '#1976d2':'🔷', '#d32f2f':'🔴', '#e53935':'🔴', '#0097a7':'🔹', '#ef6c00':'🟠', '#7b1fa2':'🟣', '#5d4037':'🟤', '#00897b':'🟦', '#6d4c41':'🟫', '#546e7a':'⚫', '#3949ab':'🔵', '#8e24aa':'🟣', '#f4511e':'🟠', '#43a047':'🟢' };
        const selected = String(selectedColor || '').toLowerCase();
        return colors.map((color) => `<option value="${color}" ${selected === color ? 'selected' : ''}>${icons[color]} ${this.escapeHtml(this.colorName(color))}</option>`).join('');
      },
      /* H-1 (аудит 03): ссылка OWA — только https:; иначе (в т.ч. javascript: из импортированной копии) — адрес по умолчанию. */
      owaBase(v) { try { const u = new URL(String(v || '').trim()); if (u.protocol === 'https:') return u.href; } catch (e) { /* не ссылка */ } return 'https://outlook.office.com/mail/deeplink/compose'; },
      /* Для ИМЁН ФАЙЛОВ. Диакритика раскладывается и теряет надстрочные знаки
         («München» → munchen, «Žižkov» → zizkov), а не буквы. slug() выше не
         трогать: из него строятся id событий, и смена результата перепривязала бы
         сохранённые данные. */
      fileSlug(value) { return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/ł/gi,'l').toLowerCase().trim().replace(/\s+/g,'-').replace(/[^a-z0-9\-а-яёіїєґ]/gi,''); },
      slug(value) { return String(value || '').toLowerCase().trim().replace(/\s+/g,'-').replace(/[^a-z0-9\-а-яёіїєґ]/gi,''); },
      /* Делегирование в общий слой (28.08.2026), см. shared/escape.js. */
      escapeHtml(str) { return self.CWEscape.html(str); },
      escapeAttr(str) { return self.CWEscape.attr(str); },
      prettyDate(date) { const d = new Date(date); if (Number.isNaN(d.getTime())) return '—'; return d.toLocaleDateString(this.lang(), { day:'2-digit', month:'short' }); },
      prettyDateLong(date) { const d = new Date(date); if (Number.isNaN(d.getTime())) return '—'; return d.toLocaleDateString(this.lang(), { day:'2-digit', month:'long', year:'numeric' }); },
      // Короткая дата с годом: нужна как правая граница диапазона («29 сент. — 4 окт. 2026»),
      // где год указывается один раз, в конце.
      prettyDateYear(date) { const d = new Date(date); if (Number.isNaN(d.getTime())) return '—'; return d.toLocaleDateString(this.lang(), { day:'2-digit', month:'short', year:'numeric' }); },
      // Подпись типа посещения для интерфейса — с прописной буквы: используется
      // как самостоятельное значение в ячейке таблицы, в боковой панели и в
      // «пилюле» карточки. Три локальные копии этой логики слиты сюда 10.08.2026.
      //
      // НЕ путать с подписью в подзаголовке модалки письма (см. showLetterModal):
      // там берётся отдельный набор ключей `visit_congregation`/`visit_group`/
      // `visit_pregroup` — те же слова со СТРОЧНОЙ буквы, потому что стоят внутри
      // предложения в скобках, и вход там другой (суффикс шаблона письма, а не
      // event.visitType). Это не дубль, сливать сюда нельзя.
      visitTypeLabel(visitType) {
        if (visitType === 'congregation') return this.t('visit_type_congregation');
        if (visitType === 'group') return this.t('visit_type_group');
        if (visitType === 'pregroup') return this.t('visit_type_pregroup');
        return '';
      },
      countdownText(dateIso, unit = 'days') {
        const target = this.parseLocalDate(dateIso); if (!target) return '—';
        const now = new Date();
        const targetStart = new Date(target.getFullYear(), target.getMonth(), target.getDate());
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const diffDays = Math.round((targetStart - todayStart) / 86400000);
        const diffMs = target.getTime() - now.getTime();
        if (diffDays === 0) return App.utils.t('countdown_today');
        const past = diffDays < 0;
        const absDays = Math.abs(diffDays);
        let value; let label;
        if (unit === 'hours') { value = Math.round(Math.abs(diffMs) / 3600000); label = App.utils.pluralUnit(value, 'hour'); }
        else if (unit === 'weeks') { value = Math.round(absDays / 7); label = App.utils.pluralUnit(value, 'week'); }
        else if (unit === 'months') { value = Math.round(absDays / 30.44); label = App.utils.pluralUnit(value, 'month'); }
        else { value = absDays; label = App.utils.pluralUnit(value, 'day'); }
        return past ? App.utils.t('countdown_past', { value, label }) : App.utils.t('countdown_future', { value, label });
      },
      pluralUnit(value, kind) {
        const lang = this.lang();
        if (lang === 'ru' || lang === 'uk') {
          const n = Math.abs(value) % 100; const n1 = n % 10;
          const forms = { day: ['день','дня','дней'], week: ['неделя','недели','недель'], month: ['месяц','месяца','месяцев'], hour: ['час','часа','часов'] }[kind] || ['','',''];
          if (n > 10 && n < 20) return forms[2];
          if (n1 === 1) return forms[0];
          if (n1 >= 2 && n1 <= 4) return forms[1];
          return forms[2];
        }
        const forms = { day: ['day','days'], week: ['week','weeks'], month: ['month','months'], hour: ['hour','hours'] }[kind] || ['',''];
        return value === 1 ? forms[0] : forms[1];
      },
      uniqueBy(items, makeKey) { const seen = new Set(); const out = []; items.forEach((item) => { const key = makeKey(item); if (seen.has(key)) return; seen.add(key); out.push(item); }); return out; },
      downloadText(filename, text, mime = 'text/plain;charset=utf-8') {
        const blob = new Blob([text], { type: mime }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
      },
      downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
      },
      /** Общий диалог вместо window.confirm (аудит 09 U5, срез 2) → Promise<boolean>.
       *  Нет CWDialog — «нет»: без согласия ничего не выполняется. */
      confirm: (message, opts) => (self.CWDialog ? self.CWDialog.confirm(message, opts) : Promise.resolve(false)),
      toast(message) {
        if (!App.els.toastWrap) return; const el = document.createElement('div'); el.className = 'md-snackbar'; el.textContent = message; App.els.toastWrap.appendChild(el); setTimeout(() => el.remove(), 3500);
      },
      mapUrl(address) {
        return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || '')}`;
      },
      googleCalendarUrl(item, event) {
        const format = (value) => String(value || '').replace(/-/g,'');
        const endPlus = this.iso(this.addDays(this.parseLocalDate(item.end), 1));
        const title = item.title || event?.name || this.t('event');
        const details = item.note || '';
        const location = event?.address || '';
        return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${format(item.start)}/${format(endPlus)}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(location)}`;
      },
      /* .ics (фаза 3 «Выдачи календаря», 20.10.2026). UID постоянный — из id
         записи (`entry:…`) или недели (`week:<дата понедельника>`): календарь
         узнаёт событие при повторном импорте. Раньше UID был случайным при
         каждой выгрузке, и повторный импорт давал копии. DTSTAMP — настоящее
         время в UTC (было: сегодняшняя дата с 00:00). Строки длиннее 75 байт
         складываются по RFC 5545 — кириллица в UTF-8 занимает 2 байта. */
      icsEscape(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;'); },
      icsUid(key) { return `cp-${String(key || this.uid('ics')).replace(/[^A-Za-z0-9_-]/g, '-')}@circuit-workspace`; },
      icsStamp(date = new Date()) { return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); },
      icsFold(line) {
        const enc = new TextEncoder(); const out = []; let cur = '', bytes = 0, limit = 75;
        for (const ch of String(line)) {
          const n = enc.encode(ch).length;
          if (bytes + n > limit) { out.push(cur); cur = ' '; bytes = 1; limit = 75; }
          cur += ch; bytes += n;
        }
        out.push(cur);
        return out.join('\r\n');
      },
      makeSingleIcs(item, event) {
        const escape = (s) => this.icsEscape(s);
        const endPlus = this.iso(this.addDays(this.parseLocalDate(item.end), 1));
        const lines = [
          'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Service Year Planner//RU//','BEGIN:VEVENT',
          `UID:${this.icsUid(item.id)}`,
          `DTSTAMP:${this.icsStamp()}`,
          `DTSTART;VALUE=DATE:${String(item.start).replace(/-/g,'')}`,
          `DTEND;VALUE=DATE:${String(endPlus).replace(/-/g,'')}`,
          `SUMMARY:${escape(item.title || event?.name || this.t('event'))}`,
          `DESCRIPTION:${escape(item.note || '')}`,
          `LOCATION:${escape(event?.address || '')}`,
          'END:VEVENT','END:VCALENDAR'
        ];
        return `${lines.map((l) => this.icsFold(l)).join('\r\n')}\r\n`;
      }
    },

    store: {
      ensureSettingsDefaults(settings = {}) {
        const out = { ...settings }; if (typeof out.showTeamPanel !== 'boolean') out.showTeamPanel = true; if (typeof out.showHolidays !== 'boolean') out.showHolidays = true; if (!out.language) out.language = 'ru'; if (!out.theme) out.theme = 'light'; if (!out.layoutPreset || !['classic','compact','spacious'].includes(out.layoutPreset)) out.layoutPreset = 'classic'; if (!out.calendarView) out.calendarView = 'month'; if (!out.fontSize) out.fontSize = '100'; if (!out.eventsViewMode || !['list','cards'].includes(out.eventsViewMode)) out.eventsViewMode = 'list';
        /* Системные тексты в настройки больше НЕ вписываются — они живут в общем
           слое, и материализовать их здесь значило бы заморозить: обновление
           приложения перестало бы менять текст у тех, кто его не правил.
           Осталось единственное: очень старые данные, где правленый текст лежал
           в одном ключе без суффикса, разложить по трём типам визита — иначе
           перенос его не увидит и правка пропадёт. */
        ['Congregation','Group','Pregroup'].forEach((suffix) => {
          const key = 'letterTemplate' + suffix;
          if ((typeof out[key] !== 'string' || !out[key]) && out.letterTemplate) out[key] = out.letterTemplate;
        });
        if (!out.letterPages || typeof out.letterPages !== 'object') out.letterPages = {};

        if (typeof out.senderName !== 'string') out.senderName = ''; if (typeof out.senderAddress !== 'string') out.senderAddress = ''; if (typeof out.senderPhone !== 'string') out.senderPhone = ''; if (typeof out.senderEmail !== 'string') out.senderEmail = ''; if (!out.emailMethod || !['mailto','owa'].includes(out.emailMethod)) out.emailMethod = 'mailto'; out.owaUrl = App.utils.owaBase(out.owaUrl); if (typeof out.homeAddress !== 'string') out.homeAddress = 'Praha, Česká republika'; if (typeof out.homeLat !== 'number') out.homeLat = null; if (typeof out.homeLng !== 'number') out.homeLng = null; if (typeof out.autoShowReminders !== 'boolean') out.autoShowReminders = true;
        /* R10 «Маршрут»: правила и ручные решения по перерывам. Поля
           необязательны — нет их, значит «всё по умолчанию». Чистит их
           CPRoute (ui/route.js грузится раньше app.js); без него — как есть. */
        const CR = window.CPRoute;
        if (out.routeRules != null) { if (CR && CR.normRules) out.routeRules = CR.normRules(out.routeRules); }
        if (out.routeGaps != null) { if (CR && CR.normGaps) out.routeGaps = CR.normGaps(out.routeGaps); }
        return out;
      },
      createDefaultData() {
        return { settings: this.ensureSettingsDefaults({}), serviceYears: {}, events: [{ id:'evt_midweek', name:'Серединное собрание', color:'#1f7a45', address:'', schedule:'Ср 19:00' }, { id:'evt_weekend', name:'Выходное служение', color:'#2563eb', address:'', schedule:'Сб 10:00' }], entries: [], meta: { version: App.config.version } };
      },
      convertLegacyBackup(legacy) {
        const app = this.createDefaultData(); app.events = []; app.meta = { version: App.config.version, importedFrom: legacy.schema || 'legacy' }; app.settings = this.ensureSettingsDefaults({});
        const eventMap = new Map(); const legacyMeetings = Array.isArray(legacy.meetings) ? legacy.meetings : [];
        const ensureEvent = (name, source = {}) => { const cleanName = String(name || '').trim(); if (!cleanName) return ''; if (eventMap.has(cleanName)) return eventMap.get(cleanName); const id = `evt_${App.utils.slug(cleanName) || App.utils.uid('evt')}`; const scheduleParts = []; if (source.wd && source.tWD) scheduleParts.push(`${source.wd} ${source.tWD}`); if (source.we && source.tWE) scheduleParts.push(`${source.we} ${source.tWE}`); app.events.push({ id, name: cleanName, color: App.utils.clampColor(source.color, '#1f7a45'), address: source.addr || source.address || '', schedule: scheduleParts.join(', ') }); eventMap.set(cleanName, id); return id; };
        legacyMeetings.forEach((meeting) => ensureEvent(meeting?.name, meeting || {}));
        const data = legacy.data && typeof legacy.data === 'object' ? legacy.data : {};
        Object.keys(data).forEach((bucket) => {
          const rows = Array.isArray(data[bucket]) ? data[bucket] : [];
          rows.forEach((row) => {
            if (!row) return;
            const hasContent = !!(row.s || row.e || row.m || row.nt || row.f302 || row.letter);
            if (!hasContent) return;
            const start = App.utils.iso(row.s || ''); const end = App.utils.iso(row.e || row.s || ''); if (!start || !end) return;
            const eventId = ensureEvent(row.m, legacyMeetings.find((item) => item?.name === row.m) || {});
            const startDate = App.utils.parseLocalDate(start); const serviceYear = startDate ? App.utils.getServiceYearForDate(startDate) : Number(bucket);
            if (!app.serviceYears[serviceYear]) app.serviceYears[serviceYear] = { weeks: {} };
            const weekId = App.utils.weekIdForDate(startDate || start);
            app.entries.push({ id: App.utils.uid('entry'), eventId, start, end, title: row.m || 'Собрание', note: row.nt || '', flags: { f302: !!row.f302, letter: !!row.letter }, source: 'legacy' });
            if (!app.serviceYears[serviceYear].weeks[weekId]) app.serviceYears[serviceYear].weeks[weekId] = { id: weekId, weekId, start, end, eventId, priority: row.f302 || row.letter ? 'important' : 'normal', flagLetter: !!row.letter, flagS302: !!row.f302, note: row.nt || '' };
          });
        });
        if (!app.events.length) app.events.push({ id:'evt_generic', name:'Импортированное собрание', color:'#1f7a45', address:'', schedule:'' });
        return app;
      },
      normalizeApp(appData) {
        const app = appData && typeof appData === 'object' ? appData : this.createDefaultData();
        app.settings = this.ensureSettingsDefaults(app.settings || {}); if (!Array.isArray(app.events)) app.events = []; if (!Array.isArray(app.entries)) app.entries = []; if (!app.serviceYears || typeof app.serviceYears !== 'object') app.serviceYears = {}; if (!app.meta || typeof app.meta !== 'object') app.meta = { version: App.config.version };
        app.events = App.utils.uniqueBy(app.events.filter((item) => item && typeof item === 'object').map((item) => ({ id: item.id || App.utils.uid('evt'), name: item.name || 'Без названия', color: App.utils.clampColor(item.color), address: item.address || '', schedule: item.schedule || '', visitType: item.visitType || '', contactName: item.contactName || '', contactPhone: item.contactPhone || '', contactEmail: item.contactEmail || '', contactNote: item.contactNote || '', congNumber: item.congNumber || '', lat: typeof item.lat === 'number' ? item.lat : null, lng: typeof item.lng === 'number' ? item.lng : null, formLanguage: item.formLanguage || '', ...this.routeField(item.route) })), (item) => item.id);
        const eventNameById = {}; app.events.forEach((ev) => { eventNameById[ev.id] = ev.name; });
        app.entries = App.utils.uniqueBy(app.entries.filter((item) => item && item.start && item.end && App.utils.iso(item.start) && App.utils.iso(item.end)).map((item) => ({ id: item.id || App.utils.uid('entry'), eventId: item.eventId || '', start: App.utils.iso(item.start), end: App.utils.iso(item.end), title: eventNameById[item.eventId] || item.title || '', note: item.note || '', resultNote: item.resultNote || '', emailBody: item.emailBody || '', subject: item.subject || '', visitForm: item.visitForm || null, notified60: !!item.notified60, flags: { f302: !!item?.flags?.f302, letter: !!item?.flags?.letter }, source: item.source || 'entry' })), (item) => item.id);
        Object.keys(app.serviceYears).forEach((year) => {
          const sy = app.serviceYears[year] || {}; if (!sy.weeks || typeof sy.weeks !== 'object') sy.weeks = {};
          Object.keys(sy.weeks).forEach((weekId) => { const w = sy.weeks[weekId]; if (!w) return; const start = App.utils.iso(w.start || weekId); const end = App.utils.iso(w.end || App.utils.addDays(App.utils.parseLocalDate(start), 6)); sy.weeks[weekId] = { id: w.id || weekId, weekId, start, end, eventId: w.eventId || '', priority: w.priority || 'normal', flagLetter: !!w.flagLetter, flagS302: !!w.flagS302, note: w.note || '' }; });
          app.serviceYears[year] = sy;
        });
        app.meta.version = App.config.version;
        return app;
      },
      /** R10: поле шаблона `route` ({ base, after }) — только если задано; без CPRoute — как есть. */
      routeField(route) {
        const CR = window.CPRoute;
        const r = CR && CR.normRoute ? CR.normRoute(route) : (route && typeof route === 'object' ? route : null);
        return r ? { route: r } : {};
      },
      migrate(appData) { return this.normalizeApp(appData && appData.schema === 'sp-backup-v2' ? this.convertLegacyBackup(appData) : appData); },
      /**
       * Фаза F: минимальная проверка формы для решения «мигрировать/удалить
       * легаси», а не для отображения. `normalizeApp()` НАРОЧНО всеяден —
       * любой объект превращается в валидное-на-вид пустое состояние без
       * единой ошибки, поэтому «write прошёл» само по себе ничего не говорит
       * о том, была ли это настоящая копия Клиндария или случайный мусор.
       * Три проверки ниже — ровно те же типовые инварианты, которые
       * normalizeApp() иначе тихо подставил бы дефолтом (Array.isArray(events),
       * Array.isArray(entries), serviceYears — объект): `{}` и `{foo:'bar'}`
       * не проходят ни одну из трёх и, в отличие от normalizeApp(), здесь
       * это отказ, а не молчаливая починка.
       */
      isValidPersistedState(x) {
        return !!x && typeof x === 'object' && !Array.isArray(x)
          && Array.isArray(x.events) && Array.isArray(x.entries)
          && !!x.serviceYears && typeof x.serviceYears === 'object' && !Array.isArray(x.serviceYears);
      },
      /* ── Где лежат данные (фаза 2 миграции на shared/db.js) ──────────────
         Источник истины — хранилище `state` общей базы через `CWState`.
         Прежний ключ localStorage остаётся: пока в базе записи нет, он и есть
         данные, а после переезда — снимок «как было до», то есть обратимость
         этой фазы. Переписывать и удалять его здесь нельзя категорически.

         `CWState.get()` синхронен: базу прочитал загрузчик ДО `App.init()`
         (см. низ файла). Тот же приём и по той же причине, что у `CWSender` и
         `CWTemplates` — модуль не умеет ждать, отрисовка идёт сразу. */
      /** Экземпляр CWState для этого модуля; ставится загрузчиком внизу файла.
       *  `null` = общий слой недоступен, работаем на прежнем ключе. */
      remote: null,
      /** Экземпляр CWSnapshots для истории контрольных точек (фаза 4);
       *  ставится загрузчиком внизу файла. `null` или недоступный слой =
       *  работаем на прежнем ключе `historyKey`, как до переезда. */
      history: null,
      source: 'legacy',

      /* ── Признак несохранённой ДОМЕННОЙ правки ─────────────────────────────
         `CWPersist.pending()` для этого не годится: он гаснет в момент
         ОТПРАВКИ записи (`doWrite()` ставит dirty=false до вызова write()), то
         есть задолго до подтверждения коммита. Вкладка с отклонённой записью
         выглядела бы чистой, и чужое состояние молча затёрло бы правку.

         `lastWrittenPayload` тоже не годится как признак подтверждённого: он
         означает «что эта вкладка ОТПРАВИЛА», на нём держатся снимки,
         unload-страж и currentStored(). Роли намеренно разделены. */
      domainBaselinePayload: null,   // от чего считаем правку
      lastConfirmedPayload: null,    // что ТОЧНО лежит в каноне
      degraded: false,
      conflict: false,

      /** Есть ли в памяти доменная правка, которой нет в baseline. */
      domainDirty() {
        if (this.domainBaselinePayload === null) return false;
        try { return JSON.stringify(App.state.app) !== this.domainBaselinePayload; }
        catch (e) { return true; }     // не смогли сравнить — считаем грязным
      },

      /** Разрешение на запись. НЕ available(): тот отвечает про прошлое. */
      canWrite() {
        const r = this.remote;
        return !!(r && typeof r.status === 'function' && r.status() === 'writable');
      },

      enterDegraded() {
        if (this.degraded) return;
        this.degraded = true;
        App.ui.applyDegraded(true);
        App.utils.toast(App.utils.t('msg_storage_readonly'));
      },
      enterConflict() {
        if (this.conflict) return;
        this.conflict = true;
        App.utils.toast(App.utils.t('msg_tab_conflict'));
      },
      clearConflict() { this.conflict = false; },

      load() {
        const usable = !!(this.remote && this.remote.available());
        let saved = usable ? this.remote.get() : null;
        let fromLegacy = false;
        if (saved === null || saved === undefined) {
          try { saved = localStorage.getItem(App.config.storageKey); } catch (e) { saved = null; }
          fromLegacy = !!saved;
        }
        this.source = usable ? 'db' : 'legacy';

        /* Легаси — вход миграции, а НЕ подтверждённые данные приложения.
           normalizeApp() всеяден и молча принял бы ЛЮБОЙ JSON-объект как
           «новые данные приложения» — структурно чужой легаси
           ({"foo":"bar"}) стал бы App.state.app, а оттуда `foo` уехал бы в
           канон при первом же save() обычного runtime, ДО того, как решение
           «мигрировать/удалить» вообще успело сработать. НАЙДЕНО ЖИВЫМ
           ПРОГОНОМ В CHROME: первый запуск корректно НЕ мигрировал такой
           легаси, но нормальный старт создавал канон, содержащий это `foo`.
           Поэтому валидность легаси проверяется ЗДЕСЬ, до migrate(), одним
           и тем же предикатом, что и решение о переносе ниже — вычисляется
           один раз, используется дважды. `null` = данные не из легаси,
           проверка неприменима (канон — не подвергается этой проверке). */
        let legacyValid = null;
        if (fromLegacy) {
          legacyValid = false;
          try { legacyValid = this.isValidPersistedState(JSON.parse(saved)); } catch (e) { legacyValid = false; }
        }

        try {
          this.lastWrittenPayload = saved || null;
          /* Подтверждённым считаем только то, что реально прочитано из канона.
             Данные из прежнего ключа — вход миграции, а не подтверждение. */
          if (usable && !fromLegacy) this.lastConfirmedPayload = saved || null;
          const trustedForApp = !!saved && (!fromLegacy || legacyValid);
          App.state.app = trustedForApp ? this.migrate(JSON.parse(saved)) : this.createDefaultData();
          this.publishSummary();
        } catch (error) {
          console.error('Storage load failed', error);
          App.state.app = this.createDefaultData();
          App.utils.toast('Storage reset.');
          return;
        }
        /* Переезд: данные нашлись только в старом ключе. Копируем их в базу
           как есть — без разбора и без нормализации, чтобы перенос нельзя было
           спутать со сменой модели. Старый ключ удаляется ТОЛЬКО после
           подтверждённой записи ЕЩЁ РАЗ проверенного на isValidPersistedState()
           содержимого (фаза F) — remote.migrated() доказывает лишь
           существование строки в канoне, не её пригодность, а сам исход
           writeOutcome() ничего не говорит о форме того, что записано:
           normalizeApp() всеяден и превратит любой мусор в валидное на вид
           пустое состояние. Ни один из этих двух фактов сам по себе не даёт
           права стирать единственную копию. */
        if (fromLegacy && this.source === 'db') {
          if (legacyValid) {
            /* Снимок перед необратимым переносом. Ждать его нельзя: `load()`
               синхронна, а после неё сразу идёт отрисовка. Промис снимка не
               отклоняется, отказ уходит в консоль — потерять из-за него сам
               перенос было бы хуже: старый ключ при этом остаётся на месте и
               остаётся полноценным путём отката. */
            this.snapshotForMigration();
            this.remote.writeOutcome(saved).then((outcome) => {
              if (outcome === 'written') {
                this.lastConfirmedPayload = saved;
                try { localStorage.removeItem(App.config.storageKey); } catch (e) { /* noop */ }
                return;
              }
              /* Отказ по ревизии: канон не тронут, легаси остаётся —
                 следующая загрузка повторит перенос. */
              if (outcome === 'refused') { this.enterConflict(); return; }
              this.enterDegraded();
            }).catch(() => this.enterDegraded());
          }
          /* Легаси не прошёл isValidPersistedState() — НЕ пишем в канон и НЕ
             удаляем ключ: испорченные/чужие данные лучше оставить как есть,
             их ещё можно достать руками, чем стереть безвозвратно. */
        } else if (usable && saved !== null && saved !== undefined && !fromLegacy) {
          /* Уже мигрировавшая установка (канон существовал ДО этой сессии —
             сам факт существования строки недостаточен). Если легаси-ключ ещё
             жив, убираем его — но ТОЛЬКО когда ОБЕ стороны валидны:
             - сам канон проходит isValidPersistedState();
             - И ОТДЕЛЬНО, само содержимое легаси-ключа ТОЖЕ проходит
               isValidPersistedState().
             НАЙДЕНО ЖИВЫМ ПРОГОНОМ: структурно чужой легаси ({"foo":"bar"})
             на первом запуске корректно не мигрирует (см. проверку выше) —
             но обычный runtime (App.init()/рендер) заводит валидный
             дефолтный канон в том же запуске. Проверка только канона на
             СЛЕДУЮЩЕМ запуске стёрла бы легаси, который был единственной
             копией чужого содержимого, а не дефолта. Валидность канона в
             одиночку НИКОГДА не даёт права удалить легаси. */
          let canonValid = false;
          try { canonValid = this.isValidPersistedState(JSON.parse(saved)); } catch (e) { canonValid = false; }
          if (canonValid) {
            let legacyRaw = null;
            try { legacyRaw = localStorage.getItem(App.config.storageKey); } catch (e) { legacyRaw = null; }
            let legacyRawValid = false;
            if (legacyRaw) {
              try { legacyRawValid = this.isValidPersistedState(JSON.parse(legacyRaw)); } catch (e) { legacyRawValid = false; }
            }
            if (legacyRawValid) { try { localStorage.removeItem(App.config.storageKey); } catch (e) { /* noop */ } }
          }
        }
      },
      /* ── Отложенная запись (shared/persist.js, фаза 1 миграции на CWDB) ──
         `save()` больше не пишет сама: она помечает состояние изменённым и
         ставит запись в очередь. Для всех 52 вызовов в этом файле ничего не
         меняется — функция по-прежнему синхронна и по-прежнему зовётся после
         каждой правки. Меняется только момент попадания на диск, и это ровно
         то свойство, ради которого фаза 1 существует: когда в фазе 2 писать
         начнёт `CWDB` (асинхронно), код вокруг переписывать не придётся.

         Полезная нагрузка собирается ЗДЕСЬ, в момент записи, а не в момент
         вызова `save()` — поэтому отложенная запись физически не может
         записать устаревшее состояние. */
      scheduler: null,
      persist() {
        if (this.scheduler) return this.scheduler;
        if (!self.CWPersist) return null;
        this.scheduler = self.CWPersist.create({
          name: 'circuit-planner',
          /* На закрытии вкладки пишем ЧЕРЕЗ ЗАЩИЩЁННЫЙ путь: если за время
             ожидания соседняя вкладка записала более свежие данные, наше
             устаревшее состояние их затрёт. Такое уже приводило к реальной
             потере данных при работе в двух вкладках. */
          write: (reason) => { if (reason === 'unload') this.saveIfOwnStateIsCurrent(); else this.writeNow(); },
        });
        return this.scheduler;
      },
      save() {
        const p = this.persist();
        /* Общий слой не приехал (офлайн-кэш старой версии) — пишем как раньше,
           немедленно. Молча терять данные из-за отсутствующего файла нельзя. */
        if (!p) { this.writeNow(); return; }
        p.schedule();
      },
      /** Записать немедленно, минуя очередь. Нужно там, где сразу после этого
       *  читается СОХРАНЁННОЕ значение, а не состояние в памяти. */
      flushNow(reason) {
        const p = this.persist();
        if (p) p.flush(reason || 'flush'); else this.writeNow();
      },
      /** Сводка для хаба (shared/summary.js, Ф5): ближайшие посещения. Только
       *  то, что хабу нужно; ошибка здесь не должна мешать сохранению. */
      publishSummary() {
        if (!self.CWSummary || !App.state.app) return;
        try {
          const today = self.CWSummary.today();
          const visits = (App.state.app.entries || []).map((entry) => {
            const event = App.data.getEventById(entry.eventId);
            if (!event?.visitType || !entry.start || !entry.end || entry.end < today) return null;
            return { title: entry.title || event.name || '', start: entry.start, end: entry.end };
          }).filter(Boolean).sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0)).slice(0, 10);
          self.CWSummary.publish('circuit-planner', { visits });
        } catch (e) { console.warn('CWSummary: сводка Клиндария не записана', e); }
      },
      writeNow() {
        try {
          this.snapshotIfDue();
          const payload = JSON.stringify(App.state.app);
          /* Фаза B: прежний ключ БОЛЬШЕ НЕ записывается. Он остаётся снимком
             «как было до переезда» и входом миграции — то есть читается, но
             канонические данные живут только в общей базе. Нет базы — режим
             только для чтения, а не запасная запись в localStorage. */
          if (this.source !== 'db' || !this.canWrite()) { this.enterDegraded(); return; }
          this.remote.writeOutcome(payload).then((outcome) => {
            if (outcome === 'written') { this.lastConfirmedPayload = payload; this.domainBaselinePayload = payload; this.clearConflict(); this.publishSummary(); return; }
            /* Отказ по ревизии: канон не тронут, правка жива в памяти, baseline
               НЕ сдвигается — иначе следующее чужое состояние сочло бы вкладку
               чистой и стёрло бы правку. */
            if (outcome === 'refused') { this.enterConflict(); return; }
            this.enterDegraded();
          }).catch(() => this.enterDegraded());
          // Remember exactly what this tab wrote, so the unload-time safety net can tell
          // "storage still holds my data" apart from "another tab has since written newer data".
          this.lastWrittenPayload = payload;
        } catch (error) {
          console.error('Storage save failed', error);
          App.utils.toast(App.utils.t('msg_storage_full'));
        }
      },
      // Used by the unload/hide safety net only. A plain save() there is dangerous: if another tab
      // saved newer data in the meantime, this tab's stale in-memory state would silently destroy
      // it. So only write if storage still matches what this tab itself last wrote (or if this tab
      // has genuinely newer unsaved changes relative to its own last write).
      saveIfOwnStateIsCurrent() {
        try {
          if (this.source === 'db') {
            /* Соседняя вкладка писала после нас — её данные новее, наше
               состояние устарело, и записывать его нельзя. Признак приезжает
               маячком в localStorage: запись в IndexedDB события `storage` не
               порождает, и без маячка соседства просто не видно. */
            if (this.remote.foreignWrote()) return;
            this.snapshotIfDue();
            const payload = JSON.stringify(App.state.app);
            /* Синхронное зеркало: `pagehide` не умеет ждать промис, поэтому
               блоб ложится в localStorage сразу, а запись в базу идёт следом.
               Не успеет — зеркало прочитается при следующей загрузке. */
            this.remote.writeSync(payload);
            this.lastWrittenPayload = payload;
            return;
          }
          /* Фаза B: канона нет — значит писать некуда. Прежний ключ на
             закрытии вкладки больше не получает канонических данных: ни
             записи, ни маячка, ни отметки «сохранено». */
          this.enterDegraded();
          return;
        } catch (error) {
          console.error('Guarded save failed', error);
        }
      },
      /**
       * Последнее ЗАПИСАННОЕ состояние — то, что снимок истории должен
       * сохранить перед очередной правкой.
       *
       * Раньше это читалось из localStorage напрямую. После переезда так
       * делать нельзя: под старым ключом лежит дореформенный снимок, и
       * история наполнялась бы одним и тем же днём переезда — бесшумно, ведь
       * записи в ней появляются исправно. Читаем то, что сами записали
       * последним; на первой загрузке это состояние из базы.
       */
      currentStored() {
        if (this.source === 'db') return this.lastWrittenPayload || null;
        try { return localStorage.getItem(App.config.storageKey); } catch (e) { return null; }
      },
      // Rolling checkpoint history so mistakes can be undone. Deliberately NOT a snapshot-per-edit
      // system (typing in any field would create dozens of snapshots per minute) — instead, at most
      // one checkpoint every few minutes, capturing the state as it was just BEFORE the next change,
      // capped to a small number of recent checkpoints to keep localStorage usage bounded.
      /**
       * Снимок состояния перед необратимой миграцией — в обход интервала.
       * `snapshotIfDue()` здесь не годится: он молча ничего не сделает, если
       * последний снимок свежий, а именно в этот момент копия нужна больше
       * всего.
       */
      /* ── Где лежит история (фаза 4 миграции на shared/db.js) ─────────────
         Пятнадцать контрольных точек — это пятнадцать ПОЛНЫХ блобов состояния
         рядом с самим состоянием; именно они и упирались в квоту localStorage.
         С фазы 4 они лежат в хранилище `snapshots` общей базы через
         `CWSnapshots`. Прежний ключ `historyKey` остаётся рабочим запасным
         путём: пока общий слой недоступен, всё идёт по-старому, поэтому обе
         ветки ниже живые, а не «одна на удаление». */

      /** Короткая шапка снимка для списка: считается ОДИН раз, при записи.
       *  Раньше окно истории разбирало каждый блоб заново на каждой отрисовке. */
      snapshotMeta(payload) {
        try {
          const data = JSON.parse(payload);
          return { events: (data.events || []).length, entries: (data.entries || []).length };
        } catch (error) { return null; }
      },
      /** Снимок текущего СОХРАНЁННОГО состояния, безусловно, без интервала. */
      checkpointNow(label) {
        const current = this.currentStored();
        if (!current) return Promise.resolve(null);   // нечего снимать: первая загрузка чистой установки
        const h = this.history;
        if (h && h.available()) {
          return h.add({ at: Date.now(), label: label || '', meta: this.snapshotMeta(current), payload: current });
        }
        /* Фаза B: в прежний ключ истории больше не пишем. Он остаётся доступен
           для чтения и восстановления, но новые контрольные точки живут только
           в общей базе. Недоступное хранилище снимков означает «точка не
           снята» — и это по-прежнему НЕ фатально: страховка не имеет права
           ронять то, ради чего заведена. */
        console.warn('Snapshot store unavailable — checkpoint skipped (non-fatal)');
        return Promise.resolve(null);
      },
      /**
       * Снимок состояния перед необратимой миграцией — в обход интервала.
       * `snapshotIfDue()` здесь не годится: он молча ничего не сделает, если
       * последний снимок свежий, а именно в этот момент копия нужна больше
       * всего.
       */
      snapshotForMigration() {
        /* Снимок берётся ИЗ ХРАНИЛИЩА, а с фазы 1 в очереди может лежать
           незаписанная правка — тогда в историю попало бы состояние старее
           того, что человек видит на экране. Догоняем очередь до снимка. */
        this.flushNow('snapshot');
        return this.checkpointNow('migration');
      },
      snapshotIfDue() {
        const now = Date.now();
        const h = this.history;
        if (h && h.available()) {
          /* `lastAt()` синхронен намеренно: этот метод вызывается ВНУТРИ
             записи состояния и ждать базу не может. Шапки снимков читаются
             один раз при запуске и живут в памяти. */
          if (now - h.lastAt() < App.config.snapshotIntervalMs) return;
          this.checkpointNow();
          return;
        }
        /* Фаза B: см. checkpointNow() — прежний ключ истории только читается. */
        console.warn('Snapshot store unavailable — periodic checkpoint skipped (non-fatal)');
      },
      /** Шапки снимков, НОВЫЕ → СТАРЫЕ: `{ id, at, meta }`. Блобы не поднимаются
       *  в память — окну истории нужны только дата и сводка. */
      getHistory() {
        const h = this.history;
        if (h && h.available()) return h.list();
        try {
          const raw = localStorage.getItem(App.config.historyKey);
          const history = raw ? JSON.parse(raw) : [];
          return history.map((snap, i) => ({
            id: 'legacy:' + i, at: snap.at, label: '', meta: this.snapshotMeta(snap.data),
          })).reverse();
        } catch (error) {
          console.error('Reading history failed', error);
          return [];
        }
      },
      /** Применить снимок к рабочему состоянию. Возвращает успех. */
      applySnapshot(payload) {
        try {
          App.state.app = this.migrate(JSON.parse(payload));
        } catch (error) {
          console.error('Restore failed', error);
          return false;
        }
        /* Восстановление — не рядовая правка: результат должен лежать на диске
           до того, как пользователь закроет вкладку или обновит страницу. */
        this.flushNow('restore');
        return true;
      },
      /**
       * Восстановление по идентификатору снимка (раньше был индекс в массиве).
       * Асинхронно: блоб лежит в базе и читается по требованию.
       */
      restoreSnapshot(id) {
        const h = this.history;
        if (h && h.available()) {
          return h.get(id).then((snap) => {
            if (!snap || typeof snap.payload !== 'string') return false;
            /* Само восстановление тоже должно быть отменяемым — снимаем
               контрольную точку с ТЕКУЩЕГО состояния, безусловно, в обход
               интервала. Ждём её: иначе состояние, которое вот-вот будет
               заменено, могло бы не успеть попасть в историю. */
            return this.checkpointNow('pre-restore').then(() => this.applySnapshot(snap.payload));
          });
        }
        let history;
        try {
          const raw = localStorage.getItem(App.config.historyKey);
          history = raw ? JSON.parse(raw) : [];
        } catch (error) { console.error('Reading history failed', error); return Promise.resolve(false); }
        const snap = history[Number(String(id).replace('legacy:', ''))];
        if (!snap) return Promise.resolve(false);
        /* Фаза B: предохранительная точка в прежний ключ больше не пишется.
           Восстановление старого снимка остаётся возможным, но применяется в
           КАНОНИЧЕСКОЕ хранилище — и только если оно доступно для записи.
           Иначе восстановление означало бы правку, которую некуда сохранить. */
        if (!this.canWrite()) { this.enterDegraded(); return Promise.resolve(false); }
        return this.checkpointNow('pre-restore').then(() => this.applySnapshot(snap.data));
      },
    },

    data: {
      ensureServiceYear(year) { if (!App.state.app.serviceYears[year]) App.state.app.serviceYears[year] = { weeks: {} }; return App.state.app.serviceYears[year]; },
      /**
       * Чтение события идёт через общий справочник (фаза 5, шаг 4а).
       *
       * Возвращается ОБЪЕДИНЁННОЕ представление: поля модуля (цвет,
       * расписание, тип визита, язык формуляра) плюс идентификация из
       * `CWDirectory`, если он прочитан. Сорок с лишним мест читают
       * `event.name` / `event.address` через эту точку — их правка не
       * потребовалась, и это была единственная причина сохранить воронку.
       *
       * ⚠️ Результат — КОПИЯ. Писать в него бесполезно и БЕСШУМНО: правка
       * никуда не доедет. Для изменения есть `getRawEventById()`.
       */
      getEventById(id) {
        const own = this.getRawEventById(id);
        return own ? App.shared.directory.merge(own) : null;
      },

      /** Сырая запись модуля. Только для тех, кто её МЕНЯЕТ. */
      getRawEventById(id) { return App.state.app.events.find((item) => item.id === id) || null; },

      /** Все события в объединённом виде — для списков, фильтров и выпадающих. */
      allEvents() { return (App.state.app.events || []).map((item) => App.shared.directory.merge(item)); },

      /**
       * `entry.title` — СНИМОК названия на момент создания записи, а не
       * ссылка. Поэтому переименование обязано пройтись по записям, иначе
       * письма, формуляры и сам календарь навсегда остались бы со старым
       * именем. Трогаются только записи, чей заголовок ещё СОВПАДАЕТ со
       * старым названием: правленное вручную остаётся как есть.
       *
       * Раньше это жило внутри `saveEventTemplate()`. Вынесено потому, что
       * переименование теперь может прийти и ИЗВНЕ — из справочника
       * (соседняя вкладка, в будущем соседний модуль). Логика починки
       * обязана ехать за названием: это прямое условие шага 4 из аудита.
       *
       * @returns {boolean} чинили ли хоть что-нибудь
       */
      /**
       * Собрания, у которых номер стоит в названии, а поле «Номер собрания»
       * пустое.
       *
       * ⚠️ Название НЕ трогается и трогаться не будет. По решению Алекса
       * «Warszawa-Ukraiński-Południe (19588)» — это ОФИЦИАЛЬНОЕ название
       * собрания целиком, в таком виде он его и пересылает собраниям.
       * Расщепление, которое аудит §3 держал как догадку, отменено не потому,
       * что оказалось ненадёжным, а потому что оно не нужно: разделять нечего.
       *
       * Заполняется только пустое поле. Расхождение (в названии один номер, в
       * поле другой) выносится отдельно и НЕ правится: это ошибка в данных, и
       * выбирать за человека, какой номер верный, здесь нельзя.
       *
       * @returns {{fill: Array, conflicts: Array}}
       */
      congNumberSuggestions() {
        const fill = [];
        const conflicts = [];
        if (typeof CWDirectory === 'undefined') return { fill, conflicts };
        (App.state.app.events || []).forEach((event) => {
          const parsed = CWDirectory.parseName(event.name);
          if (!parsed.congNumber) return;
          const own = String(event.congNumber || '').trim();
          if (!own) fill.push({ id: event.id, name: event.name, congNumber: parsed.congNumber });
          else if (own !== parsed.congNumber) {
            conflicts.push({ id: event.id, name: event.name, inName: parsed.congNumber, inField: own });
          }
        });
        return { fill, conflicts };
      },

      renameEntryTitles(eventId, oldName, newName) {
        const from = String(oldName == null ? '' : oldName);
        const to = String(newName == null ? '' : newName);
        if (!eventId || !from || !to || from === to) return false;
        let touched = false;
        (App.state.app.entries || []).forEach((entry) => {
          if (entry.eventId === eventId && entry.title === from) { entry.title = to; touched = true; }
        });
        return touched;
      },
      getServiceYearStats(sy) {
        const syStart = new Date(sy, App.config.serviceYearStartMonth, 1);
        const syEnd = new Date(sy + 1, App.config.serviceYearStartMonth, 0);
        const today = new Date(); today.setHours(0,0,0,0);
        const visitEvents = this.allEvents().filter((e) => e.visitType);
        const entriesInYear = (App.state.app.entries || []).filter((entry) => {
          const es = App.utils.parseLocalDate(entry.start), ee = App.utils.parseLocalDate(entry.end);
          return es && ee && App.utils.overlaps(es, ee, syStart, syEnd);
        });
        const visitEntries = entriesInYear.filter((entry) => { const ev = this.getEventById(entry.eventId); return ev?.visitType; });
        const done = visitEntries.filter((entry) => App.utils.parseLocalDate(entry.end) < today);
        const s302Sent = visitEntries.filter((e) => e.flags?.f302).length;
        const letterSent = visitEntries.filter((e) => e.flags?.letter).length;
        const visitedEventIds = new Set(visitEntries.map((e) => e.eventId));
        const unvisited = visitEvents.filter((ev) => !visitedEventIds.has(ev.id));
        return { syStart, syEnd, visitEvents, visitEntries, planned: visitEntries.length, done: done.length, s302Sent, letterSent, unvisited };
      },
      /**
       * R10 «Маршрут»: не-визитные события календаря (отпуск, Free week,
       * конгресс, школа…) — записи и недели с шаблоном без visitType,
       * пересекающие [from, to). Только чтение; координаты и `route` — из шаблона.
       */
      getRouteExtras(from, to) {
        const out = [];
        const add = (id, eventId, start, end) => {
          const ev = eventId ? this.getEventById(eventId) : null;
          if (!ev || ev.visitType || !start || !end || end < from || start >= to) return;
          out.push({ id, eventId, name: ev.name || '', start, end, lat: ev.lat, lng: ev.lng, route: ev.route || null });
        };
        (App.state.app.entries || []).forEach((e) => add('entry:' + e.id, e.eventId, e.start, e.end));
        Object.values(App.state.app.serviceYears || {}).forEach((sy) => {
          Object.values((sy && sy.weeks) || {}).forEach((w) => add('week:' + w.weekId, w.eventId, w.start, w.end));
        });
        return out;
      },
      /* Окно напоминаний — одно на окно «S302/письма», счётчик и «Обзор»
         (аудит 09, решение Алекса 28.11.2026). Письмо — как раньше: визит
         начался не раньше чем 3 дня назад. S-302 — пока не отмечен, но только
         у визитов текущего служебного года, чтобы старые годы не всплывали;
         3-дневный запас сохраняется и через 1 сентября. */
      reminderScope(start, today) {
        const daysUntil = Math.round((start - today) / 86400000);
        const recent = daysUntil >= -3;
        const sameYear = App.utils.getServiceYearForDate(start) === App.utils.getServiceYearForDate(today);
        return { daysUntil, letter: recent, s302: recent || sameYear };
      },
      getUpcomingReminders() {
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const items = [];
        (App.state.app.entries || []).forEach((entry) => {
          const event = this.getEventById(entry.eventId);
          const visitType = event?.visitType || '';
          if (!visitType) return; // reminders only apply to congregation/group/pregroup visits
          const start = App.utils.parseLocalDate(entry.start);
          if (!start) return;
          const scope = this.reminderScope(start, today);
          const daysUntil = scope.daysUntil;
          if (!scope.letter && !scope.s302) return;
          const needsS302 = scope.s302 && !entry?.flags?.f302;
          const needsLetter = scope.letter && !entry?.flags?.letter && daysUntil <= App.utils.letterReminderDays();
          if (!needsS302 && !needsLetter) return;
          items.push({ id: entry.id, title: entry.title || event?.name || App.utils.t('event'), start: entry.start, end: entry.end, daysUntil, needsS302, needsLetter, visitType });
        });
        return items.sort((a, b) => a.daysUntil - b.daysUntil);
      },
      getWeek(year, weekId) {
        const sy = this.ensureServiceYear(year); if (!sy.weeks[weekId]) { const start = App.utils.parseLocalDate(weekId); sy.weeks[weekId] = { id: weekId, weekId, start: App.utils.iso(start), end: App.utils.iso(App.utils.addDays(start, 6)), eventId: '', priority: 'normal', flagLetter: false, flagS302: false, note: '' }; }
        return sy.weeks[weekId];
      },
      getWeeksForYear(year) {
        const bounds = App.utils.serviceYearBounds(year); const weeks = []; let cursor = App.utils.startOfWeek(bounds.start); const end = App.utils.endOfWeek(bounds.end); while (cursor <= end) { weeks.push(this.getWeek(year, App.utils.weekIdForDate(cursor))); cursor = App.utils.addDays(cursor, 7); } return weeks;
      },
      addServiceYear(year) {
        const n = Number(year); if (!Number.isInteger(n) || n < 2000 || n > 2100) { App.utils.toast(App.utils.t('invalid_year')); return false; } this.ensureServiceYear(n); this.getWeeksForYear(n); App.store.save(); App.state.selectedYear = n; App.utils.toast(App.utils.t('added_year', { year: App.utils.serviceYearLabel(n) })); return true;
      },
      buildCalendarItemsForMonth(month, year) {
        const viewStart = new Date(year, month, 1); const viewEnd = new Date(year, month + 1, 0); const items = [];
        Object.values(App.state.app.serviceYears).forEach((serviceYear) => {
          Object.values(serviceYear.weeks || {}).forEach((week) => {
            if (!week.eventId) return; const start = App.utils.parseLocalDate(week.start); const end = App.utils.parseLocalDate(week.end); if (!start || !end) return; if (!App.utils.overlaps(start, end, viewStart, viewEnd)) return; const event = this.getEventById(week.eventId); items.push({ id:`week:${week.weekId}`, source:'week', start, end, eventId: week.eventId, title: event?.name || App.utils.t('event'), color: event?.color || '#1f7a45', note: week.note || '', flags: { f302: !!week.flagS302, letter: !!week.flagLetter }, refId: week.weekId });
          });
        });
        App.state.app.entries.forEach((entry) => {
          const start = App.utils.parseLocalDate(entry.start); const end = App.utils.parseLocalDate(entry.end); if (!start || !end) return; if (!App.utils.overlaps(start, end, viewStart, viewEnd)) return; const event = this.getEventById(entry.eventId); items.push({ id:`entry:${entry.id}`, source:'entry', start, end, eventId: entry.eventId, title: entry.title || event?.name || App.utils.t('event'), color: event?.color || '#1f7a45', note: entry.note || '', flags: { f302: !!entry?.flags?.f302, letter: !!entry?.flags?.letter }, refId: entry.id });
        });
        const filtered = App.state.calendarEventFilter === 'all' ? items : items.filter((item) => item.eventId === App.state.calendarEventFilter);
        return App.utils.uniqueBy(filtered, (item) => [item.eventId,item.title,item.note,item.start.toISOString().slice(0,10),item.end.toISOString().slice(0,10)].join('|')).sort((a,b) => a.start - b.start || a.end - b.end);
      },
      collectIcsItems(startDate, endDate) {
        const start = App.utils.parseLocalDate(startDate);
        const end = App.utils.parseLocalDate(endDate);
        if (!start || !end) return [];

        const entryItems = App.state.app.entries
          .filter((entry) => {
            const es = App.utils.parseLocalDate(entry.start);
            const ee = App.utils.parseLocalDate(entry.end);
            return es && ee && App.utils.overlaps(es, ee, start, end);
          })
          .map((entry) => {
            const event = this.getEventById(entry.eventId);
            return {
              uid: `entry:${entry.id || entry.start}`,
              visitType: event?.visitType || '',
              flags: { f302: !!entry?.flags?.f302, letter: !!entry?.flags?.letter },
              schedule: event?.schedule || '',
              title: entry.title || event?.name || App.utils.t('event'),
              description: entry.note || '',
              location: event?.address || '',
              start: entry.start,
              end: App.utils.iso(App.utils.addDays(App.utils.parseLocalDate(entry.end), 1))
            };
          });

        const weekItems = [];
        Object.values(App.state.app.serviceYears || {}).forEach((serviceYear) => {
          Object.values(serviceYear?.weeks || {}).forEach((week) => {
            if (!week?.eventId) return;
            const ws = App.utils.parseLocalDate(week.start);
            const we = App.utils.parseLocalDate(week.end);
            if (!ws || !we || !App.utils.overlaps(ws, we, start, end)) return;
            const event = this.getEventById(week.eventId);
            weekItems.push({
              uid: `week:${week.weekId || week.start}`,
              visitType: event?.visitType || '',
              flags: { f302: !!week.flagS302, letter: !!week.flagLetter },
              schedule: event?.schedule || '',
              title: event?.name || App.utils.t('event'),
              description: week.note || '',
              location: event?.address || '',
              start: week.start,
              end: App.utils.iso(App.utils.addDays(App.utils.parseLocalDate(week.end), 1))
            });
          });
        });

        return App.utils.uniqueBy([...entryItems, ...weekItems], (item) => [item.title,item.description,item.location,item.start,item.end].join('|'));
      },
      getCalendarItemById(itemId) {
        if (!itemId) return null; const [source, refId] = String(itemId).split(':');
        if (source === 'entry') {
          const entry = App.state.app.entries.find((item) => item.id === refId); if (!entry) return null; const event = this.getEventById(entry.eventId); return { id: itemId, source: 'entry', refId, eventId: entry.eventId, title: entry.title || event?.name || App.utils.t('event'), note: entry.note || '', resultNote: entry.resultNote || '', flags: { f302: !!entry?.flags?.f302, letter: !!entry?.flags?.letter }, start: entry.start, end: entry.end };
        }
        if (source === 'week') {
          let found = null;
          Object.values(App.state.app.serviceYears).forEach((sy) => { if (sy.weeks && sy.weeks[refId]) found = sy.weeks[refId]; });
          if (!found) return null; const event = this.getEventById(found.eventId); return { id: itemId, source: 'week', refId, eventId: found.eventId, title: event?.name || App.utils.t('event'), note: found.note || '', flags: { f302: !!found.flagS302, letter: !!found.flagLetter }, start: found.start, end: found.end };
        }
        return null;
      }
    },

    actions: {
      /* ГЛУБОКАЯ ССЫЛКА НА ЗАПИСЬ (J9a): `#calendar?entry=<id>`.
         Публичный контракт для соседних модулей (Журнал строит её через
         shared/planner.js). Экран по-прежнему берётся из части ДО `?` — как
         и ярлыки PWA; здесь разбирается только хвост. Id проверяется
         белым списком символов и ищется простым сравнением в данных:
         ни в селектор, ни в разметку он не попадает. Неизвестная, удалённая
         или кривая запись — модуль открывается как обычно, ничего не
         выдумывается. Сохранённые данные (в т.ч. settings.calendarView) не
         меняются — только состояние экрана этой вкладки. */
      entryIdFromHash(hash) {
        const raw = String(hash || '').replace(/^#/, '');
        const q = raw.indexOf('?');
        if (q < 0 || raw.slice(0, q) !== 'calendar') return null;
        let value = null;
        raw.slice(q + 1).split('&').forEach((pair) => {
          const i = pair.indexOf('=');
          if (value !== null || i < 0 || pair.slice(0, i) !== 'entry') return;
          try { value = decodeURIComponent(pair.slice(i + 1)); } catch (_) { value = ''; }
        });
        return value && /^[A-Za-z0-9._~@+-]{1,200}$/.test(value) ? value : null;
      },
      focusEntryFromHash(hash) {
        const id = this.entryIdFromHash(hash);
        if (!id) return false;
        const entry = (App.state.app.entries || []).find((item) => item && item.id === id);
        const start = entry ? App.utils.parseLocalDate(entry.start) : null;
        if (!start) return false;
        App.state.selectedScreen = 'calendar';
        App.state.calendarView = 'month';
        App.state.calendarEventFilter = 'all';
        App.state.calendarYear = start.getFullYear();
        App.state.calendarMonth = start.getMonth();
        /* Выбранный день перекрыл бы карточку записи деталями дня. */
        App.state.calendarSelectedDateIso = null;
        App.state.calendarDetailId = `entry:${entry.id}`;
        return true;
      },
      /* Единая точка открытия редактора собрания по id — используется и
         списком/карточками (data-edit-event), и маркером карты, чтобы клик
         по маркеру вёл в тот же самый редактор, а не в его копию. */
      openEventEditorFor(eventId) {
        const event = App.data.getEventById(eventId);
        App.state.editingEventId = event?.id || null;
        if (App.els.eventNameInput) App.els.eventNameInput.value = event?.name || '';
        if (App.els.eventColorInput) { App.els.eventColorInput.innerHTML = App.utils.colorOptionsHtml(event?.color || '#1f7a45'); App.els.eventColorInput.value = event?.color || '#1f7a45'; if (!App.els.eventColorInput.value) App.els.eventColorInput.selectedIndex = 0; }
        if (App.els.eventAddressInput) App.els.eventAddressInput.value = event?.address || '';
        if (App.els.eventScheduleInput) App.els.eventScheduleInput.value = event?.schedule || '';
        if (App.els.eventVisitTypeInput) App.els.eventVisitTypeInput.value = event?.visitType || '';
        App.ui.syncEventVisitFieldsVisibility();
        if (App.els.eventContactNameInput) App.els.eventContactNameInput.value = event?.contactName || '';
        if (App.els.eventContactPhoneInput) App.els.eventContactPhoneInput.value = event?.contactPhone || '';
        if (App.els.eventContactEmailInput) App.els.eventContactEmailInput.value = event?.contactEmail || '';
        if (App.els.eventContactNoteInput) App.els.eventContactNoteInput.value = event?.contactNote || '';
        if (App.els.eventCongNumberInput) App.els.eventCongNumberInput.value = event?.congNumber || '';
        App.state.editingEventCoords = (typeof event?.lat === 'number' && typeof event?.lng === 'number') ? { lat: event.lat, lng: event.lng } : null;
        App.ui.renderEventDistanceStatus();
        if (App.els.eventFormLanguageSelect) App.els.eventFormLanguageSelect.value = event?.formLanguage || '';
        if (App.els.eventRouteBaseSelect) App.els.eventRouteBaseSelect.value = event?.route?.base || 'auto';
        if (App.els.eventRouteAfterSelect) App.els.eventRouteAfterSelect.value = event?.route?.after || 'auto';
        App.ui.openModal(App.els.eventEditorModal);
        if (App.els.deleteEventBtn) App.els.deleteEventBtn.hidden = false;
        App.els.eventNameInput?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      },
      resetEventForm() {
        App.state.editingEventId = null;
        if (App.els.eventNameInput) App.els.eventNameInput.value = '';
        if (App.els.eventColorInput) {
          App.els.eventColorInput.innerHTML = App.utils.colorOptionsHtml('#1f7a45');
          App.els.eventColorInput.value = '#1f7a45';
          if (!App.els.eventColorInput.value) App.els.eventColorInput.selectedIndex = 0;
        }
        if (App.els.eventAddressInput) App.els.eventAddressInput.value = '';
        if (App.els.eventScheduleInput) App.els.eventScheduleInput.value = '';
        if (App.els.eventVisitTypeInput) App.els.eventVisitTypeInput.value = '';
        App.ui.syncEventVisitFieldsVisibility();
        if (App.els.eventContactNameInput) App.els.eventContactNameInput.value = '';
        if (App.els.eventContactPhoneInput) App.els.eventContactPhoneInput.value = '';
        if (App.els.eventContactEmailInput) App.els.eventContactEmailInput.value = '';
        if (App.els.eventContactNoteInput) App.els.eventContactNoteInput.value = '';
        if (App.els.eventCongNumberInput) App.els.eventCongNumberInput.value = '';
        App.state.editingEventCoords = null;
        if (App.els.eventDistanceStatus) App.els.eventDistanceStatus.textContent = '';
        if (App.els.eventFormLanguageSelect) App.els.eventFormLanguageSelect.value = '';
        if (App.els.eventRouteBaseSelect) App.els.eventRouteBaseSelect.value = 'auto';
        if (App.els.eventRouteAfterSelect) App.els.eventRouteAfterSelect.value = 'auto';
        if (App.els.deleteEventBtn) App.els.deleteEventBtn.hidden = true;
      },
      saveEventTemplate() {
        try {
          const name = App.els.eventNameInput?.value.trim(); if (!name) return App.utils.toast(App.utils.t('enter_event_name'));
          const payload = { id: App.state.editingEventId || App.utils.uid('evt'), name, color: App.utils.clampColor(App.els.eventColorInput?.value), address: App.els.eventAddressInput?.value.trim() || '', schedule: App.els.eventScheduleInput?.value.trim() || '', visitType: App.els.eventVisitTypeInput?.value || '', contactName: App.els.eventContactNameInput?.value.trim() || '', contactPhone: App.els.eventContactPhoneInput?.value.trim() || '', contactEmail: App.els.eventContactEmailInput?.value.trim() || '', contactNote: App.els.eventContactNoteInput?.value.trim() || '', congNumber: App.els.eventCongNumberInput?.value.trim() || '', lat: App.state.editingEventCoords?.lat ?? null, lng: App.state.editingEventCoords?.lng ?? null, formLanguage: App.els.eventFormLanguageSelect?.value || '' };
          const index = App.state.app.events.findIndex((event) => event.id === payload.id);
          /* R10: «Маршрут» шаблона. Будущие ключи `route` и ответы с экрана
             маршрута не теряются: берём прежний объект и меняем только base/after. */
          Object.assign(payload, App.store.routeField(Object.assign({}, index >= 0 ? App.state.app.events[index].route : null, { base: App.els.eventRouteBaseSelect?.value || 'auto', after: App.els.eventRouteAfterSelect?.value || 'auto' })));
          const oldName = index >= 0 ? App.state.app.events[index].name : null;
          if (index >= 0) App.state.app.events[index] = payload; else App.state.app.events.push(payload);
          // Dedup by id only — a content-based key here previously risked collapsing two
          // distinct events that happened to share name/color/address/schedule.
          App.state.app.events = App.utils.uniqueBy(App.state.app.events, (item) => item.id);
          // Renaming an event otherwise left every already-created visit entry showing the OLD name
          // forever (entry.title is only ever snapshotted from the event at save time, never
          // re-synced) — letters, S-302 forms, and the calendar itself would all keep showing it.
          // Only touch entries whose title still matches the old name, to avoid clobbering anything
          // that was somehow customized separately.
          if (oldName !== null) App.data.renameEntryTitles(payload.id, oldName, name);
          App.store.save();
          App.shared.directory.mirror(payload);
          this.resetEventForm(); App.ui.renderAll(); App.utils.toast(App.utils.t('event_template_saved'));
          App.ui.closeModal(App.els.eventEditorModal);
        } catch (err) {
          console.error('saveEventTemplate failed:', err);
          App.utils.toast(App.utils.t('msg_save_error', { error: err?.message || err }));
        }
      },
      /**
       * Удаление всех собраний. Тот же вопрос, что и у одиночного удаления, и
       * задаётся он ОДИН раз на всю пачку: пятнадцать окон подряд человек
       * закликает не глядя, и выбор перестанет быть выбором. Обойти развилку
       * здесь было бы легко и незаметно — «удалить все» унесло бы карточки
       * соседей молча, мимо только что принятого решения.
       */
      async deleteAllEventTemplates() {
        const total = App.state.app.events.length;
        if (!total) return;
        const shared = [];
        App.state.app.events.forEach((item) => {
          App.shared.directory.otherSources(item.id).forEach((moduleId) => {
            if (shared.indexOf(moduleId) < 0) shared.push(moduleId);
          });
        });
        if (shared.length) { App.ui.openEventDeleteModal({ eventId: null, name: '', modules: shared }); return; }
        if (!(await App.utils.confirm(App.utils.t('delete_all_events_confirm'), { danger: true }))) return;
        this.performDeleteAllEvents('detach');
      },

      /** @param {'detach'|'purge'} scope */
      performDeleteAllEvents(scope) {
        // Идентификаторы снимаются ДО очистки: после неё отвязывать нечего.
        App.state.app.events.forEach((item) => {
          if (scope === 'purge') App.shared.directory.purge(item.id);
          else App.shared.directory.forget(item.id);
        });
        App.state.app.events = [];
        App.state.app.entries = [];
        Object.values(App.state.app.serviceYears || {}).forEach((sy) => {
          Object.values(sy.weeks || {}).forEach((week) => { week.eventId = ''; });
        });
        App.state.editingEventId = null;
        App.state.calendarEventFilter = 'all';
        App.state.eventSearch = '';
        App.state.eventColorFilter = 'all';
        App.actions.resetEventForm();
        App.store.save();
        App.ui.renderAll();
        App.utils.toast(App.utils.t('delete_all_events_done'));
      },
      /**
       * Удаление собрания. Если карточку знает ещё какой-то модуль, область
       * удаления выбирает ЧЕЛОВЕК (решение Алекса от 16.08.2026, вариант Б):
       * зашитая политика здесь угадывала бы намерение. «Собрание
       * расформировано» и «чищу свой календарь» выглядят одинаково, а значат
       * противоположное.
       *
       * Никто больше карточку не знает — прежний одиночный вопрос (общий диалог),
       * лишнего экрана не появляется.
       */
      async deleteEventTemplate(eventId) {
        const event = App.data.getEventById(eventId);
        if (!event) return;
        const others = App.shared.directory.otherSources(eventId);
        if (others.length) { App.ui.openEventDeleteModal({ eventId, name: event.name, modules: others }); return; }
        if (!(await App.utils.confirm(`${App.utils.t('delete_template_confirm')}: ${event.name}?`, { danger: true }))) return;
        this.performEventDelete(eventId, 'detach');
      },

      /**
       * Собственно удаление. Отделено от вопроса намеренно: спрашивать и
       * удалять — разные обязанности, и после появления окна выбора у
       * удаления стало ДВА входа (кнопка и окно). Один общий путь означает,
       * что забыть, например, очистку недель служебного года можно только в
       * одном месте, а не в двух.
       *
       * @param {'detach'|'purge'} scope — убрать только отсюда или везде
       */
      /**
       * Заполнить пустые поля номера. Название не меняется, поэтому починка
       * заголовков записей здесь не нужна — снимок названия остаётся верным.
       *
       * Контрольная точка снимается ДО правки и в обход интервала: правка
       * затрагивает разом десяток собраний, и откатить её иначе было бы
       * нечем.
       */
      applyCongNumbers() {
        const { fill } = App.data.congNumberSuggestions();
        if (!fill.length) return Promise.resolve(0);
        return App.store.checkpointNow('congnumbers').then(() => {
          fill.forEach((item) => {
            const event = App.data.getRawEventById(item.id);
            if (!event) return;
            event.congNumber = item.congNumber;
            App.shared.directory.mirror(event);
          });
          App.store.save();
          App.ui.renderAll();
          return fill.length;
        });
      },

      performEventDelete(eventId, scope) {
        if (!App.data.getRawEventById(eventId)) return;
        App.state.app.events = App.state.app.events.filter((item) => item.id !== eventId);
        if (scope === 'purge') App.shared.directory.purge(eventId);
        else App.shared.directory.forget(eventId);
        App.state.app.entries = App.state.app.entries.filter((item) => item.eventId !== eventId);
        Object.values(App.state.app.serviceYears).forEach((sy) => {
          Object.values(sy.weeks || {}).forEach((week) => { if (week.eventId === eventId) week.eventId = ''; });
        });
        if (App.state.editingEventId === eventId) App.actions.resetEventForm();
        App.store.save();
        App.ui.renderAll();
        App.ui.closeModal(App.els.eventEditorModal);
        App.utils.toast(App.utils.t('delete_template'));
      },
      openCalendarEditorForCreate(dateIso) {
        App.state.calendarEditingTarget = { mode: 'create', source: 'entry', refId: null };
        App.ui.openCalendarEditor({ eventId: '', start: dateIso, end: dateIso, note: '' }, false);
      },
      openCalendarEditorForItem(itemId) {
        const item = App.data.getCalendarItemById(itemId); if (!item) return;
        App.state.calendarEditingTarget = { mode: 'edit', source: item.source, refId: item.refId };
        App.ui.openCalendarEditor(item, true);
      },
      async saveCalendarEditor() {
        const eventId = App.els.editorEventSelect?.value || ''; const start = App.els.editorStart?.value || ''; const end = App.els.editorEnd?.value || ''; const note = App.els.editorNoteInput?.value.trim() || '';
        const resultNote = App.els.editorResultInput?.value.trim() || '';
        const flagsInput = { f302: !!App.els.editorFlagS302?.checked, letter: !!App.els.editorFlagLetter?.checked };
        if (!eventId || !start || !end) return App.utils.toast(App.utils.t('choose_template_dates')); if (start > end) return App.utils.toast(App.utils.t('wrong_end_date'));
        const event = App.data.getEventById(eventId);
        const target = App.state.calendarEditingTarget || { mode: 'create', source: 'entry', refId: null };
        // Conflict detector: warn when another visit-type entry overlaps these dates.
        if (event?.visitType) {
          const ns = App.utils.parseLocalDate(start), ne = App.utils.parseLocalDate(end);
          const conflict = (App.state.app.entries || []).find((other) => {
            if (target.mode === 'edit' && target.source === 'entry' && other.id === target.refId) return false;
            const oe = App.data.getEventById(other.eventId); if (!oe?.visitType) return false;
            const os = App.utils.parseLocalDate(other.start), oed = App.utils.parseLocalDate(other.end);
            return os && oed && App.utils.overlaps(ns, ne, os, oed);
          });
          if (conflict) {
            const cTitle = conflict.title || App.data.getEventById(conflict.eventId)?.name || '';
            if (!(await App.utils.confirm(`${App.utils.t('conflict_warning')}\n\n${cTitle}: ${App.utils.prettyDate(conflict.start)} — ${App.utils.prettyDate(conflict.end)}\n\n${App.utils.t('conflict_proceed')}`))) return;
          }
        }
        if (target.mode === 'edit' && target.source === 'entry') {
          const entry = App.state.app.entries.find((item) => item.id === target.refId); if (entry) { const dateChanged = entry.start !== start; entry.eventId = eventId; entry.start = start; entry.end = end; entry.title = event?.name || App.utils.t('event'); entry.note = note; entry.flags = flagsInput; entry.resultNote = resultNote; if (dateChanged) entry.notified60 = false; }
        } else if (target.mode === 'edit' && target.source === 'week') {
          let week = null; Object.values(App.state.app.serviceYears).forEach((sy) => { if (sy.weeks && sy.weeks[target.refId]) week = sy.weeks[target.refId]; }); if (week) { week.eventId = eventId; week.start = start; week.end = end; week.note = note; }
        } else {
          App.state.app.entries.push({ id: App.utils.uid('entry'), eventId, start, end, title: event?.name || App.utils.t('event'), note, flags: flagsInput, resultNote, source: 'entry' });
        }
        App.state.app.entries = App.utils.uniqueBy(App.state.app.entries, (item) => item.id);
        App.store.save(); App.ui.closeCalendarEditor(); App.ui.renderAll(); App.utils.toast(App.utils.t('calendar_event_saved'));
      },
      deleteCalendarEditorItem() {
        const target = App.state.calendarEditingTarget; if (!target || target.mode !== 'edit') return;
        if (target.source === 'entry') {
          App.state.app.entries = App.state.app.entries.filter((item) => item.id !== target.refId);
        } else if (target.source === 'week') {
          Object.values(App.state.app.serviceYears).forEach((sy) => { if (sy.weeks && sy.weeks[target.refId]) { sy.weeks[target.refId].eventId = ''; sy.weeks[target.refId].note = ''; sy.weeks[target.refId].priority = 'normal'; sy.weeks[target.refId].flagLetter = false; sy.weeks[target.refId].flagS302 = false; } });
        }
        App.store.save(); App.ui.closeCalendarEditor(); App.ui.renderAll(); App.utils.toast(App.utils.t('calendar_event_deleted'));
      },
      toggleWeekSentFlag(year, weekId, flagName, checked) {
        const week = App.state.app.serviceYears?.[year]?.weeks?.[weekId];
        if (!week) return;
        if (flagName === 's302') week.flagS302 = !!checked;
        if (flagName === 'letter') week.flagLetter = !!checked;
        App.store.save();
        App.ui.renderCalendar();
      },
      toggleEntrySentFlag(entryId, flagName, checked) {
        const entry = App.state.app.entries.find((item) => item.id === entryId);
        if (!entry) return;
        if (!entry.flags) entry.flags = { f302: false, letter: false };
        if (flagName === 's302') entry.flags.f302 = !!checked;
        if (flagName === 'letter') entry.flags.letter = !!checked;
        App.store.save();
        App.ui.renderCalendar();
      },
      exportJson() {
        App.state.app.meta = App.state.app.meta || {};
        App.state.app.meta.lastBackupAt = new Date().toISOString();
        App.store.save();
        App.utils.downloadText(`circuit-planner-backup-${App.utils.iso(new Date())}.json`, JSON.stringify(App.state.app, null, 2), 'application/json;charset=utf-8');
      },
      downloadBackup() { this.exportJson(); },
      moveEntryToDate(entryId, targetIso) {
        const entry = App.state.app.entries.find((it) => it.id === entryId);
        const target = App.utils.parseLocalDate(targetIso);
        if (!entry || !target) return;
        const oldStart = App.utils.parseLocalDate(entry.start), oldEnd = App.utils.parseLocalDate(entry.end);
        if (!oldStart || !oldEnd) return;
        const span = App.utils.daysDiff(oldEnd, oldStart);
        entry.start = App.utils.iso(target);
        entry.end = App.utils.iso(App.utils.addDays(target, span));
        entry.notified60 = false;
        App.store.save();
        App.ui.renderAll();
        App.utils.toast(`${entry.title || App.utils.t('event')}: ${App.utils.prettyDate(entry.start)} — ${App.utils.prettyDate(entry.end)}`);
      },
      exportIcs() {
        let start = App.els.exportRangeStartInput?.value || App.utils.iso(new Date(App.state.calendarYear, App.state.calendarMonth, 1)); let end = App.els.exportRangeEndInput?.value || App.utils.iso(new Date(App.state.calendarYear, App.state.calendarMonth + 1, 0)); if (start > end) return App.utils.toast(App.utils.t('wrong_end_date'));
        /* Тот же фильтр, что у печати: тип и письмо/S-302 — из окна экспорта
           (у радиокнопок своё имя, иначе группа слилась бы с окном печати). */
        const filter = this.getPrintFilter(App.els.exportModal, 'icsMarks');
        if (!filter.types.size) return App.utils.toast(App.utils.t('print_f_none'));
        const items = App.data.collectIcsItems(start, end).filter((item) => this.printItemPasses(filter, item.visitType, item.flags));
        const esc = (v) => App.utils.icsEscape(v);
        const stamp = App.utils.icsStamp();
        const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Service Year Planner//RU//'];
        items.forEach((item) => {
          // Описание: тип визита и расписание первой строкой, ниже заметка.
          const head = [item.visitType ? App.utils.visitTypeLabel(item.visitType) : '', item.schedule].filter(Boolean).join(' · ');
          const description = [head, item.description].filter(Boolean).join('\n');
          lines.push('BEGIN:VEVENT', `UID:${App.utils.icsUid(item.uid)}`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${item.start.replace(/-/g,'')}`, `DTEND;VALUE=DATE:${item.end.replace(/-/g,'')}`, `SUMMARY:${esc(item.title)}`, `DESCRIPTION:${esc(description)}`, `LOCATION:${esc(item.location)}`, 'END:VEVENT');
        });
        lines.push('END:VCALENDAR');
        App.utils.downloadText(`service-year-planner-${start}-${end}.ics`, `${lines.map((l) => App.utils.icsFold(l)).join('\r\n')}\r\n`, 'text/calendar;charset=utf-8');
      },
      exportSingleEventIcs(itemId) {
        const item = App.data.getCalendarItemById(itemId); if (!item) return; const event = App.data.getEventById(item.eventId); App.utils.downloadText(`${App.utils.fileSlug(item.title || event?.name || 'event') || 'event'}.ics`, App.utils.makeSingleIcs(item, event), 'text/calendar;charset=utf-8');
      },
      /* Восстановление из файла (23.10.2026): всегда с подтверждением и
         контрольной точкой перед заменой — откат через «Историю изменений».
         Понимает прежние форматы: копию календаря, файл ручной синхронизации
         (schema service-year-planner-sync-v1) и старый sp-backup-v2. Полную
         копию Circuit Workspace (кнопка ⤓) восстанавливает хаб — там
         предохранительный снимок и сверка схемы общей базы. */
      importJson(file) {
        const clear = () => { if (App.els.importInput) App.els.importInput.value = ''; };
        if (!file) return;
        const reader = new FileReader();
        reader.onerror = () => { clear(); App.utils.toast(App.utils.t('import_failed')); };
        reader.onload = async () => {
          let parsed;
          try { parsed = JSON.parse(String(reader.result || '{}')); } catch (error) { clear(); App.utils.toast(App.utils.t('import_failed')); return; }
          clear();
          if (parsed && window.CWBackup && parsed.format === window.CWBackup.FORMAT) {
            if (await App.utils.confirm(App.utils.t('restore_in_hub'))) window.location.href = '../index.html#backupCard';
            return;
          }
          const isSync = !!parsed && parsed.schema === 'service-year-planner-sync-v1';
          const raw = isSync ? (parsed.payload || parsed.app || {}) : parsed;
          if (!(await App.utils.confirm(App.utils.t('restore_confirm'), { danger: true }))) return;
          Promise.resolve(App.store.checkpointNow('pre-import')).catch(() => null).then(() => {
            try {
              App.state.app = App.store.migrate(raw);
              App.store.save();
              const years = Object.keys(App.state.app.serviceYears).map(Number).sort((a,b) => a - b);
              const currentSY = App.utils.getServiceYearForDate(new Date());
              const preferredSY = years.includes(currentSY) ? currentSY : (years.length ? years[years.length - 1] : currentSY);
              App.state.selectedYear = preferredSY;
              // Make calendar show something from imported range
              const bounds = App.utils.serviceYearBounds(preferredSY);
              const now = new Date();
              const inRange = now >= bounds.start && now <= bounds.end;
              const showDate = inRange ? now : bounds.start;
              App.state.calendarYear = showDate.getFullYear();
              App.state.calendarMonth = showDate.getMonth();
              if (!inRange) { App.state.calendarView = 'year'; App.state.app.settings.calendarView = 'year'; }
              App.ui.renderAll();
              App.utils.toast(parsed?.schema === 'sp-backup-v2' ? App.utils.t('imported_backup') : App.utils.t('imported_json'));
            } catch (error) { console.error(error); App.utils.toast(App.utils.t('import_failed')); }
          });
        };
        reader.readAsText(file, 'utf-8');
      },
      /** Копия модуля — та же, что кнопка ⤓ в шапке (полная: с отправителем,
       *  шаблонами, историей и архивом). Без общего слоя — прежний JSON календаря. */
      backupModule() {
        if (window.CWBackup && typeof window.CWBackup.saveModule === 'function') {
          return window.CWBackup.saveModule('circuit-planner')
            .then(() => App.ui.renderSettings())
            .catch((error) => { console.error(error); App.utils.toast(App.utils.t('backup_failed')); });
        }
        this.exportJson();
        App.ui.renderSettings();
        return Promise.resolve();
      },
      /** Сброс: подтверждение → копия → контрольная точка → сброс. Отменяется
       *  через «Историю изменений»; отправитель, тексты и архив не затрагиваются. */
      resetAppSafely() {
        return App.utils.confirm(App.utils.t('reset_confirm2'), { danger: true }).then((yes) => {
          if (!yes) return false;
          return this.backupModule()
            .then(() => Promise.resolve(App.store.checkpointNow('pre-reset')).catch(() => null))
            .then(() => { this.resetApp(); return true; });
        });
      },
      resetApp() { App.state.app = App.store.createDefaultData(); const sy = App.utils.getServiceYearForDate(new Date()); App.data.addServiceYear(sy); App.store.save(); App.ui.renderAll(); App.utils.toast(App.utils.t('app_reset')); },
      openPdf() { if (App.els.pdfModal) App.els.pdfModal.hidden = false; },
      closePdf() { if (App.els.pdfModal) App.els.pdfModal.hidden = true; },
      /* Фильтр «Что печатать» (фаза 2, решение Алекса 20.10.2026). Читается из
         окна печати в момент печати и нигде не сохраняется — в данных и
         бэкапе его нет. Нет флажков в разметке — печатается всё, как раньше. */
      getPrintFilter(root = App.els.pdfModal, marksName = 'printMarks') {
        const kinds = ['congregation','group','pregroup','other'];
        const read = (attr, fallback) => { const boxes = root ? Array.from(root.querySelectorAll(`[${attr}]`)) : []; return boxes.length ? new Set(boxes.filter((b) => b.checked).map((b) => b.getAttribute(attr))) : new Set(fallback); };
        const types = read('data-print-type', kinds);
        const fields = read('data-print-field', ['type','schedule','address','note','flags']);
        const mark = root?.querySelector(`input[name="${marksName}"]:checked`)?.value || 'all';
        return { kinds, types, fields, mark, allTypes: kinds.every((k) => types.has(k)) };
      },
      printItemPasses(filter, visitType, flags = {}) {
        if (!filter.types.has(visitType || 'other')) return false;
        if (filter.mark === 'all') return true;
        if (!visitType) return false; // письмо и S-302 бывают только у посещений
        const sent = !!flags.letter && !!flags.f302;
        return filter.mark === 'sent' ? sent : !sent;
      },
      getPdfRange(type) {
        const monthStart = new Date(App.state.calendarYear, App.state.calendarMonth, 1);
        const monthEnd = new Date(App.state.calendarYear, App.state.calendarMonth + 1, 0);
        const sy = App.utils.getServiceYearForDate(monthStart);
        const bounds = App.utils.serviceYearBounds(sy);
        let start = App.utils.iso(monthStart), end = App.utils.iso(monthEnd);
        if (['custom-range','custom-range-calendar'].includes(type)) { start = App.els.pdfRangeStartInput?.value || start; end = App.els.pdfRangeEndInput?.value || end; }
        if (type === 'half-year-agenda') end = App.utils.iso(new Date(App.state.calendarYear, App.state.calendarMonth + 6, 0));
        if (['year-agenda','year-overview','visits-schedule'].includes(type)) { start = App.utils.iso(bounds.start); end = App.utils.iso(bounds.end); }
        return { start, end, sy };
      },
      collectPrintItems(startIso, endIso) {
        const start = App.utils.parseLocalDate(startIso), end = App.utils.parseLocalDate(endIso), items = [];
        if (!start || !end) return items;
        Object.values(App.state.app.serviceYears || {}).forEach((serviceYear) => Object.values(serviceYear?.weeks || {}).forEach((week) => {
          if (!week?.eventId) return;
          const ws = App.utils.parseLocalDate(week.start), we = App.utils.parseLocalDate(week.end);
          if (!ws || !we || !App.utils.overlaps(ws, we, start, end)) return;
          const event = App.data.getEventById(week.eventId);
          items.push({ source:'week', id:`week:${week.weekId}`, title:event?.name || App.utils.t('event'), start:week.start, end:week.end, startDate:ws, endDate:we, note:week.note || '', color:event?.color || '#1f7a45', address:event?.address || '', schedule:event?.schedule || '', visitType:event?.visitType || '', flags:{ f302:!!week.flagS302, letter:!!week.flagLetter } });
        }));
        (App.state.app.entries || []).forEach((entry) => {
          const es = App.utils.parseLocalDate(entry.start), ee = App.utils.parseLocalDate(entry.end);
          if (!es || !ee || !App.utils.overlaps(es, ee, start, end)) return;
          const event = App.data.getEventById(entry.eventId);
          items.push({ source:'entry', id:`entry:${entry.id}`, title:entry.title || event?.name || App.utils.t('event'), start:entry.start, end:entry.end, startDate:es, endDate:ee, note:entry.note || '', color:event?.color || '#1f7a45', address:event?.address || '', schedule:event?.schedule || '', visitType:event?.visitType || '', flags:{ f302:!!entry?.flags?.f302, letter:!!entry?.flags?.letter } });
        });
        return App.utils.uniqueBy(items, (item) => [item.source,item.title,item.start,item.end,item.note,item.address].join('|')).sort((a,b) => a.startDate - b.startDate || a.endDate - b.endDate || String(a.title).localeCompare(String(b.title)));
      },
      buildPrintHtml(type) {
        const range = this.getPdfRange(type);
        if (range.start > range.end) { App.utils.toast(App.utils.t('wrong_end_date')); return ''; }
        const filter = this.getPrintFilter();
        if (!filter.types.size) { App.utils.toast(App.utils.t('print_f_none')); return ''; }
        const items = this.collectPrintItems(range.start, range.end).filter((it) => this.printItemPasses(filter, it.visitType, it.flags));
        const esc = (v) => App.utils.escapeHtml(v);
        const titles = { 'month-grid':App.utils.t('month_grid'), 'custom-range-calendar':App.utils.t('period_calendar'), 'month-agenda':App.utils.t('month_list'), 'half-year-agenda':App.utils.t('half_year'), 'year-agenda':App.utils.t('year_events'), 'custom-range':App.utils.t('list_period'), 'year-overview':App.utils.t('year_overview'), 'visits-schedule':App.utils.t('visits_schedule') };
        const title = titles[type] || App.utils.t('pdf_print');
        const flags = (f={}) => [f.letter ? App.utils.t('letter_short') : '', f.f302 ? App.utils.t('s302_short') : ''].filter(Boolean).map((x)=>`<span class="flag">${esc(x)}</span>`).join(' ');
        /* Печать «линиями» (решение Алекса 20.10.2026). Событие — одна цветная
           полоса через свои дни, а не название, повторённое в каждой клетке.
           Три вида: календарь (month-grid, custom-range-calendar), список без
           таблицы (agenda-типы) и год на одном листе (year-overview).
           Даты сравниваются номером суток (UTC от локальной даты) — так
           разница дат не плывёт на переходе на летнее время. */
        const dayNo = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
        const spans = items.map((it) => ({ it, s: dayNo(it.startDate), e: dayNo(it.endDate), num: 0 }));
        const shortFmt = (() => { try { return new Intl.DateTimeFormat(App.utils.lang(), { day:'numeric', month:'short' }); } catch (_) { return new Intl.DateTimeFormat('ru', { day:'numeric', month:'short' }); } })();
        const shortRange = (a, b) => {
          if (dayNo(a) === dayNo(b)) return shortFmt.format(a);
          try { if (typeof shortFmt.formatRange === 'function') return shortFmt.formatRange(a, b); } catch (_) {}
          return `${shortFmt.format(a)} – ${shortFmt.format(b)}`;
        };
        /* Цвет надписи на полосе: цвет события выбирает пользователь, светлый
           фон с белым текстом не читается. */
        const inkOn = (color) => {
          const c = App.utils.clampColor(color);
          const lum = (0.2126 * parseInt(c.slice(1, 3), 16) + 0.7152 * parseInt(c.slice(3, 5), 16) + 0.0722 * parseInt(c.slice(5, 7), 16)) / 255;
          return lum > 0.6 ? '#16251d' : '#ffffff';
        };
        /* Недели месяца: номера дней (0 — вне месяца) и куски полос. Куски
           раскладываются по дорожкам, чтобы пересекающиеся события не
           наезжали друг на друга. spans уже отсортированы по началу. */
        const monthWeeks = (year, month) => {
          const first = dayNo(new Date(year, month, 1));
          const dim = new Date(year, month + 1, 0).getDate();
          const lead = (new Date(year, month, 1).getDay() + 6) % 7;
          const weeks = [];
          for (let day = 1 - lead; day <= dim; day += 7) {
            const lo = first + Math.max(1, day) - 1, hi = first + Math.min(dim, day + 6) - 1, w0 = first + day - 1;
            const days = Array.from({ length: 7 }, (_, i) => (day + i >= 1 && day + i <= dim ? day + i : 0));
            const lanes = [], segs = [];
            spans.forEach((sp) => {
              const s = Math.max(sp.s, lo), e = Math.min(sp.e, hi);
              if (s > e) return;
              const c0 = s - w0, c1 = e - w0;
              let lane = lanes.findIndex((busyTo) => busyTo < c0);
              if (lane < 0) { lane = lanes.length; lanes.push(c1); } else lanes[lane] = c1;
              segs.push({ sp, c0, len: c1 - c0 + 1, lane });
            });
            weeks.push({ days, segs, laneCount: Math.max(1, lanes.length), year, month });
          }
          return weeks;
        };
        const bar = (seg, dayH, laneH, text, cls = '') => {
          const c = App.utils.clampColor(seg.sp.it.color);
          return `<div class="bar${cls}" style="left:calc(${(seg.c0 / 7 * 100).toFixed(4)}% + 2px);width:calc(${(seg.len / 7 * 100).toFixed(4)}% - 4px);top:${dayH + seg.lane * laneH}px;background:${c};color:${inkOn(c)}">${text}</div>`;
        };
        const dowRow = (cls) => `<div class="${cls}">${App.utils.dayNames().map((d) => `<span>${esc(d)}</span>`).join('')}</div>`;
        const weekDays = (w) => w.days.map((n) => `<span>${n || ''}</span>`).join('');
        /* Лист-календарь (виды «месяц» и «период»): номер недели ISO в углу
           первой клетки и праздники — красным числом (если в настройках
           включено «Показывать праздники»). Мини-месяцы года остаются
           без этого: клетка в 8px не вмещает ни то, ни другое. */
        const richWeekDays = (w) => {
          const idx = w.days.findIndex((n) => n);
          const monday = new Date(w.year, w.month, w.days[idx] - idx);
          return w.days.map((n, i) => {
            const names = n ? App.utils.getHolidayNames(`${w.year}-${String(w.month + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`) : null;
            const wk = i === 0 ? `<i class="wk">${esc(App.utils.t('print_week_short'))} ${App.utils.weekNumber(monday)}</i>` : '';
            return `<span${names ? ' class="hol"' : ''}>${n || ''}${wk}</span>`;
          }).join('');
        };
        const monthHolidays = (year, month) => {
          const dim = new Date(year, month + 1, 0).getDate(), out = [];
          for (let d = 1; d <= dim; d++) {
            const names = App.utils.getHolidayNames(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
            if (names) out.push(`${d}. ${esc(names.join(' / '))}`);
          }
          return out.length ? `<div class="lc-hol">${out.join(' · ')}</div>` : '';
        };
        const rangeMonths = () => {
          const start = App.utils.parseLocalDate(range.start), end = App.utils.parseLocalDate(range.end), months = [];
          let cur = new Date(start.getFullYear(), start.getMonth(), 1);
          const last = new Date(end.getFullYear(), end.getMonth(), 1);
          while (cur <= last) { months.push({ month:cur.getMonth(), year:cur.getFullYear() }); cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1); }
          return months;
        };
        // Вид 1 — календарь: месяц на всю ширину листа, событие одной полосой.
        const calendar = () => rangeMonths().map(({ month, year }) => `<section class="lc-month"><h2>${esc(App.utils.monthName(month))} ${year}</h2>${dowRow('lc-dow')}${monthWeeks(year, month).map((w) => `<div class="lc-week" style="height:${22 + w.laneCount * 21}px">${richWeekDays(w)}${w.segs.map((sg) => bar(sg, 22, 21, esc(sg.sp.it.title))).join('')}</div>`).join('')}${monthHolidays(year, month)}</section>`).join('');
        // Вид 2 — список: две строки на событие, пустые поля не печатаются.
        const agenda = () => {
          if (!items.length) return `<div class="empty">${esc(App.utils.t('no_events_month'))}</div>`;
          let lastKey = '';
          return `<div class="ls">${items.map((it) => {
            const key = `${it.startDate.getFullYear()}-${it.startDate.getMonth()}`;
            const head = key !== lastKey ? `<div class="ls-month">${esc(App.utils.monthName(it.startDate.getMonth()))} ${it.startDate.getFullYear()}</div>` : '';
            lastKey = key;
            const sub = [filter.fields.has('type') && it.visitType ? App.utils.visitTypeLabel(it.visitType) : '', filter.fields.has('schedule') ? it.schedule : '', filter.fields.has('address') ? it.address : '', filter.fields.has('note') ? it.note : ''].filter(Boolean).map((x) => esc(x)).join(' · ');
            return `${head}<div class="ls-row"><div class="ls-date">${esc(shortRange(it.startDate, it.endDate))}</div><div class="ls-main"><div class="ls-title"><span class="dot" style="background:${App.utils.clampColor(it.color)}"></span>${esc(it.title)}</div>${sub ? `<div class="ls-sub">${sub}</div>` : ''}</div><div class="ls-flags">${filter.fields.has('flags') ? flags(it.flags) : ''}</div></div>`;
          }).join('')}</div>`;
        };
        /* Вид 3 — год на одном листе: 12 мини-месяцев, название прямо на
           полосе. Событие короче 3 дней на мини-месяце не подписать: на
           полосе номер, под календарём — «Расшифровка» только для них. */
        const overview = () => {
          const start = App.utils.parseLocalDate(range.start);
          spans.forEach((sp) => { sp.num = 0; });
          const notes = spans.filter((sp) => sp.e - sp.s + 1 < 3);
          notes.forEach((sp, i) => { sp.num = i + 1; });
          const grid = Array.from({ length: 12 }, (_, k) => new Date(start.getFullYear(), start.getMonth() + k, 1)).map((m) => `<section class="yr-month"><h2>${esc(App.utils.monthName(m.getMonth()))} ${m.getFullYear()}</h2>${dowRow('yr-dow')}${monthWeeks(m.getFullYear(), m.getMonth()).map((w) => `<div class="yr-week" style="height:${12 + w.laneCount * 13}px">${weekDays(w)}${w.segs.map((sg) => (sg.sp.num ? bar(sg, 12, 13, String(sg.sp.num), ' num') : bar(sg, 12, 13, sg.len >= 3 ? esc(sg.sp.it.title) : ''))).join('')}</div>`).join('')}</section>`).join('');
          const key = notes.length ? `<div class="yr-key"><h3>${esc(App.utils.t('print_breakdown'))}</h3><div class="yr-key-list">${notes.map((sp) => { const c = App.utils.clampColor(sp.it.color); return `<span class="yr-key-item"><span class="yr-num" style="background:${c};color:${inkOn(c)}">${sp.num}</span><strong>${esc(shortRange(sp.it.startDate, sp.it.endDate))}</strong> ${esc(sp.it.title)}</span>`; }).join('')}</div></div>` : '';
          return `<div class="yr-grid">${grid}</div>${key}`;
        };
        const visitsSchedule = () => {
          const rows = (App.state.app.entries || []).map((entry) => ({ entry, event: App.data.getEventById(entry.eventId) }))
            .filter(({ entry, event }) => {
              if (!event?.visitType) return false;
              if (!this.printItemPasses(filter, event.visitType, entry.flags)) return false;
              const es = App.utils.parseLocalDate(entry.start), ee = App.utils.parseLocalDate(entry.end);
              return es && ee && App.utils.overlaps(es, ee, App.utils.parseLocalDate(range.start), App.utils.parseLocalDate(range.end));
            })
            .sort((a, b) => String(a.entry.start).localeCompare(String(b.entry.start)));
          return rows.length ? `<table><thead><tr><th>№</th><th>${esc(App.utils.t('range_start'))}</th><th>${esc(App.utils.t('range_end'))}</th><th>${esc(App.utils.t('event'))}</th><th>${esc(App.utils.t('visit_type'))}</th><th>S-302</th><th>${esc(App.utils.t('letter_short'))}</th><th>${esc(App.utils.t('note'))}</th></tr></thead><tbody>${rows.map(({ entry, event }, i) => `<tr><td>${i + 1}</td><td>${esc(App.utils.prettyDateLong(entry.start))}</td><td>${esc(App.utils.prettyDateLong(entry.end))}</td><td><span class="dot" style="background:${App.utils.clampColor(event.color)}"></span>${esc(entry.title || event.name)}</td><td>${esc(App.utils.visitTypeLabel(event.visitType))}</td><td>${entry.flags?.f302 ? '✓' : '—'}</td><td>${entry.flags?.letter ? '✓' : '—'}</td><td>${esc(entry.note || '')}</td></tr>`).join('')}</tbody></table>` : `<div class="md-empty">${esc(App.utils.t('no_events_month'))}</div>`;
        };
        const body = (type === 'month-grid' || type === 'custom-range-calendar') ? calendar() : type === 'year-overview' ? overview() : type === 'visits-schedule' ? visitsSchedule() : agenda();
        // Лист говорит сам, что на нём отфильтровано: «только группы», «нужно отправить».
        const filterParts = [filter.allTypes ? '' : filter.kinds.filter((k) => filter.types.has(k)).map((k) => (k === 'other' ? App.utils.t('print_f_other') : App.utils.visitTypeLabel(k))).join(', '), filter.mark === 'todo' ? App.utils.t('print_f_todo') : filter.mark === 'sent' ? App.utils.t('print_f_sent') : ''].filter(Boolean);
        const label = `${App.utils.prettyDateLong(App.utils.parseLocalDate(range.start))} — ${App.utils.prettyDateLong(App.utils.parseLocalDate(range.end))}${filterParts.length ? ' · ' + filterParts.join(' · ') : ''}`;
        /* Возвращается НЕ готовый документ, а его части: окно, <head> и
           отправку на печать собирает CWPrint.document(). Раньше здесь
           склеивался весь HTML целиком, вместе с копией того же каркаса,
           что и в композере.

           Календарь — не письмо, поэтому почти вся типографика общего слоя
           здесь переопределяется: своя гарнитура, свой кегль, свои поля.
           Правила модуля идут ПОСЛЕ общих, поэтому переопределение работает
           без !important. `@page` уехал в параметр `page`. */
        return {
          title,
          css: /* line-height и font-weight ОБЯЗАТЕЛЬНЫ, хотя в прежнем документе их не
               было: общий слой задаёт типографику сокращённым `font:`, а оно
               сбрасывает оба свойства заодно. Без явного сброса в календарь
               протекала письмовая интерлиньяж 1.62 — поймано сравнением бумаги. */
            'body{font-family:Segoe UI,Arial,sans-serif;color:#16251d;margin:0;padding:22px;background:#fff;font-size:12px;font-weight:400;line-height:normal}'
            /* Без exact браузер по умолчанию не печатает фон — полосы и точки
               пропали бы с бумаги, если в диалоге выключена «Фоновая графика». */
            + '*{-webkit-print-color-adjust:exact;print-color-adjust:exact}'
            + 'h1{font-size:22px;margin:0 0 6px}h2{font-size:16px;margin:0 0 10px}'
            + '.meta{color:#566;margin-bottom:18px}'
            + '.dot{display:inline-block;width:8px;height:8px;border-radius:999px;margin-right:5px}'
            + '.flag{display:inline-block;border:1px solid #ccd8d0;border-radius:999px;padding:1px 5px;margin-left:3px;font-size:10px}'
            + '.bar{position:absolute;box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}'
            + '.lc-month{break-inside:avoid;margin-bottom:18px}'
            + '.lc-month h2{margin-bottom:6px}'
            + '.lc-dow,.lc-week,.yr-dow,.yr-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}'
            + '.lc-dow span{padding:0 6px 3px;font-size:10px;font-weight:600;color:#667;text-transform:uppercase}'
            + '.lc-week{position:relative;border-top:1px solid #c9d4cd}'
            + '.lc-week:last-child{border-bottom:1px solid #c9d4cd}'
            + '.lc-week span{padding:4px 6px;border-left:1px solid #dde6e0;font-weight:700;font-size:11px}'
            + '.lc-week span:nth-of-type(7){border-right:1px solid #dde6e0}'
            + '.lc-week span:nth-of-type(n+6){background:#f6f8f7}'
            + '.lc-week span{position:relative}.lc-week span.hol{color:#b3261e}'
            + '.lc-week i.wk{position:absolute;right:4px;top:4px;font-style:normal;font-weight:400;font-size:8px;color:#8a949c}'
            + '.lc-hol{margin-top:4px;font-size:9.5px;color:#b3261e}'
            + '.lc-week .bar{height:18px;line-height:18px;font-size:11px;border-radius:9px;padding:0 9px}'
            + '.ls-month{margin-top:14px;padding-bottom:4px;border-bottom:1.5px solid #16251d;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;break-after:avoid}'
            + '.ls-row{display:flex;gap:12px;padding:8px 0;border-bottom:1px solid #e3e9e5;break-inside:avoid}'
            + '.ls-date{width:110px;flex:none;font-weight:700;font-size:13px}'
            + '.ls-main{flex:1;min-width:0}'
            + '.ls-title{font-weight:600;font-size:13px}'
            + '.ls-sub{padding-left:13px;margin-top:2px;color:#556;font-size:11px}'
            + '.ls-flags{flex:none;white-space:nowrap}'
            + '.yr-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));column-gap:16px;row-gap:10px}'
            + '.yr-month{break-inside:avoid}'
            + '.yr-month h2{font-size:11px;margin:0 0 2px}'
            + '.yr-dow span{padding-left:3px;font-size:8px;font-weight:600;color:#667;text-transform:uppercase}'
            + '.yr-week{position:relative;border-top:1px solid #dde6e0}'
            + '.yr-week span{padding-left:3px;font-size:8.5px;line-height:11px}'
            + '.yr-week span:nth-of-type(n+6){color:#667}'
            + '.yr-week .bar{height:11px;line-height:11px;font-size:8px;border-radius:6px;padding:0 4px}'
            + '.yr-week .bar.num{padding:0;text-align:center}'
            + '.yr-key{margin-top:10px;padding-top:6px;border-top:1.5px solid #16251d;break-inside:avoid}'
            + '.yr-key h3{margin:0 0 5px;font-size:10px;letter-spacing:.08em;text-transform:uppercase}'
            + '.yr-key-list{display:flex;flex-wrap:wrap;gap:4px 24px;font-size:11px}'
            + '.yr-key-item{display:inline-flex;align-items:center;gap:6px}'
            + '.yr-num{display:inline-block;width:15px;height:15px;border-radius:8px;font-size:9px;font-weight:700;line-height:15px;text-align:center}'
            + 'table{width:100%;border-collapse:collapse}'
            + 'th,td{border:1px solid #ccd8d0;padding:7px;text-align:left;vertical-align:top}'
            + 'th{background:#eef5f0}'
            + '.empty{border:1px dashed #ccd8d0;border-radius:10px;padding:20px;text-align:center;color:#667}'
            + '@media print{body{padding:0}}',

          body: `<h1>${esc(title)}</h1><div class="meta">${esc(label)} · Клиндарий</div>${body}`,
          /* Список читается в книжной; календарю, году и графику КС нужна ширина. */
          page: ['month-agenda','half-year-agenda','year-agenda','custom-range'].includes(type) ? 'A4' : 'A4 landscape',
        };
      },
      doPrint() {
        const doc = this.buildPrintHtml(App.state.pdfExportType || 'month-grid');
        /* Пустая строка — сигнал «диапазон задан неверно», тост уже показан
           внутри buildPrintHtml. Проверять надо ДО closePdf(), иначе диалог
           закроется, а печатать нечего. */
        if (!doc) return;
        this.closePdf();
        /* Заблокированное окно — это отказ, а не повод напечатать что-нибудь
           ещё. Раньше здесь стоял откат на window.print(): на бумагу уходил
           ЭКРАН приложения вместо календаря, то есть лист выглядел как успех,
           но содержал не то. См. docs/print/01-audit.md, §2.2. */
        CWPrint.document({
          title: doc.title,
          lang: App.utils.lang(),
          css: doc.css,
          /* Ориентацию выбирает вид (doc.page): календарю, году и графику КС
             нужна альбомная, списку — книжная. Узкие поля — свойство печати
             календаря; общий слой по умолчанию даёт письмовые 28/20 мм. */
          page: { size: doc.page || 'A4 landscape', margin: '10mm' },
          html: doc.body,
          onBlocked: () => App.utils.toast(App.utils.t('docs_print_blocked')),
        });
      }
    },

    ui: {
      cacheElements() {
        [
          'appRoot','desktopNav','toastWrap','offlineBanner','sideStatus','screenTitle','screenSubtitle','nextVisitPill','nextVisitPillName','nextVisitPillDate','nextVisitPillType','nextVisitPillRange','nextVisitPillLetter','nextVisitPillS302','letterDuePill','letterDuePillName','letterDuePillMeta','letterDuePillStatus',
          'eventEditorModal','eventEditorCloseBtn',
          'monthLabel','calendarRangeLabel','calendarGrid','prevMonthBtn','todayMonthBtn','nextMonthBtn',
          'calendarYearSelect','calendarLayoutPresetSelect','layoutPresetSelect','calendarEditor','editorTitle',
          'editorMeta','editorEventSelect','editorStart','editorEnd','editorReadonly','editorCloseBtn',
          'editorCancelBtn','editorDeleteBtn','editorSaveBtn','calendarServiceYearLabel',
          'calendarSideTitle','calendarSideMeta','calendarSideDetails','calendarSideCountdownRow','calendarSideCountdown','countdownUnitSelect',
          'toggleTeamPanelBtn','calendarLayout','eventsList','eventSearchInput','eventColorFilter','eventVisitFilter','deleteAllEventsBtn','eventsListCount','eventsViewListBtn','eventsViewCardsBtn','eventsOverflowMenu','eventNameInput','eventColorInput','eventAddressInput',
          'eventsPanelLayout','eventsMapPane','eventsMapContainer','eventsMapEmpty','showMapBtn',
          'eventScheduleInput','resetEventBtn','saveEventBtn','deleteEventBtn','newEventBtn','eventVisitTypeInput','eventContactNameInput','eventContactPhoneInput','eventContactEmailInput','eventContactNoteInput','editorFlagsRow','editorFlagS302','editorFlagLetter',
          'fillCongNumbersBtn','fillNumbersModal','fillNumbersSub','fillNumbersBody','fillNumbersApplyBtn','fillNumbersCancelBtn','fillNumbersCloseBtn',
          'eventDeleteModal','eventDeleteSub','eventDeleteHereBtn','eventDeleteEverywhereBtn','eventDeleteCancelBtn','eventDeleteCloseBtn',
          'remindersModal','remindersModalList','remindersModalCloseBtn','remindersModalOkBtn','remindersModalTitle','remindersModalSub','checkRemindersBtnMain',
          'historyModal','historyList','historyModalCloseBtn','historyModalCloseBtn2','openHistoryBtn',
          'statsModal','statsModalTitle','statsModalSub','statsModalBody','statsModalCloseBtn','statsModalOkBtn','statsBtn','plannerBtn',
          'plannerModal','plannerModalCloseBtn','plannerStartInput','plannerEndInput','plannerEventsList','plannerPreview','plannerCancelBtn','plannerApplyBtn',
          'holidaysToggle','autoShowRemindersToggle','editorResultInput','editorResultLabel',
          'eventCongNumberInput','eventFormLanguageSelect','eventRouteBaseSelect','eventRouteAfterSelect','eventVisitOnlyFields','geocodeEventBtn','eventDistanceStatus','profileSummary','homeSummary','letterTemplateEditor','letterTemplateResetBtn','letterPagesList','addLetterPageBtn','previewLetterPdfBtn','emailBodyDefaultInput','emailBodyDefaultResetBtn','letterSalutationInput','letterSalutationResetBtn',
          'vfLanguageSelect','vfLanguageReminder',
          'visitFormModal','visitFormSub','visitFormCloseBtn','vfVisitType','vfMeetingsList','vfAddMeetingBtn','vfServiceDaysList','vfAddDayBtn','vfPastoralHeading','vfPastoralList','vfAddPastoralBtn','vfMealsList','vfAddMealBtn','vfNotesInput','vfCloseBtn2','vfGeneratePdfBtn',
          'letterModal','letterModalSub','letterEmailLangSelect','letterEmailLangNote','letterModalCloseBtn','letterEmailBodyInput','letterAttachStatus','letterPreviewPdfBtn','letterAttachPdfBtn','letterSendBtn','letterEmailBodyResetToDefaultBtn','letterSubjectInput','letterSnapshotBtn',
          'visitDocsModal','visitDocsSub','visitDocsList','visitDocsCloseBtn','visitDocsCloseBtn2',
          'composerModal','composerTitle','composerSub','composerSubject','composerPaper','composerCloseBtn',
          'composerEditBtn','composerTemplateBtn','letterEmailTemplateBtn','composerCopySubjectBtn','composerCopyTextBtn','composerPrintBtn','composerPdfBtn','composerSaveBtn','composerPaperHead','composerPaperTail',
          'themeSelect',
          'calendarPrintBtn','calendarExportBtn','backupBtn','resetAppBtn','importInput','letterReminderDaysSelect','holidayCountries','serviceYearList','nextYearHint','backupStatusLine','pdfModal','pdfModalCloseBtn',
          'pdfCancelBtn','pdfExportConfirmBtn','pdfRangeCard','pdfRangeStartInput','pdfRangeEndInput','pdfRangeHelp','pdfHint',
          'bottomNav','bottomNavRow','mobileOverlay','mobileMenuToggleBtn','exportModal','exportModalCloseBtn','exportCancelBtn',
          'exportConfirmBtn','exportRangeCard','exportRangeStartInput','exportRangeEndInput','exportRangeHelp','addNextYearBtn','addYearBtn'
        ].forEach((id) => { App.els[id] = document.getElementById(id); });
      },
      cleanupCalendarChrome() {
        document.querySelectorAll('#calendar .legend, .sy-legend, .sy-compact-hint').forEach((node) => node.remove());
      },
      ensureEditorNoteField() {
        if (!App.els.calendarEditor) return;
        if (!App.els.editorNoteInput) {
          const meta = App.els.editorReadonly;
          const wrap = document.createElement('label');
          wrap.style.display = 'grid'; wrap.style.gap = '6px'; wrap.style.marginTop = '12px';
          wrap.innerHTML = `<span class="small" id="editorNoteLabel"></span><textarea id="editorNoteInput"></textarea>`;
          meta.parentNode.insertBefore(wrap, meta.nextSibling);
          App.els.editorNoteInput = document.getElementById('editorNoteInput');
          App.els.editorNoteLabel = document.getElementById('editorNoteLabel');
        }
      },

      localizeColorOptions() {
        if (!App.els.eventColorInput) return;
        const current = App.els.eventColorInput.value || '#1f7a45';
        App.els.eventColorInput.innerHTML = App.utils.colorOptionsHtml(current);
        App.els.eventColorInput.value = current;
        if (!App.els.eventColorInput.value) App.els.eventColorInput.value = '#1f7a45';
      },
      localizeStaticTexts() {
        document.documentElement.lang = App.utils.lang();
        // Статическая разметка переводится по атрибутам data-i18n общим
        // механизмом хаба. Язык передаём явно: у модуля свой (мост держит его
        // в согласии с хабом), и для `de` он отображается на ближайший
        // доступный — CWI18n.getLang() здесь дал бы не то.
        if (typeof CWI18n !== 'undefined') CWI18n.apply(document, App.utils.lang());
        const q = (sel) => document.querySelector(sel);
        const qa = (sel) => Array.from(document.querySelectorAll(sel));
        this.localizeColorOptions();
        const brandH1 = q('.brand h1'); if (brandH1) brandH1.textContent = App.utils.t('appTitle');
        const brandP = q('.brand p'); if (brandP) brandP.textContent = `v${App.config.version} • Circuit Workspace`;
        // Бейдж версии из шапки экрана убран: та же версия уже показана в общей
        // шапке модуля (#cwModuleVersion) строкой выше — дублировалась дважды.
        // Версия в общей шапке модуля — короткая, как в остальных модулях
        // Circuit Workspace. Это теперь единственное место, где она показана.
        const cwVersion = q('#cwModuleVersion'); if (cwVersion) cwVersion.textContent = `v${App.config.version}`;
        // Keep the tab title in sync with the single source of truth instead of hardcoding it in index.html.
        document.title = `${App.utils.t('appTitle')} v${App.config.version}`;
        if (App.els.offlineBanner) App.els.offlineBanner.textContent = App.utils.t('offline');
        if (App.els.toggleTeamPanelBtn) App.els.toggleTeamPanelBtn.textContent = App.state.calendarView === 'year' ? App.utils.t('calendar_view_month') : App.utils.t('calendar_view_year');
        if (App.els.todayMonthBtn) App.els.todayMonthBtn.textContent = App.utils.t('today');
        if (App.els.eventScheduleInput) App.els.eventScheduleInput.placeholder = App.utils.t('placeholder_schedule');
        // Заголовки — по селектору, не по номеру: позиционная перезапись
        // давала карточкам настроек чужие названия («Управление данными» над
        // «Отправителем»). Заголовки настроек ведёт data-i18n.
        const tplTitle = q('#events .event-templates-title');
        if (tplTitle) { tplTitle.textContent = ''; tplTitle.hidden = true; tplTitle.style.display = 'none'; }
        const editorTitle = q('#events h3[data-i18n="cp.event_editor"]'); if (editorTitle) editorTitle.textContent = App.utils.t('event_editor');
        if (App.els.resetEventBtn) App.els.resetEventBtn.textContent = App.utils.t('clear');
        if (App.els.saveEventBtn) App.els.saveEventBtn.textContent = App.utils.t('save_event');
        if (App.els.resetAppBtn) App.els.resetAppBtn.textContent = App.utils.t('reset_app');
        const settingsSmall = qa('#settings .small');
        settingsSmall.forEach((el) => {
          // Подписи с data-i18n переводит словарь; угадывание по тексту
          // затирало их («Адрес (в шапке письма)» → «Адрес»).
          if (el.hasAttribute('data-i18n')) return;
          const text = el.textContent.trim();
          if (text.includes('Добавить служебный год') || text.includes('Add service year') || text.includes('Додати службовий рік') || text.includes('Dodaj rok służbowy')) el.textContent = App.utils.t('add_service_year');
          if (text.includes('Язык') || text.includes('Language') || text.includes('Мова') || text.includes('Język')) el.textContent = App.utils.t('language');
          if (text.includes('Тема') || text.includes('Theme') || text.includes('Motyw')) el.textContent = App.utils.t('theme');
          if (text.includes('Макет календаря') || text.includes('Calendar layout') || text.includes('Макет календаря') || text.includes('Układ kalendarza')) el.textContent = App.utils.t('layout');
          if (text.includes('Название') || text.includes('Name') || text.includes('Назва') || text.includes('Nazwa')) el.textContent = App.utils.t('name');
          if (text.includes('Цвет') || text.includes('Color') || text.includes('Колір') || text.includes('Kolor')) el.textContent = App.utils.t('color');
          if (text.includes('Адрес') || text.includes('Address') || text.includes('Адреса')) el.textContent = App.utils.t('address');
          if (text.includes('Расписание') || text.includes('Schedule') || text.includes('Розклад') || text.includes('Harmonogram')) el.textContent = App.utils.t('schedule');
          if (text.includes('Назначенное событие') || text.includes('Assigned event') || text.includes('Призначена подія') || text.includes('Przypisane wydarzenie')) el.textContent = App.utils.t('assigned_event');
          if (text.includes('Приоритет') || text.includes('Priority') || text.includes('Пріоритет')) el.textContent = App.utils.t('priority');
          if (text.includes('Заметка недели') || text.includes('Week note') || text.includes('Нотатка тижня') || text.includes('Notatka tygodnia')) el.textContent = App.utils.t('week_note');
          if (text.includes('Фильтр события') || text.includes('Event filter') || text.includes('Фільтр події') || text.includes('Filtr wydarzeń')) el.textContent = App.utils.t('filter_event');
        });
        const formLabels = qa('#calendarEditor span, #pdfModal h3, #exportModal h3');
        qa('#calendar .legend-chip').forEach((chip, index) => {
          chip.childNodes[1].textContent = index === 0 ? App.utils.t('event') : index === 1 ? App.utils.t('weekend') : App.utils.t('today_label');
        });
        if (App.els.editorCloseBtn) App.els.editorCloseBtn.title = App.utils.t('close');
        if (App.els.editorCancelBtn) App.els.editorCancelBtn.textContent = App.utils.t('close');
        if (App.els.editorSaveBtn) App.els.editorSaveBtn.textContent = App.utils.t('save');
        if (App.els.editorDeleteBtn) App.els.editorDeleteBtn.textContent = App.utils.t('delete_event');
        if (App.els.editorTitle) App.els.editorTitle.textContent = App.utils.t('new_event');
        if (App.els.editorNoteLabel) App.els.editorNoteLabel.textContent = App.utils.t('note');
        if (App.els.pdfModal) {
          const h3 = App.els.pdfModal.querySelector('h3'); if (h3) h3.textContent = App.utils.t('export_pdf_title');
          const sub = App.els.pdfModal.querySelector('.modal-sub'); if (sub) sub.textContent = App.utils.t('export_pdf_sub');
          const h4 = App.els.pdfModal.querySelectorAll('.pdf-section h4'); if (h4[0]) h4[0].textContent = App.utils.t('month_grid'); if (h4[1]) h4[1].textContent = App.utils.t('reports');
          const opts = App.els.pdfModal.querySelectorAll('[data-pdf-type] strong');
          const desc = App.els.pdfModal.querySelectorAll('[data-pdf-type] span');
          const pdfMap = [['month_grid','month_grid_desc'],['period_calendar','period_calendar_desc'],['month_list',''],['half_year',''],['year_events',''],['list_period',''],['visits_schedule',''],['year_overview','']];
          opts.forEach((el, i) => { if (pdfMap[i]) el.textContent = App.utils.t(pdfMap[i][0]); });
          desc.forEach((el, i) => { if (pdfMap[i] && pdfMap[i][1]) el.textContent = App.utils.t(pdfMap[i][1]); });
          if (App.els.pdfRangeHelp) App.els.pdfRangeHelp.textContent = App.utils.t('choose_range');
          if (App.els.pdfCancelBtn) App.els.pdfCancelBtn.textContent = App.utils.t('close');
          if (App.els.pdfExportConfirmBtn) App.els.pdfExportConfirmBtn.textContent = App.utils.t('print');
        }
        if (App.els.exportModal) {
          const h3 = App.els.exportModal.querySelector('h3'); if (h3) h3.textContent = App.utils.t('export_title');
          const sub = App.els.exportModal.querySelector('.modal-sub'); if (sub) sub.textContent = App.utils.t('export_sub');
          const h4 = App.els.exportModal.querySelector('.pdf-section h4'); if (h4) h4.textContent = App.utils.t('export');
          if (App.els.exportRangeHelp) App.els.exportRangeHelp.textContent = App.utils.t('choose_range');
          const hint = App.els.exportModal.querySelector('.small[style*="margin-top:8px"]'); if (hint) hint.textContent = App.utils.t('google_hint');
          if (App.els.exportCancelBtn) App.els.exportCancelBtn.textContent = App.utils.t('close');
          if (App.els.exportConfirmBtn) App.els.exportConfirmBtn.textContent = App.utils.t('download');
        }
      },
      renderAll() {
        this.ensureCalendarViewStyles();
        this.ensureEditorNoteField();
        this.localizeStaticTexts();
        this.applyTheme();
        this.applyFontSize();
        this.applyLayout();
        // Удалён вызов removeTeamPanel(): панель команды давно вырезана из разметки,
        // функция искала #calendarQuickList / #calendarEventQuickFilter, которых в
        // index.html нет, а снятие класса team-hidden уже делает applyLayout().
        if (App.els.calendarLayout) App.els.calendarLayout.classList.remove('team-hidden');
        this.renderNav();
        this.renderScreenHeader();
        this.renderCalendar();
        this.renderOverviewScreen?.();
        this.cleanupCalendarChrome();
        this.renderEvents();
        this.renderSettings();
        this.renderStatus();
        this.updateReminderButtonBadge();
        this.renderNextVisitCard();
        this.renderLetterDuePill();
        if (App.els.holidaysToggle) App.els.holidaysToggle.checked = !!App.state.app.settings.showHolidays;
        if (App.els.autoShowRemindersToggle) App.els.autoShowRemindersToggle.checked = !!App.state.app.settings.autoShowReminders;
        /* Блокировка доменных контролов ставится ПОСЛЕ перерисовки: renderAll()
           пересоздаёт разметку календаря, событий и настроек, и без повторного
           вызова новые элементы остались бы редактируемыми — интерфейс выглядел
           бы рабочим, а запись молча отклонялась. */
        this.applyDegraded();
        /* A3: баннер «отправить год в архив» и панель в настройках (ui/archive-year.js). */
        if (typeof this.archiveYearRender === 'function') this.archiveYearRender();
        /* R1: экран «Маршрут посещений» — только просмотр (ui/route.js). */
        if (typeof this.routeRender === 'function') this.routeRender();
      },

      /* ── Режим только для чтения ───────────────────────────────────────────
         КРИТЕРИЙ ОТБОРА. Контрол попадает сюда тогда и только тогда, когда его
         обработчик меняет ДОМЕННЫЕ поля `App.state.app`. Переключение экранов
         живёт в `App.state.selectedScreen` — вне канонического блоба, поэтому
         навигация в этот список не входит и в режиме чтения работает.

         ЧТО НЕ БЛОКИРУЕТСЯ: навигация, печать, экспорт, S-302, справка,
         напоминания (только чтение), смена темы и языка. */
      DEGRADED_MUTATING_IDS: [
        // Создание, правка и удаление событий/визитов
        'newEventBtn', 'saveEventBtn', 'deleteEventBtn', 'editorSaveBtn', 'editorDeleteBtn',
        'resetEventBtn', 'deleteAllEventsBtn',
        'eventDeleteHereBtn', 'eventDeleteEverywhereBtn',
        // Номера собраний и массовое заполнение
        'fillCongNumbersBtn', 'fillNumbersApplyBtn',
        // Планировщик расстановки — применяет изменения к данным
        'plannerApplyBtn',
        // Формуляр посещения: добавление строк меняет данные визита
        'vfAddDayBtn', 'vfAddMealBtn', 'vfAddMeetingBtn', 'vfAddPastoralBtn',
        // Письмо: сохранение шаблона и отметка об отправке
        'composerSaveBtn', 'composerEditBtn', 'letterSendBtn', 'letterSnapshotBtn',
        'letterEmailBodyResetToDefaultBtn',
        // Импорт и сброс — крупные необратимые операции
        'importInput', 'resetAppBtn',
        // Геокодирование записывает координаты в данные
        'geocodeEventBtn',
        // Служебные годы
        'addNextYearBtn',
      ],
      /* ДИНАМИЧЕСКИЕ контролы: создаются при renderAll()/renderCalendar(), в
         index.html их нет, поэтому статической сверки идентификаторов мало.
         Классификация по графу вызовов: элемент попадает сюда, если его
         обработчик доходит до App.store.save()/flushNow().
           [data-entry-flag] — переключатели признаков визита в календаре
           [data-week-flag]  — признак недели
         НЕ входят (проверено): [data-screen] и [data-detail-calendar-item] —
         навигация; [data-add-date]/[data-edit-event]/[data-edit-calendar-item]
         — открывают редактор, а сама запись идёт через editorSaveBtn, который
         уже в списке; [data-export-type]/[data-pdf-type]/[data-ics-id]/
         [data-copy-*] — экспорт и печать; [data-planner-event] — выбор в
         предпросмотре, применяет plannerApplyBtn. */
      DEGRADED_MUTATING_DYNAMIC: [
        '[data-entry-flag]',
        '[data-week-flag]',
      ],
      DEGRADED_MUTATING_SELECTORS: [
        '#eventEditorModal input', '#eventEditorModal select', '#eventEditorModal textarea',
        '#calendarEditor input', '#calendarEditor select', '#calendarEditor textarea',
        '#visitFormModal input', '#visitFormModal select', '#visitFormModal textarea',
        '#settingsGroupLetter input', '#settingsGroupLetter select', '#settingsGroupLetter textarea',
        '#settingsGroupPlanning input', '#settingsGroupPlanning select',
        '#settingsGroupYear input', '#settingsGroupYear select',
        '#settingsGroupData input', '#settingsGroupData select',
        '#holidaysToggle', '#autoShowRemindersToggle',
      ],

      applyDegraded(on) {
        if (typeof on === 'boolean') this._degradedUI = on;
        if (!this._degradedUI) return;
        this.DEGRADED_MUTATING_IDS.forEach((id) => {
          const el = document.getElementById(id);
          if (!el) return;
          el.disabled = true;
          el.setAttribute('aria-disabled', 'true');
        });
        this.DEGRADED_MUTATING_DYNAMIC.forEach((sel) => {
          document.querySelectorAll(sel).forEach((el) => {
            el.disabled = true;
            el.setAttribute('aria-disabled', 'true');
          });
        });
        this.DEGRADED_MUTATING_SELECTORS.forEach((sel) => {
          document.querySelectorAll(sel).forEach((el) => {
            if (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio') el.disabled = true;
            else el.readOnly = true;      // значение остаётся копируемым
            el.setAttribute('aria-disabled', 'true');
          });
        });
      },

      updateReminderButtonBadge() {
        const count = App.data.getUpcomingReminders().length;
        if (App.els.checkRemindersBtnMain) App.els.checkRemindersBtnMain.textContent = count ? App.utils.t('reminders_btn_count', { count }) : App.utils.t('reminders_btn');
      },
      renderNav() {
        this.resolveScreenForViewport?.();
        const buildButton = (item, mobile = false) => `<button class="${mobile ? 'bottom-nav-btn' : 'nav-btn'} ${App.state.selectedScreen === item.id ? 'active' : ''}" data-screen="${item.id}" type="button"><span class="icon">${item.icon}</span><span class="label">${App.utils.t(item.tKey)}</span></button>`;
        if (App.els.desktopNav) App.els.desktopNav.innerHTML = App.config.navItems.map((item) => buildButton(item, false)).join('');
        if (App.els.bottomNavRow) App.els.bottomNavRow.innerHTML = App.config.navItems.map((item) => buildButton(item, true)).join('');
        document.querySelectorAll('[data-screen]').forEach((btn) => btn.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); App.state.selectedScreen = btn.dataset.screen; App.ui.closeMobileMenu(); App.ui.renderAll(); window.scrollTo(0, 0); }));
        document.querySelectorAll('.screen').forEach((screen) => screen.classList.toggle('active', screen.id === App.state.selectedScreen));
        this.fixBottomNavViewport();
      },
      // Positions the fixed bottom nav using the visualViewport API instead of trusting
      // plain `position:fixed; bottom:0`. Android Chrome's dynamic address bar can leave
      // the browser's own idea of "viewport bottom" stale right after a JS-driven screen
      // switch (especially when the new screen's content height differs a lot from the
      // previous one) — visualViewport always reports the true, current visible area.
      fixBottomNavViewport() {
        const nav = App.els.bottomNav;
        if (!nav) return;
        const apply = () => {
          if (window.visualViewport) {
            const vv = window.visualViewport;
            const bottomOffset = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
            nav.style.bottom = `${bottomOffset}px`;
          } else {
            nav.style.bottom = '0px';
          }
        };
        apply();
        requestAnimationFrame(apply);
        setTimeout(apply, 150);
      },
      renderScreenHeader() {
        // Подзаголовок экрана здесь больше не вычисляется. Элемент #screenSubtitle
        // (<p> внутри .topbar) скрыт правилом `.topbar p{display:none !important}`
        // из инжектируемого блока calendarViewStyles — текст считался, переводился
        // и записывался, но пользователь не видел его ни разу.
        // Разметка и ключи subtitle_* оставлены намеренно: если подзаголовок решат
        // показывать, вернуть строку и снять правило. Учесть, что высота шапки
        // меряется из живого DOM (measureTopbarHeight) и лишняя строка сдвинет
        // раскладку календаря — такую правку нужно проверять в браузере.
        const map = { overview:'nav_overview', calendar:'screen_calendar', weeks:'screen_weeks', events:'screen_events', route:'screen_route', notes:'screen_notes', settings:'screen_settings' };
        const titleKey = map[App.state.selectedScreen] || 'appTitle'; if (App.els.screenTitle) App.els.screenTitle.textContent = App.utils.t(titleKey);
      },
      renderStatus() {
        const years = Object.keys(App.state.app.serviceYears).length; const notes = Object.values(App.state.app.serviceYears).reduce((sum, sy) => sum + Object.values(sy.weeks || {}).filter((w) => w.note).length, 0);
        if (App.els.sideStatus) App.els.sideStatus.innerHTML = `<div>${App.utils.tEsc('years_count')}: <strong>${years}</strong></div><div>${App.utils.tEsc('templates_count')}: <strong>${App.state.app.events.length}</strong></div><div>${App.utils.tEsc('entries_count')}: <strong>${App.state.app.entries.length}</strong></div><div>${App.utils.tEsc('notes_count')}: <strong>${notes}</strong></div>`;
      },
      renderYearOptions() {
        const currentSY = App.utils.getServiceYearForDate(new Date()); App.data.ensureServiceYear(currentSY); App.data.getWeeksForYear(currentSY); const keys = Object.keys(App.state.app.serviceYears).map(Number).sort((a,b) => a - b); if (!keys.length) keys.push(currentSY); if (!keys.includes(App.state.selectedYear)) App.state.selectedYear = keys[keys.length - 1]; const options = keys.map((year) => `<option value="${year}">${App.utils.serviceYearLabel(year)}</option>`).join(''); if (App.els.yearSelect) { App.els.yearSelect.innerHTML = options; App.els.yearSelect.value = String(App.state.selectedYear); }
      },
      renderLayoutOptions() { const options = App.config.layoutPresets.map((item) => `<option value="${item.value}">${App.utils.escapeHtml(App.utils.t(item.labelKey))}</option>`).join(''); ['layoutPresetSelect','calendarLayoutPresetSelect'].forEach((id) => { const el = App.els[id]; if (!el) return; el.innerHTML = options; el.value = App.state.app.settings.layoutPreset; }); },
      applyFontSize() {
        // Размер — общая настройка приложения (CWTheme.setScale, экран
        // «Настройки» хаба; решение Алекса 23.10.2026, фаза 3). Прежний выбор
        // Клиндария переносится один раз: adoptScale() пишет, только если
        // общего значения ещё нет. settings.fontSize в данных не удаляется.
        if (this._fontAdopted) return;
        this._fontAdopted = true;
        const raw = App.state.app?.settings?.fontSize;
        if (raw && String(raw) !== '100' && typeof CWTheme !== 'undefined' && CWTheme.adoptScale) CWTheme.adoptScale(raw);
      },
      applyTheme() {
        // Тема — общая настройка приложения (shared/theme.js), а не модуля.
        // Прежний выбор пользователя переносится один раз через adopt():
        // он пишет только если общего ключа ещё нет, поэтому не затирает
        // тему, выбранную в хабе или другом модуле.
        if (window.CWTheme) {
          const legacy = App.state.app.settings.theme;
          if (legacy === 'light' || legacy === 'dark') window.CWTheme.adopt(legacy);
          App.state.app.settings.theme = window.CWTheme.get();
          if (App.els.themeSelect && !App.els.themeSelect.dataset.cwThemeBound) {
            window.CWTheme.mountSelect(App.els.themeSelect);
            App.els.themeSelect.dataset.cwThemeBound = '1';
          }
          return;
        }
        document.documentElement.setAttribute('data-theme', App.state.app.settings.theme || 'light');
        if (App.els.themeSelect) App.els.themeSelect.value = App.state.app.settings.theme || 'light';
      },
      applyLayout() { document.documentElement.setAttribute('data-layout', App.state.app.settings.layoutPreset || 'classic'); if (App.els.calendarLayout) App.els.calendarLayout.classList.remove('team-hidden'); },
      buildMonthGrid(month, year) {
        const monthStart = new Date(year, month, 1); const monthEnd = new Date(year, month + 1, 0); const gridStart = App.utils.startOfWeek(monthStart); const gridEnd = App.utils.addDays(App.utils.startOfWeek(monthEnd), 41 - App.utils.daysDiff(App.utils.startOfWeek(monthEnd), gridStart)); const weeks = []; let cursor = new Date(gridStart); while (cursor <= gridEnd) { const days = []; for (let i = 0; i < 7; i += 1) { const date = App.utils.addDays(cursor, i); days.push({ date, iso: App.utils.iso(date), day: date.getDate(), month: date.getMonth(), inMonth: date.getMonth() === month, isWeekend: date.getDay() === 0 || date.getDay() === 6, isToday: App.utils.iso(date) === App.utils.iso(new Date()) }); } weeks.push({ id: App.utils.weekIdForDate(cursor), start: new Date(cursor), number: App.utils.weekNumber(cursor), days }); cursor = App.utils.addDays(cursor, 7); }
        // Only keep weeks that actually contain at least one day of the current month —
        // the fixed 6-week grid otherwise appends a fully empty next-month week.
        return weeks.filter((week) => week.days.some((day) => day.inMonth));
      },
      buildServiceYearMonths(serviceYear) {
        return Array.from({ length: 12 }, (_, index) => {
          const month = (App.config.serviceYearStartMonth + index) % 12;
          const year = serviceYear + Math.floor((App.config.serviceYearStartMonth + index) / 12);
          return { month, year };
        });
      },
     
getServiceYearDayInfo(dateIso) {
 const date = App.utils.parseLocalDate(dateIso);
 if (!date) return null;
 const sy = App.utils.getServiceYearForDate(date);
 const weekId = App.utils.weekIdForDate(date);
 const week = App.data.getWeek(sy, weekId);
 const weekEvent = App.data.getEventById(week.eventId);
 const weekStart = App.utils.parseLocalDate(week.start);
 const weekEnd = App.utils.parseLocalDate(week.end);
 const weekItem = week.eventId ? { id: `week:${weekId}`, source: 'week', refId: weekId, eventId: week.eventId, title: weekEvent?.name || App.utils.t('event'), color: weekEvent?.color || '#1f7a45', note: week.note || '', start: week.start, end: week.end, flags: { f302: !!week.flagS302, letter: !!week.flagLetter } } : null;
 const dayEntries = App.state.app.entries.filter((entry) => {
 const es = App.utils.parseLocalDate(entry.start); const ee = App.utils.parseLocalDate(entry.end);
 return es && ee && App.utils.overlaps(es, ee, date, date);
 }).map((entry) => {
 const event = App.data.getEventById(entry.eventId);
 return { id: `entry:${entry.id}`, entryId: entry.id, eventId: entry.eventId, event, title: entry.title || event?.name || App.utils.t('event'), color: event?.color || '#1f7a45', start: entry.start, end: entry.end, note: entry.note || '', schedule: event?.schedule || '', address: event?.address || '', flags: { f302: !!entry?.flags?.f302, letter: !!entry?.flags?.letter } };
 }).sort((a,b) => (a.start || '').localeCompare(b.start || ''));
 return { date, sy, weekId, week, weekEvent, weekItem, weekStart, weekEnd, dayEntries };
},
ensureDayPopover() {
 let popover = document.getElementById('dayPopover');
 if (!popover) { popover = document.createElement('div'); popover.id = 'dayPopover'; popover.className = 'day-popover'; popover.hidden = true; document.body.appendChild(popover); }
 return popover;
},
hideDayPopover(force = false) {
 const popover = document.getElementById('dayPopover'); if (!popover) return;
 if (!force && (App.state.dayPopoverPinned || popover.matches(':hover') || popover.dataset.keepOpen === '1')) return;
 popover.hidden = true; App.state.dayPopoverPinned = false;
},
showServiceYearDayPopover(anchor, dateIso, pinned = false) {
 const info = this.getServiceYearDayInfo(dateIso); if (!info || !anchor) return;
 App.state.dayPopoverPinned = !!pinned;
 const popover = this.ensureDayPopover();
 if (popover.dataset.fix3Bound !== '1') {
 popover.dataset.fix3Bound = '1';
 popover.addEventListener('mouseenter', () => { popover.dataset.keepOpen = '1'; popover.classList.add('is-hovered'); });
 popover.addEventListener('mouseleave', () => { delete popover.dataset.keepOpen; popover.classList.remove('is-hovered'); if (!App.state.dayPopoverPinned) window.setTimeout(() => App.ui.hideDayPopover(true), 180); });
 popover.addEventListener('click', (e) => e.stopPropagation());
 popover.addEventListener('mousedown', (e) => e.stopPropagation());
 }
 const rows = [];
 if (info.weekItem) rows.push({ kind: App.utils.t('week_planned'), title: info.weekItem.title, color: info.weekItem.color, range: `${App.utils.prettyDate(info.weekStart)} — ${App.utils.prettyDate(info.weekEnd)}`, note: info.week.note || App.utils.t('no_note'), schedule: info.weekEvent?.schedule || App.utils.t('no_schedule') });
 const popoverDayEntries = (info.dayEntries || []).filter((entry) => !(info.weekItem && entry.eventId === info.weekItem.eventId)); 
 popoverDayEntries.forEach((entry) => rows.push({ kind: App.utils.t('type_entry'), title: entry.title, color: entry.color, range: `${App.utils.prettyDate(entry.start)} — ${App.utils.prettyDate(entry.end)}`, note: entry.note || App.utils.t('no_note'), schedule: entry.schedule || App.utils.t('no_schedule') }));
 const listHtml = rows.length ? rows.map((row) => `<div class="day-popover-event"><i class="day-popover-dot" style="background:${App.utils.clampColor(row.color)}"></i><div><strong>${App.utils.escapeHtml(row.title)}</strong><span>${App.utils.escapeHtml(row.kind)} · ${App.utils.escapeHtml(row.range)}</span><span>${App.utils.escapeHtml(row.schedule)}</span>${row.note && row.note !== App.utils.t('no_note') ? `<span>${App.utils.escapeHtml(row.note)}</span>` : ''}</div></div>`).join('') : `<div class="md-empty" style="padding:12px">${App.utils.escapeHtml(App.utils.t('no_entries_day'))}</div>`;
 popover.innerHTML = `<div class="day-popover-title">${App.utils.escapeHtml(App.utils.prettyDateLong(info.date))}</div><div class="day-popover-meta">W${App.utils.weekNumber(info.date)} · ${App.utils.escapeHtml(App.utils.prettyDate(info.weekStart))} — ${App.utils.escapeHtml(App.utils.prettyDate(info.weekEnd))}</div><div class="day-popover-list">${listHtml}</div><div class="day-popover-actions"><button class="md-btn md-btn-filled md-state-layer" type="button" data-popover-details="${App.utils.escapeAttr(dateIso)}">${App.utils.tEsc('open')}</button><button class="md-btn md-btn-outlined md-state-layer" type="button" data-popover-add="${App.utils.escapeAttr(dateIso)}">${App.utils.tEsc('add_entry')}</button>${info.weekItem ? `<button class="md-btn md-btn-outlined md-state-layer" type="button" data-popover-edit-week="${App.utils.escapeAttr(info.weekItem.id)}">${App.utils.tEsc('edit')}</button>` : ''}</div>`;
 const rect = anchor.getBoundingClientRect(); const margin = 12;
 let left = rect.left + rect.width / 2 - 150; let top = rect.bottom + 8;
 popover.hidden = false; const box = popover.getBoundingClientRect();
 left = Math.max(margin, Math.min(left, window.innerWidth - box.width - margin));
 if (top + box.height + margin > window.innerHeight) top = Math.max(margin, rect.top - box.height - 8);
 popover.style.left = `${left}px`; popover.style.top = `${top}px`;
 popover.querySelector('[data-popover-details]')?.addEventListener('click', (e) => { e.stopPropagation(); App.state.calendarSelectedDateIso = dateIso; App.ui.renderServiceYearDayDetails(dateIso); App.ui.hideDayPopover(true); App.ui.scrollToDetailPanel(); });
 popover.querySelector('[data-popover-add]')?.addEventListener('click', (e) => { e.stopPropagation(); App.ui.hideDayPopover(true); App.actions.openCalendarEditorForCreate(dateIso); });
 popover.querySelector('[data-popover-edit-week]')?.addEventListener('click', (e) => { e.stopPropagation(); App.ui.hideDayPopover(true); App.actions.openCalendarEditorForItem(e.currentTarget.dataset.popoverEditWeek); });
},
  renderCalendarYear(serviceYear) {
        this.ensureCalendarViewStyles();
        this.renderYearOptions();
        this.renderLayoutOptions();
        const bounds = App.utils.serviceYearBounds(serviceYear);
        const yearItems = [];
        this.buildServiceYearMonths(serviceYear).forEach(({ month, year }) => {
          yearItems.push(...App.data.buildCalendarItemsForMonth(month, year));
        });
        const filteredYearItems = App.utils.uniqueBy(yearItems, (item) => [item.id,item.eventId,item.start.toISOString().slice(0,10),item.end.toISOString().slice(0,10)].join('|'));
        if (App.els.monthLabel) App.els.monthLabel.textContent = `${App.utils.t('service_year')} ${App.utils.serviceYearLabel(serviceYear)}`;
        if (App.els.calendarServiceYearLabel) App.els.calendarServiceYearLabel.textContent = `${App.utils.t('service_year')}: ${App.utils.serviceYearLabel(serviceYear)}`;
        if (App.els.calendarRangeLabel) App.els.calendarRangeLabel.textContent = `${App.utils.prettyDateLong(bounds.start)} — ${App.utils.prettyDateLong(bounds.end)}`;
        if (App.els.toggleTeamPanelBtn) App.els.toggleTeamPanelBtn.textContent = App.utils.t('calendar_view_month');
        if (App.els.calendarYearSelect) {
          App.els.calendarYearSelect.innerHTML = Array.from({ length: 9 }, (_, i) => serviceYear - 4 + i).map((y) => `<option value="${y}">${App.utils.serviceYearLabel(y)}</option>`).join('');
          App.els.calendarYearSelect.value = String(serviceYear);
        }
        const dayNames = App.utils.dayNames();
        const todayIso = App.utils.iso(new Date());
        const todayDate = App.utils.parseLocalDate(todayIso);
        const selectedDate = App.utils.parseLocalDate(App.state.calendarSelectedDateIso);
        const selectedInServiceYear = selectedDate && selectedDate >= bounds.start && selectedDate <= bounds.end;
        const fallbackSelectedIso = (todayDate && todayDate >= bounds.start && todayDate <= bounds.end) ? todayIso : App.utils.iso(bounds.start);
        if (!selectedInServiceYear) App.state.calendarSelectedDateIso = fallbackSelectedIso;
        const html = this.buildServiceYearMonths(serviceYear).map(({ month, year }) => {
          const monthStart = new Date(year, month, 1);
          const monthEnd = new Date(year, month + 1, 0);
          const items = App.data.buildCalendarItemsForMonth(month, year);
          const rows = [];
          let weekStart = App.utils.startOfWeek(monthStart);
          const lastWeekStart = App.utils.startOfWeek(monthEnd);
          while (weekStart <= lastWeekStart) {
            const weekEnd = App.utils.addDays(weekStart, 6);
            const dayCells = [];
            for (let i = 0; i < 7; i += 1) {
              const date = App.utils.addDays(weekStart, i);
              const iso = App.utils.iso(date);
              if (date.getMonth() !== month) {
                dayCells.push(`<button class="sy-day sy-outside" type="button" data-add-date="${App.utils.escapeAttr(iso)}" title="${App.utils.escapeAttr(App.utils.t('add_on_date'))}"><span>${date.getDate()}</span></button>`);
              } else {
                const dayItems = items.filter((item) => App.utils.overlaps(item.start, item.end, date, date));
                const hol = App.utils.getHolidayNames(iso);
                const title = [dayItems.length ? dayItems.map((item) => item.title).join(' · ') : '', hol ? hol.join(', ') : ''].filter(Boolean).join(' · ') || App.utils.t('add_on_date');
                dayCells.push(`<button class="sy-day ${iso === todayIso ? 'today' : ''} ${(date.getDay() === 0 || date.getDay() === 6) ? 'weekend' : ''} ${dayItems.length ? 'has-events' : ''} ${hol ? 'holiday' : ''} ${App.state.calendarSelectedDateIso === iso ? 'selected' : ''}" type="button" data-add-date="${App.utils.escapeAttr(iso)}" title="${App.utils.escapeAttr(title)}"><span>${date.getDate()}</span></button>`);
              }
            }
            const overlapping = items.filter((item) => {
              const segmentStart = new Date(Math.max(item.start.getTime(), monthStart.getTime(), weekStart.getTime()));
              const segmentEnd = new Date(Math.min(item.end.getTime(), monthEnd.getTime(), weekEnd.getTime()));
              return segmentStart <= segmentEnd;
            }).map((item) => {
              const segmentStart = new Date(Math.max(item.start.getTime(), monthStart.getTime(), weekStart.getTime()));
              const segmentEnd = new Date(Math.min(item.end.getTime(), monthEnd.getTime(), weekEnd.getTime()));
              const left = Math.max(0, App.utils.daysDiff(segmentStart, weekStart));
              const right = Math.min(6, App.utils.daysDiff(segmentEnd, weekStart));
              return { item, segmentStart, left, right };
            }).sort((a, b) => a.left - b.left || b.right - a.right || String(a.item.title).localeCompare(String(b.item.title)));
            // Assign lanes by day-overlap so same-week, non-overlapping-day items (e.g. Sat + Sun) share a row.
            const lanesInUse = [];
            overlapping.forEach((bar) => {
              let lane = 0;
              while ((lanesInUse[lane] || []).some((other) => bar.left <= other.right && other.left <= bar.right)) lane += 1;
              bar.lane = lane;
              (lanesInUse[lane] = lanesInUse[lane] || []).push(bar);
            });
            const visibleBars = overlapping.filter((bar) => bar.lane < 3);
            const bars = visibleBars.map(({ item, left, right, lane }) => {
              const span = Math.max(1, right - left + 1);
              const color = App.utils.clampColor(item.color);
              const label = App.utils.escapeHtml(item.title || App.utils.t('event'));
              return `<button class="sy-period-bar" type="button" draggable="${item.id.startsWith('entry:') ? 'true' : 'false'}" data-drag-entry="${item.id.startsWith('entry:') ? App.utils.escapeAttr(item.id) : ''}" data-detail-calendar-item="${App.utils.escapeAttr(item.id)}" data-add-date="${App.utils.escapeAttr(App.utils.iso(App.utils.addDays(weekStart, left)))}" style="--bar-left:${left};--bar-span:${span};--bar-lane:${lane};--bar-color:${color};" title="${App.utils.escapeAttr(item.title)}"><span>${label}</span></button>`;
            }).join('');
            const more = overlapping.length > visibleBars.length ? `<button class="sy-bar-more" type="button" data-add-date="${App.utils.escapeAttr(App.utils.iso(weekStart))}">+${overlapping.length - visibleBars.length}</button>` : '';
            rows.push(`<div class="sy-week-row">${dayCells.join('')}${bars}${more}</div>`);
            weekStart = App.utils.addDays(weekStart, 7);
          }
          return `<section class="sy-month-card"><div class="sy-month-title"><span>${App.utils.monthName(month)}</span><small>${year}</small></div><div class="sy-dow">${dayNames.map((name) => `<span>${name}</span>`).join('')}</div><div class="sy-weeks">${rows.join('')}</div></section>`;
        }).join('');
        const legendHtml = '';
        if (App.els.calendarGrid) App.els.calendarGrid.innerHTML = `${legendHtml}<div class="service-year-grid">${html}</div>`;

        const quickItems = filteredYearItems.sort((a,b) => a.start - b.start || a.end - b.end);
        const selectedIso = App.state.calendarSelectedDateIso || fallbackSelectedIso;
        const selectedDateForDetail = App.utils.parseLocalDate(selectedIso);
        const activeItem = selectedDateForDetail ? quickItems.find((item) => App.utils.overlaps(item.start, item.end, selectedDateForDetail, selectedDateForDetail)) : null;
        App.state.calendarDetailId = activeItem?.id || App.state.calendarDetailId || null;
        this.renderServiceYearDayDetails(selectedIso);
document.querySelectorAll('.sy-day[data-add-date]').forEach((btn) => {
 btn.addEventListener('click', (e) => {
 e.stopPropagation();
 const dateIso = btn.dataset.addDate;
 App.state.calendarSelectedDateIso = dateIso;
 App.ui.renderCalendar();
 const fresh = Array.from(document.querySelectorAll('.sy-day[data-add-date]')).find((node) => node.dataset.addDate === dateIso) || btn;
 App.ui.showServiceYearDayPopover(fresh, dateIso, true);
 });
 btn.addEventListener('mouseenter', () => {
 if (!window.matchMedia('(hover:hover)').matches || !btn.classList.contains('has-events')) return;
 App.ui.showServiceYearDayPopover(btn, btn.dataset.addDate, false);
 });
 btn.addEventListener('mouseleave', () => {
 if (!window.matchMedia('(hover:hover)').matches) return;
 window.setTimeout(() => App.ui.hideDayPopover(false), 260);
 });
});
        document.querySelectorAll('.sy-bar-more[data-add-date]').forEach((btn) => btn.addEventListener('click', (e) => { e.stopPropagation(); App.state.calendarSelectedDateIso = btn.dataset.addDate; App.ui.renderServiceYearDayDetails(btn.dataset.addDate); }));
        document.querySelectorAll('[data-detail-calendar-item]').forEach((btn) => btn.addEventListener('click', (e) => { e.stopPropagation(); const item = quickItems.find((entry) => entry.id === btn.dataset.detailCalendarItem); App.state.calendarDetailId = item?.id || null; App.ui.renderCalendarDetails(item || null); App.ui.scrollToDetailPanel(); }));
        // Drag-and-drop: move a visit entry to another day (shifts start+end by the same offset),
        // mirroring the same behaviour already available in month view.
        document.querySelectorAll('.sy-period-bar[data-drag-entry]').forEach((bar) => {
          if (!bar.dataset.dragEntry) return;
          bar.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', bar.dataset.dragEntry); e.dataTransfer.effectAllowed = 'move'; });
        });
        document.querySelectorAll('.sy-day[data-add-date]').forEach((cell) => {
          cell.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; cell.classList.add('drag-over'); });
          cell.addEventListener('dragleave', () => cell.classList.remove('drag-over'));
          cell.addEventListener('drop', (e) => {
            e.preventDefault(); cell.classList.remove('drag-over');
            const itemId = e.dataTransfer.getData('text/plain');
            if (!itemId || !itemId.startsWith('entry:')) return;
            App.actions.moveEntryToDate(itemId.slice(6), cell.dataset.addDate);
          });
        });
      },
      buildOneMonthGridHtml(month, year, showMonthTitle) {
        const weeks = this.buildMonthGrid(month, year);
        const items = App.data.buildCalendarItemsForMonth(month, year);
        const itemsByWeek = new Map(); weeks.forEach((week) => itemsByWeek.set(week.id, []));
        items.forEach((item) => { weeks.forEach((week) => { const weekStart = week.days[0].date; const weekEnd = week.days[6].date; if (App.utils.overlaps(item.start, item.end, weekStart, weekEnd)) { const leftIndex = Math.max(0, App.utils.daysDiff(item.start, weekStart)); const rightIndex = Math.min(6, App.utils.daysDiff(item.end, weekStart)); itemsByWeek.get(week.id).push({ ...item, leftIndex, rightIndex, span: rightIndex - leftIndex + 1 }); } }); });
        // Assign each bar to the lowest lane free of day-overlap, so events on different
        // days of the same week share one row instead of stacking in a staircase.
        itemsByWeek.forEach((weekItems) => {
          const lanes = [];
          weekItems.sort((a, b) => a.leftIndex - b.leftIndex || b.span - a.span);
          weekItems.forEach((bar) => {
            let lane = 0;
            while ((lanes[lane] || []).some((other) => bar.leftIndex <= other.rightIndex && other.leftIndex <= bar.rightIndex)) lane += 1;
            bar.lane = lane;
            (lanes[lane] = lanes[lane] || []).push(bar);
          });
        });
        const titleHtml = showMonthTitle ? `<div class="month-grid-title">${App.utils.monthName(month)} ${year}</div>` : '';
        const html = `${titleHtml}<div class="grid-cal"><div class="dow-row"><div class="dow-corner"></div><div class="dow-days">${App.utils.dayNames().map((name) => `<div class="dow">${name}</div>`).join('')}</div></div>${weeks.map((week) => { const bars = (itemsByWeek.get(week.id) || []).slice(0, 4); const extraCount = Math.max(0, (itemsByWeek.get(week.id) || []).length - 4); const isEmpty = bars.length === 0; return `<div class="week-row ${isEmpty ? 'week-empty' : ''}"><span class="week-num">W${week.number}</span><div class="week-days">${week.days.map((day) => { const hol = App.utils.getHolidayNames(day.iso); return `<div class="day-cell ${day.inMonth ? '' : 'inactive'} ${day.isWeekend ? 'weekend' : ''} ${day.isToday ? 'today today-col' : ''} ${App.state.calendarSelectedDateIso === day.iso ? 'selected-day' : ''} ${hol ? 'holiday' : ''}" data-day="${App.utils.escapeAttr(day.iso)}" role="button" tabindex="0" ${hol ? `title="${App.utils.escapeAttr(hol.join(', '))}"` : ''}><div><span class="day-num">${day.day}</span>${day.day === 1 ? `<span class="day-month">${App.utils.monthName(day.month).slice(0, 3)}</span>` : ''}${hol ? '<span class="holiday-mark" aria-hidden="true">🎌</span>' : ''}</div><button class="day-add-btn" data-add-date="${App.utils.escapeAttr(day.iso)}" type="button" title="${App.utils.t('add_on_date')}" aria-label="${App.utils.escapeAttr(App.utils.t('add_on_date'))}">+</button></div>`; }).join('')}${bars.map((bar) => `<button class="event-bar${bar.id === App.state.calendarDetailId && !App.state.calendarSelectedDateIso ? ' is-selected' : ''}" draggable="${bar.id.startsWith('entry:') ? 'true' : 'false'}" data-drag-entry="${bar.id.startsWith('entry:') ? App.utils.escapeAttr(bar.id) : ''}" data-detail-calendar-item="${App.utils.escapeAttr(bar.id)}" type="button" style="left:calc(${(bar.leftIndex / 7) * 100}% + 6px);width:calc(${(bar.span / 7) * 100}% - 12px);top:${36 + (bar.lane || 0) * 18}px;--bar-c:${App.utils.clampColor(bar.color)};background:${App.utils.clampColor(bar.color)};">${App.utils.escapeHtml(bar.title)}</button>`).join('')}${extraCount ? `<div class="small" style="position:absolute;left:12px;bottom:6px">+ ${extraCount}</div>` : ''}</div></div>`; }).join('')}</div>`;
        return { html, items };
      },
      renderCalendar() {
        const viewMonthStart = new Date(App.state.calendarYear, App.state.calendarMonth, 1);
        const serviceYearForView = App.utils.getServiceYearForDate(viewMonthStart);
        document.getElementById('calendar')?.classList.toggle('cp-month-view', App.state.calendarView !== 'year');
        if (App.state.calendarView === 'year') { this.setSideMode?.('detail'); this.renderCalendarYear(serviceYearForView); return; }
        this.renderYearOptions(); this.renderLayoutOptions(); const year = App.state.calendarYear; const month = App.state.calendarMonth; if (App.els.monthLabel) App.els.monthLabel.textContent = `${App.utils.monthName(month)} ${year}`; const monthStart = new Date(year, month, 1); const monthEnd = new Date(year, month + 1, 0); const serviceYear = App.utils.getServiceYearForDate(monthStart); if (App.els.calendarServiceYearLabel) App.els.calendarServiceYearLabel.textContent = `${App.utils.t('service_year')}: ${App.utils.serviceYearLabel(serviceYear)}`; if (App.els.calendarRangeLabel) App.els.calendarRangeLabel.textContent = `${App.utils.prettyDateLong(monthStart)} — ${App.utils.prettyDateLong(monthEnd)}`; if (App.els.toggleTeamPanelBtn) App.els.toggleTeamPanelBtn.textContent = App.utils.t('calendar_view_year');
        // On very wide screens there's enough spare width to show the next month alongside
        // the current one, instead of just stretching one month's cells wastefully wide.
        const showSecondMonth = window.innerWidth >= (App.config.twoMonthBreakpoint || 1700);
        const monthsToRender = [{ month, year }];
        if (showSecondMonth) { const next = new Date(year, month + 1, 1); monthsToRender.push({ month: next.getMonth(), year: next.getFullYear() }); }
        let items = [];
        const monthHtmls = monthsToRender.map(({ month: m, year: y }) => { const built = this.buildOneMonthGridHtml(m, y, showSecondMonth); items = items.concat(built.items); return built.html; });
        if (App.els.calendarGrid) App.els.calendarGrid.innerHTML = showSecondMonth ? `<div class="month-grid-multi">${monthHtmls.map((h) => `<div class="month-grid-col">${h}</div>`).join('')}</div>` : monthHtmls[0];
        if (App.els.calendarYearSelect) { const opts = []; for (let y = year - 4; y <= year + 4; y += 1) { for (let m = 0; m < 12; m += 1) opts.push(`<option value="${y}-${m}">${App.utils.escapeHtml(App.utils.monthName(m))} ${y}</option>`); } App.els.calendarYearSelect.innerHTML = opts.join(''); App.els.calendarYearSelect.value = `${year}-${month}`; }
        /* Вариант B (02.11.2026): ничего не выбрано — в правой колонке «Обзор»
           (ui/overview.js), а не первая запись месяца. Выбор дня или полосы
           открывает детали; «← Обзор» снимает выбор. */
        const detail = items.find((item) => item.id === App.state.calendarDetailId) || null;
        if (App.state.calendarSelectedDateIso) this.renderServiceYearDayDetails(App.state.calendarSelectedDateIso);
        else if (detail) this.renderCalendarDetails(detail);
        else this.renderCalendarOverview();
        document.querySelectorAll('[data-detail-calendar-item]').forEach((btn) => btn.addEventListener('click', (e) => { e.stopPropagation(); const item = items.find((entry) => entry.id === btn.dataset.detailCalendarItem); App.state.calendarDetailId = item?.id || null; App.state.calendarSelectedDateIso = null; document.querySelectorAll('.event-bar.is-selected').forEach((b) => b.classList.remove('is-selected')); document.querySelectorAll('.day-cell.selected-day').forEach((c) => c.classList.remove('selected-day')); document.querySelectorAll(`.event-bar[data-detail-calendar-item="${CSS.escape(btn.dataset.detailCalendarItem)}"]`).forEach((b) => b.classList.add('is-selected')); App.ui.renderCalendarDetails(item || null); App.ui.scrollToDetailPanel(); }));
        document.querySelectorAll('.day-cell[data-day]').forEach((cell) => cell.addEventListener('click', () => { App.state.calendarSelectedDateIso = cell.dataset.day; App.ui.renderCalendar(); App.ui.renderServiceYearDayDetails(cell.dataset.day); }));
        document.querySelectorAll('.day-cell[data-day]').forEach((cell) => cell.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); App.state.calendarSelectedDateIso = cell.dataset.day; App.ui.renderCalendar(); App.ui.renderServiceYearDayDetails(cell.dataset.day); } }));
        document.querySelectorAll('[data-add-date]').forEach((btn) => btn.addEventListener('click', (e) => { e.stopPropagation(); App.actions.openCalendarEditorForCreate(btn.dataset.addDate); }));
        document.querySelectorAll('[data-edit-calendar-item]').forEach((btn) => btn.addEventListener('click', (e) => { e.stopPropagation(); App.actions.openCalendarEditorForItem(btn.dataset.editCalendarItem); }));
        // Drag-and-drop: move a visit entry to another day (shifts start+end by the same offset).
        document.querySelectorAll('[data-drag-entry]').forEach((bar) => {
          if (!bar.dataset.dragEntry) return;
          bar.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', bar.dataset.dragEntry); e.dataTransfer.effectAllowed = 'move'; });
        });
        document.querySelectorAll('.day-cell[data-day]').forEach((cell) => {
          cell.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; cell.classList.add('drag-over'); });
          cell.addEventListener('dragleave', () => cell.classList.remove('drag-over'));
          cell.addEventListener('drop', (e) => {
            e.preventDefault(); cell.classList.remove('drag-over');
            const itemId = e.dataTransfer.getData('text/plain');
            if (!itemId || !itemId.startsWith('entry:')) return;
            App.actions.moveEntryToDate(itemId.slice(6), cell.dataset.day);
          });
        });
      },
      flagBadgesHtml(flags = {}) {
        const out = [];
        if (flags.f302) out.push(`<span class="flag-badge">S302</span>`);
        if (flags.letter) out.push(`<span class="flag-badge"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></span>`);
        return out.length ? `<span class="flag-badges">${out.join('')}</span>` : '';
      },
      flagTogglesHtml(scope, id, flags = {}) {
        /* «Документы» — одна строка на документ: название, статус-чип и
           флажок (02.11.2026, вариант B). Контролы прежние — [data-*-flag]
           с теми же атрибутами, поэтому обработчики и реестр блокировки
           (DEGRADED_MUTATING_SELECTORS) не менялись. */
        const row = (flag, label, done) => `
            <label class="send-row ${done ? 'is-done' : 'is-pending'}">
              <input type="checkbox" data-${scope}-flag="${flag}" data-${scope}-id="${App.utils.escapeAttr(id)}" ${done ? 'checked' : ''}>
              <span class="send-row-label">${App.utils.escapeHtml(label)}</span>
              <span class="send-row-state">${App.utils.escapeHtml(App.utils.t(done ? 'sent_done' : 'needs_sending'))}</span>
            </label>`;
        return `
          <div class="send-control" aria-label="${App.utils.escapeAttr(App.utils.t('sent_status'))}">
            <div class="send-control-head"><div><div class="send-control-title">${App.utils.t('ov_docs')}</div><div class="send-control-hint">${App.utils.t('before_visit_hint')}</div></div></div>
            <div class="send-rows">${row('letter', App.utils.t('letter_short'), !!flags.letter)}${row('s302', App.utils.t('s302_short'), !!flags.f302)}</div>
          </div>`;
      },
      renderCalendarDetails(item) {
        if (!App.els.calendarSideTitle || !App.els.calendarSideMeta || !App.els.calendarSideDetails) return; if (!item) { this.renderCalendarOverview(); App.ui.applyDegraded(); return; }
        this.setSideMode?.('detail');
        const itemData = App.data.getCalendarItemById(item.id) || item; const event = App.data.getEventById(itemData.eventId); App.els.calendarSideTitle.textContent = itemData.title; App.els.calendarSideMeta.textContent = `${App.utils.prettyDateLong(itemData.start)} — ${App.utils.prettyDateLong(itemData.end)}`;
        if (App.els.calendarSideCountdownRow) App.els.calendarSideCountdownRow.hidden = false;
        /* Статус от правильной точки («Идёт · день 3 из 6», «Через 2 дня») и тип
           визита — чипами вместо «5 дней назад» с выбором единиц (02.11.2026). */
        if (App.els.calendarSideCountdown) {
          const st = this.visitStatusText ? this.visitStatusText(itemData.start, itemData.end) : App.utils.countdownText(itemData.start, 'days');
          const typeText = App.utils.visitTypeLabel(event?.visitType);
          const today0d = new Date(); today0d.setHours(0, 0, 0, 0);
          const running = App.utils.parseLocalDate(itemData.start) <= today0d && App.utils.parseLocalDate(itemData.end) >= today0d;
          App.els.calendarSideCountdown.innerHTML = `<span class="ov-chip ${running ? 'is-now' : ''}">${App.utils.escapeHtml(st)}</span>${typeText ? `<span class="ov-chip"><span class="ov-dot" style="--ov-c:${App.utils.clampColor(event?.color)}" aria-hidden="true"></span>${App.utils.escapeHtml(typeText)}</span>` : ''}`;
        }
        const addressHtml = event?.address ? `<a href="${App.utils.mapUrl(event.address)}" target="_blank" rel="noopener noreferrer">${App.utils.escapeHtml(event.address)}</a>` : App.utils.escapeHtml(App.utils.t('no_address'));
        /* Строки «Тип: запись/неделя» и «Тип визита» убраны (02.11.2026): тип
           визита — чип в шапке, статусы — в блоке «Документы». Пустые поля
           (адрес, расписание, заметка) не показываются. Шаблон — только если
           его название расходится с заголовком записи. */
        const templateRow = event?.name && event.name !== itemData.title ? `<div class="side-row"><div class="side-label">${App.utils.tEsc('template')}</div><div class="side-value">${App.utils.escapeHtml(event.name)}</div></div>` : '';
        const sendControls = event?.visitType ? this.flagTogglesHtml(itemData.source, itemData.refId, itemData.flags) : '';
        // Last visit's results for this event (from past entries), shown for context.
        const today0 = new Date(); today0.setHours(0,0,0,0);
        const pastResult = event ? (App.state.app.entries || [])
          .filter((en) => en.eventId === event.id && en.resultNote && App.utils.parseLocalDate(en.end) < today0 && `entry:${en.id}` !== itemData.id)
          .sort((a, b) => String(b.end).localeCompare(String(a.end)))[0] : null;
        const resultRow = itemData.resultNote ? `<div class="side-row"><div class="side-label">${App.utils.t('result_note_short')}</div><div class="side-value">${App.utils.escapeHtml(itemData.resultNote)}</div></div>` : '';
        const pastResultRow = pastResult ? `<div class="side-row"><div class="side-label">${App.utils.t('last_visit_result')} (${App.utils.prettyDate(pastResult.end)})</div><div class="side-value">${App.utils.escapeHtml(pastResult.resultNote)}</div></div>` : '';
        const hasContact = event && (event.contactName || event.contactPhone || event.contactEmail || event.contactNote);
        const contactBlock = hasContact ? `<div class="send-control" style="margin-top:10px"><div class="send-control-title" style="margin-bottom:8px">${App.utils.t('contact_info')}</div>${event.contactName ? `<div class="side-row"><div class="side-label">${App.utils.t('contact_name')}</div><div class="side-value">${App.utils.escapeHtml(event.contactName)}</div></div>` : ''}${event.contactPhone ? `<div class="side-row"><div class="side-label">${App.utils.t('contact_phone')}</div><div class="side-value" style="display:flex;align-items:center;gap:6px"><a href="tel:${App.utils.escapeAttr(event.contactPhone.replace(/[^+\d]/g, ''))}">${App.utils.escapeHtml(event.contactPhone)}</a><button class="icon-btn copy-btn" type="button" data-copy-text="${App.utils.escapeAttr(event.contactPhone)}" title="${App.utils.escapeAttr(App.utils.t('copy'))}" aria-label="${App.utils.escapeAttr(App.utils.t('copy'))}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg></button></div></div>` : ''}${event.contactEmail ? `<div class="side-row"><div class="side-label">${App.utils.t('contact_email')}</div><div class="side-value" style="display:flex;align-items:center;gap:6px"><a href="mailto:${App.utils.escapeAttr(event.contactEmail)}">${App.utils.escapeHtml(event.contactEmail)}</a><button class="icon-btn copy-btn" type="button" data-copy-text="${App.utils.escapeAttr(event.contactEmail)}" title="${App.utils.escapeAttr(App.utils.t('copy'))}" aria-label="${App.utils.escapeAttr(App.utils.t('copy'))}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg></button></div></div>` : ''}${event.contactNote ? `<div class="side-row"><div class="side-label">${App.utils.t('contact_note')}</div><div class="side-value">${App.utils.escapeHtml(event.contactNote)}</div></div>` : ''}</div>` : '';
        App.els.calendarSideDetails.innerHTML = `<div class="side-quick-actions"><button class="md-btn md-btn-filled md-state-layer" type="button" id="detailEditBtn">${App.utils.tEsc('edit')}</button>${itemData.source === 'entry' && event?.visitType ? `<button class="md-btn md-btn-outlined md-state-layer side-quick-icon" type="button" id="detailLetterBtn" aria-label="${App.utils.tEsc('compose_letter')}" title="${App.utils.tEsc('compose_letter')}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></button><button class="md-btn md-btn-outlined md-state-layer side-quick-s302" type="button" id="detailS302Btn" aria-label="${App.utils.tEsc('make_s302')}" title="${App.utils.tEsc('make_s302')}">S-302</button>` : ''}<details class="more-actions"><summary class="md-btn md-btn-outlined md-state-layer side-quick-icon" aria-label="${App.utils.tEsc('more_actions')}" title="${App.utils.tEsc('more_actions')}"><span aria-hidden="true">⋯</span></summary><div class="actions-grid">${itemData.source === 'entry' && event?.visitType ? `<button class="md-btn md-btn-outlined md-state-layer" type="button" id="detailVisitFormBtn">${App.utils.tEsc('visit_form_btn')}</button><span class="menu-wrap" style="position:relative;display:block"><button class="md-btn md-btn-outlined md-state-layer" type="button" id="detailCreateDocBtn" aria-haspopup="menu" aria-expanded="false" style="width:100%"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3v5h5"/><path d="M19 8v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7z"/><path d="M9 13h6M9 17h4"/></svg> ${App.utils.tEsc('docs_create')}</button><div class="cp-docmenu" id="detailDocMenu" role="menu" hidden></div></span><button class="md-btn md-btn-outlined md-state-layer" type="button" id="detailDocsBtn"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3v5h5"/><path d="M19 8v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7z"/><path d="M9 13h6M9 17h4"/></svg> ${App.utils.tEsc('docs_title_short')}</button><hr class="actions-sep">` : ''}<button class="md-btn md-btn-outlined md-state-layer" type="button" id="detailShareBtn"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/></svg> ${App.utils.tEsc('share')}</button><a class="md-btn md-btn-outlined md-state-layer" href="${App.utils.googleCalendarUrl(itemData, event)}" target="_blank" rel="noopener noreferrer">${App.utils.tEsc('google_calendar')}</a><button class="md-btn md-btn-outlined md-state-layer" type="button" id="detailIcsBtn">${App.utils.tEsc('apple_calendar')}</button></div></details></div>${templateRow}${event?.address ? `<div class="side-row"><div class="side-label">${App.utils.tEsc('address')}</div><div class="side-value">${addressHtml}</div></div>` : ''}${event?.schedule ? `<div class="side-row"><div class="side-label">${App.utils.tEsc('schedule')}</div><div class="side-value">${App.utils.escapeHtml(event.schedule)}</div></div>` : ''}${itemData.note ? `<div class="side-row"><div class="side-label">${App.utils.tEsc('note')}</div><div class="side-value">${App.utils.escapeHtml(itemData.note)}</div></div>` : ''}${resultRow}${pastResultRow}${sendControls}${contactBlock}`;
        const editBtn = document.getElementById('detailEditBtn'); if (editBtn) editBtn.addEventListener('click', () => App.actions.openCalendarEditorForItem(itemData.id));
        const icsBtn = document.getElementById('detailIcsBtn'); if (icsBtn) icsBtn.addEventListener('click', () => App.actions.exportSingleEventIcs(itemData.id));
        document.getElementById('detailShareBtn')?.addEventListener('click', () => App.ui.shareWeekText(itemData, event));
        document.getElementById('detailVisitFormBtn')?.addEventListener('click', () => App.ui.openVisitForm(itemData.id));
        document.getElementById('detailLetterBtn')?.addEventListener('click', () => App.ui.openLetterModal(itemData.id));
        document.getElementById('detailDocsBtn')?.addEventListener('click', () => App.ui.openVisitDocsModal(itemData.id));
        document.getElementById('detailCreateDocBtn')?.addEventListener('click', (e) => {
          e.stopPropagation();
          App.ui.toggleDocMenu(itemData.id, e.currentTarget);
        });
        document.getElementById('detailS302Btn')?.addEventListener('click', () => App.ui.sendS302(itemData.refId));
        /* Меню «⋯» быстрых действий — выпадающий слой поверх сведений, а не
           лента внутри прокрутки панели: закрывается выбором пункта, кликом
           мимо и Escape. Глобальный слушатель ставится один раз. */
        const sideMore = App.els.calendarSideDetails.querySelector('.more-actions');
        sideMore?.querySelector('.actions-grid')?.addEventListener('click', (e) => { if (e.target.closest('.actions-grid > .md-btn')) sideMore.removeAttribute('open'); });
        /* Меню не должно уходить под нижнюю навигацию телефона, за край окна или
           прокручиваемой панели (02.11.2026): места снизу мало — открывается
           вверх; не влезает ни туда, ни туда — ограничивается по высоте и
           прокручивается внутри. */
        sideMore?.addEventListener('toggle', () => {
          const grid = sideMore.querySelector('.actions-grid'); if (!grid) return;
          sideMore.classList.remove('is-up'); grid.style.maxHeight = '';
          if (!sideMore.open) return;
          const gap = 8;
          const row = sideMore.closest('.side-quick-actions').getBoundingClientRect();
          let top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cw-topbar-h')) || 0;
          let bottom = window.innerHeight;
          const nav = document.querySelector('.bottom-nav');
          if (nav && getComputedStyle(nav).display !== 'none') { const r = nav.getBoundingClientRect(); if (r.height) bottom = Math.min(bottom, r.top); }
          const pane = sideMore.closest('.calendar-side');
          if (pane && getComputedStyle(pane).overflowY !== 'visible') { const r = pane.getBoundingClientRect(); top = Math.max(top, r.top); bottom = Math.min(bottom, r.bottom); }
          const below = bottom - row.bottom - gap * 2, above = row.top - top - gap * 2, need = grid.scrollHeight;
          const up = need > below && above > below;
          sideMore.classList.toggle('is-up', up);
          const room = Math.max(120, up ? above : below);
          if (need > room) grid.style.maxHeight = `${Math.floor(room)}px`;
        });
        if (!App.ui._sideMoreBound) {
          App.ui._sideMoreBound = true;
          document.addEventListener('click', (e) => { const open = document.querySelector('.side-quick-actions .more-actions[open]'); if (open && !open.contains(e.target)) open.removeAttribute('open'); });
          document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; const open = document.querySelector('.side-quick-actions .more-actions[open]'); if (open) { open.removeAttribute('open'); open.querySelector('summary')?.focus(); } });
        }
        document.querySelectorAll('.copy-btn[data-copy-text]').forEach((btn) => btn.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          const text = btn.dataset.copyText;
          const done = () => App.utils.toast(App.utils.t('copied'));
          if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(() => done());
          else done();
        }));
        document.querySelectorAll('[data-entry-flag]').forEach((input) => input.addEventListener('change', (e) => {
          const entry = App.state.app.entries.find((it) => it.id === e.target.dataset.entryId);
          if (entry) { if (!entry.flags) entry.flags = { f302: false, letter: false }; if (e.target.dataset.entryFlag === 's302') entry.flags.f302 = e.target.checked; if (e.target.dataset.entryFlag === 'letter') entry.flags.letter = e.target.checked; App.store.save(); }
          App.ui.renderCalendarDetails(item);
        }));
        document.querySelectorAll('[data-week-flag]').forEach((input) => input.addEventListener('change', (e) => {
          let week = null; Object.values(App.state.app.serviceYears).forEach((sy) => { if (sy.weeks && sy.weeks[e.target.dataset.weekId]) week = sy.weeks[e.target.dataset.weekId]; });
          if (week) { if (e.target.dataset.weekFlag === 's302') week.flagS302 = e.target.checked; if (e.target.dataset.weekFlag === 'letter') week.flagLetter = e.target.checked; App.store.save(); }
          App.ui.renderCalendarDetails(item);
        }));
        /* Частичная перерисовка пересоздаёт [data-entry-flag]/[data-week-flag],
           поэтому блокировку нужно поставить заново — renderAll() здесь не
           вызывается, и без этого контролы снова стали бы кликабельными. */
        App.ui.applyDegraded();
      },
      renderServiceYearDayDetails(dateIso) {
        if (!App.els.calendarSideTitle || !App.els.calendarSideMeta || !App.els.calendarSideDetails) return;
        const date = App.utils.parseLocalDate(dateIso);
        if (!date) return;
        this.setSideMode?.('detail');
        if (App.els.calendarSideCountdownRow) App.els.calendarSideCountdownRow.hidden = false;
        if (App.els.calendarSideCountdown) App.els.calendarSideCountdown.textContent = App.utils.countdownText(dateIso, App.state.countdownUnit || 'days');
        if (App.els.countdownUnitSelect) App.els.countdownUnitSelect.value = App.state.countdownUnit || 'days';
        const sy = App.utils.getServiceYearForDate(date);
        const weekId = App.utils.weekIdForDate(date);
        const week = App.data.getWeek(sy, weekId);
        const weekStart = App.utils.parseLocalDate(week.start);
        const weekEnd = App.utils.parseLocalDate(week.end);
        const flagBadges = (flags = {}) => this.flagBadgesHtml(flags);
        const flagToggles = (scope, id, flags = {}) => this.flagTogglesHtml(scope, id, flags);
        const dayEntries = App.state.app.entries
          .filter((entry) => {
            const es = App.utils.parseLocalDate(entry.start);
            const ee = App.utils.parseLocalDate(entry.end);
            return es && ee && App.utils.overlaps(es, ee, date, date);
          })
          .map((entry) => {
            const event = App.data.getEventById(entry.eventId);
            return {
              id: `entry:${entry.id}`,
              entryId: entry.id,
              eventId: entry.eventId,
              event,
              title: entry.title || event?.name || App.utils.t('event'),
              color: event?.color || '#1f7a45',
              start: entry.start,
              end: entry.end,
              note: entry.note || '',
              flags: { f302: !!entry?.flags?.f302, letter: !!entry?.flags?.letter }
            };
          })
          .sort((a,b) => (a.start || '').localeCompare(b.start || ''));
        App.els.calendarSideTitle.textContent = App.utils.t('day_details_title');
        App.els.calendarSideMeta.textContent = `${App.utils.prettyDateLong(date)} · W${App.utils.weekNumber(date)} · ${App.utils.prettyDate(weekStart)} — ${App.utils.prettyDate(weekEnd)}`;
        const hol = App.utils.getHolidayNames(dateIso);
        const holidayBlock = hol ? `<div class="side-row"><div class="side-label">${App.utils.t('holiday_label')}</div><div class="side-value">${hol.map((name) => App.utils.escapeHtml(name)).join('<br>')}</div></div>` : '';
        const entriesBlock = `
          ${holidayBlock}
          <div class="side-row"><div class="side-label">${App.utils.t('entries_on_day')}</div><div class="side-value">${dayEntries.length ? '' : App.utils.escapeHtml(App.utils.t('no_entries_day'))}</div></div>
          ${dayEntries.map((it) => {
            const itemData = { id: it.id, source: 'entry', refId: it.entryId, eventId: it.eventId, title: it.title, note: it.note, start: it.start, end: it.end, flags: it.flags };
            return `<div class="side-item-card">
              <strong>${App.utils.escapeHtml(it.title)} ${flagBadges(it.flags)}</strong>
              <div class="small">${it.start} — ${it.end}</div>
              <div class="small">${App.utils.escapeHtml(it.note || App.utils.t('no_note'))}</div>
              ${it.event?.address ? `<div class="small" style="margin-top:4px"><a href="${App.utils.mapUrl(it.event.address)}" target="_blank" rel="noopener noreferrer">${App.utils.escapeHtml(it.event.address)}</a></div>` : ''}
              ${flagToggles('entry', it.entryId, it.flags)}
              <div class="entry-actions">
                <button class="md-btn md-btn-outlined md-state-layer" type="button" data-edit-calendar-item="${App.utils.escapeAttr(it.id)}">${App.utils.t('edit')}</button>
                <a class="md-btn md-btn-outlined md-state-layer" href="${App.utils.googleCalendarUrl(itemData, it.event)}" target="_blank" rel="noopener noreferrer">${App.utils.t('google_calendar')}</a>
                <button class="md-btn md-btn-outlined md-state-layer" type="button" data-ics-id="${App.utils.escapeAttr(it.id)}">${App.utils.t('apple_calendar')}</button>
                ${it.event?.address ? `<a class="md-btn md-btn-outlined md-state-layer" href="${App.utils.mapUrl(it.event.address)}" target="_blank" rel="noopener noreferrer">${App.utils.t('google_maps')}</a>` : ''}
              </div>
            </div>`;
          }).join('')}
          <div class="calendar-action-grid" style="margin-top:10px"><button class="md-btn md-btn-outlined md-state-layer" type="button" id="syAddEntryBtn">${App.utils.t('add_entry')}</button></div>`;
        App.els.calendarSideDetails.innerHTML = entriesBlock;
        document.getElementById('syAddEntryBtn')?.addEventListener('click', () => App.actions.openCalendarEditorForCreate(dateIso));
        document.querySelectorAll('[data-edit-calendar-item]').forEach((btn) => btn.addEventListener('click', (e) => {
          e.stopPropagation();
          App.actions.openCalendarEditorForItem(btn.dataset.editCalendarItem);
        }));
        document.querySelectorAll('[data-ics-id]').forEach((btn) => btn.addEventListener('click', () => App.actions.exportSingleEventIcs(btn.dataset.icsId)));
        document.querySelectorAll('[data-entry-flag]').forEach((input) => input.addEventListener('change', () => App.actions.toggleEntrySentFlag(input.dataset.entryId, input.dataset.entryFlag, input.checked)));
        /* Частичная перерисовка пересоздаёт [data-entry-flag]/[data-week-flag],
           поэтому блокировку нужно поставить заново — renderAll() здесь не
           вызывается, и без этого контролы снова стали бы кликабельными. */
        App.ui.applyDegraded();
      },
      openCalendarEditor(data, isEdit) {
        this.ensureEditorNoteField();
        if (!App.els.calendarEditor) return;
        App.els.calendarEditor.hidden = false;
        App.els.editorTitle.textContent = isEdit ? App.utils.t('edit_event') : App.utils.t('new_event');
        App.els.editorMeta.textContent = `${data.start || ''} — ${data.end || data.start || ''}`;
        App.els.editorEventSelect.innerHTML = ['<option value="">' + App.utils.tEsc('choose_template') + '</option>'].concat(App.data.allEvents().map((event) => `<option value="${App.utils.escapeAttr(event.id)}">${App.utils.escapeHtml(event.name)}</option>`)).join('');
        App.els.editorEventSelect.value = data.eventId || '';
        App.els.editorStart.value = data.start || '';
        App.els.editorEnd.value = data.end || data.start || '';
        if (App.els.editorNoteInput) App.els.editorNoteInput.value = data.note || '';
        if (App.els.editorResultInput) App.els.editorResultInput.value = data.resultNote || '';
        if (App.els.editorResultLabel) App.els.editorResultLabel.textContent = App.utils.t('result_note');
        App.els.editorReadonly.textContent = isEdit ? App.utils.t('edit_entry_help') : App.utils.t('create_entry_help');
        App.els.editorDeleteBtn.style.display = isEdit ? '' : 'none';
        const isWeekEdit = isEdit && data.source === 'week';
        if (App.els.editorFlagsRow) App.els.editorFlagsRow.hidden = isWeekEdit;
        if (App.els.editorFlagS302) App.els.editorFlagS302.checked = !!data.flags?.f302;
        if (App.els.editorFlagLetter) App.els.editorFlagLetter.checked = !!data.flags?.letter;
      },
      openStatsModal() {
        const sy = App.state.calendarYear ? App.utils.getServiceYearForDate(new Date(App.state.calendarYear, App.state.calendarMonth || 0, 1)) : App.utils.getServiceYearForDate(new Date());
        const stats = App.data.getServiceYearStats(sy);
        if (App.els.statsModalTitle) App.els.statsModalTitle.textContent = App.utils.t('stats_title');
        if (App.els.statsModalSub) App.els.statsModalSub.textContent = App.utils.serviceYearLabel(sy);
        const pct = (a, b) => b ? Math.round((a / b) * 100) : 0;
        const statCard = (label, value, sub) => `<div class="md-card" style="padding:14px;box-shadow:none"><div class="small">${label}</div><div style="font-size:26px;font-weight:800">${value}</div>${sub ? `<div class="small">${sub}</div>` : ''}</div>`;
        const unvisitedHtml = stats.unvisited.length
          ? `<div class="md-card" style="padding:14px;box-shadow:none"><div class="small" style="font-weight:700;margin-bottom:8px">${App.utils.t('unvisited_title')} (${stats.unvisited.length})</div>${stats.unvisited.map((ev) => `<div class="side-row"><div class="side-label"><span class="dot" style="background:${App.utils.clampColor(ev.color)}"></span>${App.utils.escapeHtml(ev.name)}</div><div class="side-value small">${App.utils.escapeHtml(ev.contactName || '')}</div></div>`).join('')}</div>`
          : `<div class="md-empty">${App.utils.t('unvisited_none')}</div>`;
        if (App.els.statsModalBody) App.els.statsModalBody.innerHTML = `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px">
            ${statCard(App.utils.tEsc('stats_planned'), stats.planned)}
            ${statCard(App.utils.tEsc('stats_done'), stats.done)}
            ${statCard('S-302', `${stats.s302Sent}/${stats.planned}`, `${pct(stats.s302Sent, stats.planned)}%`)}
            ${statCard(App.utils.tEsc('letter'), `${stats.letterSent}/${stats.planned}`, `${pct(stats.letterSent, stats.planned)}%`)}
          </div>${unvisitedHtml}`;
        this.openModal(App.els.statsModal);
      },
      openPlannerModal() {
        const sy = App.utils.getServiceYearForDate(new Date());
        const stats = App.data.getServiceYearStats(sy);
        if (App.els.plannerStartInput && !App.els.plannerStartInput.value) App.els.plannerStartInput.value = App.utils.iso(new Date());
        if (App.els.plannerEndInput && !App.els.plannerEndInput.value) App.els.plannerEndInput.value = App.utils.iso(stats.syEnd);
        if (App.els.plannerEventsList) App.els.plannerEventsList.innerHTML = stats.unvisited.length
          ? stats.unvisited.map((ev) => {
              const settings = App.shared.profile();
              const hasHome = typeof settings.homeLat === 'number' && typeof settings.homeLng === 'number';
              const hasCoords = typeof ev.lat === 'number' && typeof ev.lng === 'number';
              const km = (hasHome && hasCoords) ? App.utils.haversineKm(settings.homeLat, settings.homeLng, ev.lat, ev.lng) : null;
              const distLabel = km !== null ? `<span class="small" style="color:var(--md-on-surface-variant)">${App.utils.tEsc('dist_km', { km: Math.round(km) })}</span>` : `<span class="small" style="color:var(--md-on-surface-variant)">${App.utils.tEsc('dist_none')}</span>`;
              return `<label style="display:flex;align-items:center;gap:10px;padding:8px;border:1px solid var(--md-outline-variant);border-radius:12px"><input type="checkbox" data-planner-event="${App.utils.escapeAttr(ev.id)}" style="width:auto" checked /><span class="dot" style="background:${App.utils.clampColor(ev.color)}"></span><span style="flex:1">${App.utils.escapeHtml(ev.name)}</span>${distLabel}</label>`;
            }).join('')
          : `<div class="md-empty">${App.utils.tEsc('unvisited_none')}</div>`;
        if (App.els.plannerPreview) App.els.plannerPreview.textContent = '';
        this.openModal(App.els.plannerModal);
      },
      async applyAutoPlan() {
        const startIso = App.els.plannerStartInput?.value, endIso = App.els.plannerEndInput?.value;
        const rs = App.utils.parseLocalDate(startIso), re = App.utils.parseLocalDate(endIso);
        if (!rs || !re || rs > re) return App.utils.toast(App.utils.t('wrong_end_date'));
        const selectedIds = Array.from(document.querySelectorAll('[data-planner-event]:checked')).map((el) => el.dataset.plannerEvent);
        if (!selectedIds.length) return App.utils.toast(App.utils.t('planner_nothing'));

        const NEAR_KM = 100; // day-trip range from home — can return every week
        const CLUSTER_KM = 150; // congregations within this of each other join the same away-tour
        const MAX_TOUR_WEEKS = 6; // "можем оставаться на посещениях от пяти до максимум шести недель"

        const settings = App.shared.profile();   // дом — из профиля хаба (фаза 4)
        const hasHome = typeof settings.homeLat === 'number' && typeof settings.homeLng === 'number';
        const selectedEvents = selectedIds.map((id) => App.data.getEventById(id)).filter(Boolean);
        const withDistance = selectedEvents.map((ev) => {
          const hasCoords = typeof ev.lat === 'number' && typeof ev.lng === 'number';
          const distance = (hasHome && hasCoords) ? App.utils.haversineKm(settings.homeLat, settings.homeLng, ev.lat, ev.lng) : null;
          return { event: ev, distance };
        });
        // Congregations without coordinates are treated as "near" by default — we simply can't
        // tell how far they are, so they shouldn't be forced into a far-away tour.
        const nearList = withDistance.filter((e) => e.distance === null || e.distance <= NEAR_KM);
        const farPool = withDistance.filter((e) => e.distance !== null && e.distance > NEAR_KM);
        const uncoded = withDistance.filter((e) => e.distance === null).length;

        // Greedy geographic clustering: repeatedly take the farthest remaining congregation as a
        // seed and pull in every other remaining one within CLUSTER_KM of any cluster member.
        const clusters = [];
        const remaining = [...farPool];
        while (remaining.length) {
          remaining.sort((a, b) => b.distance - a.distance);
          const cluster = [remaining.shift()];
          let grew = true;
          while (grew) {
            grew = false;
            for (let i = remaining.length - 1; i >= 0; i -= 1) {
              const candidate = remaining[i];
              const closeToCluster = cluster.some((m) => App.utils.haversineKm(m.event.lat, m.event.lng, candidate.event.lat, candidate.event.lng) <= CLUSTER_KM);
              if (closeToCluster) { cluster.push(candidate); remaining.splice(i, 1); grew = true; }
            }
          }
          // Order the tour starting from the member closest to home (natural way in/out), so
          // consecutive weeks move outward instead of jumping randomly between cities.
          cluster.sort((a, b) => a.distance - b.distance);
          clusters.push(cluster);
        }
        // A cluster with more congregations than fit in one stretch becomes several consecutive tours.
        const tours = [];
        clusters.forEach((cluster) => { for (let i = 0; i < cluster.length; i += MAX_TOUR_WEEKS) tours.push(cluster.slice(i, i + MAX_TOUR_WEEKS)); });

        const isWeekBusy = (weekStart, weekEnd) => (App.state.app.entries || []).some((entry) => {
          const es = App.utils.parseLocalDate(entry.start), ee = App.utils.parseLocalDate(entry.end);
          return es && ee && App.utils.overlaps(es, ee, weekStart, weekEnd);
        });
        const occupied = new Set();
        const weekFree = (weekStart) => !occupied.has(App.utils.iso(weekStart)) && !isWeekBusy(weekStart, App.utils.addDays(weekStart, 6));
        const assignments = [];

        // Place each far-away tour into the first run of fully-free consecutive weeks that fits it.
        tours.forEach((tour) => {
          let cursor = App.utils.startOfWeek(rs); if (cursor < rs) cursor = App.utils.addDays(cursor, 7);
          while (cursor <= re) {
            let fits = true;
            for (let k = 0; k < tour.length; k += 1) { if (!weekFree(App.utils.addDays(cursor, k * 7))) { fits = false; break; } }
            if (fits) {
              tour.forEach((member, k) => {
                const weekStart = App.utils.addDays(cursor, k * 7);
                occupied.add(App.utils.iso(weekStart));
                const vStart = App.utils.addDays(weekStart, 1), vEnd = App.utils.addDays(weekStart, 6);
                assignments.push({ eventId: member.event.id, event: member.event, start: App.utils.iso(vStart), end: App.utils.iso(vEnd) });
              });
              break;
            }
            cursor = App.utils.addDays(cursor, 7);
          }
        });

        // Fill remaining free weeks with the near (day-trip) congregations, in list order.
        let cursor = App.utils.startOfWeek(rs); if (cursor < rs) cursor = App.utils.addDays(cursor, 7);
        for (const { event } of nearList) {
          while (cursor <= re && !weekFree(cursor)) cursor = App.utils.addDays(cursor, 7);
          if (cursor > re) break;
          occupied.add(App.utils.iso(cursor));
          const vStart = App.utils.addDays(cursor, 1), vEnd = App.utils.addDays(cursor, 6);
          assignments.push({ eventId: event.id, event, start: App.utils.iso(vStart), end: App.utils.iso(vEnd) });
          cursor = App.utils.addDays(cursor, 7);
        }

        if (!assignments.length) return App.utils.toast(App.utils.t('planner_no_free_weeks'));
        assignments.sort((a, b) => String(a.start).localeCompare(String(b.start)));
        const summary = assignments.map((a) => `${a.event?.name}: ${App.utils.prettyDate(a.start)} — ${App.utils.prettyDate(a.end)}`).join('\n');
        const clusterNote = tours.length ? '\n\n' + App.utils.tn('tours_grouped', Math.max(tours.length, clusters.length), { count: Math.max(tours.length, clusters.length) }) : '';
        const uncodedNote = uncoded ? '\n' + App.utils.t('uncoded_note', { count: uncoded }) : '';
        if (!(await App.utils.confirm(`${App.utils.t('planner_confirm')} (${assignments.length}):${uncodedNote}\n\n${summary}${clusterNote}`))) return;
        assignments.forEach((a) => App.state.app.entries.push({ id: App.utils.uid('entry'), eventId: a.eventId, start: a.start, end: a.end, title: a.event?.name || '', note: '', flags: { f302: false, letter: false }, resultNote: '', source: 'entry' }));
        App.store.save();
        this.closeModal(App.els.plannerModal);
        App.ui.renderAll();
        App.utils.toast(`${App.utils.t('planner_created')}: ${assignments.length}`);
      },
      checkAutoBackupReminder() {
        try {
          const last = App.state.app.meta?.lastBackupAt ? new Date(App.state.app.meta.lastBackupAt) : null;
          const days = last ? Math.floor((Date.now() - last.getTime()) / 86400000) : Infinity;
          if (days >= 7) {
            const label = last ? App.utils.t('backup_overdue', { days }) : App.utils.t('backup_never');
            App.utils.confirm(`${label}\n\n${App.utils.t('backup_prompt')}`).then((yes) => { if (yes) App.actions.downloadBackup(); });
          }
        } catch (_) {}
      },
      wrapSelection(editor, styleProp, value) {
        const sel = window.getSelection ? window.getSelection() : null;
        if (!sel || !sel.rangeCount || sel.isCollapsed) return false;
        const range = sel.getRangeAt(0);
        if (editor.contains && !editor.contains(range.commonAncestorContainer)) return false;
        let container = range.commonAncestorContainer;
        if (container.nodeType === 3) container = container.parentNode;
        if (container && container.dataset && container.dataset.rteStyleProp === styleProp && container.textContent === range.toString() && range.toString().length) {
          // Selection exactly matches an existing styled span — toggle it off (unwrap).
          const parent = container.parentNode;
          while (container.firstChild) parent.insertBefore(container.firstChild, container);
          parent.removeChild(container);
          return true;
        }
        // Simple case: the selection sits inside a single element — wrap it in one go.
        try {
          const span = document.createElement('span');
          span.dataset.rteStyleProp = styleProp;
          span.style[styleProp] = value;
          range.surroundContents(span);
          const newRange = document.createRange();
          newRange.selectNodeContents(span);
          sel.removeAllRanges();
          sel.addRange(newRange);
          return true;
        } catch (_) {
          // surroundContents() throws when the selection crosses element boundaries (the common
          // case: dragging across two or more paragraphs). The previous fallback was
          // extractContents() + wrap-everything-in-one-inline-span, which pulled the block
          // elements themselves inside an inline span and collapsed separate paragraphs into a
          // single run of text — this is what "формат письма ломается" was. Instead, style each
          // selected TEXT NODE individually so the surrounding block structure stays untouched.
        }
        const walker = document.createTreeWalker(range.commonAncestorContainer, NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
            if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
            return range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
          },
        });
        const textNodes = [];
        let current = walker.nextNode();
        while (current) { textNodes.push(current); current = walker.nextNode(); }
        if (!textNodes.length) return false;
        const wrapped = [];
        textNodes.forEach((node) => {
          // Only the selected PART of the first/last node is inside the range.
          const start = node === range.startContainer ? range.startOffset : 0;
          const end = node === range.endContainer ? range.endOffset : node.nodeValue.length;
          if (end <= start) return;
          const piece = document.createRange();
          piece.setStart(node, start);
          piece.setEnd(node, end);
          const span = document.createElement('span');
          span.dataset.rteStyleProp = styleProp;
          span.style[styleProp] = value;
          try { piece.surroundContents(span); wrapped.push(span); } catch (_) { /* skip this node */ }
        });
        if (!wrapped.length) return false;
        const newRange = document.createRange();
        newRange.setStartBefore(wrapped[0]);
        newRange.setEndAfter(wrapped[wrapped.length - 1]);
        sel.removeAllRanges();
        sel.addRange(newRange);
        return true;
      },
      /**
       * Html письма → абзацы для PDF: [{ runs, align, list, n, tight }].
       * `list` — 'ul' | 'ol' у пункта списка (`n` — его номер); `tight` — после
       * абзаца нет отбивки: дальше его же строка (<br>) или следующий пункт.
       */
      parseRichLetterBlocks(html) {
        const container = document.createElement('div');
        container.innerHTML = html;
        const INLINE_TAGS = ['B', 'STRONG', 'I', 'EM', 'U', 'SPAN', 'A', 'FONT', 'SUB', 'SUP', 'SMALL', 'MARK'];
        const blocks = [];
        let pending = []; // куски строки, которая сейчас собирается
        const styleOf = (el, inherited) => {
          const style = el.style || {};
          const tag = (el.tagName || '').toUpperCase();
          return {
            bold: inherited.bold || style.fontWeight === 'bold' || tag === 'B' || tag === 'STRONG',
            italic: inherited.italic || style.fontStyle === 'italic' || tag === 'I' || tag === 'EM',
            underline: inherited.underline || style.textDecoration === 'underline' || tag === 'U',
            size: (style.fontSize ? parseInt(style.fontSize, 10) : null) || inherited.size,
          };
        };
        /* `blank` — пустой абзац с пробелом (&nbsp;) остаётся: это отступ. */
        const flush = (ctx, tight, blank) => {
          const has = blank ? pending.length : pending.some((r) => r.text.trim());
          if (has) {
            blocks.push({ runs: pending, align: ctx.align, list: ctx.first ? ctx.list : '', n: ctx.n, inList: !!ctx.list, tight: !!tight });
            ctx.first = false;
          }
          pending = [];
          return !!has;
        };
        /* childNodes, а не children: первая строка contenteditable часто лежит
           голым текстом, и без неё из PDF молча пропадал первый абзац. */
        const walk = (parent, style, ctx, inline) => {
          const before = blocks.length;
          Array.from(parent.childNodes).forEach((node) => {
            if (node.nodeType === 3) {
              if (node.textContent) pending.push({ text: node.textContent, ...style });
              return;
            }
            if (node.nodeType !== 1) return;
            const tag = (node.tagName || '').toUpperCase();
            if (tag === 'BR') {
              /* Перенос внутри абзаца — новая строка без отбивки; второй подряд и
                 перенос прямо в корне — отбивка. */
              if (!flush(ctx, ctx.inBlock) && ctx.inBlock && blocks.length > before) blocks[blocks.length - 1].tight = false;
              return;
            }
            if (INLINE_TAGS.includes(tag)) { walk(node, styleOf(node, style), ctx, true); return; }
            const isList = tag === 'UL' || tag === 'OL';
            flush(ctx, isList && ctx.list);
            const next = {
              align: (node.style && node.style.textAlign) || node.getAttribute('align') || ctx.align,
              list: ctx.list, n: ctx.n, first: ctx.first, inBlock: true,
            };
            if (isList) { next.list = tag.toLowerCase(); next.count = (node.start || 1) - 1; next.first = false; }
            if (tag === 'LI' && ctx.count !== undefined) { ctx.count += 1; next.n = ctx.count; next.first = true; }
            walk(node, styleOf(node, style), next, false);
            if (!isList && tag !== 'LI') ctx.first = next.first;
            if (tag === 'LI' && blocks.length) blocks[blocks.length - 1].tight = true;
            /* Последний пункт — конец абзаца, но не у списка внутри пункта. */
            if (isList && !ctx.list && blocks.length) blocks[blocks.length - 1].tight = false;
          });
          if (!inline) {
            flush(ctx, false, ctx.inBlock && blocks.length === before && !ctx.list);
            /* <br> в конце абзаца ничего не начинает. */
            if (ctx.inBlock && !ctx.list && blocks.length > before) blocks[blocks.length - 1].tight = false;
          }
        };
        walk(container, { bold: false, italic: false, underline: false, size: null }, { align: '', list: '', n: 0, first: false, inBlock: false }, false);
        return blocks;
      },
      letterTypeSuffix(visitType) {
        return visitType === 'group' ? 'Group' : visitType === 'pregroup' ? 'Pregroup' : 'Congregation';
      },
      /**
       * Рамка письма перед визитом: язык, дата, обращение и заключение.
       * Язык — язык ТЕКСТА письма, который реально уйдёт на бумагу (решение Алекса
       * 21.10.2026: «по языку документа»), а не язык интерфейса и не жёсткий uk-UA.
       * Обращение и заключение — документы «Документов» (visit.letter.greeting /
       * .closing), их можно править; запасной текст — прежний украинский.
       */
      letterFrame(entry, event, bodyHtml) {
        const lang = this.detectTextLanguage(bodyHtml) || this.docLang();
        const locale = DOC_LOCALES[lang] || 'uk-UA';
        const pick = (ctx, fallback) => {
          try { const f = self.CWTemplates && self.CWTemplates.text ? self.CWTemplates.text(ctx, lang) : null; if (f && f.body) return f.body; } catch (_) { /* общий слой недоступен */ }
          return fallback;
        };
        return {
          lang,
          today: new Date().toLocaleDateString(locale, { day: '2-digit', month: 'long', year: 'numeric' }),
          greeting: this.substitutePlaceholders(pick('visit.letter.greeting', '<p><b>Дорогі брати!</b></p>'), entry, event),
          closing: this.substitutePlaceholders(pick('visit.letter.closing', '<p>Я вже з нетерпінням чекаю на цю зустріч і надсилаю вам теплі вітання братньої любові,</p><p><b>Ваш {{senderName}}</b></p>'), entry, event),
        };
      },
      // Character-based language detection — no dictionaries/libraries needed, just letters that
      // are unique to one language and never appear in the others we support.
      detectTextLanguage(text) {
        if (!text) return null;
        const stripped = String(text).replace(/<[^>]+>/g, ' ').replace(/\{[a-z_]+\}/gi, ' ');
        /* Сначала письменность. Русский текст с «München» или «Łódź» содержит латинские
           диакритики, но остаётся русским: решает, чего букв больше — кириллицы или латиницы. */
        const cyrCount = (stripped.match(/[а-яёіїєґ]/gi) || []).length;
        const latCount = (stripped.match(/[a-zäöüßąćęłńóśźż]/gi) || []).length;
        if (cyrCount && cyrCount >= latCount) return /[іїєґІЇЄҐ]/.test(stripped) ? 'uk' : 'ru';
        if (/[іїєґІЇЄҐ]/.test(stripped)) return 'uk'; // letters that exist in Ukrainian but not Russian
        if (/[ąćęłńśźżĄĆĘŁŃŚŹŻ]/.test(stripped)) return 'pl'; // Polish-only diacritics
        if (/[äöüßÄÖÜ]/.test(stripped)) return 'de'; // German-only diacritics/ligature
        // Polish text often has no diacritics at all in short phrases — a secondary check for
        // distinctive Polish function words, checked only after the stronger diacritic signals
        // above (avoids e.g. "nie", which also means something in German, causing a false match).
        if (/\b(się|czy|będzie|przez|który|która)\b/i.test(stripped)) return 'pl';
        if (/[ыэъЫЭЪ]/.test(stripped)) return 'ru'; // letters that exist in Russian but not Ukrainian
        if (/[а-яёА-ЯЁ]/.test(stripped)) return 'ru'; // generic Cyrillic with no distinguishing letter found — ru as the more common default
        if (/[a-zA-Z]/.test(stripped)) return 'en';
        return null;
      },
      // Determines the letter's real language from its actual text — NOT from the app's interface
      // language — checking, in priority order, whatever text this specific letter will actually
      // Determines the letter's real language — NOT from the app's interface language. An
      // explicitly configured formLanguage on the event is a deliberate choice and wins outright.
      // Otherwise, detect from whatever text this specific letter will actually contain, checked
      // in order: the entry's own saved email body, the letter body template (Page 1, the most
      // deliberately-authored text), the type's default email body template, and the salutation
      // line. Only if none of that yields any signal does it fall back to the UI language.
      detectLetterLanguage(entry, event) {
        if (entry?.emailLang && EMAIL_LANGS.includes(entry.emailLang)) return entry.emailLang;
        if (event?.formLanguage) return event.formLanguage;
        const suffix = this.letterTypeSuffix(event?.visitType);
        const settings = App.state.app.settings;
        const candidates = [
          entry?.emailBody,
          this.getLetterTemplateFor(event?.visitType),
          this.getEmailBodyFor(suffix),
          this.getSalutationFor(suffix),
        ];
        for (const candidate of candidates) {
          const detected = this.detectTextLanguage(candidate);
          if (detected) return detected;
        }
        return settings.language || 'ru';
      },
      buildLetterSubject(entry, event, langOverride) {
        if (!entry) return '';
        const lang = langOverride || this.detectLetterLanguage(entry, event);
        const parts = LETTER_SUBJECT_PARTS[lang] || LETTER_SUBJECT_PARTS.ru;
        const suffix = this.letterTypeSuffix(event?.visitType);
        const typeLabel = parts.type[suffix];
        const name = entry.title || event?.name || '';
        const fmt = (iso) => { const d = App.utils.parseLocalDate(iso); return d ? `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}` : ''; };
        return `${parts.prefix} ${typeLabel} ${name} ${parts.from} ${fmt(entry.start)} ${parts.to} ${fmt(entry.end)}`.replace(/\s+/g, ' ').trim();
      },
      /* ═══════════════════════════════════════════════════════════════════
         ДОСТУП К ДОКУМЕНТАМ (фаза 2б, 12.08.2026)

         Тексты писем переехали из настроек модуля в общее хранилище
         (shared/templates.js). Читать и писать их напрямую через
         `settings['letterTemplate' + suffix]` больше нельзя — только через
         методы ниже.

         ⚠️ КАЖДЫЙ ЧИТАЮЩИЙ МЕТОД ОБЯЗАН УМЕТЬ ОТКАТИТЬСЯ В НАСТРОЙКИ. Чтение
         базы асинхронно, а письмо собирается синхронно. Пока
         `CWTemplates.stored` равен false (доля секунды после загрузки страницы)
         или пока перенос не выполнен, действует прежний источник. Иначе
         пользователь в этот момент получил бы системный текст вместо своего и
         не заметил бы подмены.
         ═══════════════════════════════════════════════════════════════════ */
      syncEventVisitFieldsVisibility() {
        if (App.els.eventVisitOnlyFields) App.els.eventVisitOnlyFields.style.display = App.els.eventVisitTypeInput?.value ? 'contents' : 'none';
      },
      renderEventDistanceStatus() {
        if (!App.els.eventDistanceStatus) return;
        const coords = App.state.editingEventCoords;
        const settings = App.shared.profile();   // дом — из профиля хаба (фаза 4)
        if (!coords) { App.els.eventDistanceStatus.textContent = ''; return; }
        if (typeof settings.homeLat === 'number' && typeof settings.homeLng === 'number') {
          const km = App.utils.haversineKm(settings.homeLat, settings.homeLng, coords.lat, coords.lng);
          App.els.eventDistanceStatus.textContent = km === null ? App.utils.t('geo_saved') : App.utils.t('geo_distance', { km: Math.round(km) });
        } else {
          App.els.eventDistanceStatus.textContent = App.utils.t('geo_saved_hint');
        }
      },
      async geocodeCurrentEvent() {
        const address = App.els.eventAddressInput?.value.trim();
        if (!address) return App.utils.toast(App.utils.t('geo_need_address'));
        if (App.els.eventDistanceStatus) App.els.eventDistanceStatus.textContent = App.utils.t('geo_locating');
        const result = await App.utils.geocodeAddress(address);
        if (!result) { if (App.els.eventDistanceStatus) App.els.eventDistanceStatus.textContent = App.utils.t('geo_failed'); return; }
        App.state.editingEventCoords = { lat: result.lat, lng: result.lng };
        // If editing an existing (already saved) event, persist immediately so the user doesn't have to remember to hit Save.
        if (App.state.editingEventId) {
          // Писать надо в СЫРУЮ запись: getEventById() с шага 4а отдаёт
          // объединённую копию, и правка в ней исчезла бы молча.
          const existing = App.data.getRawEventById(App.state.editingEventId);
          if (existing) {
            existing.lat = result.lat; existing.lng = result.lng;
            App.store.save();
            // Координаты — машинная форма адреса, то есть часть идентификации.
            App.shared.directory.mirror(existing);
          }
        }
        App.ui.renderEventDistanceStatus();
      },
      retranslateVisitFormWeekdays(oldLang, newLang) {
        const state = App.state.visitFormData; if (!state) return;
        const weekdayKeys = ['weekdayMon','weekdayTue','weekdayWed','weekdayThu','weekdayFri','weekdaySat','weekdaySun'];
        const newDict = VP_I18N_DICTS[newLang] || VP_I18N_DICTS.ru;
        // A day label may have been typed in ANY language (including before this feature existed,
        // or after manual edits) — match it against every known language's weekday names, not just
        // the one it was supposedly created in, then rewrite it in the newly selected language.
        const findKeyForLabel = (label) => weekdayKeys.find((key) => Object.values(VP_I18N_DICTS).some((dict) => dict[key] === label));
        (state.servicePlan || []).forEach((day) => {
          const key = findKeyForLabel(day.label);
          if (key) day.label = newDict[key];
        });
        (state.meals || []).forEach((meal) => {
          const key = findKeyForLabel(meal.day);
          if (key) meal.day = newDict[key];
        });
      },
      // ===================== Merged: Visit Form (formerly a separate app) =====================
      vpDefaultsForType(state, type) {
        const dayLabels = {
          pregroup: ['weekdayThu','weekdayFri','weekdaySat','weekdaySun'],
          group: ['weekdayWed','weekdayThu','weekdayFri','weekdaySat','weekdaySun'],
          meeting: ['weekdayWed','weekdayThu','weekdayFri','weekdaySat','weekdaySun'],
        };
        const pastoralCount = { pregroup: 0, group: 2, meeting: 3 };
        if (!state.servicePlan.length && dayLabels[type]) {
          state.servicePlan = dayLabels[type].map((dayKey) => ({ id: App.utils.uid('vd'), label: buildVpI18n(state.language).t(dayKey), rows: [{ id: App.utils.uid('vr'), time: '', place: '', partner: '', kind: '', session: '' }] }));
        }
        if (!state.pastoralVisits.length) {
          const count = pastoralCount[type] || 0;
          state.pastoralVisits = Array.from({ length: count }, () => ({ id: App.utils.uid('vp'), name: '', day: '', time: '', partner: '', reason: '' }));
        }
        if (!state.meals.length) state.meals = [{ id: App.utils.uid('vm'), day: '', time: '', place: '', host: '', phone: '', note: '' }];
      },
      openVisitForm(itemId) {
        const item = App.data.getCalendarItemById(itemId);
        if (!item || item.source !== 'entry') return App.utils.toast(App.utils.t('vf_only_visits'));
        const entry = App.state.app.entries.find((e) => e.id === item.refId);
        if (!entry) return;
        const event = App.data.getEventById(entry.eventId);
        App.state.visitFormEntryId = entry.id;
        const visitTypeMap = { congregation: 'meeting', group: 'group', pregroup: 'pregroup' };
        const saved = entry.visitForm;
        // Язык документа общего слоя знает все пять языков экосистемы, и
        // формуляр визита теперь тоже: немецкий блок VP_I18N_DICTS залит
        // допником №2 (18.08.2026). Нормализация ОСТАЁТСЯ и снята быть не
        // может — она страхует от языка, которого нет в таблице формуляра
        // (следующий язык экосистемы придёт в общий слой раньше, чем в
        // VP_I18N_DICTS). Без неё селект показал бы «Русский», состояние
        // осталось бы чужим, а PDF вышел бы русским — подпись врала бы
        // о содержимом.
        const wantedLang = event?.formLanguage || App.shared.docLang() || 'ru';
        const defaultLang = VP_I18N_DICTS[wantedLang] ? wantedLang : 'ru';
        const state = saved ? JSON.parse(JSON.stringify(saved)) : { visitType: visitTypeMap[event?.visitType] || 'meeting', language: defaultLang, meetings: [], servicePlan: [], pastoralVisits: [], meals: [], notes: '' };
        // Нужны формуляру: название собрания/группы в шапке PDF и период визита,
        // из которого считаются даты для каждого дня недели (визит стартует во вторник).
        state.congregationName = entry.title || event?.name || '';
        state.congNumber = event?.congNumber || ''; // для строки "Название (№)" в шапке PDF
        state.visitStart = entry.start || '';
        state.visitEnd = entry.end || '';
        if (!state.language) state.language = defaultLang; // older saved forms predating this field
        this.vpDefaultsForType(state, state.visitType);
        this.retranslateVisitFormWeekdays(null, state.language); // fixes any day names left over in the wrong language from before this feature existed, or from an interface-language fallback used previously
        App.state.visitFormData = state;
        if (App.els.vfVisitType) App.els.vfVisitType.value = state.visitType;
        if (App.els.vfLanguageSelect) App.els.vfLanguageSelect.value = state.language;
        if (App.els.vfNotesInput) App.els.vfNotesInput.value = state.notes || '';
        if (App.els.visitFormSub) App.els.visitFormSub.textContent = `${entry.title || event?.name || ''} · ${App.utils.prettyDateLong(entry.start)} — ${App.utils.prettyDateLong(entry.end)}`;
        this.renderVisitFormLanguageReminder();
        this.renderVisitFormLists();
        this.openModal(App.els.visitFormModal);
      },
      closeLetterModal() {
        this.closeModal(App.els.letterModal);
      },
      renderVisitFormLanguageReminder() {
        if (!App.els.vfLanguageReminder) return;
        const lang = App.state.visitFormData?.language || 'ru';
        const interfaceLang = App.state.app.settings.language || 'ru';
        const langName = VP_LANG_NAMES[lang] || lang;
        if (lang !== interfaceLang) {
          App.els.vfLanguageReminder.innerHTML = App.utils.t('vf_language_mismatch', { doc: App.utils.escapeHtml(langName), ui: App.utils.escapeHtml(VP_LANG_NAMES[interfaceLang] || interfaceLang) });
        } else {
          App.els.vfLanguageReminder.innerHTML = App.utils.t('vf_language_note', { lang: App.utils.escapeHtml(langName) });
        }
      },
      saveVisitFormState() {
        const entry = App.state.app.entries.find((e) => e.id === App.state.visitFormEntryId);
        if (!entry || !App.state.visitFormData) return;
        App.state.visitFormData.notes = App.els.vfNotesInput?.value || '';
        entry.visitForm = JSON.parse(JSON.stringify(App.state.visitFormData));
        App.store.save();
      },
      renderVisitFormLists() {
        const state = App.state.visitFormData; if (!state) return;
        const esc = App.utils.escapeHtml, escA = App.utils.escapeAttr;
        const vpi = buildVpI18n(state.language);
        // Meetings
        if (App.els.vfMeetingsList) App.els.vfMeetingsList.innerHTML = state.meetings.length ? state.meetings.map((m) => `
          <div class="md-card" style="padding:10px;box-shadow:none" data-row-id="${escA(m.id)}" data-row-kind="meeting">
            <div class="form-grid">
              <label><span class="small">${App.utils.tEsc('type')}</span><select data-field="type">${vpi.MEETING_TYPES.map((mt) => `<option value="${mt}" ${m.type === mt ? 'selected' : ''}>${esc(vpi.t(mt))}</option>`).join('')}</select></label>
              <label><span class="small">${App.utils.tEsc('vf_day')}</span><input data-field="day" type="text" value="${escA(m.day)}" /></label>
              <label><span class="small">${App.utils.tEsc('vf_time')}</span><input data-field="time" type="text" value="${escA(m.time)}" /></label>
              <label><span class="small">${App.utils.tEsc('vf_place')}</span><input data-field="place" type="text" value="${escA(m.place)}" /></label>
            </div>
            <button class="md-btn md-btn-danger md-state-layer" type="button" data-remove-row style="margin-top:8px">${App.utils.tEsc('vf_delete_row')}</button>
          </div>`).join('') : `<div class="md-empty">${App.utils.tEsc('vf_no_meetings')}</div>`;
        // Service plan (grouped by day)
        if (App.els.vfServiceDaysList) App.els.vfServiceDaysList.innerHTML = state.servicePlan.map((day) => `
          <div class="md-card" style="padding:10px;box-shadow:none" data-day-id="${escA(day.id)}">
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><input data-day-field="label" type="text" value="${escA(day.label)}" style="font-weight:700" /><button class="md-btn md-btn-danger md-state-layer" type="button" data-remove-day style="white-space:nowrap">${App.utils.tEsc('vf_delete_day')}</button></div>
            ${day.rows.map((r) => {
              const listId = r.session === 'before' ? 'vfTimeOptionsBefore' : r.session === 'after' ? 'vfTimeOptionsAfter' : 'vfTimeOptionsDefault';
              return `
              <div class="form-grid" data-row-id="${escA(r.id)}" data-row-kind="service" data-day-id="${escA(day.id)}" style="margin-bottom:8px">
                <label><span class="small">${App.utils.tEsc('vf_time')}</span>
                  <div class="session-toggle">
                    <button type="button" class="session-toggle-btn ${r.session === 'before' ? 'active' : ''}" data-set-session="before">${App.utils.tEsc('vf_session_before')}</button>
                    <button type="button" class="session-toggle-btn ${r.session === 'after' ? 'active' : ''}" data-set-session="after">${App.utils.tEsc('vf_session_after')}</button>
                  </div>
                  <input data-field="time" type="text" list="${listId}" value="${escA(r.time)}" placeholder="${escA(App.utils.tEsc('vf_time_ph'))}" />
                </label>
                <label><span class="small">${App.utils.tEsc('vf_place')}</span><input data-field="place" type="text" value="${escA(r.place)}" /></label>
                <label><span class="small">${App.utils.tEsc('vf_partner_label')}</span><input data-field="partner" type="text" placeholder="${escA(App.utils.tEsc('vf_partner_ph'))}" value="${escA(r.partner)}" /></label>
                <label><span class="small">${App.utils.tEsc('vf_kind')}</span><input data-field="kind" type="text" value="${escA(r.kind)}" /></label>
                <button class="md-btn md-btn-danger md-state-layer" type="button" data-remove-row style="grid-column:1 / -1">${App.utils.tEsc('vf_delete_service_row')}</button>
              </div>`;
            }).join('')}
            <button class="md-btn md-btn-outlined md-state-layer" type="button" data-add-service-row="${escA(day.id)}">${App.utils.tEsc('vf_add_service_row')}</button>
          </div>`).join('') || `<div class="md-empty">${App.utils.tEsc('vf_no_days')}</div>`;
        // Pastoral visits — hidden entirely for pregroup, matching the original app's rule
        const showPastoral = state.visitType !== 'pregroup';
        if (App.els.vfPastoralHeading) App.els.vfPastoralHeading.style.display = showPastoral ? '' : 'none';
        if (App.els.vfAddPastoralBtn) App.els.vfAddPastoralBtn.style.display = showPastoral ? '' : 'none';
        if (App.els.vfPastoralList) {
          App.els.vfPastoralList.style.display = showPastoral ? '' : 'none';
          App.els.vfPastoralList.innerHTML = state.pastoralVisits.length ? state.pastoralVisits.map((p) => `
            <div class="md-card" style="padding:10px;box-shadow:none" data-row-id="${escA(p.id)}" data-row-kind="pastoral">
              <div class="form-grid">
                <label><span class="small">${App.utils.tEsc('vf_name')}</span><input data-field="name" type="text" value="${escA(p.name)}" /></label>
                <label><span class="small">${App.utils.tEsc('vf_day')}</span><input data-field="day" type="text" value="${escA(p.day)}" /></label>
                <label><span class="small">${App.utils.tEsc('vf_time')}</span><input data-field="time" type="text" value="${escA(p.time)}" /></label>
                <label><span class="small">${App.utils.tEsc('vf_partner_label')}</span><input data-field="partner" type="text" placeholder="${escA(App.utils.tEsc('vf_partner_ph'))}" value="${escA(p.partner)}" /></label>
                <label style="grid-column:1 / -1"><span class="small">${App.utils.tEsc('vf_reason')}</span><input data-field="reason" type="text" value="${escA(p.reason)}" /></label>
              </div>
              <button class="md-btn md-btn-danger md-state-layer" type="button" data-remove-row style="margin-top:8px">${App.utils.tEsc('vf_delete_row')}</button>
            </div>`).join('') : `<div class="md-empty">${App.utils.tEsc('vf_no_pastoral')}</div>`;
        }
        // Meals
        const MEAL_TIME_OPTIONS = ['12:30', '12:45', '13:00', '13:30'];
        const mealDayOptions = (selectedDay) => vpi.MEAL_DAY_KEYS.map((dk) => {
          const label = vpi.t(dk);
          return `<option value="${escA(label)}" ${selectedDay === label ? 'selected' : ''}>${esc(label)}</option>`;
        }).join('');
        if (App.els.vfMealsList) App.els.vfMealsList.innerHTML = state.meals.length ? state.meals.map((m) => `
          <div class="md-card" style="padding:10px;box-shadow:none" data-row-id="${escA(m.id)}" data-row-kind="meal">
            <div class="form-grid">
              <label><span class="small">${App.utils.tEsc('vf_day')}</span><select data-field="day"><option value=""></option>${mealDayOptions(m.day)}</select></label>
              <label><span class="small">${App.utils.tEsc('vf_time')}</span><select data-field="time"><option value=""></option>${MEAL_TIME_OPTIONS.map((tm) => `<option value="${tm}" ${m.time === tm ? 'selected' : ''}>${tm}</option>`).join('')}</select></label>
              <label><span class="small">${App.utils.tEsc('vf_place')}</span><input data-field="place" type="text" value="${escA(m.place)}" /></label>
              <label><span class="small">${App.utils.tEsc('vf_host')}</span><input data-field="host" type="text" value="${escA(m.host)}" /></label>
              <label><span class="small">${App.utils.tEsc('vf_phone')}</span><input data-field="phone" type="text" value="${escA(m.phone)}" /></label>
              <label><span class="small">${App.utils.tEsc('vf_note')}</span><input data-field="note" type="text" value="${escA(m.note)}" /></label>
            </div>
            <button class="md-btn md-btn-danger md-state-layer" type="button" data-remove-row style="margin-top:8px">${App.utils.tEsc('vf_delete_row')}</button>
          </div>`).join('') : `<div class="md-empty">${App.utils.tEsc('vf_no_meals')}</div>`;
        this.bindVisitFormRowEvents();
      },
      bindVisitFormRowEvents() {
        const state = App.state.visitFormData; if (!state) return;
        const findArray = (kind) => kind === 'meeting' ? state.meetings : kind === 'pastoral' ? state.pastoralVisits : kind === 'meal' ? state.meals : null;
        document.querySelectorAll('#vfMeetingsList [data-row-id], #vfPastoralList [data-row-id], #vfMealsList [data-row-id]').forEach((row) => {
          row.querySelectorAll('[data-field]').forEach((input) => input.addEventListener('input', () => {
            const arr = findArray(row.dataset.rowKind); const obj = arr && arr.find((o) => o.id === row.dataset.rowId);
            if (obj) { obj[input.dataset.field] = input.value; App.ui.saveVisitFormState(); }
          }));
          row.querySelector('[data-remove-row]')?.addEventListener('click', () => {
            const arr = findArray(row.dataset.rowKind);
            if (arr) { const idx = arr.findIndex((o) => o.id === row.dataset.rowId); if (idx >= 0) arr.splice(idx, 1); }
            App.ui.saveVisitFormState(); App.ui.renderVisitFormLists();
          });
        });
        document.querySelectorAll('#vfServiceDaysList [data-day-id]').forEach((dayEl) => {
          if (dayEl.hasAttribute('data-row-id')) return; // skip nested row grids matched by the day-id attr too
        });
        document.querySelectorAll('#vfServiceDaysList > div[data-day-id]').forEach((dayCard) => {
          const day = state.servicePlan.find((d) => d.id === dayCard.dataset.dayId); if (!day) return;
          dayCard.querySelector('[data-day-field="label"]')?.addEventListener('input', (e) => { day.label = e.target.value; App.ui.saveVisitFormState(); });
          dayCard.querySelector('[data-remove-day]')?.addEventListener('click', () => {
            const idx = state.servicePlan.findIndex((d) => d.id === day.id); if (idx >= 0) state.servicePlan.splice(idx, 1);
            App.ui.saveVisitFormState(); App.ui.renderVisitFormLists();
          });
          dayCard.querySelector('[data-add-service-row]')?.addEventListener('click', () => {
            day.rows.push({ id: App.utils.uid('vr'), time: '', place: '', partner: '', kind: '', session: '' });
            App.ui.saveVisitFormState(); App.ui.renderVisitFormLists();
          });
          dayCard.querySelectorAll('[data-row-kind="service"]').forEach((row) => {
            const r = day.rows.find((rr) => rr.id === row.dataset.rowId); if (!r) return;
            row.querySelectorAll('[data-field]').forEach((input) => input.addEventListener('input', () => { r[input.dataset.field] = input.value; App.ui.saveVisitFormState(); }));
            row.querySelectorAll('[data-set-session]').forEach((btn) => btn.addEventListener('click', () => {
              const chosen = btn.dataset.setSession;
              r.session = r.session === chosen ? '' : chosen; // click again to clear
              App.ui.saveVisitFormState(); App.ui.renderVisitFormLists();
            }));
            row.querySelector('[data-remove-row]')?.addEventListener('click', () => {
              const idx = day.rows.findIndex((rr) => rr.id === r.id); if (idx >= 0) day.rows.splice(idx, 1);
              App.ui.saveVisitFormState(); App.ui.renderVisitFormLists();
            });
          });
        });
      },
      buildVisitPdfDoc() {
        const state = App.state.visitFormData;
        if (!state) return null;
        if (typeof window.PdfGenerator === 'undefined' || !window.jspdf) { App.utils.toast(App.utils.t('pdf_not_loaded')); return null; }
        return window.PdfGenerator.generate(state, buildVpI18n(state.language));
      },
      // ===================== Letter PDF (preserves the original document's layout) =====================
      /**
       * Сборщик PDF.
       *
       * По умолчанию собирает ПИСЬМО: шапка отправителя, обращение, дата,
       * «Дорогі брати!», тело, дополнительные страницы. Ровно так, как было
       * до появления композера, — эта ветка не менялась и меняться не должна.
       *
       * `options.plain` даёт «просто текст на бумаге»: те же шрифты, те же
       * поля, та же нумерация страниц, но без обязательной шапки письма. Нужно
       * для документов, которые письмом не являются — памятки координатору,
       * текста e-mail, а в будущем формуляров Школы пионеров. До этого флага
       * PDF был доступен только письму, потому что памятка выходила письмом.
       *
       * @param {Object} [draftOverride] — { bodyHtml, pages } с УЖЕ выполненной
       *        подстановкой; так композер отдаёт разово правленный текст.
       * @param {Object} [options] — { plain, title }
       */
      buildLetterPdfDoc(entry, event, draftOverride, options) {
        const opts = options || {};
        const plain = !!opts.plain;
        if (!window.jspdf) { App.utils.toast(App.utils.t('pdf_not_loaded')); return null; }
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ unit: 'pt', format: 'a4' });
        // Общий шрифт PDF — Noto Sans (shared/fonts/noto-sans-pdf-*.js, Ф6).
        const FONT = 'NotoSans';
        if (window.PDF_FONT_NOTO_SANS) { doc.addFileToVFS('NotoSans.ttf', window.PDF_FONT_NOTO_SANS); doc.addFont('NotoSans.ttf', FONT, 'normal'); }
        if (window.PDF_FONT_NOTO_SANS_BOLD) { doc.addFileToVFS('NotoSans-Bold.ttf', window.PDF_FONT_NOTO_SANS_BOLD); doc.addFont('NotoSans-Bold.ttf', FONT, 'bold'); }
        if (window.PDF_FONT_NOTO_SANS_ITALIC) { doc.addFileToVFS('NotoSans-Italic.ttf', window.PDF_FONT_NOTO_SANS_ITALIC); doc.addFont('NotoSans-Italic.ttf', FONT, 'italic'); }
        if (window.PDF_FONT_NOTO_SANS_BOLDITALIC) { doc.addFileToVFS('NotoSans-BoldItalic.ttf', window.PDF_FONT_NOTO_SANS_BOLDITALIC); doc.addFont('NotoSans-BoldItalic.ttf', FONT, 'bolditalic'); }
        const hasRealBold = !!window.PDF_FONT_NOTO_SANS_BOLD;
        const hasRealItalic = !!window.PDF_FONT_NOTO_SANS_ITALIC;
        const hasRealBoldItalic = !!window.PDF_FONT_NOTO_SANS_BOLDITALIC;
        doc.setFont(FONT, 'normal');
        const margin = 54, pageW = doc.internal.pageSize.getWidth(), pageH = doc.internal.pageSize.getHeight();
        const bottomLimit = pageH - margin - 16;
        const settings = App.state.app.settings;
        const bodyHtml = draftOverride ? draftOverride.bodyHtml : App.ui.substitutePlaceholders(App.ui.getLetterTemplateFor(event?.visitType), entry, event);
        const frame = App.ui.letterFrame(entry, event, bodyHtml);

        const drawHeader = () => {
          doc.setFont(FONT, 'normal'); doc.setFontSize(9.5); doc.setTextColor(60, 64, 74);
          const sndr = App.shared.sender(); const lines = [sndr.name, sndr.address, [sndr.phone1].filter(Boolean).join(' '), sndr.email].filter(Boolean)
            .flatMap((v) => String(v).split(/\r?\n/)).map((v) => v.trim()).filter(Boolean);
          let hy = margin;
          lines.forEach((line) => { doc.text(line, pageW - margin, hy, { align: 'right' }); hy += 13; });
          doc.setTextColor(30, 34, 44);
          return hy + 14;
        };
        const drawFooter = (pageNum, totalPages) => {
          doc.setFont(FONT, 'normal'); doc.setFontSize(8.5); doc.setTextColor(140, 146, 158);
          doc.text(`${pageNum} / ${totalPages}`, margin, pageH - 24);
          doc.setTextColor(30, 34, 44);
        };
        const ensureSpace = (y, needed) => {
          if (y + needed > bottomLimit) { doc.addPage(); return drawHeader(); }
          return y;
        };
        // Renders one paragraph from an array of styled runs ({text,bold,italic,size}), wrapping
        // words onto new lines as needed — each word keeps its own run's formatting, so a
        // single bold or italic word in the middle of a normal sentence renders correctly.
        const resolveStyle = (bold, italic) => {
          if (bold && italic) return hasRealBoldItalic ? 'bolditalic' : (hasRealBold ? 'bold' : 'normal');
          if (bold) return hasRealBold ? 'bold' : 'normal';
          if (italic) return hasRealItalic ? 'italic' : 'normal';
          return 'normal';
        };
        const addRichParagraph = (y, runs, opts = {}) => {
          const defaultSize = opts.size || 11;
          const indent = opts.inList ? 22 : 0;
          const maxWidth = pageW - margin * 2 - indent;
          const words = [];
          (runs || []).forEach((run) => {
            const size = run.size || defaultSize;
            const bold = !!run.bold;
            const italic = !!run.italic;
            const underline = !!run.underline;
            String(run.text || '').split(/(\s+)/).filter((s) => s.length).forEach((part) => words.push({ text: part, bold, italic, underline, size }));
          });
          let line = []; let lineWidth = 0;
          const lineHeight = defaultSize * 1.4;
          const drawWord = (w, x, wordY) => {
            const style = resolveStyle(w.bold, w.italic);
            doc.setFont(FONT, style);
            doc.setFontSize(w.size);
            doc.text(w.text, x, wordY);
            // Synthetic bold fallback: only needed if bold was requested but no real bold face is embedded.
            if (w.bold && style === 'normal' && hasRealBold === false) doc.text(w.text, x + 0.35, wordY);
            if (w.underline && w.text.trim()) {
              const width = doc.getTextWidth(w.text);
              const underlineY = wordY + w.size * 0.09;
              doc.setDrawColor(30, 34, 44); doc.setLineWidth(Math.max(0.5, w.size * 0.045));
              doc.line(x, underlineY, x + width, underlineY);
            }
          };
          let mark = opts.list; // точка или номер — у первой строки пункта
          const flushLine = (wrapped) => {
            if (!line.length) return;
            y = ensureSpace(y, lineHeight);
            const isSpace = (w) => /^\s+$/.test(w.text);
            while (line.length > 1 && isSpace(line[line.length - 1])) line.pop();
            lineWidth = line.reduce((sum, w) => { doc.setFont(FONT, resolveStyle(w.bold, w.italic)); doc.setFontSize(w.size); return sum + doc.getTextWidth(w.text); }, 0);
            const free = maxWidth - lineWidth;
            const gaps = line.filter(isSpace).length;
            /* По ширине — кроме последней строки абзаца. */
            const extra = opts.align === 'justify' && wrapped && gaps ? free / gaps : 0;
            let x = margin + indent + (opts.align === 'center' ? free / 2 : opts.align === 'right' ? free : 0);
            if (mark === 'ul') { doc.setFillColor(30, 34, 44); doc.circle(margin + indent - 11, y - defaultSize * 0.3, 1.6, 'F'); }
            if (mark === 'ol') { doc.setFont(FONT, 'normal'); doc.setFontSize(defaultSize); doc.text(`${opts.n}.`, margin + indent - 6, y, { align: 'right' }); }
            mark = '';
            line.forEach((w) => {
              doc.setFont(FONT, resolveStyle(w.bold, w.italic)); doc.setFontSize(w.size);
              drawWord(w, x, y);
              x += doc.getTextWidth(w.text) + (isSpace(w) ? extra : 0);
            });
            y += lineHeight;
            line = []; lineWidth = 0;
          };
          words.forEach((w) => {
            if (!line.length && /^\s+$/.test(w.text)) return; // no leading space at line start
            doc.setFont(FONT, resolveStyle(w.bold, w.italic));
            doc.setFontSize(w.size);
            const wWidth = doc.getTextWidth(w.text);
            if (lineWidth + wWidth > maxWidth && line.length) flushLine(true);
            if (!line.length && /^\s+$/.test(w.text)) return;
            line.push(w); lineWidth += wWidth;
          });
          flushLine();
          return y + (opts.gap ?? 8);
        };
        const addBlock = (yy, block, opts) => addRichParagraph(yy, block.runs, { ...block, ...opts, ...(block.tight ? { gap: 0 } : {}) });
        const singleRun = (text, opts = {}) => [{ text, bold: !!opts.bold, italic: !!opts.italic, size: opts.size }];

        // ---- Page 1 ----
        let y;
        if (plain) {
          /* Плоский документ: ни шапки отправителя, ни обращения, ни даты.
             Только заголовок, если он передан, — иначе лист начинается прямо
             с текста. */
          y = margin;
          if (opts.title && String(opts.title).trim()) {
            y = addRichParagraph(y, singleRun(String(opts.title).trim(), { bold: true, size: 12.5 }), { size: 12.5, align: 'center', gap: 18 });
          }
        } else {
          y = drawHeader();
          const suffixForSalutation = App.ui.letterTypeSuffix(event?.visitType);
          const salutationTemplate = App.ui.getSalutationFor(suffixForSalutation);
          const salutationText = App.ui.substitutePlaceholders(salutationTemplate, entry, event);
          y = addRichParagraph(y, singleRun(salutationText, { bold: true, size: 11.5 }), { size: 11.5, gap: 20 });
          doc.setFont(FONT, 'normal'); doc.setFontSize(11); doc.text(frame.today, pageW - margin, y - 8, { align: 'right' });
          App.ui.parseRichLetterBlocks(frame.greeting).forEach((block) => { y = addBlock(y, block, { gap: 14 }); });
        }
        App.ui.parseRichLetterBlocks(bodyHtml).forEach((block) => { y = addBlock(y, block, { size: 11, gap: 14 }); });
        y += 6;
        const closingBlocks = App.ui.parseRichLetterBlocks(frame.closing);
        closingBlocks.forEach((block, i) => { y = addBlock(y, block, i < closingBlocks.length - 1 ? { gap: 22 } : {}); });

        // ---- Additional pages (configurable per visit type: add/remove in settings) ----
        const suffix = App.ui.letterTypeSuffix(event?.visitType);
        const extraPages = draftOverride ? draftOverride.pages : App.ui.docPages(suffix);
        extraPages.forEach((page) => {
          doc.addPage();
          y = plain ? margin : drawHeader();
          if (page.title && page.title.trim()) y = addRichParagraph(y, singleRun(page.title.trim(), { bold: true, size: 12.5 }), { size: 12.5, align: 'center', gap: 18 });
          const pageHtml = draftOverride ? page.html : App.ui.substitutePlaceholders(page.html || '', entry, event);
          App.ui.parseRichLetterBlocks(pageHtml).forEach((block) => { y = addBlock(y, block, { size: 10, gap: 10 }); });
        });

        const totalPages = doc.internal.getNumberOfPages();
        for (let p = 1; p <= totalPages; p += 1) { doc.setPage(p); drawFooter(p, totalPages); }
        return doc;
      },
      /**
       * Данные визита → имена общего реестра переменных.
       *
       * Модуль обязан привести своё к общим именам сам: движок
       * (shared/templates.js) не знает про `entry` и `event` и знать не должен.
       * Формат даты остаётся здесь — это свойство документа, а не движка:
       * письмо украинское независимо от языка интерфейса.
       */
      letterData(entry, event, lang) {
        const locale = DOC_LOCALES[lang] || 'uk-UA';
        const ukDate = (d) => { const dt = new Date(d); return Number.isNaN(dt.getTime()) ? '—' : dt.toLocaleDateString(locale, { day: '2-digit', month: 'long', year: 'numeric' }); };
        return {
          congregation: {
            name: entry?.title || event?.name || '',
            number: event?.congNumber || '',
            /* Готовая строка, а не форматирование в шаблоне: собрание без
               номера не должно оставлять в письме « ()». */
            numberSuffix: event?.congNumber ? ` (${event.congNumber})` : '',
            address: event?.address || '',
            contactName: event?.contactName || '',
            contactPhone: event?.contactPhone || '',
            contactEmail: event?.contactEmail || '',
          },
          visit: {
            startDate: ukDate(entry?.start),
            endDate: ukDate(entry?.end),
            type: event?.visitType || '',
            typeLabel: '',
          },
          doc: { today: ukDate(new Date()) },
        };
      },
      /**
       * Подстановка переменных. Раньше здесь была собственная цепочка
       * .replace() с восемью именами вида `{congregation}`; теперь это общий
       * движок, а старые имена продолжают работать через алиасы —
       * отредактированные шаблоны пользователей ломать нельзя.
       *
       * Имя и сигнатура функции сохранены: её зовут из четырёх мест модуля.
       *
       * Без движка (устаревший кэш SW) шаблон возвращается как есть —
       * плейсхолдеры останутся видимыми, что заметно сразу, в отличие от
       * письма с пустыми местами вместо дат.
       */
      substitutePlaceholders(tpl, entry, event) {
        if (!self.CWTemplates) return String(tpl || '');
        /* `escape: true` — результат уходит в innerHTML предпросмотра и в
           document.write окна печати, а окно печати это тот же origin с
           доступом к opener. Название собрания и адрес приходят в том числе
           из восстановленной копии, то есть из файла, который пользователь
           пересылал почтой. Экранируются ЗНАЧЕНИЯ; сам шаблон — авторская
           разметка пользователя и остаётся нетронутым. */
        /* Даты — на языке самого текста (решение Алекса 21.10.2026), а не всегда uk-UA. */
        const lang = this.detectTextLanguage(tpl) || this.docLang();
        return self.CWTemplates.render(tpl, this.letterData(entry, event, lang), { escape: true });
      },
      /* ── Язык и текст e-mail перед визитом ──────────────────────────────
         Текст берётся из «Документов» (контекст visit.<тип>.email) на языке,
         выбранном в окне письма и сохранённом в записи (`entry.emailLang`).
         Пока адресат не правил текст вручную, `entry.emailBody` в записи НЕТ
         и окно каждый раз читает актуальный шаблон; ручная правка сохраняется
         в записи и шаблону больше не следует. Даты подставляются на языке
         письма, а не на языке документа модуля. */
      emailLangOf(entry, event) {
        const lang = entry?.emailLang || event?.formLanguage || this.docLang();
        return EMAIL_LANGS.includes(lang) ? lang : 'uk';
      },
      /** Готовый текст e-mail на языке `lang` (простой текст, без экранирования). */
      emailTemplate(entry, event, lang) {
        const suffix = this.letterTypeSuffix(event?.visitType);
        const info = this.emailBodyInfo(suffix, lang);
        const text = self.CWTemplates
          ? self.CWTemplates.render(info.body, this.letterData(entry, event, lang), { escape: false })
          : info.body;
        return { text, lang: info.lang, pending: info.pending };
      },
      /** Совпадает ли сохранённый в записи текст с шаблоном (любым языком) — то есть не правился вручную. */
      emailBodyIsDefault(entry, event) {
        const body = String(entry?.emailBody || '').trim();
        if (!body) return true;
        const suffix = this.letterTypeSuffix(event?.visitType);
        const raws = [];
        EMAIL_LANGS.forEach((l) => raws.push(this.emailBodyInfo(suffix, l).body));
        const tr = (builtinDoc('email', suffix) || {}).translations || {};
        Object.keys(tr).forEach((k) => { if (tr[k] && tr[k].body) raws.push(this.emailToPlain(tr[k].body)); });
        return EMAIL_LANGS.some((l) => raws.some((raw) => {
          const text = self.CWTemplates ? self.CWTemplates.render(raw, this.letterData(entry, event, l), { escape: false }) : raw;
          return String(text).trim() === body;
        }));
      },
      /* ═══════════════════════════════════════════════════════════════════
         АРХИВ ВЫДАННЫХ ДОКУМЕНТОВ (фаза 4 общего слоя документов)

         Снимок пишется ТОЛЬКО когда документ покинул приложение: выгрузка PDF
         письма, отправка e-mail — либо по явной кнопке в модалке письма.
         Предпросмотр, открытие модалки и правка черновика не сохраняются:
         иначе список превращается в шум из почти одинаковых записей.

         Печать календаря (`doPrint`) снимков НЕ делает намеренно: это не
         документ из шаблона, а выгрузка данных, и её место — не в архиве
         писем к собранию.

         Формуляр S-302 и график визита тоже не попадают сюда: их текст
         принадлежит словарю (i18n), а данные лежат в `entry.visitForm` —
         снимок дублировал бы их, не добавляя ничего.

         Отказ архива никогда не мешает выдаче: письмо уже собрано и уходит
         адресату, а ошибка уходит в консоль (см. CWDocs.save).
         ═══════════════════════════════════════════════════════════════════ */
      docsAvailable() { return !!(self.CWDocs && self.CWDocs.available()); },
      docRef(entry) { return { module: 'circuit-planner', entity: 'entry', id: entry?.id || '' }; },
      /** Подпись визита на момент выдачи — чтобы запись читалась и без сущности. */
      docEntityTitle(entry, event) {
        const name = entry?.title || event?.name || '';
        const when = entry?.start ? App.utils.prettyDate(entry.start) : '';
        return [name, when].filter(Boolean).join(' · ');
      },
      /**
       * Язык, на котором документ РЕАЛЬНО собран, а не запрошенный.
       * Если колонка запрошенного языка пуста, `CWTemplates` отдаёт первый
       * непустой и помечает это `pending` — в архив обязан попасть тот язык,
       * который получил адресат, иначе запись врёт (у нас уже так вышло на
       * прогоне: язык документа `en`, текст украинский).
       */
      docActualLang(kind, suffix, langOverride) {
        const want = langOverride || this.docLang();
        if (this.docsReady() && self.CWTemplates) {
          const found = self.CWTemplates.text(this.docCtx(kind, suffix), want);
          /* Отвечать обязан ТОТ ЖЕ источник, из которого собран текст, иначе
             архив соврёт. Пользовательская запись — её язык; иначе, если текст
             взят из настроек модуля, язык там только запрошенный (колонок
             перевода у настроек нет); и лишь затем язык системного шаблона. */
          if (found && found.custom && found.lang) return found.lang;
          const legacyKey = { letter: 'letterTemplate', email: 'emailBody', salutation: 'letterSalutation' }[kind];
          if (legacyKey && App.state.app.settings[legacyKey + suffix]) return want;
          if (found && found.lang) return found.lang;
        }
        return want;
      },
      /** Когда шаблон правился в последний раз — чтобы отличить версии текста. */
      docTemplateUpdatedAt(kind, suffix) {
        const tpl = this.docsReady() && self.CWTemplates ? self.CWTemplates.get(this.docId(kind, suffix)) : null;
        return (tpl && tpl.updatedAt) || null;
      },
      /** Снимок письма (PDF): основной текст + дополнительные страницы. */
      snapshotLetterDoc(entry, event, reason) {
        if (!this.docsAvailable() || !entry) return Promise.resolve(null);
        const suffix = this.letterTypeSuffix(event?.visitType);
        const pages = this.docPages(suffix).map((page) => ({
          id: page.id,
          title: page.title || '',
          html: this.substitutePlaceholders(page.html || '', entry, event),
        }));
        return self.CWDocs.save({
          templateId: this.docId('letter', suffix),
          context: this.docCtx('letter', suffix),
          title: App.utils.t('docs_kind_letter'),
          lang: this.docActualLang('letter', suffix),
          templateUpdatedAt: this.docTemplateUpdatedAt('letter', suffix),
          format: 'html',
          body: this.substitutePlaceholders(this.getLetterTemplateFor(event?.visitType), entry, event),
          pages: pages,
          ref: this.docRef(entry),
          entityTitle: this.docEntityTitle(entry, event),
          data: this.letterData(entry, event),
          reason: reason,
        });
      },
      /**
       * Снимок текста e-mail. Берётся из поля модалки, а не из шаблона: именно
       * этот текст уходит адресату, включая правки, сделанные прямо перед
       * отправкой.
       */
      snapshotEmailDoc(entry, event, reason) {
        if (!this.docsAvailable() || !entry) return Promise.resolve(null);
        const suffix = this.letterTypeSuffix(event?.visitType);
        const body = App.els.letterEmailBodyInput?.value || entry.emailBody || '';
        if (!body.trim()) return Promise.resolve(null);
        return self.CWDocs.save({
          templateId: this.docId('email', suffix),
          context: this.docCtx('email', suffix),
          title: App.utils.t('docs_kind_email'),
          lang: this.docActualLang('email', suffix, this.emailLangOf(entry, event)),
          templateUpdatedAt: this.docTemplateUpdatedAt('email', suffix),
          format: 'text',
          subject: App.els.letterSubjectInput?.value || entry.subject || '',
          body: body,
          ref: this.docRef(entry),
          entityTitle: this.docEntityTitle(entry, event),
          data: this.letterData(entry, event),
          reason: reason,
        });
      },
      /* ─── Экран «Документы визита» ─── */
      /* Подпись причины, текст для копирования и сама карточка снимка живут
         в общем `CWDocsView` (shared/docsview.js). Здесь они были ПЕРВОЙ из
         двух копий в проекте; вторая была в «Документах», и обе успели
         разойтись по вёрстке. 25.08.2026 обе сняты.

         Остался только `docKindLabel`: модуль называет свои документы точнее
         общего слоя («Текст email-сообщения» вместо «Тело письма», «Письмо
         перед визитом» вместо «Письма»), и терять эту точность при переезде
         нельзя. Слой принимает подпись через `opts.kindLabel`. */
      docKindLabel(doc) {
        const ctx = String(doc.context || doc.templateId || '');
        if (/\.email$/.test(ctx)) return App.utils.t('docs_kind_email');
        if (/\.salutation$/.test(ctx)) return App.utils.t('docs_kind_salutation');
        return App.utils.t('docs_kind_letter');
      },
      openVisitDocsModal(itemId) {
        const item = App.data.getCalendarItemById(itemId);
        if (!item || item.source !== 'entry') return App.utils.toast(App.utils.t('letter_only_visits'));
        const entry = App.state.app.entries.find((e) => e.id === item.refId);
        if (!entry) return;
        const event = App.data.getEventById(entry.eventId);
        App.state.visitDocsEntryId = entry.id;
        if (App.els.visitDocsSub) App.els.visitDocsSub.textContent = this.docEntityTitle(entry, event) || '—';
        if (App.els.visitDocsModal) App.els.visitDocsModal.hidden = false;
        this.renderVisitDocs();
      },
      closeVisitDocsModal() {
        if (App.els.visitDocsModal) App.els.visitDocsModal.hidden = true;
        App.state.visitDocsEntryId = null;
      },
      renderVisitDocs() {
        const list = App.els.visitDocsList;
        if (!list) return;
        if (!this.docsAvailable()) {
          list.innerHTML = `<div class="md-empty">${App.utils.tEsc('docs_storage_off')}</div>`;
          return;
        }
        const entryId = App.state.visitDocsEntryId;
        list.innerHTML = `<div class="md-empty">${App.utils.tEsc('docs_loading')}</div>`;
        self.CWDocs.list({ module: 'circuit-planner', entity: 'entry', id: entryId }).then((rows) => {
          if (App.state.visitDocsEntryId !== entryId) return; // модалку успели переключить
          App.state.visitDocsRows = rows;
          list.innerHTML = rows.length
            ? rows.map((doc) => self.CWDocsView.cardHtml(doc, { kindLabel: (d) => App.ui.docKindLabel(d) })).join('')
            : `<div class="md-empty">${App.utils.tEsc('docs_empty')}</div>`;
          /* Текст берём из памяти по id, а не из data-атрибута: письмо целиком
             в атрибуте — это килобайты разметки и потерянные переносы строк
             (парсер HTML нормализует их в атрибутах). */
          /* Кнопки рисует общий слой, поэтому имена data-атрибутов знает
             только он — свои обработчики сняты вместе с копией рендерера.
             Тост и подтверждение остаются за модулем. */
          if (App.state.visitDocsUnbind) App.state.visitDocsUnbind();
          App.state.visitDocsUnbind = self.CWDocsView.bind(list,
            () => App.state.visitDocsRows || [], {
              onCopied: () => App.utils.toast(App.utils.t('copied')),
              onRemoved: () => {
                App.utils.toast(App.utils.t('docs_deleted'));
                App.ui.renderVisitDocs();
              },
              confirm: (message) => App.utils.confirm(message, { danger: true }),
            });
        });
      },
      /* ═══════════════════════════════════════════════════════════════════
         КОМПОЗЕР ДОКУМЕНТОВ (фаза 5 общего слоя документов)

         Проектное требование: от карточки визита до предпросмотра — НЕ БОЛЕЕ
         ДВУХ ДЕЙСТВИЙ. Отсюда три следствия, которые нельзя «улучшать»:
           1. Кнопка «Создать документ» живёт на верхнем уровне карточки, а не
              под «⋯ Ещё» — иначе получится три клика.
           2. Язык не спрашивается: берётся из `CWDocLang`.
           3. Источник данных не выбирается: мы пришли из карточки, визит уже
              известен.

         Композер НЕ заменяет модалку письма (решение Алекса 14.08.2026):
         та про ОТПРАВКУ (почтовый метод, вложенный график, тело, привязанное к
         записи), а композер про ДОКУМЕНТ. Слияние — отдельная задача.

         Страницы письма показываются отдельными пунктами меню: памятку
         координатору иногда нужно распечатать без письма. У каждой свой
         `templateId`, поэтому в архиве они не смешиваются с письмом целиком.
         ═══════════════════════════════════════════════════════════════════ */

      /** Документы, доступные в контексте визита. Порядок = порядок в меню. */
      docMenuItems(entry, event) {
        const suffix = this.letterTypeSuffix(event?.visitType);
        const items = [
          { key: 'letter', kind: 'letter', suffix, format: 'html', name: App.utils.t('docs_kind_letter'), pdf: true },
          { key: 'email', kind: 'email', suffix, format: 'text', name: App.utils.t('docs_kind_email'), pdf: true },
        ];
        this.docPages(suffix).forEach((page, i) => {
          items.push({
            key: 'page:' + i,
            kind: 'page',
            suffix,
            pageIndex: i,
            format: 'html',
            name: page.title || App.utils.t('page_no', { n: i + 2 }),
            /* Плоский режим сборщика (14.08.2026) — страница печатается как
               самостоятельный документ, без шапки письма. */
            pdf: true,
          });
        });
        return items;
      },

      /**
       * Собрать документ: подстановка выполнена, править уже нечего.
       * Возвращает то, что уйдёт и в предпросмотр, и в PDF, и в архив —
       * ОДИН источник, иначе на бумаге окажется не то, что на экране.
       */
      buildComposerDoc(item, entry, event) {
        const suffix = item.suffix;
        if (item.kind === 'email') {
          return {
            templateId: this.docId('email', suffix),
            context: this.docCtx('email', suffix),
            subject: entry.subject || this.buildLetterSubject(entry, event, this.emailLangOf(entry, event)),
            bodyHtml: null,
            bodyText: App.ui.emailToPlain(entry.emailBody) || this.emailTemplate(entry, event, this.emailLangOf(entry, event)).text,
            pages: [],
          };
        }
        if (item.kind === 'page') {
          const page = this.docPages(suffix)[item.pageIndex] || {};
          return {
            /* Своя ветка id: иначе страница и письмо целиком считались бы одним
               документом и затирали друг друга при дедупликации в архиве. */
            templateId: this.docId('letter', suffix) + '/pages/' + (page.id || item.pageIndex),
            context: this.docCtx('letter', suffix) + '.page',
            subject: null,
            bodyHtml: this.substitutePlaceholders(page.html || '', entry, event),
            bodyText: null,
            pages: [],
          };
        }
        return {
          templateId: this.docId('letter', suffix),
          context: this.docCtx('letter', suffix),
          subject: null,
          bodyHtml: this.substitutePlaceholders(this.getLetterTemplateFor(event?.visitType), entry, event),
          bodyText: null,
          pages: this.docPages(suffix).map((page) => ({
            id: page.id,
            title: page.title || '',
            html: this.substitutePlaceholders(page.html || '', entry, event),
          })),
        };
      },

      /** Меню «Создать документ» под кнопкой в карточке визита. */
      toggleDocMenu(itemId, anchorBtn) {
        const box = document.getElementById('detailDocMenu');
        if (!box) return;
        if (!box.hidden) { box.hidden = true; return; }
        const item = App.data.getCalendarItemById(itemId);
        if (!item || item.source !== 'entry') return App.utils.toast(App.utils.t('letter_only_visits'));
        const entry = App.state.app.entries.find((e) => e.id === item.refId);
        if (!entry) return;
        const event = App.data.getEventById(entry.eventId);
        const items = this.docMenuItems(entry, event);
        box.innerHTML = items.map((menuItem) => `<button type="button" role="menuitem" data-doc-key="${App.utils.escapeAttr(menuItem.key)}">
            <span class="cp-docmenu-name">${App.utils.escapeHtml(menuItem.name)}</span>
            <span class="cp-docmenu-sub">${App.utils.escapeHtml(App.utils.t('docs_menu_lang', { lang: this.docLang().toUpperCase() }))}</span>
          </button>`).join('');
        box.hidden = false;
        box.querySelectorAll('[data-doc-key]').forEach((btn) => btn.addEventListener('click', (e) => {
          e.stopPropagation();
          box.hidden = true;
          App.ui.openComposer(itemId, btn.dataset.docKey);
        }));
        if (anchorBtn) anchorBtn.setAttribute('aria-expanded', 'true');
      },

      openComposer(itemId, key) {
        const item = App.data.getCalendarItemById(itemId);
        if (!item || item.source !== 'entry') return;
        const entry = App.state.app.entries.find((e) => e.id === item.refId);
        if (!entry) return;
        const event = App.data.getEventById(entry.eventId);
        const menuItem = this.docMenuItems(entry, event).find((m) => m.key === key);
        if (!menuItem) return;
        const built = this.buildComposerDoc(menuItem, entry, event);

        App.state.composer = {
          entryId: entry.id,
          itemId,
          key,
          item: menuItem,
          doc: built,
          edited: false,
        };

        if (App.els.composerTitle) App.els.composerTitle.textContent = menuItem.name;
        if (App.els.composerSub) {
          App.els.composerSub.textContent = `${this.docEntityTitle(entry, event)} · ${this.docActualLangFor(menuItem).toUpperCase()}`;
        }
        if (App.els.composerSubject) {
          App.els.composerSubject.hidden = !built.subject;
          App.els.composerSubject.textContent = built.subject || '';
        }
        if (App.els.composerPaperHead) {
          const head = this.composerHeadHtml(menuItem, entry, event);
          App.els.composerPaperHead.innerHTML = head;
          App.els.composerPaperHead.hidden = !head;
        }
        if (App.els.composerPaperTail) {
          const tail = this.composerTailHtml(menuItem, entry, event);
          App.els.composerPaperTail.innerHTML = tail;
          App.els.composerPaperTail.hidden = !tail;
        }
        if (App.els.composerPaper) {
          App.els.composerPaper.contentEditable = 'false';
          App.els.composerPaper.innerHTML = built.bodyHtml !== null
            ? built.bodyHtml + (built.pages || []).map((page, i) => `<div class="cp-doc-pagebreak">${App.utils.escapeHtml(page.title || App.utils.t('page_no', { n: i + 2 }))}</div>${page.html || ''}`).join('')
            : `<div style="white-space:pre-wrap">${App.utils.escapeHtml(built.bodyText || '')}</div>`;
        }
        if (App.els.composerEditBtn) App.els.composerEditBtn.textContent = App.utils.t('docs_edit_once');
        if (App.els.composerCopySubjectBtn) App.els.composerCopySubjectBtn.hidden = !built.subject;
        if (App.els.composerPdfBtn) App.els.composerPdfBtn.hidden = !menuItem.pdf;
        this.openModal(App.els.composerModal);
      },

      /**
       * Шапка письма для предпросмотра: отправитель, обращение, дата и
       * «Дорогі брати!». Ровно то, что рисует `buildLetterPdfDoc` перед телом.
       * В редактируемое тело не входит — иначе после разовой правки шапка
       * попала бы в PDF дважды. Только письмо: у e-mail своя тема, у отдельной
       * страницы шапки нет. `bodyHtml` — текст, который ещё не сохранён (окно
       * «Шаблон для всех»): по нему определяется язык даты и обращения.
       */
      composerHeadHtml(menuItem, entry, event, bodyHtml) {
        if (menuItem.kind !== 'letter') return '';
        const esc = App.utils.escapeHtml;
        const sender = App.shared.sender();
        const lines = [sender.name, sender.address, sender.phone1, sender.email].filter(Boolean);
        const salutation = this.substitutePlaceholders(this.getSalutationFor(menuItem.suffix), entry, event);
        const frame = this.letterFrame(entry, event, bodyHtml || this.substitutePlaceholders(this.getLetterTemplateFor(event?.visitType), entry, event));
        return `<div class="cp-doc-sender">${lines.map(esc).join('\n')}</div>`
          + `<div class="cp-doc-salutation">${esc(salutation)}</div>`
          + `<div class="cp-doc-date">${esc(frame.today)}</div>`
          + `<div class="cp-doc-greeting" style="margin-top:12px">${frame.greeting}</div>`;
      },
      /** Заключение письма для предпросмотра и печати — то же, что дописывает PDF. */
      composerTailHtml(menuItem, entry, event, bodyHtml) {
        if (menuItem.kind !== 'letter') return '';
        return this.letterFrame(entry, event, bodyHtml || this.substitutePlaceholders(this.getLetterTemplateFor(event?.visitType), entry, event)).closing;
      },
      /** Фактический язык документа для пункта меню (см. docActualLang). */
      docActualLangFor(menuItem) {
        const kind = menuItem.kind === 'page' ? 'letter' : menuItem.kind;
        return this.docActualLang(kind, menuItem.suffix);
      },

      closeComposer() {
        this.closeModal(App.els.composerModal);
        App.state.composer = null;
      },

      /**
       * Текущее содержимое предпросмотра. После разовой правки берём из DOM:
       * именно правленый текст должен уйти и в печать, и в PDF, и в архив.
       */
      composerCurrent() {
        const state = App.state.composer;
        if (!state) return null;
        const paper = App.els.composerPaper;
        if (!state.edited || !paper) return state.doc;
        if (state.doc.bodyHtml === null) {
          return { ...state.doc, bodyText: paper.innerText || paper.textContent || '' };
        }
        /* Разовая правка склеивает письмо и его страницы в один поток — вернуть
           их обратно по страницам нельзя, не изобретая разметку-разделитель.
           Поэтому правленое письмо уходит одним куском: на бумаге разрывы
           страниц расставит сборщик PDF, а в архиве текст и так хранится
           целиком. */
        return { ...state.doc, bodyHtml: paper.innerHTML, pages: [] };
      },

      composerPlainText() {
        const doc = this.composerCurrent();
        if (!doc) return '';
        if (doc.bodyHtml === null) return doc.bodyText || '';
        return self.CWDocFormat.htmlToPlain(doc.bodyHtml + (doc.pages || []).map((page) => '<br>' + (page.html || '')).join(''));
      },

      /** Снимок документа из композера. `edited` отличает правленый текст. */
      snapshotComposerDoc(reason) {
        const state = App.state.composer;
        if (!state || !this.docsAvailable()) return Promise.resolve(null);
        const entry = App.state.app.entries.find((e) => e.id === state.entryId);
        if (!entry) return Promise.resolve(null);
        const event = App.data.getEventById(entry.eventId);
        const doc = this.composerCurrent();
        return self.CWDocs.save({
          templateId: state.doc.templateId,
          context: state.doc.context,
          title: state.item.name,
          lang: this.docActualLangFor(state.item),
          templateUpdatedAt: this.docTemplateUpdatedAt(state.item.kind === 'page' ? 'letter' : state.item.kind, state.item.suffix),
          format: state.doc.bodyHtml === null ? 'text' : 'html',
          subject: doc.subject,
          body: doc.bodyHtml === null ? (doc.bodyText || '') : doc.bodyHtml,
          pages: doc.pages || [],
          edited: state.edited,
          ref: this.docRef(entry),
          entityTitle: this.docEntityTitle(entry, event),
          data: this.letterData(entry, event),
          reason,
        });
      },

      /**
       * Печать одного документа. Календарь печатается через `doPrint()` и
       * стили `@media print` всего приложения — для отдельной бумаги это не
       * годится, поэтому открывается изолированное окно только с её текстом.
       */
      printComposerDoc() {
        const doc = this.composerCurrent();
        if (!doc) return;
        const state = App.state.composer;
        const head = App.els.composerPaperHead && !App.els.composerPaperHead.hidden
          ? App.els.composerPaperHead.innerHTML
          : '';
        const body = doc.bodyHtml === null
          ? `<pre>${App.utils.escapeHtml(doc.bodyText || '')}</pre>`
          : doc.bodyHtml + (doc.pages || []).map((page) => `<div class="pb"></div>${page.html || ''}`).join('');
        /* Окно, стили бумаги и задержка перед печатью — в CWPrint.document().
           Здесь остаются только те стили, которых нет больше нигде: шапка
           письма (отправитель, дата, обращение) рисуется этим модулем. */
        const ok = CWPrint.document({
          title: state.item.name,
          /* Именно ФАКТИЧЕСКИЙ язык, как в архиве: при пустой колонке перевода
             текст приезжает на первом непустом языке, и пометить страницу
             запрошенным значило бы соврать про переносы слов. */
          lang: this.docActualLangFor(state.item),
          html: `${doc.subject ? `<p><b>${App.utils.escapeHtml(doc.subject)}</b></p>` : head}${body}${!doc.subject && App.els.composerPaperTail && !App.els.composerPaperTail.hidden ? `<div class="cp-doc-tail">${App.els.composerPaperTail.innerHTML}</div>` : ''}`,
          css: '.cp-doc-sender{text-align:right;font-size:11px;color:#556;white-space:pre-line;margin-bottom:16px}'
             + '.cp-doc-salutation{font-weight:700}'
             + '.cp-doc-date{text-align:right;font-size:11.5px;color:#556;margin-top:-14px}',
          onBlocked: () => App.utils.toast(App.utils.t('docs_print_blocked')),
        });
        if (!ok) return;
        this.snapshotComposerDoc('print');
      },

      /** PDF одного документа. Переиспользует проверенный сборщик письма. */
      async pdfComposerDoc() {
        const state = App.state.composer;
        if (!state) return;
        const entry = App.state.app.entries.find((e) => e.id === state.entryId);
        if (!entry) return;
        const event = App.data.getEventById(entry.eventId);
        const doc = this.composerCurrent();
        const isLetter = state.item.kind === 'letter';
        /* Текст e-mail хранится строкой: сборщик принимает разметку, поэтому
           переносы строк превращаем в абзацы. Пустые строки схлопываем — иначе
           каждая даёт пустой абзац с полным межстрочным интервалом. */
        const bodyHtml = doc.bodyHtml !== null
          ? doc.bodyHtml
          : String(doc.bodyText || '').split(/\n/).filter((line) => line.trim())
              .map((line) => '<div>' + App.utils.escapeHtml(line) + '</div>').join('');
        if (!(await App.pdf.ensure('letter'))) return;
        const pdf = this.buildLetterPdfDoc(
          entry,
          event,
          { bodyHtml, pages: isLetter ? (doc.pages || []) : [] },
          isLetter ? null : { plain: true, title: state.item.name },
        );
        if (!pdf) return;
        const suffix = App.utils.pdfFilenameSuffix(entry, event);
        pdf.save(`${App.utils.fileSlug(entry.title || 'document')}${suffix ? '-' + suffix : ''}-${App.utils.fileSlug(state.item.name) || 'doc'}.pdf`);
        this.snapshotComposerDoc('print');
      },

      openLetterModal(itemId) {
        const item = App.data.getCalendarItemById(itemId);
        if (!item || item.source !== 'entry') return App.utils.toast(App.utils.t('letter_only_visits'));
        const entry = App.state.app.entries.find((e) => e.id === item.refId);
        if (!entry) return;
        const event = App.data.getEventById(entry.eventId);
        App.state.letterEntryId = entry.id;
        const suffix = this.letterTypeSuffix(event?.visitType);
        const visitLabel = { Congregation: App.utils.t('visit_congregation'), Group: App.utils.t('visit_group'), Pregroup: App.utils.t('visit_pregroup') }[suffix];
        if (App.els.letterModalSub) App.els.letterModalSub.textContent = `${entry.title || event?.name || ''} (${visitLabel}) · ${App.utils.prettyDateLong(entry.start)} — ${App.utils.prettyDateLong(entry.end)}`;
        // The email-body text is saved on the entry itself, so reopening this modal for the same
        // visit later shows what was written before. Only a brand-new (never-edited) visit falls
        // back to the type-specific default template configured in Settings.
        if (App.els.letterEmailBodyInput) {
          /* Черновик в записи — только если текст правили вручную. Совпадающий с
             шаблоном (в том числе «залипший» от прежних версий) отбрасываем, иначе
             письмо не следует ни за «Документами», ни за выбором языка. */
          if (entry.emailBody) {
            const plain = App.ui.emailToPlain(entry.emailBody);
            if (plain !== entry.emailBody) entry.emailBody = plain;
            if (App.ui.emailBodyIsDefault(entry, event)) delete entry.emailBody;
            App.store.save();
          }
          const fillEmail = () => {
            const lang = App.ui.emailLangOf(entry, event);
            const info = App.ui.emailTemplate(entry, event, lang);
            App.els.letterEmailBodyInput.value = entry.emailBody || info.text;
            if (App.els.letterEmailLangSelect) App.els.letterEmailLangSelect.value = lang;
            if (App.els.letterEmailLangNote) {
              const note = !entry.emailBody && info.pending ? App.utils.t('email_lang_pending', { lang: lang.toUpperCase(), shown: String(info.lang).toUpperCase() }) : '';
              App.els.letterEmailLangNote.textContent = note;
              App.els.letterEmailLangNote.hidden = !note;
            }
          };
          fillEmail();
          /* Хранилище шаблонов читается один раз при загрузке страницы, а текст
             письма правят в «Документах» — перечитываем при открытии окна. */
          if (self.CWTemplates && self.CWTemplates.reload) {
            self.CWTemplates.reload().then(() => {
              if (App.state.letterEntryId === entry.id && !entry.emailBody) fillEmail();
            }).catch(() => {});
          }
          this.fillEmailForLang = fillEmail;
        }
        if (App.els.letterSubjectInput) App.els.letterSubjectInput.value = entry.subject || this.buildLetterSubject(entry, event, this.emailLangOf(entry, event));
        const extraPages = App.ui.docPages(suffix);
        const totalPages = 1 + extraPages.length;
        if (App.els.letterAttachStatus) App.els.letterAttachStatus.textContent = entry.visitForm ? App.utils.t('attach_letter_and_plan', { pages: totalPages }) : App.utils.t('attach_letter_only', { pages: totalPages });
        this.openModal(App.els.letterModal);
      },
      // Fills the ORIGINAL Watchtower S-302-K form (embedded byte-for-byte, never redrawn) using its
      // real AcroForm fields — this guarantees the sent document is visually identical to the source
      // PDF, only the four blanks are filled in. Field names below are the exact (if oddly-encoded)
      // internal names confirmed by inspecting the source PDF's AcroForm — do not "clean them up".
      async buildS302Pdf(entry, event) {
        if (!window.S302_FORM_B64) { App.utils.toast(App.utils.t('s302_form_missing')); return null; }
        if (!window.PDFLib) { App.utils.toast(App.utils.t('s302_lib_missing')); return null; }
        try {
          const bytes = Uint8Array.from(atob(window.S302_FORM_B64), (c) => c.charCodeAt(0));
          const pdfDoc = await window.PDFLib.PDFDocument.load(bytes);
          // The form's own built-in field font has no Cyrillic glyphs — text typed into its fields
          // would render as blank boxes. Embed the same Noto Sans font used elsewhere in the app so the
          // filled-in text (Ukrainian/Russian names, dates) actually displays correctly.
          let customFont = null;
          if (window.fontkit && window.PDF_FONT_NOTO_SANS) {
            try {
              pdfDoc.registerFontkit(window.fontkit);
              const fontBytes = Uint8Array.from(atob(window.PDF_FONT_NOTO_SANS), (c) => c.charCodeAt(0));
              customFont = await pdfDoc.embedFont(fontBytes, { subset: true });
            } catch (err) { console.warn(App.utils.t('s302_font_failed'), err); }
          }
          const form = pdfDoc.getForm();
          const setIfExists = (fieldName, value) => {
            try {
              const field = form.getTextField(fieldName);
              field.setText(value || '');
              if (customFont) field.updateAppearances(customFont);
            } catch (err) { console.warn(App.utils.t('s302_field_missing'), fieldName, err); }
          };
          const senderName = App.shared.sender().name || '';
          const congregationName = entry.title || event?.name || '';
          const ukDate = (d) => { const dt = new Date(d); return Number.isNaN(dt.getTime()) ? '' : dt.toLocaleDateString('uk-UA', { day: '2-digit', month: 'long', year: 'numeric' }); };
          const dateRange = `${ukDate(entry.start)} — ${ukDate(entry.end)}`;
          setIfExists('fill_1', congregationName);
          setIfExists('yZZSy ZWqhB.0', senderName);
          setIfExists('yZZSy ZWqhB.1.0', dateRange);
          setIfExists('yZZSy ZWqhB.1.1', senderName);
          try { form.flatten(); } catch (err) { console.warn(App.utils.t('s302_readonly_failed'), err); }
          return await pdfDoc.save();
        } catch (err) {
          console.error('S-302 fill failed', err);
          App.utils.toast(App.utils.t('s302_fill_failed'));
          return null;
        }
      },
      async sendS302(entryId) {
        const entry = App.state.app.entries.find((e) => e.id === entryId);
        if (!entry) return;
        const event = App.data.getEventById(entry.eventId);
        /* Стек S-302 отличается от письма: pdf-lib и бланк вместо jsPDF. */
        if (!(await App.pdf.ensure('s302'))) return;
        App.utils.toast(App.utils.t('s302_generating'));
        const bytes = await this.buildS302Pdf(entry, event);
        if (!bytes) return;
        const file = new File([bytes], `S-302-${App.utils.fileSlug(entry.title || 'congregation')}.pdf`, { type: 'application/pdf' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file] }); } catch (err) { App.utils.downloadBlob(file, file.name); }
        } else {
          App.utils.downloadBlob(file, file.name);
        }
        if (!entry.flags) entry.flags = { f302: false, letter: false };
        entry.flags.f302 = true;
        App.store.save();
        App.ui.renderAll();
        App.ui.renderRemindersModal();
        App.utils.toast(App.utils.t('s302_done'));
      },
      async sendLetterNow() {
        const entry = App.state.app.entries.find((e) => e.id === App.state.letterEntryId);
        // Запись могла исчезнуть, пока модалка была открыта: удалили её в другой
        // вкладке (сработала кросс-вкладочная синхронизация) или сама модалка
        // осталась от предыдущего визита. Дальше по коду `entry` разыменовывался
        // без защиты (`entry.subject`) и обработчик падал с TypeError — кнопка
        // «Отправить» просто переставала отвечать, без единого сообщения.
        // Закрыть устаревшую модалку — и есть правильная обратная связь.
        if (!entry) { App.ui.closeLetterModal(); return; }
        const event = App.data.getEventById(entry.eventId);
        const text = App.els.letterEmailBodyInput?.value || '';
        const to = event?.contactEmail || '';
        const files = [];
        const filenameSuffix = App.utils.pdfFilenameSuffix(entry, event);
        /* Тракт цепляет ДВА документа — письмо и расписание визита, — поэтому
           готовятся оба набора, а не один. */
        if (!(await App.pdf.ensure('letter'))) return;
        if (!(await App.pdf.ensure('visit'))) return;
        try {
          const letterDoc = this.buildLetterPdfDoc(entry, event);
          if (letterDoc) files.push(new File([letterDoc.output('blob')], `${App.utils.fileSlug(entry.title || 'letter')}${filenameSuffix ? '-' + filenameSuffix : ''}-letter.pdf`, { type: 'application/pdf' }));
        } catch (err) {
          // Раньше отказ уходил только в console.error. Дальше files оставался
          // пустым, тост про скачивание не показывался, а mailto: без
          // назначенного почтового клиента не делает ничего видимого — снаружи
          // это выглядело как «нажал и ничего не произошло».
          console.error('Letter PDF build failed', err);
          App.utils.toast(App.utils.t('letter_pdf_failed'));
        }
        if (entry?.visitForm) {
          try {
            App.state.visitFormData = JSON.parse(JSON.stringify(entry.visitForm));
            const scheduleDoc = this.buildVisitPdfDoc();
            if (scheduleDoc) files.push(new File([scheduleDoc.output('blob')], `${App.utils.fileSlug(entry.title || 'visit')}${filenameSuffix ? '-' + filenameSuffix : ''}-schedule.pdf`, { type: 'application/pdf' }));
          } catch (err) { console.error('Schedule PDF build for sharing failed', err); }
        }
        const mailto = () => {
          const subject = App.els.letterSubjectInput?.value || entry.subject || this.buildLetterSubject(entry, event);
          const prof = App.shared.profile();   // способ отправки — из профиля хаба (фаза 4)
          if (prof.mailMethod === 'owa') {
            const base = App.utils.owaBase(prof.owaUrl);
            const url = `${base}?to=${encodeURIComponent(to)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
            window.open(url, '_blank', 'noopener');
          } else {
            window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
          }
        };
        if (navigator.share && files.length && navigator.canShare && navigator.canShare({ files })) {
          try {
            await navigator.share({ text, files });
            App.utils.toast(App.utils.t('sent_done'));
            this.snapshotLetterDoc(entry, event, 'send');
            this.snapshotEmailDoc(entry, event, 'send');
            App.ui.closeLetterModal();
            return;
          } catch (err) { /* user cancelled or unsupported — fall through to fallback below */ }
        }
        if (files.length) {
          files.forEach((f) => App.utils.downloadBlob(f, f.name));
          App.utils.toast(files.length > 1 ? App.utils.t('files_downloaded') : App.utils.t('file_downloaded'));
        }
        /* Снимок ДО закрытия модалки: текст e-mail читается из её поля. */
        this.snapshotLetterDoc(entry, event, 'send');
        this.snapshotEmailDoc(entry, event, 'send');
        mailto();
        App.ui.closeLetterModal();
      },
      /* Один pipeline для «Список»/«Карточки»: разметка отличается только
         layout-классом контейнера и порядком блоков внутри строки, данные и
         обработчик клика (открыть на редактирование) — общие. Ничего не
         добавляем ради красоты карточки — то же самое, что уже показывал
         список: название, расписание, адрес, цвет, тип/статус, контакт (если
         заполнен). */
      renderEventItem(event, mode) {
        const isCard = mode === 'cards';
        const contactLine = (event.contactName || event.contactPhone) ? `<div class="small">${App.utils.escapeHtml([event.contactName, event.contactPhone].filter(Boolean).join(' · '))}</div>` : '';
        const colorPill = `<span class="pill"><span class="dot" style="background:${App.utils.clampColor(event.color)}"></span>${App.utils.escapeHtml(App.utils.colorName(event.color))}</span>`;
        const visitPill = event.visitType ? `<span class="pill">${App.utils.escapeHtml(App.utils.visitTypeLabel(event.visitType))}</span>` : `<span class="pill" style="background:#fef3c7;color:#92400e;border-color:#fde68a">${App.utils.escapeHtml(App.utils.t('visit_type_none'))}</span>`;
        return `
          <div class="event-row${isCard ? ' is-card' : ''}" data-edit-event="${App.utils.escapeAttr(event.id)}" style="cursor:pointer">
            <div>
              <strong>${App.utils.escapeHtml(event.name)}</strong>
              <div class="small">${App.utils.escapeHtml(event.schedule || App.utils.t('no_schedule'))}</div>
              <div class="small">${event.address ? `<a href="${App.utils.mapUrl(event.address)}" target="_blank" rel="noopener noreferrer">${App.utils.escapeHtml(event.address)}</a>` : App.utils.escapeHtml(App.utils.t('no_address'))}</div>
              ${contactLine}
            </div>
            <div class="pill-row${isCard ? '' : ''}" style="${isCard ? 'display:flex;gap:8px;flex-wrap:wrap' : 'display:grid;gap:8px;justify-items:end'}">
              ${colorPill}
              ${visitPill}
            </div>
          </div>`;
      },

      renderEvents() {
        const query = (App.state.eventSearch || '').trim().toLowerCase();
        const colorFilter = App.state.eventColorFilter || 'all';
        const visitFilter = App.state.eventVisitFilter || 'all';
        const allEvents = App.data.allEvents();
        const colors = App.utils.uniqueBy(allEvents.map((event) => App.utils.clampColor(event.color)).filter(Boolean), (color) => color.toLowerCase());
        if (App.els.eventSearchInput) {
          App.els.eventSearchInput.placeholder = App.utils.t('events_search');
          App.els.eventSearchInput.value = App.state.eventSearch || '';
        }
        if (App.els.eventColorFilter) {
          const options = ['<option value="all">' + App.utils.t('all_event_groups') + '</option>'].concat(colors.map((color) => `<option value="${App.utils.escapeAttr(color)}">${App.utils.escapeHtml(App.utils.colorName(color))}</option>`));
          App.els.eventColorFilter.innerHTML = options.join('');
          if (colorFilter !== 'all' && !colors.some((color) => color.toLowerCase() === String(colorFilter).toLowerCase())) App.state.eventColorFilter = 'all';
          App.els.eventColorFilter.value = App.state.eventColorFilter || 'all';
          App.els.eventColorFilter.setAttribute('aria-label', App.utils.t('event_group_filter'));
        }
        if (App.els.eventVisitFilter) App.els.eventVisitFilter.value = visitFilter;
        const visibleEvents = allEvents.filter((event) => {
          const haystack = [event.name, event.address, event.schedule, App.utils.colorName(event.color)].join(' ').toLowerCase();
          const queryMatch = !query || haystack.includes(query);
          const colorMatch = App.state.eventColorFilter === 'all' || String(event.color).toLowerCase() === String(App.state.eventColorFilter).toLowerCase();
          const visitMatch = visitFilter === 'all' || (visitFilter === 'unset' ? !event.visitType : event.visitType === visitFilter);
          return queryMatch && colorMatch && visitMatch;
        }).sort((a,b) => String(a.name || '').localeCompare(String(b.name || ''), App.utils.lang()));
        if (App.els.eventsListCount) App.els.eventsListCount.textContent = App.utils.t('events_shown_count', { shown: visibleEvents.length, total: allEvents.length });
        /* Кнопка появляется, только когда заполнять действительно есть что,
           и исчезает после того, как всё заполнено: постоянный элемент, ничего
           не делающий в 99% открытий, только мешал бы. */
        if (App.els.fillCongNumbersBtn) {
          const pending = App.data.congNumberSuggestions();
          App.els.fillCongNumbersBtn.textContent = App.utils.t('fill_numbers');
          App.els.fillCongNumbersBtn.hidden = !pending.fill.length && !pending.conflicts.length;
        }
        if (App.els.deleteAllEventsBtn) {
          App.els.deleteAllEventsBtn.textContent = App.utils.t('delete_all_events');
          App.els.deleteAllEventsBtn.disabled = !allEvents.length;
          App.els.deleteAllEventsBtn.style.opacity = allEvents.length ? '' : '.55';
        }
        const viewMode = (App.state.app.settings.eventsViewMode === 'cards') ? 'cards' : 'list';
        if (App.els.eventsList) {
          App.els.eventsList.classList.toggle('is-cards', viewMode === 'cards');
          App.els.eventsList.innerHTML = visibleEvents.map((event) => App.ui.renderEventItem(event, viewMode)).join('') || `<div class="md-empty">${query || App.state.eventColorFilter !== 'all' ? App.utils.tEsc('no_events_found') : App.utils.tEsc('no_events_month')}</div>`;
        }
        if (App.els.eventsViewListBtn) { App.els.eventsViewListBtn.textContent = App.utils.t('events_view_list'); App.els.eventsViewListBtn.setAttribute('aria-pressed', String(viewMode === 'list')); App.els.eventsViewListBtn.classList.toggle('md-btn-filled', viewMode === 'list'); App.els.eventsViewListBtn.classList.toggle('md-btn-outlined', viewMode !== 'list'); }
        if (App.els.eventsViewCardsBtn) { App.els.eventsViewCardsBtn.textContent = App.utils.t('events_view_cards'); App.els.eventsViewCardsBtn.setAttribute('aria-pressed', String(viewMode === 'cards')); App.els.eventsViewCardsBtn.classList.toggle('md-btn-filled', viewMode === 'cards'); App.els.eventsViewCardsBtn.classList.toggle('md-btn-outlined', viewMode !== 'cards'); }
        /* Ссылка внутри строки (адрес на карте) открывает свою вкладку, а не
           редактор. Раньше это делал inline onclick, который запрещает CSP. */
        document.querySelectorAll('[data-edit-event]').forEach((btn) => btn.addEventListener('click', (e) => {
          if (e.target.closest('a')) return;
          App.actions.openEventEditorFor(btn.dataset.editEvent);
        }));
      },

      /* Настройки, добавленные 23.10.2026 (фаза 1 чистки настроек): срок
         напоминания, страны праздников, служебные годы, строка состояния копии.
         Вызывается в конце renderSettings(). */
      renderSettingsExtras() {
        const st = App.state.app.settings;
        const t = (k, v) => App.utils.t(k, v);
        this.renderProfileSummary();
        if (App.els.letterReminderDaysSelect) App.els.letterReminderDaysSelect.value = String(App.utils.letterReminderDays());
        const countries = App.utils.holidayCountries();
        document.querySelectorAll('[data-holiday-country]').forEach((box) => {
          box.checked = countries.includes(box.dataset.holidayCountry);
          box.closest('label')?.classList.toggle('is-off', !st.showHolidays);
        });
        const years = Object.keys(App.state.app.serviceYears || {}).map(Number).sort((a, b) => a - b);
        const next = (years.length ? Math.max(...years) : App.utils.getServiceYearForDate(new Date())) + 1;
        if (App.els.serviceYearList) App.els.serviceYearList.innerHTML = years.map((y) => `<span class="md-chip settings-chip is-static">${App.utils.escapeHtml(App.utils.serviceYearLabel(y))}</span>`).join('');
        if (App.els.addNextYearBtn) App.els.addNextYearBtn.textContent = t('sy_add_next', { year: App.utils.serviceYearLabel(next) });
        const due = App.utils.nextServiceYearDue();
        if (App.els.nextYearHint) {
          App.els.nextYearHint.hidden = !due;
          App.els.nextYearHint.textContent = due ? t('sy_next_hint', { year: App.utils.serviceYearLabel(due) }) : '';
        }
        if (App.els.backupStatusLine) {
          const fmt = (v) => new Date(v).toLocaleString(App.utils.lang(), { dateStyle: 'medium', timeStyle: 'short' });
          let last = '';
          try { const e = window.CWBackup && window.CWBackup.log ? window.CWBackup.log()['circuit-planner'] : null; if (e && e.at) last = e.at; } catch (e) { /* no-op */ }
          const legacy = App.state.app.meta && App.state.app.meta.lastBackupAt;
          if (legacy && (!last || legacy > last)) last = legacy;
          const parts = [last ? t('backup_status_last', { date: fmt(last) }) : t('backup_status_never')];
          const cp = App.store.history && App.store.history.available && App.store.history.available() ? App.store.history.lastAt() : 0;
          if (cp) parts.push(t('backup_status_checkpoint', { date: fmt(cp) }));
          App.els.backupStatusLine.textContent = parts.join(' · ');
        }
      },
      renderSettings() { this.renderSettingsExtras(); },
      /* Профиль (отправитель, имена для формуляра, дом, почта) с 23.10.2026
         правится только в хабе — здесь сводка и ссылка «Изменить в хабе». */
      renderProfileSummary() {
        const tEsc = (k, v) => App.utils.tEsc(k, v);
        const esc = App.utils.escapeHtml;
        const none = `<span class="profile-summary__none">${tEsc('sum_not_set')}</span>`;
        const val = (v) => (String(v || '').trim() ? esc(String(v).trim()) : none);
        const row = (labelHtml, value) => `<div class="profile-summary__row"><dt>${labelHtml}</dt><dd>${value}</dd></div>`;
        const snd = App.shared.sender();
        const p = App.shared.profile();
        if (App.els.profileSummary) {
          const contact = [snd.address, snd.phone1, snd.email].map((x) => String(x || '').trim()).filter(Boolean).join(' · ');
          const form = [String(p.overseerName || '').trim() || String(snd.name || '').trim(), String(p.wifeName || '').trim()].filter(Boolean).join(' / ');
          App.els.profileSummary.innerHTML = row(tEsc('sum_sender'), val(snd.name)) + row(tEsc('sum_contact'), val(contact))
            + row(tEsc('sum_form'), val(form)) + row(tEsc('sum_mail'), p.mailMethod === 'owa' ? 'Outlook Web App (OWA)' : tEsc('mail_client'));
        }
        if (App.els.homeSummary) {
          const coords = (typeof p.homeLat === 'number' && typeof p.homeLng === 'number')
            ? ' · ' + tEsc('geo_home_saved_coords', { lat: p.homeLat.toFixed(3), lng: p.homeLng.toFixed(3) }) : '';
          App.els.homeSummary.innerHTML = row(tEsc('sum_home'), String(p.homeAddress || '').trim() ? esc(p.homeAddress.trim()) + coords : none);
        }
      },
    },

    bind() {
      App.els.resetEventBtn?.addEventListener('click', () => App.actions.resetEventForm());
      App.els.newEventBtn?.addEventListener('click', () => { App.actions.resetEventForm(); App.ui.openModal(App.els.eventEditorModal); App.els.eventNameInput?.focus(); });
      App.els.deleteEventBtn?.addEventListener('click', () => { if (App.state.editingEventId) App.actions.deleteEventTemplate(App.state.editingEventId); });
      document.querySelectorAll('.copy-btn[data-copy-input]').forEach((btn) => btn.addEventListener('click', (e) => {
        e.preventDefault();
        const input = document.getElementById(btn.dataset.copyInput);
        const text = input?.value || '';
        if (!text) return;
        const done = () => App.utils.toast(App.utils.t('copied'));
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(() => done());
        else done();
      }));
      App.els.eventEditorCloseBtn?.addEventListener('click', () => App.ui.closeModal(App.els.eventEditorModal));
      App.els.saveEventBtn?.addEventListener('click', () => App.actions.saveEventTemplate());
      App.els.eventSearchInput?.addEventListener('input', (e) => { App.state.eventSearch = e.target.value; App.ui.renderEvents(); });
      App.els.eventColorFilter?.addEventListener('change', (e) => { App.state.eventColorFilter = e.target.value; App.ui.renderEvents(); });
      App.els.eventVisitFilter?.addEventListener('change', (e) => { App.state.eventVisitFilter = e.target.value; App.ui.renderEvents(); });
      App.els.deleteAllEventsBtn?.addEventListener('click', () => { if (App.els.eventsOverflowMenu) App.els.eventsOverflowMenu.open = false; App.actions.deleteAllEventTemplates(); });
      App.els.eventsViewListBtn?.addEventListener('click', () => { if (App.state.app.settings.eventsViewMode === 'list') return; App.state.app.settings.eventsViewMode = 'list'; App.store.save(); App.ui.renderEvents(); });
      App.els.eventsViewCardsBtn?.addEventListener('click', () => { if (App.state.app.settings.eventsViewMode === 'cards') return; App.state.app.settings.eventsViewMode = 'cards'; App.store.save(); App.ui.renderEvents(); });
      App.els.showMapBtn?.addEventListener('click', () => App.ui.toggleEventsMap?.());
      App.els.themeBtn?.addEventListener('click', () => {
        if (window.CWTheme) { App.state.app.settings.theme = window.CWTheme.toggle(); App.store.save(); return; }
        App.state.app.settings.theme = App.state.app.settings.theme === 'dark' ? 'light' : 'dark';
        App.store.save(); App.ui.renderAll();
      });
      App.els.themeSelect?.addEventListener('change', (e) => {
        App.state.app.settings.theme = e.target.value;
        App.store.save();
        if (!window.CWTheme) App.ui.renderAll();
      });
      App.els.layoutPresetSelect?.addEventListener('change', (e) => { App.state.app.settings.layoutPreset = e.target.value; App.store.save(); App.ui.renderAll(); });
      App.els.calendarLayoutPresetSelect?.addEventListener('change', (e) => { App.state.app.settings.layoutPreset = e.target.value; App.store.save(); App.ui.renderAll(); });
      App.els.prevMonthBtn?.addEventListener('click', () => { if (App.state.calendarView === 'year') { const sy = App.utils.getServiceYearForDate(new Date(App.state.calendarYear, App.state.calendarMonth, 1)) - 1; App.state.calendarYear = sy; App.state.calendarMonth = App.config.serviceYearStartMonth; App.ui.renderCalendar(); return; } const date = new Date(App.state.calendarYear, App.state.calendarMonth - 1, 1); App.state.calendarMonth = date.getMonth(); App.state.calendarYear = date.getFullYear(); App.ui.renderCalendar(); });
      App.els.todayMonthBtn?.addEventListener('click', () => { const now = new Date(); App.state.calendarMonth = now.getMonth(); App.state.calendarYear = now.getFullYear(); App.state.calendarSelectedDateIso = null; App.state.calendarDetailId = null; App.ui.renderCalendar(); });
      App.els.nextMonthBtn?.addEventListener('click', () => { if (App.state.calendarView === 'year') { const sy = App.utils.getServiceYearForDate(new Date(App.state.calendarYear, App.state.calendarMonth, 1)) + 1; App.state.calendarYear = sy; App.state.calendarMonth = App.config.serviceYearStartMonth; App.ui.renderCalendar(); return; } const date = new Date(App.state.calendarYear, App.state.calendarMonth + 1, 1); App.state.calendarMonth = date.getMonth(); App.state.calendarYear = date.getFullYear(); App.ui.renderCalendar(); });
      // Mobile swipe navigation: swipe left/right over the calendar to move a month (or a whole
      // service year, in year view) — reuses the exact same prev/next button logic above.
      if (App.els.calendarGrid) {
        let touchStartX = 0, touchStartY = 0, touchStartTime = 0, touchActive = false;
        App.els.calendarGrid.addEventListener('touchstart', (e) => {
          if (e.touches.length !== 1) { touchActive = false; return; }
          touchActive = true;
          touchStartX = e.touches[0].clientX; touchStartY = e.touches[0].clientY; touchStartTime = Date.now();
        }, { passive: true });
        App.els.calendarGrid.addEventListener('touchend', (e) => {
          if (!touchActive) return;
          touchActive = false;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchStartX, dy = t.clientY - touchStartY, dt = Date.now() - touchStartTime;
          // Require a clearly horizontal, deliberate swipe so vertical scrolling and taps aren't affected.
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && dt < 600) {
            if (dx < 0) App.els.nextMonthBtn?.click(); else App.els.prevMonthBtn?.click();
          }
        }, { passive: true });
      }
      App.els.calendarYearSelect?.addEventListener('change', (e) => { const [selY, selM] = String(e.target.value).split('-'); App.state.calendarYear = Number(selY); if (selM !== undefined && App.state.calendarView !== 'year') App.state.calendarMonth = Number(selM); if (App.state.calendarView === 'year') App.state.calendarMonth = App.config.serviceYearStartMonth; App.ui.renderCalendar(); });
      App.els.toggleTeamPanelBtn?.addEventListener('click', () => { App.state.calendarView = App.state.calendarView === 'year' ? 'month' : 'year'; if (App.state.calendarView === 'year') { const now = new Date(); App.state.calendarSelectedDateIso = App.utils.iso(now); App.state.calendarYear = now.getFullYear(); App.state.calendarMonth = now.getMonth(); } App.state.app.settings.calendarView = App.state.calendarView; App.store.save(); App.ui.renderCalendar(); });
      App.els.editorCloseBtn?.addEventListener('click', () => App.ui.closeCalendarEditor());
      App.els.editorCancelBtn?.addEventListener('click', () => App.ui.closeCalendarEditor());
      App.els.editorSaveBtn?.addEventListener('click', () => App.actions.saveCalendarEditor());
      App.els.editorDeleteBtn?.addEventListener('click', () => App.actions.deleteCalendarEditorItem());
      App.els.calendarPrintBtn?.addEventListener('click', () => App.actions.openPdf());
      App.els.pdfModalCloseBtn?.addEventListener('click', () => App.actions.closePdf());
      App.els.pdfCancelBtn?.addEventListener('click', () => App.actions.closePdf());
      App.els.pdfExportConfirmBtn?.addEventListener('click', () => App.actions.doPrint());
      App.els.calendarExportBtn?.addEventListener('click', () => { App.state.exportType = 'ics'; if (App.els.exportModal) App.els.exportModal.hidden = false; });
      App.els.exportModalCloseBtn?.addEventListener('click', () => { if (App.els.exportModal) App.els.exportModal.hidden = true; });
      App.els.fillCongNumbersBtn?.addEventListener('click', () => App.ui.openFillNumbersModal());
      App.els.fillNumbersCancelBtn?.addEventListener('click', () => App.ui.closeModal(App.els.fillNumbersModal));
      App.els.fillNumbersCloseBtn?.addEventListener('click', () => App.ui.closeModal(App.els.fillNumbersModal));
      App.els.fillNumbersApplyBtn?.addEventListener('click', () => {
        App.ui.closeModal(App.els.fillNumbersModal);
        App.actions.applyCongNumbers().then((count) => {
          if (count) App.utils.toast(App.utils.t('fill_numbers_done', { count }));
        });
      });
      App.els.eventDeleteHereBtn?.addEventListener('click', () => App.ui.confirmEventDelete('detach'));
      App.els.eventDeleteEverywhereBtn?.addEventListener('click', () => App.ui.confirmEventDelete('purge'));
      App.els.eventDeleteCancelBtn?.addEventListener('click', () => App.ui.closeEventDeleteModal());
      App.els.eventDeleteCloseBtn?.addEventListener('click', () => App.ui.closeEventDeleteModal());
      App.els.remindersModalCloseBtn?.addEventListener('click', () => App.ui.closeRemindersModal());
      App.els.remindersModalOkBtn?.addEventListener('click', () => App.ui.closeRemindersModal());
      // Настройки — одна страница: чип прокручивает к группе, при прокрутке
      // подсвечивается группа у верхнего края. Без location.hash — хэш занят
      // маршрутами (#archive-restore=).
      {
        const chips = Array.from(document.querySelectorAll('[data-settings-jump]'));
        const markChip = (id) => chips.forEach((c) => {
          const on = c.dataset.settingsJump === id;
          c.classList.toggle('active', on);
          if (on) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
        });
        // Пока идёт прокрутка по нажатию, наблюдатель не перебивает выбор
        // (последняя группа короткая и до верхней полосы не доезжает).
        let lockUntil = 0;
        chips.forEach((c) => c.addEventListener('click', () => {
          const target = document.getElementById(c.dataset.settingsJump);
          if (!target) return;
          lockUntil = Date.now() + 1500;
          markChip(target.id);
          const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
          // Полосу чипов двигаем вручную: второй scrollIntoView прерывает
          // плавную прокрутку страницы.
          const strip = c.parentElement;
          if (strip) strip.scrollLeft = Math.max(0, c.offsetLeft - (strip.clientWidth - c.offsetWidth) / 2);
        }));
        const groups = chips.map((c) => document.getElementById(c.dataset.settingsJump)).filter(Boolean);
        if (groups.length && 'IntersectionObserver' in window) {
          const io = new IntersectionObserver((entries) => {
            if (Date.now() < lockUntil) return;
            const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
            if (vis[0]) markChip(vis[0].target.id);
          }, { rootMargin: '-30% 0px -60% 0px' });
          groups.forEach((g) => io.observe(g));
        }
      }
      App.els.statsBtn?.addEventListener('click', () => App.ui.openStatsModal());
      App.els.statsModalCloseBtn?.addEventListener('click', () => App.ui.closeModal(App.els.statsModal));
      App.els.statsModalOkBtn?.addEventListener('click', () => App.ui.closeModal(App.els.statsModal));
      App.els.plannerBtn?.addEventListener('click', () => App.ui.openPlannerModal());
      App.els.plannerModalCloseBtn?.addEventListener('click', () => App.ui.closeModal(App.els.plannerModal));
      App.els.plannerCancelBtn?.addEventListener('click', () => App.ui.closeModal(App.els.plannerModal));
      App.els.plannerApplyBtn?.addEventListener('click', () => App.ui.applyAutoPlan());
      App.els.holidaysToggle?.addEventListener('change', (e) => { App.state.app.settings.showHolidays = !!e.target.checked; App.store.save(); App.ui.renderAll(); });
      App.els.autoShowRemindersToggle?.addEventListener('change', (e) => { App.state.app.settings.autoShowReminders = !!e.target.checked; App.store.save(); });
      // Visit Form modal
      App.els.visitFormCloseBtn?.addEventListener('click', () => { App.ui.saveVisitFormState(); App.ui.closeModal(App.els.visitFormModal); });
      App.els.vfCloseBtn2?.addEventListener('click', () => { App.ui.saveVisitFormState(); App.ui.closeModal(App.els.visitFormModal); });
      App.els.vfVisitType?.addEventListener('change', (e) => {
        if (!App.state.visitFormData) return;
        App.state.visitFormData.visitType = e.target.value;
        App.ui.vpDefaultsForType(App.state.visitFormData, e.target.value);
        App.ui.saveVisitFormState(); App.ui.renderVisitFormLists();
      });
      App.els.vfLanguageSelect?.addEventListener('change', (e) => {
        if (!App.state.visitFormData) return;
        const oldLang = App.state.visitFormData.language;
        App.state.visitFormData.language = e.target.value;
        App.ui.retranslateVisitFormWeekdays(oldLang, e.target.value);
        App.ui.saveVisitFormState();
        App.ui.renderVisitFormLanguageReminder();
        App.ui.renderVisitFormLists();
      });
      App.els.vfNotesInput?.addEventListener('input', () => App.ui.saveVisitFormState());
      App.els.vfAddMeetingBtn?.addEventListener('click', () => {
        if (!App.state.visitFormData) return;
        App.state.visitFormData.meetings.push({ id: App.utils.uid('vm'), type: 'meetingTypeMidweek', day: '', time: '', place: '' });
        App.ui.saveVisitFormState(); App.ui.renderVisitFormLists();
      });
      App.els.vfAddDayBtn?.addEventListener('click', () => {
        if (!App.state.visitFormData) return;
        App.state.visitFormData.servicePlan.push({ id: App.utils.uid('vd'), label: App.utils.t('new_day'), rows: [{ id: App.utils.uid('vr'), time: '', place: '', partner: '', kind: '', session: '' }] });
        App.ui.saveVisitFormState(); App.ui.renderVisitFormLists();
      });
      App.els.vfAddPastoralBtn?.addEventListener('click', () => {
        if (!App.state.visitFormData) return;
        App.state.visitFormData.pastoralVisits.push({ id: App.utils.uid('vp'), name: '', day: '', time: '', partner: '', reason: '' });
        App.ui.saveVisitFormState(); App.ui.renderVisitFormLists();
      });
      App.els.vfAddMealBtn?.addEventListener('click', () => {
        if (!App.state.visitFormData) return;
        App.state.visitFormData.meals.push({ id: App.utils.uid('vm'), day: '', time: '', place: '', host: '', phone: '', note: '' });
        App.ui.saveVisitFormState(); App.ui.renderVisitFormLists();
      });
      App.els.vfGeneratePdfBtn?.addEventListener('click', async () => {
        App.ui.saveVisitFormState();
        if (!(await App.pdf.ensure('visit'))) return;
        const doc = App.ui.buildVisitPdfDoc();
        if (!doc) return;
        const entry = App.state.app.entries.find((e) => e.id === App.state.visitFormEntryId);
        const event = entry ? App.data.getEventById(entry.eventId) : null;
        const suffix = App.utils.pdfFilenameSuffix(entry, event);
        doc.save(`${App.utils.fileSlug(entry?.title || 'visit')}${suffix ? '-' + suffix : ''}.pdf`);
        App.utils.toast(App.utils.t('pdf_done'));
      });
      // Letter modal
      App.els.letterModalCloseBtn?.addEventListener('click', () => App.ui.closeLetterModal());
      /* Ручной снимок: единственный способ положить документ в архив, не
         печатая и не отправляя его. Модалка при этом не закрывается —
         человек может продолжить правку и отправить. */
      App.els.letterSnapshotBtn?.addEventListener('click', () => {
        const entry = App.state.app.entries.find((e) => e.id === App.state.letterEntryId);
        if (!entry) return;
        const event = App.data.getEventById(entry.eventId);
        Promise.all([
          App.ui.snapshotLetterDoc(entry, event, 'manual'),
          App.ui.snapshotEmailDoc(entry, event, 'manual'),
        ]).then((saved) => {
          App.utils.toast(App.utils.t(saved.some(Boolean) ? 'docs_saved' : 'docs_storage_off'));
        });
      });
      /* ─── Композер документов (фаза 5) ─── */
      App.els.composerCloseBtn?.addEventListener('click', () => App.ui.closeComposer());
      App.els.composerEditBtn?.addEventListener('click', () => {
        const state = App.state.composer;
        const paper = App.els.composerPaper;
        if (!state || !paper) return;
        const on = paper.contentEditable !== 'true';
        paper.contentEditable = on ? 'true' : 'false';
        App.els.composerEditBtn.textContent = App.utils.t(on ? 'docs_edit_done' : 'docs_edit_once');
        if (on) {
          /* Пометка ставится в момент включения правки, а не по факту различий:
             человек мог поправить и вернуть как было, но знать, что документ
             трогали руками, всё равно полезно. */
          state.edited = true;
          paper.focus();
          App.utils.toast(App.utils.t('docs_edit_hint'));
        }
      });
      App.els.composerTemplateBtn?.addEventListener('click', () => App.ui.editComposerTemplate());
      App.els.letterEmailTemplateBtn?.addEventListener('click', () => App.ui.editLetterEmailTemplate());
      App.els.composerCopySubjectBtn?.addEventListener('click', () => {
        const doc = App.ui.composerCurrent();
        if (!doc || !doc.subject) return;
        const done = () => App.utils.toast(App.utils.t('copied'));
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(doc.subject).then(done).catch(() => done());
        else done();
      });
      App.els.composerCopyTextBtn?.addEventListener('click', () => {
        const text = App.ui.composerPlainText();
        const done = () => App.utils.toast(App.utils.t('copied'));
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(() => done());
        else done();
      });
      App.els.composerPrintBtn?.addEventListener('click', () => App.ui.printComposerDoc());
      App.els.composerPdfBtn?.addEventListener('click', () => App.ui.pdfComposerDoc());
      App.els.composerSaveBtn?.addEventListener('click', () => {
        App.ui.snapshotComposerDoc('manual').then((saved) => {
          App.utils.toast(App.utils.t(saved ? 'docs_saved' : 'docs_storage_off'));
        });
      });
      /* Клик мимо закрывает меню документов. Слушатель один на документ, а не
         по одному на каждую перерисовку карточки. */
      document.addEventListener('click', () => {
        const menu = document.getElementById('detailDocMenu');
        if (menu && !menu.hidden) {
          menu.hidden = true;
          document.getElementById('detailCreateDocBtn')?.setAttribute('aria-expanded', 'false');
        }
      });
      App.els.visitDocsCloseBtn?.addEventListener('click', () => App.ui.closeVisitDocsModal());
      App.els.visitDocsCloseBtn2?.addEventListener('click', () => App.ui.closeVisitDocsModal());
      App.els.letterEmailBodyInput?.addEventListener('input', (e) => {
        const entry = App.state.app.entries.find((en) => en.id === App.state.letterEntryId);
        if (!entry) return;
        entry.emailBody = e.target.value;
        App.store.save();
      });
      App.els.letterSubjectInput?.addEventListener('input', (e) => {
        const entry = App.state.app.entries.find((en) => en.id === App.state.letterEntryId);
        if (!entry) return;
        entry.subject = e.target.value;
        App.store.save();
      });
      App.els.letterPreviewPdfBtn?.addEventListener('click', async () => {
        const entry = App.state.app.entries.find((e) => e.id === App.state.letterEntryId);
        if (!entry) return;
        const event = App.data.getEventById(entry.eventId);
        if (!(await App.pdf.ensure('letter'))) return;
        const doc = App.ui.buildLetterPdfDoc(entry, event);
        if (!doc) return;
        const suffix = App.utils.pdfFilenameSuffix(entry, event);
        doc.save(`${App.utils.fileSlug(entry.title || 'letter')}${suffix ? '-' + suffix : ''}-letter.pdf`);
        /* Файл сохранён на диск — с этого момента бумага существует вне
           приложения, и её текст обязан остаться неизменным. */
        App.ui.snapshotLetterDoc(entry, event, 'print');
      });
      App.els.letterEmailBodyResetToDefaultBtn?.addEventListener('click', async () => {
        const entry = App.state.app.entries.find((e) => e.id === App.state.letterEntryId);
        if (!entry) return;
        const event = App.data.getEventById(entry.eventId);
        if (!(await App.utils.confirm(App.utils.t('letter_reset_confirm'), { danger: true }))) return;
        /* «Текущий текст по умолчанию» = то, что сейчас в «Документах». */
        if (self.CWTemplates && self.CWTemplates.reload) { try { await self.CWTemplates.reload(); } catch (e) { /* остаётся прежний кэш */ } }
        delete entry.emailBody;
        App.store.save();
        App.ui.fillEmailForLang?.();
        App.utils.toast(App.utils.t('letter_reset_done'));
      });
      App.els.letterEmailLangSelect?.addEventListener('change', async (e) => {
        const entry = App.state.app.entries.find((en) => en.id === App.state.letterEntryId);
        if (!entry) return;
        const event = App.data.getEventById(entry.eventId);
        const oldLang = App.ui.emailLangOf(entry, event);
        const newLang = e.target.value;
        if (newLang === oldLang) return;
        if (entry.emailBody && !App.ui.emailBodyIsDefault(entry, event)) {
          e.target.value = oldLang;
          if (!(await App.utils.confirm(App.utils.t('letter_reset_confirm'), { danger: true }))) return;
          e.target.value = newLang;
        }
        if (self.CWTemplates && self.CWTemplates.reload) { try { await self.CWTemplates.reload(); } catch (err) { /* прежний кэш */ } }
        const oldSubject = App.ui.buildLetterSubject(entry, event, oldLang);
        entry.emailLang = newLang;
        delete entry.emailBody;
        if (!entry.subject || entry.subject === oldSubject) delete entry.subject;
        App.store.save();
        App.ui.fillEmailForLang?.();
        if (App.els.letterSubjectInput) App.els.letterSubjectInput.value = entry.subject || App.ui.buildLetterSubject(entry, event, newLang);
      });
      App.els.letterAttachPdfBtn?.addEventListener('click', async () => {
        const entry = App.state.app.entries.find((e) => e.id === App.state.letterEntryId);
        if (!entry?.visitForm) return App.utils.toast(App.utils.t('vf_fill_first'));
        App.state.visitFormData = JSON.parse(JSON.stringify(entry.visitForm));
        if (!(await App.pdf.ensure('visit'))) return;
        const doc = App.ui.buildVisitPdfDoc();
        if (!doc) return;
        const event = App.data.getEventById(entry.eventId);
        const suffix = App.utils.pdfFilenameSuffix(entry, event);
        doc.save(`${App.utils.fileSlug(entry.title || 'visit')}${suffix ? '-' + suffix : ''}-schedule.pdf`);
        if (App.els.letterAttachStatus) App.els.letterAttachStatus.textContent = App.utils.t('plan_downloaded');
      });
      App.els.letterSendBtn?.addEventListener('click', () => App.ui.sendLetterNow());
      App.els.geocodeEventBtn?.addEventListener('click', () => App.ui.geocodeCurrentEvent());
      App.els.eventVisitTypeInput?.addEventListener('change', () => App.ui.syncEventVisitFieldsVisibility());
      App.els.letterReminderDaysSelect?.addEventListener('change', (e) => { App.state.app.settings.letterReminderDays = Number(e.target.value) || 60; App.store.save(); App.ui.renderAll(); });
      document.querySelectorAll('[data-holiday-country]').forEach((box) => box.addEventListener('change', () => {
        const picked = Array.from(document.querySelectorAll('[data-holiday-country]')).filter((b) => b.checked).map((b) => b.dataset.holidayCountry);
        App.state.app.settings.holidayCountries = picked;
        App.store.save(); App.ui.renderAll();
      }));
      App.els.previewLetterPdfBtn?.addEventListener('click', async () => {
        const type = App.state.letterEditingType || 'Congregation';
        const visitTypeMap = { Congregation: 'congregation', Group: 'group', Pregroup: 'pregroup' };
        const sampleEvent = { id: 'preview', name: 'Приклад — ' + { Congregation: 'Собрание', Group: 'Группа', Pregroup: 'Предгруппа' }[type], visitType: visitTypeMap[type], congNumber: '00000', address: '', schedule: '' };
        const today = new Date();
        const end = new Date(today); end.setDate(end.getDate() + 5);
        const sampleEntry = { id: 'preview', title: sampleEvent.name, start: App.utils.iso(today), end: App.utils.iso(end), note: '' };
        if (!(await App.pdf.ensure('letter'))) return;
        const doc = App.ui.buildLetterPdfDoc(sampleEntry, sampleEvent);
        if (!doc) return;
        try {
          const url = doc.output('bloburl');
          window.open(url, '_blank');
        } catch (err) {
          console.error('Preview failed, falling back to download', err);
          doc.save('preview-letter.pdf');
        }
      });
      App.els.countdownUnitSelect?.addEventListener('change', (e) => { App.state.countdownUnit = e.target.value; App.ui.renderAll(); });
      App.els.checkRemindersBtnMain?.addEventListener('click', () => App.ui.openRemindersModal());
      App.els.openHistoryBtn?.addEventListener('click', () => App.ui.openHistoryModal());
      document.addEventListener('click', (e) => {
        const openDetails = document.querySelector('.toolbar-more[open]');
        if (!openDetails) return;
        if (!openDetails.contains(e.target) || e.target.closest('.toolbar-more-panel')) openDetails.removeAttribute('open');
      });
      App.els.historyModalCloseBtn?.addEventListener('click', () => App.ui.closeModal(App.els.historyModal));
      App.els.historyModalCloseBtn2?.addEventListener('click', () => App.ui.closeModal(App.els.historyModal));
      App.els.exportCancelBtn?.addEventListener('click', () => { if (App.els.exportModal) App.els.exportModal.hidden = true; });
      App.els.exportConfirmBtn?.addEventListener('click', () => { App.actions.exportIcs(); if (App.els.exportModal) App.els.exportModal.hidden = true; });
      document.querySelectorAll('[data-export-type]').forEach((btn) => btn.addEventListener('click', () => { App.state.exportType = btn.dataset.exportType; document.querySelectorAll('[data-export-type]').forEach((node) => node.classList.toggle('active', node === btn)); if (App.els.exportRangeCard) App.els.exportRangeCard.style.display = App.state.exportType === 'ics' ? 'block' : 'none'; }));
      document.querySelectorAll('[data-pdf-type]').forEach((btn) => btn.addEventListener('click', () => { App.state.pdfExportType = btn.dataset.pdfType; document.querySelectorAll('[data-pdf-type]').forEach((node) => node.classList.toggle('active', node === btn)); if (App.els.pdfRangeCard) App.els.pdfRangeCard.style.display = ['custom-range-calendar','custom-range'].includes(App.state.pdfExportType) ? 'block' : 'none'; }));
      App.els.backupBtn?.addEventListener('click', () => App.actions.backupModule());
      App.els.importInput?.addEventListener('change', (e) => App.actions.importJson(e.target.files?.[0] || null));
      App.els.resetAppBtn?.addEventListener('click', () => App.actions.resetAppSafely());
      App.els.mobileMenuToggleBtn?.addEventListener('click', () => App.ui.toggleMobileMenu());
      App.els.mobileOverlay?.addEventListener('click', () => App.ui.closeMobileMenu());
      // sidebarClickStopper: prevent overlay/pointer issues on small screens
      document.querySelector('.sidebar')?.addEventListener('click', (e) => { e.stopPropagation(); });
      // Tap-outside-to-close for the mobile drawer menu (the dimmed backdrop element
      // is intentionally kept disabled elsewhere, so this is the actual dismiss mechanism).
      document.addEventListener('click', (e) => {
        if (!App.els.appRoot?.classList.contains('menu-open')) return;
        if (e.target.closest('.sidebar') || e.target.closest('#mobileMenuToggleBtn')) return;
        App.ui.closeMobileMenu();
      });
 document.addEventListener('click', (e) => { const popover = document.getElementById('dayPopover'); if (!popover || popover.hidden) return; if (popover.contains(e.target) || e.target.closest('.sy-day')) return; App.ui.hideDayPopover(true); });
      App.els.addNextYearBtn?.addEventListener('click', () => { const years = Object.keys(App.state.app.serviceYears).map(Number); const nextYear = (years.length ? Math.max(...years) : App.utils.getServiceYearForDate(new Date())) + 1; if (App.data.addServiceYear(nextYear)) App.ui.renderAll(); });
      window.addEventListener('online', () => App.els.offlineBanner?.classList.remove('show'));
      window.addEventListener('offline', () => App.els.offlineBanner?.classList.add('show'));
      if (!navigator.onLine) App.els.offlineBanner?.classList.add('show');
      window.addEventListener('pageshow', () => { App.ui.closeMobileMenu(); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) App.ui.closeMobileMenu(); });
      window.addEventListener('orientationchange', () => { App.ui.closeMobileMenu(); });
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', () => App.ui.fixBottomNavViewport());
        window.visualViewport.addEventListener('scroll', () => App.ui.fixBottomNavViewport());
      }
      window.addEventListener('resize', () => App.ui.fixBottomNavViewport());
      window.addEventListener('resize', () => App.ui.measureTopbarHeight());
      App.state.wasAboveTwoMonthBreakpoint = window.innerWidth >= (App.config.twoMonthBreakpoint || 1700);
      window.addEventListener('resize', () => {
        const isAbove = window.innerWidth >= (App.config.twoMonthBreakpoint || 1700);
        if (isAbove !== App.state.wasAboveTwoMonthBreakpoint) {
          App.state.wasAboveTwoMonthBreakpoint = isAbove;
          if (App.state.calendarView !== 'year' && App.state.selectedScreen === 'calendar') App.ui.renderCalendar();
        }
      });
      // Universal: clicking the dimmed backdrop (outside .modal-card) closes any modal.
      document.querySelectorAll('.modal').forEach((modal) => modal.addEventListener('click', (e) => {
        if (e.target !== modal) return;
        if (modal === App.els.letterModal) App.ui.closeLetterModal();
        else modal.hidden = true;
      }));
      /* Открыт <dialog> (вопрос, окно шаблона) — Escape относится к нему, окно под ним остаётся. */
      window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) { App.ui.hideDayPopover(true); App.ui.closeCalendarEditor(); App.ui.closeModal(App.els.eventEditorModal); App.ui.closeModal(App.els.visitFormModal); App.ui.closeLetterModal(); App.ui.closeModal(App.els.historyModal); App.actions.closePdf(); if (App.els.exportModal) App.els.exportModal.hidden = true; App.ui.closeMobileMenu(); } });
    },

    /* --- Мост к общей локализации хаба (shared/i18n.js) --------------------
       Модуль ПРОДОЛЖАЕТ хранить свой язык там же, где хранил всегда —
       в App.state.app.settings.language внутри собственного блоба данных.
       Мост лишь синхронизирует его с общим ключом 'cw-lang:circuit-planner'
       и языком хаба 'cw-lang'.

       Почему так, а не «просто читать язык хаба»: отличить «пользователь
       осознанно выбрал русский» от «русский стоял по умолчанию» в старых
       данных невозможно. Поэтому при первом запуске после обновления
       существующая установка ЗАСЕИВАЕТ свой текущий язык как локальный
       выбор — пользователь не увидит вообще никаких изменений. Наследование
       от хаба включается только для новых установок и для тех, кто сам
       выберет «Как в Circuit Workspace».

       Немецкий включён 18.08.2026 (решение Алекса) и в тот же день закрыт
       полностью допником №2. Словарь i18n/dict.js носитель закрыл сразу, но
       у модуля есть ещё ЧЕТЫРЕ инлайновые языковые таблицы прямо в этом
       файле, и немецкого блока не было ни в одной — живой прогон показал
       «Август 2026» и «Зелёный» посреди немецкого экрана. Две из четырёх
       закрыты без перевода: месяцы и дни недели берутся из Intl, когда своей
       таблицы нет (см. utils.monthName и utils.dayNames). Две оставшиеся
       закрыты текстом носителя (допник №2, 62 строки):
         • utils.colorName — 16 названий цветов (подпись цвета в списке);
         • VP_I18N_DICTS — 46 строк формуляра визита (печатный документ).
       Тем же релизом немецкая опция добавлена в оба селекта ЯЗЫКА ДОКУМЕНТА
       (#eventFormLanguageSelect, #vfLanguageSelect): до допника её там не
       было намеренно — опция врала бы о результате.
       Эти таблицы не попали в таблицу переводов, потому что лежат в app.js,
       а не в i18n/dict.js — сверка полноты шла по словарям. Урок общий: перед
       объявлением языка готовым искать в КОДЕ модуля объекты, у которых
       ключами стоят коды языков, а не сверяться только по i18n/. */
    /* Отправитель и язык документа живут в общем слое хаба, а не в данных
       модуля: те же имя/адрес/телефон печатают Конгрессы и Назначения, и до
       общего слоя их приходилось вводить в каждом модуле заново. */
    shared: {
      sender() {
        if (typeof CWSender !== 'undefined') return CWSender.get();
        const s = App.state.app.settings;   // модуль открыт без общего слоя
        return { name: s.senderName || '', code: '', address: s.senderAddress || '',
                 phone1: s.senderPhone || '', phone2: '', email: s.senderEmail || '' };
      },
      /**
       * Профиль хаба (фаза 4, 23.10.2026): имена для формуляра, дом, почта.
       * До готовности общей записи, без общего слоя или в режиме только для
       * чтения — прежние собственные настройки модуля (их не удаляем).
       */
      profile() {
        const s = App.state.app.settings;
        const local = {
          overseerName: s.formNameOverseer || '', wifeName: s.formNameWife || '',
          homeAddress: typeof s.homeAddress === 'string' ? s.homeAddress : '',
          homeLat: typeof s.homeLat === 'number' ? s.homeLat : null,
          homeLng: typeof s.homeLng === 'number' ? s.homeLng : null, homePlace: '',
          mailMethod: s.emailMethod === 'owa' ? 'owa' : '', owaUrl: s.owaUrl || '',
        };
        if (typeof CWProfile === 'undefined' || !this._profileReady || CWProfile.status() === 'degraded') return local;
        return CWProfile.get();
      },
      // Язык ДОКУМЕНТА. Раньше формуляр и письмо шли за языком интерфейса —
      // теперь это независимая настройка: можно работать в польском
      // интерфейсе и печатать украинский формуляр.
      docLang() {
        if (typeof CWDocLang !== 'undefined') return CWDocLang.get();
        return App.state.app.settings.language || 'ru';
      },
      /**
       * Общий справочник собраний (фаза 5, шаг 3 — 16.08.2026).
       *
       * Модуль пишет в ДВА места: `app.events[]` остаётся единственным
       * источником ЧТЕНИЯ, а сюда уходит зеркало идентификации. Именно это
       * делает шаг обратимым: перестать зеркалить — и ничего не сломается.
       *
       * ⚠️ ГРАНИЦА: наверх уходят только название, номер, адрес, контакт и
       * координаты. `color`, `schedule`, `visitType`, `formLanguage`
       * остаются здесь — это про календарь, а не про собрание
       * (решение Алекса 16.08.2026, разбор в docs/db-migration/02-*.md).
       * Слой отбрасывает лишние поля и сам, но передавать их незачем.
       *
       * Отказ записи НЕ мешает работе модуля: собрание уже сохранено у себя,
       * ронять правку из-за общего слоя нельзя. То же правило, что у
       * CWDocs.save() и CWSnapshots.add().
       */
      directory: {
        MODULE: 'circuit-planner',

        ready() { return typeof CWDirectory !== 'undefined' && typeof CWDB !== 'undefined'; },

        /** Только поля идентификации — остальное принадлежит модулю. */
        identity(event) {
          if (!event || !event.id) return null;
          /* В общий справочник попадают только собрания, группы и предгруппы.
             Признак — непустой `visitType`, и это НЕ эвристика: в форме события
             пустое значение подписано «Не визит (обычная запись)», то есть сам
             модуль устами пользователя говорит, что запись не про собрание.
             Подтверждение рядом: блок `#eventVisitOnlyFields` с номером
             собрания, адресом и контактами показывается только при непустом
             типе — у обычной записи идентификации нет и быть не может.

             До 25.08.2026 фильтра не было вовсе, и `createDefaultData()`
             отправляла наверх два своих шаблона — `evt_midweek` («Серединное
             собрание», «Ср 19:00») и `evt_weekend` («Выходное служение»), —
             которые ложились в `CWDB.communities` карточками наравне с
             настоящими собраниями и всплывали в подсказках Конгрессов.

             По id фильтровать НЕЛЬЗЯ, хотя соблазн есть: пользователь вправе
             переименовать шаблон в настоящее собрание и проставить ему тип —
             тогда карточка нужна, а id остался прежним. Тип отражает намерение,
             id — только происхождение записи. */
          if (!event.visitType) return null;
          return {
            id: event.id,
            name: event.name || '',
            congNumber: event.congNumber || '',
            address: event.address || '',
            contactName: event.contactName || '',
            contactPhone: event.contactPhone || '',
            contactEmail: event.contactEmail || '',
            contactNote: event.contactNote || '',
            lat: typeof event.lat === 'number' ? event.lat : null,
            lng: typeof event.lng === 'number' ? event.lng : null,
          };
        },

        /**
         * Объединённое представление: поля модуля плюс идентификация из
         * справочника. Справочник не прочитан или записи нет — модуль
         * работает ровно как раньше, на собственных полях. Это и есть
         * страховка шага 4а: общий слой не приехал в офлайн-кэше старой
         * версии → ничего не пропало и ничего не сломалось.
         *
         * Пустое название из справочника НЕ принимается: пустая карточка —
         * это сбой, а не переименование, и стирать ею живое имя нельзя.
         *
         * Координаты берутся из справочника БЕЗУСЛОВНО, вместе с адресом:
         * они его машинная форма. Взять адрес наверху, а координаты снизу —
         * ровно тот рассинхрон, ради устранения которого справочник заведён.
         */
        merge(event) {
          const own = Object.assign({}, event);
          if (!this.ready() || !CWDirectory.ready || !own.id) return own;
          const record = CWDirectory.get(own.id);
          if (!record || !String(record.name || '').trim()) return own;
          CWDirectory.FIELDS.forEach((field) => { own[field] = record[field] == null ? '' : record[field]; });
          own.lat = typeof record.lat === 'number' ? record.lat : null;
          own.lng = typeof record.lng === 'number' ? record.lng : null;
          return own;
        },

        /**
         * Принять живое изменение справочника в записи модуля.
         *
         * Почему принимаем, а не читаем на лету: события уходят в экспорт,
         * в снимки истории и в офлайн. Оставить там устаревшее имя значило
         * бы получить его обратно при восстановлении копии — бесшумно.
         * Плюс это и есть путь ОТКАТА шага 4а: пока идентификация лежит и в
         * модуле, зеркало можно снять без потерь.
         *
         * Вместе с названием едет починка заголовков записей — иначе
         * переименование извне оставило бы старое имя в письмах и
         * формулярах. Порядок важен: чиним ДО того, как затрём `event.name`.
         *
         * ⚠️ На СТАРТЕ расхождение по-прежнему решается в пользу модуля
         * (`seed()`, как в шаге 3), и менять это здесь нельзя. Второго
         * пишущего модуля ещё нет, а политика слияния — предмет шага 6;
         * принять её побочным эффектом этого шага значило бы решить молча.
         *
         * @returns {boolean} менялось ли что-нибудь
         */
        absorb() {
          if (!this.ready() || !CWDirectory.ready) return false;
          const events = App.state.app && App.state.app.events ? App.state.app.events : [];
          let changed = false;
          events.forEach((event) => {
            const record = CWDirectory.get(event.id);
            if (!record || !String(record.name || '').trim()) return;
            if (record.name !== event.name) {
              App.data.renameEntryTitles(event.id, event.name, record.name);
              changed = true;
            }
            CWDirectory.FIELDS.forEach((field) => {
              const value = record[field] == null ? '' : record[field];
              if (event[field] !== value) { event[field] = value; changed = true; }
            });
            const lat = typeof record.lat === 'number' ? record.lat : null;
            const lng = typeof record.lng === 'number' ? record.lng : null;
            if (event.lat !== lat) { event.lat = lat; changed = true; }
            if (event.lng !== lng) { event.lng = lng; changed = true; }
          });
          return changed;
        },

        /**
         * Подписка на справочник. Ставится один раз, после досеивания.
         * Собственная запись расхождения не даёт (`events[]` уже обновлён к
         * моменту зеркалирования), поэтому лишней перерисовки не будет.
         */
        watch() {
          if (!this.ready() || this._watching) return;
          this._watching = true;
          CWDirectory.onChange(() => {
            if (!this.absorb()) return;
            App.store.save();
            App.ui.renderAll();
          });
        },

        /** Создать/обновить запись справочника по событию модуля. */
        mirror(event) {
          if (!this.ready()) return;
          const payload = this.identity(event);
          if (!payload) return;
          Promise.resolve(CWDirectory.upsert(payload, this.MODULE))
            .catch((err) => console.error('CWDirectory: зеркало собрания не записалось', err));
        },

        /**
         * Какие ЕЩЁ модули знают эту карточку. Пустой список — удаление
         * никого не задевает и спрашивать не о чем.
         *
         * До появления второго ПИШУЩЕГО модуля список всегда пуст: Конгрессы
         * справочник только читают и в `sources[]` не попадают. Поэтому окно
         * выбора сегодня не показывается ни разу — оно готово к шагу 6, где
         * станет обязательным.
         */
        otherSources(eventId) {
          if (!this.ready() || !CWDirectory.ready || !eventId) return [];
          const record = CWDirectory.get(eventId);
          return ((record && record.sources) || []).filter((item) => item !== this.MODULE);
        },

        /**
         * Стереть карточку целиком, вместе со ссылками соседей.
         *
         * Реализовано через тот же `detach()`, а не в обход слоя: политика
         * «запись исчезает, когда её не знает никто» остаётся ОДНА, а «удалить
         * везде» выражается как «отвязать всех». Обход слоя завёл бы вторую
         * политику удаления, и они разошлись бы при первой же правке.
         *
         * Отвязка идёт последовательно: `detach()` читает состояние из кэша,
         * который обновляется после каждой записи.
         */
        purge(eventId) {
          if (!this.ready() || !eventId) return Promise.resolve(null);
          const record = CWDirectory.ready ? CWDirectory.get(eventId) : null;
          const sources = (record && record.sources) ? record.sources.slice() : [];
          if (sources.indexOf(this.MODULE) < 0) sources.push(this.MODULE);
          return sources.reduce(
            (chain, moduleId) => chain.then(() => CWDirectory.detach(eventId, moduleId)),
            Promise.resolve()
          ).catch((err) => { console.error('CWDirectory: полное удаление не удалось', err); return null; });
        },

        /**
         * Событие удалено в модуле. Запись справочника стирается целиком
         * только если её больше не знает ни один модуль — иначе удаление
         * здесь унесло бы собрание из-под ссылок соседа.
         */
        forget(eventId) {
          if (!this.ready() || !eventId) return;
          Promise.resolve(CWDirectory.detach(eventId, this.MODULE))
            .catch((err) => console.error('CWDirectory: отвязка собрания не удалась', err));
        },

        /**
         * Разовое досеивание при старте: события, которых в справочнике ещё
         * нет или чья идентификация разошлась, уезжают наверх.
         *
         * Идемпотентно и дёшево: сравнение идёт по памяти, запись — только
         * при реальном расхождении. Отдельной «миграции» поэтому не нужно,
         * а повторный запуск во второй вкладке не плодит дублей — ключ
         * записи равен `id` события.
         */
        seed() {
          if (!this.ready() || !CWDirectory.ready) return;
          const events = App.state.app?.events || [];
          events.forEach((event) => {
            const payload = this.identity(event);
            if (!payload) return;
            const existing = CWDirectory.get(event.id);
            if (existing) {
              const same = Object.keys(payload).every((key) => (existing[key] ?? '') === (payload[key] ?? ''));
              const known = (existing.sources || []).indexOf(this.MODULE) >= 0;
              if (same && known) return;
            }
            this.mirror(event);
          });
          this.sweepNonCongregations(events);
        },

        /**
         * Убрать из справочника карточки, которые туда попали до появления
         * фильтра в `identity()` (25.08.2026): обычные записи календаря вроде
         * стандартных `evt_midweek` и `evt_weekend`.
         *
         * Отвязываем ТОЛЬКО свой модуль, через тот же `detach()`, что и штатное
         * удаление. Политика «запись исчезает, когда её не знает никто»
         * остаётся одна: если карточку знает кто-то ещё, она останется жить —
         * решать за соседа мы не вправе.
         *
         * Проходим по событиям модуля, а НЕ по всему справочнику: карточка без
         * своего события могла прийти из чужого модуля или из слияния при
         * восстановлении резервной копии (раздел `communities` помечен
         * `partial` и при восстановлении сливается, а не заменяется). Чистить
         * такое вслепую значит удалять чужое.
         *
         * Уборка идёт при каждом `seed()`, а не одним разовым флагом миграции:
         * повторный проход по уже чистому справочнику ничего не находит и
         * ничего не пишет, зато карточка, вернувшаяся из старой резервной
         * копии, будет убрана и во второй раз. Флаг «уже мигрировали» такой
         * возврат пропустил бы навсегда.
         */
        sweepNonCongregations(events) {
          if (!this.ready() || !CWDirectory.ready) return;
          (events || []).forEach((event) => {
            if (!event || !event.id || event.visitType) return;
            const record = CWDirectory.get(event.id);
            if (!record) return;
            if ((record.sources || []).indexOf(this.MODULE) < 0) return;
            Promise.resolve(CWDirectory.detach(event.id, this.MODULE))
              .catch((err) => console.error('CWDirectory: карточка обычной записи не отвязалась', err));
          });
        },
      },

      // Разовый перенос своих данных в общий слой. CWSender.adopt() (фаза C2)
      // асинхронный: пишет их, только если общая запись ещё пуста, и
      // разрешается true ТОЛЬКО после подтверждённой канонической записи.
      // Свои поля удаляются РОВНО в этот момент — раньше нельзя: неудачный
      // или неподтверждённый перенос должен повториться при следующем
      // запуске, а не потерять данные молча.
      adopt() {
        const s = App.state.app.settings;
        if (typeof CWSender !== 'undefined') {
          Promise.resolve(CWSender.adopt({ name: s.senderName, address: s.senderAddress,
                                           phone1: s.senderPhone, email: s.senderEmail })).then((taken) => {
            if (taken) { delete s.senderName; delete s.senderAddress; delete s.senderPhone; delete s.senderEmail; App.store.save(); }
          });
          CWSender.onChange(() => App.ui.renderSettings());
          if (typeof CWSender.onStatusChange === 'function') CWSender.onStatusChange(() => App.ui.renderSettings());
        }
        // Профиль (фаза 4): разовый перенос имён, дома и способа отправки в
        // общую запись. adopt() пишет, только если она ещё пуста; свои поля
        // модуль НЕ удаляет (решение Алекса — ключ модуля остаётся). Значения
        // по умолчанию (mailto, стандартная ссылка OWA) не переносятся.
        if (typeof CWProfile !== 'undefined') {
          const owa = String(s.owaUrl || '').trim();
          const seed = {
            overseerName: String(s.formNameOverseer || ''), wifeName: String(s.formNameWife || ''),
            homeAddress: typeof s.homeAddress === 'string' ? s.homeAddress : '',
            homeLat: typeof s.homeLat === 'number' ? s.homeLat : null,
            homeLng: typeof s.homeLng === 'number' ? s.homeLng : null,
            mailMethod: s.emailMethod === 'owa' ? 'owa' : '',
            owaUrl: owa && owa !== CWProfile.OWA_DEFAULT ? owa : '',
          };
          Promise.resolve(CWProfile.ready()).then(() => CWProfile.adopt(seed)).catch(() => false).then(() => {
            App.shared._profileReady = true;
            App.ui.renderAll();
          });
          CWProfile.onChange(() => { if (App.shared._profileReady) App.ui.renderAll(); });
        }
        if (typeof CWDocLang !== 'undefined') {
          // Языки, на которых модуль умеет выпускать документы: тема письма
          // существует на пяти, формуляр визита — на ru/uk (остальные
          // visit-pdf сводит к ru сам).
          CWDocLang.init({ module: 'circuit-planner', langs: ['uk', 'ru', 'en', 'pl', 'de'], apply: false });
          // Прежнее поведение — документ шёл за языком интерфейса. Засеиваем
          // им общий язык документа, чтобы обновление ничего не переключило.
          CWDocLang.adopt(App.state.app.settings.language);
        }
        // Справочник уже прочитан загрузчиком внизу файла, поэтому досеивание
        // может опираться на синхронный CWDirectory.get().
        App.shared.directory.seed();
        // Подписка ставится ПОСЛЕ досеивания: иначе собственные записи seed()
        // немедленно вернулись бы обратно через absorb() лишней перерисовкой.
        App.shared.directory.watch();
      },
    },

    i18nBridge: {
      MODULE: 'circuit-planner',
      SUPPORTED: ['ru', 'uk', 'en', 'pl', 'de'],
      // Отображение «нет такого языка → ближайший» осталось как механизм:
      // сейчас все пять языков экосистемы поддержаны и карта пуста, но
      // появится шестой — подхватится здесь, не трогая toSupported().
      NEAREST: {},

      // shared/i18n.js может быть не подключён (например, модуль открыт
      // отдельно от монорепо) — тогда всё работает ровно как раньше.
      ready() { return typeof CWI18n !== 'undefined'; },

      toSupported(lang) {
        const code = this.NEAREST[lang] || lang;
        // Отключённый язык интерфейса (флаг `ui` в shared/i18n.js) — к 'ru'.
        const ui = (this.ready() && CWI18n.UI_LANGS) ? CWI18n.UI_LANGS.map((l) => l.code) : null;
        if (ui && !ui.includes(code)) return 'ru';
        return this.SUPPORTED.includes(code) ? code : 'ru';
      },

      adopt() {
        if (!this.ready()) return;
        // apply:false — разметка модуля пока без data-i18n, перевод делает
        // собственный renderAll(); от общего слоя нужно только разрешение языка.
        CWI18n.init({ module: this.MODULE, apply: false });
        const settings = App.state.app.settings;

        // Язык только в хабе (решение Алекса 23.10.2026, фаза 3): свой выбор
        // модуля и прежний settings.language больше не решают — зеркало
        // просто следует за общим языком.
        // Без save(): зеркало живёт в памяти и уйдёт в данные со следующей
        // обычной записью — ранний save() до миграций init() не нужен.
        settings.language = this.toSupported(CWI18n.getLang());
        document.documentElement.lang = settings.language;

        // Сменили язык в хабе в соседней вкладке — модуль без своего выбора
        // должен перестроиться сам.
        CWI18n.onChange(() => {
          const next = this.toSupported(CWI18n.getLang());
          if (next === App.state.app.settings.language) return;
          App.state.app.settings.language = next;
          document.documentElement.lang = next;
          App.store.save();
          App.ui.renderAll();
        });
      },

    },

    init() {
      /* PIN модуля удалён 21.10.2026 (решение Алекса). Хэш прежнего PIN
         снимается один раз; ключ свой (`syp-`), чужие ключи origin не трогаем. */
      try { localStorage.removeItem('syp-pin-hash'); } catch (_) { /* хранилище недоступно — ключа тоже нет */ }
      this.ui.cacheElements();
      this.store.load();
      // Сразу после load(): язык нужен раньше первого renderAll(), а
      // store.lastWrittenPayload здесь ещё показывает, была ли установка новой.
      this.i18nBridge.adopt();
      /* Фаза C1: sender остаётся синхронным (backend не менялся), реального
         ожидания здесь нет — точка нужна заранее для фазы C2, когда
         shared.adopt() ниже начнёт читать канон из общей базы. */
      /* ЗАЩИТА ОБНОВЛЕНИЯ: новый app.js мог встретиться со СТАРЫМ
         shared/sender.js из прежнего кэша — именно это падало с
         `CWSender.ready is not a function`. Готовность аддитивна: нет
         ready() — sender синхронный и уже готов. */
      if (typeof CWSender !== 'undefined' && typeof CWSender.ready === 'function') CWSender.ready();
      this.shared.adopt();
      const currentSY = this.utils.getServiceYearForDate(new Date());
      this.data.ensureServiceYear(currentSY);
      this.data.getWeeksForYear(currentSY);
      this.state.selectedYear = currentSY;
      // Support the PWA manifest's "shortcuts" (long-press app icon → jump straight to a screen).
      const validScreens = this.config.navItems.map((n) => n.id);
      const hashScreen = (window.location.hash || '').replace('#', '').split('?')[0];
      if (validScreens.includes(hashScreen)) this.state.selectedScreen = hashScreen;
      else if (typeof this.ui.overviewIsNarrow === 'function' && this.ui.overviewIsNarrow()) this.state.selectedScreen = 'overview';
      this.state.teamPanelHidden = false;
      this.state.calendarView = this.state.app.settings.calendarView || 'month';
      const deepLinkedEntry = this.actions.focusEntryFromHash(window.location.hash);
      this.state.app.settings.showTeamPanel = true;
      if (!this.state.app.settings.fontSize) this.state.app.settings.fontSize = '100';

      /* Baseline ставится ИМЕННО ЗДЕСЬ: все детерминированные стартовые правки
         канонического блоба уже позади (load, i18nBridge.adopt, shared.adopt,
         ensureServiceYear, getWeeksForYear, showTeamPanel, fontSize), а
         обработчики ввода ещё не привязаны — bind() ниже. Раньше — и правки
         bootstrap'а считались бы правкой человека, то есть свежая установка
         сразу оказалась бы «грязной»; позже — и первая настоящая правка
         осталась бы незамеченной.
         Это НЕ «подтверждённый канон»: им ведает lastConfirmedPayload, и
         подделывать его здесь нельзя. */
      try { App.store.domainBaselinePayload = JSON.stringify(App.state.app); }
      catch (e) { /* сравнивать будет нечем — domainDirty() ответит «грязно» */ }
      /* Нет общего слоя, база не открылась или уже деградировали — только
         чтение. Прежний ключ с фазы B не является запасной записью. */
      if (!App.store.canWrite()) App.store.enterDegraded();

      this.ui.closeMobileMenu();
      this.ui.renderAll();
      this.bind();
      this.ui.closeMobileMenu();
      if (deepLinkedEntry && typeof this.ui.scrollToDetailPanel === 'function') this.ui.scrollToDetailPanel();
      this.ui.showRemindersModalIfNeeded();
      this.ui.checkSixtyDayNotifications();
      // Июнь–август — один раз за год подсказать добавить следующий служебный год.
      {
        const due = this.utils.nextServiceYearDue();
        if (due) {
          const key = `cp-next-year-hint-${due}`;
          let seen = false;
          try { seen = localStorage.getItem(key) === '1'; localStorage.setItem(key, '1'); } catch (e) { seen = true; }
          if (!seen) this.utils.toast(this.utils.t('sy_next_toast', { year: this.utils.serviceYearLabel(due) }));
        }
      }
      // checkAutoBackupReminder(): отключено — теперь есть общий backup всех
      // модулей Circuit Workspace в хабе, отдельное модульное напоминание
      // дублирует его. Функция оставлена нетронутой (не удалена), просто
      // больше не вызывается на старте. Ручной backup/export (exportJson,
      // downloadBackup, кнопки #backupBtn/#exportConfirmBtn) не затронут.
      // this.ui.checkAutoBackupReminder();
      // Safety net: persist when the app is about to be hidden/closed/reloaded, in case some
      // future code path ever mutates state without calling store.save() itself. Guarded by
      // saveIfOwnStateIsCurrent() so it can never clobber newer data written by another tab —
      // blindly writing here caused real data loss when the app was open in two tabs.
      //
      // С фазы 1 эти три обработчика вешает общий слой (shared/persist.js) —
      // там же, где живёт отложенная запись, иначе страховка и очередь
      // разъехались бы. Здесь остался только запасной путь на случай, когда
      // общий файл не подключился.
      if (!App.store.persist()) {
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') App.store.saveIfOwnStateIsCurrent(); });
        window.addEventListener('pagehide', () => App.store.saveIfOwnStateIsCurrent());
        window.addEventListener('beforeunload', () => App.store.saveIfOwnStateIsCurrent());
      }
      // Keep tabs in sync: if another tab saves, adopt its data instead of holding stale state
      // that a later save from this tab would write back over the top of.
      /* Соседняя вкладка, вариант с общей базой. Запись в IndexedDB события
         `storage` не порождает — приходит только маячок, а состояние
         перечитывается из базы. Без этого синхронизация вкладок пропала бы
         молча: в одной вкладке всё работает, в двух данные расходятся, и
         никакой ошибки нигде. */
      if (App.store.source === 'db') {
        App.store.remote.onForeign((payload) => {
          /* Прежде здесь при `pending()` вызывался flushNow('conflict'). Это
             было опасно вдвойне: общий слой к моменту вызова колбэка УЖЕ поднял
             baseRev до чужой ревизии, поэтому локальный блоб мог успешно лечь
             поверх только что пришедшего чужого коммита; а возврат undefined
             означал «чужое принято», и baseRev не откатывался.
             Теперь: есть своя неподтверждённая доменная правка — ничего не
             пишем, ничего не принимаем, возвращаем false. Общий слой откатит
             baseRev, вкладка получит baseRev < seenRev и станет конфликтной,
             обе стороны останутся целы. */
          if (App.store.domainDirty()) { App.store.enterConflict(); return false; }
          try {
            App.state.app = App.store.migrate(JSON.parse(payload));
            App.store.lastWrittenPayload = payload;
            App.store.lastConfirmedPayload = payload;
            App.store.publishSummary();
            App.store.domainBaselinePayload = payload;
            App.store.clearConflict();
            App.ui.renderAll();
            return true;
          } catch (err) { console.error('Cross-tab sync failed', err); return false; }
        });
      }
      window.addEventListener('storage', (e) => {
        if (App.store.source === 'db') return;   // синхронизацию ведёт CWState
        if (e.key !== App.config.storageKey || !e.newValue) return;
        /* Отложенная запись открыла окно, которого раньше не было: в очереди
           может лежать правка, которую человек только что сделал в ЭТОЙ
           вкладке. Принять чужое состояние значило бы стереть её молча, прямо
           под курсором. Поэтому сначала записываем своё, а чужое пропускаем —
           соседняя вкладка получит нашу запись тем же событием и подхватит её.
           Симметрично и без тихой потери на активной вкладке. */
        const p = App.store.persist();
        if (p && p.pending()) { App.store.flushNow('conflict'); return; }
        try {
          App.state.app = App.store.migrate(JSON.parse(e.newValue));
          App.store.lastWrittenPayload = e.newValue;
          App.ui.renderAll();
        } catch (err) { console.error('Cross-tab sync failed', err); }
      });
      // Регистрация SW и обновления — в общем слое (shared/update.js). Здесь
      // раньше жила собственная копия этой логики, и она перезагружала страницу
      // молча и немедленно: обновление могло прилететь посреди заполнения
      // формуляра визита. Теперь решение за пользователем — полоса внизу экрана.
      if (typeof CWUpdate !== 'undefined') CWUpdate.init({ swUrl: './sw.js', ui: 'silent', hubHref: '../index.html' });
      /* Тексты писем живут в общем хранилище (фаза 2б). Чтение асинхронное, но
         запуск модуля его НЕ ждёт: пока хранилище не готово, слой доступа
         читает настройки, поэтому письмо в этот момент всё равно собирается
         верным текстом. Перенос идёт сразу после готовности и только один раз;
         после него настройки перерисовываются, если они открыты. */
      if (self.CWTemplates && self.CWTemplates.init) {
        self.CWTemplates.init()
          .then(() => App.ui.adoptDocuments())
          .then((moved) => { if (moved) App.ui.renderSettings(); })
          .catch((error) => console.error('Клиндарий: хранилище шаблонов недоступно', error));
      }
    }
  };

  window.App = App;

  // Части, зарегистрированные в window.CPParts (см. circuit-planner/ui/*.js),
  // подмешиваются здесь — после того как App полностью собран, и до того как
  // что-либо (включая App.init() ниже) начинает выполняться. Порядок
  // подключения <script> у самих частей безразличен; обязательно только то,
  // что они подключены раньше app.js.
  // Второй аргумент — константы формуляра посещения/писем, объявленные в
  // строках 21-136 (VP_I18N_DICTS и соседние). Они передаются частям
  // напрямую, а не переносятся на App: App остаётся ровно тем же объектом,
  // что и раньше, без нового публичного свойства. Решение принято 31.08.2026
  // при подготовке среза «письма» — предпочтено App.const как более локальное:
  // ни одна декларация не переезжает, порядок инициализации не меняется,
  // существующий код в этом же файле продолжает видеть те же самые
  // переменные напрямую, как и раньше.
  var CPConsts = {
    VP_I18N_DICTS, VP_LANG_NAMES, buildVpI18n, vpEscapeForHtml,
    DEFAULT_LETTER_TEMPLATE_HTML, DEFAULT_EMAIL_BODY_TEMPLATES,
    DEFAULT_LETTER_SALUTATIONS, LETTER_SUBJECT_PARTS, builtinPages,
  };
  (window.CPParts || []).forEach(function (part) { part(App, CPConsts); });
  
const hideMonthSummaryDotsStyle = document.createElement('style');
hideMonthSummaryDotsStyle.textContent = '.sy-month-summary{display:none !important}';
document.head.appendChild(hideMonthSummaryDotsStyle);
/* Запуск ждёт общую базу: `store.load()` синхронна и должна получить данные
   сразу, а чтение IndexedDB асинхронно. Ожидание ограничено сроком внутри
   `CWState` — если база недоступна или её обновление заблокировано соседней
   вкладкой со старой версией, модуль стартует на прежнем ключе, а не остаётся
   не открытым вовсе. Промис не отклоняется никогда. */
if (self.CWState && self.CWDB) {
  App.store.remote = self.CWState.create('circuit-planner');
  /* История контрольных точек (фаза 4) поднимается ВМЕСТЕ с состоянием, а не
     после `App.init()`: `store.load()` может тут же снять снимок перед
     переносом, а `writeNow()` — спросить у истории время последней точки.
     Оба слоя не отклоняют промис: недоступная база означает работу на прежних
     ключах, а не отказ запуска. */
  if (self.CWSnapshots) {
    App.store.history = self.CWSnapshots.create({
      module: 'circuit-planner',
      limit: App.config.maxSnapshots,
      legacyKey: App.config.historyKey,
      /* Старый формат: массив `{ at, data }`, СТАРЫЕ → НОВЫЕ. */
      readLegacy: (raw) => {
        const list = JSON.parse(raw);
        if (!Array.isArray(list)) return [];
        return list.filter((snap) => snap && typeof snap.data === 'string')
          .map((snap) => ({ at: snap.at, label: '', meta: App.store.snapshotMeta(snap.data), payload: snap.data }));
      },
    });
  }
  /* Справочник собраний поднимается ВМЕСТЕ с состоянием: досеивание в
     App.shared.adopt() опирается на синхронный CWDirectory.get(), а adopt()
     зовётся уже внутри App.init(). Промис не отклоняется — недоступный
     справочник означает работу без зеркала, а не отказ запуска. */
  Promise.all([
    App.store.remote.init(),
    App.store.history ? App.store.history.init() : Promise.resolve(false),
    self.CWDirectory ? self.CWDirectory.init() : Promise.resolve(false),
  ]).then(() => {
    /* Аудит 03, P2-1: неприменимая правка из закрытой вкладки отложена в
       `snapshots`. История читала хранилище параллельно и могла её не
       увидеть — добавляем шапку и один раз говорим, где её искать. */
    const rec = App.store.remote.recovery();
    if (rec && rec.parkedId && App.store.history) {
      App.store.history.include({ id: rec.parkedId, at: rec.at, labelKey: self.CWState.PARKED_LABEL_KEY });
    }
    App.init();
    if (self.CWParked) self.CWParked.announceHistory('circuit-planner');
  }, (e) => {
    /* МОДУЛЬ ОБЯЗАН ОТКРЫТЬСЯ В ЛЮБОМ СЛУЧАЕ (28.08.2026).
       Сегодня все три init() ловят свои отказы и не отклоняются — но это
       дисциплина трёх файлов общего слоя, а не гарантия. Один будущий throw
       внутри CWDirectory.init() означал бы, что App.init() не вызовется
       вообще: пустой экран и unhandled rejection в консоли. Самый дорогой
       класс отказа в проекте, и стоит он одной строки.
       Работать на прежнем ключе localStorage хуже, чем на общей базе, но
       несравнимо лучше, чем не открыться. */
    console.error('Клиндарий: подготовка общего слоя сорвалась, открываюсь на прежнем ключе', e);
    App.init();
  });
} else {
  App.init();
}
})();
