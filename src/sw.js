// Service worker (vite-plugin-pwa, injectManifest strategy).
// Precaches the app shell (workbox) and handles Web Push notifications
// for "new post" alerts sent by the notify-new-post Edge Function.

import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching'
import { clientsClaim, skipWaiting } from 'workbox-core'

// autoUpdate: pick up a new app version as soon as it is available.
self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

// Push message from the notify-new-post Edge Function.
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    /* malformed payload — ignore */
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'New post', {
      body: data.body || '',
      icon: 'icon.svg',
      data: { url: data.url || '/' },
    })
  )
})

// Clicking the notification focuses (or opens) the app on the new post.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const client of clients) {
        if ('focus' in client) {
          if (client.navigate) client.navigate(url)
          return client.focus()
        }
      }
      return self.clients.openWindow(url)
    })()
  )
})