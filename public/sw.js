// Arcades on Acid hub service worker (JS47).
// HTML, API and navigations: network-first, so updates always show (cached copy only if offline).
// Static icons / audio / art: cache-first.
const VERSION = "aoa-hub-sw-v2"; // v2: drop v1 cached PNG art so the lighter WebP copies are fetched
const STATIC_CACHE = VERSION + "-static";
const PAGE_CACHE = VERSION + "-pages";
const PRECACHE = ["/icons/icon-192.png", "/icons/icon-512.png", "/apple-touch-icon.png", "/manifest.webmanifest"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const isStatic = (url) => /^\/(icons|art)\//.test(url.pathname) || /\.(png|jpg|jpeg|webp|svg|mp3|ogg|wav|m4a|woff2?)$/i.test(url.pathname) || url.pathname === "/apple-touch-icon.png";

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (isStatic(url)) {
    e.respondWith(caches.open(STATIC_CACHE).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }
  // network-first for HTML, API, scripts and styles
  e.respondWith(fetch(req).then((res) => {
    if (res && res.ok && !url.pathname.startsWith("/friend/") && (req.mode === "navigate" || url.pathname === "/" || url.pathname === "/tv")) {
      const copy = res.clone();
      caches.open(PAGE_CACHE).then((c) => c.put(req, copy));
    }
    return res;
  }).catch(async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    if (req.mode === "navigate") { const home = await caches.match("/"); if (home) return home; }
    return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
  }));
});
