// letters.js — документы Школы пионеров поверх общего слоя (фаза 6, 14.08.2026).
//
// ЧТО ЭТОТ ФАЙЛ ДЕЛАЕТ И ЧЕГО НЕ ДЕЛАЕТ. Он приводит данные модуля к именам
// реестра переменных (shared/templates/namespaces.js) и собирает готовый
// документ. Он НЕ хранит текст: текст живёт в общем хранилище шаблонов, правит
// его пользователь в модуле «Документы». Он не рисует интерфейс — этим
// занимается app.js — и не знает про PDF: сборкой бумаги занят PdfExport.
//
// ГРАНИЦА, КОТОРУЮ ЛЕГКО НАРУШИТЬ ПО ПРИВЫЧКЕ. Анкета, печатный бланк, S-253 и
// формуляры учащихся сюда не переезжают и не должны. Их текст принадлежит
// ДОКУМЕНТУ и живёт в i18n/doc.js, где его правит носитель языка в одной
// колонке словаря. Здесь — только текст, принадлежащий ПОЛЬЗОВАТЕЛЮ: письмо,
// которое районный старейшина пишет своими словами.
//
// ЯЗЫК. Берётся из PSDocLang (язык документа), а не из языка интерфейса.
// Переводов письма пока нет ни на один язык, кроме русского, поэтому
// CWTemplates.text() честно вернёт русскую колонку и пометит её `pending` —
// документ остаётся читаемым, а интерфейс показывает пометку.

