/* Crew log (v2.9.18) — the crew demo's screens on real data. Crew: Jobs · Drafts · Me. Allen reviews in the main app's 📥 Crew inbox,
   so the owner screens of the demo are never shown here. */
(function(){
"use strict";
var D=window.CrewDemo, R=window.TJLReader, FORMS=window.CrewForms, H=D.esc;
var $=function(s, r){ return (r||document).querySelector(s); }, $$=function(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); };
var S={depth:0, route:{v:"home"}, modal:null, open:{}, x4:{}, warned:{}, filt:{job:"", by:"", kind:"", status:"pending"}, q:"", pdf:{draft:true, pending:true}, nj:null, audit:{job:"", by:""}};
var TAB_LABEL={overview:"Overview", feed:"Feed", settings:"Mold & operation", robot:"Robot", photos:"Photos", notes:"Notes", log:"Run history", audit:"Audit", pdf:"PDF"};

/* ---------- small helpers ---------- */
function toast(t, ms){ var el=$("#toast"); $("#toastT").textContent=t; el.classList.add("on"); clearTimeout(toast.t); toast.t=setTimeout(function(){ el.classList.remove("on"); }, ms||2800); }
function busy(on, t, s, pc){ var b=$("#busy"); if(!on){ b.classList.remove("on"); return; } b.classList.add("on"); if(t!=null) $("#busyT").textContent=t; $("#busyS").textContent=s||""; $("#busyBar").style.width=(pc==null? 8 : Math.max(4, Math.min(100, pc)))+"%"; }
function av(u){ u=D.USERS[u]||u; return '<span class="av" style="background:'+u.color+'">'+H(u.ini)+'</span>'; }
function uname(id){ return (D.USERS[id]||{name:id}).name; }
function mtype(j){ var t=j.machineType==="TMC"; return '<span class="mt"><span class="dot '+(t?"r":"b")+'"></span>'+H(j.machineType)+'</span>'; }
function stChip(s){ return {pending:'<span class="chip warn">Waiting for Allen</span>', accepted:'<span class="chip good">Accepted</span>', rejected:'<span class="chip bad">Rejected</span>', withdrawn:'<span class="chip">Withdrawn</span>', queued:'<span class="chip">In outbox · no signal</span>', deleted:'<span class="chip bad">Deleted</span>'}[s]||""; }
function job(){ return D.job(S.route.jobId); }
function fmtSize(n){ return n>1048576? (n/1048576).toFixed(1)+" MB" : Math.max(1, Math.round(n/1024))+" KB"; }
function owTile(im, why){   // v2.9.20: say it on the picture itself
  var btn=im.closest("button, .vi"); if(!btn) return; btn.classList.add("owfail"); im.removeAttribute("src");
  var s=btn.querySelector(".owerr"); if(!s){ s=document.createElement("span"); s.className="owerr"; btn.appendChild(s); } s.textContent="⚠ Can’t load — "+why;
  var t=$("#owPhotoErr"); if(t) t.innerHTML='<b>⚠ Allen’s pictures can’t be opened:</b> '+H(why)+' <button class="btn ghost" data-act="owRetry" style="margin-top:6px">Try again</button>';
}
function owShow(im, u, id){
  var timer=setTimeout(function(){ if(im.onerror) im.onerror(); }, 15000);
  im.onerror=function(){ im.onerror=null; clearTimeout(timer); var why=navigator.onLine? "the picture didn’t load (no image from Storage). Try Sync now in the main app, or check the Storage → Firestore permission in Google Cloud." : "the picture didn’t load (no signal)"; D.owFail[id]=why; D.photoErr=why; D.owFailAt=Date.now(); owTile(im, why); };
  im.onload=function(){ clearTimeout(timer); var b=im.closest("button, .vi"); if(b){ b.classList.remove("owload"); } };
  im.src=u;
}
function hydrate(root){ $$("img[data-blob]", root||document).forEach(function(im){ var id=im.getAttribute("data-blob"); if(!id){ return; }
  var ow=id.slice(0,3)==="ow:";
  if(ow){ var b0=im.closest("button, .vi"); if(b0 && !b0.classList.contains("owfail")) b0.classList.add("owload"); if(D.owFail[id] && Date.now()-(D.owFailAt||0)<20000){ owTile(im, D.owFail[id]); return; } }
  var u=D.blobUrlNow(id); if(u){ if(ow) owShow(im, u, id); else im.src=u; return; }
  D.blobUrl(id).then(function(u){ if(u){ if(ow) owShow(im, u, id); else im.src=u; return; } if(ow) owTile(im, D.owFail[id]||D.photoErr||"it didn’t load"); }); }); }
function dl(field){ return D.SUG_FIELDS[field]? ' list="dl-'+field+'"' : ""; }
function datalists(){ return Object.keys(D.SUG_FIELDS).map(function(f){ return '<datalist id="dl-'+f+'">'+D.sugList(f).map(function(x){ return '<option value="'+H(x.v)+'">'; }).join("")+'</datalist>'; }).join(""); }
function badge(){ var n=D.isOwner()? D.inboxCount() : 0; try{ if(navigator.setAppBadge){ if(n) navigator.setAppBadge(n); else navigator.clearAppBadge(); } }catch(e){} }

/* ---------- navigation (Android back button closes a sheet first, then goes back a screen) ---------- */
// Keep the list location separate from the job detail's scroll position.
var jobsSpot=null;
function isJobs(r){ return r.v==="home" || r.v==="jobs"; }
function rememberJobs(){
  if(!isJobs(S.route) || !D.db || D.auth.state!=="in") return;
  jobsSpot={y:Math.max(0, window.scrollY), user:D.db.ui.user};
}
function restoreJobs(){
  window.scrollTo(0, jobsSpot && D.db && jobsSpot.user===D.db.ui.user? jobsSpot.y : 0);
}
function go(r, replace){ rememberJobs(); leaving(r); S.route=r; D.db.ui.routes=D.db.ui.routes||{}; D.db.ui.routes[D.db.ui.user]=r; D.save();
  if(replace) history.replaceState({r:r, d:S.depth}, ""); else { S.depth++; history.pushState({r:r, d:S.depth}, ""); } render(); if(isJobs(r)) restoreJobs(); else window.scrollTo(0,0); }
function leaving(next){ var cur=S.route; if(cur.v==="job" && (next.v!=="job" || next.jobId!==cur.jobId)){ var p=D.db.presence[D.db.ui.user]; if(p && p.jobId===cur.jobId) D.presenceClear(); } }
window.addEventListener("popstate", function(ev){
  if(S.modal && S.ph && S.ph.preview!=null && ev.state && ev.state.m && !ev.state.photoPreview){
    var p=S.ph, target=p.preview; p.preview=null; p.previewClosing=false;
    showPhotoReview(p, target); return;
  }
  if(S.modal){ clearPhotoDraft(); var note=S.noteReview; S.noteReview=null; var cb=S.afterClose; S.modal=null; S.afterClose=null; $("#modal").className=""; $("#sheet").innerHTML=""; if(cb) cb(); else if(S.dirty) render(); if(note) restoreNote(note); return; }
  var r=(ev.state && ev.state.r) || {v:"home"}; S.depth=(ev.state && ev.state.d)||0; rememberJobs(); leaving(r); S.route=r; render();
  if(isJobs(S.route)){ restoreJobs(); var backTo=S.route; requestAnimationFrame(function(){ if(S.route===backTo) restoreJobs(); }); }
});
function openModal(html, cls){ var first=!S.modal; S.modal=true; $("#sheet").innerHTML=html; $("#modal").className="on"+(cls? " "+cls : ""); if(first) history.pushState({m:1, r:S.route, d:S.depth}, ""); hydrate($("#sheet")); $("#sheet").scrollTop=0; }
function closeModal(cb){ if(!S.modal){ if(cb) cb(); return; } S.afterClose=cb||null; history.back(); }

/* ---------- top strip: who am I + signal + reset ---------- */
function demoBar(){
  var me=D.me()||{}, y=D.sync, w=D.waiting().length, st;
  if(y.busy) st='<span class="ib">⏫ Sending…</span>';
  else if(w) st='<button class="ib off" data-act="flush">⏳ '+w+' to send</button>';
  else st='<span class="ib" style="border-color:#2f6b47;background:#1d3a2a">✓ Sent</span>';
  $("#demoBar").innerHTML='<span class="tag" style="background:#9fd3ff;color:#0b2b4a">CREW</span><span class="va" style="font-weight:700;color:#fff">'+H(me.full||"")+'</span><span class="sp"></span>'+st
    +'<a class="ib" style="text-decoration:none;display:inline-flex;align-items:center" href="../crew/'+(S.route.v==="job" && S.route.jobId && (D.job(S.route.jobId)||{}).status==="official"? "#/job/"+encodeURIComponent(S.route.jobId) : "")+'">📄 Sheets</a>';
  document.documentElement.style.setProperty("--dbh", $("#demoBar").offsetHeight+"px");
}
function syncBanner(){
  var y=D.sync, h="";
  if(y.rulesMissing) h+='<div class="banner warn"><span class="bi">🔒</span><div>Your entries are saved on this phone but can’t be sent yet. Allen needs to switch on crew entries (publish the crew rules). They send by themselves after that.</div></div>';
  else if(y.err && D.waiting().length) h+='<div class="banner warn"><span class="bi">⏳</span><div>'+H(y.err)+' '+D.waiting().length+' waiting on this phone.</div></div>';
  if(y.saveErr) h+='<div class="banner bad"><span class="bi">!</span><div>'+H(y.saveErr)+' <button class="btn ghost" data-act="saveRetry" style="margin-top:6px">Try saving again</button></div></div>';   // v2.10.1
  if(y.jobsErr) h+='<div class="banner bad"><span class="bi">!</span><div>Couldn’t get Allen’s jobs: '+H(y.jobsErr)+'</div></div>';
  return h;
}
function authView(){
  var a=D.auth, h='<div style="max-width:440px;margin:0 auto;padding:18px 4px">';
  h+='<div style="text-align:center;margin:10px 0 16px"><div style="font:700 30px \'Barlow Condensed\';color:var(--primary)">Crew log</div><div class="hint">Tooling Job Log · log machine settings, robot steps and setup photos for Allen</div></div>';
  if(a.state==="loading" || a.state==="checking") return h+'<div class="empty">'+(a.state==="checking"? "Checking your access…" : "Loading…")+'</div></div>';
  if(a.state==="signin"){
    var su=S.signup;
    h+='<div class="card"><div class="card-bd">'+(su? '<b>Create your crew account</b><div class="hint">Use the email Allen invited. After you create it, Allen approves you.</div><span class="fl">Your name *</span><input class="inp" id="auName" autocomplete="name" placeholder="e.g. Mike Ortiz">'
      : '<b>Sign in</b><div class="hint">Same email and password as the crew viewer.</div>')
      +'<span class="fl">Email *</span><input class="inp" id="auEmail" type="email" autocomplete="email" inputmode="email" value="'+H(a.email||"")+'">'
      +'<span class="fl">Password *</span><input class="inp" id="auPw" type="password" autocomplete="'+(su? "new-password" : "current-password")+'">'
      +(a.msg? '<div class="banner bad" style="margin-top:10px"><div>'+H(a.msg)+'</div></div>' : '')
      +'<div class="btnrow" style="margin-top:12px"><button class="btn primary" data-act="'+(su? "auCreate" : "auSignIn")+'">'+(su? "Create account" : "Sign in")+'</button></div>'
      +'<div class="btnrow" style="margin-top:8px">'+(su? '<button class="btn ghost" data-act="auMode" data-m="0">I have an account</button>' : '<button class="btn ghost" data-act="auMode" data-m="1">New? Create account</button><button class="btn ghost" data-act="auReset">Forgot password</button>')+'</div></div></div>';
    return h+'</div>';
  }
  var msg={pending:["⏳","Waiting for Allen","Allen needs to approve you in his app (Settings → Crew sharing). This page opens by itself once he does."],
    noinvite:["✉️","No invite for this email","Ask Allen to invite <b>"+H(a.email)+"</b> in his app (Settings → Crew sharing → Invite), then open this page again."],
    revoked:["🚫","Access turned off","Allen turned off crew access for this account. Ask him if this is a mistake."],
    error:["!","Couldn’t check your access",H(a.msg||"Check the signal and try again.")]}[a.state]||["?","",""];
  h+='<div class="card"><div class="card-bd" style="text-align:center"><div style="font-size:34px">'+msg[0]+'</div><b style="font-size:18px">'+msg[1]+'</b><div class="hint" style="margin-top:6px">'+msg[2]+'</div>'
    +'<div class="hint" style="margin-top:10px">Signed in as '+H(a.email)+'</div><div class="btnrow" style="margin-top:12px;justify-content:center"><button class="btn ghost" data-act="auOut">Sign out</button>'+(a.state==="error"? '<button class="btn primary" data-act="auRetry">Try again</button>' : '')+'</div></div></div>';
  return h+'</div>';
}
function viewAs(u){
  if(u===D.db.ui.user) return;
  var was=D.db.ui.user, p=D.db.presence[was];
  D.db.ui.user=u; S.warned={};
  var r=(D.db.ui.routes||{})[u] || {v:D.USERS[u].role==="owner"? "inbox" : "home"}, mp=D.db.presence[u];
  if(mp && mp.jobId && D.job(mp.jobId)) r={v:"job", jobId:mp.jobId, tab:D.USERS[u].role==="owner"? "overview" : "settings"};
  if(r.v==="job" && !D.job(r.jobId)) r={v:"home"};
  S.route=r; history.replaceState({r:r, d:S.depth}, ""); D.save();
  var sent=D.online() && !D.isOwner()? D.flushOutbox() : 0;
  render(); window.scrollTo(0,0);
  toast("Now viewing as "+D.USERS[u].full+"."+(p && p.jobId? " "+uname(was)+"’s phone still has "+D.job(p.jobId).toolNumber+" open." : "")+(sent? " Sent "+sent+" waiting entr"+(sent>1?"ies":"y")+"." : ""), 4200);
}

/* ---------- render ---------- */
function render(){
  S.dirty=false; $("#boot").hidden=true;
  if(D.auth.state!=="in" || !D.db){ if(D.auth.state==="signin") jobsSpot=null; $("#demoBar").hidden=true; $("#top").hidden=true; $("#nav").hidden=true; $("#fab").hidden=true; $("#main").innerHTML=authView(); return; }
  $("#demoBar").hidden=false; $("#top").hidden=false; $("#nav").hidden=false;
  demoBar(); var r=S.route, own=D.isOwner();
  if(r.v==="job" && !job()) { S.route=r={v:own? "jobs" : "home"}; }
  var m=$("#main"), top="", body="", fab="";
  if(r.v==="home" || r.v==="jobs"){ top=topBar(own? "Allen · all jobs" : "Shared crew jobs", "Jobs"); body=jobsList(); fab="+ New job"; }
  else if(r.v==="inbox"){ top=topBar("Allen", "Inbox"); body=inbox(); }
  else if(r.v==="audit"){ top=topBar("Allen", "Audit trail"); body=auditView(); }
  else if(r.v==="lists"){ top=topBar("Allen", "Suggestion lists"); body=listsView(); }
  else if(r.v==="drafts"){ top=topBar(D.me().full, "My drafts"); body=draftsView(); }
  else if(r.v==="account"){ top=topBar("Crew log", "Me"); body=accountView(); }
  else if(r.v==="new"){ top=topBar("Start a job", "New job", true); body=newJobView(); }
  else if(r.v==="job"){ var j=job(); top=topBar(j.toolNumber+" · machine "+j.machineNumber+" · "+j.machineType, j.partName, true, j); body=jobView(j); }
  $("#top").innerHTML=top; m.innerHTML=body+datalists(); $("#nav").innerHTML=nav();
  var f=$("#fab"); f.hidden=!fab; f.textContent=fab; f.setAttribute("data-act", "newJob");
  hydrate(m); badge(); after();
}
function topBar(eb, title, back, j){
  return (back? '<button class="back" data-act="back" aria-label="Back">‹</button>' : "")+'<div class="tt"><div class="eb">'+H(eb)+'</div><h1>'+H(title)+'</h1></div>'
    +(j? mtype(j) : "")+(D.isOwner() && S.route.v!=="inbox"? '<button class="tbtn" data-act="go" data-v="inbox">📥'+(D.inboxCount()? '<span class="bdg inl">'+D.inboxCount()+'</span>' : "")+'</button>' : "");
}
function nav(){
  var v=S.route.v; if(v==="job" || v==="new") v=D.isOwner()? "jobs" : "home";
  var items=D.isOwner()? [["inbox","📥","Inbox",D.inboxCount()],["jobs","🗂","Jobs",0],["audit","🧾","Audit",0],["lists","☰","Lists",0]]
    : [["home","🗂","Jobs",0],["drafts","📝","Drafts",D.myDrafts().length+D.waiting().length],["account","👤","Me",0]];
  return items.map(function(x){ return '<button data-act="go" data-v="'+x[0]+'" class="'+(v===x[0]?"on":"")+'"><span class="ic">'+x[1]+'</span>'+x[2]+(x[3]? '<span class="bdg">'+x[3]+'</span>' : "")+'</button>'; }).join("");
}
function after(){
  var r=S.route; if(r.v==="job"){ var j=job(); D.presenceSet(j.id, (D.db.presence[D.db.ui.user]||{}).mode==="editing" && (D.db.presence[D.db.ui.user]||{}).jobId===j.id? "editing" : "viewing");
    var o=D.othersIn(j.id); if(o.length && !S.warned[j.id]){ S.warned[j.id]=1; activeWarn(j, o); }
    if(r.tab==="pdf") pdfPreview(j); }
  if(r.v==="new") dupLive();
}

/* ---------- jobs list ---------- */
function jobsList(){
  var own=D.isOwner();
  var h='<input class="search" type="search" placeholder="Search tooling #, part, customer, machine…" value="'+H(S.q)+'" data-in="q">';
  if(own) h+='<div class="btnrow" style="margin-top:10px"><button class="btn ghost" data-act="sendAllen" data-id="">📤 Send all accepted work to Allen’s main app</button></div>';
  h+=syncBanner();
  if(!own) h+='<div class="banner info"><span class="bi">👥</span><div>These are Allen’s jobs, shared with the crew. What you log goes to Allen as a dated entry; nothing changes in his job until he brings it in.</div></div>';
  if(!D.db.jobsAt && !D.sync.jobsErr) h+='<div class="empty">Getting Allen’s jobs…</div>';
  else if(!D.db.jobs.length) h+='<div class="empty">No jobs shared yet. Allen shares them from his app (Settings → Crew sharing → Sync).</div>';
  else h+=jobCountHtml();
  return h+'<div id="jobList">'+jobCards()+'</div><div style="height:70px"></div>';
}
function jobCountHtml(){
  var all=(D.db.jobs||[]).filter(function(j){ return j.status==="official" || j.createdBy==="allen"; });
  var n=all.length, b=all.filter(function(j){ return j.broken; }).length, ex=all.filter(function(j){ return j.example && !j.broken; }).length;
  var extra=(b? ' · '+b+' couldn’t be read fully' : '')+(ex? ' · '+ex+' example'+(ex===1?'':'s') : '');
  return '<p class="hint" id="jobCount" style="margin:8px 2px 0">'+n+' job'+(n===1?'':'s')+extra+'</p>';
}
function jobCards(){
  var own=D.isOwner(), q=S.q.trim().toLowerCase();
  var L=D.visibleJobs().filter(function(j){ return own || j.status!=="rejected"; }).filter(function(j){
    if(!q) return true;
    try{
      var hay=[j.toolNumber, j.partName, j.partNumber, j.customer, "machine "+j.machineNumber, j.machineType].concat(Array.isArray(j.partNumbers)? j.partNumbers : []).join(" ").toLowerCase();
      return hay.indexOf(q)>=0 || (D.normId(q) && D.normId(j.toolNumber).indexOf(D.normId(q))>=0);
    }catch(e){ return String(j.toolNumber||"").toLowerCase().indexOf(q)>=0 || String(j.partName||"").toLowerCase().indexOf(q)>=0; }
  });
  if(!L.length) return '<div class="empty">No jobs match.</div>';
  return L.map(function(j){ try{ return jobCard(j); }catch(e){ console.warn("Crew log: couldn’t draw job "+(j && j.id), e); return '<button class="jobcard" data-act="openJob" data-id="'+H(j && j.id || "")+'"><div class="thumb">⚠️</div><div class="jm"><div class="tool">'+H((j && j.toolNumber) || "No tool #")+'</div><div class="part">'+H((j && j.partName) || "Couldn’t draw this job")+'</div></div></button>'; } }).join("");
}
function jobCard(j){
  var own=D.isOwner(), pend=D.pending(j.id).length, cl=D.checklist(j.id), others=D.othersIn(j.id), ph=D.jobPhotos(j.id, false)[0], dr=D.draft(j.id), dc=dr? D.draftCount(j, dr) : 0;
  var last=D.db.entries.filter(function(e){ return e.jobId===j.id && e.at; }).sort(function(a,b){ return b.at-a.at; })[0];
  var chips=[];
  if(j.broken) chips.push('<span class="chip bad">Couldn’t read fully</span>');
  if(j.example) chips.push('<span class="chip">Example</span>');
  if(j.status==="new") chips.push('<span class="chip acc">New · from '+H(uname(j.createdBy))+'</span>');
  if(j.status==="rejected") chips.push('<span class="chip bad">Rejected</span>');
  others.forEach(function(o){ chips.push('<span class="chip" style="background:#fff1e6;color:#8a4200;border-color:#f0b37a">● '+H(o.user.name)+(o.mode==="editing"? " editing" : " has it open")+'</span>'); });
  if(pend) chips.push('<span class="chip warn">'+pend+' waiting</span>');
  if(dc) chips.push('<span class="chip pri">My draft · '+dc+'</span>');
  chips.push('<span class="chip'+(cl.done===cl.total? " good" : "")+'">📷 '+cl.done+'/'+cl.total+'</span>');
  return '<button class="jobcard" data-act="openJob" data-id="'+j.id+'"'+(j.status==="rejected"? ' style="opacity:.6"' : "")+'><div class="thumb">'+(ph? '<img data-blob="'+ph.blob+'" alt="">' : (j.status==="official" && (j.ownerPhotos||[]).filter(function(p){ return j.media && j.media[p.id]; })[0]? '<img data-blob="ow:t:'+H(j.id)+':'+H((j.ownerPhotos||[]).filter(function(p){ return j.media && j.media[p.id]; })[0].id)+':'+H(j.media[(j.ownerPhotos||[]).filter(function(p){ return j.media && j.media[p.id]; })[0].id])+'" alt="">' : "🧩"))+'</div><div class="jm"><div class="tool">'+H(j.toolNumber)+'</div><div class="part">'+H(j.partName)+'</div><div class="sub">'+H([j.partNumbers.join(", "), j.customer].filter(Boolean).join(" · "))+'</div><div class="chips">'+chips.join("")+'</div></div><div class="jr">'+mtype(j)+'<span class="chip">M'+H(j.machineNumber)+'</span>'+(own && last? '<span class="meta faint" style="font-size:11px">'+H(D.fmtWhen(last.at))+'</span>' : "")+'</div></button>';
}

/* ---------- active-job warning ---------- */
function whoLine(o){ return o.map(function(x){ return "<b>"+H(x.user.full)+"</b> "+(x.mode==="editing"? "is editing it" : "has it open")+" (since "+H(D.fmtTime(x.at))+")"; }).join(" and "); }
function activeWarn(j, o){
  openModal('<h3>⚠️ This job is active</h3><div class="banner active"><span class="bi">●</span><div>'+whoLine(o)+' on '+(o.length>1? "their phones" : "another phone")+'.</div></div>'
    +'<p class="hint">You can still look and log. Every change goes to Allen as its own entry with your name, so nobody’s work is overwritten'+(D.isOwner()? "" : " — but talk to "+H(o[0].user.name)+" first so you don’t both change the same setting")+'.</p>'
    +'<div class="btnrow"><button class="btn ghost" data-act="warnBack">Go back</button><button class="btn primary" data-act="closeModal">Open anyway</button></div>');
}

/* ---------- one job ---------- */
function tabsFor(){ return D.isOwner()? ["overview","feed","settings","robot","photos","notes","log","audit","pdf"] : ["feed","settings","robot","photos","notes","pdf"]; }
function jobView(j){
  var own=D.isOwner(), tab=S.route.tab||(own? "overview" : "feed"), o=D.othersIn(j.id), h=syncBanner();
  if(j.broken) h+='<div class="banner warn"><span class="bi">⚠️</span><div>This job didn’t load fully. The tool number and name are from the shared copy. It should show up right after Allen syncs it again.</div></div>';
  if(!j.machineType && !j.broken) return h+'<div class="card"><div class="card-bd"><b>Which machine is this job on?</b><div class="hint">Allen hasn’t set the machine type for this job yet. Pick it so you get the right screens. It goes to Allen with your entries.</div><div class="seg2" style="margin-top:10px"><button data-act="setMt" data-t="TMC"><span class="dot r"></span> TMC</button><button data-act="setMt" data-t="Yizumi"><span class="dot b"></span> Yizumi</button></div></div></div>';
  if(j.status==="accepted") h+='<div class="banner info"><span class="bi">✓</span><div>Allen added this job to his list. It shows as his job here after his next sync.</div></div>';
  if(o.length) h+='<div class="banner active"><span class="bi">●</span><div>Active job: '+whoLine(o)+'.</div></div>';
  if(j.status==="new") h+='<div class="banner warn"><span class="bi">🆕</span><div>'+(own? "<b>"+H(uname(j.createdBy))+"</b> started this job. Add it to your job list or reject it." : "New job — waiting for Allen to add it to his list. The crew can already log to it.")+'</div></div>';
  if(j.status==="rejected") h+='<div class="banner bad"><span class="bi">✕</span><div>Allen rejected this job'+(j.reason? ": “"+H(j.reason)+"”" : "")+'.</div></div>';
  var pc=D.pending(j.id).length;
  h+='<div class="tabs">'+tabsFor().map(function(t){ var n=t==="feed"? pc : 0; if(t==="settings" || t==="robot"){ var d=D.draft(j.id); n=0; if(d && !own) n=D.draftChanges(j, d).filter(function(c){ return t==="robot"? /^(rb|rbx|job):/.test(c.key) : !/^(rb|rbx|job):/.test(c.key); }).length; }
    return '<button data-act="tab" data-t="'+t+'" class="'+(tab===t?"on":"")+'">'+TAB_LABEL[t]+(n? '<span class="n">'+n+'</span>' : "")+'</button>'; }).join("")+'</div>';
  if(tab==="overview") h+=overview(j);
  else if(tab==="feed") h+=feed(j);
  else if(tab==="settings") h+=own? officialView(j) : settingsForm(j);
  else if(tab==="robot") h+=own? officialRobot(j) : robotForm(j);
  else if(tab==="photos") h+=photosTab(j);
  else if(tab==="notes") h+=notesTab(j);
  else if(tab==="log") h+=runLog(j);
  else if(tab==="audit") h+=auditList(D.db.audit.filter(function(a){ return a.jobId===j.id; }));
  else if(tab==="pdf") h+=pdfTab(j);
  return h;
}

/* ---------- entry cards (crew feed, Allen's inbox) ---------- */
function entryCard(e, showJob){
  var own=D.isOwner(), me=D.db.ui.user, j=D.job(e.jobId), h='<div class="ecard '+e.status+'" id="e-'+e.id+'"><div class="eh">'+av(e.by)+'<div style="flex:1;min-width:0"><div class="who">'+H(uname(e.by))+(showJob && j? ' <span class="faint" style="font-weight:600">· '+H(j.toolNumber)+' '+H(j.partName)+'</span>' : "")+'</div><div class="meta">'+H(e.at? D.fmtWhen(e.at) : "waiting to send")+(e.changeDate? " · change made "+H(D.fmtDay(e.changeDate)) : "")+'</div></div>'+(e.status==="pending" && !e.up? '<span class="chip">On this phone · sending…</span>' : stChip(e.status))+'</div>';
  h+='<div class="et">'+H(D.entryTitle(e))+'</div>';
  if(e.kind==="value" || e.kind==="robot"){ var o=D.entryOldText(e), n=D.entryNewText(e);
    if(e.src==="msnotes") h+='<div class="why" style="white-space:pre-wrap;color:var(--text)">'+H(n||"(blank)")+'</div>';
    else h+='<div class="diff"><div class="cap">Old</div><div></div><div class="cap">New</div><div class="o">'+H(o||"blank")+'</div><div class="a">→</div><div class="n">'+H(n||"blank")+'</div></div>'; }
  if(e.kind==="robotExtra") h+='<div class="diff"><div class="cap">Parameter</div><div></div><div class="cap">Value</div><div class="o" style="text-decoration:none;background:var(--surface-2);color:var(--text)">'+H(e.name)+'</div><div class="a">=</div><div class="n">'+H(D.entryNewText(e))+'</div></div>';
  if(e.kind==="note") h+='<div class="why" style="white-space:pre-wrap;color:var(--text);font-size:15px">'+H(e.text)+'</div>'+((e.about||[]).length? '<div class="qchips">'+e.about.map(function(a){ return '<span class="chip">'+H(a)+'</span>'; }).join("")+'</div>' : "");
  if(e.kind==="photo"){ if(e.blob) h+='<button class="ephoto" data-act="viewPhoto" data-id="'+e.id+'"><img data-blob="'+e.blob+'" alt="'+H(e.caption)+'"></button>'; h+='<div class="why" style="color:var(--text)">“'+H(e.caption||"No caption yet")+'”</div>'; }
  if(e.kind==="file") h+='<div class="why" style="color:var(--text)">'+H(e.caption||"")+' <span class="faint">· '+H(fmtSize(e.size||0))+'</span></div>'+(e.blob? '<div class="eacts"><button class="btn ghost sm" data-act="openFile" data-id="'+e.id+'">Open file</button></div>' : "");
  if(e.why) h+='<div class="why"><b>Why:</b> '+H(e.why)+'</div>';
  if(e.scanned) h+='<div class="qchips"><span class="chip read">📷 Read from '+H(e.scanned.from||"screen")+(e.scanned.conf<0.6? (e.scanned.checked? " · unsure read — checked by "+H(uname(e.by)) : " · unsure read") : "")+'</span></div>';
  if(e.edits) h+='<div class="qchips"><span class="chip hold">✎ Edited by '+H(uname(e.editedBy))+(e.edits>1? " ×"+e.edits : "")+'</span></div>';
  var st=D.stale(e); if(st) h+='<div class="stale">⚠️ The job changed since '+H(uname(e.by))+' saw it — it now says <b>'+H(st.now)+'</b>.</div>';
  if(e.status==="rejected" && e.reason) h+='<div class="banner bad" style="margin-top:7px;padding:7px 10px"><div><b>Allen:</b> '+H(e.reason)+'</div></div>';
  if(e.status==="accepted" && j){ var run=j.settingsLog.filter(function(r){ return Object.keys(r.values||{}).some(function(k){ return r.values[k].entryId===e.id; }) || (e.batch && r.batch===e.batch); })[0];
    if(run) h+='<div class="hint" style="margin-top:5px">In the Settings log, Run '+run.n+(run.crew? ' <span class="chip acc">From crew</span>' : "")+'</div>'; }
  var acts="";
  if(own && e.status==="pending") acts='<button class="btn good sm" data-act="accept" data-id="'+e.id+'">✓ Accept</button><button class="btn dsoft sm" data-act="reject" data-id="'+e.id+'">✕ Reject</button><button class="btn ghost sm" data-act="edit" data-id="'+e.id+'">✎ Edit</button>';
  else if(own && e.status==="accepted") acts='<button class="btn ghost sm" data-act="edit" data-id="'+e.id+'">✎ Edit</button><button class="btn ghost sm" data-act="entryHist" data-id="'+e.id+'">History</button>';
  else if(own && e.status!=="queued") acts='<button class="btn ghost sm" data-act="entryHist" data-id="'+e.id+'">History</button>';
  else if(!own && e.by===me && e.status==="pending") acts='<button class="btn ghost sm" data-act="withdraw" data-id="'+e.id+'">Withdraw</button>';
  if(acts) h+='<div class="eacts">'+acts+'</div>';
  return h+'</div>';
}
function feed(j){
  var own=D.isOwner(), L=D.db.entries.filter(function(e){ return e.jobId===j.id && e.status!=="deleted"; }).concat(D.myOutbox().filter(function(e){ return e.jobId===j.id; })).sort(function(a,b){ return (b.at||b.queuedAt)-(a.at||a.queuedAt); });
  var h=own? "" : '<div class="btnrow" style="margin-top:10px"><button class="btn primary" data-act="addSheet">+ Add entry</button></div>';
  var pend=L.filter(function(e){ return e.status==="pending"; });
  if(own && pend.length>1) h+='<div class="btnrow" style="margin-top:10px"><button class="btn good" data-act="acceptAll" data-job="'+j.id+'">✓ Accept all '+pend.length+' waiting</button></div>';
  if(!L.length) h+='<div class="empty">Nothing logged yet.</div>';
  L.forEach(function(e){ h+=entryCard(e, false); });
  return h;
}
function addSheet(){
  openModal('<h3>Add to '+H(job().toolNumber)+'</h3><div class="tiles">'
    +[["settings","🎛","Change machine settings"],["scan","📷","Scan a machine screen"],["robot","🤖","Robot steps"],["photo","🖼","Photo with caption"],["note","🗒","Note"]].map(function(x){ return '<button class="tile" data-act="addPick" data-k="'+x[0]+'"><span class="ic">'+x[1]+'</span>'+x[2]+'</button>'; }).join("")
    +'</div><button class="btn ghost w" style="margin-top:12px" data-act="closeModal">Cancel</button>');
}

/* ---------- the crew Settings log form (same sections, stages, =all and 4th value as Allen's Machine settings) ---------- */
function keysFor(sec){ return sec.params.map(function(p){ return (sec.ms? "ms:" : "sheet:")+p.id; }); }
/* orange = the reader wasn't sure. The crew must look at the screen and tap "Looks right" or type the value over before anything is sent. */
function axVals(rd){ return rd && rd.ax? Object.keys(rd.ax) : []; }
function needsCheck(rd){ if(!rd) return false; if(rd.ax) return axVals(rd).some(function(a){ return rd.ax[a]<0.6 && !(rd.ok && rd.ok[a]); }); return (rd.conf||0)<0.6 && !rd.ok; }
function lowConf(rd){ return rd.ax? axVals(rd).some(function(a){ return rd.ax[a]<0.6; }) : (rd.conf||0)<0.6; }
function axLo(rd, a){ return !!(rd && rd.ax && rd.ax[a]!==undefined && rd.ax[a]<0.6 && !(rd.ok && rd.ok[a])); }
function okBtn(key, xi){ return '<button class="okbtn" data-act="lookOk" '+(xi!=null? 'data-xi="'+xi+'"' : 'data-key="'+H(key)+'"')+'>Looks right ✓</button>'; }
function unresolved(j){
  var d=D.draft(j.id), out=[]; if(!d) return out;
  D.draftChanges(j).forEach(function(c){ if(c.key.indexOf("rbx:")===0) return; var rd=d.read[c.key]; if(needsCheck(rd)){ var why=[]; if(rd.ax && rd.why) Object.keys(rd.why).forEach(function(a){ if(axLo(rd, a)) why.push((a==="t"? "name" : a)+": "+rd.why[a]); });
    out.push({key:c.key, label:D.keyLabel(j, c.key), text:D.keyText(j, c.key, c["new"]), why:why.join("; ")}); } });
  (d.extras||[]).forEach(function(x, i){ if(String(x.name||"").trim() && String(x.value||"").trim() && x.rd && x.rd.conf<0.6 && !x.rd.ok) out.push({xi:i, label:"Robot parameter “"+x.name+"”", text:x.value+" "+(x.unit||""), why:x.rd.why||""}); });
  return out;
}
function rowState(j, key){
  var d=D.draft(j.id), v=D.draftVal(j, key), ov=D.official(j, key), nt=D.keyText(j, key, v), ot=D.keyText(j, key, ov), rd=d && d.read[key];
  return {key:key, rd:rd, chg:nt!==ot, oldText:ot, read:!!rd, lo:needsCheck(rd), checked:!!(rd && rd.ok && !needsCheck(rd) && rd.conf!==undefined && lowConf(rd)), from:rd && rd.from, why:rd && rd.why, pend:D.pending(j.id).filter(function(e){ return D.entryKey(e)===key; })};
}
function infoHtml(j, st){
  var p=[]; if(st.read){ if(st.lo){ p.push('<span class="lotag">🟠 unsure read — check it against the screen</span>');
      if(st.rd && st.rd.ax && st.why) Object.keys(st.why).forEach(function(a){ if(axLo(st.rd, a)) p.push('<span class="faint">'+H(a==="t"? "Name" : a)+': '+H(st.why[a])+'</span>'); });
      p.push(okBtn(st.key)); }
    else p.push('<span class="rdtag">📷 read from '+H(st.from||"screen")+(st.checked? " · you checked it ✓" : "")+'</span>'); }
  if(st.chg) p.push('<span class="was">was '+H(st.oldText||"blank")+'</span>');
  (st.pend||[]).forEach(function(e){ p.push('<span class="faint">waiting: '+H(D.entryNewText(e)||"blank")+' by '+H(uname(e.by))+'</span>'); });
  return p.join("");
}
function inp(def, val, i, extra){
  val=val==null? "" : String(val); var a=' class="msv" data-i="'+i+'"'+(extra||"");
  if(def.type==="sel") return '<select'+a+'><option value=""></option>'+def.opts.map(function(o){ return '<option'+(o===val?" selected":"")+'>'+H(o)+'</option>'; }).join("")+(val && def.opts.indexOf(val)<0? '<option selected>'+H(val)+'</option>' : "")+'</select>';
  if(def.type==="date") return '<input type="date"'+a+' value="'+H(val)+'">';
  if(def.type==="area") return '<textarea'+a+' rows="2">'+H(val)+'</textarea>';
  if(def.type==="num") return '<input type="text" inputmode="decimal" autocomplete="off"'+a+' value="'+H(val)+'">';
  return '<input type="text" autocomplete="off"'+(def.sug? dl(def.sug) : "")+a+' value="'+H(val)+'">';
}
function rowHtml(j, key, v, st){
  st=st||{}; var k=key.split(":"), src=k[0], pid=k.slice(1).join(":"), cls="ms-row"+(st.chg?" chg":"")+(st.read?" read":"")+(st.lo?" lo":""), info='<div class="info">'+infoHtml(j, st)+'</div>';
  if(src==="ms"){ var P=D.msP(pid), vals=(v && v.vals)||[];
    if(P.smart) return '<div class="'+cls+' wide" data-k="'+H(key)+'"><div class="lab">'+H(P.label)+'</div><div class="ms-multi ms-profile-grid">'+D.msColumns(P).map(function(i){
      return '<label>'+H(P.columns[i]==="Value"? P.label : P.columns[i])+inp({type:P.text?"text":"num"},vals[i],i)+'</label>';
    }).join("")+'</div>'+info+'</div>';
    if(P.check) return '<div class="'+cls+' chk" data-k="'+key+'"><div class="lab">'+H(P.label)+'</div><input type="checkbox" data-i="0"'+(/^(y|yes|✓|x|on|1|true)$/i.test(String(vals[0]||"").trim())?" checked":"")+'>'+info+'</div>';
    if(!P.staged) return '<div class="'+cls+' one" data-k="'+key+'"><div class="lab">'+H(P.label)+'</div><input type="text" inputmode="decimal" autocomplete="off" class="msv" data-i="0" value="'+H(vals[0]||"")+'">'+info+'</div>';
    var x4=S.x4[key] || (v && String(v.extra||"").trim());
    return '<div class="'+cls+(v && v.same?" same":"")+'" data-k="'+key+'"><div class="lab">'+H(P.label)+(x4? "" : ' <button class="x4" data-act="x4">+4th</button>')+'</div>'
      +[0,1,2].map(function(i){ return '<input type="text" inputmode="decimal" autocomplete="off" class="msv" data-i="'+i+'" value="'+H(vals[i]||"")+'">'; }).join("")
      +'<button class="ms-same'+(v && v.same?" on":"")+'" data-act="same" aria-label="Same for all stages">=all</button>'
      +(x4? '<div class="ms-x"><span>4th value</span><input type="text" inputmode="decimal" autocomplete="off" class="msv" data-i="x" value="'+H((v && v.extra)||"")+'"></div>' : "")+info+'</div>'; }
  if(src==="sheet"){ var d=D.paramDef(j, "sheet", pid).def||{type:"text", label:pid};
    if(d.type==="multi"){ var arr=Array.isArray(v)? v : [];
      return '<div class="'+cls+' wide" data-k="'+key+'"><div class="lab">'+H(d.label)+'</div><div class="ms-multi" style="grid-template-columns:repeat('+d.cols.length+',minmax(0,1fr))">'+d.cols.map(function(c, i){ return '<label>'+H(c)+inp({type:"num"}, arr[i], i)+'</label>'; }).join("")+'</div>'+info+'</div>'; }
    if(d.type==="area") return '<div class="'+cls+' wide" data-k="'+key+'"><div class="lab">'+H(d.label)+'</div>'+inp(d, v, 0)+info+'</div>';
    return '<div class="'+cls+' one" data-k="'+key+'"><div class="lab">'+H(d.label)+(d.unit? ' <span class="faint">'+H(d.unit)+'</span>' : "")+'</div>'+inp(d, v, 0)+info+'</div>'; }
  if(src==="msnotes") return '<div class="'+cls+' wide" data-k="'+key+'"><div class="lab">Machine settings notes</div><textarea class="msv" data-i="0" rows="3">'+H(v||"")+'</textarea>'+info+'</div>';
  if(src==="rb") return rbCard(j, pid, v, st);
  return "";
}
function readRow(el, j, key, prev){
  var k=key.split(":"), src=k[0], pid=k.slice(1).join(":"), g=function(i){ var x=el.querySelector('[data-i="'+i+'"]'); return x? String(x.value) : null; };
  if(src==="ms"){ var P=D.msP(pid);
    if(P.smart){
      var vals=P.columns.map(function(_,i){ var x=g(i); return x!=null? x : ((prev && prev.vals)||[])[i]||""; });
      return {vals:vals,extra:"",same:false};
    }
    if(P.check) return {vals:[el.querySelector('[data-i="0"]').checked? "Y" : ""], extra:"", same:false};
    if(!P.staged) return {vals:[g(0)||""], extra:"", same:false};
    var x=g("x"); return {vals:[g(0)||"", g(1)||"", g(2)||""], extra:x!=null? x : ((prev && prev.extra)||""), same:el.classList.contains("same")}; }
  if(src==="sheet"){ var d=D.paramDef(j, "sheet", pid).def||{}; if(d.type==="multi") return d.cols.map(function(c, i){ return g(i)||""; }); var s=g(0)||""; return s===""? null : s; }
  if(src==="msnotes") return g(0)||"";
  if(src==="rb"){ var t=el.querySelector('[data-f="t"]'), o={t:t? t.value : "", v:{}}; FORMS.ROBOT_AX.forEach(function(a){ var q=el.querySelector('[data-a="'+a+'"]'); if(q && q.value.trim()) o.v[a]=q.value.trim(); }); return o; }
  return null;
}
function secHtml(j, sec){
  var keys=keysFor(sec), set=0, chg=0, rd=0;
  keys.forEach(function(k){ if(D.keyText(j, k, D.draftVal(j, k))) set++; var st=rowState(j, k); if(st.chg) chg++; if(st.read) rd++; });
  var open=S.open[sec.id]!=null? S.open[sec.id] : (chg>0 || rd>0);
  var h='<div class="ms-sec'+(open?" open":"")+'" data-sec="'+sec.id+'"><button class="ms-sh" data-act="sec" data-s="'+sec.id+'"><span class="t">'+H(sec.title)+(sec.sheet && !/^(moldInfo|hanging)$/.test(sec.id)? ' <span class="newtag">sheet</span>' : "")+'</span><span class="n">'+set+'/'+keys.length+(chg? ' · <span class="was">'+chg+' changed</span>' : "")+(rd? ' · <span class="rdtag">📷 '+rd+'</span>' : "")+'</span><span class="chev">›</span></button><div class="ms-bd">';
  if(open){ if(sec.ms && sec.staged) h+='<div class="ms-colhd"><span></span><span>1</span><span>2</span><span>3</span><span></span></div>';
    keys.forEach(function(k){ h+=rowHtml(j, k, D.draftVal(j, k), rowState(j, k)); }); }
  return h+'</div></div>';
}
function scanCard(robot){
  return '<div class="card"><div class="card-bd"><div class="scanbox"><button class="btn primary" data-act="scan">📷 Scan '+(robot? "robot pendant" : "machine screen")+'</button>'+(robot? '' : ' <button class="btn ghost" data-act="scanFiles">Files / Google Drive</button>')+'</div>'
    +'<div class="hint" style="margin-top:8px">'+(robot? "Reads the Engel pendant step cards (steps 01–03 and 08–13). Anything else it finds goes in Future robot parameters." : "Reads the selected machine’s screens. Choose a photo or PDF under Files / Google Drive. Older paper sheets may fill previously saved setup fields.")+' Read values turn <b style="color:var(--read)">blue</b>. <b style="color:#b85c00">Orange</b> means the reader wasn’t sure: compare it with the screen, then tap <b>Looks right ✓</b> or type over it — you can’t send until every orange value is checked. Anything it can’t read stays blank — type it in. You can pick several photos at once. Nothing is sent until you tap Log.</div>'
    +'<div class="hint" style="margin-top:6px">📐 <b>Good photo:</b> stand straight in front of the screen, no glare (tilt away from lights), and fill the frame'+(robot? " — keep the whole step card in view with its big step number" : "")+'.</div></div></div>';
}
function settingsForm(j){
  var h=scanCard(false)+'<div class="hint" style="margin:8px 4px">'+H(j.machineType)+" mold and operation settings"+'</div><div style="margin-top:6px">';
  D.secsFor(j).forEach(function(sec){ h+=secHtml(j, sec); });
  h+='<div class="ms-sec open"><div class="ms-bd" style="display:block;padding-top:8px">'+rowHtml(j, "msnotes", D.draftVal(j, "msnotes"), rowState(j, "msnotes"))+'</div></div></div>';
  return h+actBar(j);
}
function actBar(j){
  var d=D.draft(j.id), n=d? D.draftCount(j, d) : 0, u=unresolved(j).length;
  return '<div class="actbar" id="actbar"><div class="s">'+(u? '<b style="color:#b85c00">🟠 '+u+' to check against the screen</b> · ' : "")+(n? n+" change"+(n>1?"s":"")+" · draft saved on this phone"+(d? " "+H(D.fmtTime(d.at)) : "") : "No changes yet. Type or scan; your draft saves as you go.")+(D.online()? "" : " · 🚫 no signal")+'</div><div class="btnrow"><button class="btn ghost" data-act="discard"'+(n?"":" disabled")+'>Discard</button><button class="btn primary" data-act="logIt"'+(n?"":" disabled")+'>Log '+(n||"")+' change'+(n===1?"":"s")+' →</button></div></div>';
}
function refreshRow(el, j, key){
  var st=rowState(j, key); el.classList.toggle("chg", st.chg); el.classList.toggle("read", st.read); el.classList.toggle("lo", st.lo);
  var i=el.querySelector(".info"); if(i) i.innerHTML=infoHtml(j, st);
  if(el.classList.contains("rbcard")){ el.querySelectorAll("input[data-a],input[data-f=t]").forEach(function(q){ var a=q.hasAttribute("data-a")? q.getAttribute("data-a") : "t", has=!!(st.rd && st.rd.ax && st.rd.ax[a]!==undefined); q.classList.toggle("rdv", has); q.classList.toggle("lo", has && axLo(st.rd, a)); }); }
  var ab=$("#actbar"); if(ab) ab.outerHTML=actBar(j);
  var sec=el.closest(".ms-sec"); if(sec && sec.dataset.sec){ var s=D.secsFor(j).filter(function(x){ return x.id===sec.dataset.sec; })[0]; if(s){ var keys=keysFor(s), set=0, chg=0, rd=0; keys.forEach(function(k){ if(D.keyText(j, k, D.draftVal(j, k))) set++; var t=rowState(j, k); if(t.chg) chg++; if(t.read) rd++; });
    sec.querySelector(".ms-sh .n").innerHTML=set+'/'+keys.length+(chg? ' · <span class="was">'+chg+' changed</span>' : "")+(rd? ' · <span class="rdtag">📷 '+rd+'</span>' : ""); } }
}

/* ---------- robot (steps 01–03 and 08–13 only; never 04–07) + the open area for future robot parameters ---------- */
function rbCard(j, n, v, st){
  v=v||{t:"", v:{}}; st=st||{}; var rd=st.rd, tc=rd && rd.ax && rd.ax.t!==undefined? " rdv"+(axLo(rd, "t")? " lo" : "") : "";
  return '<div class="rbcard'+(st.chg?" chg":"")+(st.read?" read":"")+(st.lo?" lo":"")+'" data-k="rb:'+n+'"><div class="rh"><span class="rn">'+n+'</span><input class="msv'+tc+'" style="text-align:left;padding:4px 8px;font-size:14.5px" data-f="t" placeholder="Step name" value="'+H(v.t||"")+'"></div>'
    +'<div class="rbax">'+FORMS.ROBOT_AX.map(function(a){ return '<label>'+(a==="T"? "Time" : a)+'<input type="text" inputmode="decimal" autocomplete="off" class="msv'+(rd && rd.ax && rd.ax[a]!==undefined? " rdv"+(axLo(rd, a)? " lo" : "") : "")+'" style="font-size:14.5px;padding:4px 1px" data-a="'+a+'" value="'+H((v.v||{})[a]||"")+'"></label>'; }).join("")+'</div><div class="info hint" style="margin-top:4px">'+infoHtml(j, st)+'</div></div>';
}
function robotForm(j){
  var has=D.draftVal(j, "job:hasRobot"), d=D.draft(j.id), h='<div class="card"><div class="card-bd"><span class="fl" style="margin-top:0">Does this job run with a robot?</span><div class="seg2"><button data-act="hasRobot" data-on="1" class="'+(has?"on":"")+'">Yes</button><button data-act="hasRobot" data-on="0" class="'+(!has?"on":"")+'">No</button></div>'
    +(has!==D.official(j, "job:hasRobot")? '<div class="hint was" style="margin-top:6px">Changed — was '+(D.official(j, "job:hasRobot")? "Yes" : "No")+'</div>' : "")+'</div></div>';
  if(!has) return h+actBar(j);
  h+=scanCard(true);
  FORMS.ROBOT_STEPS.forEach(function(n){ h+=rbCard(j, n, D.draftVal(j, "rb:"+n), rowState(j, "rb:"+n)); });
  h+='<div class="future"><b>Future robot parameters</b><div class="hint">An open area for anything the steps don’t cover yet (vacuum delays, grip pressure, conveyor timers…).</div>';
  (j.robot.extras||[]).forEach(function(x){ h+='<div class="kv"><span class="l">'+H(x.name)+'</span><span class="v">'+H(x.value)+' '+H(x.unit||"")+'</span></div>'; });
  ((d && d.extras)||[]).forEach(function(x, i){ var xlo=x.rd && x.rd.conf<0.6 && !x.rd.ok; h+='<div class="xrow'+(x.rd? " rdx" : "")+(xlo? " lo" : "")+'"><input class="msv" data-x="'+i+'" data-f="name" placeholder="Name" value="'+H(x.name)+'"><input class="msv" data-x="'+i+'" data-f="value" inputmode="decimal" placeholder="Value" value="'+H(x.value)+'"><input class="msv" data-x="'+i+'" data-f="unit" placeholder="Unit" value="'+H(x.unit||"")+'"><button data-act="xDel" data-i="'+i+'" aria-label="Remove">✕</button></div>'+(xlo? '<div class="xwarn"><span class="lotag">🟠 unsure read — check it against the screen</span> '+okBtn("", i)+'</div>' : ""); });
  h+='<button class="btn ghost sm" style="margin-top:8px" data-act="xAdd">+ Add a parameter</button></div>';
  return h+actBar(j);
}

/* ---------- Allen: the job as it stands + what is waiting ---------- */
function overview(j){
  var pend=D.pending(j.id), cl=D.checklist(j.id), o=D.othersIn(j.id), h="";
  if(j.status==="new"){ var dc=D.dupCheck(j, j.id); h+='<div class="card"><div class="card-bd"><b>New job from '+H(uname(j.createdBy))+'</b><div class="hint">'+H([j.toolNumber, j.partName, j.partNumbers.join(", "), j.customer, "machine "+j.machineNumber, j.machineType].filter(Boolean).join(" · "))+'</div>'+dupMatchesHtml(dc)
    +'<div class="eacts"><button class="btn good sm" data-act="acceptJob" data-id="'+j.id+'">✓ Add to my jobs</button><button class="btn dsoft sm" data-act="rejectJob" data-id="'+j.id+'">✕ Reject</button></div></div></div>'; }
  h+='<div class="card"><div class="card-bd"><div class="kv"><span class="l">Waiting for you</span><span class="v'+(pend.length?" p":"")+'">'+pend.length+'</span></div><div class="kv"><span class="l">Photo checklist</span><span class="v">'+cl.done+' / '+cl.total+'</span></div><div class="kv"><span class="l">Settings log runs</span><span class="v">'+j.settingsLog.length+'</span></div><div class="kv"><span class="l">Who has it open</span><span class="v">'+(o.length? H(o.map(function(x){ return x.user.name+(x.mode==="editing"? " (editing)" : ""); }).join(", ")) : "Nobody")+'</span></div>';
  var by={}; D.db.entries.filter(function(e){ return e.jobId===j.id && e.status!=="deleted"; }).forEach(function(e){ by[e.by]=(by[e.by]||0)+1; });
  Object.keys(by).forEach(function(u){ h+='<div class="kv"><span class="l">Entries by '+H(uname(u))+'</span><span class="v">'+by[u]+'</span></div>'; });
  h+='</div></div>';
  if(pend.length) h+='<div class="btnrow" style="margin-top:10px"><button class="btn primary" data-act="tab" data-t="feed">Review '+pend.length+' waiting →</button></div>';
  if(D.isOwner() && j.status!=="new" && j.status!=="rejected") h+='<div class="btnrow" style="margin-top:10px"><button class="btn ghost" data-act="sendAllen" data-id="'+j.id+'">📤 Send to Allen’s main app</button></div><div class="hint">Packs the accepted values and photos into one crew file. Open it in the main app → 📥 Crew inbox.</div>';
  h+='<div class="fl">Photo checklist</div>'+tiles(j, true);
  var recent=D.db.entries.filter(function(e){ return e.jobId===j.id && e.status!=="deleted"; }).sort(function(a,b){ return b.at-a.at; }).slice(0,3);
  if(recent.length){ h+='<div class="fl">Latest</div>'; recent.forEach(function(e){ h+=entryCard(e, false); }); }
  return h;
}
function officialView(j){
  var h='<div class="hint" style="margin-top:10px">The job as it stands. Values waiting for you show in orange with who sent them.</div>';
  D.secsFor(j).forEach(function(sec){ var keys=keysFor(sec), set=keys.filter(function(k){ return D.keyText(j, k, D.official(j, k)); }), pend=D.pending(j.id).filter(function(e){ return keys.indexOf(D.entryKey(e))>=0; });
    var open=S.open[sec.id]!=null? S.open[sec.id] : pend.length>0;
    h+='<div class="ms-sec'+(open?" open":"")+'"><button class="ms-sh" data-act="sec" data-s="'+sec.id+'"><span class="t">'+H(sec.title)+'</span><span class="n">'+set.length+'/'+keys.length+(pend.length? ' · <span class="was">'+pend.length+' waiting</span>' : "")+'</span><span class="chev">›</span></button><div class="ms-bd">';
    if(open){ keys.forEach(function(k){ var t=D.keyText(j, k, D.official(j, k)), p=D.pending(j.id).filter(function(e){ return D.entryKey(e)===k; }); if(!t && !p.length) return;
      h+='<div class="kv"><span class="l">'+H(D.keyLabel(j, k))+'</span><span class="v">'+H(t||"–")+p.map(function(e){ return '<div class="was" style="font-size:12.5px">→ '+H(D.entryNewText(e)||"blank")+' · '+H(uname(e.by))+'</div>'; }).join("")+'</span></div>'; });
      if(!set.length && !D.pending(j.id).some(function(e){ return keys.indexOf(D.entryKey(e))>=0; })) h+='<div class="hint">Nothing here yet.</div>'; }
    h+='</div></div>'; });
  if(j.ms.notes) h+='<div class="card"><div class="card-bd"><b>Machine settings notes</b><div style="white-space:pre-wrap">'+H(j.ms.notes)+'</div></div></div>';
  return h;
}
function officialRobot(j){
  if(!j.robot.hasRobot) return '<div class="empty">No robot on this job.</div>';
  var h='<div class="card"><div class="card-bd">';
  FORMS.ROBOT_STEPS.forEach(function(n){ var v=j.robot.steps[n], p=D.pending(j.id).filter(function(e){ return D.entryKey(e)==="rb:"+n; }); if(!v && !p.length) return;
    h+='<div class="kv"><span class="l"><b>'+n+'</b> '+H((v && v.t)||"")+'</span><span class="v">'+H(D.keyText(j, "rb:"+n, v)||"–")+p.map(function(e){ return '<div class="was" style="font-size:12.5px">→ '+H(D.entryNewText(e))+' · '+H(uname(e.by))+'</div>'; }).join("")+'</span></div>'; });
  h+='</div></div><div class="future"><b>Future robot parameters</b>'+((j.robot.extras||[]).map(function(x){ return '<div class="kv"><span class="l">'+H(x.name)+'</span><span class="v">'+H(x.value+" "+(x.unit||""))+'</span></div>'; }).join("")||'<div class="hint">None yet.</div>')+'</div>';
  return h;
}

/* ---------- photos: per-job checklist of the 7 categories + Other ---------- */
function tiles(j, ro){
  var cl=D.checklist(j.id);
  return '<div class="tiles">'+D.catsFor(j.id).map(function(c){ var n=cl.have[c.id]||0; return '<button class="tile'+(c.id==="other"?" other":"")+(c.custom?" new":"")+'" data-act="'+(ro? "tab" : "photoCat")+'" data-t="photos" data-c="'+H(c.id)+'"><span class="ic">'+c.icon+'</span>'+H(c.label)+(c.id==="other"? "" : '<span class="cn'+(n?"":" z")+'">'+(n? n : "0")+'</span>')+'</button>'; }).join("")
    +(ro? "" : '<button class="tile add" data-act="catAdd"><span class="ic">＋</span>Add category</button>')+'</div>';
}
function ownerGallery(j){
  var P=j.ownerPhotos||[]; if(j.status!=="official" || !P.length) return "";
  var have=P.filter(function(p){ return j.media && j.media[p.id]; }), wait=P.length-have.length;
  var h='<div class="card"><div class="card-bd"><b>📷 Allen’s photos for this job · '+P.length+'</b><div class="hint" style="margin-bottom:8px">Read-only. These are the pictures on his job sheet.</div><div id="owPhotoErr" class="hint" style="color:var(--danger);margin-bottom:6px"></div>';
  var groups=new Map();
  have.forEach(function(p){
    var cap=p.label||"", cat=D.catsFor(j.id).find(function(c){return c.id===p.cat;});
    var old=[[/^(mold )?clamps?\b/i,"Mold clamps"],[/^nozzle\b/i,"Nozzle tip"],[/^ejectors?\b/i,"Ejector rods & sizes"],[/^water (lines?|hoses?)\b/i,"Water hoses"],[/^(hot runner|thermolator)\b/i,"Thermolator & hot runner"],[/^(hydraulic|hydraulics|core ?pull)\b/i,"Hydraulics"],[/^air (line|lines|blast)\b/i,"Air lines"],[/^(setup sheet|press screen|mold setup)\b/i,"Setup sheets & press screens"]];
    var legacy=old.find(function(x){ return x[0].test(cap); });
    var label=cat? (p.cat==="other"?p.catLabel||cat.label:cat.label) : p.cat? p.catLabel||"Other setup photos" : legacy? legacy[1] :
      /^(mold\b|side profile view\b)/i.test(cap)? "Mold Photos" : /^(finished parts?|parts?)\b/i.test(cap)? "Part Photos" : "Uncategorized Photos";
    if(!groups.has(label)) groups.set(label,[]);
    groups.get(label).push(p);
  });
  var first=["Mold Photos","Part Photos"], brand=j.machineType, setup=brand==="TMC"?["Nozzle tip","Hydraulics","Mold clamps","Ejector rods & sizes"]:
    brand==="Yizumi"?["Mold clamps","Hydraulics","Ejector rods & sizes","Nozzle tip"]:["Mold clamps","Nozzle tip","Ejector rods & sizes"];
  var order=Array.from(new Set(first.concat(setup,D.catsFor(j.id).filter(function(c){return c.id!=="other";}).map(function(c){return c.label;}),Array.from(groups.keys()).filter(function(k){return k!=="Uncategorized Photos";}),"Uncategorized Photos")));
  order.forEach(function(label){ var list=groups.get(label); if(!list) return;
    h+='<section class="owgroup"><div class="fl">'+H(label)+'</div><div class="gal">'+list.map(function(p){ return '<button data-act="viewOwnerPhoto" data-j="'+H(j.id)+'" data-p="'+H(p.id)+'"><img data-blob="ow:t:'+H(j.id)+':'+H(p.id)+':'+H(j.media[p.id])+'" alt="'+H(p.label)+'"><span class="cap">'+H(p.label)+'</span></button>'; }).join("")+'</div></section>'; });
  if(wait) h+='<div class="hint" style="margin-top:6px">'+(have.length? wait+" more picture"+(wait>1? "s are" : " is")+" still being shared by Allen." : "Allen’s pictures for this job haven’t been shared to the crew yet. He needs to open his app with a signal so they upload.")+'</div>';
  return h+'</div></div>';
}
function photosTab(j){
  var own=D.isOwner(), cl=D.checklist(j.id), h=ownerGallery(j)+'<div class="card"><div class="card-bd"><b>Photo checklist · '+cl.done+' of '+cl.total+'</b><div class="hint" style="margin-bottom:8px">Tap a category to take a photo or choose several from your gallery.</div>'+tiles(j, false)+'</div></div>';
  var L=D.db.entries.filter(function(e){ return e.kind==="photo" && e.jobId===j.id && e.status!=="deleted" && e.status!=="withdrawn" && (e.status!=="rejected" || own || e.by===D.db.ui.user); }).concat(D.myOutbox().filter(function(e){ return e.kind==="photo" && e.jobId===j.id; }));
  if(!L.length) return h+'<div class="empty">No photos yet.</div>';
  D.catsFor(j.id).forEach(function(c){ var P=L.filter(function(e){ return e.cat===c.id; }); if(!P.length) return;
    h+='<div class="fl">'+c.icon+' '+H(c.label)+'</div><div class="gal">'+P.map(function(e){ return '<button data-act="viewPhoto" data-id="'+e.id+'"><img data-blob="'+e.blob+'" alt=""><span class="st">'+(e.status==="accepted"? "" : stChip(e.status))+'</span><span class="cap">'+(c.id==="other"? H(e.catLabel||"Other")+": " : "")+H(e.caption||"No caption yet")+'</span></button>'; }).join("")+'</div>'; });
  return h;
}
function notesTab(j){
  var own=D.isOwner(), h="";
  if(j.status!=="official") return '<div class="banner info"><span class="bi">🗒</span><div>Notes can be sent once Allen has this job in his list. Settings, robot steps and photos can be sent now.</div></div>';
  h+='<div class="card"><div class="card-bd"><span class="fl" style="margin-top:0">New note</span><textarea class="inp" id="noteText" placeholder="What happened, what you saw, what you changed and why…"></textarea>'
    +'<span class="fl">About (optional)</span><div class="qchips" id="noteAbout">'+["Clamp","Ejection","Injection","Charging","Temperature","Production","Robot","Mold","Material","Quality"].map(function(a){ return '<button data-act="chipTog" data-v="'+a+'">'+a+'</button>'; }).join("")+'</div>'
    +'<span class="fl">Date</span><input type="date" class="inp" id="noteDate" value="'+D.today()+'"><div class="btnrow" style="margin-top:10px"><button class="btn primary" data-act="postNote">'+(own? "Add note" : "Review note")+'</button></div></div></div>';
  var L=D.db.entries.filter(function(e){ return e.kind==="note" && e.jobId===j.id && e.status!=="deleted"; }).concat(D.myOutbox().filter(function(e){ return e.kind==="note" && e.jobId===j.id; })).sort(function(a,b){ return (b.at||b.queuedAt)-(a.at||a.queuedAt); });
  L.forEach(function(e){ h+=entryCard(e, false); });
  var files=D.db.entries.filter(function(e){ return e.kind==="file" && e.jobId===j.id && e.status!=="deleted"; });
  if(files.length){ h+='<div class="fl">Files</div>'; files.forEach(function(e){ h+=entryCard(e, false); }); }
  return h;
}
function runLog(j){
  var L=j.settingsLog.slice().sort(function(a,b){ return b.n-a.n; }), h='<div class="hint" style="margin-top:10px">Allen’s Settings log for this job. Accepted crew changes land here as a run marked <span class="chip acc">From crew</span>.</div>';
  L.forEach(function(r){ var ks=Object.keys(r.values||{});
    h+='<div class="card"><div class="card-bd"><div style="display:flex;gap:8px;align-items:center"><b style="font:700 20px \'Barlow Condensed\';color:var(--primary)">Run '+r.n+'</b><span class="faint" style="font-size:13px">'+H(D.fmtDay(r.day))+' · '+H(uname(r.by))+'</span><span style="flex:1"></span>'+(r.crew? '<span class="chip acc">From crew</span>' : "")+'</div>'+(r.why? '<div class="why hint">'+H(r.why)+'</div>' : "")
      +(ks.length? ks.map(function(k){ var x=r.values[k]; return '<div class="kv"><span class="l">'+H(x.label)+'</span><span class="v"><span style="color:var(--danger);text-decoration:line-through">'+H(x.old||"blank")+'</span> → <span style="color:var(--good)">'+H(x["new"]||"blank")+'</span></span></div>'; }).join("") : '<div class="hint">Full setup — every value as recorded.</div>')+'</div></div>'; });
  return h||'<div class="empty">No runs yet.</div>';
}
function auditList(L){
  L=L.slice().sort(function(a,b){ return b.at-a.at; });
  if(!L.length) return '<div class="empty">Nothing yet.</div>';
  return '<div class="card"><div class="card-bd">'+L.slice(0,300).map(function(a){ var j=D.job(a.jobId); return '<div class="audit-l"><span class="t">'+H(D.fmtWhen(a.at))+'</span><div style="flex:1;min-width:0">'+'<b>'+H(uname(a.by))+'</b> '+H(a.text)+(S.route.v==="audit" && j? ' <span class="faint">· '+H(j.toolNumber)+'</span>' : "")+'</div></div>'; }).join("")+'</div></div>';
}

/* ---------- Machine settings PDF (machine settings only — same two-table layout as Allen's printed sheet) ---------- */
function eff(j, key, opt){
  var own=D.isOwner(), d=!own && opt.draft? D.draft(j.id) : null;
  if(d && d.vals.hasOwnProperty(key) && D.keyText(j, key, d.vals[key])!==D.keyText(j, key, D.official(j, key))) return {v:d.vals[key], m:"hl"};
  if(opt.pending){ var p=D.pending(j.id).filter(function(e){ return D.entryKey(e)===key; }).sort(function(a,b){ return b.at-a.at; })[0]; if(p) return {v:p["new"], m:"pd"}; }
  return {v:D.official(j, key), m:""};
}
function sheetHtml(j, opt){
  var me=D.me(), h='<div class="page"><div class="phd"><div><h2>Machine settings</h2><div style="font-size:12px">'+H(j.toolNumber)+' · '+H(j.partName)+'</div></div><div style="text-align:right;font-size:11px">Tooling Job Log · crew log<br>Printed '+H(D.fmtDay(D.today()))+' by '+H(me.full)+'</div></div>';
  h+='<div class="pmeta"><div><b>Part number:</b> '+H(j.partNumbers.join(", "))+'</div><div><b>Customer:</b> '+H(j.customer)+'</div><div><b>Machine:</b> #'+H(j.machineNumber)+' · '+H(j.machineType)+'</div></div>';
  function tbl(side){ var t='<table class="ms-t"><colgroup><col class="cf"><col class="cp"><col class="c1"><col class="c2"><col class="c3"></colgroup><tr><th>Function</th><th>Parameter</th><th>1</th><th>2</th><th>3</th></tr>';
    D.msDefsFor(j).filter(function(s){ return s.side===side; }).forEach(function(sec){ sec.params.forEach(function(p, i){ var e=eff(j, "ms:"+p[0], opt), v=e.v||{vals:[]}, P=D.msP(p[0]), c=e.m? " "+e.m : "";
      t+='<tr>'+(i===0? '<td class="f" rowspan="'+sec.params.length+'">'+H(sec.title)+'</td>' : "")+'<td class="p">'+H(p[1])+'</td>';
      if(P.smart) t+='<td class="v'+c+'" colspan="3">'+H(D.msText(v,P))+'</td>';
      else if(P.check) t+='<td class="v'+c+'" colspan="3">'+(R.msRowText(v, P)? "✓" : "")+'</td>';
      else if(!sec.staged) t+='<td class="v'+c+'" colspan="3">'+H(v.vals[0]||"")+'</td>';
      else if(v.same && v.vals[0]) t+='<td class="v'+c+'" colspan="3">'+H(v.vals[0])+' (all)'+(v.extra? " / "+H(v.extra) : "")+'</td>';
      else t+=[0,1,2].map(function(k){ return '<td class="v s'+c+'">'+H(v.vals[k]||"")+(k===2 && v.extra? " / "+H(v.extra) : "")+'</td>'; }).join("");
      t+='</tr>'; }); });
    return t+'</table>'; }
  h+='<div class="ms-tables">'+tbl("L")+tbl("R")+'</div>';
  var xs=D.secsFor(j).filter(function(s){ return !s.ms; }), blocks=[];
  xs.forEach(function(s){ var rows=s.params.map(function(p){ var e=eff(j, "sheet:"+p.id, opt), t=D.keyText(j, "sheet:"+p.id, e.v); return t? '<tr><td class="l">'+H(p.label)+'</td><td class="'+e.m+'">'+H(t)+(p.unit? " "+H(p.unit) : "")+'</td></tr>' : ""; }).join("");
    if(rows) blocks.push('<div class="xsec"><h4>'+H(s.title)+'</h4><table class="xt">'+rows+'</table></div>'); });
  if(blocks.length) h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 12px">'+blocks.join("")+'</div>';
  var hr=eff(j, "job:hasRobot", opt).v;
  if(hr){ var rr=FORMS.ROBOT_STEPS.map(function(n){ var e=eff(j, "rb:"+n, opt), v=e.v; if(!v || !Object.keys(v.v||{}).length) return ""; return '<tr><td style="width:7%;text-align:center"><b>'+n+'</b></td><td style="width:29%">'+H(v.t||"")+'</td>'+FORMS.ROBOT_AX.map(function(a){ return '<td class="'+e.m+'" style="text-align:center">'+H(v.v[a]||"")+'</td>'; }).join("")+'</tr>'; }).join("");
    var ex=(j.robot.extras||[]).map(function(x){ return H(x.name)+": "+H(x.value)+" "+H(x.unit||""); }).join(" · ");
    if(rr || ex) h+='<div class="xsec"><h4>Robot steps</h4>'+(rr? '<table class="xt"><tr><th>Step</th><th>Name</th>'+FORMS.ROBOT_AX.map(function(a){ return '<th style="text-align:center">'+(a==="T"? "Time" : a)+'</th>'; }).join("")+'</tr>'+rr+'</table>' : "")+(ex? '<div style="margin-top:4px"><b>Other robot parameters:</b> '+ex+'</div>' : "")+'</div>'; }
  var nt=eff(j, "msnotes", opt);
  h+='<div class="pnotes"><b>Notes</b><div class="nl'+(nt.m? " "+nt.m : "")+'">'+H(nt.v||"")+'</div></div>';
  var lg=[]; if(!D.isOwner() && opt.draft) lg.push('<span><i style="background:#fff1a8"></i>My changes, not sent yet</span>'); if(opt.pending) lg.push('<span><i style="background:#ffd9b0"></i>Waiting for Allen</span>');
  if(lg.length) h+='<div class="plegend">'+lg.join("")+'</div>';
  return h+'</div>';
}
function pdfTab(j){
  var own=D.isOwner();
  var full=j.status==="official"? '<a class="btn ghost" href="../crew/#/job/'+encodeURIComponent(j.id)+'/print">Full job PDF with photos</a>' : "";
  return '<div class="card"><div class="card-bd"><b>Machine settings only</b><div class="hint">The same two-table sheet Allen prints, plus the sheet sections, robot steps and notes. No photos.</div><div class="qchips">'
    +(own? "" : '<button class="'+(S.pdf.draft?"on":"")+'" data-act="pdfOpt" data-k="draft">🟨 Show my unsent changes</button>')+'<button class="'+(S.pdf.pending?"on":"")+'" data-act="pdfOpt" data-k="pending">🟧 Show waiting entries</button></div>'
    +'<div class="btnrow" style="margin-top:10px"><button class="btn primary" data-act="pdfShare">Share</button><button class="btn ghost" data-act="pdfPrint">Print</button><button class="btn ghost" data-act="pdfSave">Save PDF</button></div><div class="hint" style="margin-top:6px">Share opens your phone’s share sheet (email, Drive, OneDrive…). Nothing is sent until you pick where it goes.</div>'+full+'</div></div>'
    +'<div class="pv-wrap" id="pvWrap"><div class="pv-scale" id="pvScale">'+sheetHtml(j, S.pdf)+'</div></div>';
}
function pdfPreview(){ var w=$("#pvWrap"), s=$("#pvScale"); if(!w || !s) return; var k=(w.clientWidth-16)/816; s.style.transform="scale("+k+")"; w.style.height=(s.firstChild.offsetHeight*k+16)+"px"; }
window.addEventListener("resize", function(){ if(S.route.tab==="pdf") pdfPreview(); });
function pdfName(j){ return (j.toolNumber+" "+j.partName+" machine settings").replace(/[\\\/:*?"<>|,]+/g, " ").replace(/\s+/g, " ").trim()+".pdf"; }
function makePdf(j){
  if(!window.jspdf || !window.html2canvas) return Promise.reject(new Error("PDF tools didn’t load"));
  var host=document.createElement("div"); host.style.cssText="position:fixed;left:-10000px;top:0;width:816px;background:#fff"; host.innerHTML=sheetHtml(j, S.pdf); document.body.appendChild(host);
  return (document.fonts && document.fonts.ready? document.fonts.ready : Promise.resolve()).then(function(){ return window.html2canvas(host.firstChild, {scale:2, backgroundColor:"#ffffff", windowWidth:900, logging:false}); }).then(function(cv){
    // where a page may end: never through the middle of a table row (or a heading, the header, notes) — measured on the sheet before it was turned into an image
    var el=host.firstChild, top0=el.getBoundingClientRect().top, f=cv.width/el.offsetWidth, forb=[], bounds=[];
    el.querySelectorAll("tr, h4, .phd, .pmeta, .plegend, .pnotes").forEach(function(n){ var r=n.getBoundingClientRect(), a=(r.top-top0)*f, b=(r.bottom-top0)*f; if(b-a>0){ forb.push([a, b]); bounds.push(a, b); } });
    host.remove(); var pdf=new window.jspdf.jsPDF({unit:"pt", format:"letter", orientation:"portrait"}), pw=612, ph=792, ratio=pw/cv.width, sliceH=Math.floor(ph/ratio), y=0, first=true;
    function nextEnd(y0){ var lim=y0+sliceH; if(cv.height<=lim) return cv.height; var best=0; bounds.forEach(function(b){ if(b>y0+sliceH*0.4 && b<=lim && b>best && !forb.some(function(r){ return b>r[0]+2 && b<r[1]-2; })) best=b; }); return Math.floor(best)||lim; }
    while(y<cv.height){ var h=nextEnd(y)-y, c=document.createElement("canvas"); c.width=cv.width; c.height=h; var g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,c.width,h); g.drawImage(cv, 0, y, cv.width, h, 0, 0, cv.width, h);
      if(!first) pdf.addPage(); pdf.addImage(c.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, pw, h*ratio); first=false; y+=h; if(cv.height-y<40) break; }
    return pdf.output("blob"); }, function(e){ host.remove(); throw e; });
}
/* v2.9.16 — "Send to Allen": the ACCEPTED crew entries (latest per field) + accepted setup photos, as one .json crew file the main app's
   📥 Crew inbox reads. Pending / rejected / deleted entries, notes and files are never included. The same bundle shape is what a future
   Firebase upload would carry. */
function bundleConf(sc){ if(!sc) return null; if(sc.ax){ var m=null; Object.keys(sc.ax).forEach(function(a){ var c=sc.ax[a]; if(typeof c==="number" && (m==null || c<m)) m=c; }); if(m!=null) return m; } return typeof sc.conf==="number"? sc.conf : null; }
function blobToDataUrl(b){ return new Promise(function(res){ if(!b){ res(null); return; } var r=new FileReader(); r.onload=function(){ res(r.result); }; r.onerror=function(){ res(null); }; r.readAsDataURL(b); }); }
function crewBundle(jobs){
  var blobs={}, waits=[], out={app:"tooling-job-log-crew", kind:"crew-bundle", format:1, exportedAt:new Date().toISOString(), from:"Crew app", demo:true, jobs:[], blobs:blobs};
  jobs.forEach(function(j){
    var acc=D.db.entries.filter(function(e){ return e.jobId===j.id && e.status==="accepted"; }).sort(function(a,b){ return a.at-b.at; }), last={};
    acc.forEach(function(e){ var k=e.kind==="robotExtra"? "rbx:"+String(e.name||"").toLowerCase() : D.entryKey(e); if(k && (e.kind==="value" || e.kind==="robot" || e.kind==="robotExtra")) last[k]=e; });
    var cj={crewJobId:j.id, status:j.status, toolNumber:j.toolNumber||"", partName:j.partName||"", description:j.description||"", partNumbers:(j.partNumbers||[]).slice(), customer:j.customer||"", machineType:j.machineType||"", machineNumber:j.machineNumber||"", values:[], photos:[]};
    Object.keys(last).forEach(function(k){ var e=last[k], sc=e.scanned, base={conf:bundleConf(sc), checked:!!(sc && sc.checked), by:uname(e.by), at:new Date(e.at).toISOString(), why:e.why||"", entryId:e.id};
      if(e.kind==="robotExtra"){ cj.values.push(Object.assign({key:"rbx:"+e.name, label:e.name, value:{name:e.name, value:e.value, unit:e.unit||""}, text:e.value+(e.unit? " "+e.unit : "")}, base)); return; }
      var kk=k.split(":"), v={key:k, label:D.keyLabel? D.keyLabel(j, k) : k, value:D.clone(e["new"]), text:D.keyText(j, k, e["new"])};
      if(kk[0]==="sheet"){ var pd=D.paramDef(j, "sheet", kk.slice(1).join(":")); v.unit=(pd.def && pd.def.unit)||""; v.sec=pd.sec? pd.sec.id : ""; v.secTitle=pd.sec? pd.sec.title : ""; }
      cj.values.push(Object.assign(v, base)); });
    D.db.entries.filter(function(e){ return e.jobId===j.id && e.kind==="photo" && e.status==="accepted" && e.blob; }).forEach(function(e){
      cj.photos.push({entryId:e.id, file:e.id, cat:e.cat||"other", catLabel:e.catLabel||"", caption:e.caption||"", by:uname(e.by), at:new Date(e.at).toISOString()});
      waits.push(D.blobGet(e.blob).then(blobToDataUrl).then(function(u){ if(u) blobs[e.id]=u; })); });
    if(cj.values.length || cj.photos.length) out.jobs.push(cj);
  });
  return Promise.all(waits).then(function(){ out.jobs.forEach(function(cj){ cj.photos=cj.photos.filter(function(p){ return blobs[p.file]; }); }); return out; });
}
function sendToAllen(jobs){
  busy(true, "Packing the crew file…", "", 30);
  return crewBundle(jobs).then(function(o){ busy(false);
    var nv=0, np=0; o.jobs.forEach(function(cj){ nv+=cj.values.length; np+=cj.photos.length; });
    if(!o.jobs.length){ toast("Nothing accepted to send yet"); return o; }
    var name=(jobs.length===1? (jobs[0].toolNumber||"job").replace(/[^\w.-]+/g, "-")+" " : "")+"crew file "+D.today()+".json", b=new Blob([JSON.stringify(o)], {type:"application/json"}), f;
    S.lastBundle=o; try{ f=new File([b], name, {type:"application/json"}); }catch(e){}
    var done=function(){ toast("Crew file ready — "+nv+" value"+(nv===1?"":"s")+", "+np+" photo"+(np===1?"":"s")); };
    if(f && navigator.canShare && navigator.canShare({files:[f]})) return navigator.share({files:[f], title:name}).then(done).catch(function(e){ if(e && e.name!=="AbortError"){ saveBlob(b, name); done(); } }).then(function(){ return o; });
    saveBlob(b, name); done(); return o;
  }).catch(function(e){ busy(false); toast("Couldn’t pack the file: "+(e && e.message || e)); });
}
function saveBlob(b, name){ var a=document.createElement("a"), u=URL.createObjectURL(b); a.href=u; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); }, 4000); }
function pdfDo(kind){
  var j=job(); if(kind==="print"){ var pa=$("#printArea"); pa.innerHTML=sheetHtml(j, S.pdf); document.body.classList.add("printing"); var done=function(){ document.body.classList.remove("printing"); pa.innerHTML=""; window.removeEventListener("afterprint", done); }; window.addEventListener("afterprint", done); setTimeout(function(){ window.print(); }, 60); return; }
  busy(true, "Making the PDF…", "", 40);
  makePdf(j).then(function(b){ busy(false); var name=pdfName(j);
    if(kind==="share"){ var f; try{ f=new File([b], name, {type:"application/pdf"}); }catch(e){}
      if(f && navigator.canShare && navigator.canShare({files:[f]})) return navigator.share({files:[f], title:name}).catch(function(e){ if(e && e.name!=="AbortError") toast("Couldn’t share: "+e.message); });
      saveBlob(b, name); toast("Sharing isn’t available here, so the PDF was saved instead."); return; }
    saveBlob(b, name); toast("Saved "+name);
  }, function(e){ busy(false); toast("Couldn’t make the PDF: "+(e && e.message || e), 4000); });
}

