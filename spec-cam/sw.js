/* Spec Photos Camera service worker (scope ./spec-cam/). It only handles this page's own files.
   Uploads and the parts list (script.google.com) are never touched, and it never reads the main app's data.
   Opening the page: the network gets NAV_WAIT_MS to answer. If it does, the fresh page is used and saved. If it doesn't
   (weak or no signal), the saved copy opens straight away and the fresh page keeps downloading for next time. */
const VERSION = "tjl-speccam-v1";
const NAV_WAIT_MS = 3000;
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png"];
const wait = (ms) => new Promise((r) => setTimeout(() => r(null), ms));
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("tjl-speccam-") && k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url), scope = new URL("./", self.location.href).pathname;
  if (url.origin !== self.location.origin || !url.pathname.startsWith(scope) || url.pathname.endsWith("/sw.js")) return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION), nav = req.mode === "navigate", key = nav ? "./index.html" : req;
    const saved = await cache.match(key, { ignoreSearch: true });
    const fresh = fetch(req, { cache: "no-cache" }).then((res) => { if (res.ok) cache.put(key, res.clone()); return res; });
    if (!saved) return fresh.catch(() => new Response("Offline and not saved yet.", { status: 503, headers: { "Content-Type": "text/plain" } }));
    const quiet = fresh.catch(() => null);
    if (!nav) { event.waitUntil(quiet); return saved; }   // icons and manifest: saved copy now, refresh behind
    const first = await Promise.race([quiet, wait(NAV_WAIT_MS)]);
    if (first && first.ok) return first;
    event.waitUntil(quiet);
    return saved;
  })());
});
