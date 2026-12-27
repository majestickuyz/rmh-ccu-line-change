const CACHE_NAME = 'ccu-line-change-v10-0aa1c1317e'
const PRECACHE_URLS = [
  "./",
  "./assets/index-D49rC8dm.js",
  "./assets/index-S-rp4F_7.css",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon.svg",
  "./index.html",
  "./manifest.webmanifest"
]

function scopedUrl(path) {
  return new URL(path, self.registration.scope).href
}

function isAppShellPath(pathname) {
  const scopePath = new URL('./', self.registration.scope).pathname
  const indexPath = new URL('./index.html', self.registration.scope).pathname
  const scopeRoot = scopePath.endsWith('/') ? scopePath.slice(0, -1) : scopePath
  return pathname === scopePath || pathname === scopeRoot || pathname === indexPath
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS.map((path) => scopedUrl(path))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('ccu-line-change-') && key !== CACHE_NAME)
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

  event.respondWith(respondFromCache(request, url))
})

async function matchShell(cache) {
  return (await cache.match(scopedUrl('./index.html'))) || (await cache.match(scopedUrl('./')))
}

async function respondFromCache(request, url) {
  const cache = await caches.open(CACHE_NAME)
  const cached = await matchCached(cache, request, url)
  if (cached) return cached

  try {
    const response = await fetch(request)
    if (response && response.ok) {
      cache.put(request, response.clone())
    }
    return response
  } catch (error) {
    if (request.mode === 'navigate') {
      const shell = await matchShell(cache)
      if (shell) return shell
    }
    throw error
  }
}

async function matchCached(cache, request, url) {
  const exact = await cache.match(request)
  if (exact) return exact

  if (request.mode === 'navigate' || isAppShellPath(url.pathname)) {
    return matchShell(cache)
  }

  return cache.match(url.href)
}
