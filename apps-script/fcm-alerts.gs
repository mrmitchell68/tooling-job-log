/**
 * Tooling Job Log — push alerts sender (Google Apps Script)               v2.11.0
 * ---------------------------------------------------------------------------------------------------------------
 * What it does
 *   • Reads the phone's push address (an FCM token) that the app saves in Firestore  ownerPush/<your uid>
 *   • Sends data-only Firebase Cloud Messaging (FCM HTTP v1) alerts to it. The app's service worker (sw.js) shows them.
 *   • checkNewPhotos() looks in Drive  DCT / Photos  for new edited ("- Studio [") or numbered photos and sends ONE
 *     "📷 Photos ready" alert, then ONE "⏰ Reminder" an hour later if you have not tapped the first one. It only READS Drive.
 *   • sendTestAlert() / ?action=test sends a "✅ Test alert" through Firebase (proves the whole chain).
 *
 * One-time setup (about 10 minutes, all on the phone or a computer, signed in as the Google account that owns the Firebase project)
 *   1. script.google.com → New project → name it "TJL alerts". Paste THIS file over Code.gs.
 *   2. Project Settings (gear) → tick "Show appsscript.json manifest file in editor" → open appsscript.json and paste the contents of
 *      apps-script/appsscript.json (it sets the time zone and the permissions this script needs).
 *   3. Project Settings → Google Cloud Platform (GCP) Project → "Change project" → enter the PROJECT NUMBER of  tooling-job-log
 *      (Firebase Console → Project settings → General → "Project number"; it is the first number of the app id, 693994162168).
 *      This is what lets ScriptApp.getOAuthToken() call Firebase Cloud Messaging for that project.
 *   4. In Google Cloud Console (project tooling-job-log) → APIs & Services → Library → make sure "Firebase Cloud Messaging API"
 *      and "Cloud Firestore API" are enabled (the first is on by default for new Firebase projects).
 *   5. Run  authorize  once (▶ with the function chosen) and accept the permission prompts.
 *   6. In the app: Settings → Alerts on this phone → Allow alerts. Then run  sendTestAlert  here: the phone should buzz.
 *   7. Run  installTriggers  (checks for new photos every 30 minutes, 7 AM–9 PM New York time).
 *   8. Optional "Send test alert" button in the app through Firebase: Deploy → New deployment → type Web app → Execute as: Me,
 *      Who has access: Anyone → copy the /exec URL into  PUSH_TEST_URL  in index.html (and into WEB_APP_URL below, for the one-tap
 *      "seen" check that stops the reminder).
 *
 * Safety
 *   • Reads Drive and Firestore ownerPush only. It never changes, moves, renames or deletes a Drive file or any job data.
 *   • The only thing it deletes is a push address Firebase reports as dead (UNREGISTERED), so it stops trying that phone.
 *   • No keys are stored in this file. It runs as you. Nothing here is secret except your web-app URL (keep it out of public posts).
 *   • The public ?action=test URL can only send a test alert (at most one per 30 seconds); ?action=ack only marks an alert as seen.
 */

var CFG = {
  PROJECT_ID: 'tooling-job-log',                                  // Firebase project
  OWNER_UID: '',                                                  // optional: Firebase uid (config/app.ownerUid) to pin; the rules already let only the owner save a phone address
  DCT_PHOTOS_FOLDER_ID: '1yZWk00IQhw926-CJtbtln7eZruuuRIVK',      // Drive: DCT / Photos
  APP_URL: 'https://mrmitchell68.github.io/tooling-job-log/',
  WEB_APP_URL: '',                                                // optional: your deployed /exec URL (enables the "seen" tap)
  FOLLOW_UP_MINUTES: 60,                                          // one reminder if the photos alert was not tapped
  QUIET_HOURS: { startHour: 7, endHour: 21 },                     // only check/send between 7:00 and 21:00 script time zone
  MAX_FOLDERS_IN_ALERT: 4
};

/* ------------------------------------------------------------------ entry points you run or trigger */

