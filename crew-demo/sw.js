/* Tooling Job Log CREW DEMO service worker (scope ./crew-demo/). Network first, cached copy when offline.
   It only handles the demo's own files and the shared vendor files; it never caches or reads the main app's data. */
const VERSION = "tjl-crewdemo-v2.9.22";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./reader.js", "./pendant.js", "./forms.js", "./app-core.js", "./app-logic.js", "./app-ui.js",
  "./icons/demo-192.png", "./icons/demo-512.png", "../vendor/jspdf.umd.min.js", "../vendor/html2canvas.min.js", "../vendor/digits.json", "../vendor/proscan.js"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("tjl-crewdemo-v") && k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.endsWith("/sw.js")) return;   // CDN (OCR engine, fonts): browser cache as usual
  const scope = new URL("./", self.location.href).pathname, vendor = new URL("../vendor/", self.location.href).pathname;
  if (!(url.pathname.startsWith(scope) || url.pathname.startsWith(vendor))) return;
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
