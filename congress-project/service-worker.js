// Congress Project — service worker модуля.
// Имя кэша привязано к версии модуля: при выпуске новой версии достаточно
// поднять APP_VERSION, и вернувшийся пользователь получит свежую оболочку,
// а не бесконечно закэшированную старую.
/* ВЕРСИЯ БЕРЁТСЯ ИЗ ЕДИНОГО ИСТОЧНИКА (28.08.2026, приём Клиндария).
   Раньше число дублировалось здесь и в shared/version.js: при каждом выпуске
   правились два места, а расхождение ловил гейт — но только если его
   запустили. Побочный выигрыш важнее самого дедупа: браузер при проверке
   обновления сверяет не только sw.js, но и импортированные им скрипты,
   поэтому ЛЮБОЙ выпуск, поднявший версию в реестре, сам инвалидирует кэш
   этого модуля. Запасное '0' — на случай, если импорт не удался: имя кэша
   всё равно должно получиться строкой, иначе SW не установится вовсе. */
importScripts('../shared/version.js');
importScripts('../shared/offline-check.js'); // самопроверка офлайн-готовности (аудит 03, P1-5)
importScripts('../shared/precache-manifest.js', '../shared/precache.js'); // перенос неизменённых файлов при установке (аудит 04, вариант A)
const APP_VERSION=(self.CW_MODULES&&self.CW_MODULES['congress-project']?self.CW_MODULES['congress-project'].version:'0');
const CACHE='congress-pwa-v'+APP_VERSION+'-hub-'+self.CW_VERSION;
// Cache Storage общий на origin: удаляем только СВОИ кэши по префиксу, иначе
// активация этого SW стирала офлайн-кэши хаба и остальных модулей.
const CACHE_PREFIX='congress-pwa-';
const ASSETS=['./','./index.html','./styles.css','./manifest.json','./favicon-32.png','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png',
// Общий слой (стили + шрифты) — index.html ссылается на ../shared/style.css.
'../shared/style.css','../shared/nav.js',
'../shared/theme.js','../shared/backup.js',
'../shared/fonts/noto-sans-latin-400-normal.woff2','../shared/fonts/noto-sans-latin-ext-400-normal.woff2','../shared/fonts/noto-sans-cyrillic-400-normal.woff2',
'../shared/fonts/noto-sans-latin-500-normal.woff2','../shared/fonts/noto-sans-latin-ext-500-normal.woff2','../shared/fonts/noto-sans-cyrillic-500-normal.woff2',
'../shared/fonts/noto-sans-latin-700-normal.woff2','../shared/fonts/noto-sans-latin-ext-700-normal.woff2','../shared/fonts/noto-sans-cyrillic-700-normal.woff2',
'../shared/fonts/noto-sans-latin-400-italic.woff2','../shared/fonts/noto-sans-latin-ext-400-italic.woff2','../shared/fonts/noto-sans-cyrillic-400-italic.woff2',
'../shared/fonts/noto-sans-latin-700-italic.woff2','../shared/fonts/noto-sans-latin-ext-700-italic.woff2','../shared/fonts/noto-sans-cyrillic-700-italic.woff2',
'./js/main.js','./js/mobile.js','./js/screens.js','./js/doclang-chip.js',
'./js/topbar-menu.js','./js/state.js','./js/render.js','./js/degraded.js','./js/tasks.js','./js/congress.js','./js/directories.js','./js/dir-logic.js','./js/dir-list.js','./js/combo.js','./js/speaker-card.js',
'./js/archive-logic.js','./js/archive-congress.js','./js/letters.js','./js/batch-pdf.js','./js/plan.js','./js/plan-fit.js','./js/printing.js','./js/backup.js',
'./js/utils.js','./js/dom.js','./js/icons.js','./js/i18n.js','./js/matching.js',
'./js/pdf-import.js','./js/jw-search.js','./js/pdf-extract.js','./js/pdf-program.js','./js/pdf-glyphs.js','../shared/vendor/pdf.min.js','../shared/vendor/pdf.worker.min.js',
// Локализация: словарь модуля и общий слой хаба. Без них офлайн-запуск
// остался бы без переводов, а js/i18n.js — без CWI18n.
'./i18n/dict.js','../shared/i18n.js',
  '../shared/sender.js',
  '../shared/persist.js',
  '../shared/state.js',
  '../shared/parked.js',
  '../shared/snapshots.js',
  '../shared/templates.js','../shared/templates/namespaces.js','../shared/templates/builtin.js',
  // Редактор шаблонов в окне: без него офлайн кнопка «Шаблон для всех» молчала бы.
  '../shared/templates/variables.js','../shared/i18n/doceditor.js',
  '../shared/doc-format.js','../shared/doc-surface.js','../shared/doc-editor.js','../shared/doc-editor.css',
  '../shared/documents.js','../shared/print.js','../shared/pdfstack.js','../shared/vendor/jspdf.umd.min.js','../shared/fonts/noto-sans-pdf-regular.js','../shared/fonts/noto-sans-pdf-bold.js','../shared/fonts/noto-sans-pdf-italic.js','../shared/fonts/noto-sans-pdf-bolditalic.js',
  '../shared/db.js',
  '../shared/archive.js',
  '../shared/serviceyear.js',
  '../shared/directory.js',
  '../shared/escape.js','../shared/dates.js','../shared/doclang.js','../shared/docsview.js','../shared/i18n/common.js','../shared/dialog.js','../shared/combobox.js','../shared/version.js','../shared/summary.js','../shared/errors.js',
  '../shared/update.js'];

