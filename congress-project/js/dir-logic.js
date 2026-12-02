/**
 * Circuit Workspace — congress-project/js/dir-logic.js
 * Чистая логика справочников модуля: счётчики использования, поиск,
 * переименование значения во всех заданиях и его отмена.
 *
 * Без DOM: на вход — состояние (`st`) и настройки (`settings`), на выход —
 * данные. Поэтому переименование проверяется в node без браузера.
 *
 * СРАВНЕНИЕ ЗНАЧЕНИЙ — без учёта регистра и крайних пробелов, ровно как
 * `clean()` в utils.js: «промова» и «Промова» — одно значение справочника,
 * значит и одно значение при подсчёте и замене.
 *
 * ЧТО МЕНЯЕТ rename(): поля заданий всех конгрессов модуля и профили
 * докладчиков (`settings.speakerProfiles`). Архив (модуль «Архив») НЕ
 * меняется: там снимки прошедших конгрессов, переписывать их задним числом
 * нельзя.
 */

/* list — ключ списка в settings; task — поле задания; part — поле участника;
   prof — поле профиля докладчика. */
export const DIR_MODES = {
  groups: { list: "congregations", part: "congregation", prof: "congregation" },
  speakers: { list: "speakers", part: "name", prof: "name" },
  types: { list: "assignmentTypes", task: "type" },
  kinds: { list: "assignmentKinds", task: "kind" },
};

export function normValue(s) {
  return String(s == null ? "" : s).trim().toLowerCase();
}

/* Ключ поиска: без диакритики и регистра. «lodz» находит «Łódź»: ł и đ
   в NFD не раскладываются, их приводим вручную. */
export function foldValue(s) {
  return String(s == null ? "" : s)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[łŁ]/g, "l")
    .replace(/[đĐ]/g, "d")
    .replace(/ß/g, "ss")
    .toLowerCase()
    .trim();
}

export function matchesQuery(value, query) {
  let q = foldValue(query);
  return !q || foldValue(value).indexOf(q) >= 0;
}

/* Все места, где лежит значение: [{o, f}] — объект и имя поля. */
function slots(st, settings, mode) {
  let m = DIR_MODES[mode], out = [];
  ((st && st.congresses) || []).forEach((c) => {
    (c.tasks || []).forEach((t) => {
      if (m.task) out.push({ o: t, f: m.task, task: t, cong: c });
      if (m.part) {
        (t.participants || []).forEach((p) => {
          out.push({ o: p, f: m.part, task: t, cong: c });
        });
      }
    });
  });
  if (m.prof) {
    ((settings && settings.speakerProfiles) || []).forEach((p) => {
      out.push({ o: p, f: m.prof, profile: true });
    });
  }
  return out;
}

/* Map normValue → {value, tasks, congresses}. Задание считается один раз,
   даже если в нём два участника из одного собрания. */
export function usageMap(st, mode) {
  let map = new Map();
  slots(st, null, mode).forEach((s) => {
    let v = String(s.o[s.f] || "").trim();
    if (!v) return;
    let k = normValue(v);
    let u = map.get(k);
    if (!u) {
      u = { value: v, taskSet: new Set(), congSet: new Set() };
      map.set(k, u);
    }
    u.taskSet.add(s.task);
    u.congSet.add(s.cong);
  });
  let res = new Map();
  map.forEach((u, k) => {
    res.set(k, { value: u.value, tasks: u.taskSet.size, congresses: u.congSet.size });
  });
  return res;
}

export function usageOf(st, mode, value) {
  return usageMap(st, mode).get(normValue(value)) || { value: value, tasks: 0, congresses: 0 };
}

/* Снимок списка и изменённых полей; undo() возвращает всё как было. */
function snapshot(settings, key) {
  let list = (settings[key] || []).slice();
  let profiles = (settings.speakerProfiles || []).slice();
  let fields = [];
  return {
    fields: fields,
    undo() {
      for (let i = fields.length - 1; i >= 0; i--) {
        fields[i].o[fields[i].f] = fields[i].v;
      }
      settings[key] = list;
      settings.speakerProfiles = profiles;
    },
  };
}

function dedupe(a) {
  let seen = {};
  return (a || []).map((x) => String(x || "").trim()).filter((x) => {
    let k = x.toLowerCase();
    if (!x || seen[k]) return false;
    seen[k] = 1;
    return true;
  });
}