/* ---------- Allen's inbox: everything new across jobs ---------- */
function kindOf(e){ return e.kind==="value"? "settings" : e.kind==="robotExtra"? "robot" : e.kind; }
function inbox(){
  var f=S.filt, h='<div class="filters"><select class="inp" data-in="filt" data-k="job"><option value="">All jobs</option>'+D.visibleJobs().map(function(j){ return '<option value="'+j.id+'"'+(f.job===j.id?" selected":"")+'>'+H(j.toolNumber+" "+j.partName)+'</option>'; }).join("")+'</select>'
    +'<select class="inp" data-in="filt" data-k="by"><option value="">Everyone</option>'+["ortiz","sam"].map(function(u){ return '<option value="'+u+'"'+(f.by===u?" selected":"")+'>'+H(D.USERS[u].full)+'</option>'; }).join("")+'</select>'
    +'<select class="inp" data-in="filt" data-k="kind" style="grid-column:1 / -1"><option value="">Every kind</option>'+[["settings","Settings changes"],["robot","Robot"],["photo","Photos"],["note","Notes"],["file","Files"],["job","New jobs"]].map(function(k){ return '<option value="'+k[0]+'"'+(f.kind===k[0]?" selected":"")+'>'+k[1]+'</option>'; }).join("")+'</select></div>';
  var base=D.db.entries.filter(function(e){ return e.status!=="deleted" && (!f.job || e.jobId===f.job) && (!f.by || e.by===f.by) && (!f.kind || kindOf(e)===f.kind); });
  var cnt={pending:0, accepted:0, rejected:0, all:base.length}; base.forEach(function(e){ if(cnt[e.status]!=null) cnt[e.status]++; });
  var nj=D.db.jobs.filter(function(j){ return (f.status==="all" || (f.status==="pending" && j.status==="new") || (f.status==="accepted" && j.status==="official" && j.createdBy!=="allen") || (f.status==="rejected" && j.status==="rejected")) && (!f.job || j.id===f.job) && (!f.by || j.createdBy===f.by) && (!f.kind || f.kind==="job") && j.createdBy!=="allen"; });
  cnt.pending+=D.db.jobs.filter(function(j){ return j.status==="new" && (!f.job || j.id===f.job) && (!f.by || j.createdBy===f.by) && (!f.kind || f.kind==="job"); }).length;
  h+='<div class="stchips">'+[["pending","Waiting"],["accepted","Accepted"],["rejected","Rejected"],["all","All"]].map(function(s){ return '<button data-act="stat" data-s="'+s[0]+'" class="'+(f.status===s[0]?"on":"")+'">'+s[1]+(s[0]!=="all"? " "+cnt[s[0]] : "")+'</button>'; }).join("")+'</div>';
  var L=f.kind==="job"? [] : base.filter(function(e){ return f.status==="all" || e.status===f.status; }).sort(function(a,b){ return f.status==="pending"? a.at-b.at : b.at-a.at; });
  var pend=L.filter(function(e){ return e.status==="pending"; });
  if(pend.length>1) h+='<div class="btnrow" style="margin-top:8px"><button class="btn good" data-act="acceptAll">✓ Accept all '+pend.length+' shown</button></div>';
  nj.forEach(function(j){ h+=newJobCard(j); });
  L.forEach(function(e){ h+=entryCard(e, true); });
  if(!L.length && !nj.length) h+='<div class="empty">'+(f.status==="pending"? "All caught up — nothing waiting." : "Nothing here.")+'</div>';
  return h;
}
function dupMatchesHtml(dc){
  if(!dc.matches.length) return "";
  return '<div class="dupbox'+(dc.block?" block":"")+'"><b>'+(dc.block? "⛔ Same tooling number as an existing job" : "⚠️ Possible duplicate")+'</b>'+dc.matches.map(function(m){ return '<div class="m"><div style="flex:1;min-width:0"><b>'+H(m.job.toolNumber)+'</b> · '+H(m.job.partName)+'<div class="hint">'+H(m.why.join(" · "))+'</div></div><button class="btn ghost sm" data-act="openJob" data-id="'+m.job.id+'">Open</button></div>'; }).join("")+'</div>';
}
function newJobCard(j){
  var dc=D.dupCheck(j, j.id);
  return '<div class="ecard '+(j.status==="new"? "pending" : j.status==="rejected"? "rejected" : "accepted")+'"><div class="eh">'+av(j.createdBy)+'<div style="flex:1"><div class="who">'+H(uname(j.createdBy))+'</div><div class="meta">'+H(D.fmtWhen(j.createdAt))+'</div></div>'+(j.status==="new"? '<span class="chip acc">New job</span>' : j.status==="rejected"? stChip("rejected") : stChip("accepted"))+'</div>'
    +'<div class="et">'+H(j.toolNumber)+' · '+H(j.partName)+'</div><div class="hint">'+H([j.partNumbers.join(", "), j.customer, "machine "+j.machineNumber].filter(Boolean).join(" · "))+' '+mtype(j)+'</div>'+dupMatchesHtml(dc)
    +'<div class="eacts">'+(j.status==="new"? '<button class="btn good sm" data-act="acceptJob" data-id="'+j.id+'">✓ Add to my jobs</button><button class="btn dsoft sm" data-act="rejectJob" data-id="'+j.id+'">✕ Reject</button>' : "")+'<button class="btn ghost sm" data-act="openJob" data-id="'+j.id+'">Open</button></div></div>';
}
function auditView(){
  var a=S.audit, h='<div class="filters"><select class="inp" data-in="audit" data-k="job"><option value="">All jobs</option>'+D.db.jobs.map(function(j){ return '<option value="'+j.id+'"'+(a.job===j.id?" selected":"")+'>'+H(j.toolNumber+" "+j.partName)+'</option>'; }).join("")+'</select><select class="inp" data-in="audit" data-k="by"><option value="">Everyone</option>'+Object.keys(D.USERS).map(function(u){ return '<option value="'+u+'"'+(a.by===u?" selected":"")+'>'+H(D.USERS[u].full)+'</option>'; }).join("")+'</select></div>';
  h+='<div class="hint" style="margin-top:8px">Every entry, accept, reject, edit and delete — who, when and what changed. Nothing here can be edited.</div>';
  return h+auditList(D.db.audit.filter(function(x){ return (!a.job || x.jobId===a.job) && (!a.by || x.by===a.by); }));
}
function listsView(){
  var h='<div class="hint" style="margin-top:8px">These lists drive the suggestions the crew sees when they type. They learn from jobs and from what people type; add or remove items here.</div>';
  Object.keys(D.SUG_FIELDS).forEach(function(f){ var L=D.sugList(f);
    h+='<div class="card"><div class="sec-hd"><h2>'+H(D.SUG_FIELDS[f])+'</h2><span class="meta">'+L.length+'</span></div><div class="card-bd"><div class="qchips">'+L.map(function(x){ return '<button data-act="sugDel" data-f="'+f+'" data-v="'+H(x.v)+'">'+H(x.v)+' ✕</button>'; }).join("")+'</div><div style="display:flex;gap:6px;margin-top:8px"><input class="inp" id="sug-'+f+'" placeholder="Add to '+H(D.SUG_FIELDS[f].toLowerCase())+'…"><button class="btn primary sm" data-act="sugAdd" data-f="'+f+'">Add</button></div>'
      +((D.db.sug.hidden[f]||[]).length? '<div class="hint" style="margin-top:6px">Removed: '+D.db.sug.hidden[f].map(function(v){ return '<button class="x4" data-act="sugBack" data-f="'+f+'" data-v="'+H(v)+'">'+H(v)+' ↺</button>'; }).join(" ")+'</div>' : "")+'</div></div>'; });
  return h;
}
function draftsView(){
  var ds=D.myDrafts(), w=D.waiting(), h='<div class="hint" style="margin-top:8px">Drafts stay on this phone until you log them. Logged entries send by themselves; with no signal they wait here and go when the signal is back.</div>'+syncBanner();
  h+='<div class="fl">Drafts</div>'; if(!ds.length) h+='<div class="empty">No drafts.</div>';
  ds.forEach(function(d){ var j=D.job(d.jobId); h+='<button class="jobcard" data-act="openJob" data-id="'+j.id+'" data-t="settings"><div class="jm"><div class="tool">'+H(j.toolNumber)+'</div><div class="part">'+H(j.partName)+'</div><div class="sub">'+D.draftCount(j, d)+' unsent change(s) · saved '+H(D.fmtWhen(d.at))+'</div></div><span class="chip pri">Continue ›</span></button>'; });
  h+='<div class="fl">Waiting to send</div>'; if(!w.length) h+='<div class="empty">Nothing waiting — everything is with Allen.</div>';
  else { h+='<button class="btn primary w" data-act="flush">Send '+w.length+' now</button>'; w.forEach(function(e){ if(e.ms) h+='<div class="ecard pending"><div class="et">New job '+H(e.toolNumber)+' · '+H(e.partName)+'</div></div>'; else h+=entryCard(e, true); }); }
  return h;
}
function accountView(){
  var me=D.me()||{}, y=D.sync, mine=D.db.entries.filter(function(e){ return e.by===D.db.ui.user; });
  var cnt=function(st){ return mine.filter(function(e){ return e.status===st; }).length; };
  return '<div class="card"><div class="card-bd"><div class="kv"><span class="l">Signed in as</span><span class="v">'+H(me.full)+'</span></div><div class="kv"><span class="l">Email</span><span class="v">'+H(D.auth.email)+'</span></div>'
    +'<div class="kv"><span class="l">Waiting for Allen</span><span class="v">'+cnt("pending")+'</span></div><div class="kv"><span class="l">Brought in by Allen</span><span class="v">'+cnt("accepted")+'</span></div><div class="kv"><span class="l">Not used</span><span class="v">'+cnt("rejected")+'</span></div>'
    +'<div class="kv"><span class="l">On this phone, not sent</span><span class="v">'+D.waiting().length+'</span></div>'+(y.lastOk? '<div class="kv"><span class="l">Last sent</span><span class="v">'+H(D.fmtWhen(y.lastOk))+'</span></div>' : '')+'</div></div>'
    +syncBanner()
    +'<div class="card"><div class="card-bd"><b>How it works</b><div class="hint" style="margin-top:6px">Open a job, log what you changed or read off the screen, add setup photos. Everything goes to Allen as dated entries with your name. Nothing changes in his job until he brings it in. You’ll see <b>Accepted</b> or <b>Not used</b> on each entry.</div>'
    +'<div class="btnrow" style="margin-top:12px"><a class="btn ghost" style="text-decoration:none;display:inline-flex;align-items:center;justify-content:center" href="../crew/">📄 Spec sheets (crew viewer)</a></div></div></div>'
    +'<div class="hint" style="margin:10px 4px">Crew log '+H(D.VERSION)+(y.persisted===true? ' · storage on this phone is protected ✓' : y.persisted===false? ' · the phone may clear unsent entries if it runs low on space. Add Crew Log to the home screen to protect them.' : '')+'</div><button class="btn dsoft w" data-act="auOut">Sign out</button>';
}
/* ---------- new job with live duplicate check ---------- */
function newJobView(){
  var f=S.nj||(S.nj={toolNumber:"", partName:"", partNumber:"", customer:"", machineNumber:"", machineType:"TMC", hasRobot:false});
  function fld(k, label, ph, req){ return '<span class="fl">'+label+(req? " *" : "")+'</span><input class="inp" data-in="nj" data-k="'+k+'"'+dl(k)+' autocomplete="off" placeholder="'+ph+'" value="'+H(f[k])+'">'; }
  return '<div class="card"><div class="card-bd">'+fld("toolNumber", "Tooling number", "e.g. T-1234", 1)+fld("partName", "Part name", "e.g. Cap, 28mm", 1)+fld("partNumber", "Part number", "e.g. CAP-28-01", 1)+fld("customer", "Customer", "e.g. Acme Closures")+fld("machineNumber", "Machine number", "e.g. 7", 1)
    +'<span class="fl">Machine type *</span><div class="seg2"><button data-act="njType" data-t="TMC" class="'+(f.machineType==="TMC"?"on":"")+'"><span class="dot r"></span> TMC</button><button data-act="njType" data-t="Yizumi" class="'+(f.machineType==="Yizumi"?"on":"")+'"><span class="dot b"></span> Yizumi</button></div>'
    +'<span class="fl">Robot on this job?</span><div class="seg2"><button data-act="njRobot" data-on="1" class="'+(f.hasRobot?"on":"")+'">Yes</button><button data-act="njRobot" data-on="0" class="'+(!f.hasRobot?"on":"")+'">No</button></div>'
    +'<div id="dupLive"></div><div class="btnrow" style="margin-top:14px"><button class="btn primary" data-act="njCreate" id="njGo">Start job</button></div>'
    +'<div class="hint" style="margin-top:8px">Before a job is made it’s checked against every job for the same tooling number, part number or a similar name (ignoring case, spaces, dashes and leading zeros).'+(D.isOwner()? "" : " After starting, enter mold and operation settings and use Log changes to submit them for review in the main app’s Crew inbox.")+'</div></div></div>';
}
function dupLive(){
  var f=S.nj, box=$("#dupLive"); if(!box || !f) return; var dc=D.dupCheck(f);
  box.innerHTML=dupMatchesHtml(dc); var b=$("#njGo"); var miss=!f.toolNumber.trim() || !f.partName.trim() || !f.partNumber.trim() || !f.machineNumber.trim();
  b.disabled=!!dc.block || miss; b.textContent=dc.block? "Can’t start — tooling number exists" : "Start job";
}

