/* v2.19.0 One shared job list for everybody with an approved Job Log login, with a history the administrator can undo.
   Records (Firestore project tooling-job-log; who may do what is enforced by firestore.rules, not here):
     shared/{jobId}            {rev, last, at, uid, title, data: the job as JSON, deleted}
     changes/{jobId}_{rev}     {jobId, rev, at, uid, by, action, title, what, before: the job as it was, undoOf}   written together with shared
     pics/{id} + parts/{0..}   the pictures, in parts; never changed or removed, so an undo always finds them
   How it works: the jobs stay on the device exactly as before, so the app works without a signal. For each job we remember the last shared
   copy ("base"). A job that differs from its base was changed here and is sent; a newer shared copy is brought in. If both happened, the two
   are merged value by value. A job that is merely missing here is never taken as "deleted": only the Delete button does that. */
(function () {
  'use strict';
  var KV = 'team', POLL = 20000, SETTLE = 5000, PART = 700000, MAX_PIC = 20 * 1048576, MAX_JOB = 900000, PAGE = 20, FEW = 12;
  var H = null, B = {}, gone = {}, pics = {}, since = '', uid = '', dirty = true, timer = 0, running = null, again = false, needRender = false;
  var err = '', picsLeft = 0, picsErr = '', allowCell = false, picBusy = null, tooBig = {}, wanted = {}, slots = 0, line = [], sigs = {}, held = false, loaded = false;
  var root = function () { return Login.root; };

  /* ---------- values ---------- */
  function clean(j) { var c = JSON.parse(JSON.stringify(j)); delete c._rv; delete c._media; delete c._mediaTok; return c; }
  function sorted(v) { if (Array.isArray(v)) return v.map(sorted); if (v && typeof v === 'object') { var o = {}; Object.keys(v).sort().forEach(function (k) { if (v[k] !== undefined) o[k] = sorted(v[k]); }); return o; } return v; }
  function same(a, b) { return JSON.stringify(sorted(a)) === JSON.stringify(sorted(b)); }
  function sig(j) { var c = clean(j); delete c.updatedAt; return JSON.stringify(sorted(c)); }
  function baseSig(id) { var b = B[id], k = id + '_' + b.rev; if (!sigs[id] || sigs[id].k !== k) sigs[id] = { k: k, s: sig(JSON.parse(b.s)) }; return sigs[id].s; }
  function changed(j) { var b = B[j.id]; return !b || b.del || sig(j) !== baseSig(j.id); }
  function byId(a) { return Array.isArray(a) && a.length > 0 && a.every(function (x) { return x && typeof x === 'object' && !Array.isArray(x) && (typeof x.id === 'string' || typeof x.id === 'number'); }); }
  function idList(a, b, c) { return [a, b, c].some(byId) && [a, b, c].every(function (x) { return x === undefined || Array.isArray(x) && (!x.length || byId(x)); }); }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  // What "mine" changed since "base", put on top of "theirs". The same value changed in both: mine.
  function merge(base, mine, theirs, key) {
    if (same(mine, base)) return theirs;
    if (same(theirs, base) || same(mine, theirs)) return mine;
    if (key === 'updatedAt') return String(mine) > String(theirs) ? mine : theirs;
    if (Array.isArray(mine) && Array.isArray(theirs) && idList(base, mine, theirs)) {
      var at = function (l) { var m = {}; (l || []).forEach(function (x) { m[x.id] = x; }); return m; }, b = at(base), m = at(mine), t = at(theirs), out = [], put = {};
      var one = function (id) { if (put[id]) return; put[id] = 1; var v = merge(b[id], m[id], t[id]); if (v !== undefined) out.push(v); };
      var ids = function (l) { return JSON.stringify((l || []).map(function (x) { return x.id; })); };
      var first = ids(mine) !== ids(base) ? mine : theirs, second = first === mine ? theirs : mine;
      first.forEach(function (x) { one(x.id); }); second.forEach(function (x) { one(x.id); }); return out;
    }
    if (obj(mine) && obj(theirs)) {
      var o = {}, bb = obj(base) ? base : {};
      Object.keys(Object.assign({}, theirs, mine)).forEach(function (k) { var v = merge(bb[k], mine[k], theirs[k], k); if (v !== undefined) o[k] = v; }); return o;
    }
    return mine;
  }

  /* ---------- what changed, in words (for the administrator's list) ---------- */
  var NAMES = { toolNumber: 'Tool number', partName: 'Part name', customer: 'Customer', press: 'Machine number', machineType: 'Machine type', status: 'Status', photos: 'Photo', drawings: 'Drawing', runLog: 'Run log', notes: 'Notes', scanFiles: 'Scan', favorite: 'Star', needMarks: 'Checklist', mach: 'Machine', copied: 'Copied settings', text: 'Text', done: 'Done', desc: 'Item', qty: 'Quantity', label: 'Label' };
  function nice(k) { return NAMES[k] || H.label(k) || String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, function (c) { return c.toUpperCase(); }); }
  function named(v) { return obj(v) ? String(v.label || v.name || v.text || v.desc || v.title || v.date || '').slice(0, 60) : ''; }
  function show(v) { if (v === undefined || v === null || v === '') return 'empty'; if (v === true) return 'yes'; if (v === false) return 'no'; if (Array.isArray(v)) return v.every(function (x) { return !obj(x) && !Array.isArray(x); }) ? show(v.join(' ').trim()) : v.length + ' items'; if (obj(v)) return named(v) || '…'; v = String(v).replace(/\s+/g, ' '); return v.length > 60 ? v.slice(0, 60) + '…' : v; }
  function describe(a, b) {
    var out = [], SKIP = { updatedAt: 1, id: 1, _touched: 1, schema: 1, bytes: 1, w: 1, h: 1, driveId: 1, drive: 1, driveName: 1, at: 1, v: 1, copied: 1 };
    (function walk(x, y, path, kind) {
      if (same(x, y)) return;
      if (idList(x, y) && (Array.isArray(x) || Array.isArray(y))) {
        var m = {}, seen = {}, n0 = out.length; (x || []).forEach(function (i) { m[i.id] = i; });
        (y || []).forEach(function (i) { seen[i.id] = 1; if (!m[i.id]) out.push(nice(kind) + ' added' + (named(i) ? ': ' + named(i) : '')); else walk(m[i.id], i, named(i) || path, kind); });
        (x || []).forEach(function (i) { if (!seen[i.id]) out.push(nice(kind) + ' removed' + (named(i) ? ': ' + named(i) : '')); });
        if (out.length === n0) out.push(nice(kind) + ' order changed'); return;
      }
      if (obj(x) && obj(y) || obj(x) && y === undefined || obj(y) && x === undefined) {
        Object.keys(Object.assign({}, x, y)).forEach(function (k) { if (!SKIP[k]) walk((x || {})[k], (y || {})[k], /^(value|vals|text)$/.test(k) && path ? path : path && !/^(sections|machineSettings|rows|header|fields|items)$/.test(k) && kind !== 'rows' && kind !== 'machineSettings' ? path + ' · ' + nice(k) : nice(k), k); }); return;
      }
      out.push((path || 'Job') + ': ' + show(x) + ' → ' + show(y));
    })(a, b, '', '');
    out = out.filter(function (l, i) { return out.indexOf(l) === i; });
    return (out.length > 8 ? out.slice(0, 8).concat('and ' + (out.length - 8) + ' more') : out).join('\n').slice(0, 900) || 'Small change';
  }

  /* ---------- Firestore ---------- */
  function read(d) {
    var f = d.fields || {}, o = { id: String(d.name || '').split('/').pop(), t: d.updateTime };
    Object.keys(f).forEach(function (k) { var v = f[k]; o[k] = 'integerValue' in v ? +v.integerValue : 'booleanValue' in v ? v.booleanValue : 'bytesValue' in v ? v.bytesValue : v.stringValue !== undefined ? v.stringValue : v.timestampValue || ''; }); return o;
  }
  function enc(o) { var f = {}; Object.keys(o).forEach(function (k) { var v = o[k]; f[k] = typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : obj(v) ? v : { stringValue: v }; }); return f; }
  function get(path) { return Login.store(root() + '/' + path).then(read, function (e) { if (e.status === 404) return null; throw e; }); }
  function query(q) { return Login.store(root() + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: q }) }).then(function (r) { return (Array.isArray(r) ? r : []).filter(function (x) { return x.document; }).map(function (x) { return read(x.document); }); }); }
  function commit(w) { return Login.store(root() + ':commit', { method: 'POST', body: JSON.stringify({ writes: w }) }); }
  function write(path, data, cond, stamp) { var w = { update: { name: root() + '/' + path, fields: enc(data) }, currentDocument: cond }; if (stamp) w.updateTransforms = [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }]; return w; }
  function clash(e) { return e.status === 409 || e.code === 'FAILED_PRECONDITION' || e.code === 'ALREADY_EXISTS' || e.status === 404 || /precondition|already exists|does not match/i.test(e.message || ''); }
  function bytes(s) { return new Blob([s]).size; }

  // One step in a job's history: the new copy and its record go in together or not at all. was = the shared copy it is built on (null = new).
  function put(id, was, job, del, action, what, undoOf) {
    var me = Login.me(), rev = (was ? was.rev : 0) + 1, last = id + '_' + rev, data = JSON.stringify(clean(job)), title = String(H.title(job)).slice(0, 200);
    if (bytes(data) > MAX_JOB) return Promise.reject(Object.assign(new Error('too big'), { big: true }));
    var c = { jobId: id, rev: rev, uid: me.uid, by: me.name, action: action, title: title, what: what, before: was ? was.data : '' }; if (undoOf) c.undoOf = undoOf;
    return commit([write('shared/' + id, { rev: rev, last: last, uid: me.uid, title: title, data: data, deleted: !!del }, was ? { updateTime: was.t } : { exists: false }, true), write('changes/' + last, c, { exists: false }, true)])
      .then(function (r) { return { rev: rev, data: data, t: r.writeResults[0].updateTime, deleted: !!del }; });
  }

  /* ---------- bring in what others did ---------- */
  function keepBase(id, d) { B[id] = { rev: d.rev, t: d.t, raw: d.data, s: d.data, del: !!d.deleted }; delete sigs[id]; }
  function fill(into, from) { Object.keys(into).forEach(function (k) { delete into[k]; }); Object.assign(into, from); }
  function take(d) {   // returns false when it has to wait
    var id = d.id, b = B[id], j = H.get(id); if (b && d.rev <= b.rev) return true;
    if (j && H.busy(id)) return false;
    var theirs = H.normalize(JSON.parse(d.data)); if (theirs.id !== id) return true;
    var mineChanged = j && (b && j._rv === b.rev && !b.del ? changed(j) : String(j.updatedAt || '') > String(theirs.updatedAt || ''));
    var base = b && j && j._rv === b.rev ? H.normalize(JSON.parse(b.s)) : null;
    keepBase(id, d); B[id].s = JSON.stringify(clean(theirs));
    if (d.deleted) { if (j && !mineChanged) { H.drop(id); needRender = true; } else if (j) j._rv = d.rev; delete gone[id]; return true; }
    if (!j) { if (gone[id] || H.deleting(id)) return true; theirs._rv = d.rev; H.add(theirs); needRender = true; return true; }
    if (!mineChanged) fill(j, theirs); else if (base) fill(j, H.normalize(merge(base, clean(j), clean(theirs)))); else dirty = true;
    j._rv = d.rev; if (mineChanged) dirty = true; needRender = true; return true;
  }
  async function pull() {
    var from = since, start = since ? new Date(Date.parse(since) - 60000).toISOString() : '', wait = false, off = 0, moved = false;
    for (;;) {
      var q = { from: [{ collectionId: 'shared' }], orderBy: [{ field: { fieldPath: 'at' }, direction: 'ASCENDING' }], limit: PAGE, offset: off };
      if (start) q.where = { fieldFilter: { field: { fieldPath: 'at' }, op: 'GREATER_THAN_OR_EQUAL', value: { timestampValue: start } } };
      var got = await query(q);
      got.forEach(function (d) { var r0 = B[d.id] && B[d.id].rev; if (!take(d)) wait = true; if ((B[d.id] && B[d.id].rev) !== r0) moved = true; if (d.at > from) from = d.at; });
      if (got.length < PAGE) break; off += PAGE;
    }
    held = wait; if (!wait) since = from;
    if (Object.keys(B).some(function (id) { return !B[id].del; }) && H.dropExamples()) { needRender = true; moved = true; }
    return moved;
  }

  /* ---------- send what was done here ---------- */
  async function push() {
    var did = false, list = H.jobs().slice(), id, i;
    for (i = 0; i < list.length; i++) {
      var j = list[i], b = B[j.id]; if (!j || !/^[A-Za-z0-9_-]{1,80}$/.test(j.id || '') || j.example && !j._touched) continue;
      if (gone[j.id]) delete gone[j.id];   // the delete was taken back
      if (b && j._rv !== b.rev && !b.del && String(j.updatedAt || '') <= String(JSON.parse(b.s).updatedAt || '')) {   // an old copy, not a change
        if (H.busy(j.id)) continue; fill(j, H.normalize(JSON.parse(b.s))); j._rv = b.rev; did = needRender = true; continue;
      }
      if (!changed(j)) { if (j._rv !== b.rev) { j._rv = b.rev; did = true; } continue; }
      var now = clean(j), old = b ? H.normalize(JSON.parse(b.s)) : null;
      if (b && !b.del && sig(old) === sig(j)) { b.s = JSON.stringify(now); delete sigs[j.id]; did = true; continue; }   // only the app version tidied it
      try {
        var r = await put(j.id, b ? { rev: b.rev, t: b.t, data: b.raw } : null, now, false, b ? 'edit' : 'add', b ? (b.del ? 'Job brought back' : describe(clean(old), now)) : 'New job');
        delete tooBig[j.id]; keepBase(j.id, r); j._rv = r.rev; did = true;
      } catch (e) {
        if (e.big) { tooBig[j.id] = H.title(j); continue; }
        if (!clash(e)) throw e;
        var d = await get('shared/' + j.id); again = true; if (d) take(d);   // someone was first: merge, then send on the next round
      }
    }
    for (id in gone) {
      var g = B[id]; if (H.get(id) || H.deleting(id)) continue;
      if (!g || g.del) { delete gone[id]; continue; }
      try { keepBase(id, await put(id, { rev: g.rev, t: g.t, data: g.raw }, JSON.parse(g.s), true, 'delete', 'Job deleted')); delete gone[id]; did = true; }
      catch (e) { if (!clash(e)) throw e; var n = await get('shared/' + id); again = true; if (n) take(n); }
    }
    for (id in B) if (!B[id].del && !gone[id] && !H.deleting(id) && !H.get(id)) { var back = H.normalize(JSON.parse(B[id].s)); back._rv = B[id].rev; H.add(back); did = needRender = true; }   // missing here, but nobody deleted it
    return did;
  }

  async function save() { H.write(); await H.flush(); await H.kvPut(KV, { uid: uid, since: since, B: B, gone: gone, pics: pics }); }   // jobs first: a base must never be newer than the jobs
  function sync() {
    if (!H || !loaded || !Login.allowed()) return Promise.resolve();
    if (running) { again = true; return running; }
    running = (async function () {
      again = false;
      try {
        var moved = await pull(), d0 = dirty || held; dirty = false;
        try { if (d0 || moved) { if (await push()) moved = true; } } catch (e) { dirty = true; if (moved) await save(); throw e; }
        if (moved || d0) await save();
        err = '';
      } catch (e) { err = e.code === 'NETWORK' ? 'No signal. Changes are kept on this device and sent later.' : e.status === 403 ? 'Google refused the shared job list. The new rules may not be published yet.' : 'Sharing stopped: ' + (e.message || e); if (e.code !== 'NETWORK') console.warn('Team', e); }
      if (needRender && H.render()) needRender = false;
    })().finally(function () { running = null; if (again && !err) plan(1500); else plan(dirty && !err ? SETTLE : POLL); if (!err) sendPics(); });
    return running;
  }
  function plan(ms) { clearTimeout(timer); timer = setTimeout(function () { if (document.hidden && !dirty) plan(POLL); else sync(); }, ms); }

  /* ---------- pictures ---------- */
  function b64(blob) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1] || ''); }; r.onerror = function () { rej(r.error); }; r.readAsDataURL(blob); }); }
  function sendPics() {
    if (picBusy) return picBusy;
    picBusy = (async function () {
      var ids = [], seen = {}, streak = 0, n = 0;
      H.jobs().forEach(function (j) { if (B[j.id] && !B[j.id].del) H.blobIds(j).forEach(function (id) { if (!pics[id] && !seen[id] && /^[A-Za-z0-9_-]{1,80}$/.test(id)) { seen[id] = 1; ids.push(id); } }); });
      picsLeft = ids.length; picsErr = '';
      if (ids.length > FEW && H.metered() && !allowCell) { picsErr = 'wifi'; return; }
      for (var i = 0; i < ids.length && streak < 3; i++) {
        var id = ids[i];
        try {
          var blob = await H.photoHere(id);
          if (!blob) { picsLeft--; continue; }   // someone else has it, and sends it
          if (blob.size <= MAX_PIC && !(await get('pics/' + id))) {
            var parts = Math.max(1, Math.ceil(blob.size / PART)), me = Login.me().uid;
            for (var k = 0; k < parts; k++) {
              var d = await b64(blob.slice(k * PART, (k + 1) * PART));
              try { await commit([write('pics/' + id + '/parts/' + k, { d: { bytesValue: d }, uid: me }, { exists: false })]); } catch (e) { if (!clash(e)) throw e; }   // sent before, then interrupted
            }
            try { await commit([write('pics/' + id, { n: parts, type: blob.type || 'image/jpeg', size: blob.size, uid: me }, { exists: false }, true)]); } catch (e) { if (!clash(e)) throw e; }
          }
          pics[id] = 1; picsLeft--; streak = 0; if (++n % 10 === 0) await H.kvPut(KV, { uid: uid, since: since, B: B, gone: gone, pics: pics });
        } catch (e) { streak++; picsErr = e.code === 'NETWORK' ? 'No signal' : e.message || String(e); }
      }
      if (n) await H.kvPut(KV, { uid: uid, since: since, B: B, gone: gone, pics: pics });
    })().catch(function (e) { picsErr = e.message || String(e); }).then(function () { picBusy = null; });
    return picBusy;
  }
  function photo(id) {   // a picture that isn't on this device
    if (!H || !Login.allowed() || !/^[A-Za-z0-9_-]{1,80}$/.test(String(id || ''))) return Promise.resolve(null);
    if (wanted[id]) return wanted[id];
    wanted[id] = new Promise(function (go) { if (slots < 4) { slots++; go(); } else line.push(go); }).then(async function () {
      var h = await get('pics/' + id); if (!h || !h.n) return null;
      var raw = [], k, i;
      for (k = 0; k < h.n; k++) { var p = await get('pics/' + id + '/parts/' + k); if (!p) return null; var s = atob(p.d.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(s.length); for (i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); raw.push(u); }
      var blob = new Blob(raw, { type: h.type }); if (blob.size !== h.size) return null;
      pics[id] = 1; await H.putPhoto(id, blob).catch(function () {}); return blob;
    }).catch(function () { return null; }).finally(function () { delete wanted[id]; if (line.length) line.shift()(); else slots--; });
    return wanted[id];
  }

  /* ---------- administrator: see and undo ---------- */
  async function undo(c) {
    var now = await get('shared/' + c.jobId); if (!now) throw new Error('That job was not found.');
    var full = c.rev === 1 ? { before: '' } : await get('changes/' + c.id), next = c.rev === now.rev ? now.data : ((await get('changes/' + c.jobId + '_' + (c.rev + 1))) || {}).before;
    if (!full || next === undefined) throw new Error('That record was not found.');
    var cur = JSON.parse(now.data), after = JSON.parse(next), before = full.before ? JSON.parse(full.before) : null, del, res = cur;
    if (!before) { if (now.deleted) return 'That job is already deleted.'; del = true; }
    else if (c.action === 'delete') { if (!now.deleted) return 'That job is already back.'; del = false; }
    else { del = now.deleted; res = merge(after, before, cur); delete res.updatedAt; var t = JSON.parse(now.data); delete t.updatedAt; if (same(res, t)) return 'Nothing to undo: it was already changed back.'; }
    res.updatedAt = new Date().toISOString();
    await put(c.jobId, { rev: now.rev, t: now.t, data: now.data }, res, del, 'undo', 'Undid ' + (c.by || 'someone') + '’s change:\n' + c.what, c.id);
    if (running) await running; await sync();
    return 'Undone.';
  }
  var ACTION = { add: 'added', edit: 'changed', delete: 'deleted', undo: 'undid a change in' };
  function draw(box, ui) {
    var el = ui.el, list = el('div'), more = el('button', { className: 'w', textContent: 'Show older' }), seen = {}, off = 0, info = el('p'), msg = el('p', { className: 'ok', role: 'status', hidden: true });
    box.appendChild(info); box.appendChild(msg); box.appendChild(list); box.appendChild(more);
    function status() {
      info.textContent = err || (picsLeft ? picsLeft + ' pictures from this device still have to be sent. ' + (picsErr === 'wifi' ? 'They wait for Wi-Fi.' : picsErr ? 'Last try: ' + picsErr + '.' : 'Keep the app open.') : 'All changes from this device are shared.');
      var big = Object.keys(tooBig).map(function (k) { return tooBig[k]; }); if (big.length) info.textContent += ' Too big to share, so only on this device: ' + big.join(', ') + '.';
      if (picsErr === 'wifi') { var b = el('button', { textContent: 'Send now on mobile data' }); b.onclick = function () { allowCell = true; sendPics(); picsErr = ''; status(); }; info.appendChild(el('br')); info.appendChild(b); }
    }
    status(); var t = setInterval(function () { if (!box.isConnected) clearInterval(t); else if (!info.contains(document.activeElement)) status(); }, 3000);
    function tell(m, bad) { msg.hidden = false; msg.className = bad ? 'err' : 'ok'; msg.textContent = m; msg.scrollIntoView({ block: 'nearest' }); }
    function load() {
      more.disabled = true;
      return query({ from: [{ collectionId: 'changes' }], select: { fields: ['jobId', 'rev', 'at', 'uid', 'by', 'action', 'title', 'what', 'undoOf'].map(function (f) { return { fieldPath: f }; }) }, orderBy: [{ field: { fieldPath: 'at' }, direction: 'DESCENDING' }], limit: 30, offset: off }).then(function (got) {
        off += got.length; more.disabled = false; more.hidden = got.length < 30; if (!off) list.appendChild(el('p', { textContent: 'No changes yet.' }));
        got.forEach(function (c) { if (c.undoOf) seen[c.undoOf] = 1; }); got.forEach(card);
      }, function (e) { more.disabled = false; tell(ui.words(e), true); });
    }
    function card(c) {
      var n = el('div', { className: 'one' }), ul = el('ul');
      n.appendChild(el('b', { textContent: (c.by || 'Someone') + ' ' + (ACTION[c.action] || 'changed') + ' ' + (c.title || 'a job') })); n.appendChild(el('small', { textContent: new Date(c.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) }));
      if (c.action === 'edit' || c.action === 'undo') { String(c.what || '').split('\n').forEach(function (l) { ul.appendChild(el('li', { textContent: l })); }); n.appendChild(ul); }
      if (seen[c.id]) n.appendChild(el('small', { textContent: 'Undone' }));
      else { var b = ui.ask(el('button', { textContent: 'Undo' }), c.action === 'add' ? 'Tap again to remove this job' : 'Tap again to undo', function () {
        b.disabled = true; undo(c).then(function (m) { off = 0; seen = {}; list.textContent = ''; tell(m); return load(); }, function (e) { b.disabled = false; tell(clash(e) ? 'Someone changed that job just now. Try again.' : e.code ? ui.words(e) : e.message, true); });
      }); n.appendChild(el('div', { className: 'row start' }, [b])); }
      list.appendChild(n);
    }
    more.onclick = load; load();
  }

  Login.addTab('Changes', draw);
  window.Team = {
    start: function (host) {
      H = host; uid = Login.me() ? Login.me().uid : '';
      H.kvGet(KV).then(function (k) { if (k && k.B) { B = k.B; gone = Object.assign({}, k.gone, gone); pics = k.pics || {}; since = k.since || ''; } }).catch(function () {}).then(function () { loaded = true; sync(); });
      document.addEventListener('visibilitychange', function () { if (document.hidden ? dirty : true) sync(); });
      window.addEventListener('online', sync); Login.onChange(function () { if (Login.allowed()) sync(); });
    },
    dirty: function () { dirty = true; if (H && loaded && !running) plan(SETTLE); },
    removed: function (id) { gone[id] = 1; dirty = true; },
    photo: photo, sync: sync,
    _t: { merge: merge, describe: describe, base: function () { return B; }, state: function () { return { err: err, picsLeft: picsLeft, picsErr: picsErr, tooBig: tooBig, dirty: dirty }; } }
  };
})();
