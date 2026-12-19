/* TEST COPY of the PR 121 service worker, scope /preview-app/ only. */
/* Home Coffee Bar service worker: works offline, always prefers the newest page when online. */
const V = "hcbtest-1797638632";
// The menu page holds every recipe, so caching "/" is what makes recipes work offline.
const SHELL = ["/preview-app/", "/preview-app/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png", "/favicon.svg"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("hcbtest-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const fromCache = req => caches.match(req, { ignoreSearch: req.mode === "navigate" });
// Network first, but a slow connection (café or kitchen wifi) shouldn't keep the app on a blank screen:
// after 3.5 s the saved copy is shown, and the fresh page still goes into the cache for next time.
const fresh = (req, save) => new Promise(resolve => {
  let done = false; const use = r => { if (!done) { done = true; resolve(r); } };
  const net = fetch(req).then(r => { if (r.ok && save) { const c = r.clone(); caches.open(V).then(x => x.put("/preview-app/", c)); } return r; });
  const t = setTimeout(() => fromCache("/preview-app/").then(hit => { if (hit) use(hit); }), 3500);
  net.then(r => { clearTimeout(t); use(r); }, () => { clearTimeout(t); fromCache("/preview-app/").then(hit => use(hit || Response.error())); });
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.origin === self.location.origin && url.pathname.startsWith("/admin")) return; // owner page: never cached
  const same = url.origin === self.location.origin;
  // a shared drink link (/drink/<name>/) opened offline: go straight to that drink in the saved menu
  const dm = same && req.mode === "navigate" && url.pathname.match(/^\/drink\/([a-z0-9-]+)\/?$/);
  if (dm) { e.respondWith(fetch(req).catch(() => Response.redirect("/preview-app/?d=" + dm[1], 302))); return; }
  // the page itself: network first so updates arrive at once, cached copy when offline or slow
  if (req.mode === "navigate" || (same && (url.pathname === "/preview-app/" || url.pathname.endsWith(".html")))) {
    const isMenu = same && (url.pathname === "/preview-app/" || url.pathname === "/preview-app/index.html");
    e.respondWith(isMenu ? fresh(req, true) : fetch(req).catch(() => fromCache("/preview-app/")));
    return;
  }
  // voice clips, icons, pictures, 3D library and fonts: cache first, fill the cache as they are used
  const cacheable = (same && /\/(voice\/.*\.mp3|.*\.(png|jpg|svg|webp|webmanifest))$/.test(url.pathname)) || url.hostname === "cdn.jsdelivr.net" || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!cacheable) return; // database, suggestions and everything else go straight to the network
  e.respondWith(fromCache(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === "opaque") { const c = r.clone(); caches.open(V).then(x => x.put(req, c)); } return r; })));
});