/* ---------- scanner: fills the crew form from photos of the machine / robot screen (phone OCR only — no AI, no key) ---------- */
function applyScan(j, res){
  var M=res.model, PS=(res.pend && res.pend.steps) || [], d=D.draftEnsure(j.id), got=[], skipped=[], toFuture=[];
  // Every value the reader found is filled in. Ones it wasn't sure of are orange and must be checked (or typed over) before Log.
  function setRead(key, nv, conf, from, extra){ var o={conf:conf, from:from}; if(extra) for(var k in extra) o[k]=extra[k]; d.vals[key]=nv; d.read[key]=o; }
  function future(name, value, unit, conf, why){ var nm=String(name).trim(); if(!nm || !String(value).trim()) return; d.extras=d.extras||[];
    var ex=d.extras.filter(function(x){ return x.name===nm; })[0]; if(ex) return; d.extras.push({name:nm, value:String(value), unit:unit||"", rd:{conf:conf, why:why||"", from:"robot screen"}}); toFuture.push(nm+" "+value+(unit? " "+unit : ""));
    got.push({sec:"Future robot parameters", label:nm, text:value+(unit? " "+unit : ""), lo:conf<0.6}); }
  function robotStep(n, title, vals, conf, from, why, tlo){
    var num=parseInt(n, 10);
    if(FORMS.ROBOT_STEPS.indexOf(n)<0){ if(num>=4 && num<=7){ skipped.push(n); return; }   // 04–07 are never logged
      Object.keys(vals).forEach(function(a){ future("Step "+n+(title? " "+title : "")+" — "+(a==="T"? "time" : a), vals[a], a==="T"? "s" : "", conf[a]||0, why && why[a]); }); return; }
    var key="rb:"+n, cur=D.draftVal(j, key)||{t:"", v:{}}, nv={t:cur.t||"", v:D.clone(cur.v||{})}, ax={}, wy={}, any=false;
    if(!cur.t && title){ nv.t=title; if(tlo){ ax.t=0.5; wy.t="the step name may be misread"; } }
    Object.keys(vals).forEach(function(a){ var x=String(vals[a]||"").trim(); if(!x) return; nv.v[a]=x; ax[a]=conf[a]==null? 0.5 : conf[a]; if(why && why[a]) wy[a]=why[a]; any=true; });
    if(!any) return;   // nothing readable in this step — it stays as it was, never guessed
    var lo=Object.keys(ax).filter(function(a){ return ax[a]<0.6; }).length, mn=Math.min.apply(null, Object.keys(ax).map(function(a){ return ax[a]; }));
    setRead(key, nv, mn, from, {ax:ax, why:wy, ok:{}}); if(!D.draftVal(j, "job:hasRobot")) d.vals["job:hasRobot"]=true;
    got.push({sec:"Robot", label:"Step "+n+(nv.t? " "+nv.t : ""), text:D.keyText(j, key, nv), lo:lo>0}); }
  if(M){
    (M.rows||[]).forEach(function(r){ if(!/^(read|text|check)$/.test(r.state||"")) return; var P=D.msP(r.id); if(!P) return; var key="ms:"+r.id;
      var cur=D.draftVal(j, key)||{vals:P.staged? ["","",""] : [""], extra:"", same:false}, nv=D.clone(cur), any=false; nv.vals=(nv.vals||[]).slice(); while(nv.vals.length<(P.smart? P.columns.length : P.staged?3:1)) nv.vals.push("");
      if(P.check){ nv.vals=[/^(y|yes|x|✓|✔|on|true|1)$/i.test(String(r.vals[0]||"").trim())? "Y" : ""]; any=true; }
      else { (r.vals||[]).forEach(function(x, i){ x=String(x==null? "" : x).trim(); if(x && i<nv.vals.length && (!P.smart || P.columns[i])){ nv.vals[i]=x; any=true; } }); if(String(r.extra||"").trim()){ nv.extra=String(r.extra).trim(); any=true; } if(r.same && any) nv.same=true; }
      if(!any) return;   // an unread box stays as it was — never guessed
      setRead(key, nv, r.conf||0, r.stitle||(M.kind==="screen"? "machine screen" : "settings sheet"), null);
      got.push({sec:P.sec.title, label:P.label, text:D.msText(nv,P), lo:(r.conf||0)<0.6}); });
    if(M.robot && M.robot.steps) M.robot.steps.forEach(function(s){ var cf={}; Object.keys(s.vals||{}).forEach(function(a){ cf[a]=s.c||0; }); robotStep(s.n, s.t, s.vals||{}, cf, "robot screen", null, false); });
    if(M.screenNotes && String(M.screenNotes.value||"").trim()){ var cn=D.draftVal(j, "msnotes")||"", add=String(M.screenNotes.value).trim();
      if(cn.indexOf(add)<0){ d.vals.msnotes=(cn? cn+"\n" : "")+add; d.read.msnotes={conf:M.screenNotes.conf||0.5, from:"screen"}; got.push({sec:"Notes", label:"Screen values with no box in Machine settings", text:add.split("\n").length+" line(s) added to notes", lo:(M.screenNotes.conf||0.5)<0.6}); } }
  }
  PS.forEach(function(s){ robotStep(s.n, s.t, s.v||{}, s.vc||{}, "robot pendant", s.why||{}, s.tlo);
    (s.extras||[]).forEach(function(x){ future("Step "+s.n+" — "+x.name, x.value, x.unit||"", x.conf||0.5, "labelled value outside the position boxes"); }); });
  d.at=Date.now(); D.save(); D.presenceSet(j.id, "editing");
  return {got:got, skipped:skipped, toFuture:toFuture, unknown:res.unknown||[], warnings:res.warnings||[], screen:(M && M.screen) || (PS.length? "Engel pendant (QuickEditor step cards)" : "")};
}
function scanSummary(r, robotTab){
  var lo=r.got.filter(function(x){ return x.lo; }).length;
  var h='<h3>'+(r.got.length? "📷 Read "+r.got.length+" value"+(r.got.length>1?"s":"") : "📷 Nothing read")+'</h3>';
  if(r.screen) h+='<div class="hint">From: '+H(r.screen)+'</div>';
  if(r.got.length){
    h+='<div class="banner info"><span class="bi">ℹ️</span><div>Read values are now in your draft, <b style="color:var(--read)">blue</b> where the reader was sure. Always compare with the screen — a misread can look confident. Fields it couldn’t read stay blank — type them in. Nothing is sent until you tap Log.</div></div>';
    if(lo) h+='<div class="banner warn" style="border-color:#e07a1f"><span class="bi">🟠</span><div><b>'+lo+' value'+(lo>1?"s are":" is")+' orange — the reader wasn’t sure.</b> Check each one against the screen, then tap <b>Looks right ✓</b> or type the right value over it. You can’t send until every orange value is checked.</div></div>';
    var by={}; r.got.forEach(function(x){ (by[x.sec]=by[x.sec]||[]).push(x); });
    h+='<div class="card"><div class="card-bd">'+Object.keys(by).map(function(sname){ return '<div class="fl">'+H(sname)+'</div>'+by[sname].map(function(x){ return '<div class="kv"><span class="l">'+H(x.label)+'</span><span class="v" style="color:'+(x.lo?"#b85c00":"var(--read)")+'">'+(x.lo? "🟠 " : "")+H(x.text||"(blank)")+'</span></div>'; }).join(""); }).join("")+'</div></div>'; }
  if(r.toFuture && r.toFuture.length) h+='<div class="hint" style="margin-top:8px">'+r.toFuture.length+' value'+(r.toFuture.length>1?"s":"")+' with no step box went into <b>Future robot parameters</b> (Robot tab).</div>';
  if(r.skipped.length) h+='<div class="hint" style="margin-top:8px">Skipped robot step'+(r.skipped.length>1?"s":"")+' '+H(r.skipped.join(", "))+' — those aren’t logged.</div>';
  if(r.warnings.length) h+='<div class="banner warn"><div>'+r.warnings.map(H).join("<br>")+'</div></div>';
  if(r.unknown.length) h+='<div class="banner warn"><span class="bi">⚠️</span><div>Couldn’t read: '+H(r.unknown.join(", "))+'. '+TIP+'</div></div>';
  if(!r.got.length && !r.unknown.length && !r.warnings.length) h+='<div class="banner warn"><span class="bi">⚠️</span><div>No values found in '+(robotTab? "a robot step list" : "a TMC or Yizumi screen or the settings sheet")+'. '+TIP+' Or type the values in by hand.</div></div>';
  return h+'<button class="btn primary w" style="margin-top:12px" data-act="closeModal">'+(r.got.length? "Check them" : "OK")+'</button>';
}
var TIP='<b>For a good photo:</b> stand straight in front of the screen, tilt it away from lights so there’s no glare, and get close enough that the screen fills the photo. On the robot pendant keep the whole step card in view, with its big step number.';
var crewPdfReady;
function scanPdfLib(){
  if(!crewPdfReady) crewPdfReady=new Promise(function(resolve,reject){
    var script=document.createElement("script"); script.src="../vendor/pdf.min.js";
    script.onload=function(){ var lib=window.pdfjsLib; if(!lib){ reject(new Error("PDF reader did not load.")); return; }
      lib.GlobalWorkerOptions.workerSrc="../vendor/pdf.worker.min.js"; resolve(lib); };
    script.onerror=function(){ reject(new Error("PDF reader could not load. Check your signal and retry.")); };
    document.head.appendChild(script);
  }).catch(function(e){ crewPdfReady=null; throw e; });
  return crewPdfReady;
}
async function scanFilePages(files, prog){
  var out=[];
  for(var f of files){
    if(!(/\.pdf$/i.test(f.name||"") || f.type==="application/pdf")){ out.push(f); continue; }
    if(f.size>30*1024*1024) throw new Error(f.name+" is over 30 MB. Pick a smaller copy.");
    var lib=await scanPdfLib(), doc=await lib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise;
    try {
      if(doc.numPages>12) throw new Error(f.name+" has more than 12 pages. Pick a PDF with just the setup pages.");
      for(var i=1;i<=doc.numPages;i++){
        prog("Opening "+f.name+" · page "+i+" of "+doc.numPages,10);
        var pg=await doc.getPage(i), original=pg.getViewport({scale:1}), v=pg.getViewport({scale:2200/Math.max(original.width,original.height)}), c=document.createElement("canvas");
        c.width=Math.ceil(v.width); c.height=Math.ceil(v.height);
        try{
          await pg.render({canvasContext:c.getContext("2d"),viewport:v}).promise;
          var b=await new Promise(function(resolve){ c.toBlob(resolve,"image/jpeg",.93); });
          if(!b) throw new Error("Couldn’t open page "+i+" of "+f.name+".");
          out.push(new File([b],f.name+" · page "+i+".jpg",{type:"image/jpeg"}));
        } finally { c.width=c.height=1; pg.cleanup(); }
      }
    } finally { await doc.destroy(); }
  }
  return out;
}
function runScan(files, type){
  var j=D.job(S.scanJob); if(!j || !files.length) return;
  var robotTab=type? type==="pendant" : S.route.tab==="robot";
  busy(true, "Reading "+(files.length>1? "the selected files" : "the selected file")+"…", "The reader runs on this phone. Files aren’t sent anywhere.", 5);
  var prog=function(t, pc){ busy(true,null,t,pc==null? null : pc); }, P=window.TJLPendant;
  function pend(list){ return P && list.length? P.scan(list,prog) : Promise.resolve(null); }
  scanFilePages(files,prog).then(function(images){
    var context={settingsLog:[],machineSettings:j.ms,machineType:robotTab?"":j.machineType};
    if(robotTab) return pend(images).then(function(pr){
      if(pr && pr.steps.length) return {model:null,unknown:pr.unknown,pend:pr};
      return R.scan(images,context,prog).then(function(res){ res.pend=pr; return res; });
    });
    return R.scan(images,context,prog);
  }).then(function(res){
    busy(false); var r=applyScan(j,res); render(); openModal(scanSummary(r,robotTab));
  }).catch(function(e){
    busy(false); openModal('<h3>Couldn’t scan</h3><div class="banner bad"><div>'+H(e && e.message || e)+'</div></div><p class="hint">'+TIP+' You can always type the values in.</p><button class="btn primary w" data-act="closeModal">OK</button>');
  });
}

