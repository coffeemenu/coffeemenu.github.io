/* The old address's service worker, replaced by this one: it clears the old offline copy and removes itself, so phones
   that saved the site get the redirect page instead of the cached menu. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k))))
  .then(() => self.registration.unregister()).then(() => self.clients.matchAll({ type: "window" }))
  .then(cs => cs.forEach(c => c.navigate(c.url)))));