const Letters = {
  MODULE: 'pioneer-school',

  /** Письмо пионеру (фаза 6). */
  INVITATION: {
    id: 'sys.school.student.invitation',
    context: 'school.student.invitation',
    entity: 'student',
    titleKey: 'ps.docs.invitation_title'
  },

  /* Ф3 «Рассылка» (14.11.2026): письма совету старейшин собрания. Список
     пионеров — переменная {{school.pioneerList}} внутри письма, а не
     отдельный файл: «письмо + один список» старейшинам. */
  ELDERS: {
    id: 'sys.school.congregation.letter',
    context: 'school.congregation.letter',
    entity: 'congregation',
    titleKey: 'ps.dispatch.doc_elders'
  },
  REMINDER: {
    id: 'sys.school.congregation.reminder',
    context: 'school.congregation.reminder',
    entity: 'congregation',
    titleKey: 'ps.dispatch.doc_reminder'
  },

  /** Подключён ли общий слой шаблонов. Без него документов у модуля нет. */
  available() {
    return typeof CWTemplates !== 'undefined' && CWTemplates.stored;
  },

  /** Ведётся ли архив выданных документов. Его отсутствие выдаче не мешает. */
  archiveAvailable() {
    return typeof CWDocs !== 'undefined' && CWDocs.available();
  },

  /**
   * Дата в языке документа. Значения из <input type="date"> приходят строкой
   * «2026-10-12», и её нельзя отдавать прямо в new Date(): такая строка
   * разбирается как UTC-полночь, и западнее Гринвича в письме печаталась бы
   * дата на день раньше. Та же защита, что в DateUtils.formatRu.
   */
  date(value) {
    if (!value) return '';
    const raw = String(value);
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw + 'T00:00:00' : raw;
    return PSDocLang.date(iso);
  },

  /**
   * Данные модуля → пространства имён реестра. Движок не знает про `student`
   * как запись базы, `assignment` и `registrationConfig` — он знает только
   * имена полей из реестра, и привести одно к другому обязан модуль.
   */
  async data(student, overrides = {}) {
    const values = student.values || {};
    return {
      ...(await this.schoolData(overrides)),
      student: {
        firstName: values.firstName || '',
        lastName: values.lastName || '',
        congregation: values.congregation || '',
        email: values.email || '',
        phone: values.phone || ''
      }
    };
  },

  /**
   * Общая часть данных: школа, служебное. overrides.deadline — срок ответа
   * конкретного собрания (Ф3); без него — срок из настроек формуляра.
   * `sender` намеренно не передаём: движок сам подставит общий слой
   * (shared/sender.js). У Школы нет и не нужно своего экрана отправителя —
   * это тот же районный старейшина, что подписывает письма в Клиндарии.
   */
  async schoolData(overrides = {}) {
    const [assignment, config] = await Promise.all([Assignment.get(), Registration.getConfig()]);
    // 21.11.2026: время занятий — из расписания (своё время школы учтено);
    // нет даты окончания — суббота недели школы (начало + 5 дней).
    let hours = '';
    let end = assignment.endDate || '';
    if (typeof PSSchedule !== 'undefined') {
      const lang = PSDocLang.get();
      hours = PSSchedule.hours(PSSchedule.build(assignment.startDate || '', await PSSchedule.times(), lang), PSDocLang.LOCALES[lang] || lang);
      if (!end && assignment.startDate) end = PSSchedule.addDays(assignment.startDate, PSSchedule.DAYS - 1);
    }
    return {
      school: {
        startDate: this.date(assignment.startDate),
        endDate: this.date(end),
        hours,
        place: assignment.location || '',
        teacherA: assignment.teacherA || '',
        teacherB: assignment.teacherB || '',
        registrationDeadline: this.date(overrides.deadline || config.deadline),
        registrationEmail: config.email || '',
        registrationWhatsapp: config.whatsapp || ''
      },
      doc: {
        today: this.date(new Date().toISOString()),
        lang: PSDocLang.get()
      }
    };
  },

  /**
   * Данные письма собранию (Ф3). group — из Dispatch.groups(); names —
   * пионеры, которых перечисляет письмо (всё приглашение или только те, кто
   * ещё не ответил, — решает вызывающий).
   */
  async congregationData(group, names, overrides = {}) {
    const base = await this.schoolData(overrides);
    const rec = group.record || {};
    const number = rec.congNumber || '';
    base.school.pioneerList = names.map((name, i) => `${i + 1}. ${name}`).join('\n');
    base.school.pioneerCount = String(names.length);
    base.congregation = {
      name: group.name || '',
      number,
      numberSuffix: number ? ` (${number})` : '',
      address: rec.address || '',
      contactName: rec.contactName || '',
      contactPhone: rec.contactPhone || '',
      contactEmail: rec.contactEmail || ''
    };
    return base;
  },

  /** Человеческое имя документа — для заголовка, архива и имени файла. */
  title() {
    return T(this.INVITATION.titleKey);
  },

  studentName(student) {
    const values = student.values || {};
    return `${values.lastName || ''} ${values.firstName || ''}`.trim() || T('ps.docs.no_name');
  },

  /**
   * Собрать документ: подстановка выполнена, править уже нечего.
   * Один источник и для предпросмотра, и для PDF, и для архива — иначе на
   * бумаге окажется не то, что показали на экране.
   *
   * @returns {Promise<Object|null>} null — общий слой недоступен либо у шаблона
   *   нет ни одной непустой колонки перевода.
   */
  async build(student, overrides = {}) {
    return this.buildFor(this.INVITATION, await this.data(student, overrides));
  },

  /** Сборка любого документа модуля по описанию (INVITATION/ELDERS/REMINDER). */
  async buildFor(def, data) {
    if (!this.available()) return null;
    const lang = PSDocLang.get();
    const picked = CWTemplates.text(def.context, lang);
    if (!picked) return null;
    return {
      templateId: picked.id,
      context: def.context,
      title: T(def.titleKey),
      // ФАКТИЧЕСКИЙ язык, а не запрошенный: при пустой колонке перевода
      // CWTemplates отдаёт первый непустой, и записать сюда запрошенный
      // значило бы пометить русское письмо как «pl».
      lang: picked.lang,
      pending: picked.pending,
      format: 'text',
      subject: null,
      body: this.fill(picked.body, data),
      data
    };
  },

  /** Подстановка — одна для письма и для предпросмотра в окне шаблона. */
  fill(text, data) {
    /* Хвостовые пустые строки срезаются. Они появляются закономерно, а не
       по ошибке: подпись состоит из полей общего отправителя, и пока он не
       заполнен (Школу могут открыть раньше Клиндария), последние строки
       подставляются пустыми. Срезается ТОЛЬКО хвост — пустая строка между
       абзацами это отбивка, набранная человеком, и трогать её нельзя. */
    return CWTemplates.render(text, data).replace(/[ \t]*(\r?\n)+[ \t]*$/, '');
  },

  /** Письмо с оформлением — экран, печать и предпросмотр (родителю — pre-wrap). */
  html(text) {
    return CWDocFormat.html(text, CWDocFormat.forModule(this.MODULE));
  },

  /** Чистый текст: e-mail и буфер обмена. */
  plain(text) {
    return CWDocFormat.plain(text, CWDocFormat.forModule(this.MODULE));
  },

  /** Текст со знаками WhatsApp. */
  whatsapp(text) {
    return CWDocFormat.whatsapp(text, CWDocFormat.forModule(this.MODULE));
  },

  /**
   * Снимок выданного документа. Пишется только когда документ ПОКИНУЛ
   * приложение (печать, PDF) либо по явной кнопке — предпросмотр не пишется.
   *
   * Отказ архива не мешает выдаче: письмо уже собрано и уходит человеку,
   * ронять его из-за истории нельзя.
   */
  async snapshot(doc, student, reason, edited) {
    return this.snapshotFor(doc, { entity: this.INVITATION.entity, id: student.id, title: this.studentName(student) }, reason, edited);
  },

  /** Снимок с произвольной ссылкой: ref = { entity, id, title }. */
  async snapshotFor(doc, ref, reason, edited) {
    if (!doc || !this.archiveAvailable()) return null;
    try {
      return await CWDocs.save({
        templateId: doc.templateId,
        context: doc.context,
        title: doc.title,
        lang: doc.lang,
        format: doc.format,
        subject: doc.subject,
        body: doc.body,
        pages: [],
        edited: !!edited,
        ref: { module: this.MODULE, entity: ref.entity, id: ref.id },
        entityTitle: ref.title,
        // Метка школы (аудит 09, R4): письма собраниям иначе к школе не
        // привязать — по ней их удаляет обезличивание. В текст не попадает:
        // подстановка уже сделана, data в архиве — только слепок.
        data: Object.assign({}, doc.data || {}, { _school: this.currentSchoolId() }),
        reason: reason || 'manual'
      });
    } catch (error) {
      console.error('Letters.snapshot: снимок не сохранён', error);
      return null;
    }
  },

  currentSchoolId() {
    const school = typeof DB !== 'undefined' && DB.currentSchool ? DB.currentSchool() : null;
    return school ? school.id : '';
  },

  /**
   * Снимки писем школы в общем архиве документов (аудит 09, R4; решение
   * Алекса 28.11.2026 — при обезличивании школы удалять их целиком).
   * Письмо школы узнаётся по метке data._school, по id пионера школы
   * (index.ids; id уникальны и между школами — повторное приглашение
   * заводит новый) и — для старых писем собраниям без метки — по
   * совпадению имён из списка пионеров с именами школы (index.names).
   * Имена собираются ДО стирания; без них (повтор после восстановления
   * копии) работают только первые два признака.
   * @param {{ids: string[], names: string[]}} index
   * @returns {Promise<Array>} записи архива, ещё не удалённые
   */
  async schoolSnapshots(schoolId, index) {
    if (!schoolId || !this.archiveAvailable()) return [];
    const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const ids = new Set((index && index.ids) || []);
    const known = new Set(((index && index.names) || []).map(norm).filter(Boolean));
    const listed = (row) => {
      const list = row.data && row.data.school && row.data.school.pioneerList;
      if (typeof list === 'string' && list) return list.split('\n').map((line) => norm(line.replace(/^\s*\d+\.\s*/, '')));
      const body = norm(row.body);
      return [...known].filter((name) => body.includes(name));
    };
    const rows = await CWDocs.listAll({ module: this.MODULE });
    return rows.filter((row) => {
      const ref = row.ref || {};
      const tag = row.data && row.data._school;
      if (tag) return tag === schoolId;
      if (ref.entity === this.INVITATION.entity) return ids.has(String(ref.id || ''));
      if (ref.entity !== this.ELDERS.entity || !known.size) return false;
      return listed(row).some((name) => known.has(name));
    });
  },

  /** Удалить снимки писем школы. Возвращает число удалённых записей. */
  async purgeSchoolSnapshots(schoolId, index) {
    const rows = await this.schoolSnapshots(schoolId, index);
    for (const row of rows) await CWDocs.remove(row.id);
    return rows.length;
  },

  /**
   * Имя файла PDF. Кириллица сохраняется — тот же набор символов, что в
   * App.utils.slug Клиндария. Транслитерация здесь была бы вредна: имён в
   * папке загрузок много, и «invitation-student.pdf» у всех подряд не
   * отличить друг от друга.
   */
  filename(student) {
    const values = student.values || {};
    const base = `${values.lastName || ''}-${values.firstName || ''}`
      .toLowerCase().trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9\-а-яёіїєґ]/gi, '')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    return `invitation-${base || 'student'}.pdf`;
  }
};

window.Letters = Letters;