/** Run once from the editor to approve permissions. */
function authorize() {
  Logger.log('Firestore tokens found: ' + getTokens_().length);
  Logger.log('Drive folder: ' + DriveApp.getFolderById(CFG.DCT_PHOTOS_FOLDER_ID).getName());
  Logger.log('Cloud token ok: ' + (ScriptApp.getOAuthToken().length > 20));
}

/** Sends a ✅ Test alert through Firebase to the phone. */
function sendTestAlert() {
  var n = sendAlert_('test', 'Firebase link', 'This test came through Firebase and Apps Script.', { url: CFG.APP_URL + '#/settings' });
  Logger.log('Sent to ' + n + ' phone(s).');
}

/** Time-driven: every 30 minutes. Looks for new photos in DCT / Photos and alerts once. */
function checkNewPhotos() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    if (!inQuietWindow_()) return;
    var props = PropertiesService.getScriptProperties();
    followUp_(props);
    var since = props.getProperty('lastRun') || new Date(Date.now() - 3 * 3600 * 1000).toISOString();
    var started = new Date().toISOString();
    var hits = findNewPhotos_(since);
    if (hits.length) {
      var id = Utilities.getUuid().slice(0, 8);
      var summary = summarize_(hits);
      var sent = sendAlert_('photos', summary.title, summary.body, { url: CFG.APP_URL, tag: 'tjl-photos', ack: ackUrl_(id) });
      if (sent) props.setProperty('pendingAlert', JSON.stringify({ id: id, at: Date.now(), title: summary.title, body: summary.body, followed: false }));
    }
    props.setProperty('lastRun', started);
  } finally { lock.releaseLock(); }
}

/** Creates the 30-minute trigger (run once). Removes older copies first so you never get two. */
function installTriggers() {
  removeTriggers();
  ScriptApp.newTrigger('checkNewPhotos').timeBased().everyMinutes(30).create();
  Logger.log('Installed: checkNewPhotos every 30 minutes (' + CFG.QUIET_HOURS.startHour + ':00–' + CFG.QUIET_HOURS.endHour + ':00).');
}
function removeTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var f = t.getHandlerFunction();
    if (f === 'checkNewPhotos') ScriptApp.deleteTrigger(t);
  });
}

/** Optional web app: ?action=test sends a test alert, ?action=ack&id=… marks the alert as seen. */
function doGet(e) {
  var p = (e && e.parameter) || {}, out = 'ok';
  if (p.action === 'test') {
    var props = PropertiesService.getScriptProperties(), last = Number(props.getProperty('lastTest') || 0);
    if (Date.now() - last < 30000) out = 'wait';
    else { props.setProperty('lastTest', String(Date.now())); sendAlert_('test', 'Firebase link', 'This test came through Firebase and Apps Script.', { url: CFG.APP_URL + '#/settings' }); }
  } else if (p.action === 'ack') {
    var pr = PropertiesService.getScriptProperties(), pend = JSON.parse(pr.getProperty('pendingAlert') || 'null');
    if (pend && pend.id === p.id) { pend.followed = true; pr.setProperty('pendingAlert', JSON.stringify(pend)); }
  }
  return ContentService.createTextOutput(out);
}

/* ------------------------------------------------------------------ photos */

function inQuietWindow_() {
  var h = Number(Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'H'));
  return h >= CFG.QUIET_HOURS.startHour && h < CFG.QUIET_HOURS.endHour;
}

