// Назначения — service worker модуля.
//
// Исходный автономный бланк использовал кэш без префикса
// ('pryznachennia-cache-v10') и «удаляй всё, кроме своего» на активации.
// Внутри хаба это стирало бы офлайн-кэши остальных модулей: Cache Storage
// общий на весь origin. Здесь, как и в остальных модулях, удаляются строго
// свои кэши по префиксу.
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
const APP_VERSION = (self.CW_MODULES && self.CW_MODULES['appointments']
  ? self.CW_MODULES['appointments'].version
  : '0');
const CACHE_PREFIX = 'appointments-cache-v';
const CACHE_NAME = CACHE_PREFIX + APP_VERSION + '-hub-' + self.CW_VERSION;

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/app.js',
  './i18n/dict.js',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  // Общий слой хаба. Без него офлайн-запуск теряет стили, кнопку возврата
  // и падает на CWI18n undefined.
  '../shared/style.css',
  '../shared/nav.js',
  '../shared/theme.js',
  '../shared/version.js',
  '../shared/errors.js',
  '../shared/update.js',
  '../shared/i18n.js',
  '../shared/sender.js',
  '../shared/state.js',
  '../shared/parked.js',
  '../shared/db.js',
  '../shared/escape.js',
  '../shared/dates.js',
  '../shared/doclang.js',
  '../shared/print.js',
  '../shared/i18n/common.js',
  '../shared/dialog.js',
  '../shared/fonts/noto-sans-latin-400-normal.woff2',
  '../shared/fonts/noto-sans-latin-ext-400-normal.woff2',
  '../shared/fonts/noto-sans-cyrillic-400-normal.woff2',
  '../shared/fonts/noto-sans-latin-500-normal.woff2',
  '../shared/fonts/noto-sans-latin-ext-500-normal.woff2',
  '../shared/fonts/noto-sans-cyrillic-500-normal.woff2',
  '../shared/fonts/noto-sans-latin-700-normal.woff2',
  '../shared/fonts/noto-sans-latin-ext-700-normal.woff2',
  '../shared/fonts/noto-sans-cyrillic-700-normal.woff2',
  '../shared/fonts/noto-sans-latin-400-italic.woff2',
  '../shared/fonts/noto-sans-latin-ext-400-italic.woff2',
  '../shared/fonts/noto-sans-cyrillic-400-italic.woff2',
  '../shared/fonts/noto-sans-latin-700-italic.woff2',
  '../shared/fonts/noto-sans-latin-ext-700-italic.woff2',
  '../shared/fonts/noto-sans-cyrillic-700-italic.woff2',
];

self.CWOfflineCheck.listen('appointments', APP_VERSION, CACHE_NAME, ASSETS);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    await self.CWPrecache.install({ cacheName: CACHE_NAME, urls: ASSETS, prefix: CACHE_PREFIX, root: '../' });
  })());
});

// Досрочная активация — только по явной просьбе пользователя (кнопка
// «Обновить» из shared/update.js). skipWaiting() на установке убран
// намеренно: он подменял ассеты под уже открытой страницей.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data && event.data.type === 'CW_VERSION' && event.ports && event.ports[0]) event.ports[0].postMessage({ module: 'appointments', version: APP_VERSION, hub: self.CW_VERSION });
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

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
  const cache = await caches.open(CACHE_NAME);
  return cache.match(request);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  event.respondWith((async () => {
    const cached = await matchOwn(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && url.origin === self.location.origin) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    } catch (_) {
      if (request.mode === 'navigate') {
        const shell = await matchOwn('./index.html');
        if (shell) return shell;
      }
      return Response.error();
    }
  })());
});
