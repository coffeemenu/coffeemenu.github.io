/* Home Coffee Bar service worker: works offline, always prefers the newest page when online. */
const V = "hcb-1797465639";
const SHELL = ["/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png", "/favicon.svg"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const fromCache = req => caches.match(req, { ignoreSearch: req.mode === "navigate" });
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.origin === self.location.origin && url.pathname.startsWith("/admin")) return; // owner page: never cached
  const same = url.origin === self.location.origin;
  // the page itself: network first so updates arrive at once, cached copy when offline
  if (req.mode === "navigate" || (same && (url.pathname === "/" || url.pathname.endsWith(".html")))) {
    e.respondWith(fetch(req).then(r => { if (r.ok && (url.pathname === "/" || url.pathname === "/index.html")) { const c = r.clone(); caches.open(V).then(x => x.put("/", c)); } return r; }).catch(() => fromCache("/")));
    return;
  }
  // voice clips, icons, 3D library and fonts: cache first, fill the cache as they are used
  const cacheable = (same && /\/(voice\/.*\.mp3|.*\.(png|svg|webp|webmanifest))$/.test(url.pathname)) || url.hostname === "cdn.jsdelivr.net" || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!cacheable) return; // database, suggestions and everything else go straight to the network
  e.respondWith(fromCache(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === "opaque") { const c = r.clone(); caches.open(V).then(x => x.put(req, c)); } return r; })));
});
