// Self-destructing service worker.
// The previous Gatsby site registered an offline worker at this path. This
// replaces it: clear its caches, unregister, and reload open tabs onto the
// current site.
self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheKeys = await caches.keys()
      await Promise.all(cacheKeys.map((key) => caches.delete(key)))
      await self.registration.unregister()
      const windowClients = await self.clients.matchAll({ type: 'window' })
      await Promise.all(
        windowClients.map((client) => client.navigate(client.url))
      )
    })()
  )
})
