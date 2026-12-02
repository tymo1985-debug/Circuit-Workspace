// app.js — маршруты, общие помощники и запуск. Экраны — js/app/*.js (классические
// сценарии с общей глобальной областью, подключаются ДО этого файла; карта — AGENTS.md).
/* Из единого источника, как уже читает js/i18n.js. Число здесь было третьим
   местом объявления версии Школы. */
const APP_VERSION = (self.CW_MODULES && self.CW_MODULES['pioneer-school']
  ? self.CW_MODULES['pioneer-school'].version
  : '');

/* Общий диалог вместо alert/confirm/prompt браузера (аудит 09 U5, срез 5;
   shared/dialog.js). Нет CWDialog — сообщение пропускается, на вопрос ответ
   «нет», ввод — «отмена»: без согласия ничего не выполняется. */
const Dlg = {
  alert: (m) => (self.CWDialog ? self.CWDialog.alert(m) : Promise.resolve()),
  confirm: (m, o) => (self.CWDialog ? self.CWDialog.confirm(m, o) : Promise.resolve(false)),
  prompt: (m, o) => (self.CWDialog ? self.CWDialog.prompt(m, o) : Promise.resolve(null)),
};

let LESSONS_SEED = null;

function $(sel, root = document) { return root.querySelector(sel); }
function $all(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

// Экранирование пользовательских данных перед вставкой в innerHTML.
// Без него введённые вручную или импортированные из PDF значения с символами
// < > & " ' молча искажались при отображении (например, «Класс <b>А</b>»
// показывался как «Класс А»), а незакрытый тег ломал вёрстку таблицы.
/* Делегирование в общий слой (28.08.2026), см. shared/escape.js. */
function esc(value) {
  return self.CWEscape.html(value);
}

const ROUTES = ['dashboard', 'anketa', 'assignment', 'substitutes', 'students',
  'textbooks', 'tasks', 'schedule', 'afterschool', 'signlanguage', 'backup',
  'docsarchive'];
const DEFAULT_ROUTE = 'dashboard';

function showRoute(route) {
  // «Регистрация учащихся» с 02.12.2026 — вкладка «Ответы» раздела
  // «Учащиеся» (вариант B); старые ссылки #registration ведут туда.
  if (route === 'registration') { studentsTab = 'answers'; route = 'students'; }
  // «Рассылка» с 02.12.2026 — тоже вкладка «Учащихся» (#dispatch, этап «Обзора»).
  if (route === 'dispatch') { studentsTab = 'dispatch'; route = 'students'; }
  // Неизвестный маршрут (устаревшая ссылка, чужой #hash, опечатка) раньше
  // прятал все экраны и не показывал ни одного — пользователь видел пустую
  // страницу без объяснения. Теперь неизвестное имя откатывается на дашборд.
  const safeRoute = ROUTES.includes(route) ? route : DEFAULT_ROUTE;
  schLiveStop();
  $all('.route').forEach((el) => el.classList.add('hidden'));
  const target = document.getElementById('route-' + safeRoute);
  if (target) target.classList.remove('hidden');
  $all('.nav-item').forEach((btn) => btn.classList.toggle('active', btn.dataset.route === safeRoute));
  syncGroupNav(safeRoute);
  if (window.location.hash.slice(1) !== safeRoute) window.location.hash = safeRoute;
  renderRoute(safeRoute);
}

/* Нижняя панель групп (≤900px, Ф4). Группы — это подписи .nav-group-label
   и кнопки разделов под каждой из них; отдельного списка в коде нет, поэтому
   новый раздел в .nav сам попадает в нужную группу. */
function navGroups() {
  const groups = [];
  [...document.querySelectorAll('.nav > *')].forEach((el) => {
    if (el.classList.contains('nav-group-label')) groups.push([]);
    else if (el.dataset.route && groups.length) groups[groups.length - 1].push(el);
  });
  return groups;
}
function syncGroupNav(route) {
  const groups = navGroups();
  document.querySelectorAll('#psGroupNav [data-group]').forEach((btn) => {
    const g = groups[+btn.dataset.group] || [];
    btn.classList.toggle('active', g.some((el) => el.dataset.route === route));
  });
  closeGroupSheet();
}
function closeGroupSheet() {
  const sheet = document.getElementById('psGroupSheet');
  if (sheet && !sheet.hidden) {
    sheet.hidden = true;
    document.querySelectorAll('#psGroupNav [aria-expanded]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  }
}
function openGroupSheet(btn) {
  const sheet = document.getElementById('psGroupSheet');
  const g = navGroups()[+btn.dataset.group] || [];
  if (g.length === 1) { showRoute(g[0].dataset.route); return; }
  if (!sheet.hidden && sheet.dataset.group === btn.dataset.group) { closeGroupSheet(); return; }
  const current = (document.querySelector('.nav-item.active') || {}).dataset?.route;
  sheet.innerHTML = g.map((el) => `<button type="button" class="md-menu__item${el.dataset.route === current ? ' active' : ''}" role="menuitem" data-route="${esc(el.dataset.route)}">${esc(el.textContent.trim())}</button>`).join('');
  sheet.dataset.group = btn.dataset.group;
  sheet.hidden = false;
  document.querySelectorAll('#psGroupNav [data-group]').forEach((b) => b.setAttribute('aria-expanded', String(b === btn)));
  const first = sheet.querySelector('.md-menu__item');
  if (first) first.focus();
}

async function renderRoute(route) {
  try {
    await renderRouteInner(route);
    applyReadOnly(route);
  } catch (error) {
    // Раньше любой сбой рендера экрана оставлял пустую область без единого
    // сообщения (промис отклонялся в никуда). Теперь ошибка видна.
    console.error(T('ps.app.render_error', { screen: route }), error);
    const target = document.getElementById('route-' + route);
    if (target) {
      const box = document.createElement('p');
      box.className = 'hint';
      box.style.color = 'var(--md-error)';
      box.textContent = T('ps.app.load_failed', { error: error.message });
      target.prepend(box);
    }
  }
}

async function renderRouteInner(route) {
  switch (route) {
    case 'dashboard': return renderDashboard();
    case 'anketa': return renderAnketa();
    case 'assignment': return renderAssignment();
    case 'substitutes': return renderSubstitutes();
    case 'students': return renderStudents();
    case 'textbooks': return renderTextbooks();
    case 'tasks': return renderTasks();
    case 'schedule': return renderSchedule();
    case 'afterschool': return renderAfterSchool();
    case 'signlanguage': return renderSignLanguage();
    case 'backup': return; // static
    case 'docsarchive': return renderDocsArchive();
  }
}

// ---------- MODAL HELPERS ----------
function openModal(innerHtml) {
  $('#modal-root').innerHTML = `<div class="modal-overlay" id="active-modal"><div class="modal-box">${innerHtml}</div></div>`;
  $('#active-modal').addEventListener('click', (e) => { if (e.target.id === 'active-modal') closeModal(); });
}
function closeModal() { $('#modal-root').innerHTML = ''; }

// ---------- BACKUP ----------
function downloadJson(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function initBackup() {
  $('#export-backup-btn').onclick = async () => {
    downloadJson(await DB.exportAll(), `pioneer-school-backup-${DateUtils.todayIso()}.json`);
  };

  $('#import-backup-input').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!(await Dlg.confirm(T('ps.app.import_zamenit_tekuschie_dannye'), { danger: true }))) return;
    const text = await file.text();
    try {
      const dump = JSON.parse(text);
      await DB.importAll(dump);
      Dlg.alert(T('ps.app.dannye_vosstanovleny'));
      renderSchoolSwitch();
      showRoute('dashboard');
    } catch (err) {
      Dlg.alert(T('ps.app.backup_read_failed', { error: err.message }));
    }
  };
}

// ---------- INIT ----------
window.addEventListener('DOMContentLoaded', () => {
  /* Фаза C1: sender сюда попадает транзитивно через shared/templates.js
     (подстановка шапки при генерации писем/S-257 и т.п.), собственного
     обращения к CWSender в этом модуле нет. Backend не менялся — реального
     ожидания здесь нет, точка нужна заранее для фазы C2. */
  /* ЗАЩИТА ОБНОВЛЕНИЯ: при смешанном поколении кэша сюда может попасть старый
     shared/sender.js без ready(). Он синхронный и уже готов — не падаем. */
  if (window.CWSender && typeof window.CWSender.ready === 'function') window.CWSender.ready();
  // Версия — в меню «⋮» (shared/nav.js); здесь — скрытое поле, как у всех модулей.
  $('#moduleVersion').textContent = `v${APP_VERSION}`;
  // Язык поднимаем ДО первого showRoute(): экраны строятся в JS, и язык должен
  // быть известен раньше первой отрисовки. Перерисовку при смене языка делает
  // тот же showRoute — статическую разметку переводит CWI18n.apply().
  // Язык ДОКУМЕНТА поднимаем рядом с языком интерфейса, но независимо: у него
  // своё хранилище и свой жизненный цикл. allowUrlOverride здесь намеренно
  // выключен — параметр ?lang= работает только на публичной register.html,
  // чтобы случайная ссылка не поменяла язык рассылаемых бумаг.
  PSDocLang.init();

  // Общий слой документов (фаза 6). Хранилище шаблонов вычитывается в память
  // один раз — дальше CWTemplates.text() синхронна. Отсутствие общей базы не
  // ломает модуль: Letters.available() вернёт false, и кнопки документов
  // честно скажут, что слой недоступен, вместо тихого показа системного
  // текста вместо пользовательского.
  if (typeof CWTemplates !== 'undefined') {
    CWTemplates.init().catch((error) => {
      console.error('pioneer-school: хранилище шаблонов недоступно', error);
    });
  }

  PSI18n.init(() => {
    renderSchoolSwitch();
    const current = $all('.route').find((el) => !el.classList.contains('hidden'));
    if (current) showRoute(current.id.replace('route-', ''));
  });
  $all('.nav-item').forEach((btn) => btn.addEventListener('click', () => showRoute(btn.dataset.route)));
  document.getElementById('psGroupNav')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-group]');
    if (btn) { e.stopPropagation(); openGroupSheet(btn); }
  });
  document.getElementById('psGroupSheet')?.addEventListener('click', (e) => {
    const item = e.target.closest('[data-route]');
    if (item) showRoute(item.dataset.route);
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('#psGroupSheet')) closeGroupSheet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeGroupSheet(); });
  initBackup();

  // Ф1: попытка записи в завершённую школу (кнопка, которую не погасили) —
  // понятное сообщение вместо «кнопка ничего не сделала».
  window.addEventListener('unhandledrejection', (event) => {
    if (event.reason && event.reason.code === 'PS_READONLY') {
      event.preventDefault();
      Dlg.alert(event.reason.message);
    }
  });

  // Регистрация SW и отслеживание обновлений — общий слой (shared/update.js).
  // Раньше модуль просто регистрировал worker и не следил за обновлениями
  // вовсе: пользователь мог неделями работать на старой оболочке.
  if (typeof CWUpdate !== 'undefined') CWUpdate.init({ swUrl: 'sw.js', ui: 'silent', hubHref: '../index.html' });

  // Реакция на смену #hash: раньше кнопки «Назад»/«Вперёд» в браузере меняли
  // адрес, но экран не переключался — приложение выглядело зависшим.
  window.addEventListener('hashchange', () => {
    const route = window.location.hash.slice(1) || DEFAULT_ROUTE;
    const current = $all('.route').find((el) => !el.classList.contains('hidden'));
    if (current && current.id === 'route-' + route) return;
    showRoute(route);
  });

  const initialRoute = (window.location.hash || '#' + DEFAULT_ROUTE).slice(1);
  // Школа поднимается ДО первого экрана: экраны читают данные выбранной школы.
  initSchools()
    .catch((error) => console.error('pioneer-school: школы', error))
    .then(() => showRoute(initialRoute || DEFAULT_ROUTE));
});
