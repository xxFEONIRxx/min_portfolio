// Skift versionen, når du udgiver nye filer.
const scope = self.registration.scope
const prefix = 'min-portfolio:' + new URL(scope).pathname + ':'
const cacheName = prefix + '1.2.0'
const files = [
  './', 'index.html', 'styles.css', 'app.js', 'pdf.js', 'app.webmanifest',
  'icon-180.png', 'icon-192.png', 'icon-512.png',
  'pdf/0.ttf', 'pdf/1.ttf', 'pdf/fonts.json', 'pdf/LICENSE.txt'
].map(path => new URL(path, scope).href)

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(files.map(url => new Request(url, {cache:'reload'})))))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  if (!files.includes(url.href)) return
  event.respondWith(caches.open(cacheName).then(async cache =>
    (await cache.match(url.href)) || fetch(request)))
})
