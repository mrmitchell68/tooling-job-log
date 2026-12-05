/* Tooling Job Log — CREW DEMO (v2.9.11). Option C: a shared feed of dated entry cards that Allen accepts or rejects.
   Everything here is made-up demo data kept in this browser only (IndexedDB "tjlCrewDemo"). It never opens the main app's
   storage (localStorage tjl2.* / IndexedDB toolingJobLogPhotos), never loads Firebase and never sends anything anywhere.
   The "View as" switch stands in for signing in; the real crew app will use the same screens with Firebase behind them. */
(function(){
"use strict";
var D = window.CrewDemo = {};
var R = window.TJLReader, FORMS = window.CrewForms;
D.VERSION = "2.9.11";
D.USERS = {
  ortiz:{id:"ortiz", name:"Ortiz", full:"M. Ortiz", ini:"MO", role:"crew", color:"#1f6fb2"},
  sam:{id:"sam", name:"Sam Lee", full:"Sam Lee", ini:"SL", role:"crew", color:"#7a4b9a"},
  allen:{id:"allen", name:"Allen", full:"Allen Henderson", ini:"AH", role:"owner", color:"#0d3f7a"}
};
var IDB_NAME = "tjlCrewDemo";   // demo-only database; the main app uses "toolingJobLogPhotos" + localStorage tjl2.* — never touched here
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
D.blobGet = function(id){ return idb().then(function(d){ return new Promise(function(res, rej){ var q=d.transaction("blobs").objectStore("blobs").get(id); q.onsuccess=function(){ res(q.result||null); }; q.onerror=function(){ rej(q.error); }; }); }); };
D.clearAll = function(){ return tx("kv", "readwrite", function(s){ s.clear(); }).then(function(){ return tx("blobs", "readwrite", function(s){ s.clear(); }); }); };
var urlCache = {};
D.blobUrl = function(id){ if(urlCache[id]) return Promise.resolve(urlCache[id]); return D.blobGet(id).then(function(b){ if(!b) return ""; urlCache[id]=URL.createObjectURL(b); return urlCache[id]; }); };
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
D.msP = function(pid){ return R.MS_P[pid]; };
D.secsFor = function(job){ return FORMS.sections(job.machineType, R.MS_DEFS); };
D.paramDef = function(job, src, pid){ if(src==="ms") return {label:(R.MS_P[pid]||{}).label||pid, ms:R.MS_P[pid]}; var found=null;
  D.secsFor(job).forEach(function(s){ if(s.ms) return; s.params.forEach(function(p){ if(p.id===pid) found={label:p.label, def:p, sec:s}; }); }); return found||{label:pid}; };
D.secOf = function(job, src, pid){ var t=""; D.secsFor(job).forEach(function(s){ s.params.forEach(function(p){ if(p.id===pid && (src==="ms")===!!s.ms) t=s.title; }); }); return t; };
D.valText = function(job, src, pid, v){
  if(v==null) return "";
  if(src==="ms"){ var P=R.MS_P[pid]; return P? R.msRowText(v, P) : ""; }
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
D.save = function(){ clearTimeout(saveT); saveT = setTimeout(function(){ D.kvSet("db", JSON.stringify(D.db)).catch(function(e){ console.warn("demo save failed", e); }); }, 250); };
D.saveNow = function(){ clearTimeout(saveT); return D.kvSet("db", JSON.stringify(D.db)); };
D.audit = function(by, jobId, entryId, action, text){ D.db.audit.push({id:D.uid("a"), at:Date.now(), by:by, jobId:jobId||"", entryId:entryId||"", action:action, text:text||""}); };
D.job = function(id){ return D.db.jobs.filter(function(j){ return j.id===id; })[0]||null; };
D.entry = function(id){ return D.db.entries.filter(function(e){ return e.id===id; })[0]||null; };
D.jobLabel = function(j){ return j? j.toolNumber+" · "+j.partName : "(job removed)"; };

D.load = function(){
  return D.kvGet("db").then(function(s){
    if(s){ try{ D.db = JSON.parse(s); if(D.db && D.db.v===1) return false; }catch(e){} }
    return D.seed().then(function(){ return true; });
  });
};

/* ---------- seed (made-up demo data only) ---------- */
function drawPhoto(title, sub, hue, kind){
  var c=document.createElement("canvas"); c.width=1200; c.height=900; var g=c.getContext("2d");
  var gr=g.createLinearGradient(0,0,1200,900); gr.addColorStop(0, "hsl("+hue+",28%,32%)"); gr.addColorStop(1, "hsl("+(hue+30)+",22%,14%)"); g.fillStyle=gr; g.fillRect(0,0,1200,900);
  g.strokeStyle="rgba(255,255,255,.18)"; g.lineWidth=2; for(var x=0;x<1200;x+=60){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,900); g.stroke(); }
  g.fillStyle="rgba(200,205,212,.85)";
  if(kind==="clamps"){ g.fillRect(300,180,600,540); g.fillStyle="#d8a43a"; [[230,230],[230,600],[870,230],[870,600]].forEach(function(p){ g.fillRect(p[0],p[1],100,70); g.fillStyle="#555"; g.beginPath(); g.arc(p[0]+50,p[1]+35,14,0,7); g.fill(); g.fillStyle="#d8a43a"; }); }
  else if(kind==="nozzle"){ g.beginPath(); g.moveTo(250,380); g.lineTo(820,380); g.lineTo(960,450); g.lineTo(820,520); g.lineTo(250,520); g.closePath(); g.fill(); g.fillStyle="#222"; g.beginPath(); g.arc(960,450,10,0,7); g.fill(); }
  else if(kind==="hoses"){ g.fillRect(380,160,440,580); ["#2d7be0","#e04b2d","#2d7be0","#e04b2d"].forEach(function(col, i){ g.strokeStyle=col; g.lineWidth=26; g.beginPath(); g.moveTo(820,250+i*120); g.bezierCurveTo(1000,250+i*120, 1050,700, 1200,760+i*30); g.stroke(); }); }
  else { g.fillRect(260,260,680,380); g.fillStyle="#1a2733"; g.fillRect(300,300,600,300); g.fillStyle="#9be15d"; g.font="bold 60px monospace"; g.fillText("0650  0600", 360, 470); }
  g.fillStyle="rgba(0,0,0,.55)"; g.fillRect(0,760,1200,140); g.fillStyle="#fff"; g.font="bold 54px sans-serif"; g.fillText(title, 40, 830); g.font="32px sans-serif"; g.fillStyle="#ffd36b"; g.fillText("DEMO PICTURE — "+sub, 40, 878);
  return new Promise(function(res){ c.toBlob(function(b){ res(b); }, "image/jpeg", 0.82); });
}
function msRows(o){ var rows={}; Object.keys(o).forEach(function(k){ var v=o[k]; rows[k]= Array.isArray(v)? {vals:v.map(String), extra:"", same:false} : {vals:[String(v)], extra:"", same:false}; }); return rows; }

D.seed = function(){
  var now=Date.now(), H=3600000;
  var db = {v:1, created:now, ui:{user:"ortiz", online:true}, jobs:[], entries:[], audit:[], presence:{}, drafts:{}, outbox:{}, sug:{add:{}, hidden:{}}, typed:{}};
  var j1 = {id:"jT1042", status:"official", toolNumber:"T-1042", partName:"Cap, 28mm", partNumber:"CAP-28-01", partNumbers:["CAP-28-01"], customer:"Acme Closures",
    machineNumber:"7", machineType:"TMC", createdBy:"allen", createdAt:now-30*24*H,
    ms:{rows:msRows({mold_open_time:"1.2", open_press:["900","600","400"], open_speed:["40","70","30"], mold_close_time:"1.4", close_press:["800","500","1200"], close_speed:["60","35","20"], clamp_tonnage:"50",
      ej_strokes:"2", ej_fwd_press:["500","",""], ej_fwd_speed:["50","",""], inj_speed:["60","45","30"], inj_press:["1200","1100","900"], switchover:"0.45", hold_press:["650","650","650"], hold_time:["4.0","",""],
      cushion:"0.18", charge_delay:"0.5", back_press:["150","",""], screw_speed:["80","",""], zone1:"440", zone2:"430", zone3:"430", nozzle:"445", oil_temp:"110", thermolator:"120",
      cooling:"12.0", cycle:"38.0", cavities:"8", cycle_int:"1.0", air_blast:"Y"}), notes:""},
    sheet:{date_recorded:D.dayStr(30), initials:"AH", machine_no:"7", tonnage:"50", customer:"Acme Closures", part_number:"CAP-28-01", color:"Natural", part_name:"Cap, 28mm",
      material_common:"Polypropylene", material_tech:"PP homopolymer (demo)", dryer:"NO", cooling:"Chiller", thermolator_temp:"120", cavities_no:"8", hyd_corepull:"NO", ejection_type:"Stripper plate",
      machine_cycle:"38.0", machine_setup:"Automatic", eye_bolt:"M16", ej_rod_thread:"5/8-11", ej_rod_length:"6 in", nozzle_radius:"1/2 in", nozzle_orifice:"5/32 in"},
    robot:{hasRobot:true, steps:{"01":{t:"HOME POSITION", v:{X:"120.0", Z:"40.0", A:"0.0", C:"0.0"}}, "02":{t:"WAIT ABOVE MOLD", v:{X:"480.0", Z:"40.0"}}, "03":{t:"TAKEOUT POSITION", v:{X:"480.0", Y:"215.5", Z:"310.0", T:"0.30"}},
      "08":{t:"PLACE ON CONVEYOR", v:{X:"905.0", Z:"260.0", T:"0.50"}}, "10":{t:"RETURN", v:{X:"120.0", Z:"40.0"}}}, extras:[]},
    settingsLog:[{id:"r1", n:1, at:now-30*24*H, day:D.dayStr(30), by:"allen", crew:false, why:"First setup", values:{}}]};
  var j2 = {id:"jY2077", status:"official", toolNumber:"Y-2077", partName:"Panel, door trim", partNumber:"DT-4410-02", partNumbers:["DT-4410-02","DT-4410-03"], customer:"Northfield Tools",
    machineNumber:"3", machineType:"Yizumi", createdBy:"allen", createdAt:now-20*24*H,
    ms:{rows:msRows({mold_open_time:"2.0", clamp_tonnage:"540", inj_speed:["55","40","25"], inj_press:["1450","1300","1100"], switchover:"1.10", hold_press:["700","600",""], hold_time:["3.0","2.0",""],
      back_press:["175","175","200"], screw_speed:["60","60","60"], zone1:"420", zone2:"425", zone3:"430", zone4:"435", nozzle:"440", cooling:"18.0", cycle:"42.5", cavities:"2"}), notes:""},
    sheet:{date_recorded:D.dayStr(20), initials:"AH", machine_no:"3", customer:"Northfield Tools", part_number:"DT-4410-02", color:"Black", part_name:"Panel, door trim", material_common:"ABS",
      cooling:"Tower", cavities_no:"2", machine_setup:"Semi-automatic", yz_delay_plast:"0.5", yz_standby:"300"},
    robot:{hasRobot:false, steps:{}, extras:[]}, settingsLog:[{id:"r1", n:1, at:now-20*24*H, day:D.dayStr(20), by:"allen", crew:false, why:"First setup", values:{}}]};
  var j3 = {id:"jT0950", status:"official", toolNumber:"T-0950", partName:"Bracket, mounting", partNumber:"BR-77-10", partNumbers:["BR-77-10"], customer:"Acme Closures",
    machineNumber:"12", machineType:"TMC", createdBy:"allen", createdAt:now-45*24*H,
    ms:{rows:msRows({clamp_tonnage:"50", inj_speed:["50","40","30"], hold_press:["500","",""], zone1:"410", zone2:"405", cooling:"15.0", cycle:"30.0", cavities:"4"}), notes:""},
    sheet:{machine_no:"12", customer:"Acme Closures", part_number:"BR-77-10", part_name:"Bracket, mounting", material_common:"Nylon 6", dryer:"YES", dryer_temp:"175", cooling:"Chiller"},
    robot:{hasRobot:true, steps:{"01":{t:"HOME POSITION", v:{X:"100.0", Z:"30.0"}}, "03":{t:"TAKEOUT POSITION", v:{X:"455.0", Y:"190.0", Z:"300.0"}}}, extras:[{name:"Vacuum-on delay", value:"0.4", unit:"s"}]},
    settingsLog:[{id:"r1", n:1, at:now-45*24*H, day:D.dayStr(45), by:"allen", crew:false, why:"First setup", values:{}}]};
  var j4 = {id:"jT3305", status:"new", toolNumber:"T-3305", partName:"Housing, sensor", partNumber:"HS-0090", partNumbers:["HS-0090"], customer:"Brightline Sensors",
    machineNumber:"12", machineType:"TMC", createdBy:"sam", createdAt:now-5*H, ms:{rows:{}, notes:""}, sheet:{customer:"Brightline Sensors", part_number:"HS-0090", part_name:"Housing, sensor", machine_no:"12"},
    robot:{hasRobot:false, steps:{}, extras:[]}, settingsLog:[]};
  db.jobs=[j1, j2, j3, j4];
  db.audit.push({id:"a0", at:now-5*H, by:"sam", jobId:"jT3305", entryId:"", action:"job-created", text:"Started a new job T-3305 · Housing, sensor (TMC, machine 12)"});
  var E=[];
  function ent(o){ o.id=o.id||D.uid("e"); o.at=o.at||now; o.status=o.status||"pending"; E.push(o); db.audit.push({id:D.uid("a"), at:o.at, by:o.by, jobId:o.jobId, entryId:o.id, action:"created", text:"Logged "+o.kind}); return o; }
  // accepted earlier, already in the job + settings log
  var acc1=ent({jobId:"jT1042", kind:"value", by:"ortiz", at:now-50*H, changeDate:D.dayStr(2), why:"Short shots on cavity 6", src:"ms", pid:"zone2", old:{vals:["420"],extra:"",same:false}, "new":{vals:["430"],extra:"",same:false}, status:"accepted", decidedBy:"allen", decidedAt:now-46*H, batch:"b1"});
  j1.settingsLog.push({id:"r2", n:2, at:now-46*H, day:D.dayStr(2), by:"ortiz", crew:true, why:"Short shots on cavity 6", batch:"b1", values:{"ms:zone2":{label:"Setpoint: zone 2", old:"420", "new":"430"}}});
  db.audit.push({id:D.uid("a"), at:now-46*H, by:"allen", jobId:"jT1042", entryId:acc1.id, action:"accepted", text:"Accepted Setpoint: zone 2 420 → 430 · added to Settings log Run 2 (From crew)"});
  // rejected
  var rj=ent({jobId:"jT1042", kind:"value", by:"sam", at:now-70*H, changeDate:D.dayStr(3), why:"Trying a faster cycle", src:"ms", pid:"cooling", old:{vals:["12.0"],extra:"",same:false}, "new":{vals:["10.0"],extra:"",same:false}, status:"rejected", decidedBy:"allen", decidedAt:now-60*H, reason:"Parts warp under 12 s. Leave it at 12.", batch:"b0"});
  db.audit.push({id:D.uid("a"), at:now-60*H, by:"allen", jobId:"jT1042", entryId:rj.id, action:"rejected", text:"Rejected Cooling time 12.0 → 10.0 — “Parts warp under 12 s. Leave it at 12.”"});
  // pending
  ent({jobId:"jT1042", kind:"value", by:"ortiz", at:now-3*H, changeDate:D.dayStr(1), why:"Sink mark on cavity 4 — lowered hold", src:"ms", pid:"hold_press", old:{vals:["650","650","650"],extra:"",same:false}, "new":{vals:["600","600","600"],extra:"",same:false}, batch:"b2"});
  ent({jobId:"jT1042", kind:"value", by:"ortiz", at:now-3*H, changeDate:D.dayStr(1), why:"Sink mark on cavity 4 — lowered hold", src:"ms", pid:"switchover", old:{vals:["0.45"],extra:"",same:false}, "new":{vals:["0.40"],extra:"",same:false}, batch:"b2"});
  ent({jobId:"jT1042", kind:"robot", by:"ortiz", at:now-2.5*H, changeDate:D.today(), why:"Gripper was catching the sprue", step:"03", old:{t:"TAKEOUT POSITION", v:{X:"480.0", Y:"215.5", Z:"310.0", T:"0.30"}}, "new":{t:"TAKEOUT POSITION", v:{X:"480.0", Y:"218.0", Z:"310.0", T:"0.30"}}, batch:"b3"});
  ent({jobId:"jT1042", kind:"note", by:"sam", at:now-2*H, changeDate:D.today(), text:"Cleaned the nozzle tip at start of shift. Orifice looks the same size, no damage.", about:["Temperature"]});
  ent({jobId:"jY2077", kind:"value", by:"ortiz", at:now-1.5*H, changeDate:D.today(), why:"Splay — more back pressure", src:"ms", pid:"back_press", old:{vals:["175","175","200"],extra:"",same:false}, "new":{vals:["200","200","200"],extra:"",same:true}, batch:"b4"});
  ent({jobId:"jT3305", kind:"note", by:"sam", at:now-4.5*H, changeDate:D.today(), text:"New mold from Brightline. Hung it on 12 for a trial; settings to follow.", about:[]});
  var photos=[
    {jobId:"jT1042", by:"allen", cat:"moldClamps", caption:"Four clamps, top and bottom, torqued", hue:210, kind:"clamps", status:"accepted", at:now-29*24*H},
    {jobId:"jT1042", by:"ortiz", cat:"waterHoses", caption:"Water in on A side, tagged 1–4 in plug-in order", hue:190, kind:"hoses", status:"accepted", at:now-40*H},
    {jobId:"jT1042", by:"sam", cat:"nozzleTip", caption:"Nozzle tip after cleaning — no flash on the sprue", hue:25, kind:"nozzle", status:"pending", at:now-2*H},
    {jobId:"jY2077", by:"ortiz", cat:"other", catLabel:"Controller screen", caption:"Injection screen after the back-pressure change", hue:120, kind:"screen", status:"pending", at:now-1.4*H},
    {jobId:"jT0950", by:"allen", cat:"moldClamps", caption:"Clamps with spacer blocks", hue:240, kind:"clamps", status:"accepted", at:now-44*24*H}
  ];
  var lbl={moldClamps:"Mold clamps", waterHoses:"Water hoses", nozzleTip:"Nozzle tip", other:"Controller screen"};
  return Promise.all(photos.map(function(p){ return drawPhoto(p.catLabel||lbl[p.cat], p.caption.slice(0,48), p.hue, p.kind).then(function(b){ var id=D.uid("b"); return D.blobPut(id, b).then(function(){ p.blob=id; }); }); })).then(function(){
    photos.forEach(function(p){ var e=ent({jobId:p.jobId, kind:"photo", by:p.by, at:p.at, changeDate:D.dayStr(Math.round((now-p.at)/86400000)), cat:p.cat, catLabel:p.catLabel||"", caption:p.caption, blob:p.blob, status:p.status});
      if(p.status==="accepted"){ e.decidedBy="allen"; e.decidedAt=p.at+H; } });
    db.entries=E;
    // Sam Lee has T-1042 open on the setup floor right now (demo presence — stays until Sam leaves the job or you reset)
    db.presence.sam = {jobId:"jT1042", mode:"editing", at:now, sticky:true};
    D.db=db; return D.saveNow();
  });
};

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
})();
