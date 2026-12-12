/* Tooling Job Log CREW LOG service worker (scope ./crew-log/).
   It only handles the crew log's own files, the shared screen/reader files in ../crew-demo/ and ../vendor/.
   Firebase traffic (googleapis.com, firebasestorage) is never touched, and it never reads the main app's data.
   v2.10.1 — opens fast on a weak signal:
     • Opening the app: the network gets NAV_WAIT_MS to answer. If it does, the fresh page is used (as before). If it doesn't,
       the saved copy opens straight away and the fresh files keep downloading in the background for next time.
     • A page that opened from the saved copy takes ALL its files from the saved copy, so one visit never mixes old and new files.
     • A page that opened from the network still asks the network for each file first, but waits at most FILE_WAIT_MS for it.
   Before this, every file waited on the network with no time limit, so a weak signal (not "no signal") left a blank screen. */
const VERSION = "tjl-crewlog-v2.10.1";
const NAV_WAIT_MS = 3000, FILE_WAIT_MS = 6000;
const savedLoads = new Set();   // client ids of pages that opened from the saved copy
const wait = (ms) => new Promise((r) => setTimeout(() => r(null), ms));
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
    const cache = await caches.open(VERSION), nav = req.mode === "navigate", key = nav ? "./index.html" : req;
    const saved = await cache.match(key, { ignoreSearch: true });
    const fresh = fetch(req, { cache: "no-cache" }).then((res) => { if (res.ok) cache.put(key, res.clone()); return res; });
    if (!saved) return fresh.catch(() => new Response("Offline and not saved yet.", { status: 503, headers: { "Content-Type": "text/plain" } }));
    const quiet = fresh.catch(() => null);
    if (nav) {
      const id = event.resultingClientId || "";
      const first = await Promise.race([quiet, wait(NAV_WAIT_MS)]);
      if (first && first.ok) { savedLoads.delete(id); return first; }
      if (id) { if (savedLoads.size > 40) savedLoads.clear(); savedLoads.add(id); }
      event.waitUntil(quiet);   // keep downloading the fresh page for next time
      return saved;
    }
    if (savedLoads.has(event.clientId)) { event.waitUntil(quiet); return saved; }
    const first = await Promise.race([quiet, wait(FILE_WAIT_MS)]);
    if (first && first.ok) return first;
    event.waitUntil(quiet);
    return saved;
  })());
});
