/* Tooling Job Log crew viewer service worker (scope ./crew/). Network first for the app code so the crew always gets Allen's latest
   version, with the cached copy as the offline fallback. Firebase traffic (googleapis.com) is never touched. */
const VERSION = "tjl-crew-v2.9.25";
const CACHE = VERSION;
const SHELL = [
  "./", "./index.html", "./manifest.webmanifest",
  "../index.html", "../vendor/firebase-tjl.js", "../vendor/jspdf.umd.min.js", "../vendor/html2canvas.min.js", "../vendor/proscan.js",
  "../fonts/BarlowSemiCondensed-Regular.ttf", "../fonts/BarlowSemiCondensed-Bold.ttf",
  "../icons/icon-192.png", "../icons/icon-512.png", "../icons/icon-maskable-512.png", "../icons/favicon-64.png", "../icons/apple-touch-icon.png"
];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("tjl-crew-v") && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
function isCode(url) { return url.pathname.endsWith("/") || url.pathname.endsWith(".html") || url.pathname.endsWith(".webmanifest"); }
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (/firebasestorage\.googleapis\.com$|\.firebasestorage\.app$/.test(url.hostname)) return;   // v2.9.21: never intercept Storage (download URLs / getBlob)
  if (url.origin === self.location.origin) {
    if (url.pathname.endsWith("/sw.js")) return;
    if (req.mode === "navigate" || isCode(url)) {
      event.respondWith((async () => {
        const cache = await caches.open(CACHE);
        try {
          const res = await fetch(req, { cache: "no-cache" });
          if (res.ok) cache.put(req.mode === "navigate" ? "./index.html" : req, res.clone());
          return res;
        } catch (e) {
          return (await cache.match(req.mode === "navigate" ? "./index.html" : req, { ignoreSearch: true })) || new Response("Offline and not saved yet.", { status: 503, headers: { "Content-Type": "text/plain" } });
        }
      })());
      return;
    }
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
      if (cached) { event.waitUntil(network); return cached; }
      return (await network) || new Response("", { status: 504 });
    })());
    return;
  }
  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(req.url);
      if (cached) return cached;
      try { const res = await fetch(req); if (res.ok || res.type === "opaque") cache.put(req.url, res.clone()); return res; }
      catch (e) { return new Response("", { status: 504 }); }
    })());
  }
});
