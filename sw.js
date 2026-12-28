// Bump for every release, including changes to existing files. The new worker
// waits until old clients close so their HTML and modules stay in sync.
const prefix = 'grove:' + self.registration.scope + ':';
const cacheName = prefix + '8';
const ids = ['notes', 'flags', 'riddles', 'map-quiz', 'thinking-gym'];
const files = [
  './index.html', './style.css', './manifest.webmanifest',
  './hub.js', './settings.js', './registry.js', './saves.js', './icons.js',
  './apps/notes.css', './apps/flags.css', './apps/flag-model.js', './apps/countries.js',
  './assets/countries.svg',
  './apps/map-quiz.css', './apps/map-model.js', './apps/map-regions.js', './apps/map-view.js',
  './assets/map-scenes.svg', './assets/map-shapes.json',
  './apps/riddles.css', './apps/riddle-model.js', './apps/riddle-bank.js',
  './apps/thinking-gym.css', './apps/gym-model.js', './apps/gym-deductions.js',
  './apps/gym-arguments.js', './apps/gym-numbers.js', './assets/gym-summit.svg',
  './assets/dm-sans.woff2', './assets/fraunces.woff2',
  './assets/grove.webp', './assets/logo.svg',
  './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png',
  ...ids.flatMap(id => ['./apps/' + id + '.js', './assets/' + id + '.svg']),
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(files.map(file => new Request(file, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  // Only look up our static assets. Never intercept GitHub calls or cache responses at runtime.
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const url = new URL(request.url);
  url.search = '';
  const key = url.href === self.registration.scope ? './index.html' : url.href;
  event.respondWith(caches.open(cacheName).then(async cache => await cache.match(key) || fetch(request)));
});