/* ---------- photos ---------- */
function resizeImg(file){
  return new Promise(function(res, rej){ var u=URL.createObjectURL(file), im=new Image();
    im.onload=function(){ var w=im.naturalWidth, h=im.naturalHeight, s=Math.min(1, 1600/Math.max(w, h)), c=document.createElement("canvas"); c.width=Math.round(w*s); c.height=Math.round(h*s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(function(b){ b? res(b) : rej(new Error("Couldn’t shrink the photo")); }, "image/jpeg", 0.8); };
    im.onerror=function(){ URL.revokeObjectURL(u); rej(new Error("That file isn’t a picture this phone can open.")); }; im.src=u; });
}
function catOptions(sel, jobId){ return D.catsFor(jobId).map(function(c){ return '<option value="'+H(c.id)+'"'+(c.id===sel?" selected":"")+'>'+c.icon+' '+H(c.label)+'</option>'; }).join(""); }
function catForm(){
  return '<h3>Add a category</h3><div class="hint">This is for this job. '+(D.isOwner()? 'It shows on this phone’s copy of the job.' : 'Allen can add it to his list when he imports the photos.')+'</div>'
    +'<span class="fl">Category name</span><input class="inp" id="catName" maxlength="40" placeholder="e.g. Limit switches" autocomplete="off">'
    +'<div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" data-act="catAddGo">Add to this job</button></div>';
}
function photoForm(){
  var p=S.ph, c=D.catsFor(p.jobId).filter(function(x){ return x.id===p.cat; })[0]||D.catsFor(p.jobId)[0];
  if(!p.files.length) return '<h3>'+c.icon+' '+H(c.label)+'</h3><div class="hint">'+H(c.hint)+'</div><div class="btnrow" style="margin-top:12px"><button class="btn primary" data-act="phTake">📷 Take photo</button><button class="btn ghost" data-act="phPick">🖼 Choose from gallery</button></div><button class="btn ghost w" style="margin-top:8px" data-act="closeModal">Cancel</button>';
  var batch=p.files.length>1;
  return '<h3>'+ (batch? 'Review '+p.files.length+' photos' : 'Review photo') +'</h3>'
    +'<p class="hint">'+(p.wasBatch? 'Tap a photo to see it larger. Each photo has its own optional caption.' : 'Open the preview and check the photo before sending.')+'</p>'
    +'<label class="fl" for="phCat">Category</label><select class="inp" id="phCat" data-in="phCat">'+catOptions(p.cat, p.jobId)+'</select>'
    +'<label class="fl" for="phDate">'+(batch? 'Date for these photos' : 'Date')+'</label><input type="date" class="inp" id="phDate" value="'+H(p.date||D.today())+'">'
    +p.files.map(function(item,i){
      return '<div class="card" data-photo-index="'+i+'" style="margin-top:12px"><div class="card-bd">'
        +'<div style="display:flex;align-items:center;gap:12px;min-width:0"><button class="btn ghost" style="padding:0;flex-shrink:0" data-act="phPreview" data-i="'+i+'" aria-label="Preview photo '+(i+1)+'"><img src="'+H(item.url)+'" style="display:block;width:96px;height:84px;object-fit:contain;border-radius:8px;background:#111" loading="lazy" alt=""></button>'
        +'<div style="min-width:0;overflow-wrap:anywhere"><b>Photo '+(i+1)+(batch? ' of '+p.files.length : '')+'</b><div class="hint">'+H(item.file.name)+'</div></div></div>'
        +'<div class="phOtherBox"'+(p.cat==="other"? "" : " hidden")+'><label class="fl" for="phOther'+i+'">Name for this photo group *</label><input class="inp" id="phOther'+i+'" maxlength="60" placeholder="e.g. Controller screen" value="'+H(item.catLabel||"")+'"></div>'
        +'<label class="fl" for="phCap'+i+'">'+(p.wasBatch? 'Caption for photo '+(i+1)+' (optional)' : 'Caption — what does it show? *')+'</label>'
        +'<textarea class="inp" id="phCap'+i+'" maxlength="300" placeholder="e.g. Water in on A side, tagged 1–4 in plug-in order">'+H(item.caption||"")+'</textarea>'
        +'<div class="btnrow" style="margin-top:8px"><button class="btn ghost sm" data-act="phReplace" data-i="'+i+'" aria-label="Replace photo '+(i+1)+'">Replace</button><button class="btn dsoft sm" data-act="phRemove" data-i="'+i+'" aria-label="Remove photo '+(i+1)+'">Remove</button></div></div></div>';
    }).join("")
    +'<div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-act="closeModal">Cancel</button>'+'<button class="btn ghost" data-act="phPick">Add more photos</button>'+'<button class="btn primary" data-act="phPost">'+(D.isOwner()? (batch? "Add photos" : "Add photo") : (batch? "Send photos to Allen" : "Send to Allen"))+'</button></div>';
}
function keepPhotoFields(p){
  if(!$("#phCat")) return;
  p.cat=$("#phCat").value; p.date=$("#phDate").value||D.today();
  p.files.forEach(function(x,i){
    x.caption=$("#phCap"+i).value;
    x.catLabel=$("#phOther"+i).value;
  });
}
function showPhotoReview(p, i){
  openModal(photoForm());
  var card=$('[data-photo-index="'+Math.min(i,p.files.length-1)+'"]');
  if(card){ card.scrollIntoView({block:"nearest"}); card.querySelector("button").focus({preventScroll:true}); }
}
function photoDraftPreview(p, i){
  var x=p.files[i];
  return '<div class="viewer"><div class="vt"><button data-act="phBack">‹ Back to review</button><span style="flex:1"></span><button data-act="phRemove" data-i="'+i+'">Remove</button></div>'
    +'<div class="vi"><img src="'+H(x.url)+'" alt="Preview of photo '+(i+1)+'"></div><div class="vc"><b>Photo '+(i+1)+' of '+p.files.length+'</b><div style="white-space:pre-wrap;overflow-wrap:anywhere">'+H(x.caption.trim()||"No caption yet")+'</div></div></div>';
}
function restoreNote(note){
  if(!job() || job().id!==note.jobId || !$("#noteText")) return;
  $("#noteText").value=note.text; $("#noteDate").value=note.changeDate;
  $$("#noteAbout button").forEach(function(t){ t.classList.toggle("on",note.about.indexOf(t.getAttribute("data-v"))>=0); });
}
function viewer(e){
  var own=D.isOwner(), j=D.job(e.jobId);
  return '<div class="viewer"><div class="vt"><button data-act="closeModal">✕ Close</button><span style="flex:1"></span>'+(own && e.status!=="deleted"? '<button data-act="edit" data-id="'+e.id+'">✎ Edit</button>' : "")+(own && e.status==="pending"? '<button data-act="accept" data-id="'+e.id+'" style="background:#1f8a4d;border-color:#1f8a4d">✓ Accept</button>' : "")+'</div>'
    +'<div class="vi"><img data-blob="'+e.blob+'" alt="'+H(e.caption)+'"></div><div class="vc"><b>'+H(D.catLabel(e))+'</b> · '+H(j? j.toolNumber : "")+'<div style="margin-top:4px">'+H(e.caption||"No caption yet")+'</div><div style="font-size:12.5px;color:#9fb0c0;margin-top:6px">'+H(uname(e.by))+' · '+H(e.at? D.fmtWhen(e.at) : "waiting to send")+' · '+H(e.status)+(e.edits? " · edited" : "")+'</div></div></div>';
}

/* ---------- Allen: reject / edit / history ---------- */
function rejectForm(e){
  return '<h3>Reject</h3><div class="hint">'+H(D.entryTitle(e))+' from '+H(uname(e.by))+'. Your reason goes back to them.</div><div class="qchips" id="rjChips">'+["Already set that way","Talk to me first","Wrong job","Value looks wrong","Photo isn’t clear"].map(function(x){ return '<button data-act="rjChip">'+H(x)+'</button>'; }).join("")+'</div>'
    +'<span class="fl">Reason</span><textarea class="inp" id="rjText" placeholder="Why not?"></textarea><div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn danger" data-act="rejGo" data-id="'+e.id+'">Reject</button></div>';
}
function editForm(e){
  var j=D.job(e.jobId), h='<h3>Edit '+(e.status==="accepted"? "(already accepted)" : "")+'</h3><div class="hint">'+H(D.entryTitle(e))+' from '+H(uname(e.by))+'. '+(e.status==="accepted"? "Saving also updates the job and its Settings log." : "")+' Every edit is written to the audit trail.</div>';
  if(e.kind==="value" || e.kind==="robot"){ var key=D.entryKey(e); h+='<div class="fl">Was: '+H(D.entryOldText(e)||"blank")+'</div><div id="edRow" class="ms-sec open"><div class="ms-bd" style="display:block">'+rowHtml(j, key, D.clone(e["new"]), {})+'</div></div>'; }
  if(e.kind==="robotExtra") h+='<span class="fl">Name</span><input class="inp" id="edName" value="'+H(e.name)+'"><span class="fl">Value</span><input class="inp" id="edValue" value="'+H(e.value)+'"><span class="fl">Unit</span><input class="inp" id="edUnit" value="'+H(e.unit||"")+'">';
  if(e.kind==="note") h+='<span class="fl">Note</span><textarea class="inp" id="edText" style="min-height:120px">'+H(e.text)+'</textarea>';
  if(e.kind==="photo") h+='<img id="edImg" data-blob="'+e.blob+'" style="width:100%;max-height:36vh;object-fit:contain;border-radius:10px;background:#111;margin-top:8px" alt=""><div class="btnrow" style="margin-top:8px"><button class="btn ghost sm" data-act="edReplace">↻ Replace photo</button><button class="btn dsoft sm" data-act="edDel" data-id="'+e.id+'">🗑 Delete photo</button></div>'
    +'<span class="fl">Category</span><select class="inp" id="edCat" data-in="edCat">'+catOptions(e.cat, e.jobId)+'</select><div id="edOtherBox"'+(e.cat==="other"? "" : " hidden")+'><span class="fl">Category name</span><input class="inp" id="edOther" value="'+H(e.catLabel||"")+'"></div>'
    +'<span class="fl">Caption</span><textarea class="inp" id="edCap">'+H(e.caption)+'</textarea>';
  if(e.kind==="file") h+='<span class="fl">Caption</span><textarea class="inp" id="edCap">'+H(e.caption||"")+'</textarea>';
  if(e.kind!=="note" && e.kind!=="photo" && e.kind!=="file") h+='<span class="fl">Why</span><input class="inp" id="edWhy" value="'+H(e.why||"")+'">';
  h+='<span class="fl">Date of change</span><input type="date" class="inp" id="edDate" value="'+H(e.changeDate||"")+'"><span class="fl">Your note for the audit trail (optional)</span><input class="inp" id="edNote" placeholder="e.g. Fixed a typo — 60.0 not 600">';
  return h+'<div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" data-act="edGo" data-id="'+e.id+'">Save</button></div>';
}
function histForm(e){ var L=D.db.audit.filter(function(a){ return a.entryId===e.id; }); return '<h3>History</h3><div class="hint">'+H(D.entryTitle(e))+'</div>'+auditList(L)+'<button class="btn primary w" style="margin-top:12px" data-act="closeModal">Close</button>'; }
function staleForm(list){
  return '<h3>⚠️ The job changed</h3><div class="hint">These were sent before the job changed. Accepting overwrites what the job says now.</div>'+list.map(function(e){ var st=D.stale(e); return '<div class="ecard pending"><div class="et">'+H(D.entryTitle(e))+'</div><div class="hint">'+H(uname(e.by))+' saw <b>'+H(D.entryOldText(e)||"blank")+'</b> and changed it to <b>'+H(D.entryNewText(e))+'</b>. The job now says <b>'+H(st? st.now : "")+'</b>.</div></div>'; }).join("")
    +'<div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-act="closeModal">Leave for later</button><button class="btn good" data-act="staleGo">Accept anyway</button></div>';
}
function confirmForm(title, body, act, label, danger){ return '<h3>'+H(title)+'</h3><div class="hint">'+body+'</div><div class="btnrow" style="margin-top:14px"><button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn '+(danger? "danger" : "primary")+'" data-act="'+act+'">'+H(label)+'</button></div>'; }

/* ---------- actions ---------- */
function E(t){ return D.entry(t.getAttribute("data-id")) || D.myOutbox().filter(function(x){ return x.id===t.getAttribute("data-id"); })[0]; }
function shownPending(){ if(S.route.v==="job") return D.pending(S.route.jobId);
  var f=S.filt; return D.db.entries.filter(function(e){ return e.status==="pending" && (!f.job || e.jobId===f.job) && (!f.by || e.by===f.by) && (!f.kind || kindOf(e)===f.kind); }); }
function acceptMany(list){ var stale=[], n=0; list.forEach(function(e){ var r=D.accept(e); if(r.ok) n++; else if(r.stale) stale.push(e); });
  render(); if(stale.length){ S.staleList=stale.map(function(e){ return e.id; }); openModal(staleForm(stale)); } if(n) toast("Accepted "+n+(stale.length? " · "+stale.length+" need a look" : "")); }
function saveRow(el){ var j=job(), key=el.getAttribute("data-k"), pv=D.clone(D.draftVal(j, key)), v=readRow(el, j, key, D.draftVal(j, key)); D.draftSet(j.id, key, v); var d=D.draft(j.id);
  if(d && d.read[key]){ var rd=d.read[key];
    if(rd.ax){ var o=(pv&&pv.v)||{}, nv=(v&&v.v)||{}; Object.keys(rd.ax).forEach(function(a){ var was=a==="t"? (pv&&pv.t)||"" : o[a]||"", now=a==="t"? (v&&v.t)||"" : nv[a]||""; if(was!==now){ delete rd.ax[a]; if(rd.ok) delete rd.ok[a]; } }); if(!axVals(rd).length) delete d.read[key]; }
    else if(!(D.msP(key.slice(3))||{}).smart || !needsCheck(rd)) delete d.read[key]; } D.presenceSet(j.id, "editing"); refreshRow(el, j, key); }
var A={
  viewAs:function(t){ viewAs(t.getAttribute("data-u")); },
  signal:function(){ D.db.ui.online=!D.online(); D.save(); var n=D.online()? D.flushOutbox() : 0; render(); toast(D.online()? "Signal back"+(n? " — sent "+n+" waiting entr"+(n>1?"ies":"y") : "") : "No signal (pretend). What you log waits in your outbox.", 3500); },
  reset:function(){ openModal(confirmForm("Start the demo over?", "Puts back the made-up jobs and entries and clears everything you did in the demo. Your real jobs aren’t touched — the demo never sees them.", "resetGo", "Start over", true)); },
  resetGo:function(){ closeModal(function(){ busy(true, "Resetting…", "", 50); D.clearAll().then(function(){ D.db=null; return D.load(); }).then(function(){ busy(false); S.warned={}; S.nj=null; S.q=""; S.open={}; go({v:"home"}, true); toast("Demo reset"); }); }); },
  go:function(t){ var v=t.getAttribute("data-v"); go({v:v}); },
  back:function(){ if(S.depth>0) history.back(); else { var r={v:D.isOwner()? "jobs" : "home"}; leaving(r); S.route=r; history.replaceState({r:r, d:0}, ""); render(); restoreJobs(); } },
  newJob:function(){ S.nj=null; go({v:"new"}); },
  openJob:function(t){ var id=t.getAttribute("data-id"), tab=t.getAttribute("data-t"); closeModal(function(){ go({v:"job", jobId:id, tab:tab||(D.isOwner()? "overview" : "feed")}); }); },
  tab:function(t){ var r={v:"job", jobId:S.route.jobId, tab:t.getAttribute("data-t")}; S.route=r; history.replaceState({r:r, d:S.depth}, ""); render(); },
  closeModal:function(){ closeModal(); },
  warnBack:function(){ closeModal(function(){ go({v:D.isOwner()? "jobs" : "home"}); }); },
  addSheet:function(){ addSheet(); },
  addPick:function(t){ var k=t.getAttribute("data-k"); closeModal(function(){
    if(k==="settings" || k==="robot"){ A.tab({getAttribute:function(){ return k; }}); }
    else if(k==="scan"){ A.tab({getAttribute:function(){ return "settings"; }}); A.scan(); }
    else if(k==="photo"){ A.tab({getAttribute:function(){ return "photos"; }}); }
    else if(k==="note"){ A.tab({getAttribute:function(){ return "notes"; }}); setTimeout(function(){ var n=$("#noteText"); if(n) n.focus(); }, 50); }
    else if(k==="file"){ S.fileJob=job().id; $("#fFile").value=""; $("#fFile").click(); } }); },
  sec:function(t){ var id=t.getAttribute("data-s"), el=t.closest(".ms-sec"); S.open[id]=!el.classList.contains("open"); render(); var n=$('[data-sec="'+id+'"]')||$('[data-s="'+id+'"]'); },
  x4:function(t){ var row=t.closest(".ms-row"), key=row.getAttribute("data-k"); S.x4[key]=1; t.remove(); var info=row.querySelector(".info"); var x=document.createElement("div"); x.className="ms-x"; x.innerHTML='<span>4th value</span><input type="text" inputmode="decimal" autocomplete="off" class="msv" data-i="x" value="">'; row.insertBefore(x, info); x.querySelector("input").focus(); },
  same:function(t){ var row=t.closest(".ms-row"); row.classList.toggle("same"); t.classList.toggle("on"); if(row.closest("#main")) saveRow(row); },
  hasRobot:function(t){ var j=job(); D.draftSet(j.id, "job:hasRobot", t.getAttribute("data-on")==="1"); D.presenceSet(j.id, "editing"); render(); },
  xAdd:function(){ var d=D.draftEnsure(job().id); d.extras.push({name:"", value:"", unit:""}); D.save(); render(); var L=$$(".xrow input[data-f=name]"); if(L.length) L[L.length-1].focus(); },
  xDel:function(t){ var d=D.draftEnsure(job().id); d.extras.splice(+t.getAttribute("data-i"), 1); D.save(); render(); },
  scanFiles:function(){ S.scanJob=job().id; var f=$("#fScanDocs"); f.value=""; f.click(); },
  scan:function(){ S.scanJob=job().id; var j=job(), robot=S.route.tab==="robot", T=window.TJLProScan;
    if(!T){ var f=$("#fScan"); f.value=""; f.click(); return; }   // guided scan didn't load: the plain picker still works
    T.open({ defaultType: robot? "pendant" : (j && j.machineType==="Yizumi"? "yizumi" : "tmc"), context: j? (j.toolNumber||"")+" · "+(j.machineType||"")+" "+(j.machineNumber||"") : "",
      onDone:function(files, type){ runScan(files, type); } }); },
  discard:function(){ var j=job(); openModal(confirmForm("Discard your draft?", "Throws away the "+D.draftCount(j)+" unsent change(s) on this phone for "+H(j.toolNumber)+". Nothing was sent, so Allen won’t see them.", "discardGo", "Discard", true)); },
  discardGo:function(){ var j=job(); D.draftClear(j.id); closeModal(function(){ render(); toast("Draft discarded"); }); },
  lookOk:function(t){ var j=job(), d=D.draft(j.id), xi=t.getAttribute("data-xi"); if(!d) return;
    if(xi!=null){ var x=(d.extras||[])[+xi]; if(x && x.rd) x.rd.ok=true; }
    else { var key=t.getAttribute("data-key"), rd=d.read[key]; if(!rd) return; if(rd.ax){ rd.ok=rd.ok||{}; axVals(rd).forEach(function(a){ if(rd.ax[a]<0.6) rd.ok[a]=true; }); } else rd.ok=true; }
    D.save(); D.presenceSet(j.id, "editing");
    if(S.modal && $("#logWhy")){ var why=$("#logWhy").value, dt=$("#logDate").value; A.logIt(); if($("#logWhy")){ $("#logWhy").value=why; if(dt) $("#logDate").value=dt; } render(); return; }
    render(); },
  logRemove:function(t){ var j=job(), d=D.draft(j.id), key=t.getAttribute("data-key"), xi=t.getAttribute("data-xi"); if(!d || !$("#logWhy")) return;
    var why=$("#logWhy").value, dt=$("#logDate").value;
    if(xi!=null){
      var i=+xi; if(!d.extras[i]) return;
      d.extras.splice(i,1); d.at=Date.now(); D.save();
    }else if(key){ D.draftClear(j.id,[key]); }
    if(!D.draftCount(j)){ closeModal(function(){ render(); toast("No changes to send"); }); return; }
    A.logIt(); $("#logWhy").value=why; $("#logDate").value=dt; render(); toast("Removed this change from your draft"); },
  logIt:function(){ var j=job(), ch=D.draftChanges(j), un=unresolved(j), d=D.draft(j.id), extraIndexes=[];
    ((d && d.extras)||[]).forEach(function(x,i){ if(String(x.name||"").trim() && String(x.value||"").trim()) extraIndexes.push(i); });
    openModal((un.length? '<div class="banner warn" style="border-color:#e07a1f"><span class="bi">🟠</span><div><b>Check '+un.length+' value'+(un.length>1?"s":"")+' against the screen first.</b> The reader wasn’t sure about these. Tap <b>Looks right ✓</b> once you’ve compared with the screen, or go Back and type the right value over it. You can’t send until all are checked.</div></div><div class="card" style="margin-top:6px"><div class="card-bd">'+un.map(function(u){ return '<div class="kv" style="align-items:center;gap:6px"><span class="l">'+H(u.label)+'</span><span class="v"><span style="color:#b85c00;font-weight:700">'+H(u.text||"blank")+'</span>'+(u.why? '<br><span class="faint">'+H(u.why)+'</span>' : "")+'<br>'+okBtn(u.key||"", u.xi)+'</span></div>'; }).join("")+'</div></div>' : "")+'<h3>Review '+ch.length+' change'+(ch.length>1?"s":"")+'</h3><div class="card" style="margin-top:4px"><div class="card-bd">'+ch.map(function(c){ var lbl=c.key.indexOf("rbx:")===0? "Robot parameter “"+c.extra.name+"”" : D.keyLabel(j, c.key), o=c.key.indexOf("rbx:")===0? "new" : D.keyText(j, c.key, c.old), n=c.key.indexOf("rbx:")===0? c.extra.value+" "+(c.extra.unit||"") : D.keyText(j, c.key, c["new"]);
      return '<div class="kv"><span class="l">'+H(lbl)+'</span><span class="v"><span style="color:var(--danger);text-decoration:line-through">'+H(o||"blank")+'</span> → <span style="color:var(--good)">'+H(n||"blank")+'</span><br><button class="btn dsoft sm" data-act="logRemove" '+(c.extra? 'data-xi="'+extraIndexes.shift()+'"' : 'data-key="'+H(c.key)+'"')+' aria-label="Remove '+H(lbl)+'">Remove</button></span></div>'; }).join("")+'</div></div>'
      +'<span class="fl">Why? *</span><textarea class="inp" id="logWhy" placeholder="e.g. Sink mark on cavity 4"></textarea><span class="fl">Date of the change</span><input type="date" class="inp" id="logDate" value="'+D.today()+'">'
      +(D.online()? "" : '<div class="banner warn"><span class="bi">🚫</span><div>No signal. These wait in your outbox and send themselves when the signal is back.</div></div>')
      +'<div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-act="closeModal">Back</button><button class="btn primary" data-act="logGo"'+(un.length? ' disabled' : '')+'>'+(un.length? "Check the orange values first" : D.online()? "Send to Allen" : "Save to outbox")+'</button></div>'); },
  logGo:function(){ if(!D.draftCount(job())){ closeModal(); return; } if(unresolved(job()).length){ A.logIt(); toast("Check the orange values first."); return; } var why=$("#logWhy").value.trim(), dt=$("#logDate").value||D.today(); if(!why){ $("#logWhy").focus(); toast("Say why — Allen needs the reason."); return; }
    var j=job(), on=D.online(), n=D.logDraft(j, why, dt); D.presenceSet(j.id, "viewing");
    closeModal(function(){ var r={v:"job", jobId:j.id, tab:"feed"}; S.route=r; history.replaceState({r:r, d:S.depth}, ""); render(); toast(on? "Sent "+n+" change"+(n>1?"s":"")+" to Allen" : "Saved "+n+" to your outbox"); }); },
  catAdd:function(){ openModal(catForm()); setTimeout(function(){ var x=$("#catName"); if(x) x.focus(); }, 60); },
  catAddGo:function(){ var j=job(), x=$("#catName"), r=D.addCat(j.id, x? x.value : "");
    if(!r.ok){ if(x) x.focus(); toast(r.why==="dup"? "“"+r.cat.label+"” is already on this job" : r.why==="max"? "That’s the most categories one job can have" : "Type a name for the category"); return; }
    closeModal(function(){ render(); toast("Added “"+r.cat.label+"” to this job"); }); },
  photoCat:function(t){ clearPhotoDraft(); S.ph={jobId:job().id, cat:t.getAttribute("data-c"), date:D.today(), files:[]}; openModal(photoForm()); },
  phTake:function(){ var f=$("#fPhotoCam"); f.value=""; f.click(); },
  phPick:function(){ var f=$("#fPhoto"); f.value=""; f.click(); },
  phPreview:function(t){ var p=S.ph, i=+t.getAttribute("data-i"); if(!p || p.saving || !p.files[i] || p.preview!=null) return;
    keepPhotoFields(p); p.preview=i; history.pushState({m:1,photoPreview:true,r:S.route,d:S.depth},"");
    openModal(photoDraftPreview(p,i),"full"); },
  phBack:function(){ if(S.ph && S.ph.preview!=null && !S.ph.previewClosing){ S.ph.previewClosing=true; history.back(); } },
  phRemove:function(t){ var p=S.ph, i=+t.getAttribute("data-i"); if(!p || p.saving || !p.files[i]) return;
    if(p.previewClosing) return;
    keepPhotoFields(p); releasePhotoItem(p.files.splice(i,1)[0]);
    if(p.preview!=null) A.phBack(); else showPhotoReview(p,i);
    toast("Removed from this submission only"); },
  phReplace:function(t){ var p=S.ph, i=+t.getAttribute("data-i"); if(!p || p.saving || !p.files[i]) return;
    keepPhotoFields(p); p.replaceItem=p.files[i]; var f=$("#fPhotoReplace"); f.value=""; f.click(); },
  phPost:function(){ var p=S.ph; if(!p || p.saving || p.preview!=null || !p.files.length) return;
    keepPhotoFields(p);
    p.files.forEach(function(x){ x.caption=x.caption.trim(); x.catLabel=x.catLabel.trim(); });
    if(p.cat==="other"){
      var missing=p.files.findIndex(function(x){ return !x.catLabel; });
      if(missing>=0){ $("#phOther"+missing).focus(); toast("Name the group for photo "+(missing+1)); return; }
    }
    if(p.files.length===1 && !p.wasBatch && !p.files[0].caption){ $("#phCap0").focus(); toast("Add a caption — what does the photo show?"); return; }
    savePhotos(p);
  },
  owRetry:function(){ D.owFail={}; D.owFailAt=0; render(); },
  viewOwnerPhoto:function(t){ var jid=t.getAttribute("data-j"), pid=t.getAttribute("data-p"), j=D.job(jid), p=j && (j.ownerPhotos||[]).filter(function(x){ return x.id===pid; })[0]; if(!p) return;
    openModal('<div class="viewer"><div class="vt"><button data-act="closeModal">✕ Close</button></div><div class="vi"><img data-blob="ow:f:'+H(jid)+':'+H(pid)+':'+H(j.media[pid]||"")+'" alt="'+H(p.label)+'"></div><div class="vc"><b>'+H(p.label)+'</b> · '+H(j.toolNumber)+'<div style="font-size:12.5px;color:#9fb0c0;margin-top:6px">Allen’s job photo</div></div></div>', "full"); },
  viewPhoto:function(t){ var e=E(t); if(!e || !e.blob) return; openModal(viewer(e), "full"); },
  openFile:function(t){ var e=E(t); D.blobUrl(e.blob).then(function(u){ if(u) window.open(u, "_blank"); }); },
  chipTog:function(t){ t.classList.toggle("on"); },
  postNote:function(){ var tx=$("#noteText").value.trim(); if(!tx){ $("#noteText").focus(); return; }
    var note={jobId:job().id,kind:"note",text:tx,about:$$("#noteAbout button.on").map(function(b){ return b.getAttribute("data-v"); }),changeDate:$("#noteDate").value||D.today()};
    if(D.isOwner()){ D.accept(D.post(note),true); render(); toast("Note added"); return; }
    S.noteReview=note;
    openModal('<h3>Review note</h3><p class="hint">'+H(D.fmtDay(note.changeDate))+(note.about.length? ' · '+H(note.about.join(", ")) : '')+'</p><div style="white-space:pre-wrap;overflow-wrap:anywhere">'+H(note.text)+'</div>'
      +'<div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-act="closeModal">Back to edit</button><button class="btn dsoft" data-act="noteDiscard">Discard note</button><button class="btn primary" data-act="noteSend">Send to Allen</button></div>'); },
  noteDiscard:function(){ if(!S.noteReview) return; S.noteReview=null; closeModal(function(){ render(); toast("Note discarded"); }); },
  noteSend:function(){ var n=S.noteReview; if(!n || !job() || job().id!==n.jobId) return; S.noteReview=null; D.post(n);
    closeModal(function(){ render(); toast(D.online()? "Note sent to Allen" : "Note saved to your outbox"); }); },
  accept:function(t){ var e=E(t), r=D.accept(e); if(r.stale){ S.staleList=[e.id]; openModal(staleForm([e])); return; }
    var go2=function(){ render(); toast("Accepted"+(r.run? " · Settings log Run "+r.run.n+(r.run.crew? " (From crew)" : "") : "")); }; if(S.modal) closeModal(go2); else go2(); },
  staleGo:function(){ var L=(S.staleList||[]).map(D.entry).filter(Boolean); L.forEach(function(e){ D.accept(e, true); }); S.staleList=null; closeModal(function(){ render(); toast("Accepted "+L.length); }); },
  acceptAll:function(){ acceptMany(shownPending()); },
  reject:function(t){ openModal(rejectForm(E(t))); },
  rjChip:function(t){ var x=$("#rjText"); x.value=t.textContent; $$("#rjChips button").forEach(function(b){ b.classList.toggle("on", b===t); }); },
  rejGo:function(t){ var e=E(t); D.reject(e, $("#rjText").value.trim()); closeModal(function(){ render(); toast("Rejected — "+uname(e.by)+" will see your reason"); }); },
  withdraw:function(t){ var e=E(t); D.withdraw(e); render(); toast("Withdrawn"); },
  entryHist:function(t){ openModal(histForm(E(t))); },
  edit:function(t){ var e=E(t); S.ed={id:e.id, blob:null}; openModal(editForm(e)); },
  edReplace:function(){ var f=$("#fPhotoReplace"); f.value=""; f.click(); },
  edDel:function(t){ var e=E(t); openModal('<h3>Delete this photo?</h3><div class="hint">“'+H(e.caption)+'” from '+H(uname(e.by))+'. It’s removed from the job; the audit trail keeps a record that it existed and who deleted it.</div><span class="fl">Reason (optional)</span><input class="inp" id="delWhy" placeholder="e.g. Blurry, retaken"><div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn danger" data-act="delGo" data-id="'+e.id+'">Delete</button></div>'); },
  delGo:function(t){ var e=E(t); D.removePhoto(e, $("#delWhy").value.trim()); closeModal(function(){ render(); toast("Photo deleted · logged"); }); },
  edGo:function(t){ var e=E(t), j=D.job(e.jobId), patch={}, v=function(id){ var x=$("#"+id); return x? x.value : null; };
    if(e.kind==="value" || e.kind==="robot"){ var row=$("#edRow [data-k]"); patch["new"]=readRow(row, j, D.entryKey(e), e["new"]); }
    if(e.kind==="robotExtra"){ patch.name=v("edName").trim()||e.name; patch.value=v("edValue").trim(); patch.unit=v("edUnit").trim(); }
    if(e.kind==="note") patch.text=v("edText");
    if(e.kind==="photo"){ patch.cat=v("edCat"); patch.catLabel=patch.cat==="other"? (v("edOther")||"").trim() : (D.isCustomCat(patch.cat)? D.catLabel({cat:patch.cat, jobId:e.jobId}) : ""); patch.caption=v("edCap").trim(); if(S.ed && S.ed.blob) patch.blob=S.ed.blob; }
    if(e.kind==="file") patch.caption=v("edCap").trim();
    if(v("edWhy")!=null) patch.why=v("edWhy").trim(); patch.changeDate=v("edDate")||e.changeDate;
    var oldBlob=e.blob, ch=D.edit(e, patch, (v("edNote")||"").trim()); if(ch && patch.blob && oldBlob && oldBlob!==patch.blob) D.blobDel(oldBlob);
    S.ed=null; closeModal(function(){ render(); toast(ch? "Saved · written to the audit trail" : "No changes"); }); },
  sendAllen:function(t){ var id=t.getAttribute("data-id"); sendToAllen(id? [D.job(id)] : D.db.jobs.filter(function(j){ return j.status!=="new" && j.status!=="rejected"; })); },
  acceptJob:function(t){ var j=D.job(t.getAttribute("data-id")); D.acceptJob(j); render(); toast(j.toolNumber+" added to your jobs"); },
  rejectJob:function(t){ var j=D.job(t.getAttribute("data-id")), dc=D.dupCheck(j, j.id); openModal('<h3>Reject job '+H(j.toolNumber)+'?</h3><div class="qchips" id="rjChips">'+(dc.matches.length? ['Duplicate of '+dc.matches[0].job.toolNumber] : []).concat(["Not our job","Wrong tooling number"]).map(function(x){ return '<button data-act="rjChip">'+H(x)+'</button>'; }).join("")+'</div><span class="fl">Reason</span><textarea class="inp" id="rjText"></textarea><div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn danger" data-act="rjJobGo" data-id="'+j.id+'">Reject job</button></div>'); },
  rjJobGo:function(t){ var j=D.job(t.getAttribute("data-id")); D.rejectJob(j, $("#rjText").value.trim()); closeModal(function(){ render(); toast("Job rejected"); }); },
  stat:function(t){ S.filt.status=t.getAttribute("data-s"); render(); },
  pdfOpt:function(t){ var k=t.getAttribute("data-k"); S.pdf[k]=!S.pdf[k]; render(); },
  pdfShare:function(){ pdfDo("share"); }, pdfPrint:function(){ pdfDo("print"); }, pdfSave:function(){ pdfDo("save"); },
  sugDel:function(t){ var f=t.getAttribute("data-f"), val=t.getAttribute("data-v"), L=D.db.sug.hidden[f]||(D.db.sug.hidden[f]=[]); if(L.indexOf(val)<0) L.push(val); D.db.sug.add[f]=(D.db.sug.add[f]||[]).filter(function(x){ return x!==val; }); D.audit("allen", "", "", "list", "Removed “"+val+"” from the "+D.SUG_FIELDS[f]+" list"); D.save(); render(); },
  sugBack:function(t){ var f=t.getAttribute("data-f"), val=t.getAttribute("data-v"); D.db.sug.hidden[f]=(D.db.sug.hidden[f]||[]).filter(function(x){ return x!==val; }); D.save(); render(); },
  sugAdd:function(t){ var f=t.getAttribute("data-f"), x=$("#sug-"+f), val=x.value.trim(); if(!val) return; (D.db.sug.add[f]||(D.db.sug.add[f]=[])).push(val); D.db.sug.hidden[f]=(D.db.sug.hidden[f]||[]).filter(function(y){ return y.toLowerCase()!==val.toLowerCase(); }); D.audit("allen", "", "", "list", "Added “"+val+"” to the "+D.SUG_FIELDS[f]+" list"); D.save(); render(); toast("Added"); },
  auMode:function(t){ S.signup=t.getAttribute("data-m")==="1"; D.auth.msg=""; render(); },
  auSignIn:function(){ var em=$("#auEmail").value, pw=$("#auPw").value; if(!em || !pw){ D.auth.msg="Type your email and password."; render(); return; } D.auth.email=em.trim(); D.auth.msg=""; busy(true, "Signing in…");
    D.signIn(em, pw).then(function(){ busy(false); }).catch(function(e){ busy(false); D.auth.msg=D.errText(e); render(); }); },
  auCreate:function(){ var nm=$("#auName").value.trim(), em=$("#auEmail").value, pw=$("#auPw").value; if(!nm || !em || !pw){ D.auth.msg="Fill in your name, email and a password."; render(); return; } D.auth.email=em.trim(); D.auth.msg=""; busy(true, "Creating your account…");
    D.createAccount(nm, em, pw).then(function(){ busy(false); }).catch(function(e){ busy(false); D.auth.msg=D.errText(e); render(); }); },
  auReset:function(){ var em=$("#auEmail").value.trim(); if(!em){ D.auth.msg="Type your email first, then tap Forgot password."; render(); return; } D.auth.email=em;
    D.resetPw(em).then(function(){ D.auth.msg=""; toast("Check your email for a link to set a new password.", 5000); render(); }).catch(function(e){ D.auth.msg=D.errText(e); render(); }); },
  saveRetry:function(){ D.saveNow().then(function(){ toast("Saved on this phone ✓"); render(); }, function(){ toast("Still couldn’t save. Free some space on the phone."); }); },   // v2.10.1
  auOut:function(){ D.signOut().then(function(){ S.route={v:"home"}; render(); }); },
  auRetry:function(){ location.reload(); },
  setMt:function(t){ D.setMachineType(S.route.jobId, t.getAttribute("data-t")); render(); },
  flush:function(){ D.syncNow().then(function(){ render(); toast(D.waiting().length? "Still waiting — "+(D.sync.err||"no signal") : "Sent to Allen ✓"); }); },
  njType:function(t){ S.nj.machineType=t.getAttribute("data-t"); $$('[data-act="njType"]').forEach(function(b){ b.classList.toggle("on", b===t); }); },
  njRobot:function(t){ S.nj.hasRobot=t.getAttribute("data-on")==="1"; $$('[data-act="njRobot"]').forEach(function(b){ b.classList.toggle("on", b===t); }); },
  njCreate:function(){ var f=S.nj, dc=D.dupCheck(f); if(dc.block) return;
    if(dc.matches.length) return openModal('<h3>⚠️ Is this one of these jobs?</h3><div class="hint">Possible matches for '+H(f.toolNumber)+' · '+H(f.partName)+':</div>'+dc.matches.map(function(m){ return '<div class="ecard"><div class="et">'+H(m.job.toolNumber)+' · '+H(m.job.partName)+'</div><div class="hint">'+H(m.job.partNumbers.join(", "))+' · '+H(m.job.customer)+' · machine '+H(m.job.machineNumber)+'</div><div class="hint" style="color:#8a4200">'+H(m.why.join(" · "))+'</div><div class="eacts"><button class="btn primary sm" data-act="openJob" data-id="'+m.job.id+'">Open existing job</button></div></div>'; }).join("")
      +'<div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-act="closeModal">Back</button><button class="btn dsoft" data-act="njAnyway">Create anyway</button></div><div class="hint" style="margin-top:6px">“Create anyway” tells Allen you saw these matches.</div>');
    makeJob(false); },
  njAnyway:function(){ closeModal(function(){ makeJob(true); }); },
  busyHide:function(){ busy(false); }
};
function makeJob(overrode){ var f=S.nj, j=D.createJob({toolNumber:f.toolNumber, partName:f.partName, partNumber:f.partNumber, customer:f.customer, machineNumber:f.machineNumber, machineType:f.machineType, hasRobot:f.hasRobot, overrode:overrode});
  S.nj=null; go({v:"job", jobId:j.id, tab:D.isOwner()? "overview" : "settings"}, true); toast(D.isOwner()? "Job started" : "Job started — Allen will see it in his inbox"); }

document.addEventListener("click", function(ev){ var t=ev.target.closest("[data-act]"); if(!t) return; var f=A[t.getAttribute("data-act")]; if(!f) return; ev.preventDefault(); try{ f(t, ev); }catch(e){ console.error(e); toast("Something went wrong: "+e.message, 4000); } });
document.addEventListener("input", function(ev){ var t=ev.target, k=t.getAttribute("data-in");
  if(k==="q"){ S.q=t.value; $("#jobList").innerHTML=jobCards(); hydrate($("#jobList")); return; }
  if(k==="filt"){ S.filt[t.getAttribute("data-k")]=t.value; render(); return; }
  if(k==="audit"){ S.audit[t.getAttribute("data-k")]=t.value; render(); return; }
  if(k==="nj"){ S.nj[t.getAttribute("data-k")]=t.value; dupLive(); return; }
  if(k==="phCat"){ S.ph.cat=t.value; $$(".phOtherBox").forEach(function(x){ x.hidden=t.value!=="other"; }); return; }
  if(k==="edCat"){ $("#edOtherBox").hidden=t.value!=="other"; return; }
  if(t.hasAttribute("data-x")){ var d=D.draftEnsure(job().id), x=d.extras[+t.getAttribute("data-x")]; if(x){ x[t.getAttribute("data-f")]=t.value; if(x.rd){ delete x.rd; var xr=t.closest(".xrow"); if(xr){ xr.classList.remove("rdx", "lo"); var w=xr.nextElementSibling; if(w && w.classList.contains("xwarn")) w.remove(); } } d.at=Date.now(); D.save(); D.presenceSet(job().id, "editing"); var ab=$("#actbar"); if(ab) ab.outerHTML=actBar(job()); } return; }
  var row=t.closest("[data-k]"); if(row && row.closest("#main") && S.route.v==="job" && !D.isOwner()) saveRow(row);
});
$("#fScanDocs").addEventListener("change", function(){ var L=Array.prototype.slice.call(this.files||[]); if(L.length) runScan(L); });
$("#fScan").addEventListener("change", function(){ var L=Array.prototype.slice.call(this.files||[]); if(L.length) runScan(L); });
function releasePhotoItem(item){ if(item.url){ URL.revokeObjectURL(item.url); item.url=null; } }
function clearPhotoDraft(){
  if(S.ph) S.ph.files.forEach(releasePhotoItem);
  S.ph=null;
}
function gotPhotos(input){
  var files=Array.from(input.files||[]), p=S.ph;
  input.value="";
  if(!p || !S.modal || !files.length || p.saving) return;
  keepPhotoFields(p);
  var start=p.files.length;
  p.files=p.files.concat(files.map(function(f){ return {file:f, url:URL.createObjectURL(f), caption:"", catLabel:""}; }));
  p.wasBatch=p.wasBatch || p.files.length>1;
  if(start) showPhotoReview(p,start); else openModal(photoForm());
}
async function savePhotos(p){
  var files=p.files.slice(), failed=[], groups=new Set(), n=0, savedLocally=true, uid=D.db.ui.user, cat=p.cat, date=p.date;
  var customLabel=D.isCustomCat(cat)? D.catLabel({cat:cat, jobId:p.jobId}) : "";
  p.saving=true; $('[data-act="phPost"]').disabled=true;
  for(var i=0;i<files.length;i++){
    if(S.ph!==p || !D.db || D.db.ui.user!==uid || D.auth.state!=="in") break;
    busy(true, "Saving photos…", (i+1)+" of "+files.length, 100*i/files.length);
    var id=D.uid("b"), item=files[i], catLabel=cat==="other"? item.catLabel : customLabel;
    try{
      var blob=await resizeImg(item.file);
      if(S.ph!==p || !D.db || D.db.ui.user!==uid || D.auth.state!=="in") break;
      await D.blobPut(id, blob);
      if(S.ph!==p || !D.db || D.db.ui.user!==uid || D.auth.state!=="in"){ await D.blobDel(id).catch(function(){}); break; }
      var o=D.post({jobId:p.jobId, kind:"photo", blob:id, cat:cat, catLabel:catLabel, caption:item.caption, changeDate:date});
      n++; releasePhotoItem(item);
      if(cat==="other") groups.add(catLabel);
      if(D.isOwner()) D.accept(o, true);
    }catch(e){ failed.push(item); console.warn("Could not save a crew photo", e); }
  }
  if(n && D.db && D.db.ui.user===uid){
    groups.forEach(function(g){ D.rememberTyped("photoOther",g); });
    await D.saveNow().catch(function(e){ savedLocally=false; console.warn("Crew outbox save failed",e); });
  }
  busy(false); p.saving=false;
  var status=!savedLocally? "Couldn’t confirm the local save. Keep Crew Log open and check the outbox." : n===1? "1 photo saved" : n+" photos saved";
  if(S.ph!==p || !S.modal){ if(n) toast(status); return; }
  if(failed.length){
    p.files=failed;
    openModal(photoForm());
    toast((n? status+". " : "")+failed.length+" couldn’t be added. Retry or choose another photo.",6000);
    return;
  }
  clearPhotoDraft(); closeModal(function(){ render(); toast(status+(!savedLocally || D.isOwner()? "" : " to your outbox")); });
}
$("#fPhotoCam").addEventListener("change",function(){ gotPhotos(this); });
$("#fPhoto").addEventListener("change",function(){ gotPhotos(this); });
$("#fPhotoReplace").addEventListener("change",function(){
  var file=this.files && this.files[0], p=S.ph, ed=S.ed;
  this.value="";
  if(p && $("#phCat") && p.replaceItem){
    if(!file || p.saving) return;
    var i=p.files.indexOf(p.replaceItem); p.replaceItem=null;
    if(i<0) return;
    keepPhotoFields(p);
    var item=p.files[i], url=URL.createObjectURL(file);
    releasePhotoItem(item); item.file=file; item.url=url; item.caption="";
    showPhotoReview(p,i); toast("Photo replaced. Check its caption before sending.");
    return;
  }
  if(!file || !ed || !$("#edImg")) return;
  busy(true,"Getting the photo ready…","",50);
  resizeImg(file).then(async function(b){
    if(S.ed!==ed || !$("#edImg")) return;
    var id=D.uid("b"); await D.blobPut(id,b);
    if(S.ed!==ed || !$("#edImg")){ await D.blobDel(id); return; }
    if(ed.blob) D.blobDel(ed.blob);
    ed.blob=id;
    var u=await D.blobUrl(id), im=$("#edImg"); if(im && S.ed===ed){ im.src=u; toast("New photo ready — tap Save"); }
  }).catch(function(e){ toast(e.message,4000); }).finally(function(){ busy(false); });
});
$("#fFile").addEventListener("change", function(){ var f=this.files && this.files[0]; if(!f) return; if(f.size>15*1048576){ toast("That file is over 15 MB"); return; }
  S.file=f; openModal('<h3>📎 '+H(f.name)+'</h3><div class="hint">'+H(fmtSize(f.size))+'</div><span class="fl">What is it? *</span><textarea class="inp" id="fCap" placeholder="e.g. Mold drawing from the customer"></textarea><div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" data-act="fileGo">'+(D.isOwner()? "Add file" : "Send to Allen")+'</button></div>'); });
A.fileGo=function(){ var f=S.file, cap=$("#fCap").value.trim(); if(!cap){ $("#fCap").focus(); return; } var id=D.uid("b");
  D.blobPut(id, f).then(function(){ var o=D.post({jobId:S.fileJob||job().id, kind:"file", name:f.name, size:f.size, mime:f.type, caption:cap, blob:id}); if(D.isOwner()) D.accept(o, true); S.file=null; closeModal(function(){ render(); toast("File "+(D.isOwner()? "added" : D.online()? "sent to Allen" : "saved to your outbox")); }); }); };

/* ---------- start ---------- */
// live data never re-draws a screen you are typing on or a sheet that is open; it catches up as soon as you are done
D.onChange=function(){ if(D.auth.state==="in" && D.db){ var a=document.activeElement; if(S.modal || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))){ S.dirty=true; demoBarSafe(); return; } } routeFromHash(); render(); };
function demoBarSafe(){ try{ if(D.db && !$("#demoBar").hidden) demoBar(); }catch(e){} }
document.addEventListener("focusout", function(){ setTimeout(function(){ var a=document.activeElement; if(S.dirty && !S.modal && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) render(); }, 150); });
var startHash=location.hash;
function routeFromHash(){ if(!startHash || !D.db || D.auth.state!=="in") return; if(startHash==="#new"){ startHash=""; S.nj=null; S.route={v:"new"}; history.replaceState({r:S.route, d:S.depth}, "", location.pathname+location.search); return; } var m=/job=([^&]+)/.exec(startHash); if(!m) { startHash=""; return; } var id=decodeURIComponent(m[1]); if(!D.job(id)) return; startHash="";
  S.route={v:"job", jobId:id, tab:"settings"}; history.replaceState({r:S.route, d:S.depth}, ""); }
D.load().then(function(){
  if(D.db){ var u=D.db.ui.user, r=(D.db.ui.routes||{})[u]||{v:"home"}; if(r.v==="job" && !D.job(r.jobId)) r={v:"home"}; if(r.v==="new") r={v:"home"}; S.route=r; history.replaceState({r:r, d:S.depth}, ""); }
  routeFromHash(); render();
}).catch(function(e){ $("#boot").innerHTML='<b>Couldn’t start the crew log</b>'+H(e && e.message || e)+'<br><button class="btn primary" style="margin-top:12px" onclick="location.reload()">Try again</button>'; console.error(e); });
if("serviceWorker" in navigator && location.protocol==="https:") navigator.serviceWorker.register("sw.js", {scope:"./"}).catch(function(){});
document.addEventListener("visibilitychange", function(){ if(document.visibilityState==="hidden" && D.db) D.saveNow().catch(function(){}); });
})();
