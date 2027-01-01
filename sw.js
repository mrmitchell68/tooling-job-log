/* Tooling Job Log v2 service worker — offline app shell + CDN libraries. */
const VERSION = "tjl-v2.25.1";
// v2.9.1: the screen reader (onnxruntime-web + PaddleOCR models, ~27 MB from cdn.jsdelivr.net) is cached in LIB_CACHE on first scan.
const SHELL_CACHE = VERSION + "-shell";
const LIB_CACHE = "tjl-libs-v1";           // CDN libs are version-pinned, so this cache survives app updates
// ✨ Clean up: background-removal model + ONNX runtime (~56 MB, fetched in 4 MB chunks) are cached at RUNTIME on first use,
// in their own version-pinned cache — never in the precache, and kept across app updates.
const BG_CACHE = "tjl-bgmodel-v1";
const BG_HOSTS = ["staticimgly.com"];
const SHELL = [
  "./",
  "./index.html",
  "./login.js",
  "./team.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-64.png",
  "./icons/alert-photos.png",
  "./icons/alert-setting.png",
  "./icons/alert-backup.png",
  "./icons/alert-test.png",
  "./icons/alert-badge.png",
  "./bgworker.js",
  "./vendor/jspdf.umd.min.js",
  "./vendor/html2canvas.min.js",
  "./vendor/digits.json",
  "./vendor/proscan.js",
  "./vendor/tmcread.js",
  "./vendor/tmc-screens.json",
  "./fonts/BarlowSemiCondensed-Regular.ttf",
  "./fonts/BarlowSemiCondensed-Bold.ttf"
];
// Small libs precached best-effort at install. The big OCR engine + English data
// (~7 MB) are cached at runtime the first time OCR runs or when the app warms them.
const LIBS = [
  "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js",
  "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
  "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600;700&display=swap"
];
const CDN_HOSTS = ["cdn.jsdelivr.net", "cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    await shell.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })));
    const libs = await caches.open(LIB_CACHE);
    await Promise.all(LIBS.map(async (u) => {
      try {
        if (await libs.match(u)) return;
        const res = await fetch(u, { mode: "cors" });
        if (res.ok) await libs.put(u, res);
      } catch (e) { /* offline during install: fine, cached later */ }
    }));
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("tjl-v") && k !== SHELL_CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data === "skipWaiting") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // the worker script itself (update checks / "Check for update" version peek) always goes to the network
  if (/firebasestorage\.googleapis\.com$|\.firebasestorage\.app$/.test(url.hostname)) return;   // v2.9.21: never intercept Storage
  if (url.hostname === "www.googleapis.com") return;   // v2.9.22: Google Drive calls always go straight to Google (never cached)
  if (url.origin === self.location.origin && url.pathname.endsWith("/sw.js")) return;
  // v2.9.9: the crew viewer (./crew/) has its own service worker; never answer it with Allen's app
  if (url.origin === self.location.origin && url.pathname.indexOf("/crew/") >= 0) return;
  // v2.9.11: the crew demo (./crew-demo/) is a separate sample app with its own worker and demo-only storage
  if (url.origin === self.location.origin && url.pathname.indexOf("/crew-demo/") >= 0) return;
  // v2.9.18: the crew log (./crew-log/) is the crew's entry app with its own worker
  if (url.origin === self.location.origin && url.pathname.indexOf("/crew-log/") >= 0) return;
  // v2.10.1: Spec Photos (./spec-cam/) is its own page with its own worker. Without this line the first visit to it was answered
  // with the main app, and the Spec Photos page was then saved AS the main app's start page (the two swapped once each).
  if (url.origin === self.location.origin && url.pathname.indexOf("/spec-cam/") >= 0) return;

  // App navigation: serve cached shell instantly, refresh it in the background.
  if (req.mode === "navigate" && url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      const cached = await cache.match("./index.html") || await cache.match("./");
      const network = fetch(req).then((res) => {
        if (res.ok && (url.pathname.endsWith("/") || url.pathname.endsWith("/index.html"))) cache.put("./index.html", res.clone());
        return res;
      }).catch(() => null);
      if (cached) { event.waitUntil(network); return cached; }
      return (await network) || new Response("Offline and not cached yet.", { status: 503, headers: { "Content-Type": "text/plain" } });
    })());
    return;
  }

  // v2.11.1: the Firebase library (vendor/firebase-tjl.js) is never answered from an old saved copy. v2.11.0 shipped it with alerts (messaging),
  // but the older worker had saved the alerts-less copy and, matching on the path alone (ignoreSearch), kept handing it out. Network first
  // (revalidated, so it costs a 304 when unchanged); the saved copy is only the offline fallback.
  if(url.origin === self.location.origin && /\/vendor\/firebase-tjl\.js$/.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      try {
        const res = await fetch(req, { cache: "no-cache" });
        if (res && res.ok) { try { await cache.put(req, res.clone()); } catch (e) {} return res; }
      } catch (e) { /* offline */ }
      return (await cache.match(req, { ignoreSearch: true })) || new Response("", { status: 504 });
    })());
    return;
  }

  // Same-origin static files: cache first, update in background.
  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      const cached = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
      if (cached) { event.waitUntil(network); return cached; }
      return (await network) || new Response("", { status: 504 });
    })());
    return;
  }

  // Background-removal model/runtime (version-pinned URLs): cache first, only complete 200 responses are stored.
  if (BG_HOSTS.includes(url.hostname)) {
    event.respondWith((async () => {
      const cache = await caches.open(BG_CACHE);
      const cached = await cache.match(req.url);
      if (cached) return cached;
      try {
        const res = await fetch(req);
        if (res.ok && res.status === 200) cache.put(req.url, res.clone()).catch(() => {});
        return res;
      } catch (e) {
        return new Response("", { status: 504, statusText: "Offline" });
      }
    })());
    return;
  }

  // Version-pinned CDN libraries (incl. the background-removal JS), OCR engine/data and fonts: cache first.
  if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith((async () => {
      const cache = await caches.open(LIB_CACHE);
      const cached = await cache.match(req, { ignoreVary: true }) || await cache.match(req.url, { ignoreVary: true });
      if (cached) return cached;
      try {
        const res = await fetch(req);
        if (res.ok || res.type === "opaque") cache.put(req.url, res.clone()).catch(() => {});
        return res;
      } catch (e) {
        return new Response("", { status: 504, statusText: "Offline" });
      }
    })());
  }
});

