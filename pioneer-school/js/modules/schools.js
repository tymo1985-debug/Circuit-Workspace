// schools.js — школы года (Ф1, 14.11.2026).
//
// Школы идут ПОСЛЕДОВАТЕЛЬНО: открытой (не завершённой) может быть только
// одна, и это всегда последняя. Новая школа заводится, когда все прежние
// завершены. Завершённая школа открывается только для чтения и документов.
// У каждой школы свой язык. Номер — порядковый в календарном году.
//
// Хранение и привязка записей к школе — js/db.js («ШКОЛЫ»). Здесь — правила
// и подписи. Отметку «завершена» в Ф1 ставит человек; в Ф7 её дополнит шаг
// «Итог» (присутствие, S-253).
//
// Жизненный цикл (27.11.2026, решение Алекса):
//   активна → завершена → в архиве → в корзине (30 дней) → удалена навсегда.
// Поля реестра: archivedAt / trashedAt / anonymizedAt (ISO или null).
//   - В архив — только завершённая. Архивная остаётся только для чтения;
//     вернуть в работу (reopen) нельзя, сначала — из архива.
//   - В корзину — только архивная (удаление только из архива). Из корзины
//     возвращается в архив. Через TRASH_DAYS удаляется навсегда (purgeExpired).
//   - Школа в корзине не выбирается и не видна в списках (list()).
//   - Обезличивание — только архивной, только вручную, необратимо (Ф4):
//     anonymize → DB.anonymizeSchool, правила стирания — js/modules/anonymize.js.

