/* Tooling Job Log — CREW LOG (v2.9.18). The real crew app: the same screens as the crew demo, with Allen's synced jobs and
   Firebase behind them. Jobs come from Firestore jobs/{id} (what Allen shares from Settings → Crew sharing — the same data the
   /crew/ viewer reads). What the crew logs goes to crewEntries/{id} (+ photos in Storage crew/{uid}/...), status "pending",
   until Allen brings it in from the main app's 📥 Crew inbox and marks it accepted or rejected.
   This page never opens the main app's storage (localStorage tjl2.* / IndexedDB toolingJobLogPhotos). Its own copy (drafts, my
   entries, photos waiting to send) lives in IndexedDB "tjlCrewLog" on this phone. */
(function(){
"use strict";
var D = window.CrewDemo = {};   // the shared screens (app-logic.js / ui.js) use this name
var R = window.TJLReader, FORMS = window.CrewForms;
D.VERSION = "2.12.0"; D.REAL = true;
D.USERS = {};
var IDB_NAME = "tjlCrewLog";   // this phone's crew-log copy (drafts, my entries, photos waiting to send). Never the main app's "toolingJobLogPhotos" or tjl2.*
var dbp = null;
function idb(){
  if(dbp) return dbp;
  dbp = new Promise(function(res, rej){
    var r = indexedDB.open(IDB_NAME, 1);
    r.onupgradeneeded = function(){ var d=r.result; if(!d.objectStoreNames.contains("kv")) d.createObjectStore("kv"); if(!d.objectStoreNames.contains("blobs")) d.createObjectStore("blobs"); };
    r.onsuccess = function(){ res(r.result); }; r.onerror = function(){ rej(r.error); };
  });
  return dbp;
}
function tx(store, mode, fn){ return idb().then(function(d){ return new Promise(function(res, rej){ var t=d.transaction(store, mode), s=t.objectStore(store), out=fn(s); t.oncomplete=function(){ res(out && out.result!==undefined? out.result : out); }; t.onerror=function(){ rej(t.error); }; }); }); }
D.kvGet = function(k){ return idb().then(function(d){ return new Promise(function(res, rej){ var q=d.transaction("kv").objectStore("kv").get(k); q.onsuccess=function(){ res(q.result); }; q.onerror=function(){ rej(q.error); }; }); }); };
D.kvSet = function(k, v){ return tx("kv", "readwrite", function(s){ s.put(v, k); }); };
D.blobPut = function(id, blob){ return tx("blobs", "readwrite", function(s){ s.put(blob, id); }); };
D.blobDel = function(id){ urlCache[id] && URL.revokeObjectURL(urlCache[id]); delete urlCache[id]; return tx("blobs", "readwrite", function(s){ s.delete(id); }); };
/* Allen's job photos (read-only, the same Storage files the /crew/ viewer shows): ids look like "ow:t:<jobId>:<pictureId>:<version>" (thumb) or "ow:f:..." (full size).
   v2.9.21: prefer a download URL (small metadata call, or a token already on the job) and a plain <img src> — no CORS XHR for the pixels,
   which Brave Shields and some ad blockers stall. Fall back to getBlob if the URL route fails. */
D.photoErr = ""; D.owFail = {}; var owPending = {};
function stApiBase(){
  var emu=window.__TJL_FB_EMU, bucket=(FB.app&&FB.app.options&&FB.app.options.storageBucket)||(FB_CONFIG&&FB_CONFIG.storageBucket)||"";
  return (emu&&emu.st? "http://"+emu.host+":"+emu.st : "https://firebasestorage.googleapis.com")+"/v0/b/"+bucket+"/o/";
}
function stObj(path){ return stApiBase()+encodeURIComponent(path); }
function stUrlFromTok(path, tok){ return tok? stObj(path)+"?alt=media&token="+encodeURIComponent(tok) : ""; }
function stTimeout(p, ms){ return new Promise(function(res, rej){ var t=setTimeout(function(){ var e=new Error("timed out after "+Math.round(ms/1000)+" s"); e.code="timeout"; rej(e); }, ms); p.then(function(v){ clearTimeout(t); res(v); }, function(e){ clearTimeout(t); rej(e); }); }); }
function stBlockedMsg(){ return navigator.onLine? "Storage never answered. If this keeps happening, check the Storage → Firestore permission in Google Cloud (Firebase Rules Firestore Service Agent), or try Sync now in the main app so pictures can load by a simple image link." : "timed out — no signal"; }
function owWhy(e){
  var code=String((e && (e.code||e.name)) || ""), msg=String((e && e.message) || e || ""), http=e && e.http, all=code+" "+msg+" "+(http||"");
  if(http) return "Storage error "+http+(http==412||http==503? " (Storage couldn’t check crew access in Firestore — grant Firebase Rules Firestore Service Agent in Google Cloud IAM)" : "")+(msg && !/Storage said|status/i.test(msg)? " — "+msg : "");
  if(/unauthorized|permission|403|forbidden/i.test(all)) return "not allowed (Storage refused the crew account"+(http? ", HTTP "+http : "")+")";
  if(/object-not-found|404/i.test(all)) return "file not found in Storage";
  if(/timeout/i.test(all)) return stBlockedMsg();
  if(/retry-limit|network|unavailable|failed to fetch/i.test(all)) return navigator.onLine? stBlockedMsg() : "no signal / network error";
  if(/not-a-picture/i.test(code)) return msg;
  return (code? code.replace(/^storage\//,"")+": " : "")+msg.replace(/^Firebase Storage:\s*/,"").slice(0,110);
}
function stHeaders(){ if(!FB.user||!FB.user.getIdToken) return Promise.resolve({}); return FB.user.getIdToken().then(function(t){ return {Authorization:"Bearer "+t}; }); }
function stDownloadUrl(path, ms){
  return stHeaders().then(function(h){ return stTimeout(fetch(stObj(path), {headers:h}), ms||8000).then(function(r){
    if(!r.ok){ var e=new Error("Storage said "+r.status); e.http=r.status; e.code=r.status===404? "storage/object-not-found" : r.status===401||r.status===403? "storage/unauthorized" : "storage/http-"+r.status; throw e; }
    return r.json();
  }).then(function(meta){ var tok=String(meta.downloadTokens||"").split(",")[0]; if(!tok){ var e=new Error("no download token"); e.code="no-token"; throw e; } return stUrlFromTok(path, tok); }); });
}
function owPath(id){ var m=/^ow:([tf]):([^:]+):([^:]+):([^:]+)$/.exec(id); if(!m) return null; return {path:"jobs/"+m[2]+"/"+m[3]+"."+m[4]+(m[1]==="t"? "_t" : "")+".jpg", jobId:m[2], pic:m[3], th:m[1]==="t"}; }
function stUrlForOw(p){
  var j=D.job(p.jobId), tok=j && j.mediaTok && j.mediaTok[p.pic], t=tok && (p.th? tok.t : tok.f);
  if(t) return Promise.resolve(stUrlFromTok(p.path, t));
  return stDownloadUrl(p.path, 8000);
}
function owCheckPicture(b){
  if(!b || !b.size){ var e0=new Error("the file in Storage is empty"); e0.code="not-a-picture"; return Promise.reject(e0); }
  return new Promise(function(res, rej){ var u=URL.createObjectURL(b), im=new Image();
    im.onload=function(){ URL.revokeObjectURL(u); res(b); };
    im.onerror=function(){ URL.revokeObjectURL(u); var e=new Error("the file in Storage isn’t a picture ("+(b.type||"unknown type")+", "+b.size+" bytes)"); e.code="not-a-picture"; rej(e); };
    im.src=u; });
}
function ownerPhotoBlob(id){   // fallback only (SDK getBlob / CORS XHR) — used if a download URL can’t be obtained
  var p=owPath(id); if(!p){ D.owFail[id]="bad picture id"; return Promise.resolve(null); }
  if(!FB.F || !FB.st){ D.owFail[id]="pictures aren’t available on this phone (Storage didn’t start)"; return Promise.resolve(null); }
  return stTimeout(FB.F.getBlob(FB.F.sref(FB.st, p.path)), 12000).then(owCheckPicture);
}
function ownerPhotoSrc(id){
  if(urlCache[id]) return Promise.resolve(urlCache[id]);
  if(owPending[id]) return owPending[id];
  var p=owPath(id); if(!p){ D.owFail[id]="bad picture id"; return Promise.resolve(""); }
  if(!FB.F){ D.owFail[id]="pictures aren’t available on this phone (Storage didn’t start)"; return Promise.resolve(""); }
  var pr=stUrlForOw(p).then(function(u){ urlCache[id]=u; delete D.owFail[id]; return u; })
    .catch(function(){ return ownerPhotoBlob(id).then(function(b){ if(!b) return ""; var u=URL.createObjectURL(b); urlCache[id]=u; delete D.owFail[id]; return u; }); })
    .then(function(u){ delete owPending[id]; if(u) return u; if(!D.owFail[id]) D.owFail[id]=D.photoErr||stBlockedMsg(); D.photoErr=D.owFail[id]; D.owFailAt=Date.now(); return ""; })
    .catch(function(e){ delete owPending[id]; D.owFail[id]=owWhy(e); D.photoErr=D.owFail[id]; D.owFailAt=Date.now(); return ""; });
  owPending[id]=pr; return pr;
}
D.blobGet = function(id){ return idb().then(function(d){ return new Promise(function(res, rej){ var q=d.transaction("blobs").objectStore("blobs").get(id); q.onsuccess=function(){ res(q.result||null); }; q.onerror=function(){ rej(q.error); }; }); }); };
D.clearAll = function(){ return tx("kv", "readwrite", function(s){ s.clear(); }).then(function(){ return tx("blobs", "readwrite", function(s){ s.clear(); }); }); };
var urlCache = {};
D.blobUrl = function(id){ if(id && id.slice(0,3)==="ow:") return ownerPhotoSrc(id); if(urlCache[id]) return Promise.resolve(urlCache[id]); return D.blobGet(id).then(function(b){ if(!b) return sentPhotoUrl(id); urlCache[id]=URL.createObjectURL(b); return urlCache[id]; }); };
// v2.10.1: my own photo that is no longer on this phone (tidied 14 days after Allen decided) is shown from the copy I uploaded
function sentPhotoUrl(id){
  var e=D.db && D.db.entries.filter(function(x){ return x.blob===id && x.kind==="photo" && x.up===true && x.cleared; })[0];
  if(!e || !FB.F || !FB.user) return Promise.resolve("");
  return stDownloadUrl("crew/"+e.by+"/"+e.id+"/"+e.id+".jpg", 8000).then(function(u){ urlCache[id]=u; return u; }, function(){ return ""; });
}
D.blobUrlNow = function(id){ return urlCache[id]||""; };

/* ---------- utils ---------- */
D.uid = function(p){ return (p||"")+Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4); };
D.esc = function(s){ return String(s==null? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); };
D.today = function(){ var d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
D.dayStr = function(daysAgo){ var d=new Date(Date.now()-daysAgo*86400000); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
var MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
D.fmtDay = function(s){ if(!s) return ""; var p=String(s).split("-"); if(p.length!==3) return s; return MON[parseInt(p[1],10)-1]+" "+parseInt(p[2],10)+", "+p[0]; };
D.fmtTime = function(ms){ var d=new Date(ms), h=d.getHours(), m=String(d.getMinutes()).padStart(2,"0"); return (h%12||12)+":"+m+" "+(h<12?"AM":"PM"); };
D.fmtWhen = function(ms){ var d=new Date(ms), now=new Date(); var same=d.toDateString()===now.toDateString(); var y=new Date(Date.now()-86400000).toDateString()===d.toDateString();
  return (same? "Today" : y? "Yesterday" : MON[d.getMonth()]+" "+d.getDate())+" · "+D.fmtTime(ms); };

/* ---------- duplicate-job check: tooling number, part number, part name ---------- */
// "T-01042", "t 1042", "T1042" are one tooling number: drop case, spaces, dashes, dots, slashes, then leading zeros of each number
D.normId = function(s){ return String(s||"").toLowerCase().replace(/\d+/g, function(d){ return d.replace(/^0+(?=\d)/, ""); }).replace(/[\s\-_.\/#,]+/g, ""); };
var STOP = {"the":1,"a":1,"an":1,"and":1,"of":1,"for":1,"with":1};
D.nameTokens = function(s){ return String(s||"").toLowerCase().replace(/(\d)([a-z])/g, "$1 $2").replace(/([a-z])(\d)/g, "$1 $2").split(/[^a-z0-9]+/).filter(function(w){ return w && !STOP[w]; }).map(function(w){ return w.replace(/^0+(?=\d)/, ""); }); };
function lev(a, b){ var m=a.length, n=b.length; if(!m) return n; if(!n) return m; var p=[], i, j; for(j=0;j<=n;j++) p[j]=j;
  for(i=1;i<=m;i++){ var prev=p[0]; p[0]=i; for(j=1;j<=n;j++){ var t=p[j]; p[j]=Math.min(p[j]+1, p[j-1]+1, prev+(a[i-1]===b[j-1]?0:1)); prev=t; } } return p[n]; }
D.nameSim = function(a, b){
  var A=D.nameTokens(a), B=D.nameTokens(b); if(!A.length || !B.length) return 0;
  var sa={}, sb={}, inter=0; A.forEach(function(w){ sa[w]=1; }); B.forEach(function(w){ sb[w]=1; });
  Object.keys(sa).forEach(function(w){ if(sb[w]) inter++; else if(Object.keys(sb).some(function(x){ return x.length>3 && w.length>3 && lev(x,w)<=1; })) inter+=0.8; });
  var jac = inter/(Object.keys(sa).length+Object.keys(sb).length-inter);
  var x=A.slice().sort().join(" "), y=B.slice().sort().join(" "), lr=1-lev(x,y)/Math.max(x.length,y.length);
  return Math.max(jac, lr);
};
D.dupCheck = function(f, exceptId){
  var out={block:null, matches:[]}, tn=D.normId(f.toolNumber), pn=D.normId(f.partNumber);
  D.db.jobs.forEach(function(j){
    if(j.id===exceptId || j.status==="rejected") return;
    var why=[];
    if(tn && D.normId(j.toolNumber)===tn){ why.push("Same tooling number ("+j.toolNumber+")"); if(!out.block) out.block=j; }
    if(pn && (j.partNumbers||[]).concat([j.partNumber]).some(function(p){ return p && D.normId(p)===pn; })) why.push("Same part number ("+j.partNumber+")");
    var s = f.partName? D.nameSim(f.partName, j.partName) : 0;
    if(s>=0.6) why.push((s>=0.95? "Same" : "Similar")+" part name (“"+j.partName+"”)");
    if(why.length) out.matches.push({job:j, why:why, score:(why.length*10)+(tn && D.normId(j.toolNumber)===tn? 100 : 0)+s});
  });
  out.matches.sort(function(a,b){ return b.score-a.score; });
  return out;
};

/* ---------- values: official job values vs entries ---------- */
var MP = window.TJLMoldProfiles;
D.msColumns = function(p){ return (p.order||p.columns.map(function(_,i){ return i; })).filter(function(i){ return !!p.columns[i]; }); };
D.profiles = MP.profiles;
D.msParams = Object.assign({},R.MS_P);
Object.keys(MP.profiles).forEach(function(brand){
  MP.profiles[brand].forEach(function(sec){ sec.params.forEach(function(p){
    D.msParams[p[0]]={id:p[0],sec:sec,label:p[1],smart:true,text:p[2]==="text",columns:p[3],order:p[4]};
  }); });
});
D.msP = function(pid){ return D.msParams[pid]; };
D.msText = function(v,p){
  if(!p.smart) return R.msRowText(v,p);
  var vals=v && v.vals || [];
  return D.msColumns(p).map(function(i){ return vals[i] ? (p.columns.length>1? p.columns[i]+": " : "")+vals[i] : ""; }).filter(Boolean).join(" · ");
};
D.msDefsFor = function(j){
  var active=MP.profiles[j.machineType]; if(!active) return R.MS_DEFS;
  var saved=j.ms.rows||{}, d=D.draft && D.draft(j.id), draft=d && d.vals || {};
  var pending=(D.pending && D.pending(j.id)||[]).filter(function(e){ return e.src==="ms"; }).map(function(e){ return e.pid; });
  // Keep legacy values and pending entries visible without filling the new sheet with empty duplicate fields.
  var old=R.MS_DEFS.concat(MP.profiles.TMC,MP.profiles.Yizumi).filter(function(s){ return active.indexOf(s)<0; }).map(function(s){
    var params=s.params.filter(function(p){ return saved[p[0]] || Object.prototype.hasOwnProperty.call(draft,"ms:"+p[0]) || pending.indexOf(p[0])>=0; });
    return params.length? Object.assign({},s,{params:params,title:s.title+" · previously saved"}) : null;
  }).filter(Boolean);
  return active.concat(old);
};
D.secsFor = function(job){
  var generic=FORMS.sections(job.machineType,R.MS_DEFS);
  if(!MP.profiles[job.machineType]) return generic;
  var ms=D.msDefsFor(job).map(function(s){ return {id:s.id,title:s.title,ms:true,staged:!!s.staged,params:s.params.map(function(p){return {id:p[0],label:p[1]};})}; });
  // Retain general part information and any older sheet fields the crew still has in drafts or records.
  var d=D.draft && D.draft(job.id), dv=d && d.vals || {}, pending=D.pending? D.pending(job.id) : [];
  var sheets=generic.filter(function(s){ return !s.ms; }).map(function(s){
    if(s.id==="moldInfo") return s;
    var params=s.params.filter(function(p){ return job.sheet[p.id]!=null || Object.prototype.hasOwnProperty.call(dv,"sheet:"+p.id) || pending.some(function(e){ return e.src==="sheet" && e.pid===p.id; }); });
    return params.length? Object.assign({},s,{params:params}) : null;
  }).filter(Boolean);
  return ms.concat(sheets);
};
D.paramDef = function(job, src, pid){ if(src==="ms") return {label:(D.msP(pid)||{}).label||pid, ms:D.msP(pid)}; var found=null;
  D.secsFor(job).forEach(function(s){ if(s.ms) return; s.params.forEach(function(p){ if(p.id===pid) found={label:p.label, def:p, sec:s}; }); }); return found||{label:pid}; };
D.secOf = function(job, src, pid){ var t=""; D.secsFor(job).forEach(function(s){ s.params.forEach(function(p){ if(p.id===pid && (src==="ms")===!!s.ms) t=s.title; }); }); return t; };
D.valText = function(job, src, pid, v){
  if(v==null) return "";
  if(src==="ms"){ var P=D.msP(pid); return P? D.msText(v, P) : ""; }
  if(src==="job") return v? "Yes" : "No";
  if(src==="rb"){ if(!v || !v.v) return ""; return FORMS.ROBOT_AX.filter(function(a){ return v.v[a]; }).map(function(a){ return (a==="T"?"Time":a)+" "+v.v[a]; }).join(" · "); }
  if(Array.isArray(v)){ var d=D.paramDef(job, src, pid).def, cols=(d && d.cols)||[]; return v.map(function(x, i){ return x? (cols[i]? cols[i]+" "+x : x) : ""; }).filter(Boolean).join(" · "); }
  return String(v);
};
D.official = function(job, key){
  var k=key.split(":"), src=k[0], pid=k.slice(1).join(":");
  if(src==="ms") return (job.ms.rows||{})[pid] || null;
  if(src==="sheet") return job.sheet[pid]!=null? job.sheet[pid] : null;
  if(src==="rb") return (job.robot.steps||{})[pid] || null;
  if(src==="msnotes") return job.ms.notes||"";
  if(src==="job") return !!job.robot.hasRobot;
  return null;
};
D.keyText = function(job, key, v){ var k=key.split(":"); if(k[0]==="msnotes") return String(v||""); return D.valText(job, k[0], k.slice(1).join(":"), v); };
D.keyLabel = function(job, key){ var k=key.split(":"), src=k[0], pid=k.slice(1).join(":");
  if(src==="rb") return "Robot step "+pid; if(src==="msnotes") return "Machine settings notes"; if(src==="job") return "Job has a robot";
  return D.paramDef(job, src, pid).label; };

/* ---------- the shared store (demo: one object saved to this browser) ---------- */
D.db = null;
var saveT = null;
function dbKey(){ return "db:"+(D.db && D.db.ui && D.db.ui.user || "none"); }
// v2.10.1: a save that fails is shown on screen (D.sync.saveErr → the red banner), not only written to the console
function writeDb(){
  if(!D.db) return Promise.resolve();
  return D.kvSet(dbKey(), JSON.stringify(D.db)).then(function(){ if(D.sync.saveErr){ D.sync.saveErr=""; changed(); } }, function(e){
    console.warn("crew log save failed", e);
    var was=D.sync.saveErr; D.sync.saveErr="This phone couldn’t save your last change (its storage may be full). Keep Crew Log open, free some space, then tap Try saving again.";
    if(!was) changed();
    throw e; });
}
D.save = function(){ clearTimeout(saveT); saveT = setTimeout(function(){ writeDb().catch(function(){}); }, 250); D.syncSoon(); };
D.saveNow = function(){ clearTimeout(saveT); return writeDb(); };
D.audit = function(by, jobId, entryId, action, text){ D.db.audit.push({id:D.uid("a"), at:Date.now(), by:by, jobId:jobId||"", entryId:entryId||"", action:action, text:text||""}); };
D.job = function(id){ return D.db.jobs.filter(function(j){ return j.id===id; })[0]||null; };
D.entry = function(id){ return D.db.entries.filter(function(e){ return e.id===id; })[0]||null; };
D.jobLabel = function(j){ return j? j.toolNumber+" · "+j.partName : "(job removed)"; };

/* ---------- suggestion lists (built from the jobs + what people typed; Allen can add or remove) ---------- */
D.SUG_FIELDS = {customer:"Customer", partName:"Part name", partNumber:"Part number", toolNumber:"Tooling number", machineNumber:"Machine number", color:"Color", material:"Material", materialTech:"Technical name"};
D.sugList = function(field){
  var cnt={}, add=function(v, n){ v=String(v||"").trim(); if(!v) return; var k=v.toLowerCase(); if(!cnt[k]) cnt[k]={v:v, n:0}; cnt[k].n+=n||1; };
  D.db.jobs.forEach(function(j){ if(j.status==="rejected") return;
    if(field==="customer"){ add(j.customer); add(j.sheet.customer); } if(field==="partName"){ add(j.partName); } if(field==="partNumber"){ (j.partNumbers||[j.partNumber]).forEach(function(p){ add(p); }); }
    if(field==="toolNumber") add(j.toolNumber); if(field==="machineNumber") add(j.machineNumber);
    if(field==="color") add(j.sheet.color); if(field==="material") add(j.sheet.material_common); if(field==="materialTech") add(j.sheet.material_tech); });
  (D.db.typed[field]||[]).forEach(function(v){ add(v); });
  (D.db.sug.add[field]||[]).forEach(function(v){ add(v, 0.5); });
  var hid={}; (D.db.sug.hidden[field]||[]).forEach(function(v){ hid[String(v).toLowerCase()]=1; });
  return Object.keys(cnt).filter(function(k){ return !hid[k]; }).map(function(k){ return cnt[k]; }).sort(function(a,b){ return b.n-a.n || a.v.localeCompare(b.v); });
};
D.rememberTyped = function(field, v){ v=String(v||"").trim(); if(!v || !D.SUG_FIELDS[field]) return; var L=D.db.typed[field]||(D.db.typed[field]=[]); if(L.indexOf(v)<0) L.push(v); };

/* ===================== Firebase (project tooling-job-log) ===================== */
// The public web config is the same one the main app and the /crew/ viewer use (it is not a secret; access is set by the rules).
var FB_CONFIG = {apiKey:"AIzaSyAlq2gpHBKFWHbS2axqpQiuv5SR0qf5-aI", authDomain:"tooling-job-log.firebaseapp.com", projectId:"tooling-job-log",
  storageBucket:"tooling-job-log.firebasestorage.app", messagingSenderId:"693994162168", appId:"1:693994162168:web:5c9c79f3871a254de6780d"};
var FB = D.FB = {F:null, app:null, auth:null, db:null, st:null, user:null};
var COLORS = ["#1f6fb2","#7a4b9a","#1f8a4d","#a8792e","#b3392c","#0d7a7a","#5b6b2a","#8a3d6b"];
function colorFor(uid){ var h=0; String(uid||"").split("").forEach(function(c){ h=(h*31+c.charCodeAt(0))>>>0; }); return COLORS[h%COLORS.length]; }
function initials(n){ var p=String(n||"?").trim().split(/[\s@._-]+/).filter(Boolean); return ((p[0]||"?")[0]+((p[1]||"")[0]||"")).toUpperCase(); }
function userRec(uid, name, role){ var nm=String(name||"Crew").trim()||"Crew"; return {id:uid, name:nm.split(/\s+/)[0], full:nm, ini:initials(nm), role:role||"crew", color:colorFor(uid)}; }
D.auth = {state:"loading", msg:"", name:"", email:""};   // loading | signin | checking | pending | noinvite | revoked | error | in
D.sync = {busy:false, err:"", rulesMissing:false, lastOk:0, waiting:0, saveErr:"", persisted:null};
var unsubs = [], listening = false;
D.onChange = function(){};   // ui.js sets this to its render
function changed(){ try{ D.onChange(); }catch(e){ console.error(e); } }
function errText(e){ var c=e && e.code || "", m=e && e.message || String(e||"");
  if(/permission/i.test(c+m)) return "Not allowed yet — Allen may still need to publish the crew rules, or your access was changed.";
  if(/unavailable|network|offline/i.test(c+m)) return "No signal — it will try again.";
  if(/wrong-password|invalid-credential|user-not-found|invalid-login/i.test(c)) return "That email and password don’t match. Check them, or tap Forgot password.";
  if(/too-many-requests/i.test(c)) return "Too many tries — wait a few minutes and try again.";
  if(/email-already-in-use/i.test(c)) return "There is already an account with that email — sign in instead.";
  if(/weak-password/i.test(c)) return "Pick a password with at least 6 characters.";
  if(/invalid-email/i.test(c)) return "That email doesn’t look right.";
  return m.replace(/^Firebase:\s*/,"").replace(/\s*\(.*\)\.?$/,"") || "Something went wrong.";
}
D.errText = errText;
function fbLoad(){
  if(FB.ready) return FB.ready;
  FB.ready = new Promise(function(res, rej){
    if(window.TJLFirebase) return res(window.TJLFirebase);
    var s=document.createElement("script"); s.src="../vendor/firebase-tjl.js"; s.async=true;
    s.onload=function(){ window.TJLFirebase? res(window.TJLFirebase) : rej(new Error("The crew app didn’t load.")); };
    s.onerror=function(){ rej(new Error("The crew app needs a signal the first time it opens.")); };
    document.head.appendChild(s);
  }).then(function(F){
    var name="tjl-crew", cfg=window.__TJL_FB_CONFIG || FB_CONFIG;   // same name as the /crew/ viewer, so one sign-in covers both on this phone
    FB.F=F;
    FB.app=F.getApps().filter(function(a){ return a.name===name; })[0] || F.initializeApp(cfg, name);
    FB.auth=F.initializeAuth(FB.app, {persistence:[F.indexedDBLocalPersistence, F.browserLocalPersistence]});
    FB.db=F.initializeFirestore(FB.app, {localCache:F.memoryLocalCache(), ignoreUndefinedProperties:true});
    try{ FB.st=F.getStorage(FB.app); }catch(e){ FB.st=null; }
    var emu=window.__TJL_FB_EMU;   // tests only: local Firebase emulators
    if(emu){ F.connectAuthEmulator(FB.auth, "http://"+emu.host+":"+emu.auth, {disableWarnings:true}); F.connectFirestoreEmulator(FB.db, emu.host, emu.fs); if(emu.st && FB.st) F.connectStorageEmulator(FB.st, emu.host, emu.st); }
    return new Promise(function(res){ var first=true; F.onAuthStateChanged(FB.auth, function(u){ FB.user=u||null; if(first){ first=false; res(F); } authChanged(); }); });
  });
  FB.ready.catch(function(){ FB.ready=null; });
  return FB.ready;
}
function fd(p){ return FB.F.doc(FB.db, p); }
function fcol(p){ return FB.F.collection(FB.db, p); }
function tsMs(v){ try{ if(!v) return 0; if(typeof v==="number") return v; if(v.toMillis) return v.toMillis(); if(typeof v==="string") return Date.parse(v)||0; }catch(e){} return 0; }
function stop(){ unsubs.forEach(function(u){ try{ u(); }catch(e){} }); unsubs=[]; listening=false; }

/* ---------- sign in / account ---------- */
D.signIn = function(email, pw){ return fbLoad().then(function(F){ return F.signInWithEmailAndPassword(FB.auth, String(email||"").trim(), pw); }); };
D.createAccount = function(name, email, pw){ D.auth.name=String(name||"").trim().slice(0,80);
  return fbLoad().then(function(F){ return F.createUserWithEmailAndPassword(FB.auth, String(email||"").trim(), pw).then(function(c){ return F.updateProfile(c.user, {displayName:D.auth.name}).catch(function(){}).then(function(){ authChanged(); }); }); }); };
D.resetPw = function(email){ return fbLoad().then(function(F){ return F.sendPasswordResetEmail(FB.auth, String(email||"").trim()); }); };
D.signOut = function(){ return D.saveNow().catch(function(){}).then(function(){ return presenceWrite(true); }).catch(function(){}).then(function(){ stop(); return FB.F.signOut(FB.auth); }).then(function(){ D.db=null; changed(); }); };

var authSeq=0;
/* v2.10.1: opening with no signal. Access used to be checked with the server before anything was shown, so a cold start with no
   (or a very weak) signal ended on an error screen even though this person's jobs, drafts and unsent entries were on the phone.
   Now the last access the SERVER confirmed is remembered on this phone (kv "access:<uid>"). If it says this person was in, their
   local copy opens straight away and the server check runs behind it (and again when the signal returns). The server still decides:
   revoked or no longer a member → the local copy closes and the remembered access is dropped. Nothing can be sent or read from
   Firebase without the server's rules either way. */
var verifyT=null;
function rememberAccess(uid, acc){ return D.kvSet("access:"+uid, acc||null).catch(function(){}); }
function authChanged(){
  var seq=++authSeq; stop(); clearTimeout(verifyT);
  var u=FB.user;
  if(!u){ D.auth.state="signin"; D.db=null; changed(); return; }
  D.auth.state="checking"; D.auth.email=u.email||""; D.auth.verified=false; changed();
  D.kvGet("access:"+u.uid).catch(function(){ return null; }).then(function(acc){
    if(seq!==authSeq) return;
    var known = acc && (acc.owner===true || acc.role==="viewer");
    return (known? start(userRec(u.uid, acc.name || u.displayName || (u.email||"").split("@")[0], "crew"), acc.owner===true).catch(function(){}) : Promise.resolve()).then(function(){ if(seq===authSeq) verifyAccess(seq); });
  });
}
function verifyLater(seq){ clearTimeout(verifyT); verifyT=setTimeout(function(){ if(seq===authSeq && !D.auth.verified) verifyAccess(seq); }, 30000); }
window.addEventListener("online", function(){ if(FB.user && !D.auth.verified && D.auth.state==="in") verifyAccess(authSeq); });
function verifyAccess(seq){
  var F=FB.F, u=FB.user; if(!u || seq!==authSeq || D.auth.verifying===seq) return;
  var fail=function(e){
    if(seq!==authSeq) return;
    if(D.auth.state==="in" && D.db){ verifyLater(seq); return; }   // opened from this phone's copy: keep working, check again later
    D.auth.state="error"; D.auth.msg=errText(e); changed();
  };
  D.auth.verifying=seq;
  F.getDoc(fd("config/app")).then(function(s){
    if(D.auth.verifying===seq) D.auth.verifying=0;
    if(seq!==authSeq) return;
    var owner=s.exists() && s.data().ownerUid===u.uid;
    if(owner){
      D.auth.verified=true; rememberAccess(u.uid, {owner:true, name:u.displayName || "Allen", at:Date.now()});
      if(D.auth.state==="in" && D.db){ D.auth.isOwner=true; changed(); return; }
      return start(userRec(u.uid, u.displayName || "Allen", "crew"), true);
    }
    unsubs.push(F.onSnapshot(fd("members/"+u.uid), function(ms){
      if(seq!==authSeq) return;
      var m=ms.exists()? ms.data() : null;
      D.auth.verified=true;
      if(m && m.role==="viewer"){
        var nm=m.name || u.displayName || (u.email||"").split("@")[0];
        rememberAccess(u.uid, {role:"viewer", name:nm, at:Date.now()});
        if(D.auth.state!=="in") start(userRec(u.uid, nm, "crew"), false); else { D.auth.isOwner=false; D.me().full=m.name||D.me().full; changed(); }
        return;
      }
      rememberAccess(u.uid, null);
      if(D.auth.state==="in"){ stop(); D.db=null; }
      if(m && m.role==="revoked"){ D.auth.state="revoked"; changed(); return; }
      checkRequest(seq);
    }, fail));
  }).catch(function(e){ if(D.auth.verifying===seq) D.auth.verifying=0; fail(e); });
}
function checkRequest(seq){
  var F=FB.F, u=FB.user, em=String(u.email||"").toLowerCase();
  return F.getDoc(fd("requests/"+u.uid)).then(function(s){
    if(seq!==authSeq) return;
    if(s.exists()){ D.auth.state="pending"; changed(); return; }
    return F.getDoc(fd("invites/"+em)).then(function(iv){
      if(seq!==authSeq) return;
      if(!iv.exists()){ D.auth.state="noinvite"; changed(); return; }
      var nm=(D.auth.name || u.displayName || (iv.data()||{}).name || em.split("@")[0]).slice(0,80);
      return F.setDoc(fd("requests/"+u.uid), {uid:u.uid, email:em, name:nm, at:F.serverTimestamp()}).then(function(){ D.auth.state="pending"; changed(); });
    });
  }).catch(function(e){ D.auth.state="error"; D.auth.msg=errText(e); changed(); });
}

/* ---------- the local copy for this person ---------- */
function freshDb(uid){ return {v:1, created:Date.now(), ui:{user:uid, online:true, mt:{}, cats:{}}, jobs:[], entries:[], audit:[], presence:{}, drafts:{}, outbox:{}, sug:{add:{}, hidden:{}}, typed:{}}; }
function start(me, isOwner){
  D.USERS[me.id]=me; D.auth.isOwner=!!isOwner;
  return D.kvGet("db:"+me.id).then(function(s){
    var db=null; if(s){ try{ db=JSON.parse(s); }catch(e){} }
    if(!db || db.v!==1) db=freshDb(me.id);
    db.ui=db.ui||{}; db.ui.user=me.id; db.ui.online=true; db.ui.mt=db.ui.mt||{}; db.ui.cats=db.ui.cats||{}; db.presence={}; db.outbox={};
    ["jobs","entries","audit"].forEach(function(k){ if(!Array.isArray(db[k])) db[k]=[]; });
    ["drafts","sug","typed"].forEach(function(k){ if(!db[k] || typeof db[k]!=="object") db[k]={}; }); db.sug.add=db.sug.add||{}; db.sug.hidden=db.sug.hidden||{};
    D.db=db; D.auth.state="in"; listen(); changed(); D.syncSoon();
    protectStorage(); setTimeout(function(){ D.tidyPhotos().catch(function(){}); }, 20000);
  });
}
/* v2.10.1: ask the phone not to clear this app's storage when it runs low on space (entries and photos wait here until they are sent).
   Chrome decides by itself (it says yes for an installed app or one that is used often); there is no prompt. */
function protectStorage(){
  try{
    var st=navigator.storage; if(!st || !st.persist) return;
    (st.persisted? st.persisted() : Promise.resolve(false)).then(function(p){ return p || st.persist(); }).then(function(p){ var was=D.sync.persisted; D.sync.persisted=!!p; if(was!==D.sync.persisted) changed(); }).catch(function(){});
  }catch(e){}
}
/* v2.10.1: photos I sent stay on this phone only while they are useful. A photo is removed from this phone 14 days after Allen
   accepted or declined it (the decision came from the server, so the upload is confirmed). The entry stays; its picture is then
   shown from the copy in Storage (see D.blobUrl). Never touched: photos not sent yet, photos still waiting for Allen, withdrawn
   photos, and anything on Allen's own phone (there, accepted photos still have to go into his crew file). */
var KEEP_SENT_MS = 14*86400000;
D.tidyPhotos = function(now){
  if(!D.db || D.auth.state!=="in" || D.auth.isOwner) return Promise.resolve(0);
  var me=D.db.ui.user, t=now||Date.now();
  var L=D.db.entries.filter(function(e){ return e.kind==="photo" && e.by===me && e.up===true && e.blob && !e.cleared && e.decidedBy==="allen"
    && (e.status==="accepted" || e.status==="rejected") && e.decidedAt && t-e.decidedAt>KEEP_SENT_MS; });
  return L.reduce(function(p, e){ return p.then(function(){ return D.blobDel(e.blob).then(function(){ e.cleared=true; }, function(){}); }); }, Promise.resolve())
    .then(function(){ if(L.length) D.saveQuiet(); return L.length; });
};
D.me = function(){ return D.db && D.USERS[D.db.ui.user]; };

/* ---------- Allen's jobs (read-only) → the crew screens' job shape ---------- */
var SHEET_FROM = {part_no:"part_number", color:"color", material:"material_common", cavities:"cavities_no", mach_cycle:"machine_cycle", date:"date_recorded", dryer:"dryer_temp"};
function splitParts(s){ return String(s==null? "" : s).split(/[,;\n]+/).map(function(x){ return x.trim(); }).filter(Boolean); }
function asArr(x){ return Array.isArray(x)? x : []; }
function asObj(x){ return x && typeof x==="object" && !Array.isArray(x)? x : {}; }
function asStr(x){ return x==null? "" : String(x); }
// v2.9.25: never throw on a bad field — skip it and keep the job
D.placeholderJob = function(id, data, raw, why){
  data=asObj(data); raw=asObj(raw);
  console.warn("Crew log: couldn’t read job "+id+(why? " ("+why+")" : ""), why||"");
  return {id:String(id||""), status:"official", mainStatus:asStr(raw.status||data.status)||"active",
    toolNumber:asStr(raw.toolNumber||data.toolNumber), partName:asStr(raw.partName||data.partName), description:"", partNumber:"", partNumbers:[],
    customer:asStr(raw.customer||data.customer), machineNumber:asStr(raw.press||data.press), machineType:"", typeFromAllen:false,
    createdBy:"allen", createdAt:tsMs(raw.createdAt||data.updatedAt), media:{}, mediaTok:{}, ownerPhotos:[], photoCats:[],
    ms:{rows:{}, notes:""}, sheet:{}, robot:{hasRobot:false, steps:{}, extras:[]}, settingsLog:[], example:!!(raw.example||data.example),
    broken:true, brokenWhy:asStr(why||"Couldn’t read this job")};
};
D.mapJob = function(id, raw){
  raw=asObj(raw);
  var f={};
  asArr(raw.sections).forEach(function(s){
    if(!s || typeof s!=="object" || s.hidden) return;
    asArr(s.fields).forEach(function(x){
      try{ if(x && x.key && f[x.key]==null && asStr(x.value).trim()) f[x.key]=asStr(x.value).trim(); }catch(e){}
    });
  });
  var rows={}, ms=asObj(raw.machineSettings);
  Object.keys(asObj(ms.rows)).forEach(function(k){
    try{
      var r=ms.rows[k];
      if(r && typeof r==="object" && (asArr(r.vals).some(function(v){ return asStr(v).trim(); }) || asStr(r.extra).trim()))
        rows[k]={vals:asArr(r.vals).map(function(v){ return asStr(v); }), extra:asStr(r.extra), same:!!r.same};
    }catch(e){}
  });
  var steps={};
  asArr(raw.settingsLog).forEach(function(run){
    try{
      var rs=asObj(run && run.rsteps);
      Object.keys(rs).forEach(function(n){
        try{
          var s=asObj(rs[n]), o=steps[n]||(steps[n]={t:"", v:{}});
          if(s.t) o.t=asStr(s.t);
          Object.keys(asObj(s.v)).forEach(function(a){ if(asStr(s.v[a]).trim()) o.v[a]=asStr(s.v[a]); });
        }catch(e){}
      });
    }catch(e){}
  });
  var sheet={}; Object.keys(SHEET_FROM).forEach(function(k){ if(f[k]) sheet[SHEET_FROM[k]]=f[k]; });
  if(raw.partName) sheet.part_name=asStr(raw.partName); if(raw.customer) sheet.customer=asStr(raw.customer); if(raw.press) sheet.machine_no=asStr(raw.press);
  var pns=splitParts(f.part_no), mt=raw.machineType==="TMC" || raw.machineType==="Yizumi"? raw.machineType : ((D.db && D.db.ui && D.db.ui.mt || {})[id] || "");
  var photos=[];
  asArr(raw.photos).forEach(function(p){ try{ if(p && p.id && (!p.mach || p.mach==="main" || p.mach==="all")) photos.push({id:asStr(p.id), label:asStr(p.label||"Photo"),cat:asStr(p.cat),catLabel:asStr(p.catLabel)}); }catch(e){} });
  var cats=[]; try{ cats=D.cleanCats(raw.photoCats); }catch(e){ console.warn("Crew log: job "+id+" categories", e); }
  return {id:id, status:"official", mainStatus:asStr(raw.status)||"active", toolNumber:asStr(raw.toolNumber), partName:asStr(raw.partName||f.description), description:asStr(f.description), partNumber:pns[0]||"", partNumbers:pns,
    customer:asStr(raw.customer), machineNumber:asStr(raw.press), machineType:mt, typeFromAllen:!!(raw.machineType==="TMC" || raw.machineType==="Yizumi"), createdBy:"allen", createdAt:tsMs(raw.createdAt),
    media:asObj(raw._media), mediaTok:asObj(raw._mediaTok), ownerPhotos:photos,
    photoCats:cats, ms:{rows:rows, notes:asStr(ms.notes)}, sheet:sheet, robot:{hasRobot:Object.keys(steps).length>0, steps:steps, extras:[]}, settingsLog:[], example:!!raw.example};
};
// v2.9.25: one job from a Firestore doc — always returns a job, never throws
D.readSharedJob = function(id, data){
  data=asObj(data);
  var raw=null, why="";
  try{
    if(typeof data.data==="string") raw=JSON.parse(data.data);
    else if(data.data && typeof data.data==="object") raw=data.data;
    else if(data.data==null) why="missing job data";
    else why="job data isn’t text";
  }catch(e){ why="job data isn’t valid JSON"; console.warn("Crew log: couldn’t parse job "+id, e); }
  if(raw && (typeof raw!=="object" || Array.isArray(raw))){ why="job data isn’t a job object"; raw=null; }
  if(raw){
    try{ var j=D.mapJob(id, raw); if(j && j.id) return j; why=why||"empty job"; }
    catch(e){ why="couldn’t map this job"; console.warn("Crew log: couldn’t map job "+id, e); }
  }
  return D.placeholderJob(id, data, raw, why||"Couldn’t read this job");
};
D.setMachineType = function(jobId, t){ D.db.ui.mt[jobId]=t; var j=D.job(jobId); if(j && !j.typeFromAllen) j.machineType=t; D.save(); };
D.USERS.allen = userRec("allen", "Allen", "owner");

function listen(){
  if(listening) return; listening=true;
  var F=FB.F, uid=D.db.ui.user;
  unsubs.push(F.onSnapshot(fcol("jobs"), function(qs){
    var off=[]; qs.docs.forEach(function(d){
      try{ off.push(D.readSharedJob(d.id, d.data()||{})); }
      catch(e){ console.warn("Crew log: job "+d.id+" recovered as a placeholder", e); off.push(D.placeholderJob(d.id, d.data()||{}, null, e && e.message)); }
    });
    var mine=D.db.jobs.filter(function(j){ return j.status!=="official"; });
    // a crew job Allen added shows up as his own job once he syncs — then the crew copy steps aside
    mine=mine.filter(function(j){ return !(j.status==="accepted" && off.some(function(o){ return D.normId(o.toolNumber)===D.normId(j.toolNumber); })); });
    D.db.jobs=off.concat(mine); D.db.jobsAt=Date.now(); D.sync.jobsErr=""; D.saveQuiet(); changed();
  }, function(e){ D.sync.jobsErr=errText(e); changed(); }));
  unsubs.push(F.onSnapshot(F.query(fcol("crewEntries"), F.where("uid","==",uid)), function(qs){
    D.sync.rulesMissing=false; var ch=false;
    qs.docs.forEach(function(d){ var o=d.data()||{}, st=o.status||"pending";
      if(o.kind==="job"){ var j=D.job((o.job||{}).crewJobId); if(j && j.status!=="official" && (st==="accepted" || st==="rejected") && j.status!==st){ j.status=st; j.reason=o.reason||""; j.up=true; ch=true; } return; }
      var e=D.entry(d.id);
      if(!e && o.entry){ try{ e=JSON.parse(o.entry); e.up=true; e.blob=""; D.db.entries.push(e); ch=true; }catch(x){ e=null; } }
      if(!e) return; if(!e.up){ e.up=true; ch=true; }
      if(st!==e.status && st!=="pending"){ e.status=st; e.reason=o.reason||""; e.decidedBy="allen"; e.decidedAt=tsMs(o.decidedAt)||Date.now(); ch=true; }
    });
    if(ch){ D.saveQuiet(); changed(); }
  }, function(e){ if(/permission/i.test(e && (e.code||e.message) || "")) D.sync.rulesMissing=true; D.sync.err=errText(e); changed(); }));
  unsubs.push(F.onSnapshot(F.query(fcol("notes"), F.where("authorUid","==",uid)), function(qs){
    var ch=false; qs.docs.forEach(function(d){ var o=d.data()||{}, e=D.entry(d.id); if(!e) return; if(!e.up){ e.up=true; ch=true; }
      if(o.status==="ack" && e.status==="pending"){ e.status="accepted"; e.reason=o.ackReply||""; e.decidedBy="allen"; e.decidedAt=tsMs(o.ackAt)||Date.now(); ch=true; } });
    if(ch){ D.saveQuiet(); changed(); }
  }, function(){}));
  unsubs.push(F.onSnapshot(fcol("crewPresence"), function(qs){
    var P={}; qs.docs.forEach(function(d){ var o=d.data()||{}; if(d.id===uid || !o.jobId) return; P[d.id]={jobId:o.jobId, mode:o.mode||"viewing", at:tsMs(o.at)||Date.now()}; if(!D.USERS[d.id]) D.USERS[d.id]=userRec(d.id, o.name, "crew"); });
    var mine=D.db.presence[uid]; D.db.presence=P; if(mine) D.db.presence[uid]=mine; changed();
  }, function(){}));
}
D.saveQuiet = function(){ clearTimeout(saveT); saveT=setTimeout(function(){ writeDb().catch(function(){}); }, 250); };

/* ---------- presence: which job I have open (for the "this job is active" warning on other phones) ---------- */
var presLast="", presAt=0;
function presenceWrite(clear){
  if(!FB.user || !D.db || D.auth.state!=="in") return Promise.resolve();
  var uid=D.db.ui.user, p=clear? null : D.db.presence[uid], sig=p? p.jobId+"|"+p.mode : "";
  if(sig===presLast && (!p || Date.now()-presAt<5*60000)) return Promise.resolve();
  presLast=sig; presAt=Date.now();
  return FB.F.setDoc(fd("crewPresence/"+uid), {uid:uid, name:(D.me()||{}).full||"Crew", jobId:p? p.jobId : "", mode:p? p.mode : "", at:FB.F.serverTimestamp()}).catch(function(){ presLast=""; });
}

/* ---------- sending: everything I logged goes up as soon as there is a signal ---------- */
var syncT=null;
D.syncSoon = function(){ clearTimeout(syncT); syncT=setTimeout(function(){ D.syncNow(); }, 400); };
D.waiting = function(){ if(!D.db) return []; var me=D.db.ui.user;
  return D.db.entries.filter(function(e){ return e.by===me && ((!e.up && (e.status==="pending")) || (e.status==="withdrawn" && e.up && !e.wdUp)); })
    .concat(D.db.jobs.filter(function(j){ return j.status==="new" && j.createdBy===me && !j.up; })); };
function jobSnap(j){ return {crewJobId:j.id, isNew:j.status!=="official", toolNumber:j.toolNumber||"", partName:j.partName||"", description:j.description||"", partNumbers:(j.partNumbers||[]).slice(0,20),
  customer:j.customer||"", machineType:j.machineType||"", machineNumber:j.machineNumber||""}; }
function confOf(sc){ if(!sc) return null; if(sc.ax){ var m=null; Object.keys(sc.ax).forEach(function(a){ var c=sc.ax[a]; if(typeof c==="number" && (m==null || c<m)) m=c; }); if(m!=null) return m; } return typeof sc.conf==="number"? sc.conf : null; }
function valueObj(e, j){
  var sc=e.scanned, base={conf:confOf(sc), checked:!!(sc && sc.checked)};
  if(e.kind==="robotExtra") return Object.assign({key:"rbx:"+e.name, label:e.name, value:{name:e.name, value:e.value, unit:e.unit||""}, text:e.value+(e.unit? " "+e.unit : ""), unit:"", sec:"", secTitle:""}, base);
  var k=D.entryKey(e), kk=k.split(":"), v={key:k, label:D.keyLabel(j, k), value:D.clone(e["new"]), text:D.keyText(j, k, e["new"]), unit:"", sec:"", secTitle:""};
  if(kk[0]==="sheet"){ var pd=D.paramDef(j, "sheet", kk.slice(1).join(":")); v.unit=(pd.def && pd.def.unit)||""; v.sec=pd.sec? pd.sec.id : ""; v.secTitle=pd.sec? pd.sec.title : ""; }
  if(v.value==null) v.value=""; return Object.assign(v, base);
}
function stripEntry(e){ var c=D.clone(e); delete c.blob; delete c.up; delete c.wdUp; return JSON.stringify(c); }
function upOne(x){
  var F=FB.F, me=D.me(), uid=D.db.ui.user, base={uid:uid, by:me.full, email:FB.user.email||"", createdAt:F.serverTimestamp(), status:"pending", app:"crew-log", ver:D.VERSION};
  if(x.toolNumber!==undefined && x.ms){ // a new job I started
    return F.setDoc(fd("crewEntries/job-"+x.id), Object.assign(base, {kind:"job", jobId:"", job:jobSnap(x), why:"", changeDate:D.today(), batch:"", entry:""})).then(function(){ x.up=true; });
  }
  var e=x, j=D.job(e.jobId); if(!j) return Promise.resolve();
  if(e.status==="withdrawn") return (e.kind==="note" && j.status==="official"? Promise.resolve() : F.updateDoc(fd("crewEntries/"+e.id), {status:"withdrawn"})).then(function(){ e.wdUp=true; });
  var doc=Object.assign(base, {kind:e.kind==="file"? "note" : e.kind, jobId:j.status==="official"? j.id : "", job:jobSnap(j), why:String(e.why||"").slice(0,1000), changeDate:e.changeDate||D.today(), batch:e.batch||"", entry:stripEntry(e)});
  if(e.kind==="note" && j.status==="official"){
    return F.setDoc(fd("notes/"+e.id), {jobId:j.id, authorUid:uid, authorName:me.full, authorEmail:FB.user.email||"", createdAt:F.serverTimestamp(), setting:"Note from the crew log", oldValue:"", newValue:"", unit:"",
      why:(String(e.text||"")+((e.about||[]).length? " ["+e.about.join(", ")+"]" : "")).slice(0,1000), status:"open"}).then(function(){ e.up=true; });
  }
  if(e.kind==="photo"){
    var path="crew/"+uid+"/"+e.id+"/"+e.id+".jpg";
    return D.blobGet(e.blob).then(function(b){ if(!b) throw new Error("The photo is missing on this phone."); if(!FB.st) throw new Error("Photos can’t be sent from this phone.");
      return F.uploadBytes(F.sref(FB.st, path), b, {contentType:"image/jpeg"}); })
      .then(function(){ doc.photo={path:path, cat:e.cat||"other", catLabel:e.catLabel||"", caption:String(e.caption||"").slice(0,300)}; return F.setDoc(fd("crewEntries/"+e.id), doc); }).then(function(){ e.up=true; });
  }
  if(e.kind==="value" || e.kind==="robot" || e.kind==="robotExtra"){ doc.v=valueObj(e, j); return F.setDoc(fd("crewEntries/"+e.id), doc).then(function(){ e.up=true; }); }
  return F.setDoc(fd("crewEntries/"+e.id), doc).then(function(){ e.up=true; });
}
D.syncNow = function(){
  if(D.sync.busy || !D.db || D.auth.state!=="in" || !FB.user) return Promise.resolve();
  presenceWrite(false);
  var L=D.waiting(), was=D.sync.waiting; D.sync.waiting=L.length; if(!L.length){ if(was) changed(); return Promise.resolve(); }
  if(navigator.onLine===false){ D.sync.err="No signal — saved on this phone. It sends when the signal is back."; changed(); return Promise.resolve(); }
  D.sync.busy=true; changed();
  // new jobs first, so Allen sees the job before its entries
  L.sort(function(a,b){ return (a.ms? 0 : 1)-(b.ms? 0 : 1); });
  var bad=0, lastErr=null;
  return L.reduce(function(p, x){ return p.then(function(){ return upOne(x).catch(function(e){ bad++; lastErr=e; if(/permission/i.test(e && (e.code||e.message) || "")) D.sync.rulesMissing=true; }); }); }, Promise.resolve())
    .then(function(){ D.sync.busy=false; D.sync.waiting=D.waiting().length; D.sync.err=bad? errText(lastErr) : ""; if(!bad) D.sync.lastOk=Date.now(); D.saveQuiet(); changed();
      if(bad){ clearTimeout(syncT); syncT=setTimeout(function(){ D.syncNow(); }, 30000); }
      else if(D.waiting().some(function(x){ return L.indexOf(x)<0; })) D.syncSoon(); });
};
window.addEventListener("online", function(){ D.syncSoon(); });

/* ---------- start ---------- */
D.load = function(){ return fbLoad().then(function(){ return false; }); };
D.audit = function(by, jobId, entryId, action, text){ if(!D.db) return; D.db.audit.push({id:D.uid("a"), at:Date.now(), by:by, jobId:jobId||"", entryId:entryId||"", action:action, text:text||""}); if(D.db.audit.length>400) D.db.audit=D.db.audit.slice(-400); };
})();