/* ---------- v2.11.0 Alerts on this phone (Firebase Cloud Messaging web push) ----------
   The sender (Apps Script, see apps-script/fcm-alerts.gs) sends DATA-ONLY FCM messages, so this worker always builds the notification itself:
     data = {kind, title, body, url, tag, jobId, ack}
   Alerts are told apart by: title prefix (emoji + label), icon, tag, vibrate pattern and action buttons. Android Chrome gives a web app
   no separate sound per alert, so those five are what differ. Nothing here touches the job data or the caches. */
const ALERT_KINDS = {
  photos:   { label: "📷 Photos ready",    icon: "icons/alert-photos.png",  vibrate: [200, 100, 200],               tag: "tjl-photos",   actions: [{ action: "open", title: "Preview photos" }, { action: "later", title: "Later" }] },
  setting:  { label: "⚙️ Setting",         icon: "icons/alert-setting.png", vibrate: [120, 60, 120, 60, 120],       tag: "tjl-setting",  actions: [{ action: "open", title: "Review" }, { action: "later", title: "Later" }] },
  backup:   { label: "💾 Backup",          icon: "icons/alert-backup.png",  vibrate: [500],                         tag: "tjl-backup",   actions: [{ action: "open", title: "Open Backup" }, { action: "later", title: "Later" }] },
  followup: { label: "⏰ Reminder",         icon: "icons/alert-photos.png",  vibrate: [100, 50, 100, 50, 400],       tag: "tjl-followup", actions: [{ action: "open", title: "Open" }, { action: "later", title: "Later" }] },
  test:     { label: "✅ Test alert",       icon: "icons/alert-test.png",    vibrate: [80, 40, 80],                  tag: "tjl-test",     actions: [{ action: "open", title: "Open app" }] },
  info:     { label: "Job Log",            icon: "icons/icon-192.png",      vibrate: [150],                         tag: "tjl-info",     actions: [{ action: "open", title: "Open" }] }
};
function alertPayload(event) {
  let raw = {};
  try { raw = event.data ? event.data.json() : {}; } catch (e) { try { raw = { body: event.data.text() }; } catch (e2) { raw = {}; } }
  // FCM wraps data-only messages as {data:{...}}; a plain Web Push test or a notification-style message is also accepted.
  const d = Object.assign({}, raw.notification || {}, raw.data || {}, (raw.data || raw.notification) ? {} : raw);
  return d;
}
function alertFromData(d) {
  const kind = ALERT_KINDS[d.kind] ? d.kind : "info";
  const K = ALERT_KINDS[kind];
  const scope = self.registration.scope;
  const title = String(d.title ? K.label + " — " + d.title : K.label).slice(0, 120);
  const options = {
    body: String(d.body || "").slice(0, 400),
    icon: new URL(K.icon, scope).href,
    badge: new URL("icons/alert-badge.png", scope).href,
    tag: String(d.tag || (K.tag + (d.jobId ? "-" + d.jobId : ""))).slice(0, 80),
    renotify: true,
    vibrate: K.vibrate,
    actions: K.actions,
    requireInteraction: kind === "photos" || kind === "followup" || kind === "setting",
    timestamp: Date.now(),
    data: { kind: kind, url: String(d.url || "./"), jobId: String(d.jobId || ""), ack: String(d.ack || "") }
  };
  return { title: title, options: options };
}
self.addEventListener("push", (event) => {
  const a = alertFromData(alertPayload(event));
  event.waitUntil(self.registration.showNotification(a.title, a.options));
});
// The app's "Send test alert" button asks this worker to show a local test through the very same builder.
self.addEventListener("message", (event) => {
  const m = event.data;
  if (m && m.type === "tjl-test-alert") {
    const a = alertFromData({ kind: "test", title: "This phone", body: "Alerts are working. This test did not come from Firebase.", url: "./#/settings" });
    event.waitUntil(self.registration.showNotification(a.title, a.options));
  }
});
self.addEventListener("notificationclick", (event) => {
  const n = event.notification, data = n.data || {};
  n.close();
  if (event.action === "later") return;
  event.waitUntil((async () => {
    // Tell the Apps Script sender this alert was seen, so it does not send its one follow-up. Fire and forget.
    if (data.ack && /^https:\/\/script\.google(usercontent)?\.com\//.test(data.ack)) { try { await fetch(data.ack, { mode: "no-cors", cache: "no-store" }); } catch (e) { /* offline: the follow-up may still be sent */ } }
    const target = new URL(data.url || "./", self.registration.scope);
    const inScope = target.href.indexOf(self.registration.scope) === 0;
    const hash = inScope ? target.hash : "";
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.indexOf(self.registration.scope) === 0) {
        try { await w.focus(); } catch (e) {}
        w.postMessage({ type: "tjl-open", hash: hash });
        return;
      }
    }
    await self.clients.openWindow(inScope ? target.href : self.registration.scope);
  })());
});
