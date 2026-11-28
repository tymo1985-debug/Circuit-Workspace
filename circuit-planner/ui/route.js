// circuit-planner/ui/route.js
//
// «Маршрут посещений» — R1 (06.10.2026) список, R2 (06.10.2026) карта,
// R3 (06.10.2026) дорожные км/время, R4 (06.10.2026) ручной черновик порядка,
// R5 (06.10.2026) сравнение «Календарь ↔ Черновик», R6 (06.10.2026)
// «Предложить оптимальный порядок», R7 (06.10.2026) «Применить к календарю»,
// R8 (06.10.2026) мобильная раскладка [Список]/[Карта], R9 (08.10.2026)
// полугодия, R10 (20.10.2026) перерывы, остановки и посещения «из дома».
// Календарь не меняется никогда: ТОЛЬКО ПРОСМОТР и черновик сессии. Идея и фазы
// R1–R8 — IDEAS.md. Календарь остаётся первичным; этот экран ничего не
// планирует и не меняет записи: он показывает уже назначенные посещения служебного
// года в календарном порядке и отмечает те, у которых нет координат.
//
// Файл из двух слоёв (как ui/archive-year.js).
//
//  1. `window.CPRoute` — ЧИСТАЯ логика без DOM и без App: собрать строки
//     маршрута из записей календаря. Её гоняет scripts/check-route.mjs.
//  2. Часть `CPParts` — экран `#route`. Единственная точка входа из app.js —
//     `App.ui.routeRender()` в конце `renderAll()`.
//
// ИНВАРИАНТЫ
//  • Запись в КАНОНИЧЕСКИЙ блоб — две функции. applyDraft() (R7) — ЕДИНСТВЕННАЯ,
//    что меняет даты записей: по явному нажатию и window.confirm, после
//    контрольной точки истории (`App.store.checkpointNow('route-apply')`).
//    persistRoute() (R10) — только настройки маршрута (`settings.routeRules`,
//    `settings.routeGaps`) и поле шаблона `event.route`, записи календаря не
//    трогает. Кроме них этот файл пишет лишь черновик R4 в sessionStorage
//    (ключ `cp.route.draft.<год>`, функции draftRead/draftWrite).
//    localStorage/IndexedDB — нет; кэш дорожных отрезков R3 — в ui/route-legs.js.
//  • Данные — `App.data.getServiceYearStats(year).visitEntries`: записи
//    календаря, у которых событие имеет visitType. Координаты — из события
//    (`getEventById` отдаёт копию, слитую со справочником).
//  • Запись без координат НЕ скрывается: она в списке с пометкой.
//  • R2: карта на Leaflet модуля (vendor/leaflet.*, прекэш SW, как ui/map.js).
//    Нумерованные точки и ПРЯМЫЕ линии в календарном порядке; километры —
//    по прямой (haversine), не дорожные (это R3). Тайлы OSM — сеть; офлайн
//    список и сводка работают, на карте — уведомление. Маркеры — divIcon,
//    без PNG. Карта создаётся один раз; перерисовка точек — только при
//    смене данных, «вписать» — только при первом показе и смене года.
//  • R3: дом (профиль хаба: homeLat/homeLng) — точка 0, только если координаты
//    заданы; без них маршрут как в R2. Дом входит и в км по прямой.
//    Дорожные км/время — CPRouteLegs (OSRM): кэш показывается сам, сеть —
//    только по кнопке. Линии на карте остаются прямыми (геометрия дорог не
//    запрашивается). Нет дорожных данных — отрезок по прямой, с пометкой.
//  • R4: «Изменить порядок» → ↑↓ и 🔒 (закрепить на месте) в черновике.
//    Черновик = { on, order: [id записи], locks: [id] } в sessionStorage,
//    живёт до закрытия вкладки, в календарь и блоб НЕ пишется (это R7).
//    Закреплённая строка не двигается, и ↑↓ соседей перепрыгивают её.
//    Записи календаря, которых нет в черновике, дописываются в конец в
//    календарном порядке; исчезнувшие — молча выпадают. Номера, линия на
//    карте и километры идут по порядку черновика, пока он показан.
//  • R5: пока черновик существует — блок сравнения: км по прямой и по
//    дорогам для обоих порядков, разница, сколько посещений перемещено.
//    В режиме черновика на карте под его линией — пунктир календарного
//    порядка. Кнопка «по дорогам» дозапрашивает отрезки обоих порядков
//    одним проходом (общие отрезки — один раз). Ничего нового не пишется.
//  • R6: решение Алекса 06.10.2026 — «Optimized» меняет ТОЛЬКО порядок в
//    занятых слотах: недели и даты календаря не трогаются, посещение
//    переезжает в другой слот. Поэтому в режиме черновика строка показывает
//    даты СЛОТА (calRows[n−1]); собственные даты посещения — второй строкой
//    «в календаре: …», если оно сдвинулось. Закреплённые 🔒 и записи без
//    координат остаются в своих слотах. Цель — сумма км по ПРЯМОЙ от дома
//    (дорожные отрезки есть только для уже запрошенных пар, N² в кэше не
//    бывает). Результат — обычный черновик R4: его можно править руками,
//    сравнивать (R5) и откатить «Вернуть прежний».
//  • R7: решения Алекса 06.10.2026. (1) Применение ПЕРЕНОСИТ ДАТЫ записей:
//    запись остаётся со своим собранием, заметками, формуляром и связью с
//    Журналом (по id записи); меняются только start/end на даты слота,
//    notified60 сбрасывается, как в редакторе календаря. (2) Флажки «S-302
//    отправлен»/«Письмо отправлено» НЕ трогаются — в подтверждении такие
//    посещения перечислены с просьбой отправить заново. (3) Прошедшие
//    посещения (конец раньше сегодня) всегда стоят на месте: в черновике,
//    в оптимизации и при применении. Перед записью — проверка, что даты
//    записей не изменились с момента подтверждения; режим только для
//    чтения / конфликт вкладок — применение запрещено. После применения
//    черновик удаляется: календарь теперь и есть этот порядок. Откат —
//    «История изменений» (контрольная точка снята перед записью).
//  • R8: ≤900px (та же точка, что у карты собраний) вместо «карта над списком»
//    — две вкладки [Список]/[Карта], виден один блок. Выбор вкладки — только
//    в памяти. Карта, созданная в скрытом блоке, не знает своего размера:
//    при первом показе вкладки — invalidateSize и перепривязка к точкам.
//    Шире 900px вкладки скрыты, оба блока видны рядом, как раньше.
//  • R9: решения Алекса 08.10.2026. Экран показывает ОДНО ПОЛУГОДИЕ служебного
//    года (сент–февр / март–авг), режима «весь год» нет. Полугодие — срез
//    `calRows` по дате НАЧАЛА записи; всё ниже по течению (номера 1…N, дом как
//    точка 0, черновик, оптимизация, сравнение, применение, прошедшие записи)
//    работает по этому срезу и отдельно кода не требует. Черновик хранится
//    по ключу «год.полугодие» (sessionStorage, как и раньше). Выбор полугодия —
//    только в памяти. Цвет точек и отрезков — по месяцу (для черновика — по
//    месяцу СЛОТА), стрелки направления — на серединах отрезков, легенда —
//    под картой. Данные, схема и расчёт OSRM не затронуты.
//  • R10: решения Алекса 20.10.2026. Маршрут — не сплошная цепочка: между
//    посещениями бывают отпуск, Free week, конгресс, школа и дни дома.
//    (1) Каждое событие полугодия получает «где я»: посещение (собрание,
//    группа, предгруппа — одинаково) ближе 12 км — «из дома» (поездка
//    туда-обратно, ОДНА на посещение), дальше 60 км — в разъезде, между — по
//    дороге ≤ 30 мин, без дорожных данных — «❓» с кнопками ответа (ответ
//    пишется в шаблон). Событие без адреса (Urlaub, Free week) — дома; с
//    адресом в Праге — дома; вне — остановка маршрута ◆.
//    (2) Перерыв между точками «в разъезде»: ручной выбор (📌) → шаблон
//    предыдущей точки «после: домой / сразу дальше» → событие «дома» в
//    перерыве → «остаюсь, где был» → ≤ 2 свободных дней — напрямую → бюджет:
//    через дом, если крюк ≤ свободные дни × 1 ч. Крюк в 50–150 % бюджета —
//    «❓ спорный случай». Ручной выбор хранится по ПЕРИОДУ перерыва
//    («ГГГГ-ММ-ДД..ГГГГ-ММ-ДД» в settings.routeGaps): оптимизация и применение
//    переставляют посещения по слотам, а даты слотов неизменны. Неактуальные
//    решения не удаляются молча — только кнопкой в «Правилах маршрута».
//    (3) Пороги — `settings.routeRules` (правится на экране), шаблон события —
//    `event.route = { base, after }` (редактор события). Приоритет: ручной
//    выбор на перерыве → шаблон → правила. Дом берётся через home() — одна
//    точка смены, если дом станет зависеть от даты (смена района).
//    (4) Оптимизация (R6) считает км ПЛАНА: цепочка с возвратами домой и
//    поездки «из дома»; посещения «из дома» стоят на своих местах.
(function (root) {
  'use strict';

  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

  /**
   * entries — записи календаря; getEvent(id) → событие | null.
   * Возвращает строки в календарном порядке (start, end, id) с номерами 1…N.
   * Запись с невалидной датой начала пропускается — её нечем упорядочить.
   * range ({from,to}, R9) — только записи, чей start в [from, to).
   */
  function collect(entries, getEvent, range) {
    const rows = [];
    (Array.isArray(entries) ? entries : []).forEach((entry) => {
      if (!entry || typeof entry !== 'object' || !ISO.test(String(entry.start || ''))) return;
      if (range && !inRange(entry.start, range)) return;
      const ev = (typeof getEvent === 'function' ? getEvent(entry.eventId) : null) || {};
      rows.push({
        id: String(entry.id || ''),
        eventId: String(entry.eventId || ''),
        name: String(ev.name || entry.title || ''),
        visitType: String(ev.visitType || ''),
        start: entry.start,
        end: ISO.test(String(entry.end || '')) ? entry.end : entry.start,
        sent302: !!(entry.flags && entry.flags.f302),
        sentLetter: !!(entry.flags && entry.flags.letter),
        hasCoords: isNum(ev.lat) && isNum(ev.lng),
        lat: isNum(ev.lat) ? ev.lat : null,
        lng: isNum(ev.lng) ? ev.lng : null,
        route: normRoute(ev.route),
      });
    });
    rows.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1
      : a.end < b.end ? -1 : a.end > b.end ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    rows.forEach((row, i) => { row.n = i + 1; });
    return rows;
  }

  /* R9: полугодия. Месяц начала служебного года — из общего слоя
     (CWServiceYear.START_MONTH), второго определения здесь нет. */
  function startMonth() {
    const s = root.CWServiceYear && root.CWServiceYear.START_MONTH;
    return Number.isInteger(s) ? s : 8;
  }
  function isoMonth(y, m0) {
    return (y + Math.floor(m0 / 12)) + '-' + String(((m0 % 12) + 12) % 12 + 1).padStart(2, '0') + '-01';
  }
  /** { from, to } — ISO-даты, to не входит. half: 1 (сент–февр) | 2 (март–авг). */
  function halfBounds(year, half) {
    const base = startMonth() + (half === 2 ? 6 : 0);
    return { from: isoMonth(year, base), to: isoMonth(year, base + 6) };
  }
  /** Шесть месяцев полугодия: [{ y, m }] (m — 0…11). */
  function halfMonths(year, half) {
    const base = startMonth() + (half === 2 ? 6 : 0);
    return [0, 1, 2, 3, 4, 5].map((i) => ({ y: year + Math.floor((base + i) / 12), m: (base + i) % 12 }));
  }
  /** Служебный год и полугодие, к которым относится ISO-дата. */
  function halfOf(iso) {
    const y = Number(String(iso).slice(0, 4)), m = Number(String(iso).slice(5, 7)) - 1, sm = startMonth();
    return { year: m >= sm ? y : y - 1, half: (m - sm + 12) % 12 < 6 ? 1 : 2 };
  }
  /** Номер месяца ISO-даты внутри полугодия, 0…5 (для цвета). */
  function monthSlot(iso) {
    return ((Number(String(iso).slice(5, 7)) - 1 - startMonth() + 12) % 12) % 6;
  }
  function inRange(iso, range) { return !range || (iso >= range.from && iso < range.to); }

  function summarize(rows) {
    const missing = rows.filter((r) => !r.hasCoords).length;
    return { count: rows.length, missing, withCoords: rows.length - missing };
  }

  /**
   * Длина по прямой между соседними точками С КООРДИНАТАМИ (записи без
   * координат пропускаются, линия идёт к следующей известной точке).
   * dist(lat1,lng1,lat2,lng2) → км. Возвращает { km, legs }.
   */
  function pathLength(rows, dist) {
    const pts = (rows || []).filter((r) => r && r.hasCoords);
    let km = 0;
    for (let i = 1; i < pts.length; i++) km += dist(pts[i - 1].lat, pts[i - 1].lng, pts[i].lat, pts[i].lng);
    return { km, legs: Math.max(0, pts.length - 1) };
  }

  /**
   * Точки маршрута: дом (если задан числами) как точка 0, затем строки с
   * координатами в календарном порядке.
   */
  function points(rows, home) {
    const pts = (rows || []).filter((r) => r && r.hasCoords);
    return home && isNum(home.lat) && isNum(home.lng)
      ? [{ id: '', n: 0, home: true, hasCoords: true, lat: home.lat, lng: home.lng, name: String(home.name || '') }].concat(pts)
      : pts;
  }

  /**
   * R4: строки в порядке черновика. order — id записей; неизвестные id
   * отбрасываются, строки вне order дописываются в конец в календарном
   * порядке. Номера n пересчитываются; входные объекты не меняются.
   */
  function applyOrder(rows, order) {
    const byId = new Map((rows || []).map((r) => [r.id, r]));
    const seen = new Set();
    const out = [];
    (Array.isArray(order) ? order : []).forEach((id) => {
      const r = byId.get(id);
      if (r && !seen.has(id)) { seen.add(id); out.push(r); }
    });
    (rows || []).forEach((r) => { if (!seen.has(r.id)) { seen.add(r.id); out.push(r); } });
    return out.map((r, i) => Object.assign({}, r, { n: i + 1 }));
  }

  /**
   * R4: сдвинуть id на шаг dir (−1 вверх, +1 вниз) — обмен с ближайшей
   * НЕзакреплённой строкой; закреплённые остаются на своих местах.
   * Закреплённую саму не двигаем. Нечего менять → тот же порядок (копия).
   */
  function move(order, locks, id, dir) {
    const lk = new Set(locks || []);
    const a = (order || []).slice();
    const i = a.indexOf(id);
    if (i < 0 || lk.has(id) || (dir !== 1 && dir !== -1)) return a;
    let j = i + dir;
    while (j >= 0 && j < a.length && lk.has(a[j])) j += dir;
    if (j < 0 || j >= a.length) return a;
    a[i] = a[j]; a[j] = id;
    return a;
  }

  /** R5: сколько строк черновика стоит не на своей календарной позиции. */
  function moved(calRows, draftRows) {
    const pos = new Map((calRows || []).map((r, i) => [r.id, i]));
    return (draftRows || []).reduce((n, r, i) => n + (pos.has(r.id) && pos.get(r.id) !== i ? 1 : 0), 0);
  }

  /**
   * R6: предложить порядок с минимальной суммой км по прямой.
   * rows — строки В ТЕКУЩЕМ порядке (id, lat, lng, hasCoords); locks — id
   * закреплённых; home — {lat,lng} | null; dist(a,b) → км по точкам {lat,lng}.
   * Свободные = не закреплены И с координатами; остальные стоят в своих
   * слотах. Переставляются только свободные между свободными слотами.
   * costFn (R10, необязательно) — цена порядка; иначе сумма от дома по цепочке.
   * Детерминированно: два старта (текущий порядок и жадный «ближайший
   * сосед») + локальный поиск (обмен, разворот отрезка, перенос одного).
   * → { order: [id], before, after, changed } (км, сумма от дома по строкам с
   * координатами в порядке слотов).
   */
  function optimize(rows, locks, home, dist, costFn) {
    const list = Array.isArray(rows) ? rows : [];
    const lk = new Set(locks || []);
    const isFree = (r) => r.hasCoords && !lk.has(r.id);
    const slots = [];
    list.forEach((r, i) => { if (isFree(r)) slots.push(i); });
    const ids0 = list.map((r) => r.id);
    const hasHome = home && isNum(home.lat) && isNum(home.lng);
    // R10: costFn(seq) — цена полного порядка по слотам (план с перерывами);
    // без него — прежняя цепочка от дома (R6).
    const cost = typeof costFn === 'function' ? costFn : (seq) => {
      let km = 0, prev = hasHome ? home : null;
      for (const r of seq) { if (!r.hasCoords) continue; if (prev) km += dist(prev, r); prev = r; }
      return km;
    };
    const build = (free) => { const out = list.slice(); slots.forEach((si, k) => { out[si] = free[k]; }); return out; };
    const before = cost(list);
    if (slots.length < 2) return { order: ids0, before, after: before, changed: false };

    const start = slots.map((si) => list[si]);
    // Жадный старт: идём по слотам, в свободный ставим ближайшего к предыдущей точке.
    const greedy = (() => {
      const pool = start.slice(), free = [];
      let prev = hasHome ? home : null;
      list.forEach((r, i) => {
        if (slots.includes(i)) {
          let bi = 0;
          if (prev) { let bd = Infinity; pool.forEach((c, j) => { const d = dist(prev, c); if (d < bd - 1e-12) { bd = d; bi = j; } }); }
          const pick = pool.splice(bi, 1)[0]; free.push(pick); prev = pick;
        } else if (r.hasCoords) prev = r;
      });
      return free;
    })();

    const improve = (free0) => {
      let free = free0.slice(), best = cost(build(free));
      for (let pass = 0; pass < 60; pass++) {
        let improved = false;
        const tryFree = (cand) => { const c = cost(build(cand)); if (c < best - 1e-9) { best = c; free = cand; improved = true; return true; } return false; };
        const n = free.length;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const sw = free.slice(); sw[i] = free[j]; sw[j] = free[i]; tryFree(sw);
          const rv = free.slice(0, i).concat(free.slice(i, j + 1).reverse(), free.slice(j + 1)); tryFree(rv);
        }
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const mv = free.slice(); const [x] = mv.splice(i, 1); mv.splice(j, 0, x); tryFree(mv);
        }
        if (!improved) break;
      }
      return { free, cost: best };
    };

    const a = improve(start), b = improve(greedy);
    const win = b.cost < a.cost - 1e-9 ? b : a;
    if (!(win.cost < before - 1e-9)) return { order: ids0, before, after: before, changed: false };
    const order = build(win.free).map((r) => r.id);
    return { order, before, after: win.cost, changed: order.join('\u0001') !== ids0.join('\u0001') };
  }

  /**
   * R7: прошедшие строки — на своих календарных местах. order — полный
   * порядок id (после applyOrder); past — id прошедших. Остальные заполняют
   * свободные места в порядке order.
   */
  function pinPast(order, calRows, past) {
    const ps = new Set(past || []);
    if (!ps.size) return (order || []).slice();
    const res = (calRows || []).map((r) => (ps.has(r.id) ? r.id : null));
    const rest = (order || []).filter((id) => !ps.has(id));
    let k = 0;
    for (let i = 0; i < res.length; i++) if (res[i] === null) res[i] = rest[k++];
    return res.filter((id) => id != null);
  }

  /**
   * R7: что изменит применение. Слот i = даты calRows[i]; строка draftRows[i]
   * переезжает в него. → [{ id, name, from:{start,end}, to:{start,end},
   * sent302, sentLetter }] только для строк, чьи даты реально меняются.
   */
  function applyPlan(calRows, draftRows) {
    const out = [];
    (draftRows || []).forEach((row, i) => {
      const slot = (calRows || [])[i];
      if (!slot || (slot.start === row.start && slot.end === row.end)) return;
      out.push({ id: row.id, name: row.name, from: { start: row.start, end: row.end }, to: { start: slot.start, end: slot.end }, sent302: !!row.sent302, sentLetter: !!row.sentLetter });
    });
    return out;
  }

  /* ═══════ R10 (20.10.2026): перерывы, остановки, посещения «из дома» ═══════
     Чистая логика: ни DOM, ни App, ни хранилища. Решения — шапка файла, R10. */

  /** Правила по умолчанию; `settings.routeRules` их перекрывает. */
  const RULES = Object.freeze({ homeKm: 12, awayKm: 60, homeMin: 30, gapDays: 2, hoursPerDay: 1 });
  const RULE_MAX = Object.freeze({ homeKm: 200, awayKm: 2000, homeMin: 600, gapDays: 60, hoursPerDay: 24 });
  const BASES = ['auto', 'home', 'away', 'stay', 'ignore'];
  const AFTERS = ['auto', 'home', 'onward'];
  const GAP_KEY = /^\d{4}-\d{2}-\d{2}\.\.\d{4}-\d{2}-\d{2}$/;
  /** Оценка времени без дорожных данных: дорога ≈ прямая × 1,25 при 80 км/ч. */
  const EST_MIN_PER_KM = 1.25 / 80 * 60;
  /** «Спорно» — крюк в пределах 50–150 % бюджета: решение за Алексом. */
  const ASK_LOW = 0.5, ASK_HIGH = 1.5;

  const hasHome = (h) => !!h && isNum(h.lat) && isNum(h.lng);
  const dayNum = (iso) => { const p = String(iso).split('-').map(Number); return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); };
  const shiftIso = (iso, k) => new Date((dayNum(iso) + k) * 86400000).toISOString().slice(0, 10);

  /** Правила маршрута: числа ≥ 0 с потолком, иначе — значение по умолчанию. */
  function normRules(v) {
    const src = v && typeof v === 'object' ? v : {};
    const out = {};
    Object.keys(RULES).forEach((k) => {
      const n = src[k] === '' || src[k] == null ? NaN : Number(src[k]);
      out[k] = Number.isFinite(n) && n >= 0 ? Math.min(n, RULE_MAX[k]) : RULES[k];
    });
    out.gapDays = Math.round(out.gapDays);
    if (out.awayKm < out.homeKm) out.awayKm = out.homeKm;
    return out;
  }

  /**
   * Поле шаблона события `route` = { base, after } (+ будущие ключи сохраняются).
   * base: auto | home | away | stay | ignore; after: auto | home | onward.
   * Всё «авто» и ничего больше → null (поле не хранится).
   */
  function normRoute(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
    const out = Object.assign({}, v);
    out.base = BASES.includes(v.base) ? v.base : 'auto';
    out.after = AFTERS.includes(v.after) ? v.after : 'auto';
    const more = Object.keys(out).some((k) => k !== 'base' && k !== 'after');
    return out.base === 'auto' && out.after === 'auto' && !more ? null : out;
  }

  /** Ручные решения по перерывам: «ГГГГ-ММ-ДД..ГГГГ-ММ-ДД» → home | stay. */
  function normGaps(v) {
    const out = {};
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.keys(v).forEach((k) => { if (GAP_KEY.test(k) && (v[k] === 'home' || v[k] === 'stay')) out[k] = v[k]; });
    }
    return out;
  }

  /**
   * Не-визитные события календаря (отпуск, Free week, конгресс…) → строки.
   * list — [{ id, eventId, name, start, end, lat, lng, route }]. Невалидная
   * дата — мимо; то же событие с теми же датами (запись + неделя) — один раз.
   */
  function extrasRows(list) {
    const seen = new Set();
    const out = [];
    (Array.isArray(list) ? list : []).forEach((x) => {
      if (!x || typeof x !== 'object' || !ISO.test(String(x.start || ''))) return;
      const end = ISO.test(String(x.end || '')) && x.end >= x.start ? x.end : x.start;
      const sig = [x.eventId || x.id, x.start, end].join('|');
      if (seen.has(sig)) return;
      seen.add(sig);
      out.push({
        id: String(x.id || sig), eventId: String(x.eventId || ''), name: String(x.name || ''), visitType: '',
        start: x.start, end,
        hasCoords: isNum(x.lat) && isNum(x.lng), lat: isNum(x.lat) ? x.lat : null, lng: isNum(x.lng) ? x.lng : null,
        route: normRoute(x.route),
      });
    });
    out.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : a.end < b.end ? -1 : a.end > b.end ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    return out;
  }

  /**
   * Где я во время события. → { mode, how, km?, min? }
   *  mode: home (дома; посещение — поездка из дома) | away (точка маршрута) |
   *        stay (остаюсь, где был) | ignore | off (нет координат — линия мимо).
   *  how:  manual (шаблон) | km | road | ask (нужна дорога или ответ) | noaddr | nohome.
   * Посещение: ≤ homeKm — из дома; ≥ awayKm — в разъезде; между — по дороге
   * (≤ homeMin мин — из дома), без дорожных данных — «ask», считается в разъезде.
   * Событие без адреса — дома; с адресом — по тем же порогам.
   */
  function classify(item, home, rules, dist, roadMin) {
    const r = item && item.route;
    const base = r && BASES.includes(r.base) ? r.base : 'auto';
    if (!item.visitType) {
      if (base === 'ignore') return { mode: 'ignore', how: 'manual' };
      if (base === 'stay') return { mode: 'stay', how: 'manual' };
      if (base === 'home') return { mode: 'home', how: 'manual' };
      if (!item.hasCoords) return base === 'away' ? { mode: 'off', how: 'noaddr' } : { mode: 'home', how: 'noaddr' };
    } else {
      if (base === 'home') return { mode: 'home', how: 'manual' };
      if (!item.hasCoords) return { mode: 'off', how: 'noaddr' };
    }
    if (base === 'away') return { mode: 'away', how: 'manual' };
    if (!hasHome(home)) return { mode: 'away', how: 'nohome' };
    const km = dist(home, item);
    if (km <= rules.homeKm) return { mode: 'home', how: 'km', km };
    if (km >= rules.awayKm) return { mode: 'away', how: 'km', km };
    const min = roadMin ? roadMin(home, item) : null;
    if (isNum(min)) return { mode: min <= rules.homeMin ? 'home' : 'away', how: 'road', km, min };
    return { mode: 'away', how: 'ask', km };
  }

  /**
   * План полугодия: где я в каждый момент и как еду.
   * opts = { slots: [{start,end}], visits: [строка] (visits[i] стоит в slots[i]),
   *   extras: extrasRows(…), home, rules, gaps: {ключ → home|stay},
   *   dist(a,b) → км, roadMin(a,b) → мин | null }.
   * Перерыв между соседними точками «в разъезде» P → Q решается так:
   *   ручной выбор → шаблон P (`after`) → событие «дома» в перерыве → событие
   *   «остаюсь» → свободных дней ≤ gapDays (напрямую) → бюджет: через дом, если
   *   крюк (P→дом + дом→Q − P→Q) ≤ свободные дни × hoursPerDay.
   * → { rules, home, items, away, gaps, path, trips, tail }:
   *   path — точки цепочки (дом повторяется на каждом возврате, tag 'gap:i');
   *   trips — [дом, посещение, дом] для посещений «из дома»;
   *   tail — после последней точки есть «домашнее» событие → возврат домой.
   */
  function plan(opts) {
    const o = opts || {};
    const rules = normRules(o.rules);
    const home = hasHome(o.home) ? o.home : null;
    const dist = typeof o.dist === 'function' ? o.dist : () => 0;
    const roadMin = typeof o.roadMin === 'function' ? o.roadMin : null;
    const choices = o.gaps && typeof o.gaps === 'object' ? o.gaps : {};
    const slots = Array.isArray(o.slots) ? o.slots : [];
    const items = [];
    let idx = 0;
    (Array.isArray(o.visits) ? o.visits : []).forEach((v, i) => {
      if (!v) return;
      const sl = slots[i] && ISO.test(String(slots[i].start || '')) ? slots[i] : v;
      if (!ISO.test(String(sl.start || ''))) return;
      const cls = classify(v, home, rules, dist, roadMin);
      items.push({ kind: 'visit', id: v.id, row: v, start: sl.start, end: sl.end || sl.start, mode: cls.mode, cls, idx: idx++ });
    });
    (Array.isArray(o.extras) ? o.extras : []).forEach((x) => {
      if (!x) return;
      const cls = classify(x, home, rules, dist, roadMin);
      if (cls.mode === 'ignore') return;
      items.push({ kind: 'stop', id: x.id, row: x, start: x.start, end: x.end || x.start, mode: cls.mode, cls, idx: idx++ });
    });
    items.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : a.end < b.end ? -1 : a.end > b.end ? 1 : a.idx - b.idx));
    const away = items.filter((it) => it.mode === 'away');

    const tm = (a, b, flag) => {
      const m = roadMin ? roadMin(a, b) : null;
      if (isNum(m)) return m;
      flag.approx = true;
      return dist(a, b) * EST_MIN_PER_KM;
    };
    const gaps = [];
    for (let i = 1; i < away.length; i++) {
      const P = away[i - 1], Q = away[i];
      const from = shiftIso(P.end, 1), to = shiftIso(Q.start, -1);
      const key = from <= to ? `${from}..${to}` : '';
      const between = items.filter((it) => it !== P && it !== Q && it.mode !== 'away' && it.end > P.end && it.start < Q.start);
      const busy = new Set();
      between.forEach((it) => {
        if (it.kind !== 'visit' || it.mode !== 'off') return;
        for (let d = Math.max(dayNum(it.start), dayNum(from)); d <= Math.min(dayNum(it.end), dayNum(to)); d++) busy.add(d);
      });
      const free = Math.max(0, dayNum(Q.start) - dayNum(P.end) - 1 - busy.size);
      const homeIn = between.filter((it) => it.mode === 'home');
      const stayIn = between.filter((it) => it.mode === 'stay');
      const g = {
        key, from, to, free, prevId: P.id, nextId: Q.id,
        between: homeIn.concat(stayIn).map((it) => ({ id: it.id, name: it.row.name, kind: it.kind, mode: it.mode })),
        extraMin: null, budgetMin: null, approx: false, ask: false, template: '',
      };
      const after = P.row.route && P.row.route.after;
      let auto, why;
      if (!home) { auto = 'stay'; why = 'nohome'; }
      else if (after === 'home' || after === 'onward') { auto = after === 'home' ? 'home' : 'stay'; why = 'template'; g.template = P.row.name; }
      else if (homeIn.length) { auto = 'home'; why = 'event'; }
      else if (stayIn.length) { auto = 'stay'; why = 'event'; }
      else if (free <= rules.gapDays) { auto = 'stay'; why = 'short'; }
      else {
        const f = { approx: false };
        g.extraMin = tm(P.row, home, f) + tm(home, Q.row, f) - tm(P.row, Q.row, f);
        g.budgetMin = free * rules.hoursPerDay * 60;
        g.approx = f.approx;
        auto = g.extraMin <= g.budgetMin ? 'home' : 'stay';
        why = 'budget';
        g.ask = g.budgetMin > 0 && g.extraMin >= g.budgetMin * ASK_LOW && g.extraMin <= g.budgetMin * ASK_HIGH;
      }
      const manual = home && key && (choices[key] === 'home' || choices[key] === 'stay') ? choices[key] : '';
      g.auto = auto; g.why = why; g.manual = manual;
      g.decision = manual || auto;
      if (manual) g.ask = false;
      g.show = why !== 'nohome' && (free > rules.gapDays || homeIn.length > 0 || stayIn.length > 0 || !!manual || g.decision === 'home');
      gaps.push(g);
    }

    const homePt = (tag) => ({ id: '', n: 0, home: true, hasCoords: true, lat: home.lat, lng: home.lng, name: String(home.name || ''), tag });
    const ptOf = (it) => Object.assign({}, it.row, { kind: it.kind, start: it.start, end: it.end });
    const path = [];
    if (home) path.push(homePt('start'));
    away.forEach((it, i) => {
      if (i > 0 && gaps[i - 1].decision === 'home') path.push(homePt('gap:' + (i - 1)));
      path.push(ptOf(it));
    });
    const last = away[away.length - 1];
    const tail = !!(home && last && items.some((it) => it.mode === 'home' && it.end > last.end));
    if (tail) path.push(homePt('end'));
    const trips = [];
    if (home) {
      items.forEach((it) => {
        if (it.kind === 'visit' && it.mode === 'home' && it.row.hasCoords) trips.push([homePt('trip'), ptOf(it), homePt('trip')]);
      });
    }
    return { rules, home, items, away, gaps, path, trips, tail };
  }

  /** Км плана по прямой: цепочка с возвратами домой + поездки «из дома». dist(a,b) — по точкам. */
  function planKm(p, dist) {
    const seq = (pts) => { let km = 0; for (let i = 1; i < pts.length; i++) km += dist(pts[i - 1], pts[i]); return km; };
    return (p.path.length > 1 ? seq(p.path) : 0) + p.trips.reduce((s, tr) => s + seq(tr), 0);
  }

  /**
   * Порядки точек для дорожных данных: цепочка, поездки «из дома», спорные
   * «из дома?» (дом → точка) и сравнение «через дом / напрямую» для перерывов,
   * решаемых бюджетом.
   */
  function planLists(p) {
    const lists = [];
    if (p.path.length > 1) lists.push(p.path);
    p.trips.forEach((tr) => lists.push(tr));
    if (p.home) {
      const hp = { id: '', home: true, hasCoords: true, lat: p.home.lat, lng: p.home.lng };
      p.items.forEach((it) => { if (it.cls.how === 'ask') lists.push([hp, it.row]); });
      const byId = new Map(p.away.map((it) => [it.id, it.row]));
      p.gaps.forEach((g) => {
        if (g.why !== 'budget') return;
        const P = byId.get(g.prevId), Q = byId.get(g.nextId);
        lists.push([P, hp, Q], [P, Q]);
      });
    }
    return lists;
  }

  root.CPRoute = { collect, halfBounds, halfMonths, halfOf, monthSlot, inRange, summarize, pathLength, points, applyOrder, move, moved, optimize, pinPast, applyPlan,
    RULES, normRules, normRoute, normGaps, extrasRows, classify, plan, planKm, planLists };

  /* ═══════════════════════ Интерфейс ═══════════════════════ */

  (root.CPParts = root.CPParts || []).push(function (App) {
    const t = (k, v) => App.utils.t(k, v || {});
    const esc = (s) => App.utils.escapeHtml(s);
    const $ = (id) => document.getElementById(id);
    let bound = false;
    let year = null;           // выбранный служебный год; только в памяти вкладки
    let rows = [];
    let selectedId = null;     // подсветка строки/точки; только в памяти
    let half = null;           // R9: 1 (сент–февр) | 2 (март–авг); только в памяти вкладки
    let halfCounts = [0, 0];   // R9: посещений в каждом полугодии выбранного года
    let map = null, pinsLayer = null, lineLayer = null, arrowLayer = null, tileLayer = null;
    let legSegs = [];          // R9: отрезки текущей линии для стрелок направления
    let drawnSig = '', fittedYear = null, tileError = false, leafletPromise = null;
    let fitPts = [], fitBtn = null; // «Весь район»: точки общего вида и кнопка на карте
    let pts = [];              // точки маршрута (дом + строки с координатами)
    const legMemo = new Map(); // кэш дорожных отрезков в памяти вкладки
    let legByRow = new Map();  // id строки → отрезок, ведущий в неё
    let roadState = '';        // '' | 'busy' | 'offline' | 'failed'
    let roadProgress = [0, 0], loadedSig = '';
    const Legs = () => root.CPRouteLegs;
    let calRows = [];          // строки в календарном порядке
    let calPts = [], draftPts = null; // R5: точки обоих порядков (draftPts — если черновик есть)
    let draft = null, draftScope = null; // R4: { on, order, locks } | null
    let focusAfter = null;     // [id, селектор] — вернуть фокус после перерисовки
    let optNote = '', optUndo = null; // R6: итог последнего предложения; откат (только в памяти)
    let mobileView = 'list';   // R8: 'list' | 'map' (≤900px); только в памяти
    let resizeBound = false;
    let pastIds = new Set();   // R7: прошедшие записи — всегда на месте
    let extras = [];           // R10: не-визитные события полугодия (extrasRows)
    let calPlan = null, draftPlan = null, curPlan = null; // R10: планы обоих порядков и показанный
    let gapLegs = new Map(), tripLegs = new Map(), endLeg = null; // R10: отрезок «→ дом» перерыва, поездки «из дома», возврат в конце
    const effLocks = () => (draft ? draft.locks : []).concat(Array.from(pastIds).filter((id) => !(draft && draft.locks.includes(id))));

    // R9: цвета месяцев полугодия (6 шт.), легенда — под картой. Дом — зелёный отдельно.
    const MONTH_COLORS = ['#1f5fbf', '#d55e00', '#7b3fa0', '#b07d00', '#c2185b', '#546e7a'];
    const scope = () => year + '.' + half;
    // R4: черновик — ЕДИНСТВЕННАЯ запись экрана, только sessionStorage.
    // R9: ключ — «год.полугодие» (черновик живёт на срезе полугодия).
    const draftKey = (y) => 'cp.route.draft.' + y;
    function draftRead(y) {
      try {
        const v = JSON.parse(root.sessionStorage.getItem(draftKey(y)) || 'null');
        if (!v || !Array.isArray(v.order)) return null;
        return { on: !!v.on, order: v.order.map(String), locks: Array.isArray(v.locks) ? v.locks.map(String) : [] };
      } catch (_) { return null; }
    }
    function draftWrite(y, d) {
      try {
        if (d) root.sessionStorage.setItem(draftKey(y), JSON.stringify({ on: d.on, order: d.order, locks: d.locks }));
        else root.sessionStorage.removeItem(draftKey(y));
      } catch (_) { /* приватный режим и т. п.: черновик живёт только в памяти */ }
    }

    const currentYear = () => App.utils.getServiceYearForDate(new Date());
    const yearsList = () => {
      const set = new Set(Object.keys(App.state.app.serviceYears || {}).map(Number).filter(Number.isInteger));
      set.add(currentYear());
      return Array.from(set).sort((a, b) => b - a);
    };

    function loadLeaflet() {
      if (window.L) return Promise.resolve(window.L);
      if (leafletPromise) return leafletPromise;
      leafletPromise = new Promise((resolve, reject) => {
        if (!$('cpLeafletCss')) {
          const link = document.createElement('link');
          link.id = 'cpLeafletCss'; link.rel = 'stylesheet'; link.href = './vendor/leaflet.css';
          document.head.appendChild(link);
        }
        const existing = document.querySelector('script[src="./vendor/leaflet.js"]');
        const script = existing || document.createElement('script');
        script.addEventListener('load', () => (window.L ? resolve(window.L) : reject(new Error('leaflet'))));
        script.addEventListener('error', () => { leafletPromise = null; reject(new Error('leaflet load failed')); });
        if (!existing) { script.src = './vendor/leaflet.js'; document.head.appendChild(script); }
      });
      return leafletPromise;
    }

    function range(row) {
      const d = (iso) => App.utils.prettyDate(App.utils.parseLocalDate(iso));
      return row.end && row.end !== row.start ? `${d(row.start)} – ${d(row.end)}` : d(row.start);
    }

    function fmtKm(km) { return Math.round(km).toLocaleString(App.utils.lang()); }
    function fmtDur(min) {
      const total = Math.round(min);
      const h = Math.floor(total / 60), m = total % 60;
      return h ? t('route_dur', { h, m }) : t('route_dur_min', { m });
    }
    function legText(leg) {
      if (!leg) return '';
      return '↳ ' + (leg.road ? t('route_leg_road', { km: fmtKm(leg.km), time: fmtDur(leg.min) }) : t('route_leg_straight', { km: fmtKm(leg.km) }));
    }

    function homeRowHtml(home) {
      return `<div class="route-row route-row-home"><div class="route-pick route-pick-static">`
        + `<span class="route-n route-n-home" aria-hidden="true">⌂</span><span class="route-main"><span class="route-name">${esc(t('route_home'))}</span>`
        + (home.name ? `<span class="small">${esc(home.name)}</span>` : '') + `</span></div></div>`;
    }

    // R6: в режиме черновика строка показывает даты СЛОТА (позиция n), а не свои.
    function slotOf(row) {
      if (!(draft && draft.on)) return row;
      const slot = calRows[row.n - 1];
      return slot && slot.id !== row.id ? slot : row;
    }

    // R9: цвет — по месяцу даты слота (в черновике слот ≠ собственная дата).
    const colorOf = (row) => MONTH_COLORS[monthSlot(slotOf(row).start)];
    const monthName = (mo) => new Date(mo.y, mo.m, 1).toLocaleDateString(App.utils.lang(), { month: 'short' });
    const monthYear = (mo) => `${monthName(mo)} ${mo.y}`;

    function rowHtml(row) {
      const badge = row.hasCoords
        ? `<span class="route-n" style="background:${colorOf(row)}">${row.n}</span>`
        : `<span class="route-n route-n-off" aria-hidden="true">–</span>`;
      const typeLabel = row.visitType ? App.utils.visitTypeLabel(row.visitType) : '';
      const leg = legByRow.get(row.id);
      const cls = modeOf(row.id);
      let note = row.hasCoords
        ? (leg ? `<span class="small route-leg${leg.road ? '' : ' is-straight'}">${esc(legText(leg))}</span>` : '')
        : `<span class="small route-warn">${esc(t('route_no_coords'))}</span>`;
      // R10: посещение «из дома» — поездка туда-обратно вместо отрезка цепочки.
      if (cls && cls.mode === 'home' && row.hasCoords && curPlan && curPlan.home) {
        const tl = tripLegs.get(row.id);
        const km = tl ? tl.km : distP(curPlan.home, row) * 2;
        const txt = tl && tl.road ? t('route_leg_road', { km: fmtKm(km), time: fmtDur(tl.min) }) : t('route_leg_straight', { km: fmtKm(km) });
        note = `<span class="small route-leg route-from-home${tl && tl.road ? '' : ' is-straight'}">${esc(t('route_from_home', { leg: txt }))}</span>`;
      }
      if (cls && cls.how === 'ask') note += askHtml(row);
      const id = App.utils.escapeAttr(row.id);
      return `<div class="route-row${row.id === selectedId ? ' is-selected' : ''}" data-route-row="${id}">`
        + `<button type="button" class="route-pick md-state-layer" data-route-pick="${id}" aria-pressed="${row.id === selectedId}">`
        + `${badge}<span class="route-main"><span class="route-name">${esc(row.name)}</span>`
        + `<span class="small">${esc([typeLabel, range(slotOf(row))].filter(Boolean).join(' · '))}</span>`
        + (slotOf(row) !== row ? `<span class="small route-was">${esc(t('route_was', { range: range(row) }))}</span>` : '')
        + `${note}</span></button>`
        + (draft && draft.on ? draftCtl(row) : `<button type="button" class="route-cal md-btn md-btn-outlined md-state-layer" data-route-entry="${id}" title="${esc(t('route_open'))}" aria-label="${esc(t('route_open'))}: ${esc(row.name)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/></svg></button>`)
        + `</div>`;
    }

    function draftCtl(row) {
      const id = App.utils.escapeAttr(row.id);
      const order = rows.map((r) => r.id);
      const past = pastIds.has(row.id);
      const locked = past || draft.locks.includes(row.id);
      const locks = effLocks();
      const can = (dir) => move(order, locks, row.id, dir).join('\u0001') !== order.join('\u0001');
      const b = (dir, sym, key) => `<button type="button" class="route-mv md-btn md-btn-outlined md-state-layer" data-route-move="${dir}" data-id="${id}"${can(dir) ? '' : ' disabled'} title="${esc(t(key))}" aria-label="${esc(t(key))}: ${esc(row.name)}">${sym}</button>`;
      return `<span class="route-ctl">${b(-1, '↑', 'route_up')}${b(1, '↓', 'route_down')}`
        + (past
          ? `<button type="button" class="route-mv route-lock md-btn md-btn-outlined md-state-layer is-locked" disabled aria-pressed="true" title="${esc(t('route_past'))}" aria-label="${esc(t('route_past'))}: ${esc(row.name)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></button></span>`
          : `<button type="button" class="route-mv route-lock md-btn md-btn-outlined md-state-layer${locked ? ' is-locked' : ''}" data-route-lock="${id}" aria-pressed="${locked}" title="${esc(t(locked ? 'route_unlock' : 'route_lock'))}" aria-label="${esc(t(locked ? 'route_unlock' : 'route_lock'))}: ${esc(row.name)}">${locked ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>' : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.8-1.2"/></svg>'}</button></span>`);
    }

    function renderDraftBar() {
      const bar = $('routeDraftBar');
      if (!bar) return;
      const btn = (act, key, primary) => `<button type="button" class="md-btn ${primary ? 'md-btn-tonal' : 'md-btn-outlined'} md-state-layer route-draft-btn" data-route-draft="${act}">${esc(t(key))}</button>`;
      if (!rows.length) { bar.innerHTML = ''; return; }
      const canOpt = rows.filter((r) => r.hasCoords).length > 1;
      const optBtn = canOpt ? btn('optimize', 'route_opt_btn', false) : '';
      const undoBtn = optUndo ? btn('opt-undo', 'route_opt_undo', false) : '';
      const status = optNote ? `<span class="small route-opt-note" role="status">${esc(optNote)}</span>` : '';
      if (draft && draft.on) {
        const ro = !!(App.store.degraded || App.store.conflict);
        const applyBtn = applyPlan(calRows, rows).length
          ? `<button type="button" class="md-btn md-btn-filled md-state-layer route-draft-btn" data-route-draft="apply"${ro ? ' disabled aria-disabled="true"' : ''} title="${esc(t(ro ? 'msg_storage_readonly' : 'route_apply_hint'))}">${esc(t('route_apply'))}</button>`
          : '';
        bar.innerHTML = `<span class="small route-draft-note">${esc(t('route_draft_note'))}</span>`
          + btn('view', 'route_draft_view', false) + optBtn + undoBtn + btn('reset', 'route_draft_reset', false) + applyBtn + status;
      } else {
        bar.innerHTML = btn('edit', draft ? 'route_draft_open' : 'route_draft_edit', true)
          + optBtn + undoBtn + (draft ? btn('reset', 'route_draft_reset', false) : '') + status;
      }
    }

    /* R7: ЕДИНСТВЕННАЯ запись этого файла в канонический блоб. */
    async function applyDraft() {
      if (!draft || !draft.on) return;
      if (App.store.degraded || App.store.conflict) { App.utils.toast(t('msg_storage_readonly')); return; }
      const plan = applyPlan(calRows, rows);
      if (!plan.length) return;
      const d = (iso) => App.utils.prettyDate(App.utils.parseLocalDate(iso));
      const rng = (x) => (x.end && x.end !== x.start ? `${d(x.start)} – ${d(x.end)}` : d(x.start));
      const lines = plan.map((c) => t('route_apply_line', { name: c.name, from: rng(c.from), to: rng(c.to) }));
      const sent = plan.filter((c) => c.sent302 || c.sentLetter)
        .map((c) => `• ${c.name}: ${[c.sent302 ? t('s302') : '', c.sentLetter ? t('letter_short') : ''].filter(Boolean).join(', ')}`);
      const msg = [t('route_apply_confirm', { n: plan.length }), '', ...lines]
        .concat(sent.length ? ['', t('route_apply_warn'), ...sent] : [])
        .concat(['', t('route_apply_restore')]).join('\n');
      if (!(await App.utils.confirm(msg))) return;
      const applyScope = scope();
      try { App.store.flushNow('snapshot'); } catch (_) { /* не фатально */ }
      /* Аудит 03, P2-3 — тот же контракт, что у A5 (archive-year.js,
         backupFirst): подтверждение обещает откат через «Историю изменений»,
         значит без снятой контрольной точки даты не трогаем вовсе. */
      App.store.checkpointNow('route-apply').catch(() => null).then((snapshotId) => {
        if (!snapshotId) { App.utils.toast(t('route_apply_no_backup')); return; }
        const entries = App.state.app.entries || [];
        const byId = new Map(entries.map((e) => [e.id, e]));
        // Календарь мог измениться, пока ждали снимок, — тогда не пишем ничего.
        const stale = plan.some((c) => { const e = byId.get(c.id); return !e || e.start !== c.from.start || e.end !== c.from.end; });
        if (stale) { App.utils.toast(t('route_apply_stale')); render(); return; }
        plan.forEach((c) => {
          const e = byId.get(c.id);
          if (e.start !== c.to.start) e.notified60 = false;
          e.start = c.to.start; e.end = c.to.end;
        });
        App.store.save();
        draft = null; optNote = ''; optUndo = null;
        draftWrite(applyScope, null);
        App.utils.toast(t('route_apply_done', { n: plan.length }));
        App.ui.renderAll();
      });
    }

    function draftOptimize() {
      const cur = draft ? applyOrder(calRows, draft.order) : calRows;
      // R10: цена — км плана с перерывами и поездками «из дома»; посещения «из дома»
      // стоят на своих местах (их цена от слота не зависит, а дом между поездками — точка опоры).
      const rl = rulesNow(), hm = home();
      const homeIds = cur.filter((r) => classify(r, hm, rl, distP, roadMin).mode === 'home').map((r) => r.id);
      const res = optimize(cur, effLocks().concat(homeIds), hm, distP, (seq) => planKm(planFor(seq), distP));
      if (!res.changed) { optNote = t('route_opt_same'); optUndo = null; render(); return; }
      optUndo = draft ? { order: draft.order.slice(), on: draft.on, existed: true } : { existed: false };
      draft = draft || { on: true, order: [], locks: [] };
      draft.on = true; draft.order = res.order;
      optNote = t('route_opt_done', { before: fmtKm(res.before), after: fmtKm(res.after), diff: fmtKm(res.before - res.after) });
      draftWrite(scope(), draft);
      render();
    }

    function draftOptUndo() {
      if (!optUndo) return;
      if (optUndo.existed) { draft.order = optUndo.order; draft.on = optUndo.on; draftWrite(scope(), draft); }
      else { draft = null; draftWrite(scope(), null); }
      optUndo = null; optNote = '';
      render();
    }

    function draftAction(act) {
      if (act === 'optimize') { draftOptimize(); return; }
      if (act === 'apply') { applyDraft(); return; }
      if (act === 'opt-undo') { draftOptUndo(); return; }
      optNote = ''; optUndo = null;
      if (act === 'edit') {
        draft = draft || { on: true, order: calRows.map((r) => r.id), locks: [] };
        draft.on = true;
      } else if (act === 'view' && draft) {
        draft.on = false;
      } else if (act === 'reset') {
        draft = null;
      }
      draftWrite(scope(), draft);
      render();
    }

    function draftMove(id, dir) {
      if (!draft || !draft.on) return;
      optNote = ''; optUndo = null;
      draft.order = move(rows.map((r) => r.id), effLocks(), id, dir);
      draftWrite(scope(), draft);
      focusAfter = [id, `[data-route-move="${dir}"]`];
      render();
    }

    function draftLock(id) {
      if (!draft || !draft.on || pastIds.has(id)) return;
      optNote = ''; optUndo = null;
      draft.locks = draft.locks.includes(id) ? draft.locks.filter((x) => x !== id) : draft.locks.concat(id);
      draftWrite(scope(), draft);
      focusAfter = [id, '[data-route-lock]'];
      render();
    }

    function restoreFocus() {
      if (!focusAfter) return;
      const [id, sel] = focusAfter;
      focusAfter = null;
      const row = document.querySelector(`[data-route-row="${CSS.escape(id)}"]`);
      if (!row) return;
      const el = row.querySelector(sel + ':not([disabled])') || row.querySelector('[data-route-move]:not([disabled])') || row.querySelector('[data-route-lock]');
      if (el) el.focus();
    }

    function skeleton(host) {
      host.innerHTML = `<div class="md-card route-card">
        <div class="small route-sub">${esc(t('route_sub'))}</div>
        <div class="route-period">
          <label class="small route-year">${esc(t('route_year'))} <select id="routeYearSelect"></select></label>
          <div class="route-halves" role="group" aria-label="${esc(t('route_half'))}">
            <button type="button" class="md-btn md-btn-outlined md-state-layer route-half" data-route-half="1" id="routeHalf1"></button>
            <button type="button" class="md-btn md-btn-outlined md-state-layer route-half" data-route-half="2" id="routeHalf2"></button></div></div>
        <div class="route-draft-bar" id="routeDraftBar"></div>
        <div class="small route-summary" id="routeSummary"></div>
        <div class="route-road"><span class="small" id="routeRoad"></span>
          <button type="button" class="md-btn md-btn-outlined md-state-layer route-road-btn" id="routeRoadBtn" hidden title="${esc(t('route_road_privacy'))}">${esc(t('route_road_btn'))}</button></div>
        <div class="route-compare" id="routeCompare" hidden></div>
        <div class="route-tabs" id="routeTabs" role="tablist" aria-label="${esc(t('screen_route'))}">
          <button type="button" role="tab" class="md-btn md-btn-outlined md-state-layer route-tab" id="routeTabList" data-route-tab="list" aria-controls="routeList">${esc(t('route_tab_list'))}</button>
          <button type="button" role="tab" class="md-btn md-btn-outlined md-state-layer route-tab" id="routeTabMap" data-route-tab="map" aria-controls="routeMapPane">${esc(t('route_tab_map'))}</button></div>
        <div class="route-layout" id="routeLayout" data-view="list">
          <div class="route-list" id="routeList"></div>
          <div class="route-map-pane" id="routeMapPane"><div class="route-map" id="routeMap"></div>
            <div class="small route-map-note" id="routeMapNote" hidden></div>
            <div class="small route-legend" id="routeLegend"></div></div>
        </div>
        <details class="route-rules" id="routeRulesBox"><summary>${esc(t('route_rules'))}</summary><div id="routeRules"></div></details></div>`;
    }

    // R8: показать вкладку. Карта, жившая в скрытом блоке, пересчитывает размер.
    function setView(view, focus) {
      mobileView = view === 'map' ? 'map' : 'list';
      const layout = $('routeLayout');
      if (!layout) return;
      layout.dataset.view = mobileView;
      [['list', 'routeTabList'], ['map', 'routeTabMap']].forEach(([v, id]) => {
        const b = $(id);
        if (!b) return;
        const on = v === mobileView;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        b.classList.toggle('is-active', on);
        if (on && focus) b.focus();
      });
      if (mobileView === 'map') {
        requestAnimationFrame(() => {
          if (!map) { ensureMap(); return; }
          map.invalidateSize();
          fittedYear = null; drawnSig = ''; drawMap();
        });
      }
    }

    function setMapNote(text) {
      const n = $('routeMapNote');
      if (!n) return;
      n.hidden = !text; n.textContent = text || '';
    }

    function pinIcon(row, active) {
      return L.divIcon({ className: 'route-pin' + (active ? ' is-active' : ''), html: `<span style="background:${colorOf(row)}">${row.n}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] });
    }

    // R9: стрелка на середине отрезка; угол — в проекции карты, поэтому от масштаба
    // не зависит. Короткие (на экране) отрезки без стрелки — иначе она лежит на точках.
    function drawArrows() {
      if (!map || !arrowLayer) return;
      arrowLayer.clearLayers();
      const z = map.getZoom();
      legSegs.forEach((s) => {
        const p = map.project([s.a.lat, s.a.lng], z), q = map.project([s.b.lat, s.b.lng], z);
        const dx = q.x - p.x, dy = q.y - p.y;
        if (Math.hypot(dx, dy) < 56) return;
        const mid = map.unproject(L.point(p.x + dx / 2, p.y + dy / 2), z);
        const deg = (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1);
        L.marker(mid, { icon: L.divIcon({ className: 'route-arrow', html: `<span style="color:${s.color};transform:rotate(${deg}deg)">▶</span>`, iconSize: [16, 16], iconAnchor: [8, 8] }), interactive: false, keyboard: false }).addTo(arrowLayer);
      });
    }

    function drawMap() {
      if (!map || !curPlan) return;
      const ghost = draft && draft.on && moved(calRows, rows) ? calPts : null;
      const trips = curPlan.trips;
      const sig = scope() + '|' + pts.map((r) => [r.id, r.tag || '', r.n, r.lat, r.lng].join(',')).join(';') + '|' + selectedId
        + '|' + trips.map((tr) => [tr[1].id, tr[1].n].join(',')).join(';')
        + '|' + (ghost ? ghost.map((r) => r.id || 'H').join(',') : '');
      if (sig === drawnSig) return;
      drawnSig = sig;
      pinsLayer.clearLayers(); lineLayer.clearLayers(); arrowLayer.clearLayers(); legSegs = [];
      const visitsOnMap = pts.filter((r) => !r.home).concat(trips.map((tr) => tr[1]));
      if (!visitsOnMap.length) { fitPts = []; syncFitBtn(); setMapNote(t('map_no_coords')); return; }
      if (!tileError) setMapNote('');
      if (ghost && ghost.length > 1) L.polyline(ghost.map((r) => [r.lat, r.lng]), { color: '#7a7f8c', weight: 2, opacity: 0.8, dashArray: '6 6', interactive: false }).addTo(lineLayer);
      // R9: отрезок — цвета месяца точки, куда он ведёт; R10: путь через дом — пунктиром
      // цвета месяца точки, откуда уезжаем; поездки «из дома» — тонким пунктиром.
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const viaHome = b.home || (a.home && a.tag !== 'start');
        const seg = { a, b, color: b.home ? colorOf(a) : colorOf(b) };
        legSegs.push(seg);
        L.polyline([[a.lat, a.lng], [b.lat, b.lng]], viaHome
          ? { color: seg.color, weight: 3, opacity: 0.75, dashArray: '8 7' }
          : { color: seg.color, weight: 3, opacity: 0.9 }).addTo(lineLayer);
      }
      trips.forEach((tr) => L.polyline([[tr[0].lat, tr[0].lng], [tr[1].lat, tr[1].lng]], { color: colorOf(tr[1]), weight: 2, opacity: 0.8, dashArray: '2 6', interactive: false }).addTo(lineLayer));
      drawArrows();
      const homePt = pts.find((r) => r.home) || (trips[0] && trips[0][0]);
      if (homePt) {
        L.marker([homePt.lat, homePt.lng], { icon: L.divIcon({ className: 'route-pin is-home', html: '<span>⌂</span>', iconSize: [28, 28], iconAnchor: [14, 14] }), keyboard: false, title: t('route_home') })
          .bindTooltip(esc(t('route_home'))).addTo(pinsLayer);
      }
      visitsOnMap.forEach((r) => {
        if (r.kind === 'stop') {
          L.marker([r.lat, r.lng], { icon: L.divIcon({ className: 'route-pin is-stop', html: '<span>◆</span>', iconSize: [24, 24], iconAnchor: [12, 12] }), keyboard: false, title: r.name })
            .bindTooltip(esc(r.name)).addTo(pinsLayer);
          return;
        }
        const m = L.marker([r.lat, r.lng], { icon: pinIcon(r, r.id === selectedId), keyboard: true, title: `${r.n}. ${r.name}`, zIndexOffset: r.id === selectedId ? 1000 : 0 });
        m.bindTooltip(`${r.n}. ${esc(r.name)}`);
        m.on('click', () => select(r.id, false));
        m.addTo(pinsLayer);
      });
      fitPts = visitsOnMap.concat(homePt ? [homePt] : []).map((r) => [r.lat, r.lng]);
      if (fittedYear !== scope()) {
        fittedYear = scope();
        fitAll();
      }
      syncFitBtn();
    }

    /* «Весь район»: общий вид всех посещений периода, дома и остановок —
       тот же расчёт, что при открытии периода. Только вид карты, выбор не трогает. */
    const FIT_PAD = [28, 28];
    function fitAll() {
      if (!map || !fitPts.length) return;
      if (fitPts.length === 1) map.setView(fitPts[0], 10);
      else map.fitBounds(fitPts, { padding: FIT_PAD });
    }
    function atOverview() {
      if (!map || !fitPts.length) return true;
      if (fitPts.length === 1) return map.getZoom() === 10 && map.getBounds().contains(fitPts[0]);
      const b = L.latLngBounds(fitPts);
      return map.getZoom() === map.getBoundsZoom(b, false, L.point(FIT_PAD[0] * 2, FIT_PAD[1] * 2)) && map.getBounds().contains(b);
    }
    function syncFitBtn() {
      if (!fitBtn) return;
      const idle = atOverview();
      fitBtn.classList.toggle('is-idle', idle);
      fitBtn.setAttribute('aria-disabled', String(idle));
    }
    function addFitControl() {
      const Ctl = L.Control.extend({
        options: { position: 'topleft' },
        onAdd() {
          const bar = L.DomUtil.create('div', 'leaflet-bar route-fit-ctl');
          const label = t('route_fit_all');
          bar.innerHTML = `<button type="button" class="route-fit-btn" title="${esc(label)}" aria-label="${esc(label)}">`
            + '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
          fitBtn = bar.firstChild;
          L.DomEvent.disableClickPropagation(bar);
          L.DomEvent.disableScrollPropagation(bar);
          L.DomEvent.on(fitBtn, 'click', (e) => { L.DomEvent.preventDefault(e); fitAll(); });
          return bar;
        },
      });
      new Ctl().addTo(map);
    }

    function ensureMap() {
      const el = $('routeMap');
      if (!el) return;
      loadLeaflet().then(() => requestAnimationFrame(() => {
        if (!map) {
          map = L.map(el, { attributionControl: true });
          map.setView([50.5, 12.5], 5);
          tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' });
          tileLayer.on('tileerror', () => { if (!tileError) { tileError = true; setMapNote(t('map_offline_notice')); } });
          tileLayer.on('load', () => { if (tileError) { tileError = false; setMapNote(''); drawnSig = ''; drawMap(); } });
          tileLayer.addTo(map);
          lineLayer = L.layerGroup().addTo(map);
          arrowLayer = L.layerGroup().addTo(map);
          pinsLayer = L.layerGroup().addTo(map);
          map.on('zoomend', drawArrows);
          map.on('moveend', syncFitBtn);
          addFitControl();
          // клавиша 0 на карте в фокусе — тот же общий вид
          el.addEventListener('keydown', (e) => { if (e.key === '0' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); fitAll(); } });
        }
        map.invalidateSize();
        drawMap();
      })).catch(() => setMapNote(t('map_offline_notice')));
    }

    function select(id, fromList) {
      selectedId = selectedId === id && fromList ? null : id;
      renderList();
      drawMap();
      const row = rows.find((r) => r.id === selectedId);
      if (map && row && row.hasCoords) map.panTo([row.lat, row.lng]);
      if (!fromList && selectedId) {
        const el = document.querySelector(`[data-route-row="${CSS.escape(selectedId)}"]`);
        if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
      }
    }

    function renderList() {
      const list = $('routeList');
      if (!list) return;
      if (!rows.length || !curPlan) { list.innerHTML = `<div class="md-empty">${esc(t('route_none_half'))}</div>`; return; }
      const p = curPlan;
      const gapAfter = new Map(p.away.slice(0, -1).map((it, k) => [it, k]));
      const lastAway = p.away[p.away.length - 1];
      const out = [p.home ? homeRowHtml(p.home) : ''];
      p.items.forEach((it) => {
        if (it.kind === 'visit') out.push(rowHtml(it.row));
        else if (it.mode === 'away' || it.mode === 'off') out.push(stopRowHtml(it));
        if (gapAfter.has(it)) { const k = gapAfter.get(it); if (p.gaps[k].show) out.push(gapRowHtml(p.gaps[k], k)); }
        if (it === lastAway && p.tail) out.push(endRowHtml());
      });
      list.innerHTML = out.join('');
    }

    function home() {
      // Дом — из профиля хаба (фаза 4, 23.10.2026); без общего слоя —
      // прежние настройки модуля (App.shared.profile() решает сам).
      const s = (App.shared && typeof App.shared.profile === 'function') ? App.shared.profile() : (App.state.app.settings || {});
      return { lat: s.homeLat, lng: s.homeLng, name: typeof s.homeAddress === 'string' ? s.homeAddress : '' };
    }

    const memoGet = (k) => { const r = legMemo.get(k); return r && typeof r.km === 'number' ? r : null; };
    const totalsOf = (list) => (Legs() && list && list.length > 1 ? Legs().totals(list, memoGet, App.utils.haversineKm) : null);

    /* R10: план полугодия — перерывы, остановки, посещения «из дома». */
    const distP = (a, b) => App.utils.haversineKm(a.lat, a.lng, b.lat, b.lng);
    const settingsNow = () => App.state.app.settings || {};
    const rulesNow = () => normRules(settingsNow().routeRules);
    const gapsNow = () => normGaps(settingsNow().routeGaps);
    const roadMin = (a, b) => { if (!Legs()) return null; const r = memoGet(Legs().legKey(a, b)); return r && isNum(r.min) ? r.min : null; };
    const planFor = (visitRows) => plan({ slots: calRows, visits: visitRows, extras, home: home(), rules: rulesNow(), gaps: gapsNow(), dist: distP, roadMin });
    const modeOf = (id) => { const it = curPlan && curPlan.items.find((x) => x.id === id); return it ? it.cls : null; };
    const readOnly = () => !!(App.store.degraded || App.store.conflict);

    function computePlans() {
      calPlan = planFor(calRows);
      draftPlan = draft ? planFor(applyOrder(calRows, draft.order)) : null;
      curPlan = draft && draft.on ? draftPlan : calPlan;
      calPts = calPlan.path;
      draftPts = draftPlan ? draftPlan.path : null;
      pts = curPlan.path;
    }

    // Дорожная сводка плана: цепочка + поездки «из дома»; недостающее — по прямой.
    function planRoad(p) {
      if (!Legs() || !p) return null;
      const parts = [p.path].concat(p.trips).filter((l) => l.length > 1).map((l) => totalsOf(l));
      if (!parts.length) return null;
      const sum = parts.reduce((a, b) => ({ km: a.km + b.km, min: a.min + b.min, roadLegs: a.roadLegs + b.roadLegs, count: a.count + b.count }), { km: 0, min: 0, roadLegs: 0, count: 0 });
      sum.complete = sum.roadLegs === sum.count;
      return sum;
    }

    /* R10: вторая (после applyDraft) и последняя точка записи этого файла в
       блоб. Пишет ТОЛЬКО настройки маршрута (settings.routeRules,
       settings.routeGaps) и поле шаблона event.route; записи календаря и их
       даты не трогает. Режим только для чтения / конфликт вкладок — запрет. */
    function persistRoute(mutate) {
      if (readOnly()) { App.utils.toast(t('msg_storage_readonly')); render(); return; }
      mutate(settingsNow());
      App.store.save();
      render();
    }
    function setGapChoice(key, choice) {
      persistRoute((s) => {
        const g = normGaps(s.routeGaps);
        if (choice === 'home' || choice === 'stay') g[key] = choice; else delete g[key];
        s.routeGaps = g;
      });
    }
    function setEventBase(eventId, base) {
      persistRoute(() => {
        const ev = App.data.getRawEventById(eventId);
        if (!ev) return;
        const r = normRoute(Object.assign({}, ev.route, { base }));
        if (r) ev.route = r; else delete ev.route;
      });
    }
    function setRule(k, v) {
      persistRoute((s) => { s.routeRules = normRules(Object.assign({}, rulesNow(), { [k]: v })); });
    }
    // Ручные решения этого полугодия, которые не совпадают ни с одним перерывом (даты сдвинулись).
    function staleGapKeys() {
      const b = halfBounds(year, half);
      const live = new Set([calPlan, draftPlan].filter(Boolean).flatMap((p) => p.gaps.map((g) => g.key)));
      return Object.keys(gapsNow()).filter((k) => { const from = k.slice(0, 10); return from >= b.from && from < b.to && !live.has(k); });
    }

    function askHtml(row) {
      if (!row.eventId) return '';
      const id = App.utils.escapeAttr(row.eventId);
      const dis = readOnly() ? ' disabled' : '';
      const b = (base, key) => `<button type="button" class="md-btn md-btn-outlined md-state-layer route-ask-btn" data-route-base="${base}" data-event="${id}"${dis}>${esc(t(key))}</button>`;
      return `<span class="route-ask"><span class="small route-ask-q">${esc(t('route_ask_base'))}</span>${b('home', 'route_ask_home')}${b('away', 'route_ask_away')}</span>`;
    }

    function stopRowHtml(it) {
      const row = it.row;
      const leg = legByRow.get(row.id);
      const note = it.mode === 'off'
        ? `<span class="small route-warn">${esc(t('route_no_coords'))}</span>`
        : (leg ? `<span class="small route-leg${leg.road ? '' : ' is-straight'}">${esc(legText(leg))}</span>` : '');
      return `<div class="route-row route-row-stop" data-route-row="${App.utils.escapeAttr(row.id)}"><div class="route-pick route-pick-static">`
        + `<span class="route-n route-n-stop" aria-hidden="true">◆</span><span class="route-main"><span class="route-name">${esc(row.name)}</span>`
        + `<span class="small">${esc(t('route_stop'))} · ${esc(range(row))}</span>${note}${it.cls.how === 'ask' ? askHtml(row) : ''}</span></div></div>`;
    }

    function gapWhy(g) {
      const lbl = (d) => t(d === 'home' ? 'route_gap_home' : 'route_gap_stay');
      if (g.manual) return t('route_gap_why_manual', { auto: lbl(g.auto) });
      if (g.why === 'template') return t('route_gap_why_template', { name: g.template });
      if (g.why === 'event') return t('route_gap_why_event');
      if (g.why === 'short') return t('route_gap_why_short', { days: rulesNow().gapDays });
      if (g.why === 'budget') {
        return t('route_gap_why_budget', { extra: fmtDur(Math.max(0, g.extraMin)), budget: fmtDur(g.budgetMin) })
          + (g.approx ? ' · ' + t('route_gap_approx') : '');
      }
      return '';
    }

    function gapRowHtml(g, k) {
      const home = g.decision === 'home';
      const d = (iso) => App.utils.prettyDate(App.utils.parseLocalDate(iso));
      const period = g.key ? (g.from === g.to ? d(g.from) : `${d(g.from)} – ${d(g.to)}`) : '';
      const leg = gapLegs.get(k);
      const names = Array.from(new Set(g.between.map((x) => x.name).filter(Boolean)));
      const dis = readOnly() ? ' disabled' : '';
      const btn = (choice, key, on) => `<button type="button" class="md-btn md-btn-outlined md-state-layer route-gap-btn${on ? ' is-on' : ''}" data-route-gap="${App.utils.escapeAttr(g.key)}" data-choice="${choice}" aria-pressed="${on}"${dis}>${esc(t(key))}</button>`;
      return `<div class="route-row route-gap${home ? ' is-home' : ''}${g.ask ? ' is-ask' : ''}" data-route-gap-row="${App.utils.escapeAttr(g.key)}">`
        + `<div class="route-pick route-pick-static"><span class="route-n route-n-gap" aria-hidden="true">${home ? '⌂' : '·'}</span><span class="route-main">`
        + `<span class="route-name">${esc(t('route_gap_title', { days: g.free }))}${period ? ` <span class="small route-gap-period">${esc(period)}</span>` : ''}</span>`
        + (names.length ? `<span class="small">${esc(t('route_gap_events', { names: names.join(', ') }))}</span>` : '')
        + `<span class="small route-gap-dec"><b>${esc(t(home ? 'route_gap_home' : 'route_gap_stay'))}</b>${gapWhy(g) ? ' · ' + esc(gapWhy(g)) : ''}</span>`
        + (g.ask ? `<span class="small route-gap-ask">${esc(t('route_gap_ask'))}</span>` : '')
        + (home && leg ? `<span class="small route-leg${leg.road ? '' : ' is-straight'}">${esc(t('route_gap_to_home', { leg: legText(leg).replace(/^↳ /, '') }))}</span>` : '')
        + `</span></div>`
        + (g.key ? `<span class="route-gap-ctl" role="group" aria-label="${esc(t('route_gap_title', { days: g.free }))}">${btn('auto', 'route_gap_btn_auto', !g.manual)}${btn('home', 'route_gap_btn_home', g.manual === 'home')}${btn('stay', 'route_gap_btn_stay', g.manual === 'stay')}</span>` : '')
        + `</div>`;
    }

    function endRowHtml() {
      return `<div class="route-row route-gap is-home route-end"><div class="route-pick route-pick-static"><span class="route-n route-n-gap" aria-hidden="true">⌂</span><span class="route-main">`
        + `<span class="route-name">${esc(t('route_end_home'))}</span>`
        + (endLeg ? `<span class="small route-leg${endLeg.road ? '' : ' is-straight'}">${esc(legText(endLeg))}</span>` : '')
        + `</span></div></div>`;
    }

    function renderRules() {
      const box = $('routeRules');
      if (!box) return;
      const r = rulesNow();
      const dis = readOnly() ? ' disabled' : '';
      const field = (k, step) => {
        const el = box.querySelector(`[data-route-rule="${k}"]`);
        if (el && document.activeElement === el) return null;
        return `<label class="small route-rule"><span>${esc(t('route_rule_' + k))}</span><input type="number" inputmode="decimal" min="0" step="${step}" data-route-rule="${k}" value="${r[k]}"${dis}></label>`;
      };
      const parts = [['homeKm', 1], ['awayKm', 1], ['homeMin', 5], ['gapDays', 1], ['hoursPerDay', 0.25]].map(([k, st]) => field(k, st));
      if (parts.some((x) => x === null)) return; // идёт ввод — не перерисовывать под курсором
      const manual = Object.keys(gapsNow()).length;
      const stale = staleGapKeys().length;
      box.innerHTML = `<div class="small route-rules-hint">${esc(t('route_rules_hint'))}</div><div class="route-rules-grid">${parts.join('')}</div>`
        + `<div class="route-rules-foot"><span class="small">${esc(t('route_rules_manual', { n: manual }))}</span>`
        + (stale ? `<button type="button" class="md-btn md-btn-outlined md-state-layer" data-route-rules="stale"${dis}>${esc(t('route_rules_stale', { n: stale }))}</button>` : '')
        + `<button type="button" class="md-btn md-btn-outlined md-state-layer" data-route-rules="reset"${dis}>${esc(t('route_rules_reset'))}</button></div>`;
    }

    // Пересчитать план (например, пришли дорожные данные) и перерисовать зависящее от него.
    function refresh() {
      if (!calRows) return;
      computePlans();
      renderSummary(); renderList(); renderLegend(); renderRules(); drawMap();
      loadCachedLegs();
    }
    // Порядки для дорожного расчёта и кэша: показанный + (R5) второй, если есть черновик.
    function orderLists() {
      if (!curPlan) return [];
      const lists = planLists(curPlan);
      if (draftPlan) planLists(draft.on ? calPlan : draftPlan).forEach((l) => lists.push(l));
      return lists.filter((l) => l && l.length > 1);
    }

    function computeLegs() {
      legByRow = new Map(); gapLegs = new Map(); tripLegs = new Map(); endLeg = null;
      if (!Legs() || !curPlan) return null;
      const path = curPlan.path;
      if (path.length > 1) {
        totalsOf(path).legs.forEach((leg, i) => {
          const b = path[i + 1];
          if (!b.home) legByRow.set(b.id, leg);
          else if (String(b.tag).indexOf('gap:') === 0) gapLegs.set(Number(String(b.tag).slice(4)), leg);
          else if (b.tag === 'end') endLeg = leg;
        });
      }
      curPlan.trips.forEach((tr) => {
        const tt = totalsOf(tr);
        tripLegs.set(tr[1].id, { km: tt.km, min: tt.complete ? tt.min : null, road: tt.complete });
      });
      return planRoad(curPlan);
    }

    function renderSummary() {
      const sumEl = $('routeSummary'), roadEl = $('routeRoad'), btn = $('routeRoadBtn');
      if (!sumEl) return;
      const tot = computeLegs();
      const sum = summarize(rows);
      const p = curPlan;
      const legs = p ? Math.max(0, p.path.length - 1) + p.trips.length * 2 : 0;
      const km = p ? planKm(p, distP) : 0;
      const tripsKm = p ? p.trips.reduce((a, tr) => a + distP(tr[0], tr[1]) * 2, 0) : 0;
      const returns = p ? p.gaps.filter((g) => g.decision === 'home').length + (p.tail ? 1 : 0) : 0;
      sumEl.textContent = rows.length
        ? [t('route_summary', { count: sum.count, missing: sum.missing }), legs ? t('route_km_straight', { km: fmtKm(km), legs }) : '', legs > 1 ? t('route_leg_avg', { km: fmtKm(km / legs) }) : '',
          returns ? t('route_sum_returns', { n: returns }) : '', p && p.trips.length ? t('route_sum_trips', { n: p.trips.length, km: fmtKm(tripsKm) }) : ''].filter(Boolean).join(' · ')
        : '';
      let road = '';
      if (tot && tot.roadLegs) {
        road = tot.complete
          ? t('route_road', { km: fmtKm(tot.km), time: fmtDur(tot.min) })
          : t('route_road_partial', { done: tot.roadLegs, legs: tot.count, km: fmtKm(tot.km) });
      }
      if (roadState === 'busy') road = t('route_road_busy', { done: roadProgress[0], total: roadProgress[1] });
      else if (roadState === 'offline') road = [road, t('route_road_offline')].filter(Boolean).join(' · ');
      else if (roadState === 'failed') road = [road, t('route_road_failed')].filter(Boolean).join(' · ');
      roadEl.textContent = road;
      const lists = orderLists();
      btn.hidden = !lists.length || lists.every((l) => totalsOf(l).complete);
      btn.disabled = roadState === 'busy';
      renderCompare();
    }

    // R5: таблица «Календарь ↔ Черновик». Только чтение, считает из памяти.
    function renderCompare() {
      const box = $('routeCompare');
      if (!box) return;
      if (!draftPts || !rows.length) { box.hidden = true; box.innerHTML = ''; return; }
      const draftRows = draft.on ? rows : applyOrder(calRows, draft.order);
      const n = moved(calRows, draftRows);
      const sA = { km: planKm(calPlan, distP) }, sB = { km: planKm(draftPlan, distP) };
      const rA = planRoad(calPlan), rB = planRoad(draftPlan);
      const sign = (v) => (v > 0 ? '+' : v < 0 ? '−' : '±');
      const dKm = (v) => sign(Math.round(v)) + t('route_km', { km: fmtKm(Math.abs(v)) });
      const dMin = (v) => `${sign(Math.round(v))}${fmtDur(Math.abs(v))}`;
      const road = (r) => (!r || !r.roadLegs ? '—'
        : r.complete ? t('route_leg_road', { km: fmtKm(r.km), time: fmtDur(r.min) })
          : `≈ ${t('route_km', { km: fmtKm(r.km) })} · ${t('route_cmp_partial', { done: r.roadLegs, legs: r.count })}`);
      const roadDiff = rA && rB && rA.complete && rB.complete ? `${dKm(rB.km - rA.km)} · ${dMin(rB.min - rA.min)}` : '—';
      const cls = (v) => (Math.round(v) < 0 ? ' is-better' : Math.round(v) > 0 ? ' is-worse' : '');
      box.hidden = false;
      box.innerHTML = `<table class="route-cmp small"><caption>${esc(t('route_cmp_title'))}</caption>`
        + `<thead><tr><th scope="col"></th><th scope="col">${esc(t('route_cmp_cal'))}</th><th scope="col">${esc(t('route_cmp_draft'))}</th><th scope="col">${esc(t('route_cmp_diff'))}</th></tr></thead><tbody>`
        + `<tr><th scope="row">${esc(t('route_cmp_straight'))}</th><td>${esc(t('route_km', { km: fmtKm(sA.km) }))}</td><td>${esc(t('route_km', { km: fmtKm(sB.km) }))}</td><td class="route-cmp-d${cls(sB.km - sA.km)}">${esc(dKm(sB.km - sA.km))}</td></tr>`
        + `<tr><th scope="row">${esc(t('route_cmp_road'))}</th><td>${esc(road(rA))}</td><td>${esc(road(rB))}</td><td class="route-cmp-d${roadDiff === '—' ? '' : cls(rB.km - rA.km)}">${esc(roadDiff)}</td></tr>`
        + `</tbody></table><div class="small route-cmp-foot">${esc(n ? t('route_cmp_moved', { n }) : t('route_cmp_same'))}`
        + (draft.on && n ? ` · ${esc(t('route_cmp_legend'))}` : '') + `</div>`;
    }

    // Подтянуть сохранённые отрезки для текущих точек (без сети).
    function loadCachedLegs() {
      if (!Legs()) return;
      const keys = [];
      orderLists().forEach((l) => { for (let i = 1; i < l.length; i++) keys.push(Legs().legKey(l[i - 1], l[i])); });
      if (!keys.length) return;
      const sig = keys.join('|');
      if (sig === loadedSig) return;
      loadedSig = sig;
      const need = keys.filter((k) => !legMemo.has(k));
      if (!need.length) return;
      Legs().loadMany(need).then((found) => {
        if (!found.size) return;
        found.forEach((v, k) => { if (!legMemo.has(k)) legMemo.set(k, v); });
        refresh();
      });
    }

    // R10: дорожные данные меняют план (спорные «из дома?», перерывы по бюджету) —
    // после прохода план пересчитывается и недостающее дозапрашивается, не больше 3 раз.
    function fetchRoads(round) {
      const n = round || 0;
      if (!Legs() || (roadState === 'busy' && !n) || !orderLists().length) return;
      if (navigator.onLine === false) { roadState = 'offline'; renderSummary(); return; }
      roadState = 'busy'; roadProgress = [0, 0];
      renderSummary();
      const snapshot = orderLists().map((l) => l.slice());
      Legs().fetchMissing(snapshot, legMemo, (done, total) => {
        roadProgress = [done, total]; renderSummary();
      }).then((res) => {
        roadState = res.offline ? 'offline' : res.failed ? 'failed' : '';
        refresh();
        if (!roadState && res.ok && n < 2 && !orderLists().every((l) => totalsOf(l).complete)) fetchRoads(n + 1);
      }, () => { roadState = 'failed'; refresh(); });
    }

    // R9: переключатель полугодий (подпись — месяцы и число посещений) и легенда цветов.
    function renderHalfButtons() {
      [1, 2].forEach((h) => {
        const b = $('routeHalf' + h);
        if (!b) return;
        const ms = halfMonths(year, h);
        const on = h === half;
        b.setAttribute('aria-pressed', String(on));
        b.classList.toggle('is-active', on);
        b.innerHTML = `<span class="route-half-t">${esc(t('route_half_' + h))} · ${halfCounts[h - 1]}</span>`
          + `<span class="small route-half-r">${esc(monthYear(ms[0]))} – ${esc(monthYear(ms[5]))}</span>`;
      });
    }

    function renderLegend() {
      const el = $('routeLegend');
      if (!el) return;
      const used = new Set(rows.filter((r) => r.hasCoords).map((r) => monthSlot(slotOf(r).start)));
      const p = curPlan;
      const extra = p ? [
        p.gaps.some((g) => g.decision === 'home') || p.tail ? `<span class="route-legend-i"><i class="route-legend-dash"></i>${esc(t('route_legend_via_home'))}</span>` : '',
        p.trips.length ? `<span class="route-legend-i"><i class="route-legend-dot"></i>${esc(t('route_legend_from_home'))}</span>` : '',
        p.away.some((it) => it.kind === 'stop') ? `<span class="route-legend-i"><b class="route-legend-stop">◆</b>${esc(t('route_stop'))}</span>` : '',
      ].join('') : '';
      el.innerHTML = halfMonths(year, half).map((mo, i) => (used.has(i)
        ? `<span class="route-legend-i"><i style="background:${MONTH_COLORS[i]}"></i>${esc(monthName(mo))}</span>` : '')).join('') + extra;
    }

    function render() {
      const host = $('routeRoot');
      if (!host || App.state.selectedScreen !== 'route') return;
      if (!$('routeList')) skeleton(host);
      const years = yearsList();
      if (!years.includes(year)) { year = years.includes(App.state.selectedYear) ? App.state.selectedYear : currentYear(); half = null; }
      if (half !== 1 && half !== 2) {
        const nowHalf = halfOf(App.utils.iso(new Date()));
        half = nowHalf.year === year ? nowHalf.half : 1;
      }
      const select_ = $('routeYearSelect');
      select_.innerHTML = years.map((y) => `<option value="${y}" ${y === year ? 'selected' : ''}>${esc(App.utils.serviceYearLabel(y))}</option>`).join('');
      const stats = App.data.getServiceYearStats(year);
      const getEv = (id) => App.data.getEventById(id);
      calRows = collect(stats.visitEntries, getEv, halfBounds(year, half));
      halfCounts = [1, 2].map((h) => collect(stats.visitEntries, getEv, halfBounds(year, h)).length);
      renderHalfButtons();
      if (draftScope !== scope()) { draftScope = scope(); draft = draftRead(scope()); optNote = ''; optUndo = null; }
      const todayIso = App.utils.iso(new Date());
      pastIds = new Set(calRows.filter((r) => r.end < todayIso).map((r) => r.id));
      if (draft) {
        // Черновик сверяется с календарём: выпавшие id убираются из порядка
        // и замков, новые записи дописываются в конец.
        const ids = new Set(calRows.map((r) => r.id));
        draft.locks = draft.locks.filter((id) => ids.has(id));
        draft.order = pinPast(applyOrder(calRows, draft.order).map((r) => r.id), calRows, pastIds);
      }
      rows = draft && draft.on ? applyOrder(calRows, draft.order) : calRows;
      const hb = halfBounds(year, half);
      extras = extrasRows(typeof App.data.getRouteExtras === 'function' ? App.data.getRouteExtras(hb.from, hb.to) : []);
      computePlans();
      if (selectedId && !rows.some((r) => r.id === selectedId)) selectedId = null;
      if (roadState !== 'busy') roadState = '';
      setView(mobileView, false);
      renderDraftBar();
      renderSummary();
      renderList();
      renderLegend();
      renderRules();
      restoreFocus();
      loadCachedLegs();
      ensureMap();
    }

    function bind() {
      if (bound) return;
      const host = $('routeRoot');
      if (!host) return;
      bound = true;
      host.addEventListener('change', (e) => {
        if (e.target && e.target.id === 'routeYearSelect') { year = Number(e.target.value); half = null; selectedId = null; render(); return; }
        const rule = e.target && e.target.closest && e.target.closest('[data-route-rule]');
        if (rule) { const v = rule.value; rule.blur(); setRule(rule.dataset.routeRule, v); }
      });
      host.addEventListener('keydown', (e) => {
        const tab = e.target && e.target.closest && e.target.closest('[data-route-tab]');
        if (!tab || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End')) return;
        e.preventDefault();
        setView(e.key === 'ArrowLeft' || e.key === 'Home' ? 'list' : 'map', true);
      });
      if (!resizeBound) {
        resizeBound = true;
        let timer = null;
        window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (map && App.state.selectedScreen === 'route') map.invalidateSize(); }, 150); });
      }
      host.addEventListener('click', (e) => {
        const halfBtn = e.target.closest && e.target.closest('[data-route-half]');
        if (halfBtn) { half = Number(halfBtn.dataset.routeHalf) === 2 ? 2 : 1; selectedId = null; render(); return; }
        const tabBtn = e.target.closest && e.target.closest('[data-route-tab]');
        if (tabBtn) { setView(tabBtn.dataset.routeTab, false); return; }
        if (e.target && e.target.closest && e.target.closest('#routeRoadBtn')) { fetchRoads(0); return; }
        const gb = e.target.closest && e.target.closest('[data-route-gap]');
        if (gb) { if (!gb.disabled && gb.dataset.routeGap) setGapChoice(gb.dataset.routeGap, gb.dataset.choice); return; }
        const bb = e.target.closest && e.target.closest('[data-route-base]');
        if (bb) { if (!bb.disabled) setEventBase(bb.dataset.event, bb.dataset.routeBase); return; }
        const rb = e.target.closest && e.target.closest('[data-route-rules]');
        if (rb) {
          if (rb.disabled) return;
          if (rb.dataset.routeRules === 'reset') persistRoute((s) => { delete s.routeRules; });
          else if (rb.dataset.routeRules === 'stale') { const st = new Set(staleGapKeys()); persistRoute((s) => { const g = normGaps(s.routeGaps); st.forEach((k) => delete g[k]); s.routeGaps = g; }); }
          return;
        }
        const da = e.target.closest && e.target.closest('[data-route-draft]');
        if (da) { draftAction(da.dataset.routeDraft); return; }
        const mv = e.target.closest && e.target.closest('[data-route-move]');
        if (mv) { if (!mv.disabled) draftMove(mv.dataset.id, Number(mv.dataset.routeMove)); return; }
        const lk = e.target.closest && e.target.closest('[data-route-lock]');
        if (lk) { draftLock(lk.dataset.routeLock); return; }
        const cal = e.target.closest && e.target.closest('[data-route-entry]');
        if (cal) {
          if (App.actions.focusEntryFromHash('#calendar?entry=' + encodeURIComponent(cal.dataset.routeEntry))) App.ui.renderAll();
          return;
        }
        const pick = e.target.closest && e.target.closest('[data-route-pick]');
        if (pick) select(pick.dataset.routePick, true);
      });
    }

    App.ui.routeRender = function () { bind(); render(); };
  });
})(window);
