/* Pocket Beasts service worker.
 *
 * Bump VERSION for every release so activate() clears the previous cache.
 * Navigation is network-first (players get a new build when online) and falls
 * back to the cached shell offline. Hashed Vite assets are cache-first.
 */
const VERSION = '1.1.0'
const CACHE = `pocket-beasts-crimson-${VERSION}`
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon-180.png',
]

async function precache() {
  const cache = await caches.open(CACHE)
  await cache.addAll(SHELL)
  // The hashed JS/CSS names are only known after a build; read them from the
  // shell we just cached so the very first visit is enough for offline play.
  try {
    const response = await fetch('./index.html', { cache: 'reload' })
    if (!response.ok) return
    const html = await response.text()
    const urls = new Set()
    const pattern = /(?:src|href)="([^"]+)"/g
    let match
    while ((match = pattern.exec(html))) {
      const url = match[1]
      if (!url.startsWith('./') && !url.startsWith('/')) continue
      if (url.endsWith('.html')) continue
      urls.add(url)
    }
    await Promise.all(
      [...urls].map(async (url) => {
        try {
          const asset = await fetch(url, { cache: 'reload' })
          if (asset.ok) await cache.put(url, asset)
        } catch {
          /* an optional asset failing must not stop installation */
        }
      }),
    )
  } catch {
    /* offline install can still serve the shell next time */
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('pocket-beasts-crimson-') && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request)
          const cache = await caches.open(CACHE)
          await cache.put('./index.html', fresh.clone())
          return fresh
        } catch {
          const cache = await caches.open(CACHE)
          return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error()
        }
      })(),
    )
    return
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      const hit = await cache.match(request)
      if (hit) return hit
      try {
        const response = await fetch(request)
        if (response.ok) await cache.put(request, response.clone())
        return response
      } catch {
        return Response.error()
      }
    })(),
  )
})