/** Image files in DCT / Photos/<part folder> modified since the given ISO time. Skips machine-screen photos (" - Setup ["). */
function findNewPhotos_(sinceIso) {
  var q = "modifiedDate > '" + sinceIso + "' and trashed = false and mimeType contains 'image/'";
  var it = DriveApp.searchFiles(q), hits = [];
  while (it.hasNext() && hits.length < 300) {
    var f = it.next(), name = f.getName();
    if (/ - Setup \[/i.test(name)) continue;
    var parents = f.getParents();
    if (!parents.hasNext()) continue;
    var folder = parents.next(), up = folder.getParents();
    if (!up.hasNext() || up.next().getId() !== CFG.DCT_PHOTOS_FOLDER_ID) continue;   // direct children of DCT / Photos only
    hits.push({ folder: folder.getName(), name: name, edited: / - Studio \[/i.test(name) || /^grok_\d+/i.test(name) });
  }
  return hits;
}

function summarize_(hits) {
  var by = {}, order = [];
  hits.forEach(function (h) { if (!by[h.folder]) { by[h.folder] = { edited: 0, other: 0 }; order.push(h.folder); } h.edited ? by[h.folder].edited++ : by[h.folder].other++; });
  var parts = order.slice(0, CFG.MAX_FOLDERS_IN_ALERT).map(function (k) {
    var c = by[k], bits = [];
    if (c.edited) bits.push(c.edited + ' edited');
    if (c.other) bits.push(c.other + ' new');
    return k + ' (' + bits.join(', ') + ')';
  });
  var more = order.length > parts.length ? ' +' + (order.length - parts.length) + ' more' : '';
  return { title: order.length === 1 ? order[0] : order.length + ' parts', body: parts.join('; ') + more + '. Open the job → Preview suggested photos.' };
}

function followUp_(props) {
  var pend = JSON.parse(props.getProperty('pendingAlert') || 'null');
  if (!pend || pend.followed) return;
  if (Date.now() - pend.at < CFG.FOLLOW_UP_MINUTES * 60000) return;
  pend.followed = true;                                              // one reminder only
  props.setProperty('pendingAlert', JSON.stringify(pend));
  sendAlert_('followup', 'Still waiting on you', pend.title + ': ' + pend.body, { url: CFG.APP_URL, tag: 'tjl-followup' });
}

function ackUrl_(id) { return CFG.WEB_APP_URL ? CFG.WEB_APP_URL + '?action=ack&id=' + encodeURIComponent(id) : ''; }

/* ------------------------------------------------------------------ Firestore + FCM */

/** Phone addresses saved by the app. Uses your own Google account (project access), so the Firestore rules are not involved. */
function getTokens_() {
  var base = 'https://firestore.googleapis.com/v1/projects/' + CFG.PROJECT_ID + '/databases/(default)/documents/ownerPush';
  var res = UrlFetchApp.fetch(base, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (res.getResponseCode() === 404) return [];
  if (res.getResponseCode() !== 200) throw new Error('Firestore ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200));
  var docs = JSON.parse(res.getContentText()).documents || [];
  return docs.map(function (d) {
    var f = d.fields || {};
    return { path: d.name, uid: f.uid && f.uid.stringValue, token: f.token && f.token.stringValue };
  }).filter(function (t) { return t.token && (!CFG.OWNER_UID || t.uid === CFG.OWNER_UID); });
}

/**
 * kind: photos | setting | backup | followup | test | info   (sw.js decides the look: title prefix, icon, vibration, buttons)
 * Returns how many phones accepted it.
 */
function sendAlert_(kind, title, body, opt) {
  opt = opt || {};
  var tokens = getTokens_(), sent = 0;
  var url = 'https://fcm.googleapis.com/v1/projects/' + CFG.PROJECT_ID + '/messages:send';
  tokens.forEach(function (t) {
    var data = { kind: kind, title: String(title || ''), body: String(body || ''), url: opt.url || CFG.APP_URL };
    if (opt.tag) data.tag = opt.tag;
    if (opt.jobId) data.jobId = String(opt.jobId);
    if (opt.ack) data.ack = opt.ack;
    var res = UrlFetchApp.fetch(url, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      payload: JSON.stringify({ message: { token: t.token, data: data, webpush: { headers: { Urgency: 'high', TTL: '7200' } } } })
    });
    var code = res.getResponseCode();
    if (code === 200) { sent++; return; }
    var text = res.getContentText();
    Logger.log('FCM ' + code + ': ' + text.slice(0, 300));
    if (code === 404 || /UNREGISTERED|INVALID_ARGUMENT.*token/i.test(text)) {
      UrlFetchApp.fetch('https://firestore.googleapis.com/v1/' + t.path, { method: 'delete', headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    }
  });
  return sent;
}