self.CWOfflineCheck.listen('congress-project',APP_VERSION,CACHE,ASSETS);

self.addEventListener('install',e=>e.waitUntil(
  self.CWPrecache.install({cacheName:CACHE,urls:ASSETS,prefix:CACHE_PREFIX,root:'../'})
));

// Досрочная активация — только по явной просьбе пользователя (кнопка
// «Обновить» из shared/update.js). skipWaiting() на установке убран
// намеренно: он подменял ассеты под уже открытой страницей.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data && event.data.type === 'CW_VERSION' && event.ports && event.ports[0]) event.ports[0].postMessage({module:'congress-project',version:APP_VERSION,hub:self.CW_VERSION});
});

self.addEventListener('activate',e=>e.waitUntil(
  caches.keys()
    .then(keys=>Promise.all(keys.filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim())
));

// Чтение строго из СВОЕГО кэша.
//
// Раньше здесь стоял глобальный `caches.match()`, который перебирает ВСЕ кэши
// origin в порядке их создания. Общие файлы (`../shared/style.css` и остальной
// общий слой) лежат под тем же URL ещё и в кэше хаба, и в кэшах соседних
// модулей — модуль мог получить чужую копию. Это подрывало правило «поднял
// `shared/*` — патч-бампи модули»: бамп меняет имя СВОЕГО кэша, а глобальный
// поиск всё равно мог отдать старый файл соседа.
//
// Условие корректности: каждый общий файл, который модуль подключает, обязан
// лежать в его собственном прекэше — это стережёт `check-shared-precache.mjs`.
// Образец — `matchOwn` в `circuit-planner/sw.js` (там кэшей два, здесь один).
async function matchOwn(request) {
  const cache = await caches.open(CACHE);
  return cache.match(request);
}

self.addEventListener('fetch',e=>{
  const request=e.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;

  e.respondWith((async()=>{
    const cached=await matchOwn(request);
    if(cached)return cached;
    try{
      return await fetch(request);
    }catch(err){
      // Офлайн-фолбэк только для переходов по страницам. Раньше index.html
      // отдавался в ответ на ЛЮБОЙ неудавшийся запрос — включая .js и .css,
      // из-за чего браузер получал HTML вместо скрипта и приложение падало
      // с невнятной ошибкой парсинга вместо честной сетевой ошибки.
      if(request.mode==='navigate'){
        const shell=await matchOwn('./index.html');
        if(shell)return shell;
      }
      return Response.error();
    }
  })());
});
