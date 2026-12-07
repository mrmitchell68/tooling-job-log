/* Crew demo — what happens when the crew logs something and when Allen accepts, rejects or edits it. */
(function(){
"use strict";
var D = window.CrewDemo, R = window.TJLReader, FORMS = window.CrewForms;
function clone(o){ return o==null? o : JSON.parse(JSON.stringify(o)); }
D.clone = clone;
D.me = function(){ return D.USERS[D.db.ui.user]; };
D.isOwner = function(){ return D.me().role==="owner"; };
D.online = function(){ return D.db.ui.online!==false; };
D.visibleJobs = function(){ return D.db.jobs.filter(function(j){ return j.status!=="removed"; }); };

/* ---------- presence: who has a job open right now ---------- */
var FRESH = 20*60000;
D.presenceSet = function(jobId, mode){ var u=D.db.ui.user, p=D.db.presence[u];
  if(p && p.jobId===jobId && (p.mode==="editing" || p.mode===mode)){ p.at=Date.now(); if(mode==="editing") p.mode="editing"; D.save(); return; }
  D.db.presence[u]={jobId:jobId, mode:mode, at:Date.now()}; D.save(); };
D.presenceClear = function(){ var u=D.db.ui.user; if(D.db.presence[u]){ delete D.db.presence[u]; D.save(); } };
D.othersIn = function(jobId){ var me=D.db.ui.user, out=[];
  Object.keys(D.db.presence).forEach(function(u){ var p=D.db.presence[u]; if(u===me || !p || p.jobId!==jobId) return; if(p.sticky || Date.now()-p.at<FRESH) out.push({user:D.USERS[u], mode:p.mode, at:p.at}); });
  return out; };

/* ---------- drafts (saved on this phone as the crew member types) ---------- */
D.draftKey = function(jobId, u){ return (u||D.db.ui.user)+"|"+jobId; };
D.draft = function(jobId, u){ return D.db.drafts[D.draftKey(jobId, u)]||null; };
D.draftEnsure = function(jobId){ var k=D.draftKey(jobId); return D.db.drafts[k]||(D.db.drafts[k]={jobId:jobId, vals:{}, read:{}, extras:[], at:Date.now()}); };
D.draftSet = function(jobId, key, v){ var d=D.draftEnsure(jobId); d.vals[key]=v; d.at=Date.now(); D.save(); };
D.draftVal = function(job, key){ var d=D.draft(job.id); if(d && d.vals.hasOwnProperty(key)) return d.vals[key]; return clone(D.official(job, key)); };
D.draftChanges = function(job, d){
  d=d||D.draft(job.id); var out=[]; if(!d) return out;
  Object.keys(d.vals).forEach(function(key){ var nv=d.vals[key], ov=D.official(job, key);
    if(D.keyText(job, key, nv)!==D.keyText(job, key, ov)) out.push({key:key, old:clone(ov), "new":clone(nv)}); });
  (d.extras||[]).forEach(function(x){ if(String(x.name||"").trim() && String(x.value||"").trim()) out.push({key:"rbx:"+x.name, extra:clone(x)}); });
  return out;
};
D.draftCount = function(job, d){ return D.draftChanges(job, d).length; };
D.draftClear = function(jobId, keys){ var d=D.draft(jobId); if(!d) return; if(!keys){ delete D.db.drafts[D.draftKey(jobId)]; }
  else { keys.forEach(function(k){ if(k.indexOf("rbx:")===0) d.extras=(d.extras||[]).filter(function(x){ return "rbx:"+x.name!==k; }); delete d.vals[k]; delete d.read[k]; }); if(!Object.keys(d.vals).length && !(d.extras||[]).length) delete D.db.drafts[D.draftKey(jobId)]; }
  D.save(); };
D.myDrafts = function(){ var u=D.db.ui.user; return Object.keys(D.db.drafts).filter(function(k){ return k.indexOf(u+"|")===0; }).map(function(k){ return D.db.drafts[k]; })
  .filter(function(d){ var j=D.job(d.jobId); return j && D.draftCount(j, d)>0; }); };

/* ---------- posting entries (offline: they wait in this phone's outbox) ---------- */
D.post = function(o){
  o.id=o.id||D.uid("e"); o.by=D.db.ui.user; o.changeDate=o.changeDate||D.today();
  if(!D.online()){ o.status="queued"; o.queuedAt=Date.now(); (D.db.outbox[o.by]||(D.db.outbox[o.by]=[])).push(o); D.save(); return o; }
  o.at=Date.now(); o.status="pending"; D.db.entries.push(o); D.audit(o.by, o.jobId, o.id, "created", "Logged "+D.entryTitle(o)); D.save(); return o;
};
D.myOutbox = function(){ return D.db.outbox[D.db.ui.user]||[]; };
D.flushOutbox = function(){ var L=D.myOutbox(), n=L.length; if(!n) return 0; D.db.outbox[D.db.ui.user]=[];
  L.forEach(function(o){ o.at=Date.now(); o.status="pending"; D.db.entries.push(o); D.audit(o.by, o.jobId, o.id, "created", "Logged "+D.entryTitle(o)+" (sent when the signal came back)"); }); D.save(); return n; };

D.logDraft = function(job, why, changeDate){
  var ch=D.draftChanges(job), batch=D.uid("b"), n=0, d=D.draft(job.id);
  ch.forEach(function(c){
    var k=c.key.split(":"), src=k[0], pid=k.slice(1).join(":"), read=d && d.read[c.key];
    var o={jobId:job.id, batch:batch, why:why, changeDate:changeDate, scanned:read? {conf:read.conf, ax:read.ax||undefined, from:read.from, checked:!!(read.ok && (read.ok===true || Object.keys(read.ok).length))} : null};
    if(src==="rbx"){ o.kind="robotExtra"; o.name=c.extra.name; o.value=c.extra.value; o.unit=c.extra.unit||""; }
    else if(src==="rb"){ o.kind="robot"; o.step=pid; o.old=c.old; o["new"]=c["new"]; }
    else if(src==="msnotes"){ o.kind="value"; o.src="msnotes"; o.pid="notes"; o.old=c.old; o["new"]=c["new"]; }
    else { o.kind="value"; o.src=src; o.pid=pid; o.old=c.old; o["new"]=c["new"]; }
    D.post(o); n++;
  });
  D.draftClear(job.id, ch.map(function(c){ return c.key; }));
  return n;
};

D.entryKey = function(e){ if(e.kind==="robot") return "rb:"+e.step; if(e.kind!=="value") return ""; return e.src==="msnotes"? "msnotes" : e.src+":"+e.pid; };
D.entryLabel = function(e){ var j=D.job(e.jobId); if(!j) return e.kind; var k=D.entryKey(e); return k? D.keyLabel(j, k) : e.kind; };
D.entryTitle = function(e){
  if(e.kind==="value" || e.kind==="robot") return D.entryLabel(e);
  if(e.kind==="robotExtra") return "Robot parameter “"+e.name+"”";
  if(e.kind==="note") return "Note";
  if(e.kind==="photo") return "Photo · "+D.catLabel(e);
  if(e.kind==="file") return "File · "+e.name;
  return e.kind;
};
/* v2.9.24 your own photo categories: {id:"c_<name>", label}. The id comes from the name, so the same name is the same category on every phone.
   A job's list = what Allen shared with the job (job.photoCats) + what this phone added (ui.cats[jobId]) + any category a photo already uses. */
D.isCustomCat = function(id){ return typeof id==="string" && /^c_[a-z0-9_-]{1,60}$/.test(id); };
function catKey(s){ return String(s||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim(); }
D.catId = function(label){ var k=catKey(label).replace(/ /g,"-").slice(0,40); if(!k){ var h=5381, s=String(label||""); for(var i=0;i<s.length;i++) h=((h*33)^s.charCodeAt(i))>>>0; k="x"+h.toString(36); } return "c_"+k; };
D.cleanCats = function(arr){ var out=[], seen={}; (Array.isArray(arr)? arr : []).forEach(function(c){ if(!c || !D.isCustomCat(c.id) || seen[c.id]) return; var lab=String(c.label==null? "" : c.label).replace(/\s+/g," ").trim().slice(0,40);
  if(!lab || FORMS.PHOTO_CATS.some(function(b){ return catKey(b.label)===catKey(lab); })) return; seen[c.id]=1; out.push({id:c.id, label:lab}); }); return out.slice(0, 40); };
D.customCats = function(jobId){ var j=D.job(jobId), L=D.cleanCats(((j && j.photoCats)||[]).concat(((D.db.ui && D.db.ui.cats) || {})[jobId] || []));
  D.db.entries.forEach(function(e){ if(e.kind==="photo" && e.jobId===jobId && D.isCustomCat(e.cat) && e.catLabel && !L.some(function(c){ return c.id===e.cat; })) L=L.concat(D.cleanCats([{id:e.cat, label:e.catLabel}])); });
  return L; };
D.catsFor = function(jobId){ return FORMS.PHOTO_CATS.concat(D.customCats(jobId).map(function(c){ return {id:c.id, label:c.label, icon:"🏷️", hint:"Your own category", custom:true}; })); };
// adds a category to this job on this phone; ok:false when the name is empty or already a category here
D.addCat = function(jobId, label){
  label=String(label||"").replace(/\s+/g," ").trim().slice(0,40); if(!label) return {ok:false, why:"empty"};
  var dup=D.catsFor(jobId).filter(function(c){ return catKey(c.label)===catKey(label); })[0]; if(dup) return {ok:false, why:"dup", cat:dup};
  if(D.customCats(jobId).length>=40) return {ok:false, why:"max"};
  var ui=D.db.ui; ui.cats=ui.cats||{}; var L=ui.cats[jobId]=ui.cats[jobId]||[]; var c={id:D.catId(label), label:label}; L.push(c);
  D.audit(D.db.ui.user, jobId, "", "category-added", "Added the photo category “"+label+"” to this job"); D.save(); return {ok:true, cat:c}; };
D.catLabel = function(e){ if(e.cat==="other") return e.catLabel||"Other"; if(D.isCustomCat(e.cat)){ var k=D.customCats(e.jobId).filter(function(x){ return x.id===e.cat; })[0]; return e.catLabel||(k? k.label : "Photo"); } var c=FORMS.PHOTO_CATS.filter(function(x){ return x.id===e.cat; })[0]; return c? c.label : e.cat; };
D.entryOldText = function(e){ var j=D.job(e.jobId), k=D.entryKey(e); return k && j? D.keyText(j, k, e.old) : ""; };
D.entryNewText = function(e){ var j=D.job(e.jobId), k=D.entryKey(e); if(e.kind==="robotExtra") return e.value+(e.unit? " "+e.unit : ""); return k && j? D.keyText(j, k, e["new"]) : ""; };
// the job changed since the crew member saw it (Allen or someone else already changed this value)
D.stale = function(e){ if(e.status!=="pending") return null; var j=D.job(e.jobId), k=D.entryKey(e); if(!j || !k) return null;
  var cur=D.keyText(j, k, D.official(j, k)), was=D.keyText(j, k, e.old); return cur!==was? {now:cur||"(blank)"} : null; };

/* ---------- Allen: accept / reject / edit ---------- */
function setOfficial(j, key, v){ var k=key.split(":"), src=k[0], pid=k.slice(1).join(":");
  if(src==="ms"){ if(v && (v.vals||[]).some(function(x){ return String(x||"").trim(); })) j.ms.rows[pid]=clone(v); else delete j.ms.rows[pid]; }
  else if(src==="sheet"){ j.sheet[pid]=clone(v); }
  else if(src==="rb"){ j.robot.steps[pid]=clone(v); }
  else if(src==="msnotes"){ j.ms.notes=String(v||""); }
  else if(src==="job"){ j.robot.hasRobot=!!v; }
}
function logRun(j, e){
  var key=D.entryKey(e) || ("rbx:"+e.name); var run=e.batch? j.settingsLog.filter(function(r){ return r.batch===e.batch; })[0] : null;
  if(!run){ var n=j.settingsLog.reduce(function(m, r){ return Math.max(m, r.n||0); }, 0)+1;
    run={id:D.uid("r"), n:n, at:Date.now(), day:e.changeDate, by:e.by, crew:D.USERS[e.by].role==="crew", why:e.why||"", batch:e.batch||"", values:{}}; j.settingsLog.push(run); }
  run.values[key]={label:D.entryTitle(e), old:D.entryOldText(e), "new":D.entryNewText(e), entryId:e.id};
  return run;
}
D.apply = function(e){ var j=D.job(e.jobId); if(!j) return null;
  if(e.kind==="value" || e.kind==="robot"){ setOfficial(j, D.entryKey(e), e["new"]); return logRun(j, e); }
  if(e.kind==="robotExtra"){ var x=(j.robot.extras||(j.robot.extras=[])).filter(function(y){ return y.name.toLowerCase()===e.name.toLowerCase(); })[0];
    if(x){ x.value=e.value; x.unit=e.unit; } else j.robot.extras.push({name:e.name, value:e.value, unit:e.unit}); return logRun(j, e); }
  return null;   // notes, photos and files show in the job once accepted (the job lists accepted entries)
};
D.accept = function(e, force){
  if(e.status!=="pending") return {ok:false};
  var st=D.stale(e); if(st && !force) return {ok:false, stale:st};
  var run=D.apply(e); e.status="accepted"; e.decidedBy=D.db.ui.user; e.decidedAt=Date.now();
  D.audit(D.db.ui.user, e.jobId, e.id, "accepted", "Accepted "+D.entryTitle(e)+(D.entryOldText(e)||D.entryNewText(e)? ": "+(D.entryOldText(e)||"blank")+" → "+D.entryNewText(e) : "")+(run? " · Settings log Run "+run.n+(run.crew? " (From crew)" : "") : "")+(st? " · accepted even though the job had changed (was "+st.now+")" : ""));
  D.save(); return {ok:true, run:run};
};
D.reject = function(e, reason){ if(e.status!=="pending") return; e.status="rejected"; e.reason=reason; e.decidedBy=D.db.ui.user; e.decidedAt=Date.now();
  D.audit(D.db.ui.user, e.jobId, e.id, "rejected", "Rejected "+D.entryTitle(e)+(reason? " — “"+reason+"”" : "")); D.save(); };
D.withdraw = function(e){ if(e.status!=="pending" || e.by!==D.db.ui.user) return; e.status="withdrawn"; D.audit(e.by, e.jobId, e.id, "withdrawn", "Withdrew "+D.entryTitle(e)); D.save(); };
// Allen edits an entry before or after accepting; every change is written to the audit trail
D.edit = function(e, patch, note){
  var j=D.job(e.jobId), parts=[];
  function show(v){ return v==null || v===""? "(blank)" : typeof v==="object"? (D.entryKey(e)? D.keyText(j, D.entryKey(e), v) : JSON.stringify(v)) : String(v); }
  Object.keys(patch).forEach(function(k){ var a=e[k], b=patch[k]; if(JSON.stringify(a)===JSON.stringify(b)) return;
    var name={"new":"Value", why:"Why", changeDate:"Date of change", text:"Note", caption:"Caption", cat:"Category", catLabel:"Category name", value:"Value", unit:"Unit", name:"Name", blob:"Photo"}[k]||k;
    parts.push(k==="blob"? "Photo replaced" : k==="cat"? "Category: "+D.catLabel({cat:a, catLabel:e.catLabel})+" → "+D.catLabel({cat:b, catLabel:patch.catLabel||e.catLabel}) : name+": "+show(a)+" → "+show(b));
    e[k]=clone(b); });
  if(!parts.length) return false;
  e.edits=(e.edits||0)+1; e.editedBy=D.db.ui.user; e.editedAt=Date.now();
  var after=e.status==="accepted";
  if(after){ var run=D.apply(e); if(run) parts.push("job and Settings log Run "+run.n+" updated"); }
  D.audit(D.db.ui.user, e.jobId, e.id, after? "edited-after-accept" : "edited", (after? "Edited after accepting " : "Edited ")+D.entryTitle(e)+": "+parts.join("; ")+(note? " — "+note : ""));
  D.save(); return true;
};
D.removePhoto = function(e, reason){ var was=e.status; e.status="deleted"; e.deletedBy=D.db.ui.user; e.deletedAt=Date.now(); var b=e.blob; e.blob="";
  D.audit(D.db.ui.user, e.jobId, e.id, "deleted", "Deleted "+D.entryTitle(e)+" (“"+(e.caption||"")+"”, was "+was+")"+(reason? " — "+reason : ""));
  if(b) D.blobDel(b); D.save(); };

/* ---------- jobs ---------- */
D.createJob = function(f){
  var me=D.db.ui.user, id=D.uid("j"), j={id:id, status:D.isOwner()? "official" : "new", toolNumber:f.toolNumber.trim(), partName:f.partName.trim(), partNumber:f.partNumber.trim(), partNumbers:[f.partNumber.trim()].filter(Boolean),
    customer:f.customer.trim(), machineNumber:f.machineNumber.trim(), machineType:f.machineType, createdBy:me, createdAt:Date.now(),
    ms:{rows:{}, notes:""}, sheet:{customer:f.customer.trim(), part_number:f.partNumber.trim(), part_name:f.partName.trim(), machine_no:f.machineNumber.trim(), date_recorded:D.today(), initials:D.USERS[me].ini},
    robot:{hasRobot:!!f.hasRobot, steps:{}, extras:[]}, settingsLog:[]};
  D.db.jobs.unshift(j);
  ["toolNumber","partName","partNumber","customer","machineNumber"].forEach(function(k){ D.rememberTyped(k, f[k]); });
  D.audit(me, id, "", "job-created", "Started a new job "+j.toolNumber+" · "+j.partName+" ("+j.machineType+", machine "+j.machineNumber+")"+(f.overrode? " — after the duplicate check showed possible matches" : ""));
  D.save(); return j;
};
D.acceptJob = function(j){ j.status="official"; j.decidedBy=D.db.ui.user; j.decidedAt=Date.now(); D.audit(D.db.ui.user, j.id, "", "job-accepted", "Added crew job "+D.jobLabel(j)+" to Allen’s job list"); D.save(); };
D.rejectJob = function(j, reason){ j.status="rejected"; j.reason=reason; j.decidedBy=D.db.ui.user; j.decidedAt=Date.now(); D.audit(D.db.ui.user, j.id, "", "job-rejected", "Rejected crew job "+D.jobLabel(j)+(reason? " — “"+reason+"”" : "")); D.save(); };

/* ---------- counts ---------- */
D.pending = function(jobId){ return D.db.entries.filter(function(e){ return e.status==="pending" && (!jobId || e.jobId===jobId); }); };
D.inboxCount = function(){ return D.pending().length + D.db.jobs.filter(function(j){ return j.status==="new"; }).length; };
D.jobPhotos = function(jobId, withPending){ return D.db.entries.filter(function(e){ return e.kind==="photo" && e.jobId===jobId && (e.status==="accepted" || (withPending && (e.status==="pending"))); }); };
D.checklist = function(jobId){ var have={}; D.jobPhotos(jobId, true).forEach(function(e){ have[e.cat]=(have[e.cat]||0)+1; }); var cats=D.catsFor(jobId).filter(function(c){ return c.id!=="other"; });
  return {have:have, done:cats.filter(function(c){ return have[c.id]; }).length, total:cats.length}; };
})();
