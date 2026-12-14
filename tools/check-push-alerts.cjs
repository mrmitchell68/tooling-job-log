// v2.11.0 checks for the Firebase push alerts: service worker handlers, bundle exports, Firestore rules, VAPID wiring, Apps Script sender.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

(async () => {
// --- service worker: run sw.js in a sandbox and fire push / click events
const listeners = {}, shown = [], opened = [], fetched = [], posted = [];
let windows = [];
const self_ = {
  addEventListener: (n, f) => { listeners[n] = f; },
  registration: { scope: "https://mrmitchell68.github.io/tooling-job-log/", showNotification: (t, o) => { shown.push({ t, o }); return Promise.resolve(); } },
  clients: { matchAll: async () => windows, openWindow: async (u) => { opened.push(u); }, claim: async () => {} },
  skipWaiting: () => {}
};
const ctx = vm.createContext({ self: self_, URL, console, caches: { open: async () => ({ addAll: async () => {}, put: async () => {}, match: async () => null }), keys: async () => [], delete: async () => true, match: async () => null },
  fetch: async (u) => { fetched.push(String(u)); return { ok: true }; }, Promise, Date });
vm.runInContext(read("sw.js"), ctx);
assert.match(read("sw.js"), /const VERSION = "tjl-v2\.\d+\.\d+"/);
assert(listeners.push && listeners.notificationclick && listeners.message, "push, notificationclick and message handlers exist");
const push = async (data) => { const p = []; listeners.push({ data: { json: () => ({ data }), text: () => "" }, waitUntil: (x) => p.push(x) }); await Promise.all(p); return shown[shown.length - 1]; };
const looks = {};
for (const kind of ["photos", "setting", "backup", "followup", "test"]) {
  const n = await push({ kind, title: "Hood", body: "b", jobId: "j9" });
  looks[kind] = n;
  assert(n.t.endsWith("— Hood") && !n.t.startsWith("Hood"), kind + " title is prefixed: " + n.t);
  assert(n.o.icon.startsWith("https://mrmitchell68.github.io/tooling-job-log/icons/alert-"), kind + " icon");
  assert(Array.isArray(n.o.vibrate) && n.o.actions.length >= 1 && n.o.tag, kind + " vibrate / actions / tag");
}
const uniq = (f) => new Set(Object.values(looks).map(f)).size;
assert.equal(uniq(n => n.t.split(" — ")[0]), 5, "every kind has its own title prefix");
assert.equal(uniq(n => n.o.tag), 5, "every kind has its own tag");
assert.equal(uniq(n => JSON.stringify(n.o.vibrate)), 5, "every kind has its own vibrate pattern");
assert.equal((await push({ title: "x" })).t.startsWith("Job Log"), true, "unknown kind falls back to info");
assert.equal((await push({ kind: "photos", title: "T", tag: "mine" })).o.tag, "mine", "sender can set the tag");
// the app's local test button
await new Promise(res => { listeners.message({ data: { type: "tjl-test-alert" }, waitUntil: (x) => x.then(res) }); });
assert(shown[shown.length - 1].t.startsWith("✅ Test alert"));
// notificationclick
const click = async (data, action) => { const p = []; let closed = false; listeners.notificationclick({ notification: { data, close: () => { closed = true; } }, action: action || "", waitUntil: (x) => p.push(x) }); await Promise.all(p); assert(closed); };
windows = [];
await click({ url: "https://mrmitchell68.github.io/tooling-job-log/#/settings", ack: "https://script.google.com/macros/s/AAA/exec?action=ack&id=1" });
assert.deepEqual(opened, ["https://mrmitchell68.github.io/tooling-job-log/#/settings"]);
assert.equal(fetched.length, 1, "ack ping goes to Apps Script only");
await click({ url: "./", ack: "https://evil.example/x" }); assert.equal(fetched.length, 1, "no ping to other hosts");
windows = [{ url: "https://mrmitchell68.github.io/tooling-job-log/", focus: async () => {}, postMessage: (m) => posted.push(m) }];
await click({ url: "https://mrmitchell68.github.io/tooling-job-log/#/settings" }); assert.equal(JSON.stringify(posted[0]), JSON.stringify({ type: "tjl-open", hash: "#/settings" }));
const before = opened.length + posted.length; await click({ url: "./" }, "later"); assert.equal(opened.length + posted.length, before, '"Later" button only dismisses');
await click({ url: "https://evil.example/" }); assert.equal(posted[1].hash, "", "off-site URLs never navigate the app");
// every file the SW precaches exists
for (const m of read("sw.js").matchAll(/"\.\/(icons\/[^"]+)"/g)) assert(fs.existsSync(path.join(root, m[1])), "missing " + m[1]);

// --- v2.11.1: the Firebase library is never answered from an old saved copy (the v2.11.0 "missing the alerts library" bug)
{
  const base = "https://mrmitchell68.github.io/tooling-job-log/";
  self_.location = new URL(base);
  const store = new Map();
  const norm = (u, ign) => { const x = new URL(typeof u === "string" ? u : u.url); if (ign) x.search = ""; return x.href; };
  ctx.caches = { open: async () => ({
    put: async (r, res) => { store.set(norm(r), res); },
    match: async (r, o) => { const k = norm(r, o && o.ignoreSearch); for (const [u, v] of store) if (norm(u, o && o.ignoreSearch) === k) return v; return undefined; },
    addAll: async () => {} }), keys: async () => [], delete: async () => true, match: async () => undefined };
  const fire = async (path) => { let out; listeners.fetch({ request: { method: "GET", url: base + path, mode: "no-cors" }, respondWith: (p) => { out = p; }, waitUntil: () => {} }); return out && (await out); };
  store.set(base + "vendor/firebase-tjl.js", { ok: true, body: "OLD-NO-MESSAGING", clone() { return this; } });
  ctx.fetch = async () => ({ ok: true, body: "NEW-WITH-MESSAGING", clone() { return this; } });
  assert.equal((await fire("vendor/firebase-tjl.js?v=2.11.1")).body, "NEW-WITH-MESSAGING", "online: the fresh library wins over the old saved copy");
  store.clear(); store.set(base + "vendor/firebase-tjl.js", { ok: true, body: "SAVED", clone() { return this; } });
  ctx.fetch = async () => { throw new Error("offline"); };
  assert.equal((await fire("vendor/firebase-tjl.js?v=2.11.1")).body, "SAVED", "offline: the saved copy is the fallback");
  store.clear(); store.set(base + "vendor/digits.json", { ok: true, body: "CACHED", clone() { return this; } });
  ctx.fetch = () => new Promise(() => {});
  assert.equal((await fire("vendor/digits.json")).body, "CACHED", "other files stay cache-first");
}

// --- bundle exports Firebase Messaging next to the old exports
const bctx = { console }; bctx.window = bctx; bctx.self = bctx; vm.createContext(bctx);
vm.runInContext(read("vendor/firebase-tjl.js"), bctx);
const ex = bctx.TJLFirebase; assert(ex, "window.TJLFirebase exists");
for (const k of ["initializeApp", "initializeAuth", "initializeFirestore", "getStorage", "getMessaging", "getToken", "deleteToken", "isSupported"]) assert.equal(typeof ex[k], "function", "bundle exports " + k);

// --- Firestore rules
const rules = read("firestore.rules");
const blk = rules.slice(rules.indexOf("match /ownerPush/{uid}"));
assert(blk.includes("isOwner()") && /allow read, delete/.test(blk) && /allow create, update/.test(blk));
assert(/request\.auth\.uid == uid/.test(blk), "a phone address can only be saved under the owner's own uid");
assert.equal((rules.match(/\{/g) || []).length, (rules.match(/\}/g) || []).length, "rules braces balance");

// --- app wiring
const page = read("index.html");
const key = (page.match(/var VAPID_PUBLIC_KEY = "([^"]*)"/) || [])[1];
assert.match(key || "", /^B[A-Za-z0-9_-]{86}$/, "real VAPID public key (87 chars, base64url, starts with B)");
assert(!/REPLACE_WITH/.test(page), "no placeholder left");
assert(page.includes("alertsCardHtml()") && page.includes("ACT.pushAllow") && page.includes("ACT.pushTest") && page.includes("ACT.pushOff"));
assert(/serviceWorkerRegistration/.test(page) && /getToken\(/.test(page), "token uses the app's own service worker");
assert.equal((page.match(/var APP_VERSION = "([^"]+)"/) || [])[1], read("sw.js").match(/VERSION = "tjl-v([^"]+)"/)[1], "APP_VERSION matches the service worker version");

assert(/s\.src=ASSET\+"vendor\/firebase-tjl\.js\?v="\+APP_VERSION/.test(page), "fbLoad asks for the library with ?v=APP_VERSION");
assert(page.includes("function pushLibHeal") && page.includes("if(!F.getMessaging) return pushLibHeal();"), "a library without messaging heals itself once");

// --- Apps Script sender
const gs = read("apps-script/fcm-alerts.gs");
new vm.Script(gs); JSON.parse(read("apps-script/appsscript.json"));
for (const s of ["fcm.googleapis.com/v1/projects/", "ScriptApp.getOAuthToken()", "ownerPush", "tooling-job-log", "function sendTestAlert", "function checkNewPhotos", "function installTriggers"]) assert(gs.includes(s), "fcm-alerts.gs has " + s);
assert(!/deleteFile|setTrashed|moveTo\(|setName\(|makeCopy|\.setSharing/.test(gs), "sender never changes Drive files");
assert(!/private_key|BEGIN PRIVATE|AIza[0-9A-Za-z_-]{30}/.test(gs), "no secrets in the sender");
console.log("Push alert checks passed (sw handlers, bundle, rules, VAPID wiring, Apps Script sender).");
})().catch((e) => { console.error(e); process.exit(1); });