/**
 * Заменить значение `from` на `to` в списке, заданиях и профилях.
 * Если `to` уже есть — это объединение: в списке остаётся одна запись.
 * Возвращает {tasks, congresses, undo}.
 */
export function renameValue(st, settings, mode, from, to) {
  let m = DIR_MODES[mode], key = m.list;
  let a = normValue(from), b = String(to || "").trim();
  if (!a || !b) return { tasks: 0, congresses: 0, undo() {} };
  let snap = snapshot(settings, key);
  let taskSet = new Set(), congSet = new Set();
  slots(st, settings, mode).forEach((s) => {
    if (normValue(s.o[s.f]) !== a) return;
    snap.fields.push({ o: s.o, f: s.f, v: s.o[s.f] });
    s.o[s.f] = b;
    if (s.task) {
      taskSet.add(s.task);
      congSet.add(s.cong);
    }
  });
  let list = settings[key] || [];
  let had = list.some((x) => normValue(x) === a);
  let next = list.map((x) => (normValue(x) === a ? b : x));
  if (!had) next.push(b);
  settings[key] = dedupe(next);
  if (mode === "speakers") settings.speakerProfiles = mergeProfiles(settings.speakerProfiles || [], snap.fields);
  return { tasks: taskSet.size, congresses: congSet.size, undo: snap.undo };
}

/* После объединения докладчиков два профиля могут получить одно имя.
   Контакты не теряем: пустые поля первого заполняются из второго. */
function mergeProfiles(list, log) {
  let byName = new Map(), out = [];
  list.forEach((p) => {
    let k = normValue(p.name);
    let prev = k && byName.get(k);
    if (!prev) {
      if (k) byName.set(k, p);
      out.push(p);
      return;
    }
    Object.keys(p).forEach((f) => {
      if (!prev[f] && p[f]) {
        log.push({ o: prev, f: f, v: prev[f] });
        prev[f] = p[f];
      }
    });
  });
  return out;
}

/* Убрать значение из списка. Задания не меняются. У докладчика удаляется и
   профиль: иначе renderLists() вернёт имя в список из профилей. */
export function removeValue(settings, mode, value) {
  let m = DIR_MODES[mode], key = m.list, a = normValue(value);
  let snap = snapshot(settings, key);
  settings[key] = (settings[key] || []).filter((x) => normValue(x) !== a);
  if (mode === "speakers") {
    settings.speakerProfiles = (settings.speakerProfiles || []).filter((p) => normValue(p.name) !== a);
  }
  return { undo: snap.undo };
}

export function addValues(settings, mode, values) {
  let key = DIR_MODES[mode].list;
  let snap = snapshot(settings, key);
  settings[key] = dedupe((settings[key] || []).concat(values || []));
  return { undo: snap.undo };
}

export function hasProfile(settings, name) {
  let a = normValue(name);
  return ((settings && settings.speakerProfiles) || []).some((p) => normValue(p.name) === a);
}

/**
 * Строки для показа. shared — значения общего справочника собраний (только
 * для groups). kind: "list" — в списке модуля, "shared" — из общего
 * справочника, "program" — встречается в заданиях, но ни в одном списке нет.
 */
export function buildRows(st, settings, mode, shared) {
  let key = DIR_MODES[mode].list, use = usageMap(st, mode), rows = new Map();
  (settings[key] || []).forEach((v) => {
    let k = normValue(v);
    if (k && !rows.has(k)) rows.set(k, { value: String(v).trim(), kind: "list" });
  });
  (shared || []).forEach((v) => {
    let k = normValue(v);
    if (!k) return;
    let r = rows.get(k);
    if (r) r.shared = true;
    else rows.set(k, { value: String(v).trim(), kind: "shared", shared: true });
  });
  use.forEach((u, k) => {
    if (!rows.has(k)) rows.set(k, { value: u.value, kind: "program" });
  });
  let out = [];
  rows.forEach((r, k) => {
    let u = use.get(k);
    r.tasks = u ? u.tasks : 0;
    r.congresses = u ? u.congresses : 0;
    out.push(r);
  });
  out.sort((x, y) => x.value.localeCompare(y.value, undefined, { sensitivity: "base" }));
  return out;
}
