const VERSION = "e34c1ecc97cc"
const SHELL = ["./","index.html","manifest.webmanifest","icons/apple-touch-icon.png","icons/favicon-32.png","icons/icon-192.png","icons/icon-512.png","assets/index-S5spBDl9.js","assets/Taamey_D-bihOuXVQ.woff2","assets/frank-ruhl-libre-hebrew-400-normal-D1SqjNdY.woff2","assets/frank-ruhl-libre-hebrew-800-normal-BL6BESiZ.woff2","assets/ibm-plex-sans-hebrew-hebrew-400-normal-DtcEHBoE.woff2","assets/ibm-plex-sans-hebrew-hebrew-600-normal-C_LU4WLU.woff2","assets/ibm-plex-sans-hebrew-latin-400-normal-LNOA4mnG.woff2","assets/ibm-plex-sans-hebrew-latin-600-normal-D8In27CT.woff2","assets/index-n9CeYB25.css"]
const BOOKS = ["Deuteronomy","Exodus","Genesis","Leviticus","Numbers"]
/*
 * Service worker, so the app opens and reads offline once installed.
 * Not bundled: vite.config.js copies it to dist/sw.js and puts VERSION and SHELL (this build's files) above it.
 *  - The app shell is cached on install, per build, and served from the cache.
 *  - The texts (data/*.json) are kept in their own cache across builds: served from the cache, refreshed in the background.
 *    All five books are fetched after install, so every portion can be read without a connection.
 */
/* global VERSION, SHELL, BOOKS */
const SHELL_CACHE = `shell-${VERSION}`
const DATA_CACHE = 'data-v1'
const url = (path) => new URL(path, self.registration.scope).href

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL.map(url))).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('shell-') && key !== SHELL_CACHE) await caches.delete(key)
    await self.clients.claim()
    // Not needed to start, so it must not fail the install
    const data = await caches.open(DATA_CACHE)
    await Promise.all(BOOKS.map(async (b) => {
      const u = url(`data/${b}.json`)
      if (!(await data.match(u))) await data.add(u).catch(() => {})
    }))
  })())
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    // The newest page when the network answers, the cached one when it is gone or slower than 3 seconds
    event.respondWith((async () => {
      const cached = await caches.match(url('index.html'))
      const net = fetch(req)
      if (!cached) return net
      const slow = new Promise((resolve) => setTimeout(resolve, 3000, cached))
      return Promise.race([net.catch(() => cached), slow])
    })())
    return
  }

  if (new URL(req.url).pathname.includes('/data/')) {
    event.respondWith((async () => {
      const cache = await caches.open(DATA_CACHE)
      const hit = await cache.match(req, { ignoreSearch: true })
      const fresh = fetch(req).then((res) => {
        if (res.ok) cache.put(req, res.clone())
        return res
      })
      if (hit) { event.waitUntil(fresh.catch(() => {})); return hit }
      return fresh
    })())
    return
  }

  event.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)))
})