const Schools = {
  TRASH_DAYS: 30,

  // Все школы, кроме корзины. Полный реестр — DB.schools().
  list() { return DB.schools().filter((s) => !s.trashedAt); },
  active() { return this.list().filter((s) => !s.archivedAt); },
  archived() { return this.list().filter((s) => !!s.archivedAt); },
  trashed() { return DB.schools().filter((s) => !!s.trashedAt); },

  isArchived(school) { return !!(school && school.archivedAt); },
  isTrashed(school) { return !!(school && school.trashedAt); },
  isAnonymized(school) { return !!(school && school.anonymizedAt); },
  current() { return DB.currentSchool(); },
  isReadOnly() { return DB.isReadOnly(); },

  // Своё название (вариант B, 05.12.2026) заменяет «Школа N» везде в
  // интерфейсе; номер и год остаются служебными (реестр, previousInvites).
  label(school) {
    if (!school) return '';
    const title = String(school.title || '').trim();
    return title || T('ps.school.label', { n: school.number });
  },

  // «№ 3 / 2026» — служебная строка рядом со своим названием.
  serviceLabel(school) { return school ? T('ps.school.service', { n: school.number, year: school.year }) : ''; },

  stateLabel(school) {
    if (this.isTrashed(school)) return T('ps.school.state.trashed');
    if (this.isArchived(school)) return T('ps.school.state.archived');
    return T(school && school.completed ? 'ps.school.state.completed' : 'ps.school.state.active');
  },

  // «Школа 2 · 2026 · Чешский · активна» — переключатель и списки.
  fullLabel(school) {
    if (!school) return '';
    return [this.label(school), school.year, Students.languageName(school.language), this.stateLabel(school)]
      .filter(Boolean).join(' · ');
  },

  openSchool() { return this.list().find((s) => !s.completed) || null; },

  async switchTo(schoolId) { return DB.setCurrentSchool(schoolId); },

  canCreate() { return !this.openSchool(); },

  async create({ language }) {
    const list = DB.schools();
    if (list.some((s) => !s.completed)) throw new Error(T('ps.school.err.finish_first'));
    const lang = String(language || '').trim();
    if (!lang) throw new Error(T('ps.school.err.language'));
    const now = new Date();
    const year = now.getFullYear();
    const number = list.filter((s) => s.year === year).reduce((max, s) => Math.max(max, s.number || 0), 0) + 1;
    const school = {
      id: 'school-' + now.getTime().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      number,
      year,
      language: lang,
      stage: 1,
      completed: false,
      createdAt: now.toISOString(),
      completedAt: null,
      archivedAt: null,
      trashedAt: null,
      anonymizedAt: null
    };
    await DB.saveSchools([...list, school]);
    await DB.setCurrentSchool(school.id);
    return school;
  },

  async complete(schoolId) {
    const list = DB.schools();
    const school = list.find((s) => s.id === schoolId);
    if (!school || school.completed) return null;
    school.completed = true;
    school.completedAt = new Date().toISOString();
    await DB.saveSchools(list);
    return school;
  },

  // Вернуть в работу можно только последнюю школу: иначе открытых стало бы
  // две, а школы идут строго по очереди.
  canReopen(school) {
    const list = DB.schools();
    return !!(school && school.completed && !school.archivedAt && !school.trashedAt
      && list.length && list[list.length - 1].id === school.id);
  },

  async reopen(schoolId) {
    const list = DB.schools();
    const school = list.find((s) => s.id === schoolId);
    if (!this.canReopen(school)) throw new Error(T('ps.school.err.reopen_last'));
    school.completed = false;
    school.completedAt = null;
    await DB.saveSchools(list);
    return school;
  },

  async setLanguage(schoolId, language) {
    const list = DB.schools();
    const school = list.find((s) => s.id === schoolId);
    if (!school) return null;
    if (school.completed) {
      const error = new Error(T('ps.school.readonly_error'));
      error.code = 'PS_READONLY';
      throw error;
    }
    const lang = String(language || '').trim();
    if (!lang) throw new Error(T('ps.school.err.language'));
    school.language = lang;
    await DB.saveSchools(list);
    return school;
  },

  // Своё название: пустая строка — снова «Школа N». Разрешено и завершённой
  // школе: это подпись в реестре, а не данные школы.
  async setTitle(schoolId, title) {
    const list = DB.schools();
    const school = list.find((s) => s.id === schoolId);
    if (!school) return null;
    const clean = String(title || '').replace(/\s+/g, ' ').trim().slice(0, this.TITLE_MAX);
    if (clean) school.title = clean; else delete school.title;
    await DB.saveSchools(list);
    return { ...school };
  },
  TITLE_MAX: 80,

  // Ручное закрытие этапа (вариант B, 05.12.2026): stageManual { [key]: ISO }.
  // at = null — снять отметку. Завершённая школа — только чтение.
  async setStageManual(schoolId, key, at) {
    const list = DB.schools();
    const school = list.find((s) => s.id === schoolId);
    if (!school) return null;
    if (school.completed) {
      const error = new Error(T('ps.school.readonly_error'));
      error.code = 'PS_READONLY';
      throw error;
    }
    const map = { ...(school.stageManual || {}) };
    if (at) map[key] = at; else delete map[key];
    if (Object.keys(map).length) school.stageManual = map; else delete school.stageManual;
    await DB.saveSchools(list);
    return { ...school };
  },

  // ---------- Архив и корзина (27.11.2026) ----------

  canArchive(school) { return !!(school && school.completed && !school.archivedAt && !school.trashedAt); },
  canUnarchive(school) { return !!(school && school.archivedAt && !school.trashedAt); },
  canTrash(school) { return this.canUnarchive(school); },
  canRestoreFromTrash(school) { return this.isTrashed(school); },

  async _mark(schoolId, check, patch, errKey) {
    const list = DB.schools();
    const school = list.find((s) => s.id === schoolId);
    if (!check.call(this, school)) throw new Error(T(errKey));
    Object.assign(school, patch);
    await DB.saveSchools(list);
    // Выбранная школа в корзине недопустима — реестр выбирает рабочую сам
    // (а если рабочих не осталось — заводит новую), см. ensureSchools.
    if (patch.trashedAt) await DB.reconcile();
    return { ...school };
  },

  archive(schoolId) {
    return this._mark(schoolId, this.canArchive, { archivedAt: new Date().toISOString() }, 'ps.school.err.archive_completed');
  },
  unarchive(schoolId) {
    return this._mark(schoolId, this.canUnarchive, { archivedAt: null }, 'ps.school.err.not_archived');
  },
  trash(schoolId) {
    return this._mark(schoolId, this.canTrash, { trashedAt: new Date().toISOString() }, 'ps.school.err.trash_archived');
  },
  restoreFromTrash(schoolId) {
    return this._mark(schoolId, this.canRestoreFromTrash, { trashedAt: null }, 'ps.school.err.not_trashed');
  },

  canAnonymize(school) { return !!(school && school.archivedAt && !school.trashedAt && !school.anonymizedAt); },

  // Обезличить — только архивную, только вручную (решение Алекса). Необратимо.
  // Снимки выданных писем школы в общем архиве документов удаляются целиком
  // (аудит 09, R4, решение Алекса 28.11.2026) — ДО стирания: письма собраниям
  // без метки школы узнаются по именам пионеров, которых потом уже не будет.
  async anonymize(schoolId) {
    const school = DB.schools().find((s) => s.id === schoolId);
    if (!this.canAnonymize(school)) throw new Error(T('ps.school.err.anonymize_archived'));
    const letters = await this.purgeLetters(schoolId, await this.pioneerIndex(schoolId));
    const result = await DB.anonymizeSchool(schoolId);
    return { ...result, letters };
  },

  // id и имена пионеров школы — для поиска её писем в архиве документов.
  // Имена — только до стирания (withNames = false — повтор после обезличивания).
  async pioneerIndex(schoolId, withNames = true) {
    if (typeof Letters === 'undefined') return { ids: [], names: [] };
    const dump = await DB.exportSchool(schoolId);
    const rows = dump.students || [];
    const sep = DB.SCOPE_SEP;
    return {
      // В копии школы ключи физические (<schoolId>|<id>), в снимках — короткие.
      ids: rows.map((s) => {
        const id = String((s && s.id) || '');
        const at = id.indexOf(sep);
        return at >= 0 ? id.slice(at + sep.length) : id;
      }).filter(Boolean),
      // Формула Students.fullName, но без заглушки «без имени»: она совпала бы
      // с такой же заглушкой в письмах других школ.
      names: withNames ? rows.map((s) => {
        const v = (s && s.values) || {};
        return `${v.lastName || ''} ${v.firstName || ''}`.trim();
      }).filter(Boolean) : []
    };
  },

  // Снимки писем школы в архиве документов: сколько (count) и удалить (purge).
  async countLetters(schoolId, index) {
    if (typeof Letters === 'undefined') return 0;
    return (await Letters.schoolSnapshots(schoolId, index)).length;
  },
  async purgeLetters(schoolId, index) {
    if (typeof Letters === 'undefined') return 0;
    return Letters.purgeSchoolSnapshots(schoolId, index);
  },

  // Повтор при старте: копия хаба могла вернуть снимки уже обезличенных школ.
  // Без имён — только надёжные признаки (id пионеров, метка школы).
  async purgeAnonymizedLetters() {
    let n = 0;
    for (const s of DB.schools().filter((x) => this.isAnonymized(x))) n += await this.purgeLetters(s.id, await this.pioneerIndex(s.id, false));
    return n;
  },

  // Дата окончательного удаления школы из корзины (или null).
  purgeDate(school) {
    if (!this.isTrashed(school)) return null;
    const t = Date.parse(school.trashedAt);
    return Number.isFinite(t) ? new Date(t + this.TRASH_DAYS * 86400000) : null;
  },

  // Удалить навсегда — только из корзины. Вместе со школой удаляются снимки
  // её выданных писем в архиве документов (аудит 09, Ф5, решение Алекса
  // 29.11.2026) — ДО удаления школы: без её пионеров письма уже не узнать.
  // Сбой удаления писем — школа остаётся в корзине (повтор возможен).
  async purge(schoolId) {
    const school = DB.schools().find((s) => s.id === schoolId);
    if (!this.isTrashed(school)) throw new Error(T('ps.school.err.not_trashed'));
    const letters = await this.purgeLetters(schoolId, await this.pioneerIndex(schoolId));
    await DB.purgeSchool(schoolId);
    return { letters };
  },

  // Удалить навсегда всё, что пролежало в корзине TRASH_DAYS, — тем же
  // путём, что и вручную (письма → школа). Возвращает число удалённых школ.
  // Школа, чьи письма удалить не вышло, остаётся до следующего запуска.
  // Вызов — при старте модуля (Ф3).
  async purgeExpired(now = new Date()) {
    const due = this.trashed().filter((s) => {
      const d = this.purgeDate(s);
      return d && d.getTime() <= now.getTime();
    });
    let n = 0;
    for (const s of due) {
      try { await this.purge(s.id); n++; } catch (error) { console.warn('pioneer-school: школа не удалена из корзины', s.id, error); }
    }
    return n;
  }
};

window.Schools = Schools;
