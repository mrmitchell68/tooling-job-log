/* Tooling Job Log CREW LOG service worker (scope ./crew-log/). Network first, cached copy when offline.
   It only handles the crew log's own files, the shared screen/reader files in ../crew-demo/ and ../vendor/.
   Firebase traffic (googleapis.com, firebasestorage) is never touched, and it never reads the main app's data. */
const VERSION = "tjl-crewlog-v2.9.36";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./core.js", "./ui.js", "./mold-profiles.js",
  "../crew-demo/reader.js", "../crew-demo/pendant.js", "../crew-demo/forms.js", "../crew-demo/app-logic.js",
  "../vendor/firebase-tjl.js", "../vendor/digits.json", "../vendor/proscan.js", "../vendor/pdf.min.js", "../vendor/pdf.worker.min.js",
  "../icons/icon-192.png", "../icons/icon-512.png", "../icons/icon-maskable-512.png", "../icons/favicon-64.png", "../icons/apple-touch-icon.png"];
const SHARED = ["/crew-demo/reader.js", "/crew-demo/pendant.js", "/crew-demo/forms.js", "/crew-demo/app-logic.js"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("tjl-crewlog-v") && k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.endsWith("/sw.js")) return;   // CDN (OCR engine, fonts) and Firebase: browser as usual
  if (/firebasestorage\.googleapis\.com$|\.firebasestorage\.app$|googleapis\.com$/.test(url.hostname)) return;   // never intercept Storage / Auth (Brave + download URLs)
  const scope = new URL("./", self.location.href).pathname, base = new URL("../", self.location.href).pathname, vendor = base + "vendor/", icons = base + "icons/";
  const shared = SHARED.some((p) => url.pathname === base + p.slice(1));
  if (!(url.pathname.startsWith(scope) || url.pathname.startsWith(vendor) || url.pathname.startsWith(icons) || shared)) return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION), key = req.mode === "navigate" ? "./index.html" : req;
    try {
      const res = await fetch(req, { cache: "no-cache" });
      if (res.ok) cache.put(key, res.clone());
      return res;
    } catch (e) {
      return (await cache.match(key, { ignoreSearch: true })) || new Response("Offline and not saved yet.", { status: 503, headers: { "Content-Type": "text/plain" } });
    }
  })());
});
