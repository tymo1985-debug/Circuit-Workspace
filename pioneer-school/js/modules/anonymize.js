// anonymize.js — обезличивание архивной школы (Ф4, 27.11.2026, решение Алекса).
//
// Чистые функции: запись → обезличенная запись. Хранение, одна транзакция,
// реестр и повтор после восстановления старой копии — js/db.js
// (anonymizeSchool / «ОБЕЗЛИЧИВАНИЕ»). Порядок вызова — только оттуда.
//
// Что остаётся (статистика): собрание, формат учебника, авто/ночлег, столбцы
// с выбором из списка, пол, происхождение, статус, класс, связи, языки
// учебника, задания, история без причин.
// Что стирается: ФИО (→ «Пионер №N»), email, телефон, адрес, доп. сведения,
// контакты преподавателей классов (имена преподавателей остаются),
// любые свои текстовые столбцы, причины статуса (в карточке, в истории, в
// отметках о прошлых приглашениях — и в ДРУГИХ школах), ответы анкет кроме
// выбора из списка, имена и причины в ручных строках S-253.
//
// Принцип — белый список: неизвестное поле стирается, а не остаётся.

const PSAnonymize = {
  // Поля values, которые остаются всегда (не личные, нужны для учёта).
  KEEP_VALUES: ['congregation', 'textbookFormat', 'transport', 'lodging'],
  // Поля записи пионера вне values, которые остаются.
  KEEP_STUDENT: ['id', 'schoolId', 'classId', 'origin', 'status', 'gender', 'congregationId',
    'relations', 'textbookLanguages', 'previousInvites', 'reinvitedFrom', 'history', 'model',
    'createdAt', 'updatedAt'],
  // Ответы анкеты, которые остаются (выбор из списка, без текста).
  KEEP_REGISTRATION: ['id', 'schoolId', 'studentId', 'submittedAt', 'updatedAt', 'source',
    'schemaVersion', 'congregation', 'congregationId', 'attending', 'languages', 'language', 'textbookFormat', 'format',
    'transport', 'lodging', 'gender'],

  pick(obj, keys) {
    const out = {};
    keys.forEach((k) => { if (obj && Object.prototype.hasOwnProperty.call(obj, k)) out[k] = obj[k]; });
    return out;
  },

  // Столбцы с выбором из списка (свои столбцы пользователя тоже) — не личные.
  selectKeys(columns) {
    return (Array.isArray(columns) ? columns : [])
      .filter((c) => c && c.key && c.type === 'select' && !c.virtual)
      .map((c) => c.key);
  },

  dropReasons(list, onlySchoolId) {
    return (Array.isArray(list) ? list : []).map((p) =>
      (p && (!onlySchoolId || p.schoolId === onlySchoolId)) ? { ...p, reason: '' } : p);
  },

  // Класс: имена преподавателей остаются (как было), контакты — стираются.
  CLASS_CONTACTS: ['teacherAEmail', 'teacherAPhone', 'teacherBEmail', 'teacherBPhone'],
  classRecord(rec) {
    const out = { ...rec };
    this.CLASS_CONTACTS.forEach((k) => { if (k in out) out[k] = ''; });
    return out;
  },

  student(rec, name, columns) {
    const keepValues = [...this.KEEP_VALUES, ...this.selectKeys(columns)];
    const values = this.pick(rec.values || {}, keepValues);
    values.lastName = name;
    values.firstName = '';
    const out = this.pick(rec, this.KEEP_STUDENT);
    out.values = values;
    out.statusReason = '';
    out.previousInvites = this.dropReasons(rec.previousInvites);
    out.history = (Array.isArray(rec.history) ? rec.history : []).map((e) =>
      (e && e.type === 'status') ? { ...e, reason: '' } : e);
    out.anonymized = true;
    return out;
  },

  registration(rec) {
    return { ...this.pick(rec, this.KEEP_REGISTRATION), anonymized: true };
  },

  // Ручные строки S-253: имя → «Пионер (вручную) №N», причина стирается.
  s253(meta, manualName) {
    if (!meta || typeof meta !== 'object') return meta;
    let i = 0;
    const row = (m) => ({ congregation: (m && m.congregation) || '', name: manualName(++i), reason: '' });
    return {
      ...meta,
      notAttendedFromList: (Array.isArray(meta.notAttendedFromList) ? meta.notAttendedFromList : []).map(row),
      attendedNotOnList: (Array.isArray(meta.attendedNotOnList) ? meta.attendedNotOnList : []).map(row)
    };
  },

  // Порядок номеров — по прежнему ФИО: «Пионер №1» — первый в алфавите.
  order(students) {
    const key = (s) => `${(s.values && s.values.lastName) || ''} ${(s.values && s.values.firstName) || ''}`.trim().toLowerCase();
    return students.slice().sort((a, b) => key(a).localeCompare(key(b)) || String(a.id).localeCompare(String(b.id)));
  }
};

if (typeof window !== 'undefined') window.PSAnonymize = PSAnonymize;
