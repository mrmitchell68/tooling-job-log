/* Tooling Job Log — crew demo: on-phone screen reader (TMC 250E LCD, Yizumi-HPM, Engel robot QuickEditor, paper machine-settings sheet).
   GENERATED from ../index.html (v2.9.10) by copying only the reader functions it needs. Do not edit by hand — regenerate.
   The AI (Anthropic) reader is NOT included and no API key is used. Nothing here reads or writes the main app's jobs or photos.
   OCR engines load from the same pinned CDN files as the main app (tesseract.js 5.1.1, onnxruntime-web 1.20.1 + PP-OCRv4 models). */
(function(){
"use strict";
var state = {scanTarget:null, scanCancelled:false};
function showToast(){}
var ASSET = (typeof window.__TJL_ASSET_BASE==="string")? window.__TJL_ASSET_BASE : "";
var CDN = {
  tess: "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js",
  tessWorker: "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js",
  tessCore: "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1",
  tessLang: "https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int",
  pdf: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  pdfWorker: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"
};
function uid(){ return Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-5); }
function F(label, unit, key, value){ return {id:uid(), label:label, value:value==null?"":String(value), unit:unit||"", key:key||""}; }
var MS_DIGITS_URL=ASSET+"vendor/digits.json";
var MS_DEFS = [
  {id:"clamp", title:"Clamp", staged:true, side:"L", params:[["mold_open_time","Mold open time"],["open_press","Opening pressures"],["open_int","Opening intervals"],["open_speed","Opening speeds"],["mold_close_time","Mold close time"],["close_press","Closing pressures"],["close_int","Closing intervals"],["close_speed","Closing speeds"],["clamp_tonnage","Clamp tonnage"]]},
  {id:"ejection", title:"Ejection", staged:true, side:"L", params:[["ej_strokes","Number of strokes"],["ej_fwd_press","Forward pressures"],["ej_fwd_int","Forward intervals"],["ej_fwd_speed","Forward speeds"],["ej_back_set","Backward setpoint"],["ej_back_press","Backward pressure"],["ej_back_speed","Backward speed"]]},
  {id:"injection", title:"Injection", staged:true, side:"L", params:[["inj_speed","Injection speeds"],["inj_int","Injection intervals"],["inj_press","Injection pressures"],["switchover","Switchover setpoint"],["hold_press","Hold pressure"],["hold_time","Hold times"],["hold_speed","Hold speeds"],["cushion","Actual cushion value"]]},
  {id:"charging", title:"Charging", staged:true, side:"R", params:[["charge_delay","Charge delay time"],["back_press","Backpressure"],["screw_speed","Screw speeds"],["screw_int","Screw intervals"],["suck_back","Suck back interval"]]},
  {id:"temperature", title:"Temperature", staged:false, side:"R", params:[["zone1","Setpoint: zone 1"],["zone2","Setpoint: zone 2"],["zone3","Setpoint: zone 3"],["zone4","Setpoint: zone 4"],["zone5","Setpoint: zone 5"],["zone6","Setpoint: zone 6"],["zone7","Setpoint: zone 7"],["zone8","Setpoint: zone 8"],["nozzle","Nozzle htr setting"],["collar","Collar (feed throat) setting"],["oil_temp","Oil temp setting"],["hot_runner","Hot runner settings"],["thermolator","Thermolator setting"],["dryer","Dryer setting"]]},
  {id:"production", title:"Production", staged:false, side:"R", params:[["cooling","Cooling time"],["cycle","Overall cycle time"],["cavities","Number of cavities"],["cycle_int","Cycle interval time"],["air_blast","Air blast?","check"],["corepull","Corepull?","check"],["intrusion","Intrusion?","check"]]}
];
var MS_P = {};
MS_DEFS.forEach(function(s){ s.params.forEach(function(p, i){ MS_P[p[0]] = {id:p[0], label:p[1], check:p[2]==="check", sec:s, staged:s.staged, idx:i}; }); });
function msEmpty(){ return {v:1, header:{partNumber:"", machine:"", date:""}, rows:{}, corePull:"", notes:""}; }
function msNormalize(ms){
  var o = (ms && typeof ms==="object") ? ms : {};
  var out = msEmpty();
  if(o.header) ["partNumber","machine","date"].forEach(function(k){ if(o.header[k]!=null) out.header[k]=String(o.header[k]); });
  Object.keys(o.rows||{}).forEach(function(id){
    var r=o.rows[id]; if(!r) return;
    var vals = (Array.isArray(r.vals)? r.vals : []).map(function(x){ return x==null? "" : String(x); });
    if(MS_P[id] && MS_P[id].staged){ while(vals.length<3) vals.push(""); vals=vals.slice(0,3); } else vals=[vals[0]||""];
    out.rows[id] = {vals:vals, extra:r.extra!=null? String(r.extra) : "", same:!!r.same};
  });
  out.corePull = o.corePull!=null? String(o.corePull) : ""; out.notes = o.notes!=null? String(o.notes) : "";
  if(o.verified && typeof o.verified==="object"){ out.verified={}; Object.keys(o.verified).forEach(function(k){ if(o.verified[k]) out.verified[k]=true; }); }
  if(o.updatedAt) out.updatedAt=o.updatedAt;
  return out;
}
function msIsCheckOn(v){ return /^(y|yes|x|✓|✔|on|true|1)$/i.test(String(v||"").trim()); }
var MS_KEYS = [/\bclamp\b/i, /\beject/i, /\binjection\b/i, /\bcharging\b/i, /\btemperature\b/i, /\bproduction\b/i, /mold\s*open\s*time/i, /set\s*point\s*[:;.]?\s*zone/i, /screw\s*(speeds|intervals)/i, /suck\s*back/i, /switch\s*over\s*set/i, /thermolator/i, /number\s*of\s*strokes/i, /cushion\s*value/i, /opening\s*(pressures|intervals|speeds)/i, /closing\s*(pressures|intervals|speeds)/i];
function msFormScore(text){ var t=String(text||""); return MS_KEYS.filter(function(re){ return re.test(t); }).length; }
function msIsForm(text){ return msFormScore(text) >= 5; }
function rotCanvas(src, deg){
  var w=src.naturalWidth||src.width, h=src.naturalHeight||src.height, c=document.createElement("canvas");
  var q = ((deg%360)+360)%360; c.width = (q===90||q===270)? h : w; c.height = (q===90||q===270)? w : h;
  var g=c.getContext("2d"); g.translate(c.width/2, c.height/2); g.rotate(q*Math.PI/180); g.drawImage(src, -w/2, -h/2);
  return c;
}
function orientScore(src){ // >1 = text rows horizontal (upright / upside down); <1 = sideways
  var w=src.naturalWidth||src.width, h=src.naturalHeight||src.height, s=Math.min(1, 700/Math.max(w,h)), aw=Math.max(1,Math.round(w*s)), ah=Math.max(1,Math.round(h*s));
  var c=document.createElement("canvas"); c.width=aw; c.height=ah; var g=c.getContext("2d"); g.drawImage(src,0,0,aw,ah);
  var d=g.getImageData(0,0,aw,ah).data, G=new Uint8Array(aw*ah), i, x, y, sum=0;
  for(i=0;i<aw*ah;i++){ G[i]=(d[i*4]*0.299+d[i*4+1]*0.587+d[i*4+2]*0.114)|0; sum+=G[i]; }
  var thr=Math.min(150, sum/(aw*ah)*0.72), rows=new Float64Array(ah), cols=new Float64Array(aw);
  // ink pixels, but skip long straight runs (table rules) — they are equally strong both ways
  var B=new Uint8Array(aw*ah); for(i=0;i<aw*ah;i++) B[i]=G[i]<thr?1:0;
  var E=new Uint8Array(aw*ah), L=Math.round(Math.min(aw,ah)/10), s0, k;
  for(y=0;y<ah;y++){ x=0; while(x<aw){ if(!B[y*aw+x]){ x++; continue; } s0=x; while(x<aw && B[y*aw+x]) x++; if(x-s0>=L) for(k=s0;k<x;k++) E[y*aw+k]=1; } }
  for(x=0;x<aw;x++){ y=0; while(y<ah){ if(!B[y*aw+x]){ y++; continue; } s0=y; while(y<ah && B[y*aw+x]) y++; if(y-s0>=L) for(k=s0;k<y;k++) E[k*aw+x]=1; } }
  for(y=0;y<ah;y++) for(x=0;x<aw;x++){ i=y*aw+x; if(B[i] && !E[i]){ rows[y]++; cols[x]++; } }
  // text lines give a "comb" profile: sharp jumps between ink rows and blank gaps
  var jr=0, jc=0; for(y=1;y<ah;y++){ var a=rows[y]-rows[y-1]; jr+=a*a; } for(x=1;x<aw;x++){ var b=cols[x]-cols[x-1]; jc+=b*b; }
  jr/=Math.max(1,aw); jc/=Math.max(1,ah);
  return jc>0 ? jr/jc : 9;
}
function wordScore(words){
  var txt=(words||[]).filter(function(w){ return (w.confidence||0)>=55; }).map(function(w){ return w.text; }).join(" ");
  var real=(txt.match(/\b[a-z]{4,}\b/gi)||[]).length;
  return real + 6*msFormScore(txt);
}
function orientForOcr(src, onStep){
  var r=orientScore(src);
  if(r>=1.0) return Promise.resolve({canvas:null, rot:0, ratio:r});
  // sideways or unsure: try the turns on a small copy and keep the one that reads best
  var cands = r<0.75 && !((src.naturalWidth||src.width) > 1.25*(src.naturalHeight||src.height)) ? [90,270] : [0,90,270]; // 0.75–1: unsure · v2.9.7: a landscape photo (machine / robot screen) also tries as is
  var w=src.naturalWidth||src.width, h=src.naturalHeight||src.height, s=Math.min(1, 1400/Math.max(w,h));
  var small=document.createElement("canvas"); small.width=Math.round(w*s); small.height=Math.round(h*s); small.getContext("2d").drawImage(src,0,0,small.width,small.height);
  var scores={};
  return tessWorker().then(function(wk){
    return cands.reduce(function(p, deg){ return p.then(function(){ if(onStep) onStep(deg);
      return wk.setParameters({tessedit_pageseg_mode:"6"}).then(function(){ return wk.recognize(rotCanvas(small, deg)); }).then(function(res){ scores[deg]=wordScore(res.data.words); }); }); }, Promise.resolve());
  }).then(function(){
    var best=cands[0]; cands.forEach(function(d){ if(scores[d]>scores[best]) best=d; });
    return {canvas: best? rotCanvas(src, best) : null, rot:best, ratio:r, scores:scores};
  });
}
function msNorm(s){ return String(s||"").toLowerCase().replace(/[^a-z0-9]/g,""); }
function msLev(a, b){
  var m=a.length, n=b.length; if(!m) return n; if(!n) return m;
  var prev=new Array(n+1), cur=new Array(n+1), i, j; for(j=0;j<=n;j++) prev[j]=j;
  for(i=1;i<=m;i++){ cur[0]=i; for(j=1;j<=n;j++){ cur[j]=Math.min(prev[j]+1, cur[j-1]+1, prev[j-1]+(a.charCodeAt(i-1)===b.charCodeAt(j-1)?0:1)); } var t=prev; prev=cur; cur=t; }
  return prev[n];
}
function msSim(a, b){ if(!a||!b) return 0; return 1 - msLev(a,b)/Math.max(a.length,b.length); }
function msLabelSim(win, lab){
  var dw=(win.match(/\d+/g)||[]).join(","), dl=(lab.match(/\d+/g)||[]).join(",");
  if(dl && dw!==dl) return 0; // zone 1 ≠ zone 2
  return msSim(win.replace(/[0-9]/g,"").replace(/l/g,"i"), lab.replace(/[0-9]/g,"").replace(/l/g,"i"));
}
function msWords(words){
  return (words||[]).filter(function(w){ return w && w.bbox && String(w.text||"").trim(); }).map(function(w){
    return {t:String(w.text).trim(), x0:w.bbox.x0, y0:w.bbox.y0, x1:w.bbox.x1, y1:w.bbox.y1, c:(w.confidence||0)/100, cy:(w.bbox.y0+w.bbox.y1)/2};
  });
}
function msRowsOf(ws){
  var hs=ws.map(function(w){ return w.y1-w.y0; }).sort(function(a,b){ return a-b; }), mh=hs[hs.length>>1]||20;
  var rows=[]; ws.slice().sort(function(a,b){ return a.cy-b.cy; }).forEach(function(w){
    var r=rows.length? rows[rows.length-1] : null;
    if(r && Math.abs(w.cy-r.cy)<mh*0.55){ r.ws.push(w); r.cy=(r.cy*(r.ws.length-1)+w.cy)/r.ws.length; } else rows.push({ws:[w], cy:w.cy});
  });
  rows.forEach(function(r){ r.ws.sort(function(a,b){ return a.x0-b.x0; }); });
  return {rows:rows, mh:mh};
}
function msFindLabels(ws, pageW){
  var R=msRowsOf(ws), cands=[];
  var labs=Object.keys(MS_P).map(function(id){ return {id:id, n:msNorm(MS_P[id].label)}; });
  R.rows.forEach(function(r, ri){
    for(var i=0;i<r.ws.length;i++) for(var k=1;k<=5 && i+k<=r.ws.length;k++){
      var ww=r.ws.slice(i,i+k), gap=false; for(var q=1;q<ww.length;q++) if(ww[q].x0-ww[q-1].x1 > R.mh*1.6) gap=true; if(gap) break;
      var txt=msNorm(ww.map(function(w){ return w.t; }).join(" "));
      if(txt.length<4) continue;
      labs.forEach(function(L){ if(Math.abs(txt.length-L.n.length)>4) return; var s=msLabelSim(txt, L.n); if(s>=0.72) cands.push({id:L.id, s:s, ri:ri, i:i, k:k, ws:ww}); });
    }
  });
  cands.sort(function(a,b){ return b.s-a.s || b.k-a.k; });
  var used={}, got={};
  cands.forEach(function(c){
    if(got[c.id]) return; var side=MS_P[c.id].sec.side, cx=(c.ws[0].x0+c.ws[c.ws.length-1].x1)/2;
    if(side==="L" && c.ws[0].x0>pageW*0.55) return; if(side==="R" && c.ws[c.ws.length-1].x1<pageW*0.45) return;
    if(c.ws.some(function(w){ return used[w.x0+","+w.y0]; })) return;
    c.ws.forEach(function(w){ used[w.x0+","+w.y0]=1; });
    got[c.id]={id:c.id, s:c.s, x0:c.ws[0].x0, x1:c.ws[c.ws.length-1].x1, y0:Math.min.apply(null,c.ws.map(function(w){ return w.y0; })), y1:Math.max.apply(null,c.ws.map(function(w){ return w.y1; })), cy:R.rows[c.ri].cy};
  });
  return {got:got, mh:R.mh, rows:R.rows};
}
function msSideOrder(side){ var out=[]; MS_DEFS.forEach(function(s){ if(s.side===side) s.params.forEach(function(p){ out.push(p[0]); }); }); return out; }
function msFitRows(order, got){
  var pts=order.map(function(id, i){ return got[id]? [i, got[id].cy] : null; }).filter(Boolean);
  if(pts.length<4) return null;
  function fit(p){ var n=p.length, sx=0, sy=0, sxx=0, sxy=0; p.forEach(function(q){ sx+=q[0]; sy+=q[1]; sxx+=q[0]*q[0]; sxy+=q[0]*q[1]; }); var b=(n*sxy-sx*sy)/Math.max(1e-9,(n*sxx-sx*sx)); return {a:(sy-b*sx)/n, b:b}; }
  var f=fit(pts); var keep=pts.filter(function(q){ return Math.abs(q[1]-(f.a+f.b*q[0])) < Math.abs(f.b)*0.45; });
  if(keep.length>=4 && keep.length<pts.length) f=fit(keep);
  return f;
}
function msBinarize(canvas){
  var w=canvas.width, h=canvas.height, d=canvas.getContext("2d").getImageData(0,0,w,h).data, N=w*h, G=new Uint8Array(N), B=new Uint8Array(N), i, x, y;
  for(i=0;i<N;i++) G[i]=(d[i*4]*0.299+d[i*4+1]*0.587+d[i*4+2]*0.114)|0;
  var ii=new Uint32Array((w+1)*(h+1)), r=Math.max(8,Math.round(w/50));
  for(y=0;y<h;y++){ var rs=0, o1=(y+1)*(w+1), o0=y*(w+1); for(x=0;x<w;x++){ rs+=G[y*w+x]; ii[o1+x+1]=ii[o0+x+1]+rs; } }
  for(y=0;y<h;y++){ var y0=Math.max(0,y-r), y1=Math.min(h-1,y+r);
    for(x=0;x<w;x++){ var x0=Math.max(0,x-r), x1=Math.min(w-1,x+r), cnt=(x1-x0+1)*(y1-y0+1), s=ii[(y1+1)*(w+1)+x1+1]-ii[y0*(w+1)+x1+1]-ii[(y1+1)*(w+1)+x0]+ii[y0*(w+1)+x0];
      B[y*w+x]=(G[y*w+x]*cnt < s*0.82 && G[y*w+x]<200)?1:0; } }
  return {w:w, h:h, B:B};
}
function msLines(bin, axis, a0, a1, b0, b1, frac){
  var w=bin.w, B=bin.B, out=[], prof=[], i, k;
  a0=Math.max(0,Math.round(a0)); b0=Math.max(0,Math.round(b0)); a1=Math.min(axis==="v"? w-1 : bin.h-1, Math.round(a1)); b1=Math.min(axis==="v"? bin.h-1 : w-1, Math.round(b1));
  var span=Math.max(1,b1-b0+1);
  for(i=a0;i<=a1;i++){ var n=0; if(axis==="v"){ for(k=b0;k<=b1;k++) n+=B[k*w+i]; } else { var o=i*w; for(k=b0;k<=b1;k++) n+=B[o+k]; } prof.push(n/span); }
  for(i=0;i<prof.length;i++){ if(prof[i]<frac) continue; var s=i; while(i+1<prof.length && prof[i+1]>=frac*0.6) i++; out.push({c:a0+(s+i)/2, t:i-s+1}); }
  return out;
}
function msInk(bin, x0, y0, x1, y1){
  var w=bin.w, B=bin.B, n=0, sx=0, sy=0, sxx=0, syy=0, sxy=0, bx0=1e9, by0=1e9, bx1=-1, by1=-1, run=0, x, y;
  x0=Math.max(0,Math.round(x0)); y0=Math.max(0,Math.round(y0)); x1=Math.min(bin.w-1,Math.round(x1)); y1=Math.min(bin.h-1,Math.round(y1));
  for(y=y0;y<=y1;y++){ var cur=0, gap=0;
    for(x=x0;x<=x1;x++){ if(B[y*w+x]){ n++; sx+=x; sy+=y; sxx+=x*x; syy+=y*y; sxy+=x*y; if(x<bx0) bx0=x; if(x>bx1) bx1=x; if(y<by0) by0=y; if(y>by1) by1=y; cur+=1+gap; gap=0; if(cur>run) run=cur; } else if(cur){ gap++; if(gap>3){ cur=0; gap=0; } } } }
  var corr=0; if(n>5){ var vx=sxx/n-(sx/n)*(sx/n), vy=syy/n-(sy/n)*(sy/n), cv=sxy/n-(sx/n)*(sy/n); corr = vx>1 && vy>1 ? cv/Math.sqrt(vx*vy) : 0; }
  return {n:n, bw:bx1>=bx0? bx1-bx0+1 : 0, bh:by1>=by0? by1-by0+1 : 0, bx0:bx0, bx1:bx1, corr:corr, run:run, w:x1-x0+1, h:y1-y0+1};
}
function msCrop(src, x0, y0, x1, y1, scale, pad, bg){
  var w=Math.max(1,Math.round(x1-x0)), h=Math.max(1,Math.round(y1-y0)), c=document.createElement("canvas"); pad=pad||0;
  c.width=Math.round(w*scale)+pad*2; c.height=Math.round(h*scale)+pad*2; var g=c.getContext("2d");
  g.fillStyle=bg||"#fff"; g.fillRect(0,0,c.width,c.height); g.imageSmoothingQuality="high";
  g.drawImage(src, Math.round(x0), Math.round(y0), w, h, pad, pad, Math.round(w*scale), Math.round(h*scale));
  return c;
}
function msOcrCell(wk, canvas, white, psm){
  return wk.setParameters({tessedit_pageseg_mode:psm||"7", tessedit_char_whitelist:white||""}).then(function(){ return wk.recognize(canvas); }).then(function(r){
    var ws=(r.data.words||[]).filter(function(w){ return String(w.text||"").trim(); }).map(function(w){ return {t:String(w.text).trim(), x0:w.bbox.x0, x1:w.bbox.x1, c:(w.confidence||0)/100}; });
    return {text:String(r.data.text||"").trim(), conf:(r.data.confidence||0)/100, words:ws};
  });
}
function msCleanTok(t){ return String(t||"").replace(/^[.\-,'`]+/,"").replace(/[.\-,'`]+$/,"").replace(/^0(\d)/,"$1").replace(/\.{2,}/g,"."); }
function msReadCell(wk, Wn, cl, bin, prep, S){
  var ch=cl.y1-cl.y0, cw=cl.x1-cl.x0, iy=Math.max(5, ch*0.14), ix=Math.max(5, cw*0.012), p=S.pitch;
  var G=msGroups(bin, cl.x0+ix, cl.y0+iy, cl.x1-ix, cl.y1-iy, Math.round(p*0.42));
  var arrow = G.longRun > cw*0.12;
  var lines=S.hls.filter(function(l){ return Math.abs(l.c-cl.y0)<p*0.6 || Math.abs(l.c-cl.y1)<p*0.6; });
  if(!lines.length) lines=[{c:cl.y0-2, t:3}, {c:cl.y1+2, t:3}];
  var toks=[], dbg=[], slashOnly=false, seq=Promise.resolve();
  G.groups.forEach(function(g){ seq=seq.then(function(){
    if(arrow && g.onShaft>0.5) { dbg.push("head"); return; }        // arrowhead
    var net = Wn? msReadNumber(Wn, bin, Math.max(cl.x0+1, g.ax0-6), Math.min(cl.x1-1, g.ax1+6), cl.y0-p*0.3, cl.y1+p*0.3, cl.y0+2, cl.y1-2, lines, arrow? G.shafts : null) : null;
    var crop=msCrop(prep, g.ax0-8, cl.y0-p*0.22, g.ax1+8, cl.y1+p*0.22, 80/p, 18);
    return msOcrCell(wk, crop, "0123456789.~/", "7").then(function(o){
      var tt=msCleanTok(String(o.text||"").replace(/\s+/g,"")), td=msDigits(tt), nt=net? net.text : "", nd=msDigits(nt), t="", c=0;
      if(nd && nd===td){ t = nt.length>=tt.length? nt : tt; c = 0.55 + 0.42*Math.max(net.pmin, Math.min(1,o.conf||0)); }
      else if(nd && net.pmin>=0.9){ t=nt; c = (td && o.conf>=0.7)? 0.62 : 0.8; }
      else if(td && o.conf>=0.85){ t=tt; c=0.62; }
      else if(nd && (!td || net.pmin>=0.6)){ t=nt; c=0.3+0.3*net.pmin; }
      else if(td){ t=tt; c=0.25+0.3*o.conf; }
      dbg.push((nt||"·")+"|"+(tt||"·")+":"+(net? net.pmin.toFixed(2) : "-")+"/"+(o.conf||0).toFixed(2));
      if(!t){ if(net && net.parts.length && net.parts.every(function(q){ return q.kind==="slash"; })) slashOnly=true; return; }
      if(arrow && c<0.6 && msDigits(t).length<2) return;               // stray mark next to an arrow
      if(arrow) t=t.replace(/~/g,"");
      g.slashy = !arrow && Math.abs(g.corr)>0.85 && g.n < g.bw*g.bh*0.3 && g.bw>g.bh*0.5;
      if(g.slashy && !(msDigits(t).length>=2 && c>=0.8)){ slashOnly=true; return; }
      var lead=/^\//.test(t); t=t.replace(/^\/+|\/+$/g,"");
      var parts=t.split("/").filter(Boolean);
      parts.forEach(function(q, i){ q=msCleanTok(q); if(q && /\d/.test(q)) toks.push({t:q, cx:g.cx, c:c, slash:lead || i>0}); });
      if(!parts.length) slashOnly=true;
    });
  }); });
  return seq.then(function(){ if(toks.length) slashOnly=false; return {toks:toks, arrow:arrow, slashOnly:slashOnly, dbg:dbg.join("  "), groups:G.groups.length}; });
}
function msDigits(s){ return String(s||"").replace(/[^0-9]/g,""); }
function msExtract(prep, raw, words, onProg){
  var W=prep.width, H=prep.height, ws=msWords(words), F=msFindLabels(ws, W), got=F.got, res={rows:[], header:{}, found:Object.keys(got).length, total:Object.keys(MS_P).length, missing:[]};
  var bin=msBinarize(raw||prep), sides={};
  ["L","R"].forEach(function(side){
    var order=msSideOrder(side), fit=msFitRows(order, got); if(!fit) return;
    var pitch=Math.abs(fit.b), ids=order.filter(function(id){ return got[id]; });
    var lx0=Math.min.apply(null, ids.map(function(id){ return got[id].x0; })), lx1=Math.max.apply(null, ids.map(function(id){ return got[id].x1; }));
    var yTop=fit.a-pitch*0.5, yBot=fit.a+fit.b*(order.length-1)+pitch*0.5;
    var vls=msLines(bin, "v", side==="L"? 0 : W*0.4, side==="L"? W*0.62 : W-1, yTop, yBot, 0.5);
    var lxs=ids.map(function(id){ return got[id].x0; }).sort(function(a,b){ return a-b; }), lxm=lxs[lxs.length>>1]; lx0=Math.max(lx0, lxm-3);
    var parL=vls.filter(function(l){ return l.c<lx0; }).pop(), valL=vls.find(function(l){ return l.c>lx1-4; }), valR=valL? vls.find(function(l){ return l.c>valL.c+pitch*2; }) : null;
    var vx0 = valL? valL.c+valL.t/2+2 : lx1+pitch*0.4, vx1 = valR? valR.c-valR.t/2-2 : vx0+(lx1-lx0)*1.05;
    var px0 = parL? parL.c+parL.t/2+2 : lx0-pitch*0.2;
    var hls=msLines(bin, "h", yTop-pitch, yBot+pitch, px0+4, vx0-6, 0.55);
    var funcX0 = (function(){ var l=parL? vls.filter(function(x){ return x.c<parL.c-pitch; }).pop() : null; return l? l.c+l.t/2+2 : Math.max(0, px0-(lx1-lx0)*0.75); })();
    sides[side]={fit:fit, pitch:pitch, vx0:vx0, vx1:vx1, px0:px0, fx0:funcX0, hls:hls, vls:vls, order:order};
  });
  res.sides={}; Object.keys(sides).forEach(function(k){ var s=sides[k]; res.sides[k]={pitch:+s.pitch.toFixed(1), vx0:Math.round(s.vx0), vx1:Math.round(s.vx1), px0:Math.round(s.px0), fx0:Math.round(s.fx0), hl:s.hls.length, vl:s.vls.length, vls:s.vls.map(function(l){ return Math.round(l.c); })}; });
  var cells=[];
  Object.keys(MS_P).forEach(function(id){
    var P=MS_P[id], S=sides[P.sec.side]; if(!S){ res.missing.push(id); return; }
    var idx=S.order.indexOf(id), cy = got[id]? got[id].cy : S.fit.a+S.fit.b*idx;
    if(!got[id]) res.missing.push(id);
    var up=S.hls.filter(function(l){ return l.c<cy-S.pitch*0.15 && l.c>cy-S.pitch*0.95; }).pop(), dn=S.hls.find(function(l){ return l.c>cy+S.pitch*0.15 && l.c<cy+S.pitch*0.95; });
    var y0 = up? up.c+up.t/2+1 : cy-S.pitch*0.5, y1 = dn? dn.c-dn.t/2-1 : cy+S.pitch*0.5;
    cells.push({id:id, P:P, x0:S.vx0, x1:S.vx1, y0:y0, y1:y1, cy:cy, typed:!!got[id], lab:got[id]||null, S:S});
  });
  var wkP=tessWorker(), out=res.rows, netP=msDigitNet().catch(function(){ return null; });
  function pageWordsIn(x0, y0, x1, y1){ return ws.filter(function(w){ var cx=(w.x0+w.x1)/2; return cx>x0 && cx<x1 && w.cy>y0 && w.cy<y1; }); }
  function cropUrl(x0, y0, x1, y1){ var sc=Math.min(1, 520/Math.max(1,x1-x0)); return msCrop(raw||prep, x0, y0, x1, y1, sc, 0).toDataURL("image/jpeg", 0.72); }
  var seq=Promise.resolve(), done=0;
  cells.forEach(function(cl){
    seq=seq.then(function(){
      var ch=cl.y1-cl.y0, cw=cl.x1-cl.x0, iy=Math.max(5, ch*0.14), ix=Math.max(5, cw*0.012);
      var ink=msInk(bin, cl.x0+ix, cl.y0+iy, cl.x1-ix, cl.y1-iy);
      var row={id:cl.id, label:cl.P.label, sec:cl.P.sec.id, staged:cl.P.staged, check:cl.P.check, typed:cl.typed, vals:cl.P.staged? ["","",""] : [""], extra:"", same:false, conf:0.95, state:"blank", ocr:"", page:"",
        box:[Math.round(cl.x0),Math.round(cl.y0),Math.round(cl.x1),Math.round(cl.y1)], ink:{n:ink.n, bw:ink.bw, corr:+ink.corr.toFixed(2), run:ink.run}};
      row.crop = cropUrl(cl.x0-4, cl.y0-3, cl.x1+4, cl.y1+3);
      out.push(row);
      var minInk=Math.max(25, cw*ch*0.004);
      if(ink.n<minInk){ done++; return; } // empty cell
      var pw=pageWordsIn(cl.x0, cl.y0, cl.x1, cl.y1); row.page=pw.map(function(w){ return w.t; }).join(" ");
      var diag = Math.abs(ink.corr)>0.8 && ink.bw>cw*0.1 && ink.n < ink.bw*ink.bh*0.25;
      var arrow = ink.run > cw*0.17;
      return Promise.all([wkP, netP]).then(function(rs){
        var wk=rs[0], Wn=rs[1];
        var pageAlpha = pw.filter(function(w){ return /[a-z]{3,}/i.test(w.t) && w.c>=0.4; }); // a word ("NONE") — not a number
        if(cl.P.check){
          var isSlash = Math.abs(ink.corr)>0.9 && ink.bw>cw*0.1;
          if(isSlash){ row.state="na"; row.conf=0.75; }
          else { row.state="check"; row.vals=["yes"]; row.conf=Math.abs(ink.corr)<0.85? 0.7 : 0.5; }
          done++; if(onProg) onProg(done, cells.length); return;
        }
        if(pageAlpha.length && !msDigits(row.page)){ row.state="text"; row.vals[0]=pageAlpha.map(function(w){ return w.t; }).join(" "); row.conf=Math.min(0.9, pageAlpha[0].c); done++; if(onProg) onProg(done, cells.length); return; }
        return msReadCell(wk, Wn, cl, bin, prep, cl.S).then(function(rc){
          done++; if(onProg) onProg(done, cells.length);
          row.ocr=rc.dbg; row.arrow=rc.arrow;
          var toks=rc.toks;
          if(!toks.length){
            if(rc.slashOnly || diag || ink.bw<cw*0.5){ row.state="na"; row.conf=(rc.slashOnly||diag)? 0.8 : 0.5; } else { row.state="unread"; row.conf=0.2; }
            return;
          }
          row.state="read";
          if(!cl.P.staged){ row.vals=[toks.filter(function(t){ return !t.slash; }).map(function(t){ return t.t; }).join(" ") || toks[0].t]; }
          else {
            var main=toks.filter(function(t){ return !t.slash; }), sl=toks.filter(function(t){ return t.slash; }), vals=["","",""], extra=[];
            if(main.length>3){ extra=main.slice(3).map(function(t){ return t.t; }); main=main.slice(0,3); }
            if(main.length===3) main.forEach(function(t,i){ vals[i]=t.t; });
            else main.forEach(function(t){ var third=Math.min(2,Math.max(0,Math.floor(t.cx*3))); if(main.length===1 && third===1) third=0; while(third<3 && vals[third]) third++; if(third>2) third=vals.indexOf(""); if(third>=0) vals[third]=t.t; });
            sl.forEach(function(t){ extra.push(t.t); });
            if(rc.arrow && main.length===1 && main[0].cx>0.25 && main[0].cx<0.75){ vals=[main[0].t, main[0].t, main[0].t]; row.same=true; }
            else if(rc.arrow && main.length===2){ vals=[main[0].t, "", main[1].t]; }
            row.vals=vals; row.extra=extra.join(" ");
          }
          var c=Math.min.apply(null, toks.map(function(t){ return t.c; }));
          if(rc.arrow) c*=0.9;
          row.conf=+c.toFixed(2);
        });
      });
    });
  });
  // header (handwritten part number, machine, date) and the core-pull margin note
  seq=seq.then(function(){ return wkP; }).then(function(wk){
    var hdr=msHeaderBoxes(ws, W, F, sides);
    res.headerBoxes=hdr;
    return ["partNumber","machine","date"].reduce(function(p, k){ return p.then(function(){
      var b=hdr[k]; if(!b) return;
      var c=msCrop(prep, b[0], b[1], b[2], b[3], 1.2, 14);
      var wl = k==="date"? "0123456789/-." : k==="machine"? "0123456789-#" : "";
      return msOcrCell(wk, c, wl, "7").then(function(o){
        var pw=pageWordsIn(b[0], b[1], b[2], b[3]).map(function(w){ return w.t; }).join(" ");
        var v=o.text.replace(/\s+/g," ").trim(); if(k==="partNumber") v=v.replace(/[^A-Za-z0-9 \-\/.#]/g,"").trim();
        if(k==="date") v=msDate(v);
        var conf=Math.min(0.9,(o.conf||0)*(msNorm(pw)===msNorm(v)? 1.2 : 0.85)), nv="";
        return netP.then(function(Wn){
          if(Wn && k!=="partNumber"){
            var nr=msReadNumber(Wn, bin, b[0], b[2], b[1], b[3], b[1], b[3], null, null);
            if(nr){ nv=nr.parts.map(function(q){ return q.kind==="digit"? q.ch : q.kind==="slash"? "/" : q.kind==="tilde"? "-" : q.kind==="dot"? "." : ""; }).join("").replace(/^[\/.\-]+|[\/.\-]+$/g,"");
              var okShape = k==="date"? /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(nv) : /^\d+(-\d+)?$/.test(nv);
              if(okShape && nr.pmin>=0.6){ if(msDigits(nv)===msDigits(v)) conf=Math.max(conf, 0.9); else { v=nv; conf=0.45+0.3*nr.pmin; } }
            }
          }
          res.header[k]={value:v, conf:+conf.toFixed(2), ocr:o.text, net:nv, page:pw, crop:cropUrl(b[0], b[1], b[2], b[3])};
        });
      });
    }); }, Promise.resolve()).then(function(){
      var L=sides.L; if(!L) return;
      var e0=L.order.indexOf("ej_strokes"), e1=L.order.indexOf("ej_back_speed");
      var y0=L.fit.a+L.fit.b*e0+L.pitch*0.45, y1=L.fit.a+L.fit.b*e1+L.pitch*0.5, x0=L.fx0, x1=L.px0-4;
      var pw=pageWordsIn(x0, y0, x1, y1).filter(function(w){ return !/^ejection$/i.test(w.t); });
      var ink=msInk(bin, x0+4, y0+4, x1-4, y1-4);
      res.corePull={value:"", conf:0.3, crop:cropUrl(x0, y0, x1+6, y1), ink:ink.n};
      if(ink.n<60) { res.corePull.conf=0.95; return; }
      var c=msCrop(prep, x0, y0, x1, y1, 1.4, 14);
      return msOcrCell(wk, c, "", "6").then(function(o){
        res.corePull.ocr=o.text; res.corePull.page=pw.map(function(w){ return w.t; }).join(" ");
        res.corePull.value=msCoreGuess(o.text);
        res.corePull.conf=0.35;
      });
    });
  }).then(function(){
    return wkP.then(function(wk){ return wk.setParameters({tessedit_char_whitelist:"", tessedit_pageseg_mode:"6"}); });
  }, function(e){ return wkP.then(function(wk){ return wk.setParameters({tessedit_char_whitelist:"", tessedit_pageseg_mode:"6"}); }).then(function(){ throw e; }); });
  return seq.then(function(){ return res; });
}
function msDate(v){ var m=String(v||"").replace(/\s+/g,"").match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/); return m? m[1]+"/"+m[2]+"/"+m[3] : String(v||"").trim(); }
function msCoreGuess(t){
  var s=String(t||"").replace(/[|_~=«»]/g," ").split(/\n/).map(function(l){ return l.replace(/\s+/g," ").trim(); }).filter(function(l){ return /[a-z0-9]/i.test(l); });
  return s.join(" · ");
}
function msHeaderBoxes(ws, W, F, sides){
  var out={}, find=function(re){ return ws.filter(function(w){ return re.test(w.t); }).sort(function(a,b){ return a.cy-b.cy; })[0]; };
  var num=find(/^number:?$/i), mach=find(/^machine:?$/i), date=find(/^date:?$/i);
  var tops=[sides.L, sides.R].filter(Boolean).map(function(S){ return S.fit.a-S.pitch*1.6; }), topY = tops.length? Math.min.apply(null, tops) : W*0.2;
  var H=F.mh*3.2;
  function box(lab, x1){ if(!lab) return null; var h=lab.y1-lab.y0; return [lab.x1+6, lab.y0-h*0.9, Math.min(W-2, x1), Math.min(lab.y1+h*0.45, topY)]; }
  if(num) out.partNumber=box(num, mach? mach.x0-10 : W*0.55);
  if(mach) out.machine=box(mach, date? date.x0-10 : W*0.8);
  if(date) out.date=box(date, Math.min(W-2, date.x1+(date.x1-date.x0)*3.2));
  return out;
}
function msGroups(bin, x0, y0, x1, y1, gap){
  var w=bin.w, B=bin.B, x, y, k; x0=Math.max(0,Math.round(x0)); y0=Math.max(0,Math.round(y0)); x1=Math.min(bin.w-1,Math.round(x1)); y1=Math.min(bin.h-1,Math.round(y1));
  var cw=x1-x0+1, ch=y1-y0+1, M=new Uint8Array(cw*ch), longRun=0, L=Math.max(40, Math.round(cw*0.1)), shafts=[];
  for(y=0;y<ch;y++){ for(x=0;x<cw;x++) M[y*cw+x]=B[(y0+y)*w+x0+x]; }
  for(y=0;y<ch;y++){ x=0; while(x<cw){ if(!M[y*cw+x]){ x++; continue; } var s=x; while(x<cw && (M[y*cw+x] || (x+2<cw && (M[y*cw+x+1]||M[y*cw+x+2])))) x++; if(x-s>=L){ if(y>ch*0.2 && y<ch*0.8){ if(x-s>longRun) longRun=x-s; shafts.push([s,x-1]); } for(k=s;k<x;k++) M[y*cw+k]=2; } } }
  // a little vertical halo around removed shafts (arrow shaft is 2-4 px thick)
  for(y=0;y<ch;y++) for(x=0;x<cw;x++) if(M[y*cw+x]===2){ for(k=-3;k<=3;k++){ var yy=y+k; if(yy>=0 && yy<ch && M[yy*cw+x]===1) M[yy*cw+x]=3; } }
  var col=new Uint16Array(cw); for(x=0;x<cw;x++){ var n=0; for(y=0;y<ch;y++) if(M[y*cw+x]===1) n++; col[x]=n; }
  var groups=[], cur=null, lastInk=-1e9;
  for(x=0;x<cw;x++){ if(col[x]<1) continue; if(cur && x-lastInk<=gap){ cur.x1=x; } else { cur={x0:x, x1:x}; groups.push(cur); } lastInk=x; }
  groups.forEach(function(g){
    var n=0, sx=0, sy=0, sxx=0, syy=0, sxy=0, by0=1e9, by1=-1;
    for(y=0;y<ch;y++) for(x=g.x0;x<=g.x1;x++) if(M[y*cw+x]===1){ n++; sx+=x; sy+=y; sxx+=x*x; syy+=y*y; sxy+=x*y; if(y<by0) by0=y; if(y>by1) by1=y; }
    var vx=n? sxx/n-(sx/n)*(sx/n) : 0, vy=n? syy/n-(sy/n)*(sy/n) : 0, cv=n? sxy/n-(sx/n)*(sy/n) : 0;
    g.n=n; g.corr = vx>1&&vy>1? cv/Math.sqrt(vx*vy) : 0; g.bh=by1-by0+1; g.bw=g.x1-g.x0+1; g.by0=by0; g.by1=by1;
    g.ax0=x0+g.x0; g.ax1=x0+g.x1; g.cx=(g.x0+g.x1)/2/cw;
    var on=0, tot=0; for(x=g.x0;x<=g.x1;x++){ if(!col[x]) continue; tot++; if(shafts.some(function(r){ return x>=r[0]-2 && x<=r[1]+2; })) on++; } g.onShaft = tot? on/tot : 0;
  });
  return {groups:groups.filter(function(g){ return g.n>=Math.max(18, ch*0.6); }), longRun:longRun, cw:cw, ch:ch, shafts:shafts.map(function(r){ return [x0+r[0], x0+r[1]]; })};
}
function msRowText(r, P){
  if(!r) return ""; var v=(r.vals||[]).map(function(x){ return String(x||"").trim(); });
  if(P && P.check) return msIsCheckOn(v[0])? "✓" : "";
  if(!P || !P.staged) return v[0]||"";
  if(r.same && v[0]) return v[0]+" (all)";
  while(v.length && !v[v.length-1]) v.pop();
  var s=v.map(function(x){ return x||"–"; }).join(" / ");
  if(String(r.extra||"").trim()) s+=(s?" / ":"")+String(r.extra).trim();
  return s;
}
function msReviewModel(results, job){
  var rows={}, order=[], hdr={}, core=null, rot=0, found=0, total=0, screens=[], notes=[];
  results.forEach(function(res){
    rot=res.rot||rot; if(res.kind==='screen'){ found+=res.found||0; total+=res.total||0; } else { found=Math.max(found,res.found||0); total=res.total||total; }
    if(res.kind==='screen'){ screens.push(res.screen); if(res.notes) notes.push({text:res.notes, conf:res.noteConf||0}); }
    (res.rows||[]).forEach(function(r){
      if(res.kind==='screen' && res.screen){ r.sid=res.screen.id; r.stitle=res.screen.title; }   // v2.9.0: which screen the value came from (Temperatures / Pressures & speeds fill)
      var ex=rows[r.id], val=r.state==="read"||r.state==="text"||r.state==="check";
      if(!ex){ rows[r.id]=r; order.push(r.id); return; }
      var exVal=ex.state==="read"||ex.state==="text"||ex.state==="check";
      var act=function(x){ return /^actual temperature/.test(x.ocr||""); };   // v2.8.3: a set point (TEMP. SETTING) beats a monitor actual reading
      if(val && exVal && act(ex)!==act(r)){ if(act(ex)) rows[r.id]=r; return; }
      if(val && (!exVal || r.conf>ex.conf)) rows[r.id]=r;
    });
    Object.keys(res.header||{}).forEach(function(k){ var h=res.header[k]; if(h && h.value && (!hdr[k] || h.conf>hdr[k].conf)) hdr[k]=h; });
    if(res.corePull && (!core || (res.corePull.value && !core.value))) core=res.corePull;
  });
  var cur=msNormalize(job && job.machineSettings);
  var list=[];
  MS_DEFS.forEach(function(sec){ sec.params.forEach(function(p){
    var r=rows[p[0]]; if(!r) return;
    var has = r.state==="read"||r.state==="text"||r.state==="check";
    var prev = msRowText(cur.rows[p[0]], MS_P[p[0]]);
    list.push({id:p[0], label:MS_P[p[0]].label, sec:sec.title, staged:sec.staged, check:MS_P[p[0]].check, vals:r.vals.slice(), extra:r.extra||"", same:!!r.same, arrow:!!r.arrow,
      conf:has? r.conf : (r.state==="unread"? 0.2 : r.conf), state:r.state, crop:r.crop||"", typed:r.typed, prev:prev, ocr:r.ocr||"", mean:r.mean||"", sid:r.sid||"", stitle:r.stitle||"",
      selected: has && r.conf>=0.6});
    // the job already has a different value here: never pre-check — Allen decides
    var it=list[list.length-1], nowT=msRowText({vals:it.vals, extra:it.extra, same:it.same}, MS_P[p[0]]);
    if(has && prev && nowT && prev!==nowT){ it.differs=true; it.selected=false; }
  }); });
  var coreItem = core && core.ink>=60 ? {value:core.value||"", conf:core.conf||0.3, crop:core.crop||"", selected:false, prev:cur.corePull||""} : null;
  var M={rows:list, header:hdr, corePull:coreItem, rot:rot, found:found, total:total};
  if(screens.length){ M.screen=(function(){ var c={}, o=[]; screens.forEach(function(x){ if(!c[x.title]){ c[x.title]=0; o.push(x.title); } c[x.title]++; }); return o.map(function(t){ return t+(c[t]>1? " ×"+c[t] : ""); }).join(" + "); })(); M.kind="screen"; M.screenIds=screens.map(function(x){ return {id:x.id||"", title:x.title||""}; });
    if(results.some(function(r){ return r.kind!=="screen"; })) M.kind="mixed"; }
  if(notes.length){ var cn=msNormalize(job && job.machineSettings).notes||""; M.screenNotes={value:notes.map(function(n){ return n.text; }).join("\n"), conf:Math.min.apply(null, notes.map(function(n){ return n.conf; })), selected:true, prev:cn};
    if(cn.indexOf(M.screenNotes.value)>=0) M.screenNotes.selected=false; }
  if(results.some(function(r){ return r && r.robot; })) M.robot=rbReviewModel(results, job);   // v2.9.7 robot QuickEditor steps
  return M;
}
var msNetP=null;
function msDigitNet(){
  if(msNetP) return msNetP;
  msNetP = fetch(MS_DIGITS_URL).then(function(r){ if(!r.ok) throw new Error("digits model "+r.status); return r.json(); }).then(function(js){
    var W={}; Object.keys(js).forEach(function(k){ var t=js[k], b=atob(t.q), a=new Float32Array(b.length); for(var i=0;i<b.length;i++){ var v=b.charCodeAt(i); a[i]=(v>127? v-256 : v)*t.scale; } W[k]={a:a, shape:t.shape}; });
    return W;
  }).catch(function(e){ msNetP=null; throw e; });
  return msNetP;
}
function msConv(inp, C, H, Wd, w, b, O, K){ // valid conv + relu
  var oh=H-K+1, ow=Wd-K+1, out=new Float32Array(O*oh*ow);
  for(var o=0;o<O;o++) for(var y=0;y<oh;y++) for(var x=0;x<ow;x++){
    var s=b[o];
    for(var c=0;c<C;c++){ var wo=((o*C+c)*K)*K, io=c*H*Wd; for(var ky=0;ky<K;ky++){ var ii=io+(y+ky)*Wd+x, wi=wo+ky*K; for(var kx=0;kx<K;kx++) s+=inp[ii+kx]*w[wi+kx]; } }
    out[(o*oh+y)*ow+x]= s>0? s : 0;
  }
  return {a:out, h:oh, w:ow};
}
function msPool(inp, C, H, Wd){ var oh=H>>1, ow=Wd>>1, out=new Float32Array(C*oh*ow); for(var c=0;c<C;c++) for(var y=0;y<oh;y++) for(var x=0;x<ow;x++){ var i=c*H*Wd+(2*y)*Wd+2*x; out[(c*oh+y)*ow+x]=Math.max(inp[i],inp[i+1],inp[i+Wd],inp[i+Wd+1]); } return {a:out, h:oh, w:ow}; }
function msClassify(W, img){ // img: Float32Array(784) → 11 probabilities (0-9, 10 = not a digit)
  var a=msConv(img, 1, 28, 28, W["c1.weight"].a, W["c1.bias"].a, 16, 5); a=msPool(a.a, 16, a.h, a.w);
  a=msConv(a.a, 16, a.h, a.w, W["c2.weight"].a, W["c2.bias"].a, 32, 5); a=msPool(a.a, 32, a.h, a.w);
  var f=a.a, w1=W["f1.weight"].a, b1=W["f1.bias"].a, h=new Float32Array(64), i, k;
  for(i=0;i<64;i++){ var s=b1[i]; for(k=0;k<f.length;k++) s+=f[k]*w1[i*f.length+k]; h[i]=s>0? s : 0; }
  var w2=W["f2.weight"].a, b2=W["f2.bias"].a, z=new Float32Array(11), mx=-1e9;
  for(i=0;i<11;i++){ var t=b2[i]; for(k=0;k<64;k++) t+=h[k]*w2[i*64+k]; z[i]=t; if(t>mx) mx=t; }
  var sum=0; for(i=0;i<11;i++){ z[i]=Math.exp(z[i]-mx); sum+=z[i]; } for(i=0;i<11;i++) z[i]/=sum;
  return z;
}
function msNorm28(mask, mw, x0, y0, x1, y1){
  var w=x1-x0+1, h=y1-y0+1, s=20/Math.max(w,h), nw=Math.max(1,Math.round(w*s)), nh=Math.max(1,Math.round(h*s));
  var src=document.createElement("canvas"); src.width=w; src.height=h; var sg=src.getContext("2d"), id=sg.createImageData(w,h);
  for(var y=0;y<h;y++) for(var x=0;x<w;x++){ var v=mask[(y0+y)*mw+x0+x]? 255 : 0; var p=(y*w+x)*4; id.data[p]=id.data[p+1]=id.data[p+2]=v; id.data[p+3]=255; }
  sg.putImageData(id,0,0);
  var dc=document.createElement("canvas"); dc.width=nw; dc.height=nh; var dg=dc.getContext("2d"); dg.imageSmoothingEnabled=true; dg.imageSmoothingQuality="medium"; dg.drawImage(src,0,0,nw,nh);
  var dd=dg.getImageData(0,0,nw,nh).data, a=new Float32Array(nw*nh), m=0, cx=0, cy=0;
  for(var i=0;i<nw*nh;i++){ a[i]=dd[i*4]/255; m+=a[i]; cx+=a[i]*(i%nw); cy+=a[i]*Math.floor(i/nw); }
  cx=m? cx/m : nw/2; cy=m? cy/m : nh/2;
  var ox=Math.min(Math.max(Math.round(14-cx),0),28-nw), oy=Math.min(Math.max(Math.round(14-cy),0),28-nh), out=new Float32Array(784);
  for(var yy=0;yy<nh;yy++) for(var xx=0;xx<nw;xx++) out[(oy+yy)*28+ox+xx]=a[yy*nw+xx];
  return out;
}
function msReadNumber(W, bin, gx0, gx1, y0, y1, yIn0, yIn1, lines, arrow){
  var w=bin.w, B=bin.B, x0=Math.max(0,Math.round(gx0)), x1=Math.min(bin.w-1,Math.round(gx1)), Y0=Math.max(0,Math.round(y0)), Y1=Math.min(bin.h-1,Math.round(y1));
  var cw=x1-x0+1, ch=Y1-Y0+1, M=new Uint8Array(cw*ch), x, y, k;
  for(y=0;y<ch;y++) for(x=0;x<cw;x++) M[y*cw+x]=B[(Y0+y)*w+x0+x];
  // drop table rules (known line bands) and arrow shafts (long horizontal runs)
  // table rules: rows that are (almost) all ink across the crop, and runs that run off the crop edge
  var lineRow=new Uint8Array(ch);
  for(y=0;y<ch;y++){ var n0=0; for(x=0;x<cw;x++) n0+=M[y*cw+x]; if(n0>=cw*0.85) lineRow[y]=1; }
  for(y=0;y<ch;y++){ if(lineRow[y] || (y>0 && lineRow[y-1] && y<ch-1 && lineRow[y+1])) { for(x=0;x<cw;x++) M[y*cw+x]=0; } }
  for(y=0;y<ch;y++){ if(M[y*cw]){ for(x=0;x<cw && M[y*cw+x];x++); if(x>=8) for(k=0;k<x;k++) M[y*cw+k]=0; } if(M[y*cw+cw-1]){ for(x=cw-1;x>=0 && M[y*cw+x];x--); if(cw-1-x>=8) for(k=x+1;k<cw;k++) M[y*cw+k]=0; } }
  var L=Math.max(28, Math.round((yIn1-yIn0)*1.1)), LV=Math.round((yIn1-yIn0)*1.15);
  for(x=0;x<cw;x++){ y=0; while(y<ch){ if(!M[y*cw+x]){ y++; continue; } var sv=y; while(y<ch && M[y*cw+x]) y++; if(y-sv>=LV) for(k=sv;k<y;k++) M[k*cw+x]=0; } } // cell borders
  var shafts=[]; for(y=0;y<ch;y++){ x=0; while(x<cw){ if(!M[y*cw+x]){ x++; continue; } var s=x; while(x<cw && M[y*cw+x]) x++; if(x-s>=L){ for(k=s;k<x;k++) M[y*cw+k]=0; if(arrow && y+Y0>yIn0+3 && y+Y0<yIn1-3) shafts.push([s,x-1]); } } }
  (arrow||[]).forEach(function(r){ var a=r[0]-x0, b=r[1]-x0; if(b>=0 && a<cw) shafts.push([Math.max(0,a), Math.min(cw-1,b)]); });
  // connected components (8-neighbour)
  var lab=new Int32Array(cw*ch), comps=[], st=[];
  for(var i0=0;i0<cw*ch;i0++){ if(!M[i0] || lab[i0]) continue; var c={id:comps.length+1, n:0, x0:1e9, y0:1e9, x1:-1, y1:-1, inIn:0, sx:0, sy:0, sxx:0, syy:0, sxy:0}; comps.push(c); lab[i0]=c.id; st.push(i0);
    while(st.length){ var p=st.pop(), px=p%cw, py=(p-px)/cw; c.n++; c.sx+=px; c.sy+=py; c.sxx+=px*px; c.syy+=py*py; c.sxy+=px*py; if(px<c.x0) c.x0=px; if(px>c.x1) c.x1=px; if(py<c.y0) c.y0=py; if(py>c.y1) c.y1=py; if(py+Y0>=yIn0 && py+Y0<=yIn1) c.inIn++;
      for(var dy=-1;dy<=1;dy++) for(var dx=-1;dx<=1;dx++){ var nx=px+dx, ny=py+dy; if(nx<0||ny<0||nx>=cw||ny>=ch) continue; var q=ny*cw+nx; if(M[q] && !lab[q]){ lab[q]=c.id; st.push(q); } } } }
  comps=comps.filter(function(c){ if(shafts.length){ var on=0; for(var xx=c.x0;xx<=c.x1;xx++) if(shafts.some(function(r){ return xx>=r[0]-3 && xx<=r[1]+3; })) on++; if(on>(c.x1-c.x0+1)*0.5) return false; } return c.n>=8 && c.inIn>=c.n*0.45; }); // must touch the row itself (not a neighbour's tail)
  if(!comps.length) return null;
  comps.forEach(function(c){ var vx=c.sxx/c.n-(c.sx/c.n)*(c.sx/c.n), vy=c.syy/c.n-(c.sy/c.n)*(c.sy/c.n), cv=c.sxy/c.n-(c.sx/c.n)*(c.sy/c.n); c.corr = vx>1&&vy>1? cv/Math.sqrt(vx*vy) : 0; });
  var hs=comps.filter(function(c){ return c.n>=25; }).map(function(c){ return c.y1-c.y0+1; }).sort(function(a,b){ return a-b; }), dh=Math.min(hs.length? hs[hs.length>>1] : 1e9, (yIn1-yIn0)*0.75);
  // merge pieces of one digit that overlap in x (a "5" drawn in two strokes)
  comps.sort(function(a,b){ return a.x0-b.x0; });
  var merged=[];
  comps.forEach(function(c){ var m=merged[merged.length-1]; if(m && c.n>=8 && m.n>=8){ var ov=Math.min(m.x1,c.x1)-Math.max(m.x0,c.x0)+1, nar=Math.min(m.x1-m.x0+1, c.x1-c.x0+1); if(ov>nar*0.55 && !(c.n<dh*dh*0.12 && c.y0>m.y1-dh*0.35)){ m.ids.push(c.id); m.n+=c.n; m.x0=Math.min(m.x0,c.x0); m.x1=Math.max(m.x1,c.x1); m.y0=Math.min(m.y0,c.y0); m.y1=Math.max(m.y1,c.y1); return; } } c.ids=[c.id]; merged.push(c); });
  for(var gi=0; gi<merged.length-1; gi++){
    var A=merged[gi], Bc=merged[gi+1], gap=Bc.x0-A.x1-1, wA=A.x1-A.x0+1, wB=Bc.x1-Bc.x0+1;
    if(gap>dh*0.15 || Math.max(wA,wB)>dh*0.9 || Math.min(wA,wB)>dh*0.5) continue;
    var mk=function(cc){ var m2=new Uint8Array(cw*ch); for(var yy=cc.y0;yy<=cc.y1;yy++) for(var xx=cc.x0;xx<=cc.x1;xx++){ var li=lab[yy*cw+xx]; if(li && cc.ids.indexOf(li)>=0) m2[yy*cw+xx]=1; } return m2; };
    var U={ids:A.ids.concat(Bc.ids), n:A.n+Bc.n, x0:A.x0, x1:Bc.x1, y0:Math.min(A.y0,Bc.y0), y1:Math.max(A.y1,Bc.y1), corr:0};
    var pu=msClassify(W, msNorm28(mk(U), cw, U.x0, U.y0, U.x1, U.y1)), pa=msClassify(W, msNorm28(mk(A), cw, A.x0, A.y0, A.x1, A.y1)), pb=msClassify(W, msNorm28(mk(Bc), cw, Bc.x0, Bc.y0, Bc.x1, Bc.y1));
    var mu=Math.max.apply(null, Array.prototype.slice.call(pu,0,10)), ma=Math.max.apply(null, Array.prototype.slice.call(pa,0,10)), mb=Math.max.apply(null, Array.prototype.slice.call(pb,0,10));
    if(mu>=0.9 && (mu>ma*mb || (gap<=2 && Math.min(wA,wB)<dh*0.35))){ merged.splice(gi, 2, U); gi--; }
  }
  var out=[], self=null;
  merged.forEach(function(c){
    var cwid=c.x1-c.x0+1, chei=c.y1-c.y0+1;
    if(c.n < dh*dh*0.16 && chei<dh*0.45 && cwid<dh*0.6){ out.push({ch:".", p:0.7, kind:"dot", x0:c.x0, y0:c.y0, y1:c.y1}); return; }
    if(chei<dh*0.5 && cwid>chei*1.6){ out.push({ch:"~", p:0.6, kind:"tilde", x0:c.x0}); return; }
    if(merged.length>1 && chei>dh*1.2 && cwid>chei*0.3 && Math.abs(c.corr)>0.7 && c.n<cwid*chei*0.3){ out.push({ch:"/", p:0.8, kind:"slash", x0:c.x0}); return; }
    // touching digits: split wide blobs at the thinnest columns
    var parts=Math.max(1, Math.round(cwid/(dh*0.78))); if(cwid<dh*1.15) parts=1;
    var mask=new Uint8Array(cw*ch); for(var yy=c.y0;yy<=c.y1;yy++) for(var xx=c.x0;xx<=c.x1;xx++){ var li=lab[yy*cw+xx]; if(li && c.ids.indexOf(li)>=0) mask[yy*cw+xx]=1; }
    var cuts=[c.x0];
    if(parts>1){ var col=[]; for(var xx2=c.x0;xx2<=c.x1;xx2++){ var n=0; for(var yy2=c.y0;yy2<=c.y1;yy2++) n+=mask[yy2*cw+xx2]; col.push(n); }
      for(var pi=1;pi<parts;pi++){ var tgt=Math.round(cwid*pi/parts), best=tgt, bv=1e9; for(var d=-Math.round(dh*0.25);d<=Math.round(dh*0.25);d++){ var t=tgt+d; if(t<=2||t>=cwid-2) continue; if(col[t]<bv){ bv=col[t]; best=t; } } cuts.push(c.x0+best); } }
    cuts.push(c.x1+1);
    for(var q2=0;q2<cuts.length-1;q2++){
      var a0=cuts[q2], a1=cuts[q2+1]-1, b0=1e9, b1=-1; for(var y3=c.y0;y3<=c.y1;y3++) for(var x3=a0;x3<=a1;x3++) if(mask[y3*cw+x3]){ if(y3<b0) b0=y3; if(y3>b1) b1=y3; }
      if(b1<0) continue;
      var pr=msClassify(W, msNorm28(mask, cw, a0, b0, a1, b1)), bi=0; for(var z=1;z<11;z++) if(pr[z]>pr[bi]) bi=z;
      var alt=-1; for(var z2=0;z2<10;z2++) if(z2!==bi && (alt<0 || pr[z2]>pr[alt])) alt=z2;
      out.push({ch: bi===10? "" : String(bi), p:pr[bi], alt:String(alt), pa:pr[alt], kind: bi===10? "junk" : "digit", x0:a0, h:b1-b0+1});
    }
  });
  out.sort(function(a,b){ return a.x0-b.x0; });
  if(arrow){ // arrowheads break into short strokes: keep only full-height characters
    var maxH=0; out.forEach(function(o){ if(o.kind==="digit" && o.p>=0.8 && o.h>maxH) maxH=o.h; });
    out=out.filter(function(o){ return o.kind!=="tilde"; });
    var bad=function(o){ return o.kind==="junk" || (o.kind==="digit" && (o.h<maxH*0.6 || o.p<0.6)); };
    while(out.length && bad(out[0])) out.shift();
    while(out.length && bad(out[out.length-1])) out.pop();
  }
  // a dot only counts between digits ("5.0"), a tilde only in front ("~100")
  var txt="", ps=[], nd=0;
  out.forEach(function(o, i){
    if(o.kind==="digit"){ txt+=o.ch; ps.push(o.p); nd++; }
    else if(o.kind==="dot" && nd && out.slice(i+1).some(function(z){ return z.kind==="digit"; }) && txt.indexOf(".")<0){ txt+="."; }
    else if(o.kind==="tilde" && !nd){ txt+="~"; }
    else if(o.kind==="slash"){ txt+="/"; }
  });
  var pmin=ps.length? Math.min.apply(null, ps) : 0, pavg=ps.length? ps.reduce(function(a,b){ return a+b; },0)/ps.length : 0;
  return {text:txt, digits:nd, pmin:pmin, pavg:pavg, parts:out};
}
var MSCR_W = 1600;
var MSCR_DEFS = [
  {id:"tmc-ejclamp", brand:"TMC", title:"TMC 250E · Ejector / Clamp screen", keys:[/eject/i, /clamp/i, /open/i, /close/i, /setting/i, /press/i, /posit/i, /speed/i, /counter/i],
   slots:[
    // row 1: pressures
    ["ejP1",196,358,78,73,3],["ejP2",294,357,76,72,3],["ejP3",391,355,75,72,3],
    ["opP3",507,352,74,72,3],["opP2",622,349,75,72,3],["opP1",738,346,75,71,3],
    ["clP1",872,345,77,72,3],["clP2",988,344,77,72,3],["clP3",1104,342,77,74,3],["psi",1221,340,76,72,0],
    // row 2: positions
    ["ejKO",388,487,92,72,4],["opX3",502,484,92,72,4],["opX2",617,482,92,72,4],["opX1",733,480,94,72,4],
    ["clX1",858,478,93,74,4],["clX2",982,476,94,74,4],["clX3",1097,474,93,74,4],["stPos",1213,472,95,75,4],
    // row 3: speeds
    ["ejS1",217,652,60,72,2],["ejS2",313,651,59,72,2],["ejS3",409,649,59,71,2],
    ["opS3",523,648,60,72,2],["opS2",638,646,60,72,2],["opS1",753,644,62,72,2],
    ["clS1",886,641,62,75,2],["clS2",1000,639,61,75,2],["clS3",1114,638,61,72,2],["spd",1229,636,61,73,0],
    // row 4: ejector PT1 (3), clamp open PT2 / PT1, clamp close PT1 / PT2, timer
    ["ejT1",208,779,92,74,4],["ejT2",304,779,92,74,4],["ejT3",400,779,92,74,4],
    ["opT2",624,775,92,71,4],["opT1",738,774,91,71,4],["clT1",870,772,91,71,4],["clT2",986,770,90,71,4],["timer",1213,766,92,72,4],
    // row 5: ejector counter
    ["ejCnt",515,840,94,69,4],
    // status strip (plain text, no box): placed from the fitted layout
    ["date",245,966,140,34,0,"text"],["cycle",517,1000,90,32,4,"text"],["shots",887,1000,124,32,6,"text"]],
   fields:{ej_fwd_press:["ejP1","ejP2","ejP3"], ej_fwd_speed:["ejS1","ejS2","ejS3"], ej_fwd_int:["ejT1","ejT2","ejT3"], ej_strokes:["ejCnt"],
     open_press:["opP1","opP2","opP3"], open_int:["opX1","opX2","opX3"], open_speed:["opS1","opS2","opS3"],
     close_press:["clP1","clP2","clP3"], close_int:["clX1","clX2","clX3"], close_speed:["clS1","clS2","clS3"]},
   notes:[["Ejector PT (K.O.)",["ejKO"]],["Clamp open PT2 / PT1",["opT2","opT1"]],["Clamp close PT",["clT1","clT2"]],["Status position",["stPos"]],["Timer",["timer"]]],
   status:true}
  ,
  {id:"tmc-charge", brand:"TMC", title:"TMC 250E · Carriage / Screw charge / Suck back screen", keys:[/carriage/i, /rotate/i, /charge/i, /suck/i, /delay/i, /monit/i, /timer/i, /min\.?\s*pres/i],
   slots:[
    ["carP1",265,234,95,89,3],["carP2",405,236,92,88,3],["chP1",622,238,92,90,3],["chP2",776,238,88,88,3],["chP3",931,239,90,88,3],["sbP",1102,239,86,87,3],
    ["carT21",125,393,119,87,4],["carT20",265,395,118,87,4],["carT22",404,396,118,90,4],["chT1",616,396,110,86,4],["chT2",770,396,108,85,4],["chT3",923,396,106,85,4],["sbX",1100,396,105,86,4],["stPos",1280,396,105,86,4],
    ["carS1",152,591,73,85,2],["carS2",292,593,76,89,2],["carS3",430,592,72,86,2],["chS1",640,592,69,84,2],["chS2",793,592,70,85,2],["chS3",944,592,69,86,2],["sbS",1110,589,69,83,2],["stSpd",1297,588,70,85,0],
    ["chPT1",625,741,112,85,4],["chPT2",779,744,112,84,4],["chTmr",927,743,111,86,4],["sbTmr",1092,742,110,86,4],["stTmr",1278,740,105,85,0],
    ["date",150,934,178,36,0,"text"],
    ["dly",806,816,115,40,4,"text"],["minp",1110,816,115,40,4,"text"],["stat",297,744,90,40,4,"text"]],
   texts:[["dly","charge_delay","Delay time"],["minp",null,"Min. pres"],["stat",null,"Status"]],
   fields:{back_press:["chP1","chP2","chP3"], screw_speed:["chS1","chS2","chS3"], screw_int:["chT1","chT2","chT3"], suck_back:["sbX"]},
   notes:[["Carriage press fwd / back",["carP1","carP2"]],["Carriage PT21 / PT20 / PT22",["carT21","carT20","carT22"]],["Carriage speed",["carS1","carS2","carS3"]],["Charge PT1 / PT2",["chPT1","chPT2"]],["Charge timer",["chTmr"]],["Suck back press / speed / timer",["sbP","sbS","sbTmr"]],["Status position",["stPos"]]],
   status:true},
  {id:"tmc-inject", brand:"TMC", title:"TMC 250E · Injection & cushion monitor screen", keys:[/monitor/i, /hold/i, /transfer/i, /stage/i, /limit/i, /actual/i, /inj\.?/i, /mode/i],
   slots:[
    ["spd7",283,212,68,84,2],["spd6",414,206,68,84,2],["spd5",547,200,68,85,2],["spd4",678,194,67,85,2],["spd3",811,189,67,84,2],["spd2",943,183,68,84,2],["spd1",1076,177,68,84,2],
    ["pos7",400,312,105,80,4],["pos6",531,307,105,80,4],["pos5",664,303,105,80,4],["pos4",795,297,105,80,4],["pos3",926,291,105,80,4],["pos2",1057,287,105,80,4],
    ["hP5",143,633,86,83,3],["hP4",255,629,87,84,3],["hP3",368,624,88,86,3],["hP2",480,620,89,85,3],["hP1",592,616,87,86,3],
    ["hT5",139,746,106,84,4],["hT4",252,741,108,85,4],["hT3",362,736,110,85,4],["hT2",475,733,109,86,4],["hT1",590,729,108,85,4],
    ["stSpd",1285,166,70,84,0],["stPT",1287,279,105,80,4],["stPsi",1303,580,75,80,0],["stTmr",1293,738,100,80,0],
    ["date",172,953,165,34,0,"text"],
    ["mont",1080,404,100,40,4,"text"],["hspd",598,531,62,40,2,"text"],["tprs",963,588,90,40,4,"text"],["tprsA",1080,588,90,40,3,"text"],
    ["tpos",958,666,104,48,4,"text"],["tposA",1075,670,90,40,4,"text"],["ttmr",965,750,90,40,4,"text"],["ttmrA",1080,750,90,40,4,"text"],
    ["cushL",596,824,104,40,4,"text"],["cushH",820,824,106,40,4,"text"],["cushA",1083,824,108,40,4,"text"]],
   texts:[["hspd","hold_speed","Hold speed"],["tpos","switchover","Transfer position set"],["cushA","cushion","Cushion actual"],["mont",null,"Injection monitor time"],
    ["tprs",null,"Transfer press set"],["tprsA",null,"Transfer press actual"],["tposA",null,"Transfer position actual"],["ttmr",null,"Transfer timer set"],["ttmrA",null,"Transfer timer actual"],
    ["cushL",null,"Cushion limit low"],["cushH",null,"Cushion limit high"]],
   fields:{inj_speed:["spd1","spd2","spd3"], inj_int:["pos2","pos3","pos4"], hold_press:["hP1","hP2","hP3"], hold_time:["hT1","hT2","hT3"]},
   notes:[["Injection speed stages 4 / 5 / 6 / 7",["spd4","spd5","spd6","spd7"]],["Status screw position",["stPT"]],["Injection position stages 5 / 6 / 7",["pos5","pos6","pos7"]],["Hold pressure stages 4 / 5",["hP4","hP5"]],["Hold timer stages 4 / 5",["hT4","hT5"]]],
   status:true},
  {id:"tmc-core", brand:"TMC", title:"TMC 250E · Corepull 1/2/3 screen", keys:[/corepull/i, /core/i, /pulse/i, /out/i, /\bin\b/i, /timer/i],
   slots:[
    ["c1oP",141,273,95,88,3],["c1oX",141,430,110,85,4],["c1oS",141,619,68,83,2],["c1oT",141,783,108,84,4],["c1iP",306,273,95,88,3],["c1iX",306,430,110,85,4],["c1iS",306,619,68,83,2],["c1iT",306,780,108,84,4],["c2oP",526,273,95,88,3],["c2oX",526,430,110,85,4],["c2oS",526,619,68,83,2],["c2oT",526,777,108,84,4],["c2iP",680,273,95,88,3],["c2iX",680,430,110,85,4],["c2iS",680,619,68,83,2],["c2iT",680,774,108,84,4],["c3oP",913,273,95,88,3],["c3oX",913,430,110,85,4],["c3oS",913,619,68,83,2],["c3oT",913,771,108,84,4],["c3iP",1066,273,95,88,3],["c3iX",1066,430,110,85,4],["c3iS",1066,619,68,83,2],["c3iT",1066,768,108,84,4],
    ["stPos",1282,425,107,85,4],["stSpd",1299,615,69,83,0],["stTmr",1279,765,104,84,0],
    ["date",94,969,95,32,0,"text"]],
   fields:{},
   notes:[["Corepull 1 OUT press/PT/speed/timer",["c1oP","c1oX","c1oS","c1oT"]],["Corepull 1 IN press/PT/speed/timer",["c1iP","c1iX","c1iS","c1iT"]],["Corepull 2 OUT press/PT/speed/timer",["c2oP","c2oX","c2oS","c2oT"]],["Corepull 2 IN press/PT/speed/timer",["c2iP","c2iX","c2iS","c2iT"]],["Corepull 3 OUT press/PT/speed/timer",["c3oP","c3oX","c3oS","c3oT"]],["Corepull 3 IN press/PT/speed/timer",["c3iP","c3iX","c3iS","c3iT"]],["Status position",["stPos"]]],
   status:true}
];
function mscrMask(src, W){
  var w0=src.naturalWidth||src.width, h0=src.naturalHeight||src.height, s=W/w0, H=Math.round(h0*s);
  var c=document.createElement("canvas"); c.width=W; c.height=H; var g=c.getContext("2d"); g.drawImage(src,0,0,W,H);
  var d=g.getImageData(0,0,W,H).data, M=new Uint8Array(W*H), inv=g.createImageData(W,H), o=inv.data, ny=0, dark=0;
  for(var i=0;i<W*H;i++){ var r=d[i*4], gg=d[i*4+1], b=d[i*4+2], y=Math.min(r,gg)-b;
    var m=(r>100 && gg>75 && r-b>65 && gg-b>40)?1:0; M[i]=m; ny+=m; if(r+gg+b<150) dark++;
    // "ink" picture for OCR: yellowness inverted → dark digits on white
    var v=255-Math.max(0,Math.min(255,(y-25)*2.2)); o[i*4]=o[i*4+1]=o[i*4+2]=v; o[i*4+3]=255; }
  var ic=document.createElement("canvas"); ic.width=W; ic.height=H; ic.getContext("2d").putImageData(inv,0,0);
  return {c:c, ink:ic, s:s, W:W, H:H, M:M, yellow:ny/(W*H), dark:dark/(W*H)};
}
function mscrComponents(M, W, H){
  var L=new Int32Array(W*H), out=[], st=new Int32Array(W*H), n=0;
  for(var p=0;p<W*H;p++){ if(!M[p]||L[p]) continue; n++; var sp=0; st[sp++]=p; L[p]=n;
    var x0=W,y0=H,x1=0,y1=0,cnt=0;
    while(sp){ var q=st[--sp], x=q%W, y=(q/W)|0; cnt++; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;
      if(x>0&&M[q-1]&&!L[q-1]){L[q-1]=n;st[sp++]=q-1;} if(x<W-1&&M[q+1]&&!L[q+1]){L[q+1]=n;st[sp++]=q+1;}
      if(y>0&&M[q-W]&&!L[q-W]){L[q-W]=n;st[sp++]=q-W;} if(y<H-1&&M[q+W]&&!L[q+W]){L[q+W]=n;st[sp++]=q+W;} }
    out.push({x0:x0,y0:y0,x1:x1,y1:y1,w:x1-x0+1,h:y1-y0+1,n:cnt,id:n}); }
  return {L:L, comps:out};
}
function mscrBoxes(m){
  var C=mscrComponents(m.M, m.W, m.H), W=m.W, L=C.L, bx=[];
  C.comps.forEach(function(k){
    if(k.h<W*0.028 || k.h>W*0.07 || k.w<W*0.025 || k.w>W*0.3) return;
    if(k.n/(k.w*k.h)>0.8) return;
    var bw=Math.max(2,Math.round(k.h*0.12)), top=0, bot=0, cols=[];
    for(var x=k.x0;x<=k.x1;x++){ var t=0,b=0,v=0; for(var e=0;e<bw;e++){ if(L[(k.y0+e)*W+x]===k.id)t=1; if(L[(k.y1-e)*W+x]===k.id)b=1; }
      for(var y=k.y0;y<=k.y1;y++) if(L[y*W+x]===k.id) v++; top+=t; bot+=b; cols.push(v/k.h); }
    if(top/k.w<0.7 || bot/k.w<0.6) return;
    // vertical sides: columns that are ink almost top to bottom
    var vs=[]; cols.forEach(function(f,i){ if(f>0.8){ if(vs.length && i-vs[vs.length-1].x1<=2) vs[vs.length-1].x1=i; else vs.push({x0:i,x1:i}); } });
    if(vs.length<2 || vs[0].x0>k.w*0.12 || vs[vs.length-1].x1<k.w*0.88) return;
    var n=Math.max(1,Math.round(k.w/(k.h*1.25)));
    if(n===1 || k.w<k.h*1.9){ bx.push({x0:k.x0,y0:k.y0,x1:k.x1,y1:k.y1,w:k.w,h:k.h,cx:(k.x0+k.x1)/2,cy:(k.y0+k.y1)/2}); return; }
    var pw=k.w/n; for(var j=0;j<n;j++){ var a=k.x0+pw*j, bb=a+pw; bx.push({x0:a,y0:k.y0,x1:bb,y1:k.y1,w:pw,h:k.h,cx:(a+bb)/2,cy:(k.y0+k.y1)/2,split:true}); }
  });
  return bx;
}
function mscrAffine(P){
  var A=[[0,0,0],[0,0,0],[0,0,0]], bx=[0,0,0], by=[0,0,0];
  P.forEach(function(p){ var v=[p[0],p[1],1]; for(var i=0;i<3;i++){ for(var j=0;j<3;j++) A[i][j]+=v[i]*v[j]; bx[i]+=v[i]*p[2]; by[i]+=v[i]*p[3]; } });
  function solve(A,b){ var M=A.map(function(r,i){ return r.concat([b[i]]); });
    for(var i=0;i<3;i++){ var piv=i; for(var r=i+1;r<3;r++) if(Math.abs(M[r][i])>Math.abs(M[piv][i])) piv=r; var t=M[i]; M[i]=M[piv]; M[piv]=t; if(Math.abs(M[i][i])<1e-9) return null;
      for(var r2=0;r2<3;r2++) if(r2!==i){ var f=M[r2][i]/M[i][i]; for(var c=i;c<4;c++) M[r2][c]-=f*M[i][c]; } }
    return [M[0][3]/M[0][0], M[1][3]/M[1][1], M[2][3]/M[2][2]]; }
  var ax=solve(A,bx), ay=solve(A,by); if(!ax||!ay) return null;
  return function(x,y){ return [ax[0]*x+ax[1]*y+ax[2], ay[0]*x+ay[1]*y+ay[2]]; };
}
function mscrFit(def, boxes){
  if(boxes.length<6) return null;
  var S=def.slots, SB=S.filter(function(s){ return s[6]!=='text'; }), sx0=Math.min.apply(null,SB.map(function(s){return s[1];})), sx1=Math.max.apply(null,SB.map(function(s){return s[1];})),
      sy0=Math.min.apply(null,SB.map(function(s){return s[2];})), sy1=Math.max.apply(null,SB.map(function(s){return s[2];}));
  var bx0=Math.min.apply(null,boxes.map(function(b){return b.cx;})), bx1=Math.max.apply(null,boxes.map(function(b){return b.cx;})),
      by0=Math.min.apply(null,boxes.map(function(b){return b.cy;})), by1=Math.max.apply(null,boxes.map(function(b){return b.cy;}));
  var T0=function(x,y){ return [bx0+(x-sx0)/(sx1-sx0)*(bx1-bx0), by0+(y-sy0)/(sy1-sy0)*(by1-by0)]; };
  // v2.7.1: the photo is cropped to the screen first, so the template's own coordinates are a good start too (needed when
  // the outermost boxes are hidden by glare and the box extent no longer matches the template extent)
  var runs=[T0, function(x,y){ return [x,y]; }].map(function(Ti){ return mscrFitFrom(S, boxes, Ti); });
  runs.sort(function(a,b){ return b.best.matched-a.best.matched; });
  var best=runs[0].best, T=runs[0].T;
  return mscrPlace(best, T);
}
function mscrFitFrom(S, boxes, T){
  var best=null;
  for(var it=0; it<4; it++){
    var used={}, pairs=[], placed=S.map(function(s){
      var p=T(s[1],s[2]), tol=Math.min(s[3],s[4])*(it? 0.45 : 0.7), bi=-1, bd=1e9;
      if(s[6]==='text') return {key:s[0], digits:s[5], text:true, tx:s[1], ty:s[2], tw:s[3], th:s[4], p:p, box:null};
      boxes.forEach(function(b,i){ if(used[i]) return; var d=Math.hypot(b.cx-p[0], b.cy-p[1]); if(d<bd){ bd=d; bi=i; } });
      var m = bi>=0 && bd<tol ? boxes[bi] : null; if(m){ used[bi]=1; pairs.push([s[1],s[2],m.cx,m.cy]); }
      return {key:s[0], digits:s[5], tx:s[1], ty:s[2], tw:s[3], th:s[4], p:p, box:m};
    });
    best={placed:placed, matched:pairs.length, total:S.filter(function(s){ return s[6]!=='text'; }).length, extra:boxes.length-pairs.length};
    if(pairs.length<6) break; var F=mscrAffine(pairs); if(!F) break; T=F;
  }
  return {best:best, T:T};
}
function mscrPlace(best, T){
  // final placement with the fitted transform; scale for boxes not found
  best.placed.forEach(function(q){
    var cc=T(q.tx,q.ty), aa=T(q.tx-q.tw/2,q.ty-q.th/2), bb2=T(q.tx+q.tw/2,q.ty+q.th/2), pw=bb2[0]-aa[0], ph=bb2[1]-aa[1];
    if(q.box && (Math.abs(q.box.w-pw)>pw*0.22 || Math.abs(q.box.h-ph)>ph*0.22)) q.box=null; // merged with glare: use the layout
    if(q.box){ q.x0=q.box.x0; q.y0=q.box.y0; q.x1=q.box.x1; q.y1=q.box.y1; q.found=true; return; }
    var c=T(q.tx,q.ty), a=T(q.tx-q.tw/2,q.ty-q.th/2), b=T(q.tx+q.tw/2,q.ty+q.th/2);
    q.x0=c[0]-(b[0]-a[0])/2; q.x1=c[0]+(b[0]-a[0])/2; q.y0=c[1]-(b[1]-a[1])/2; q.y1=c[1]+(b[1]-a[1])/2; q.found=false;
  });
  best.score=best.matched/best.total; return best;
}
function mscrLooksLikeScreen(im){
  var m=mscrMask(im, 400); return m.yellow>0.012 && m.yellow<0.35 && m.dark>0.25;
}
function mscrCropUrl(src, x0, y0, x1, y1, pad){
  pad=pad||6; var c=msCrop(src, Math.max(0,x0-pad), Math.max(0,y0-pad), x1+pad, y1+pad, 1, 0, "#000");
  if(c.width>380){ var s=380/c.width, d=document.createElement("canvas"); d.width=380; d.height=Math.round(c.height*s); d.getContext("2d").drawImage(c,0,0,d.width,d.height); c=d; }
  return c.toDataURL("image/jpeg", 0.85);
}
function mscrInk(src, s, x0, y0, x1, y1, TH, K){
  var X0=Math.max(0,Math.round(x0/s)), Y0=Math.max(0,Math.round(y0/s)), w=Math.max(4,Math.round((x1-x0)/s)), h=Math.max(4,Math.round((y1-y0)/s));
  var c=document.createElement("canvas"), sc=Math.min(3, (TH*1.5)/h); c.width=Math.round(w*sc); c.height=Math.round(h*sc);
  var g=c.getContext("2d"); g.imageSmoothingQuality="high"; g.drawImage(src, X0, Y0, w, h, 0, 0, c.width, c.height);
  var id=g.getImageData(0,0,c.width,c.height), d=id.data, N=c.width*c.height, Y=new Uint8Array(N), hist=new Array(256).fill(0);
  var LM=mscrInk.mode||window.__inkMode; for(var i=0;i<N;i++){ var v=(LM==="g"||LM==="gp")? d[i*4+1] : LM==="rg"? (d[i*4]+d[i*4+1])>>1 : LM==="mix"? Math.round((Math.min(d[i*4],d[i*4+1])-d[i*4+2])*0.5+d[i*4+1]*0.5) : Math.min(d[i*4],d[i*4+1])-d[i*4+2]; v=v<0?0:v>255?255:v; Y[i]=v; hist[v]++; }
  var sum=0, sB=0, wB=0, best=0, T=128; for(var t=0;t<256;t++) sum+=t*hist[t];
  for(t=0;t<256;t++){ wB+=hist[t]; if(!wB) continue; var wF=N-wB; if(!wF) break; sB+=t*hist[t]; var mB=sB/wB, mF=(sum-sB)/wF, bt=wB*wF*(mB-mF)*(mB-mF); if(bt>best){ best=bt; T=t; } }
  var mx=0; for(t=255;t>0;t--) if(hist[t]){ mx=t; break; }
  T=T+(mx-T)*(K!=null? K : 0.3);
  var PAD=20, o=document.createElement("canvas"); o.width=c.width+PAD*2; o.height=c.height+PAD*2; var og=o.getContext("2d"); og.fillStyle="#fff"; og.fillRect(0,0,o.width,o.height);
  var B=new Uint8Array(N), ink=0; for(i=0;i<N;i++){ if(Y[i]>T){ B[i]=1; ink++; } }
  o._inkF=ink/N;
  // keep only digit-shaped blobs: drop box-edge slivers, the ◆ marker and specks; each kept blob is one character
  var C=mscrComponents(B, c.width, c.height), mh=0;
  C.comps.forEach(function(k){ if(k.h>mh && k.w>=k.h*0.25 && k.h<c.height*0.95) mh=k.h; });
  var keep={}, gl=[]; C.comps.forEach(function(k){
    var edge=k.x0===0 || k.x1>=c.width-1; if(k.h<mh*0.6 || k.w<mh*(mscrInk.loose? 0.1 : 0.22) || (edge && k.w<mh*0.3) || (k.y0===0 && k.y1>=c.height-1)) return;
    keep[k.id]=1; gl.push(k); });
  gl.sort(function(a,b){ return a.x0-b.x0; });
  // merge pieces of one glyph stacked vertically (broken strokes)
  var G=[]; gl.forEach(function(k){ var l=G[G.length-1]; if(l && k.x0<l.x1-(l.x1-l.x0)*0.4){ l.x0=Math.min(l.x0,k.x0); l.x1=Math.max(l.x1,k.x1); l.y0=Math.min(l.y0,k.y0); l.y1=Math.max(l.y1,k.y1); l.ids.push(k.id); } else G.push({x0:k.x0,x1:k.x1,y0:k.y0,y1:k.y1,ids:[k.id]}); });
  // the LCD glow joins neighbouring digits: the font is fixed-pitch, so a wide blob is cut at the thinnest column near each
  // expected boundary
  var PW=0; if(mscrInk.mode==="gp"){ var ws=G.map(function(q){ return q.x1-q.x0+1; }).filter(function(w,i){ var r=w/(G[i].y1-G[i].y0+1); return r>0.6 && r<1.05; }).sort(function(a,b){ return a-b; }); if(ws.length) PW=ws[ws.length>>1]; }
  var G2=[]; G.forEach(function(q){ var gw=q.x1-q.x0+1, gh=q.y1-q.y0+1, n=Math.round(gw/gh/0.8);
    if(gw/gh<0.35) return;
    var rr=gw/gh/0.8, dia=(rr>1.3 && rr<1.75);   // v2.8.1: one digit glued to the ◆ marker: cut one digit-width from the left, not in half
    if(dia) n=2;
    var pw1=PW || (mscrInk.mode==="gp"? gh*0.88 : 0), pit=pw1 && gw>pw1*1.45;   // v2.8.9 (dim photos): fixed pitch from the single digits in this box — a digit glued to the ◆ is cut one digit from the left
    if(pit){ n=Math.max(2, Math.round(gw/pw1)); }
    if(n<=1){ G2.push(q); return; }
    var col=function(x){ var v=0; for(var yy=q.y0; yy<=q.y1; yy++) if(q.ids.indexOf(C.L[yy*c.width+x])>=0) v++; return v; }, cuts=[q.x0];
    for(var j=1;j<n;j++){ var e=pit? q.x0+pw1*j : dia? q.x0+gh*0.8 : q.x0+gw*j/n, bx=Math.round(e), bv=1e9; for(var x=Math.round(e-gw/n*0.2); x<=Math.round(e+gw/n*0.2); x++){ var v=col(x); if(v<bv){ bv=v; bx=x; } } cuts.push(bx); }
    cuts.push(q.x1+1);
    for(j=0;j<n;j++){ var a=cuts[j], b2=cuts[j+1]-1, yt=q.y1, yb=q.y0;
      for(var xx=a; xx<=b2; xx++) for(var yy=q.y0; yy<=q.y1; yy++) if(q.ids.indexOf(C.L[yy*c.width+xx])>=0){ if(yy<yt) yt=yy; if(yy>yb) yb=yy; }
      while(a<b2 && !col(a)) a++; while(b2>a && !col(b2)) b2--;
      G2.push({x0:a, x1:b2, y0:Math.min(yt,yb), y1:Math.max(yt,yb), ids:q.ids, split:true}); }
  });
  var gmh=Math.max.apply(null,[0].concat(G2.map(function(q){ return q.y1-q.y0; }))); G=G2.filter(function(q){ return q.y1-q.y0>=gmh*0.75; });
  // slashed zero (Ø) vs 8: across the middle rows an 8 has its crossbar (one run of ink), Ø has left side, slash, right side
  G.forEach(function(q){ var W2=c.width, runs=[], ym=Math.round((q.y0+q.y1)/2), hh=q.y1-q.y0;
    for(var yy=ym-Math.round(hh*0.06); yy<=ym+Math.round(hh*0.06); yy++){ var r=0, on=false; for(var xx=q.x0; xx<=q.x1; xx++){ var v=q.ids.indexOf(C.L[yy*W2+xx])>=0; if(v && !on) r++; on=v; } runs.push(r); }
    runs.sort(); q.midRuns=runs[runs.length>>1];
    var gw=q.x1-q.x0+1, gh=q.y1-q.y0+1, S=24/gh, bm=new Uint8Array(576), ox=Math.round((24-gw*S)/2);
    for(var by=0;by<24;by++) for(var bx2=0;bx2<24;bx2++){ var sx=Math.floor((bx2-ox)/S)+q.x0, sy=Math.floor(by/S)+q.y0; if(sx<q.x0||sx>q.x1) continue; if(q.ids.indexOf(C.L[sy*W2+sx])>=0) bm[by*24+bx2]=1; }
    q.bm=bm; q.ar=gw/gh; });
  for(i=0;i<N;i++){ var b=keep[C.L[i]]? 0 : 255; d[i*4]=d[i*4+1]=d[i*4+2]=b; d[i*4+3]=255; }
  g.putImageData(id,0,0); og.drawImage(c,PAD,PAD); o._glyphs=G;
  return o;
}
var MSCR_FONT = {"<":["0001c00007e0000ff0003fe0003fc0007fc0007f0000ff0003fe0007f80007f8000ff0000fe0000ff00007f80003fc0001fe0000ff00007f80003fc0001fe0000fe00007e00003e0",0.61],">":["01c00007e0000ff00003f80003fc0001fe0000ff00007f80003fe0001ff0000ff00007f80007f80007f8000ff8001fe0003fe0007fc000ff0001ff0003fe0007f80007f80003f000",0.69],"0":["005fc003ffc007ffe00ffff01f80f81f81f81f87f81f87f81f8ff81f9ff81f9ff81ffff81ffcf81ff8f80ff0fc0fe0fc0fe0fc0f80fc0f80fc0f80fc0fc0fc0ffff803fff001ffe0",0.78],"1":["003c00007e00007e0000fe0001fe0003fe000ffe000ffe000ffe00007e00007e00007e00007e00003e00003e00003e00003e00003e00003e00003e0000ffe007fff007fff007fff0",0.66],"2":["007fc003ffc003ffe007fff01f81f81f80f80f00f80001f80003f80007e0000fe0001fc0001f80007f00007e0000fc0003f80003f00007e0780fc0f81fc1fc1ffffc0ffffc0ffff8",0.79],"3":["01ffc003ffe007ffe00ffff81f81fc1f80fc1e00fc0000fc0000fc0001fc0003f8007ff000fff000fff80001fc0001fc0000fc0000fc0780fc0f80fc1fc1f80ffff803fff003ffc0",0.79],"4":["0003c00007e0000fe0000fe0001fe0007fe0007fe000ffe001ffe003efe007efe00fc7e01f8fe01fdff81ffffc1ffffc0ffff00007f00007f00007f00007f0000ffc000ffc000ffc",0.79],"5":["00fff01ffff83ffff81ffff81f80001f80001f80001f80001f80001f80001fc3c01fffe01ffff00ffff80000fc0000fc0000fc0000fc0780fc0f80fc0fc1fc0ffff803fff003ffe0",0.8],"6":["007e0000ff0003ff0003ff000fe0000fc0001f80003f80003f80003f80003fffc03fffc03ffff01ffff01f81f81f81f81f81fc1f81fc1f80fc1f80fc1feff80ffff003ffe003ffe0",0.81],"7":["0ffff81ffff81ffff81ffff81ffdf81f81f81f01f80001f80003f80007f0001fe0001fe0003f80007f80007e00007e0000fe00007e0000fe0000fe0000fe0000fe0000fe0000fe00",0.75],"8":["03fff003fff80ffffc1ffffc1fc1fe3f81fe3f81fe3f81fe3f81fe7f81fe3fc3fc1ffffc0ffffc0ffffc1fe0fe3fc0ff3fc0ff7f80ff3f80fe3f80ff3fe7ff3ffffc0ffffc0ffff8",0.83],"9":["0000c001fff003fff207fffe3ffdfe3fc1fe3fc1fe3fc1fe1fc1fc1fc1fe1ffffe0ffffc03fffc03fffc0001fc0001fc0001fc0001fc0003f02007f020ffc021ffc003ff0001fe00",0.81]}, mscrFontB=null;
var MSCR_FONT0 = {"<":["0001c00007e0000ff0003fe0003fc0007fc0007f0000ff0003fe0007f80007f8000ff0000fe0000ff00007f80003fc0001fe0000ff00007f80003fc0001fe0000fe00007e00003e0",0.65],">":["01c00007e0000ff00003f80003fc0001fe0000ff00007f80003fe0001ff0000ff00007f80007f80007f8000ff8001fe0003fe0007fc000ff0001ff0003fe0007f80007f80003f000",0.70],"0":["01ffc003ffe007fff00ffffc1fc1fc3f83fc3f83fc3f87fc3fdffc3ffffc3ffffc3ffffc3ffffc3ffdfc3ff8fc3ff0fc3fe0fc1fc0fc1fc0fc1fc0fc1fc1fc1ffff807fff003ffe0",0.84],"1":["001c00003e00007e0000fe0001fe0007fe000ffe000ffe0007fe00007e00007e00007e00007e00007e00007e00007e00007e00007e00007e00007e0001fff007fff807fff007ffe0",0.66],"2":["01ffe001fff003fff007fffc1fe1fc1f80fc0f00fc0001fc0007f80007f0000fe0001fc0003f80007f0000fe0001fc0003f80007f80007e0780fe0fc1ffffc3ffffc1ffffc1ffff8",0.81],"3":["01ffe003ffe007ffe00ffff81f81fc1f80fc3e00fc0000fc0000fc0001fc0003f8007ff000fff000fff80001fc0001fc0001fc0000fc0700fc0f80fc1f81f81ffff807fff003ffc0",0.81],"4":["0001c00003e00007e0000fe0001fe0007ff0007ff000fff001fff003fff007fff00ffff01feff01ffff81ffffc1ffffc0ffff00007f00007f00007f00007f4000ffc000ffc000ff8",0.81],"5":["07fff80ffff83ffff83ffff03fc0003f80003f80003f80003f80003f80003fc3c03ffff03ffff01ffffc0001fc0001fc0000fc0000fc0300fc0f80fc1fc7fc1ffff803fff003ffc0",0.82],"6":["007f8000ffc003ff8403ff040fe0040fc0003f80003f80003f80003f80003fffc03fffc03ffff07ffff87f83f83f83f87f83fc7f83fc7f83fc7fbffc7fffe04fffc00fff80030000",0.86],"7":["0ffff81ffffc1ffffc3ffffc3ffffc3f83fc3f03fc0003fc0007f0000ff0001fe0003fe0007f80007f8000fe0001fe0001fe0001fe0001fe0001fe0001fe0001fe0001fe0001fe00",0.78],"8":["03fff003fff80ffffc1ffffc1fc1fe3f81fe3f81fe3f81fe3f81fe7f81fe3fc3fc1ffffc0ffffc0ffffc1fe0fe3fc0ff3fc0ff7f80ff3f80fe3f80ff3fe7ff3ffffc0ffffc0ffff8",0.87],"9":["0000c001fff003fff207fffe3ffdfe3fc1fe3fc1fe3fc1fe1fc1fc1fc1fe1ffffe0ffffc03fffc03fffc0001fc0001fc0001fc0001fc0003f02007f020ffc021ffc003ff0001fe00",0.86]}, mscrFontB=null;
function mscrFont(){ if(mscrFontB) return mscrFontB; mscrFontB=[]; [MSCR_FONT, MSCR_FONT0].forEach(function(FT){ Object.keys(FT).forEach(function(ch){ var h=FT[ch][0], b=new Uint8Array(576); for(var i=0;i<144;i++){ var v=parseInt(h[i],16); for(var k=0;k<4;k++) b[i*4+k]=(v>>(3-k))&1; } mscrFontB.push({ch:ch, b:b, ar:FT[ch][1]}); }); }); return mscrFontB; }
function mscrCutT(t, k){ var x1=0, x0=23; for(var i=0;i<576;i++) if(t.b[i]){ var x=i%24; if(x>x1) x1=x; if(x<x0) x0=x; }
  var b=new Uint8Array(576), sh=Math.round(k/2); for(i=0;i<576;i++){ var x=i%24; if(t.b[i] && x<=x1-k && x+sh<24) b[i+sh]=1; }
  return {ch:t.ch, b:b, ar:t.ar*(x1-x0+1-k)/(x1-x0+1)}; }
function mscrGlyph(q){
  var F=mscrFont(), V=q.cutR? [0,2,3,4] : [0], sc=F.map(function(t0){ var best=1, bar=t0.ar;
    V.forEach(function(k){ var t=k? mscrCutT(t0,k) : t0;
    for(var dy=-1;dy<=1;dy++) for(var dx=-2;dx<=2;dx++){ var mis=0; for(var y=0;y<24;y++) for(var x=0;x<24;x++){ var yy=y+dy, xx=x+dx, a=(yy>=0&&yy<24&&xx>=0&&xx<24)? q.bm[yy*24+xx] : 0; if(a!==t.b[y*24+x]) mis++; } var dd=mis/576+Math.abs(q.ar-t.ar)*0.25; if(dd<best){ best=dd; } } });
    return {ch:t0.ch, d:best}; });
  var bc={}; sc.forEach(function(r){ if(!bc[r.ch] || r.d<bc[r.ch].d) bc[r.ch]=r; }); sc=Object.keys(bc).map(function(k){ return bc[k]; });   // best of both template sets per character
  sc.sort(function(a,b){ return a.d-b.d; });
  var d1=sc[0].d, d2=sc[1].d, c=Math.max(0, Math.min(1, (0.32-d1)/0.2)) * Math.max(0, Math.min(1, (d2-d1)/0.06));
  if(sc[0].ch==="6"||sc[0].ch==="8") c=Math.min(c, 0.75);
  return {ch:sc[0].ch, d:+d1.toFixed(3), c:+c.toFixed(2), alt:sc[1].ch};
}
function mscrHoles(bm){ var seen=new Uint8Array(576), st=[], H=[];
  for(var i=0;i<24;i++){ [i, 552+i, i*24, i*24+23].forEach(function(k){ if(!bm[k] && !seen[k]){ seen[k]=1; st.push(k); } }); }
  while(st.length){ var k=st.pop(), x=k%24, y=(k/24)|0; [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){ var xx=x+d[0], yy=y+d[1], kk=yy*24+xx; if(xx<0||yy<0||xx>23||yy>23||seen[kk]||bm[kk]) return; seen[kk]=1; st.push(kk); }); }
  for(var j=0;j<576;j++){ if(bm[j]||seen[j]) continue; var q=[j], n=0, sx=0, sy=0; seen[j]=1;
    while(q.length){ var k2=q.pop(), x2=k2%24, y2=(k2/24)|0; n++; sx+=x2; sy+=y2; [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){ var xx=x2+d[0], yy=y2+d[1], kk=yy*24+xx; if(xx<0||yy<0||xx>23||yy>23||seen[kk]||bm[kk]) return; seen[kk]=1; q.push(kk); }); }
    if(n>=3) H.push({x:sx/n, y:sy/n, n:n}); }
  return H; }
function mscrZero8(q, r){ if(!(r.ch==="0"||r.ch==="8") || !(r.alt==="0"||r.alt==="8"||true)) return r;
  var H=mscrHoles(q.bm); if(H.length!==2) return r; H.sort(function(a,b){ return a.y-b.y; });
  // measured on Allen's photos: Ø = small upper hole (~0.5-0.7 of the lower one) offset ~2 px by the slash; 8 = two equal holes stacked
  var dx=Math.abs(H[0].x-H[1].x), rt=H[0].n/H[1].n, ch=((rt>0.8 && dx<1.4) || (rt>0.75 && dx<0.85))? "8" : "0";   // v2.8.3: a slightly smaller upper hole with almost no slash offset is still an 8
  if(ch!==r.ch) return {ch:ch, d:r.d, c:Math.min(r.c,0.6), alt:r.ch}; return r; }
function mscrReadGlyphs(G, sep){
  var R=G.map(function(q){ return mscrZero8(q, mscrGlyph(q)); });
  if(sep) R.forEach(function(r){ if(r.d>0.3){ r.ch=sep; r.c=1; } });
  while(R.length && R[R.length-1].d>0.3 && R[R.length-1].ch!==sep) R.pop();   // ◆ marker / box edge after the number
  while(R.length && R[0].d>0.3) R.shift();
  return {t:R.map(function(r){ return r.ch; }).join(""), c:R.length? Math.min.apply(null, R.map(function(r){ return r.c; })) : 0, g:R};
}
function mscrCursor(src, s, x0, y0, x1, y1, digits){
  mscrCursor.lastBlock=false;
  var bw=(x1-x0)/s, bh=(y1-y0)/s, X0=Math.max(0,x0/s-bw*0.15), Y0=Math.max(0,y0/s-bh*0.2), w=Math.round(bw*1.3), h=Math.round(bh*1.4);
  var sc=Math.min(2, 160/h), c=document.createElement("canvas"); c.width=Math.max(8,Math.round(w*sc)); c.height=Math.max(8,Math.round(h*sc));
  var g=c.getContext("2d"); g.drawImage(src, X0, Y0, w, h, 0, 0, c.width, c.height); var id=g.getImageData(0,0,c.width,c.height), d=id.data, W=c.width, H=c.height;
  var Y=new Float32Array(W*H), mx=0; for(var i=0;i<W*H;i++){ var v=Math.min(d[i*4],d[i*4+1]); Y[i]=v; if(v>mx) mx=v; }   // brightness of the yellow (R,G): the block is often blown out to white
  var T=mx*0.45, rows=[], cols=[]; for(var y=0;y<H;y++){ var n=0; for(var x=0;x<W;x++) if(Y[y*W+x]>T) n++; rows.push(n/W); }
  function run(a, th){ var b=[-1,-1], st=-1; for(var k=0;k<=a.length;k++){ if(k<a.length && a[k]>th){ if(st<0) st=k; } else if(st>=0){ if(k-st>b[1]-b[0]) b=[st,k]; st=-1; } } return b; }
  if(window.__mscrDbg) window.__mscrDbg.push(['curA', c.toDataURL()]);
  var ry=run(rows, 0.3); if(ry[0]>=0){ ry[0]=Math.max(0,ry[0]-3); ry[1]=Math.min(H,ry[1]+3); } if(window.__mscrDbg) window.__mscrDbg.push(['curR', JSON.stringify(ry)+' '+H]); if(ry[0]<0 || ry[1]-ry[0]<H*0.3) return null;
  for(var x=0;x<W;x++){ var n=0; for(y=ry[0];y<ry[1];y++) if(Y[y*W+x]>T) n++; cols.push(n/(ry[1]-ry[0])); }
  var rx=run(cols, 0.3); if(rx[0]<0 || rx[1]-rx[0]<W*0.25) return null;
  mscrCursor.lastBlock=true;
  // the box border is yellow too: if the run hugs a 1-2px border line, shrink to the solid part
  var pdx=Math.round((rx[1]-rx[0])*0.15), bx0=Math.max(0,rx[0]-pdx), bx1=Math.min(W,rx[1]+pdx), by0=ry[0], by1=ry[1], iw=bx1-bx0, ih=by1-by0;
  var o=document.createElement("canvas"); o.width=iw; o.height=ih; var og=o.getContext("2d"), od=og.createImageData(iw,ih);
  for(x=0;x<iw;x++){ var fy=-1, ly=-1; for(y=0;y<ih;y++){ if(Y[(y+by0)*W+x+bx0]>T){ if(fy<0) fy=y; ly=y; } }   // ink only between the block's own yellow top and bottom in each column
    for(y=0;y<ih;y++){ var k=((y+by0)*W+(x+bx0)), v=(fy<0 || y<=fy+2 || y>=ly-2 || ly-fy<ih*0.5)? 0 : Math.max(0,Math.min(255,255-Y[k]*255/mx)); var j=(y*iw+x)*4; od.data[j]=od.data[j+1]=v; od.data[j+2]=0; od.data[j+3]=255; } }
  og.putImageData(od,0,0);
  if(window.__mscrDbg) window.__mscrDbg.push(['curB', o.toDataURL(), JSON.stringify(rx)]);
  mscrInk.loose=true; var cv=mscrInk(o, 1, 0, ih*0.06, iw, ih*0.94, 64, window.__curK!=null? window.__curK : 0), GG=cv._glyphs||[]; mscrInk.loose=false;
  // the block edge cuts the last digit's right-hand column off (TMC draws the cursor one pixel short) → match that one against cut templates
  if(GG.length) GG[GG.length-1].cutR=true;
  var rg=mscrReadGlyphs(GG);
  if(window.__mscrDbg) window.__mscrDbg.push(['curC', cv.toDataURL(), rg.t+' '+JSON.stringify((cv._glyphs||[]).map(function(q){return [q.x0,q.x1,q.y0,q.y1];}))+' '+JSON.stringify(mscrReadGlyphs(cv._glyphs||[]).g)+' W'+cv.width]);
  if(!rg.t || (digits && rg.t.replace(/[<>]/g,"").length!==digits)) return null;
  return {cv:cv, rg:rg};
}
function mscrInkBest(src, m, x0, y0, x1, y1, digits, TH, K0){
  TH=TH||64; var C=[[null, K0!=null? K0 : window.__boxK]], nz=0, all=[];
  if(m.dim || window.__dimAll) (TH<64? [0.45,0.55,0.65,0.75] : [0.4,0.45,0.5,0.55]).forEach(function(k){ C.push(["g",k]); C.push(["gp",k]); });   // small text glows more → higher thresholds
  var best=null; C.forEach(function(c, ci){ mscrInk.mode=c[0]; var cv=mscrInk(src, m.s, x0, y0, x1, y1, TH, c[1]); mscrInk.mode=null;
    var rg=mscrReadGlyphs(cv._glyphs||[]), t=rg.t.replace(/[<>]/g,""), D=(rg.g||[]).filter(function(r){ return /[0-9]/.test(r.ch); });
    var md=D.length? Math.max.apply(null, D.map(function(r){ return r.d; })) : 1, ok=digits? t.length===digits : t.length>0; if(ci && !(cv._glyphs||[]).length) nz++;
    var sc=(ok? 0 : 1)+md+(ci? 0 : -0.02);
    all.push({t:t, sc:sc});
    if(!best || sc<best.sc) best={cv:cv, rg:rg, sc:sc, md:md, ok:ok, tag:(c[0]||"y")+(c[1]!=null? c[1] : "")}; });
  // Ø vs 8: when another good reading has the other one at the same place, the digit is not certain → let Allen check it
  var bt=best.rg.t.replace(/[<>]/g,""); if(all.some(function(a){ if(a.sc>best.sc+0.08 || a.t.length!==bt.length) return false; for(var i=0;i<bt.length;i++){ var x=bt[i], y=a.t[i]; if(x!==y && /[08]/.test(x) && /[08]/.test(y)) return true; } return false; })){ best.rg.amb=true; best.rg.c=Math.min(best.rg.c, 0.5); }
  best.empty= C.length>1 && nz===C.length-1; best.clean= C.length>1 && best.ok && best.md<0.2; return best; }
function mscrGreenInk(m){
  var g=m.c.getContext("2d"), d=g.getImageData(0,0,m.W,m.H).data, N=m.W*m.H, h=new Array(256).fill(0);
  for(var i=0;i<N;i++) h[d[i*4+1]]++;
  function pc(f){ var t=0; for(var v=0;v<256;v++){ t+=h[v]; if(t>=N*f) return v; } return 255; }
  var lo=pc(0.55), hi=pc(0.995); if(hi-lo<20) hi=lo+20;
  var c=document.createElement("canvas"); c.width=m.W; c.height=m.H; var cg=c.getContext("2d"), o=cg.createImageData(m.W,m.H), od=o.data;
  for(i=0;i<N;i++){ var v=255-Math.max(0,Math.min(255,(d[i*4+1]-lo)*255/(hi-lo)*1.3)); od[i*4]=od[i*4+1]=od[i*4+2]=v; od[i*4+3]=255; }
  cg.putImageData(o,0,0); return c; }
function mscrIsDim(m, src){ return true; }
function mscrSnapY(src, m, x0, y0, x1, y1){
  var s=m.s, h=y1-y0, X0=Math.max(0,Math.round(x0/s)), Y0=Math.max(0,Math.round((y0-h)/s)), w=Math.max(4,Math.round((x1-x0)/s)), hh=Math.max(4,Math.round(3*h/s));
  var c=document.createElement("canvas"); c.width=w; c.height=hh; var g=c.getContext("2d"); g.drawImage(src, X0, Y0, w, hh, 0, 0, w, hh);
  var d=g.getImageData(0,0,w,hh).data, P=[]; for(var y=0;y<hh;y++){ var a=[]; for(var x=0;x<w;x++) a.push(d[(y*w+x)*4+1]); a.sort(function(p,q){ return q-p; }); var k=Math.max(1,Math.round(w*0.15)), t=0; for(var i=0;i<k;i++) t+=a[i]; P.push(t/k); }
  var mn=Math.min.apply(null,P), mx=Math.max.apply(null,P); if(mx-mn<25) return null; var T=mn+(mx-mn)*0.5, bands=[], st=-1;
  for(y=0;y<=hh;y++){ if(y<hh && P[y]>T){ if(st<0) st=y; } else if(st>=0){ bands.push([st,y]); st=-1; } }
  var cy=hh/2, best=null; bands.forEach(function(b){ var bh=b[1]-b[0]; if(bh<hh*0.08) return; var dc=Math.abs((b[0]+b[1])/2-cy); if(!best || dc<best.dc) best={b:b, dc:dc}; });
  if(!best || best.dc>hh*0.3) return null; var bc=(best.b[0]+best.b[1])/2*s+Y0*s, bh2=Math.max((best.b[1]-best.b[0])*s, h*0.6);
  return [bc-bh2*0.75, bc+bh2*0.75]; }
function mscrLocate(src){
  var w0=src.naturalWidth||src.width, h0=src.naturalHeight||src.height, m=mscrMask(src, 400), xs=[], ys=[];
  for(var y=0;y<m.H;y++) for(var x=0;x<m.W;x++) if(m.M[y*m.W+x]){ xs.push(x); ys.push(y); }
  if(xs.length<200) return src;
  xs.sort(function(a,b){ return a-b; }); ys.sort(function(a,b){ return a-b; });
  var q=function(a,f){ return a[Math.min(a.length-1, Math.floor(a.length*f))]; };
  var x0=q(xs,0.01), x1=q(xs,0.99), y0=q(ys,0.01), y1=q(ys,0.99), bw=x1-x0, bh=y1-y0;
  if(bw>m.W*0.65) return src;                             // screen already fills the frame (the Ejector/Clamp template was measured that way)
  var mx=bw*0.05, my=bh*0.06; x0=Math.max(0,x0-mx); x1=Math.min(m.W,x1+mx); y0=Math.max(0,y0-my); y1=Math.min(m.H,y1+my);
  var k=w0/m.W, c=document.createElement("canvas"); c.width=Math.round((x1-x0)*k); c.height=Math.round((y1-y0)*k);
  c.getContext("2d").drawImage(src, x0*k, y0*k, c.width, c.height, 0, 0, c.width, c.height); c._crop=[x0*k,y0*k]; return c;
}
var MSCR_MON = [ // [label regex on the joined label words, field id or null, note label, staged?]
  [/^cycle\s*time$/i,"cycle","Cycle time"], [/mold\s*prot/i,null,"Mold protect time"], [/ejector\s*count/i,null,"Ejector counter"],
  [/cycle\s*int/i,"cycle_int","Cycle interval time"], [/shot\s*count/i,null,"Shot counter"], [/back\s*press/i,null,"Clamp back press. time"],
  [/close\s*mon/i,null,"Clamp close monit. time"], [/open\s*mon/i,null,"Clamp open monit. time"], [/blast\s*int/i,null,"Air blast interval time"],
  [/blast\s*delay.*m\.?$/i,null,"Air blast delay T.-M."], [/blast\s*time.*m\.?$/i,null,"Air blast time-M."], [/inj\w*\s*mon/i,null,"Injection monit. time"],
  [/cooling/i,"cooling","Cooling time"], [/lubri\w*\s*count/i,null,"Lubrication counter"], [/lubri\w*\s*time/i,null,"Lubrication time"],
  [/part\s*count/i,null,"Part counter"], [/cavit/i,"cavities","Cavities on mold"], [/charge\s*mon/i,null,"Charge monitor time"],
  [/intrusion/i,null,"Intrusion time"], [/charge\s*delay/i,"charge_delay","Charge delay time"], [/blast\s*delay.*f\.?$/i,null,"Air blast delay T.-F."],
  [/blast\s*time.*f\.?$/i,null,"Air blast time-F."]];
function mscrIsMonitor(text){ var t=String(text||""), n=0;
  if(/machine/i.test(t) && /monitor/i.test(t) && !/injection\s*&|cushion\s*monitor/i.test(t)) n+=2;
  [/lubricat/i,/part\s*counter/i,/cavities/i,/intrusion/i,/cooling/i,/status-?\s*setup|setup/i,/clamp\s*unit/i].forEach(function(re){ if(re.test(t)) n++; });
  return n>=4; }
function mscrMonitor(src, m, words, out){
  var num=/^[:;<\[(]?[0-9OoDQSsBZz]{2,5}[:;.,>\])]?$/, W=words.filter(function(w){ return w.y1-w.y0>3; }), W0=W;
  W=W.filter(function(w){ return !/status|setup/i.test(w.t); });
  // lines: group by vertical centre
  W.sort(function(a,b){ return (a.y0+a.y1)-(b.y0+b.y1); });
  var lines=[]; W.forEach(function(w){ var cy=(w.y0+w.y1)/2, h=w.y1-w.y0, L=lines.length? lines[lines.length-1] : null;
    if(L && Math.abs(cy-L.cy)<Math.max(h,L.h)*0.55){ L.w.push(w); L.cy=(L.cy*(L.w.length-1)+cy)/L.w.length; } else lines.push({cy:cy, h:h, w:[w]}); });
  function readNum(w, n){ // re-read a value in the screen font (Tesseract reads the slashed zero as 8)
    var pad=(w.y1-w.y0)*0.25, cv=mscrInk(src, m.s, w.x0-pad, w.y0-pad, w.x1+pad, w.y1+pad, 48, 0.4), rg=mscrReadGlyphs(cv._glyphs||[]);
    var t=rg.t.replace(/[^0-9]/g,""), tt=String(w.t).replace(/[^0-9OoDQ]/g,"").replace(/[OoDQ]/g,"0");
    if(t.length===tt.length || (n && t.length===n)) return {v:t, c:rg.c};
    return {v:tt, c:Math.min(0.45, w.c)}; }
  var items=[], temps=[], seen={};
  // value columns: under the two "STATUS-SETUP" headings; each line is read there in the screen font (no Tesseract digits)
  var hw=W0.filter(function(w){ return /status|setup/i.test(w.t); }), cyc=W.filter(function(w){ return /^cycle$/i.test(w.t); })[0];
  if(cyc) hw=hw.filter(function(w){ return w.y1<=cyc.y0+2 && w.y1>cyc.y0-(cyc.y1-cyc.y0)*3; });   // v2.8.3: not POSITION STATUS higher up
  hw.sort(function(a,b){ return a.x0-b.x0; }); var cols=[];
  hw.forEach(function(w){ var c=cols[cols.length-1]; if(c && w.x0-c.x1<(w.y1-w.y0)*4){ c.x1=Math.max(c.x1,w.x1); c.y1=Math.max(c.y1,w.y1); } else cols.push({x0:w.x0, x1:w.x1, y1:w.y1}); });
  cols=cols.filter(function(c){ return c.x1-c.x0>m.W*0.06; }).slice(-2);
  if(cols.length<2 && cyc){ // v2.8.3: a heading Tesseract missed (glare / slant) → the value columns from where the numbers sit below CYCLE TIME
    var ch=cyc.y1-cyc.y0, nt=W.filter(function(w){ return w.y0>cyc.y0-ch*2.2 && num.test(w.t) && w.t.replace(/[^0-9OoDQSsBZz]/g,"").length>=3; }).sort(function(a,b){ return a.x0-b.x0; }), cl=[];
    nt.forEach(function(w){ var c=cl[cl.length-1]; if(c && w.x0-c.x1<ch*3){ c.x1=Math.max(c.x1,w.x1); c.n++; c.ys.push(w.y0); c.xs.push(w.x1); c.x0s.push(w.x0); } else cl.push({x0:w.x0, x1:w.x1, n:1, ys:[w.y0], xs:[w.x1], x0s:[w.x0]}); });
    cl=cl.filter(function(c){ return c.n>=4; }).sort(function(a,b){ return b.n-a.n; }).slice(0,2).sort(function(a,b){ return a.x0-b.x0; });
    if(cl.length===2) cols=cl.map(function(c){ c.ys.sort(function(a,b){ return a-b; }); c.xs.sort(function(a,b){ return a-b; }); c.x0s.sort(function(a,b){ return a-b; }); return {x0:c.x0s[Math.floor(c.x0s.length*0.15)], x1:c.xs[Math.floor(c.xs.length*0.8)], y1:c.ys[0]-ch*0.6, nums:true}; }); }   // percentiles: one stray token (menu, range note) must not stretch the column
  if(window.__mscrDbg) out.monHw=JSON.stringify(W0.filter(function(w){ return /status|setup|cycle/i.test(w.t); }).map(function(w){ return [w.t,Math.round(w.x0),Math.round(w.y0),Math.round(w.x1),Math.round(w.y1)]; }))+' W'+m.W+' cols '+JSON.stringify(cols);
  function band(x0, y0, x1, y1){ if(m.dim && !band.one){ // v2.8.9: several pictures / thresholds, keep the one whose numbers best match the screen font
      var C=[[null,0.3]]; [0.4,0.45,0.5,0.55].forEach(function(k){ C.push(["g",k]); C.push(["gp",k]); }); var best=null;
      var all=[]; C.forEach(function(c, ci){ band.one=c; var r=band(x0, y0, x1, y1); band.one=null;
        var sc=r.length? r.reduce(function(a,q){ return a+q.md; },0)/r.length + (r.some(function(q){ return [3,4,6].indexOf(q.v.length)<0; })? 0.3 : 0) + (r.length>2? 0.2 : 0) + (ci? 0 : -0.02) : 2;
        all.push({r:r, sc:sc}); if(!best || sc<best.sc) best={r:r, sc:sc}; });
      best.r.forEach(function(q, qi){ all.forEach(function(a){ if(a.sc>best.sc+0.08 || a.r.length!==best.r.length) return; var t=a.r[qi].v; if(t.length!==q.v.length) return;   // Ø vs 8 disagreement → check
        for(var i=0;i<t.length;i++) if(t[i]!==q.v[i] && /[08]/.test(t[i]) && /[08]/.test(q.v[i])){ q.c=Math.min(q.c, 0.5); q.amb=true; } }); });
      return best.r; }
    if(band.one) mscrInk.mode=band.one[0]; var cv=mscrInk(src, m.s, x0, y0, x1, y1, window.__monTH||64, band.one? band.one[1] : window.__monK!=null? window.__monK : 0.3), G=cv._glyphs||[]; mscrInk.mode=null; if(window.__mscrDbg) window.__mscrDbg.push(['band', cv.toDataURL(), mscrCropUrl(m.c,x0,y0,x1,y1,0)]); if(window.__mscrDbg) window.__mscrGl=(window.__mscrGl||[]).concat([['band', G.map(function(x){ return Array.from(x.bm).join(''); }), G.map(function(x){return +x.ar.toFixed(2);})]]); if(!G.length) return [];
    var R=G.map(function(q){ return mscrZero8(q, mscrGlyph(q)); }), aw=G.reduce(function(a,q){ return a+(q.x1-q.x0); },0)/G.length, grp=[[0]];
    for(var i=1;i<G.length;i++){ if(G[i].x0-G[i-1].x1>aw*0.8) grp.push([]); grp[grp.length-1].push(i); }
    return grp.map(function(g){ var t=g.map(function(i){ return R[i].ch; }).join("").replace(/[^0-9]/g,""), md=Math.max.apply(null, g.map(function(i){ return R[i].d; })), c=Math.min.apply(null, g.map(function(i){ return R[i].c; }));
      if(band.one && md<0.19 && g.every(function(i){ return /[0-9]/.test(R[i].ch); })) c=Math.max(c, md<0.14? 0.85 : 0.72);   // v2.8.9: every glyph a close font match (as for boxes)
      return {v:t, c:c, md:md, n:g.length, x0:x0+(G[g[0]].x0-20)/cv.width*(x1-x0)}; }).filter(function(r){ return r.v; }); }
  // v2.8.3: skew of the photo from neighbouring words on one text line (median dy/dx); lines are grouped on de-skewed centres
  var sl=[]; W.forEach(function(a){ var h=a.y1-a.y0, ac=(a.y0+a.y1)/2, best=null; W.forEach(function(b){ if(b===a || b.x0<a.x1 || b.x0-a.x1>h*3) return; var bc=(b.y0+b.y1)/2; if(Math.abs(bc-ac)>h*0.5 || Math.abs((b.y1-b.y0)-h)>h*0.3) return; if(!best || b.x0<best.x0) best=b; });
    if(best){ var dx=(best.x0+best.x1-a.x0-a.x1)/2; if(dx>h) sl.push(((best.y0+best.y1)/2-ac)/dx); } });
  sl.sort(function(a,b){ return a-b; }); var slope=sl.length>=8? sl[sl.length>>1] : 0, xm=m.W/2; if(Math.abs(slope)>0.08) slope=0;
  function ycAt(w){ return (w.y0+w.y1)/2 - slope*((w.x0+w.x1)/2-xm); }
  out.monSlope=+slope.toFixed(4);
  function mkLines(WW){ var ls=[]; WW.slice().sort(function(a,b){ return ycAt(a)-ycAt(b); }).forEach(function(w){ var cy=ycAt(w), h=w.y1-w.y0, L=ls.length? ls[ls.length-1] : null;
    if(L && Math.abs(cy-L.cy)<Math.max(h,L.h)*0.55){ L.w.push(w); L.cy=(L.cy*(L.w.length-1)+cy)/L.w.length; } else ls.push({cy:cy, h:h, w:[w]}); }); return ls; }
  // v2.8.3: the photo is slanted — the right-hand column sits half a line higher than the left, so lines are grouped per column
  var sideL=null; if(cols.length===2){ var bnd0=cols[0].x1+(cols[0].x1-cols[0].x0)*0.15; sideL=[mkLines(W.filter(function(w){ return w.x0<bnd0; })), mkLines(W.filter(function(w){ return w.x0>=bnd0; }))]; }
  lines.forEach(function(L){ if(!(cols.length===2 && L.cy>cols[0].y1)) L.w.forEach(function(w){ if(num.test(w.t)) temps.push(w); }); });
  if(sideL) [0,1].forEach(function(ci){ sideL[ci].forEach(function(L){ L.w.sort(function(a,b){ return a.x0-b.x0; });
    var hs=L.w.map(function(w){ return w.y1-w.y0; }).sort(function(a,b){ return a-b; }), h=hs[hs.length>>1];
    if(!(L.cy+slope*((cols[ci].x0+cols[ci].x1)/2-xm)>cols[ci].y1)) return;
    var c=cols[ci], bx0=c.x0-(c.x1-c.x0)*(c.nums? 0.04 : 0.1), bx1=c.x1+(c.x1-c.x0)*(c.nums? 0.04 : 0.15), lx0= ci? cols[0].x1+(cols[0].x1-cols[0].x0)*0.15 : -1;
        var lab=L.w.filter(function(w){ return w.x0>lx0 && w.x1<bx0+h && !num.test(w.t) && !/^[:;.]+$/.test(w.t); });
        if(!lab.length) return;
        // the value band follows the line's own tilt: centre from the number tokens near the column when there are any
        var nk=L.w.filter(function(w){ return num.test(w.t) && w.x0>bx0-h && w.x1<bx1+h; }), vcy=L.cy+slope*((bx0+bx1)/2-xm);
        var vals=band(bx0, vcy-h*0.8, bx1, vcy+h*0.8), tk=null; tk=nk.map(function(w){ return w.t.replace(/[^0-9OoDQSsBZz]/g,"").replace(/[OoDQ]/g,"0").replace(/[Ss]/g,"5").replace(/[B]/g,"8").replace(/[Zz]/g,"2"); });
        if(vals.length<2 || vals.some(function(r){ return r.c<0.1; })){ // v2.8.3: cursor on the SETUP value (dark digits on a yellow block)
          var mx2=bx0+(bx1-bx0)*0.52, cr=mscrCursor(src, m.s, mx2, vcy-h*0.8, bx1, vcy+h*0.8, 0);
          if(cr && cr.rg.t.replace(/[^0-9]/g,"").length>=3){ var st0=band(bx0, vcy-h*0.8, mx2, vcy+h*0.8).slice(-1);
            vals=st0.concat([{v:cr.rg.t.replace(/[^0-9]/g,""), c:Math.min(0.55, cr.rg.c), n:cr.rg.t.length, cursor:true}]); tk=[]; } }
        // fuse with Tesseract: it reads the slashed zero as 8 but gets 1/2/5/6/7 right where the small glyphs blur
        if(vals.length>2) vals=vals.slice(-2);
        if(tk.length && tk.length===vals.length) vals=vals.map(function(r,i){ var t=tk[i]; if(r.md!=null && r.md<0.19 && r.c>=0.72) return r;   // v2.8.9: a clean screen-font read beats Tesseract (it reads Ø as 6 or 8)
          if(t.length!==r.v.length){ if(r.c<0.3 && t.length>=2 && t.length<=4){ return {v:t.replace(/8/g,"0"), c:0.3, n:t.length}; } return r; }
          var v="", agree=true; for(var k=0;k<t.length;k++){ var a=t[k], g=r.v[k]; if(a===g || a==="8") v+=g; else { v+=a; if(!(g==="0"&&a==="0")) agree=false; } }
          return {v:v, c:r.amb? Math.min(r.c, 0.5) : agree? Math.max(r.c, 0.75) : Math.max(0.5, Math.min(0.7, r.c+0.3)), n:r.n}; });
        items.push({label:lab.map(function(w){ return w.t; }).join(" ").replace(/[:;.]+$/,"").trim(), vals:vals, cy:vcy, box:[bx0, vcy-h*0.8, bx1, vcy+h*0.8], ci:ci, h:h, bx:[bx0,bx1]}); }); });
  // v2.8.9: lines Tesseract missed — each column is 11 evenly spaced lines in a fixed order (MSCR_MON 0-10 left, 11-21 right):
  // fit line number → height on the lines that were found and read the missing ones there
  if(sideL && m.dim) [0,1].forEach(function(ci){
    var P=[]; items.forEach(function(it){ if(it.ci!==ci) return; var lab=it.label.replace(/\s+/g," "), k=-1, at=-1; MSCR_MON.forEach(function(d,j){ if(j<ci*11 || j>=ci*11+11) return; var mm=lab.match(d[0]); if(mm && mm.index>at){ k=j; at=mm.index; } }); if(k>=0) P.push({k:k-ci*11, cy:it.cy, it:it}); });
    if(P.length<3) return;
    function fit(Q){ var n=Q.length, mx=0, my=0, sxy=0, sxx=0; Q.forEach(function(p){ mx+=p.k/n; my+=p.cy/n; }); Q.forEach(function(p){ sxy+=(p.k-mx)*(p.cy-my); sxx+=(p.k-mx)*(p.k-mx); }); var b=sxx? sxy/sxx : 0; return {a:my-b*mx, b:b}; }
    var F=fit(P); P=P.filter(function(p){ return Math.abs(F.a+F.b*p.k-p.cy)<F.b*0.35; }); if(P.length<3) return; F=fit(P);
    if(F.b<=0) return; var hh=P.map(function(p){ return p.it.h; }).sort(function(a,b){ return a-b; })[P.length>>1], bxx=P[0].it.bx, have={};
    P.forEach(function(p){ have[p.k]=1; });
    // a line read under the wrong label (two labels on one line) is dropped when the fit says it belongs elsewhere
    items=items.filter(function(it){ if(it.ci!==ci) return true; return P.some(function(p){ return p.it===it; }) || !MSCR_MON.slice(ci*11, ci*11+11).some(function(d){ return d[0].test(it.label.replace(/\s+/g," ")); }); });
    var hb=Math.min(hh*0.8, F.b*0.48);   // half the band height: never more than half the line pitch (Tesseract boxes on a dim photo are tall)
    function cmean(v){ return v.length? v.reduce(function(a,r){ return a+r.c; },0)/v.length : 0; }
    for(var k=0;k<11;k++){ var y=F.a+F.b*k, sn=mscrSnapY(src, m, bxx[0], y-hb*0.9, bxx[1], y+hb*0.9); if(sn && Math.abs((sn[0]+sn[1])/2-y)<F.b*0.4) y=(sn[0]+sn[1])/2;   // onto the text line itself
      if(have[k]){ var p=P.filter(function(q){ return q.k===k; })[0], it=p.it; if(it.box[3]-it.box[1]<=F.b*1.1) continue;
        var v2=band(bxx[0], y-hb, bxx[1], y+hb); if(v2.length>2) v2=v2.slice(-2);
        if(v2.length>=it.vals.length && cmean(v2)>cmean(it.vals)+0.1){ it.vals=v2.map(function(r){ return {v:r.v, c:Math.min(r.c, 0.85), n:r.n}; }); it.box=[bxx[0], y-hb, bxx[1], y+hb]; }
        continue; }
      var v=band(bxx[0], y-hb, bxx[1], y+hb);
      if(v.length>2) v=v.slice(-2); if(!v.length) continue;
      items.push({label:MSCR_MON[ci*11+k][2], vals:v.map(function(r){ return {v:r.v, c:Math.min(r.c, 0.85), n:r.n}; }), cy:y, box:[bxx[0], y-hb, bxx[1], y+hb], ci:ci, h:hh, fill:true}); } });

  // older path when the headings were not found: Tesseract tokens re-read one by one
  if(cols.length<2) lines.forEach(function(L){
    var lab=[], vals=[];
    function flush(){ if(lab.length && vals.length){ var w=vals[vals.length-1]; items.push({label:lab.map(function(w){ return w.t; }).join(" ").replace(/[:;]+$/,"").trim(), vals:vals.slice(0,2).map(function(w){ return readNum(w, w.t.replace(/[^0-9OoDQ]/g,"").length); }), cy:L.cy, box:[w.x0,w.y0,w.x1,w.y1]}); } lab=[]; vals=[]; }
    L.w.forEach(function(w){ var t=w.t.replace(/^[:;]+|[:;]+$/g,"");
      if(num.test(w.t) && t){ if(lab.length) vals.push(w); else temps.push(w); }
      else if(/^[:;]$/.test(w.t)) return;
      else { if(vals.length) flush(); lab.push(w); } });
    flush(); });
  out.screen={id:"tmc-monitor", title:"TMC 250E · Machine monitor screen", kw:1, found:0, total:MSCR_MON.length};
  var found=0; out.slots={};
  items.forEach(function(it){ var lab=it.label.replace(/\s+/g," ");
    var def=null, at=-1; MSCR_MON.forEach(function(d){ if(seen[d[2]]) return; var mm=lab.match(d[0]); if(mm && mm.index>at){ def=d; at=mm.index; } }); if(!def) return; // two labels run together → the last one owns the values
    var R=it.vals.slice(-2); if(!R.length) return; seen[def[2]]=1; found++;
    var set=R[R.length-1], st=R.length>1? R[0] : null;
    var c=set.c; if(R.length<2 && def[1]!=="cavities") c=Math.min(c,0.45);
    if(set.v) out.slots["mon:"+def[2]]={v:set.v,c:c};
    if(def[1] && MS_P[def[1]] && set.v){ var P=MS_P[def[1]], bb=it.box;
      out.rows.push({id:def[1], vals:P.staged? [set.v,"",""] : [set.v], extra:"", same:false, crop:mscrCropUrl(m.c, bb[0], bb[1], bb[2], bb[3], 6), typed:true, ocr:"setup "+set.v+(st? " (status "+st.v+")" : ""), state:"read", conf:+Math.min(0.9,c).toFixed(2), screen:true}); }
    out.notesList.push({label:def[2], text:(st? st.v+" / " : "")+set.v, conf:c}); });
  // barrel temperatures: the numbers in the heater strip above "SCREW R.P.M." (nozzle at the left, collar box at the right) — actual readings
  var rpm=words.filter(function(w){ return /r\.?p\.?[mn]/i.test(w.t); })[0], tit=words.filter(function(w){ return /machine/i.test(w.t); })[0];
  var tz=temps.filter(function(w){ var cy=(w.y0+w.y1)/2; return (!rpm || cy<rpm.y0) && (!tit || cy>tit.y0-(tit.y1-tit.y0)*2) && w.t.replace(/[^0-9OoDQ]/g,"").length===3; }).sort(function(a,b){ return a.x0-b.x0; });
  if(rpm){ var rw=words.filter(function(w){ return num.test(w.t) && Math.abs((w.y0+w.y1)/2-(rpm.y0+rpm.y1)/2)<(rpm.y1-rpm.y0) && w.x0>rpm.x0; })[0]; if(rw){ var rv=readNum(rw,3); out.notesList.push({label:"Screw R.P.M.", text:rv.v, conf:rv.c}); } }
  if(rpm && tz.length<4){ // v2.8.3: Tesseract found (almost) none of the heater temps → read the strip above SCREW R.P.M. in the screen font
    var rh=rpm.y1-rpm.y0, rsn=m.dim? mscrSnapY(src, m, rpm.x0, rpm.y0, rpm.x1, rpm.y1) : null; if(rsn && (rsn[1]-rsn[0])/1.5<rh) rh=(rsn[1]-rsn[0])/1.5;   // v2.8.9: Tesseract boxes on a dim photo are taller than the letters
    var rcy=(rpm.y0+rpm.y1)/2-slope*0, ty0=rcy-rh*2.9, bx0h=rpm.x0-rh*24, bx1h=rpm.x0+rh*21;
    var cand=[]; [-0.3,0,0.3].forEach(function(o){ var bb=[], NS=6, sw=(bx1h-bx0h)/NS;   // short overlapping pieces, each at its own height (the strip is slanted)
      for(var si=0; si<NS; si++){ var xa=bx0h+si*sw-sw*0.25, xb=xa+sw*1.5, yy=ty0+o*rh+slope*((xa+xb)/2-rpm.x0);
        band(xa, yy-rh*0.55, xb, yy+rh*0.55).forEach(function(r){ if(r.v.length!==3) return; var dup=bb.filter(function(q){ return Math.abs(q.x0-r.x0)<rh*1.2; })[0]; if(dup){ if(r.c>dup.c){ dup.v=r.v; dup.c=r.c; } } else bb.push(r); }); }
      bb.sort(function(a,b){ return a.x0-b.x0; }); if(bb.length>cand.length || (bb.length===cand.length && bb.reduce(function(a,r){ return a+r.c; },0)>cand.reduce(function(a,r){ return a+r.c; },0))) cand=bb; });
    if(cand.length>=4){ var gp=[]; for(var gi=1; gi<cand.length; gi++) gp.push(cand[gi].x0-cand[gi-1].x0); var gm=gp.slice().sort(function(a,b){ return a-b; })[gp.length>>1];   // heater boxes are evenly spaced: drop PRESSURE 14: 020 etc.
      while(cand.length>4 && cand[1].x0-cand[0].x0>gm*1.35) cand.shift(); while(cand.length>4 && cand[cand.length-1].x0-cand[cand.length-2].x0>gm*1.35) cand.pop(); }
    if(window.__mscrDbg) out.monHeat=JSON.stringify(cand);
    if(cand.length>=4){ var tw3=rh*1.6; tz=cand.map(function(r){ return {t:r.v, x0:r.x0, x1:r.x0+tw3, y0:ty0-rh/2, y1:ty0+rh/2, c:r.c, _r:r}; }); } }
  if(tz.length>=2 && tz.length<7){ // v2.8.1: Tesseract drops boxed temps (box edges read as brackets) — read the whole heater row in the screen font
    var ty=tz.map(function(w){ return (w.y0+w.y1)/2; }).sort(function(a,b){ return a-b; })[tz.length>>1], th=tz.reduce(function(a,w){ return a+(w.y1-w.y0); },0)/tz.length, xr=Math.max.apply(null, words.map(function(w){ return w.x1; }));
    var bnd=band(tz[0].x0-th*6, ty-th*0.32, Math.min(xr, tz[tz.length-1].x1+th*8), ty+th*0.32);
    if(window.__mscrDbg) window.__monBnd=JSON.stringify(bnd); bnd=bnd.filter(function(r){ return r.v.length===3; });
    if(bnd.length>tz.length){ var tw2=th*1.6; tz=bnd.map(function(r){ return {t:r.v, x0:r.x0, x1:r.x0+tw2, y0:ty-th/2, y1:ty+th/2, c:r.c, _r:r}; }); } }
  if(tz.length>=4){ var T=tz.map(function(w){ return w._r? {v:w._r.v, c:w._r.c} : readNum(w,3); }), ids=["nozzle","zone1","zone2","zone3","zone4","zone5","zone6","zone7"], col=tz.length>=7? T.pop() : null, tw=tz.slice(0,T.length);
    T.forEach(function(r,i){ if(!r.v || !ids[i] || !MS_P[ids[i]]) return; var w=tw[i];
      out.rows.push({id:ids[i], vals:[r.v], extra:"", same:false, crop:mscrCropUrl(m.c, w.x0, w.y0, w.x1, w.y1, 10), typed:true, ocr:"actual temperature on the monitor screen — the set point is on TEMP. SETTING", state:"read", conf:Math.min(0.55,r.c), screen:true}); });
    out.notesList.push({label:"Barrel temps actual (nozzle → rear)", text:T.map(function(r){ return r.v; }).join(" / "), conf:Math.min.apply(null,T.map(function(r){ return r.c; }))});
    if(col) out.notesList.push({label:"Collar actual", text:col.v, conf:col.c}); }
  // position status
  words.forEach(function(w,i){ var nx=words[i+1]; if(!nx) return;
    if(/^unit:?$/i.test(w.t) && (num.test(nx.t) || (m.dim && /^[0-9a-z]{3,5}$/i.test(nx.t)))){ var r=readNum(nx,4); out.notesList.push({label:"Clamp unit position", text:r.v, conf:r.c}); }
    if(/^screw:?$/i.test(w.t) && (num.test(nx.t) || (m.dim && /^[0-9a-z]{3,5}$/i.test(nx.t) && /:$/.test(w.t)))){ var r2=readNum(nx,4); out.notesList.push({label:"Screw position", text:r2.v, conf:r2.c}); } });
  out.screen.found=found; out.found=found; out.total=MSCR_MON.length;
  if(window.__mscrDbg) out.monTemps=temps.map(function(w){ return w.t+'@'+Math.round(w.x0)+','+Math.round(w.y0); })+' rpm '+(rpm&&rpm.y0)+' tit '+(tit&&tit.y0)+' bnd '+window.__monBnd;
  if(window.__mscrDbg) out.monItems=items.map(function(it){ return [it.label, it.vals.map(function(w){ return w.v+"("+w.c+")"; })]; });
  if(window.__mscrDbg){ out.monBoxes=items.map(function(it){ return [it.label, it.box.map(Math.round), it.vals.map(function(w){ return w.v; }).join("/")]; }); window.__mscrDbg.push(["monimg", m.c.toDataURL("image/jpeg",0.9)]); }
}
function mscrIsTemp(text){ var t=String(text||""), n=0;
  if(/temperature/i.test(t) && /setting/i.test(t)) n++;
  [/zone/i, /collar/i, /\boil\b/i, /p[o0][wnm]er/i, /alar[mn]/i, /preset|status\s*temp/i, /switch/i, /keep/i, /high\s*alar/i, /low\s*alar/i, /\bh[1il]\s+h2\b/i].forEach(function(re){ if(re.test(t)) n++; });   // v2.8.9: + misread spellings, H1 H2 headings
  return n>=6 && !/cushion\s*limit|suck\s*back|corepull/i.test(t); }
function mscrTemp(src, m, words, out){
  out.screen={id:"tmc-temp", title:"TMC 250E · Temperature setting screen", kw:1, found:0, total:8};
  var zw=words.filter(function(w){ return /^zone$/i.test(w.t); })[0], W=words;
  function cy(w){ return (w.y0+w.y1)/2; } function cx(w){ return (w.x0+w.x1)/2; }
  if(!zw){ out.unknown=true; return; }
  var zh=zw.y1-zw.y0, hdr=W.filter(function(w){ return w.x0>zw.x1+zh*2 && Math.abs(cy(w)-cy(zw))<zh*1.2 && /^(h\s*\w|collar|oil|0il|ol)/i.test(w.t); }).sort(function(a,b){ return a.x0-b.x0; });
  var col=W.filter(function(w){ return /^collar$/i.test(w.t) && Math.abs(cy(w)-cy(zw))<zh*1.5; })[0], oil=W.filter(function(w){ return /^(oil|0il|o1l)$/i.test(w.t) && Math.abs(cy(w)-cy(zw))<zh*1.5; })[0];
  var hs=hdr.filter(function(w){ return /^h/i.test(w.t) && w.t.length<=3 && (!col || w.x1<col.x0); });
  if(hs.length<3){ out.unknown=true; return; }
  var th=hs.reduce(function(a,w){ return a+(w.y1-w.y0); },0)/hs.length;
  // evenly spaced H1..H6: fit centre = a + b·i on the headings found (Tesseract reads H5 as HS, H6 as HG)
  var hx=hs.map(cx), sp=(hx[hx.length-1]-hx[0])/Math.max(1,Math.round((hx[hx.length-1]-hx[0])/((hx[1]-hx[0])||1))), idx=hx.map(function(x){ return Math.round((x-hx[0])/sp); });
  var X=[]; for(var i=0;i<6;i++) X.push(hx[0]+(i-idx[0])*sp);
  var xCol=col? cx(col) : X[5]+sp*1.15, xOil=oil? cx(oil) : xCol+sp*1.05; X.push(xCol, xOil);
  var hy=hs.map(cy), slope=hs.length>=2? (hy[hy.length-1]-hy[0])/(hx[hx.length-1]-hx[0]) : 0; if(Math.abs(slope)>0.08) slope=0;
  var y0h=hy[0]-slope*hx[0];
  function yAt(yref, x){ return yref+slope*x; }   // yref: y at x=0 on the de-skewed grid
  var ps=W.filter(function(w){ return /^(power|pomer|powek|pover|poner|ponek)$/i.test(w.t) && w.y0>zw.y1+zh; }).sort(function(a,b){ return a.y0-b.y0; })[0];
  var al=W.filter(function(w){ return /^alarm$/i.test(w.t) && w.x0<X[0]-sp && w.y0>zw.y1 && (!ps || w.y1<ps.y0); }).sort(function(a,b){ return a.y0-b.y0; })[0];   // v2.8.9: not the HIGH/LOW ALARM lines under POWER SWITCH
  var r0=(al? cy(al)-slope*cx(al) : ps? y0h+(cy(ps)-slope*cx(ps)-y0h)*0.22 : y0h+th*3), r3=ps? cy(ps)-slope*cx(ps) : r0+(r0-y0h)*2.2, rs=(r3-r0)/3;
  var rows={alarm:r0, status:r0+rs, preset:r0+rs*2, power:r3, high:r3+rs*0.55, low:r3+rs*1.1};
  // v2.8.9: HIGH ALARM / LOW ALARM lines from their own label words when they were read (the gap under POWER SWITCH varies)
  var hl=[]; W.filter(function(w){ var y=cy(w)-slope*cx(w); return w.x1<X[0]-sp*0.4 && y>r3+rs*0.2 && y<r3+rs*1.7 && /alar|^hi[gq]h|^l[o0]w$|\([+-]\)/i.test(w.t); }).forEach(function(w){ var y=cy(w)-slope*cx(w), L=hl.filter(function(l){ return Math.abs(l-y)<rs*0.25; })[0]; if(L==null) hl.push(y); });
  hl.sort(function(a,b){ return a-b; }); if(hl.length===2 && hl[1]-hl[0]>rs*0.3){ rows.high=hl[0]; rows.low=hl[1]; }
  function rd(x, yr, n, sl){ var y=sl!=null? yr+sl*x : yAt(yr, x), hw=sp*0.42, hh=Math.min(rs*0.36, th*1.05), x0=x-hw, x1=x+hw, y0=y-hh, y1=y+hh;
    var tb=mscrInkBest(src, m, x0, y0, x1, y1, n, 48, 0.4), cv=tb.cv, rg=tb.rg, cur=false;   // v2.8.9: best of several pictures / thresholds
    if(cv._inkF>0.25 && !tb.clean){ var cr=mscrCursor(src, m.s, x0, y0, x1, y1, 0); if(cr){ rg=cr.rg; cur=true; } }
    var D=(rg.g||[]).filter(function(r){ return /[0-9]/.test(r.ch); });
    if(D.length>n){ var bi=0, bs=1e9; for(var a=0;a+n<=D.length;a++){ var sd=0; for(var b=a;b<a+n;b++) sd+=D[b].d; if(sd<bs){ bs=sd; bi=a; } } D=D.slice(bi,bi+n); }
    var v=D.map(function(r){ return r.ch; }).join(""), c=D.length? Math.min.apply(null, D.map(function(r){ return r.c; })) : 0, md=D.length? Math.max.apply(null, D.map(function(r){ return r.d; })) : 1;
    if(!cur && !rg.amb && D.length===n && md<0.19) c=Math.max(c, md<0.14? 0.85 : 0.72);
    if(D.length!==n) c=Math.min(c, 0.4); if(cur) c=Math.min(c, 0.55);
    if(window.__mscrDbg) window.__mscrDbg.push(["tp", cv.toDataURL(), v+" "+c]);
    return {v:v, c:+c.toFixed(2), crop:mscrCropUrl(m.c, x0, y0, x1, y1, 6), cursor:cur}; }
  var names=["H1","H2","H3","H4","H5","H6","Collar","Oil"], ids=["nozzle","zone1","zone2","zone3","zone4","zone5","collar","oil_temp"];
  var pre=X.map(function(x){ return rd(x, rows.preset, 3); }), st=X.map(function(x){ return rd(x, rows.status, 3); });
  // v2.8.9: the lines under the table can tilt more than the headings (lens / CRT curve): their slope from the YES / NO words
  var xL=X[0]-sp*1.5, pwW=W.filter(function(w){ return Math.abs(cy(w)-yAt(rows.power, cx(w)))<rs*0.45 && cx(w)>X[0]-sp*0.5 && /^[yvnw]/i.test(w.t); }), slP=null;
  if(pwW.length>=4){ var mx=pwW.reduce(function(a,w){ return a+cx(w); },0)/pwW.length, my=pwW.reduce(function(a,w){ return a+cy(w); },0)/pwW.length, sxy=0, sxx=0;
    pwW.forEach(function(w){ sxy+=(cx(w)-mx)*(cy(w)-my); sxx+=(cx(w)-mx)*(cx(w)-mx); }); if(sxx>0){ slP=sxy/sxx; if(Math.abs(slP)>0.12) slP=null; } }
  function rr(r){ return slP==null? r : yAt(r, xL)-slP*xL; }
  var hi=X.map(function(x){ return rd(x, rr(rows.high), 3, slP); }), lo=X.map(function(x){ return rd(x, rr(rows.low), 3, slP); });
  out.slots={}; names.forEach(function(n,i){ out.slots["tp:"+n+".set"]=pre[i]; out.slots["tp:"+n+".act"]=st[i]; out.slots["tp:"+n+".high"]=hi[i]; out.slots["tp:"+n+".low"]=lo[i]; });
  var found=0;
  pre.forEach(function(r, i){ if(!r.v || !MS_P[ids[i]]) return; found++;
    out.rows.push({id:ids[i], vals:[r.v], extra:"", same:false, crop:r.crop, typed:true, ocr:"preset temp "+names[i]+" "+r.v+(st[i].v? " (actual "+st[i].v+")" : ""), state:"read", conf:Math.min(0.9, r.c), screen:true}); });
  var pw=X.map(function(x){ var y=slP!=null? rr(rows.power)+slP*x : yAt(rows.power, x), t=W.filter(function(w){ return Math.abs(cx(w)-x)<sp*0.45 && Math.abs(cy(w)-y)<rs*0.4; })[0]; var r=t? (/^[yv]/i.test(t.t)? "YES" : /^[nw]/i.test(t.t)? "NO" : "?") : "?";   // v2.8.9: dim photos read YES as VB, NO as WO
    if(r==="?" && m.dim){ mscrInk.mode="g"; var cv=mscrInk(src, m.s, x-sp*0.4, y-rs*0.3, x+sp*0.4, y+rs*0.3, 48, 0.5); mscrInk.mode=null; var n=(cv._glyphs||[]).length; r= n===3? "YES" : n===2? "NO" : "?"; }   // word missed: YES is three letters, NO two
    return r; });
  function nl(label, arr){ if(arr.some(function(r){ return r && r.v; })) out.notesList.push({label:label, text:names.map(function(n,i){ return n+" "+((arr[i]&&arr[i].v)||"?"); }).join(", "), conf:Math.min.apply(null, arr.map(function(r){ return r? r.c : 0; }))}); }
  nl("Preset temp", pre); nl("Status temp (actual)", st);
  if(pw.some(function(v){ return v!=="?"; })) out.notesList.push({label:"Power switch", text:names.map(function(n,i){ return n+" "+pw[i]; }).join(", "), conf:0.6});
  nl("High alarm (+)", hi); nl("Low alarm (−)", lo);
  out.screen.found=found; out.found=found; out.total=8;
  if(window.__mscrDbg) out.tempDbg={X:X.map(Math.round), rows:rows, slope:slope, sp:sp};
}
var MSCR_MEAN={
  "tmc-ejclamp:ej_fwd_press":"Clamp & Ejector screen › Ejector › PRESS. (stages 1–3) — how hard the ejector pins push",
  "tmc-ejclamp:ej_fwd_speed":"Clamp & Ejector screen › Ejector › SPEED (stages 1–3) — how fast the pins move forward",
  "tmc-ejclamp:ej_fwd_int":"Clamp & Ejector screen › Ejector › PT1 (stages 1–3) — ejector position where each stage ends",
  "tmc-ejclamp:ej_strokes":"Clamp & Ejector screen › Ejector › COUNTER — how many times the ejector strokes each cycle",
  "tmc-ejclamp:open_press":"Clamp & Ejector screen › Clamp open › PRESS. (stages 1–3, the screen shows them 3 2 1) — mold opening force",
  "tmc-ejclamp:open_speed":"Clamp & Ejector screen › Clamp open › SPEED — mold opening speed of each stage",
  "tmc-ejclamp:open_int":"Clamp & Ejector screen › Clamp open › POSIT. — clamp position where each opening stage ends",
  "tmc-ejclamp:close_press":"Clamp & Ejector screen › Clamp close › PRESS. (stages 1–3) — mold closing force",
  "tmc-ejclamp:close_speed":"Clamp & Ejector screen › Clamp close › SPEED — mold closing speed of each stage",
  "tmc-ejclamp:close_int":"Clamp & Ejector screen › Clamp close › POSIT. — clamp position where each closing stage ends",
  "tmc-inject:inj_speed":"Injection & Cushion screen › SPEED boxes, stages 1–3 (right end of the top row) — fill speed",
  "tmc-inject:inj_int":"Injection & Cushion screen › position boxes under the speeds — screw position where each injection stage ends",
  "tmc-inject:hold_press":"Injection & Cushion screen › Hold pressure stage, top row of boxes (stages 1–3, right to left) — pack / hold pressure",
  "tmc-inject:hold_time":"Injection & Cushion screen › Hold pressure stage, bottom row of boxes — how long each hold stage lasts",
  "tmc-inject:hold_speed":"Injection & Cushion screen › HOLD PRESSURE SPEED <  > — screw speed during hold",
  "tmc-inject:switchover":"Injection & Cushion screen › Transfer mode › POSIT. SET (x.1) — screw position where injection switches to hold",
  "tmc-inject:cushion":"Injection & Cushion screen › Cushion limit › ACTUAL [ ] — screw position left after hold (cushion)",
  "tmc-charge:back_press":"Screw & Carriage screen › Screw rotate / charge › PRESS. (stages 1–3) — back pressure while the screw charges",
  "tmc-charge:screw_speed":"Screw & Carriage screen › Screw rotate / charge › SPEED — screw speed while charging",
  "tmc-charge:screw_int":"Screw & Carriage screen › Screw rotate / charge › PT 1–3 — screw position where each charge stage ends (last = shot size)",
  "tmc-charge:suck_back":"Screw & Carriage screen › Suck back › position — how far the screw pulls back after charging (decompression)",
  "tmc-charge:charge_delay":"Screw & Carriage screen › DELAY TIME < > — wait before the screw starts charging",
  "tmc-monitor:cycle":"Machine monitor screen › CYCLE TIME, SETUP column — cycle time limit (status column = last cycle)",
  "tmc-monitor:cycle_int":"Machine monitor screen › CYCLE INTERVAL TIME, SETUP — pause between cycles",
  "tmc-monitor:cooling":"Machine monitor screen › COOLING TIME, SETUP — how long the part cools in the closed mold",
  "tmc-monitor:cavities":"Machine monitor screen › CAVITIES NO. ON MOLD — parts made each shot",
  "tmc-monitor:charge_delay":"Machine monitor screen › CHARGE DELAY TIME, SETUP — wait before the screw starts charging",
  "tmc-monitor:temp":"Machine monitor screen › heater strip (actual reading, nozzle at the left) — the set point is on TEMP. SETTING",
  "tmc-temp:temp":"Temp. setting screen › PRESET TEMP. row — barrel heater set point (status row = actual)",
  "tmc-temp:nozzle":"Temp. setting screen › PRESET TEMP., column H1 — nozzle heater set point",
  "tmc-temp:collar":"Temp. setting screen › PRESET TEMP., COLLAR column — feed throat (collar) set point",
  "tmc-temp:oil_temp":"Temp. setting screen › PRESET TEMP., OIL column — hydraulic oil temperature set point"
};
function mscrMeanOf(sid, id){ if(!sid) return ""; var z=/^zone(\d)$/.exec(id);
  if(sid==="tmc-temp" && z) return "Temp. setting screen › PRESET TEMP., column H"+(+z[1]+1)+" — barrel heater set point (zone "+z[1]+" counting from the nozzle)";
  if(sid==="tmc-monitor" && (z || id==="nozzle")) return MSCR_MEAN["tmc-monitor:temp"];
  return MSCR_MEAN[sid+":"+id]||""; }
function mscrRead(src, onProg){
  src=mscrLocate(src);
  var m=mscrMask(src, MSCR_W), boxes=mscrBoxes(m); m.dim=mscrIsDim(m, src) || !!window.__dimAll; var wkP=tessWorker(), out={kind:"screen", rows:[], header:{}, notesList:[], boxes:boxes.length};
  var words=[], text="";
  return wkP.then(function(wk){
    if(onProg) onProg("Reading the screen headings…", 5);
    return wk.setParameters({tessedit_pageseg_mode:"11", tessedit_char_whitelist:""}).then(function(){ return wk.recognize(m.ink); }).then(function(r){
      words=(r.data.words||[]).map(function(w){ return {t:String(w.text||"").trim(), x0:w.bbox.x0, y0:w.bbox.y0, x1:w.bbox.x1, y1:w.bbox.y1, c:(w.confidence||0)/100}; }).filter(function(w){ return w.t; });
      text=words.map(function(w){ return w.t; }).join(" "); if(window.__mscrDbg) out.words=words.map(function(w){ return [w.t,Math.round(w.x0),Math.round(w.y0),Math.round(w.x1),Math.round(w.y1)]; });
      var kwB=function(t){ return Math.max.apply(null, MSCR_DEFS.map(function(d){ return d.keys.filter(function(re){ return re.test(t); }).length/d.keys.length; })); };
      if(window.__mscrDbg) out.kwb=[kwB(text), boxes.length];
      var monN=function(t){ return MSCR_MON.filter(function(d){ return t.split(/\s{0,}(?=\b)/).length && new RegExp(d[0].source.replace(/^\^|\$$/g,""), "i").test(t); }).length; };
      if(mscrIsMonitor(text) && monN(text)<MSCR_MON.length*0.8){ // v2.8.9: monitor screen with labels missing → the green-channel words may be cleaner
        return wk.recognize(mscrGreenInk(m)).then(function(r2){ var w2=(r2.data.words||[]).map(function(w){ return {t:String(w.text||"").trim(), x0:w.bbox.x0, y0:w.bbox.y0, x1:w.bbox.x1, y1:w.bbox.y1, c:(w.confidence||0)/100}; }).filter(function(w){ return w.t; }), t2=w2.map(function(w){ return w.t; }).join(" ");
          if(window.__mscrDbg){ out.words2=t2; out.monN=[monN(text), monN(t2)]; }
          if(mscrIsMonitor(t2) && monN(t2)>monN(text)){ words=w2; text=t2; out.greenOCR=true; } }); }
      var tempOk=function(W){ var zw=W.filter(function(w){ return /^zone$/i.test(w.t); })[0]; if(!zw) return false; var zh=zw.y1-zw.y0;   // the checks mscrTemp starts with
        return W.filter(function(w){ return w.x0>zw.x1+zh*2 && Math.abs((w.y0+w.y1)/2-(zw.y0+zw.y1)/2)<zh*1.2 && /^h\s*\w/i.test(w.t) && w.t.length<=3; }).length>=3; };
      if((!mscrIsMonitor(text) && !mscrIsTemp(text) && (window.__greenOCR || boxes.length<14 || kwB(text)<0.6)) || (mscrIsTemp(text) && !tempOk(words))){ // v2.8.9: few value boxes and no screen recognised → read the words again from the green channel
        return wk.recognize(mscrGreenInk(m)).then(function(r2){ var w2=(r2.data.words||[]).map(function(w){ return {t:String(w.text||"").trim(), x0:w.bbox.x0, y0:w.bbox.y0, x1:w.bbox.x1, y1:w.bbox.y1, c:(w.confidence||0)/100}; }).filter(function(w){ return w.t; }), t2=w2.map(function(w){ return w.t; }).join(" ");
          if(window.__mscrDbg) out.words2=t2;
          if(((mscrIsMonitor(t2) || mscrIsTemp(t2)) && !(mscrIsTemp(text) && !tempOk(w2))) || kwB(t2)>kwB(text)+0.15){ words=w2; text=t2; out.greenOCR=true; if(window.__mscrDbg) out.words=w2.map(function(w){ return [w.t,Math.round(w.x0),Math.round(w.y0),Math.round(w.x1),Math.round(w.y1)]; }); } }); }
    }).then(function(){
      if(mscrIsMonitor(text)) return mscrMonitor(src, m, words, out);
      if(mscrIsTemp(text)){ mscrTemp(src, m, words, out); if(!out.unknown) return; out.unknown=false; }   // v2.8.3   // v2.8.1: Machine Monitor (no boxes: label : status setup)
      // pick the screen: header keywords + how well its box layout fits
      var best=null;
      MSCR_DEFS.forEach(function(def){ var kw=def.keys.filter(function(re){ return re.test(text); }).length/def.keys.length, fit=mscrFit(def, boxes); if(!fit) return;
        var ex=boxes.length? Math.max(0,fit.extra)/boxes.length : 1, sc=kw*0.5+fit.score*0.5-ex*0.5; out.fits=(out.fits||[]).concat([[def.id, +kw.toFixed(2), fit.matched, fit.total, fit.extra, boxes.length]]);
        if(!best || sc>best.sc) best={def:def, fit:fit, sc:sc, kw:kw, ex:ex}; });
      if(!best || best.fit.score<0.5 || best.ex>0.2){ out.unknown=true; return; } // v2.7.1: many boxes the layout doesn't explain → a screen we don't know yet
      var def=best.def, fit=best.fit, by={}; fit.placed.forEach(function(q){ by[q.key]=q; });
      out.screen={id:def.id, title:def.title, kw:+best.kw.toFixed(2), found:fit.matched, total:fit.total};
      out.found=fit.matched; out.total=fit.total;
      var slotVal={}, keys=fit.placed.filter(function(q){ return q.digits && !q.text; });
      // OCR each box interior
      return keys.reduce(function(p, q, i){ return p.then(function(){
        if(onProg) onProg("Reading screen values — box "+(i+1)+" of "+keys.length, Math.round(10+i/keys.length*85));
        var bw=q.x1-q.x0, bh=q.y1-q.y0, ix=bw*0.07, iy=bh*0.13;
        var bi0=mscrInkBest(src, m, q.x0+ix, q.y0+iy, q.x1-ix, q.y1-iy, q.digits), cv=bi0.cv;
        if(window.__mscrDbg) window.__mscrDbg.push([q.key, cv.toDataURL(), bi0.tag+" "+JSON.stringify((cv._glyphs||[]).map(function(g,i){ var r=bi0.rg.g; return [g.x0,g.x1,g.y0,g.y1,+g.ar.toFixed(2),+(g.bm.reduce(function(a,b){return a+b;},0)/576).toFixed(2)]; }))+" "+JSON.stringify(bi0.rg.g)]);
        // digits are matched against the screen font (Tesseract reads the slashed zero as 8)
        var rg0=bi0.rg;
        if(cv._inkF>0.3 && !bi0.clean){ // v2.8.1/2.8.3: cursor box = dark digits on a yellow block → find the block, invert it, read it the same way
          var cr=mscrCursor(src, m.s, q.x0, q.y0, q.x1, q.y1, q.digits);
          if(cr){ if(window.__mscrDbg) window.__mscrDbg.push([q.key+"-inv", cr.cv.toDataURL()]); rg0=cr.rg; rg0.cursor=true; cv=cr.cv; }
          else if(cv._inkF>0.3 && mscrCursor.lastBlock){ if(String(rg0.t||"").replace(/[<>]/g,"").length!==q.digits) rg0={t:"", c:0, g:[], cursorFail:true}; else rg0.cursorWeak=true; } }   // v2.8.3: block found but not readable → keep a full-length plain read, unchecked
        return Promise.resolve(rg0).then(function(rg){
          var r={text:rg.t, conf:rg.c}, t=rg.t.replace(/[<>]/g,""), c=rg.c, G=cv._glyphs||[];
          if(q.digits && t.length>q.digits){ t=t.slice(0,q.digits); c=Math.min(c,0.7); } // marker (◆) after the number
          var ink=0, g=cv.getContext("2d").getImageData(0,0,cv.width,cv.height).data; for(var k=0;k<g.length;k+=4) if(g[k]<128) ink++;
          var inkF=cv._inkF, state="read";
          if(!t){ state= (inkF<0.04 || (bi0.empty && !rg.cursor))? "blank" : "unread"; c= state==="blank"? 0.7 : 0.2; }
          else if(q.digits && t.length!==q.digits){ c=Math.min(c, 0.45); }
          // v2.8.3: every glyph a close match to the screen font and the digit count right → trust it even if the 2nd-best margin is thin
          var md=(rg.g||[]).length? Math.max.apply(null, rg.g.map(function(r){ return r.d; })) : 1, clean=!rg.cursor && !rg.amb && q.digits && t.length===q.digits && md<0.19;
          if(clean) c=Math.max(c, md<0.14? 0.85 : 0.72);
          if(!q.found) c=Math.min(c, clean? 0.8 : 0.55);   // box edge broken by the ◆ marker / glare: placed from the layout
          if(rg.cursorWeak) c=Math.min(c,0.3);
          if(rg.cursor){ inkF=0.2; c=Math.min(c,0.55); state=t? "read" : state; }   // cursor block read inverted: show it, let Allen check it
          else if(inkF>0.45){ c=Math.min(c,0.3); }  // highlighted (cursor) box: dark digits on a yellow block
          if(window.__mscrDbg) window.__mscrGl=(window.__mscrGl||[]).concat([[q.key, G.map(function(x){ return Array.from(x.bm).join(''); }), G.map(function(x){return +x.ar.toFixed(2);})]]);
          slotVal[q.key]={v:t, c:+c.toFixed(2), md:+md.toFixed(3), state:state, q:q, raw:r.text, mr:G.map(function(x){return x.midRuns;}).join('')};
        });
      }); }, Promise.resolve()).then(function(){
        out.slots={}; Object.keys(slotVal).forEach(function(k){ var s=slotVal[k]; out.slots[k]={v:s.v, c:s.c, md:s.md, state:s.state, found:s.q.found, raw:s.raw, mr:s.mr}; });
        // picture for a review row: the boxes side by side in stage order 1 / 2 / 3 (the screen shows clamp open as 3 2 1)
        function cropOf(ks){ var qs=ks.map(function(k){ return by[k]; }), pad=8, H=Math.max.apply(null, qs.map(function(q){ return q.y1-q.y0; }))+pad*2, gap=14;
          var Wt=qs.reduce(function(a,q){ return a+(q.x1-q.x0)+pad*2; },0)+gap*(qs.length-1), c=document.createElement("canvas"); c.width=Math.round(Wt); c.height=Math.round(H);
          var g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); var x=0;
          qs.forEach(function(q){ var w=q.x1-q.x0+pad*2, h=q.y1-q.y0+pad*2; g.drawImage(m.c, Math.max(0,q.x0-pad), Math.max(0,q.y0-pad), w, h, x, (H-h)/2, w, h); x+=w+gap; });
          if(c.width>380){ var sc=380/c.width, d=document.createElement("canvas"); d.width=380; d.height=Math.round(c.height*sc); d.getContext("2d").drawImage(c,0,0,d.width,d.height); c=d; }
          return c.toDataURL("image/jpeg", 0.85); }
        Object.keys(def.fields).forEach(function(id){
          var ks=def.fields[id], P=MS_P[id]; if(!P) return;
          var ss=ks.map(function(k){ return slotVal[k]; }), vals=ss.map(function(s){ return s && s.state==="read"? s.v : ""; });
          var any=ss.some(function(s){ return s && s.state==="read"; });
          var row={id:id, vals:P.staged? (vals.concat(["","",""])).slice(0,3) : [vals[0]], extra:"", same:false, crop:cropOf(ks), typed:true, ocr:ss.map(function(s){ return s? s.raw : ""; }).join(" | "),
            state: any? "read" : (ss.every(function(s){ return s && s.state==="blank"; })? "blank" : "unread"),
            conf: +Math.min.apply(null, ss.map(function(s){ return s? (s.state==="blank"? 0.7 : s.c) : 0.2; })).toFixed(2), screen:true};
          if(any && ss.some(function(s){ return s && s.state!=="read"; })) row.conf=Math.min(row.conf, 0.4);
          out.rows.push(row);
        });
        (def.notes||[]).forEach(function(n){ var vs=n[1].map(function(k){ var s=slotVal[k]; return s && s.state==="read"? s.v : "?"; });
          if(vs.every(function(v){ return v==="?"; })) return;
          out.notesList.push({label:n[0], text:vs.join(" / "), conf:Math.min.apply(null, n[1].map(function(k){ return slotVal[k]? slotVal[k].c : 0; }))}); });
        if(!def.status) return;
        // status strip at the bottom: date, cycle time, shot count (same font, no boxes)
        var txt={}; fit.placed.filter(function(q){ return q.text; }).forEach(function(q){
          var cv, rg, tb=null; if(q.key!=="date" && m.dim){ var sy=mscrSnapY(src, m, q.x0, q.y0, q.x1, q.y1); if(sy){ q.y0=sy[0]; q.y1=sy[1]; } tb=mscrInkBest(src, m, q.x0, q.y0, q.x1, q.y1, q.digits, 48, 0.4); cv=tb.cv; rg=tb.rg; }
          else { cv=mscrInk(src, m.s, q.x0, q.y0, q.x1, q.y1, 48, window.__mscrK2!=null? window.__mscrK2 : 0.4); rg=mscrReadGlyphs(cv._glyphs||[], q.key==="date"? "/" : ""); }
          if(window.__mscrDbg) window.__mscrDbg.push([q.key, cv.toDataURL(), mscrCropUrl(m.c,q.x0,q.y0,q.x1,q.y1,0)]);
          if(q.key!=="date" && cv._inkF>0.25 && !(tb && tb.clean)){ var cr=mscrCursor(src, m.s, q.x0, q.y0, q.x1, q.y1, q.digits); if(cr){ rg=cr.rg; rg.cursor=true; } }   // v2.8.3: cursor on a <value>
          if(q.key!=="date" && q.digits && rg.g.length>q.digits){ // v2.8.1: <0010> / [2478]: keep the best-matching run of digits (brackets can pass for a 1)
            var bi=0, bs=1e9; for(var w0=0; w0+q.digits<=rg.g.length; w0++){ var sd=0; for(var w1=w0; w1<w0+q.digits; w1++) sd+=rg.g[w1].d+(/[0-9]/.test(rg.g[w1].ch)? 0 : 1); if(sd<bs){ bs=sd; bi=w0; } }
            var gg=rg.g.slice(bi, bi+q.digits); rg={t:gg.map(function(r){ return r.ch; }).join(""), c:Math.min.apply(null, gg.map(function(r){ return r.c; })), g:gg}; }
          var tmd=(rg.g||[]).filter(function(r){ return /[0-9]/.test(r.ch); }), tdd=tmd.length? Math.max.apply(null, tmd.map(function(r){ return r.d; })) : 1, tc=rg.c;
          if(!rg.cursor && !rg.amb && q.digits && tmd.length===q.digits && tdd<0.19) tc=Math.max(tc, tdd<0.14? 0.85 : 0.72);   // v2.8.3 (see boxes)
          txt[q.key]={v:rg.t, c:rg.cursor? Math.min(rg.c,0.55) : tc, q:q}; if(window.__mscrDbg) window.__mscrGl=(window.__mscrGl||[]).concat([[q.key, (cv._glyphs||[]).map(function(x){ return Array.from(x.bm).join(''); }), (cv._glyphs||[]).map(function(x){return +x.ar.toFixed(2);})]]); });
        var dt=txt.date, dm=dt && dt.v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2})$/);
        if(dm) out.header.date={value:dm[1]+"/"+dm[2]+"/"+dm[3], conf:Math.min(0.5, dt.c),  // small blurry status font: always let Allen check it
 crop:mscrCropUrl(m.c, dt.q.x0, dt.q.y0, dt.q.x1, dt.q.y1, 8)};
        else if(dt && dt.v && /^[0-9/]{4,8}$/.test(dt.v)) out.header.date={value:dt.v, conf:0.3, crop:mscrCropUrl(m.c, dt.q.x0, dt.q.y0, dt.q.x1, dt.q.y1, 8)};
        // v2.8.1: plain-text values on the screen (<0010>, [2478]) — no box, read in the same screen font
        (def.texts||[]).forEach(function(t){ var x=txt[t[0]]; if(!x) return; var v=String(x.v||"").replace(/[^0-9]/g,""), q=x.q;
          if(!v) return; var c=x.c; if(q.digits && v.length!==q.digits) c=Math.min(c,0.4);
          if(t[1] && MS_P[t[1]]){ var P=MS_P[t[1]];
            out.rows.push({id:t[1], vals:P.staged? [v,"",""] : [v], extra:"", same:false, crop:mscrCropUrl(m.c,q.x0,q.y0,q.x1,q.y1,8), typed:true, ocr:x.v, state:"read", conf:+Math.min(c,0.85).toFixed(2), screen:true}); }
          out.notesList.push({label:t[2], text:v, conf:c}); });
        out.status={}; Object.keys(txt).forEach(function(k){ out.status[k]={v:txt[k].v, c:txt[k].c}; });
        if(txt.cycle && txt.cycle.v.length===4 && txt.cycle.c>=0.5) out.notesList.push({label:"Cycle time (screen)", text:txt.cycle.v, conf:txt.cycle.v.length===4? txt.cycle.c : Math.min(0.4,txt.cycle.c)});
        if(txt.shots && txt.shots.v.length===6 && txt.shots.c>=0.5) out.notesList.push({label:"Shot count", text:txt.shots.v, conf:txt.shots.v.length===6? txt.shots.c : Math.min(0.4,txt.shots.c)});
      });
    }).then(function(){ return wk.setParameters({tessedit_char_whitelist:"", tessedit_pageseg_mode:"6"}); }, function(e){ return wk.setParameters({tessedit_char_whitelist:"", tessedit_pageseg_mode:"6"}).then(function(){ throw e; }); });
  }).then(function(){
    out.lines=words.length? [{text:text, conf:0.6}] : [];
    out.rows.forEach(function(r){ if(!r.mean) r.mean=mscrMeanOf(out.screen && out.screen.id, r.id); });   // v2.8.9
    out.notes = out.notesList.length? (out.screen? out.screen.title : "Machine screen")+": "+out.notesList.map(function(n){ return n.label+" "+n.text; }).join("; ") : "";
    out.noteConf = out.notesList.length? Math.min.apply(null, out.notesList.map(function(n){ return n.c||n.conf; })) : 0;
    return out;
  });
}
var YZ_W = 2400;
function yzG(h,d){ return [h,d]; }
var YZ_COLS3 = [yzG(/^p?ress/i,0), yzG(/^vel[oa0]/i,0), yzG(/^to$/i,2)], YZ_COLSF = [yzG(/^force/i,0), yzG(/^vel[oa0]/i,0), yzG(/^to$/i,2)];
var YZ_MODE=/^(no|none|pos\w*|time|continu\w*|shake|hold)$/i;
var YZ_DEFS = [
 {id:"yz-mold", sig:[/protect\s*time/i, /protect\s*from/i, /clamp\s*force/i, /smart\s*mold/i, /(^|\s)c?lose$/i, /(^|\s)(ld\s*|old\s*|mold\s*)?open$/i, /mold\s*adj/i, /lubrica/i], tab:/^mold$/i, title:"Yizumi Mold (clamp)", titles:[/^mold\s*close$/i, /^mold\s*open$/i],
  grids:[{k:"cl", pw:/c?lose$/i, panel:/^mold\s*close$/i, cols:YZ_COLS3, rows:["1","2","3","pr","hp"]}, {k:"op", pw:/open$/i, panel:/^mold\s*open$/i, cols:YZ_COLS3, rows:["1","2","3","E"]}],
  kvs:[["prot",/mold\s*protect\s*time/i,2,1],["protFT",/protect\s*from/i,2,2],["force",/clamp\s*force/i,2,1]],
  fields:{close_press:["cl1.0","cl2.0","cl3.0"], close_speed:["cl1.1","cl2.1","cl3.1"], close_int:["cl1.2","cl2.2","cl3.2"],
    open_press:["op1.0","op2.0","op3.0","opE.0"], open_speed:["op1.1","op2.1","op3.1","opE.1"], open_int:["op1.2","op2.2","op3.2","opE.2"], clamp_tonnage:["force.0"]},
  notes:[["Mold protect psi/%/in",["clpr.0","clpr.1","clpr.2"]],["High pressure psi/%",["clhp.0","clhp.1"]],["Mold protect time s",["prot.0","prot.1"]],["Protect from-to in",["protFT.0","protFT.1"]],["Clamp force US ton (actual / set)",["force.0","force.1"]],["Mold close stages",["clStages"]],["Mold open stages",["opStages"]]]},
 {id:"yz-inject", sig:[/^in[jil]ect$/i, /cut\s*off/i, /plasticize\s*stroke/i, /max\.?\s*veloc/i, /inject\s*time/i, /inject\s*pressure/i, /valve\s*gat/i, /^hold$/i, /inj\.?\s*graph/i], tab:/^inject/i, title:"Yizumi Injection", titles:[/^inject$/i, /^cut\s*off$/i, /allowable/i],
  grids:[{k:"in", panel:/^inject$/i, cols:YZ_COLS3, rows:["1","2","3","E"]}],
  kvs:[["stroke",/plasticize\s*stroke/i,1,2],["allow",/allowable/i,1,0],["coPos",/screw\s*position/i,2,2],["coTime",/^inject\s*time/i,2,[2,1]],["coPress",/^inject\s*pressure/i,1,0,"last"],["coAct",/activation/i,1,2],["injP",/^inject\s*pressure/i,1,0,"first"],["maxV",/max\.?\s*veloc/i,1,1]],
  fields:{inj_press:["in1.0","in2.0","in3.0","inE.0"], inj_speed:["in1.1","in2.1","in3.1","inE.1"], inj_int:["in1.2","in2.2","in3.2"], switchover:["coPos.1"]},
  cutoff:[["Screw position",/screw\s*position$/i,"coPos"],["Inject time",/inject\s*time$/i,"coTime"],["Inject pressure",/inject\s*pressure$/i,"coPress"]],
  notes:[["Cut off: switch-over on (ticked)",["coMode"]],["Inject pressure psi",["injP.0"]],["Plasticize stroke in",["stroke.0"]],["Max. velocity mm/s",["maxV.0"]],["Allowable inject pressure psi",["allow.0"]],["Cut off: screw position in (actual / set)",["coPos.0","coPos.1"]],["Cut off: inject time s (actual / set)",["coTime.0","coTime.1"]],["Cut off: inject pressure psi",["coPress.0"]],["Cut off activation position in",["coAct.0"]],["Inject stages",["inStages"]]]},
 {id:"yz-plast", sig:[/backpress/i, /delay\s*plast/i, /compression/i, /green\s*plast/i, /act\s*back/i, /screw\s*revol/i, /and\s*backpressure/i], tab:/^plast/i, title:"Yizumi Plasticize", titles:[/plasticize\s*and/i, /^decompression$/i, /delay\s*plast/i],
  grids:[{k:"pl", panel:/plasticize\s*and/i, cols:[yzG(/^back/i,0), yzG(/^charge/i,0), yzG(/^to$/i,2)], rows:["E"]}],
  kvs:[["dly",/delay\s*p[il1]?ast/i,2,2],["decB",/(ression|ompression|^)\s*before\s*plast/i,4,[0,0,2,1],null,{mode:"decB.mode"}],["decA",/(ression|ompression|^)\s*after\s*plast/i,4,[0,0,2,1],null,{mode:"decA.mode"}],["plPos",/^screw\s*position/i,1,2],["plRev",/screw\s*revol/i,1,1],["plBP",/act\.?\s*back/i,1,0],["plP",/^pressure$/i,1,0,"first"]],
  texts:[["decB.mode",/before\s*plast/i,YZ_MODE],["decA.mode",/after\s*plast/i,YZ_MODE]], twins:[[/before\s*plast/i, /after\s*plast/i, "Decompression after plasticize"]],
  fields:{back_press:["plE.0"], screw_speed:["plE.1"], screw_int:["plE.2"], charge_delay:["dly.1"], suck_back:["decA.2"]},
  notes:[["Delay plast (charge delay) s actual / set",["dly.0","dly.1"]],["Suck back before charging (decompression before plasticize) mode",["decB.mode"]],["Suck back before charging psi / % / in / s",["decB.0","decB.1","decB.2","decB.3"]],["Suck back after charging (decompression after plasticize) mode",["decA.mode"]],["Suck back after charging psi / % / in / s",["decA.0","decA.1","decA.2","decA.3"]],["Screw position in (live)",["plPos.0"]],["Screw revolution rpm (live)",["plRev.0"]],["Act. back pressure psi (live)",["plBP.0"]],["Pressure psi (live)",["plP.0"]],["Plasticize stages",["plStages"]]]},
 {id:"yz-heat", sig:[/heating\s*zones/i, /tol\.?\s*(high|low)/i, /standby/i, /^(mon|tues|wednes|thurs|fri|satur|sun)day$/i, /optimize\s*nozzle/i, /keep\s*warm/i, /cool\s*prevent/i, /auto\s*heating/i], tab:/^heat/i, title:"Yizumi Heating", titles:[/heating\s*zones/i, /auto\s*heating/i, /tol\.?\s*high/i],
  grids:[], kvs:[["set",/^set$/i,8,1],["tolH",/tol\.?\s*high/i,8,1,null,{col:"set"}],["tolL",/tol\.?\s*low/i,8,1,null,{col:"set"}],["outp",/^[oq0]u?tput$/i,8,1,null,{col:"set"}],["stby",/standby/i,1,0],["oil",/^oil$/i,1,0],["cpt",/cool\s*prevent/i,2,1]], above:[["act","set",1]],
  fields:{zone1:["set.0"],zone2:["set.1"],zone3:["set.2"],zone4:["set.3"],zone5:["set.4"],zone6:["set.5"],zone7:["set.6"],zone8:["set.7"],oil_temp:["oil.0"]},
  notes:[["Zone actual °F (nozzle end at left)",["act.0","act.1","act.2","act.3","act.4","act.5","act.6","act.7"]],["Heater output % (zones 1-8)",["outp.0","outp.1","outp.2","outp.3","outp.4","outp.5","outp.6","outp.7"]],["Tolerance high °F (zones 1-8)",["tolH.0","tolH.1","tolH.2","tolH.3","tolH.4","tolH.5","tolH.6","tolH.7"]],["Tolerance low °F (zones 1-8)",["tolL.0","tolL.1","tolL.2","tolL.3","tolL.4","tolL.5","tolL.6","tolL.7"]],["Standby temperature °F",["stby.0"]],["Oil °F",["oil.0"]],["Cool prevent time min (actual / set)",["cpt.0","cpt.1"]]]},
 {id:"yz-eject", sig:[/(ject|ctor|tor)\s*forward$/i, /(ject|ctor|tor)\s*backward$/i, /ejector\s*mode/i, /shake/i, /fwd\s*delay/i, /backword/i, /air\s*valve/i, /continuous/i], tab:/^eject/i, title:"Yizumi Ejector", titles:[/ejector\s*forward/i, /ejector\s*backward/i, /shake/i],
  grids:[{k:"ef", panel:/ejector\s*forward/i, cols:YZ_COLSF, rows:["1","2","3","E"]}, {k:"eb", panel:/ejector\s*backward/i, cols:YZ_COLSF, rows:["1","2","3","E"]}],
  kvs:[["shake",/shake\s*counter/i,1,0]], texts:[["mode",/ejector\s*mode/i,YZ_MODE]],
  fields:{ej_fwd_press:["ef1.0","ef2.0","ef3.0","efE.0"], ej_fwd_speed:["ef1.1","ef2.1","ef3.1","efE.1"], ej_fwd_int:["ef1.2","ef2.2","ef3.2","efE.2"], ej_strokes:["shake.0"], ej_back_press:["eb1.0","eb2.0","eb3.0","ebE.0"], ej_back_speed:["eb1.1","eb2.1","eb3.1","ebE.1"], ej_back_set:["eb1.2","eb2.2","eb3.2","ebE.2"]},
  notes:[["Ejector mode",["mode"]],["Ejector forward stages",["efStages"]],["Ejector backward stages",["ebStages"]]]},
 {id:"yz-overview", sig:[/cycle\s*time\s*mach/i, /prod\.?\s*counter/i, /prod\.?\s*time/i, /mold\s*data/i, /cavity/i, /energy/i, /prod\s*info/i], tab:/^overvi/i, title:"Yizumi Overview", titles:[/prod\.?\s*counter/i, /cycle\s*delay/i, /plasticize\s*time/i, /decomp/i, /plast\s*end/i],
  grids:[], kvs:[["prod",/prod\.?\s*counter/i,2,0],["cdly",/cycle\s*delay/i,2,1],["cyc",/^cycle\s*time/i,2,1],["cool",/cooling\s*time/i,2,1],["mct",/mold\s*close\s*time/i,2,1],["mot",/mold\s*open\s*time/i,2,1],["ijt",/^injection\s*time/i,2,1],["plt",/plasticize\s*time/i,2,1],["dct",/decomp/i,2,1],["cush",/^cushion/i,1,2],["pend",/plast\s*end/i,1,2]],
  fields:{cycle:["cyc.1"], cooling:["cool.1"], cycle_int:["cdly.1"], cushion:["cush.0"]},
  notes:[["Production counter actual / set",["prod.0","prod.1"]],["Cycle delay time s actual / set",["cdly.0","cdly.1"]],["Cycle time s actual / set",["cyc.0","cyc.1"]],["Cooling time s actual / set",["cool.0","cool.1"]],["Mold close time s actual / max",["mct.0","mct.1"]],["Mold open time s actual / max",["mot.0","mot.1"]],["Injection time s actual / max",["ijt.0","ijt.1"]],["Plasticize time s actual / max",["plt.0","plt.1"]],["Decomp. time s actual / max",["dct.0","dct.1"]],["Plast end position in (actual)",["pend.0"]]], barrel:true},
 {id:"yz-nozzle", sig:[/limit\s*switch/i, /contact\s*force/i, /back\s*mode/i, /^backward$/i, /(zzle|zle)\s*(forward|backward)/i, /auto\s*pur/i], tab:/^nozzle$/i, title:"Yizumi Nozzle", titles:[/nozzle\s*forward/i, /nozzle\s*backward/i, /limit\s*switch/i],
  grids:[], kvs:[["bf",/before\s*limit/i,2,0],["af",/after\s*limit/i,4,[0,0,1,1]],["cf",/contact\s*force/i,4,[0,0,1,1]],["bu",/build\s*up/i,2,2],["bk",/^backward$/i,4,[0,0,1,1],null,{mode:"bkMode"}]], texts:[["bkMode",/back\s*mode/i,YZ_MODE]],
  fields:{}, notes:[["Nozzle fwd before limit switch psi / %",["bf.0","bf.1"]],["Nozzle fwd after limit switch psi / % / s actual / s set",["af.0","af.1","af.2","af.3"]],["Nozzle contact force psi / % / s actual / s set",["cf.0","cf.1","cf.2","cf.3"]],["Nozzle back mode",["bkMode"]],["Force build up time s",["bu.0","bu.1"]],["Nozzle backward psi / % / s actual / s set",["bk.0","bk.1","bk.2","bk.3"]]]}
];
var YZ_STRIP_FIELDS={cooling:["bm.cool"], cycle:["bm.last"], cushion:["bm.cush"]};
var YZ_MEAN={
  "yz-mold:close_press":"Mold tab › Mold close › Pressure psi (rows 1–3) — how hard the clamp pushes while it closes",
  "yz-mold:close_speed":"Mold tab › Mold close › Velocity % — closing speed of each stage",
  "yz-mold:close_int":"Mold tab › Mold close › To in — mold position where each closing stage ends",
  "yz-mold:open_press":"Mold tab › Mold open › Pressure psi (rows 1, 2 … End) — opening force",
  "yz-mold:open_speed":"Mold tab › Mold open › Velocity % — opening speed of each stage",
  "yz-mold:open_int":"Mold tab › Mold open › To in — mold position where each opening stage ends",
  "yz-mold:clamp_tonnage":"Mold tab › Actual clamp force (US ton) — the clamp force the machine reached",
  "yz-eject:ej_fwd_press":"Ejector tab › Ejector forward › Force psi — push force of each forward stage",
  "yz-eject:ej_fwd_speed":"Ejector tab › Ejector forward › Velocity % — forward speed",
  "yz-eject:ej_fwd_int":"Ejector tab › Ejector forward › To in — how far the pins go out",
  "yz-eject:ej_strokes":"Ejector tab › Shake counter — how many times the ejector strokes",
  "yz-eject:ej_back_press":"Ejector tab › Ejector backward › Force psi — retract force",
  "yz-eject:ej_back_speed":"Ejector tab › Ejector backward › Velocity % — retract speed",
  "yz-eject:ej_back_set":"Ejector tab › Ejector backward › To in — position the pins return to",
  "yz-inject:inj_press":"Injection tab › Inject › Pressure psi — pressure limit of each injection stage",
  "yz-inject:inj_speed":"Injection tab › Inject › Velocity % — injection speed (fill speed)",
  "yz-inject:inj_int":"Injection tab › Inject › To in — screw position where each injection stage ends",
  "yz-inject:switchover":"Injection tab › Cut off › Screw position, set (right box) — switchover / transfer point to hold",
  "yz-plast:back_press":"Plastic tab › Backpress psi — back pressure while the screw charges",
  "yz-plast:screw_speed":"Plastic tab › Charge rpm — screw speed while charging",
  "yz-plast:screw_int":"Plastic tab › To in — charge end = shot size",
  "yz-plast:charge_delay":"Plastic tab › Delay Plast, set (right box) s — wait before charging starts",
  "yz-plast:suck_back":"Plastic tab › Decompression after plasticize › Position in — suck back distance",
  "yz-heat:oil_temp":"Heat tab › Oil °F — hydraulic oil temperature",
  "yz-hold:hold_press":"Injection tab › Hold › Pressure psi (rows 1, 2 … End) — hold / pack pressure of each stage",
  "yz-hold:hold_speed":"Injection tab › Hold › Velocity % — hold speed of each stage",
  "yz-hold:hold_time":"Injection tab › Hold › Time s — how long each hold stage lasts",
  "yz-hold:cooling":"Injection tab › Hold › Cooling time, set (right box) s",
  "yz-hold:cushion":"Injection tab › Hold › Cushion in — screw position left after hold",
  "yz-prod:cavities":"Production tab › Number of cavities — parts made each shot",
  "yz-prod:cycle_int":"Production tab › Cycle delay time, set (right box) s — wait between cycles",
  "yz-prod:cycle":"Production tab › Max. cycle time s — the alarm limit, not the real cycle (check)",
  "strip:cooling":"Bottom cycle monitor › Cooling time s (2nd row, 2nd box) — set cooling time",
  "strip:cycle":"Bottom cycle monitor › Last cycle time s (1st row, 2nd box)",
  "strip:cushion":"Bottom cycle monitor › Cushion in (2nd row, 6th box) — screw position left after hold"
};
function yzMeanOf(sid, id, ks){ var z=/^zone(\d)$/.exec(id);
  if(z) return "Heat tab › Set °F, zone "+z[1]+(z[1]==="1"? " (nozzle end, at the left)" : "")+" — barrel heater setpoint";
  if(ks && ks.some(function(k){ return /^bm\./.test(k); })) return YZ_MEAN["strip:"+id]||"";
  return YZ_MEAN[sid+":"+id]||""; }
var YZ_STRIP_NOTES=[["Top bar: ejector position in",["tb.ejPos"]],["Top bar: screw position in",["tb.screwPos"]],["Top bar: screw rpm",["tb.rpm"]],["Top bar: date / time",["tb.dateTime"]],["Top bar: mold position in",["tb.moldPos"]],["Top bar: nozzle position in",["tb.nozPos"]],["Top bar: injection pressure psi",["tb.injP"]],["Top bar: system pressure psi (circled F; 4P icon on HPM)",["tb.sysP"]],["Top bar: valve %",["tb.valve"]],
  ["Cycle monitor: running cycle s",["bm.run"]],["Cycle monitor: last cycle time s",["bm.last"]],["Cycle monitor: mold close s / mold open s",["bm.mc","bm.mo"]],["Cycle monitor: ejector fwd s / back s",["bm.ef","bm.eb"]],["Cycle monitor: other s",["bm.eo"]],["Cycle monitor: cooling elapsed s / cooling time s",["bm.coolEl","bm.cool"]],["Cycle monitor: injection time s",["bm.inj"]],["Cycle monitor: hold time s",["bm.hold"]],["Cycle monitor: plasticize (charge) time s",["bm.plast"]],["Cycle monitor: cushion in",["bm.cush"]],["Cycle monitor: switchover pressure psi",["bm.coP"]],["Cycle monitor: shot size in",["bm.shot"]],["Cycle monitor: clamp force US ton",["bm.clamp"]],["Cycle monitor: energy Wh",["bm.energy"]],["Cycle monitor: live system pressure psi",["bm.sysP"]]];
var YZ_BRAND = [/yizumi/i, /^mold$/i, /^heating$/i, /^core/i, /\bhpm\b/i, /administrator/i, /^overvi/i, /^ejector$/i, /^injection$/i, /^plastic/i, /^nozzle$/i, /^heating$/i, /^produ/i, /^alarm$/i, /^return$/i, /^cooling$/i];
function yzLooksLikeScreen(im){
  var W=360, w0=im.naturalWidth||im.width, h0=im.naturalHeight||im.height, H=Math.round(h0*W/w0), c=document.createElement("canvas"); c.width=W; c.height=H;
  var g=c.getContext("2d"); g.drawImage(im,0,0,W,H); var d=g.getImageData(0,0,W,H).data, gr=0, grey=0, N=W*H;
  for(var i=0;i<N;i++){ var r=d[i*4], G=d[i*4+1], b=d[i*4+2]; if(G>120 && G-r>35 && G-b>55) gr++; if(r>165 && G>165 && b>165 && Math.max(r,G,b)-Math.min(r,G,b)<28) grey++; }
  return gr/N>0.0008 && gr/N<0.04 && grey/N>0.18;
}
function yzPrep(im){
  var w0=im.naturalWidth||im.width, h0=im.naturalHeight||im.height, s=YZ_W/w0, H=Math.round(h0*s), c=document.createElement("canvas"); c.width=YZ_W; c.height=H;
  var g=c.getContext("2d"); g.imageSmoothingQuality="high"; g.drawImage(im,0,0,YZ_W,H);
  var id=g.getImageData(0,0,YZ_W,H), d=id.data, N=YZ_W*H, o=document.createElement("canvas"); o.width=YZ_W; o.height=H; var og=o.getContext("2d"), od=og.createImageData(YZ_W,H), q=od.data, hist=new Array(256).fill(0), L=new Uint8Array(N);
  var gm=new Uint8Array(N);
  for(var i=0;i<N;i++){ var r=d[i*4], G=d[i*4+1], b=d[i*4+2], l=Math.round(0.3*r+0.59*G+0.11*b); L[i]=l; hist[l]++; if(G>120 && G-r>35 && G-b>55) gm[i]=1; }
  var lo=0, hi=255, acc=0; for(var t=0;t<256;t++){ acc+=hist[t]; if(acc>N*0.02){ lo=t; break; } } acc=0; for(t=255;t>=0;t--){ acc+=hist[t]; if(acc>N*0.02){ hi=t; break; } }
  // green tab block = largest green component; its white label is turned dark so Tesseract reads the tab name
  var C=mscrComponents(gm, YZ_W, H), best=null; C.comps.forEach(function(k){ if(k.n>YZ_W*4 && k.w<YZ_W*0.25 && k.h<k.w*1.5 && (!best || k.n>best.n)) best=k; });
  for(i=0;i<N;i++){ var v=Math.max(0,Math.min(255,(L[i]-lo)*255/Math.max(1,hi-lo))); q[i*4]=q[i*4+1]=q[i*4+2]=v; q[i*4+3]=255; }
  if(best) for(var y=best.y0;y<=best.y1;y++) for(var x=best.x0;x<=best.x1;x++){ var j=y*YZ_W+x, r=d[j*4], G=d[j*4+1], b=d[j*4+2], wv=(Math.min(r,G,b)>170 && G-b<45)? 0 : 255; q[j*4]=q[j*4+1]=q[j*4+2]=wv; }
  og.putImageData(od,0,0);
  return {c:c, g:o, s:s, W:YZ_W, H:H, tab:best, rect:!!im._rect};
}
function yzBoxes(P0, lh){
  var W=P0.W, H=P0.H, g=P0.g.getContext("2d").getImageData(0,0,W,H).data, N=W*H, I=new Float64Array((W+1)*(H+1)), L=new Uint8Array(N);
  for(var y=0;y<H;y++){ var row=0; for(var x=0;x<W;x++){ var v=g[(y*W+x)*4]; L[y*W+x]=v; row+=v; I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+row; } }
  var R=Math.round(lh*(window.__yzR||(P0.rect? 1.2 : 2.2))), M=new Uint8Array(N), TH=window.__yzT||(P0.rect? 10 : 5);
  for(y=0;y<H;y++) for(x=0;x<W;x++){ var a=Math.max(0,x-R), b=Math.max(0,y-R), c=Math.min(W,x+R+1), d=Math.min(H,y+R+1), m=(I[d*(W+1)+c]-I[b*(W+1)+c]-I[d*(W+1)+a]+I[b*(W+1)+a])/((c-a)*(d-b));
    var v=L[y*W+x]; if(v>150 && v>m+TH) M[y*W+x]=1; }
  if(P0.rect){ var k=Math.max(2,Math.round(lh/14)), VT=window.__yzV||6;   // v2.8.5: photo blur joins neighbouring boxes; cut along their thin dark frames
    for(y=k;y<H-k;y++) for(x=k;x<W-k;x++){ var p=y*W+x; if(!M[p]) continue; var v=L[p]; if(v<Math.min(L[p-k],L[p+k])-VT || v<Math.min(L[p-k*W],L[p+k*W])-VT) M[p]=0; } }
  var C=mscrComponents(M, W, H), out=[];
  if(window.__yzDbg) window.__yzComps=C.comps.filter(function(k){ return k.n>lh*lh; }).map(function(k){ return [k.x0,k.y0,k.w,k.h,+(k.n/(k.w*k.h)).toFixed(2)]; }).concat([[lh]]);
  C.comps.forEach(function(k){ if(k.h<lh*0.9 || k.h>lh*3.2 || k.w<k.h*1.1 || k.w>k.h*9) return; if(k.n/(k.w*k.h)<0.45) return;
    out.push({x0:k.x0, y0:k.y0, x1:k.x1, y1:k.y1, cx:(k.x0+k.x1)/2, cy:(k.y0+k.y1)/2, w:k.w, h:k.h}); });
  return out;
}
function yzBin(c){
  var g=c.getContext("2d"), id=g.getImageData(0,0,c.width,c.height), d=id.data, N=c.width*c.height, hist=new Array(256).fill(0), Y=new Uint8Array(N);
  for(var i=0;i<N;i++){ Y[i]=d[i*4]; hist[Y[i]]++; }
  var sum=0,sB=0,wB=0,best=0,T=128; for(var t=0;t<256;t++) sum+=t*hist[t];
  for(t=0;t<256;t++){ wB+=hist[t]; if(!wB) continue; var wF=N-wB; if(!wF) break; sB+=t*hist[t]; var mB=sB/wB, mF=(sum-sB)/wF, bt=wB*wF*(mB-mF)*(mB-mF); if(bt>best){ best=bt; T=t; } }
  var mn=255; for(t=0;t<256;t++) if(hist[t]){ mn=t; break; } T=mn+(T-mn)*0.75;  // a bit darker than Otsu: thinner strokes, 5/3/8 stay apart
  var B=new Uint8Array(N); for(i=0;i<N;i++) B[i]=Y[i]<T? 1 : 0;
  var C=mscrComponents(B, c.width, c.height), mh=0; C.comps.forEach(function(k){ if(k.h<c.height*0.8 && k.w<c.width*0.5 && k.h>mh) mh=k.h; });
  var keep={}; C.comps.forEach(function(k){ if(k.h>=c.height*0.8 || k.w>=c.width*0.5) return; if(k.h<mh*0.5 && !(k.h<mh*0.3 && k.w<mh*0.3 && k.n>4 && k.y1>c.height*0.5)) return; keep[k.id]=1; }); // keep digits and the decimal point
  c._nd=C.comps.filter(function(k){ return keep[k.id] && k.h>=mh*0.5; }).length; c._nd2=Object.keys(keep).length-c._nd;
  for(i=0;i<N;i++){ var v=keep[C.L[i]]? 0 : 255; d[i*4]=d[i*4+1]=d[i*4+2]=v; d[i*4+3]=255; } g.putImageData(id,0,0); return c;
}
function yzNum(t){ var s=String(t||"").replace(/[oOQD]/g,"0").replace(/[Il|\]\[!]/g,"1").replace(/[Ss]/g,"5").replace(/,/g,".").replace(/[^0-9.\-]/g,""); s=s.replace(/^\.+|\.+$/g,""); return /^-?\d+(\.\d+)?$/.test(s)? s : ""; }
function yzIsNum(t){ var s=String(t||"").trim(); return /^[|\[]?-?[\dOoSIl]*\d[\dOoSIl]*([.,][\dOo]+)?[|\]]?$/.test(s) && !/^[A-Za-z]+$/.test(s); }
function yzFixDec(v, d, grid){ if(v==="" || d==null) return {v:v, ok:true}; var p=v.split("."), n=p[1]? p[1].length : 0;
  if(grid && d===0 && !n && /^[1-9]\d{3}0$/.test(v)) return {v:v.slice(0,4)+".0", ok:false};   // v2.8.5: "1200.0" read as 12000 (dot lost) — mark to check
  if(n===d) return {v:v, ok:true};
  if(!p[1] && d>0 && v.length>d){ return {v:v.slice(0,v.length-d)+"."+v.slice(v.length-d), ok:false}; }  // dot lost in OCR
  if(d===0 && n) return {v:v, ok:false}; return {v:v, ok:false}; }
function yzRowCols(P, gd, tt, def, lh){
  var lim=tt.cy+lh*14; def.titles.concat(def.grids.map(function(g){ return g.panel; })).forEach(function(re){ yzFind(P, re).forEach(function(s){ if(s.cy>tt.cy+lh*1.5 && s.cy<lim) lim=s.cy; }); });
  var labs=P.words.filter(function(w){ return w.cy>tt.cy+lh*1.5 && w.cy<lim-lh*0.5 && w.x1<tt.x1+lh*4 && /^(end|[1-9]|[Il|])$/i.test(w.t.replace(/[^A-Za-z0-9|]/g,"")); });
  var n=gd.cols.length, rows=[];
  labs.forEach(function(l){ var ns=P.nums.filter(function(w){ return Math.abs(w.cy-l.cy)<lh*0.6 && w.x0>l.x1+lh*0.5; }).sort(function(a,b){ return a.x0-b.x0; }), seq=[];
    for(var i=0;i<ns.length && seq.length<n;i++){ var pv=seq[seq.length-1]; if(pv && ns[i].x0-pv.x1>lh*6) break; if(!pv && ns[i].x0-l.x1>lh*12) break; seq.push(ns[i]); }
    if(seq.length===n && !rows.some(function(r){ return Math.abs(r.cy-l.cy)<lh*0.6; })) rows.push({cy:l.cy, xs:seq.map(function(w){ return w.cx; })}); });
  if(!rows.length) return null; rows.sort(function(a,b){ return a.cy-b.cy; });
  var xs=[]; for(var j=0;j<n;j++) xs.push(rows.reduce(function(a,r){ return a+r.xs[j]; },0)/rows.length);
  for(j=1;j<n;j++) if(xs[j]-xs[j-1]<lh*2) return null;
  var hy=rows[0].cy-lh*1.9; return xs.map(function(x, j){ return {t:"(col "+j+")", cx:x, cy:hy, x0:x-lh, x1:x+lh, y0:hy-lh*0.4, y1:hy+lh*0.4}; });
}
function yzModeName(mw){ return /^no(ne)?$/i.test(mw)? "No" : /^pos/i.test(mw)? "Position" : /^time$/i.test(mw)? "Time" : /^continu/i.test(mw)? "Continuous" : /^shake$/i.test(mw)? "Shake" : /^hold$/i.test(mw)? "Hold" : mw; }
function yzModeRedo(wk, P0, pend, vals, lh){
  if(!pend.length) return Promise.resolve();
  return pend.reduce(function(p, m){ return p.then(function(){ var l=m.l, x0=Math.round(l.x1+lh*0.6), y0=Math.round(l.cy-lh*0.85), w=Math.round(Math.min(P0.W-x0, lh*13)), h=Math.round(lh*1.7); if(w<lh*3 || y0<0) return;
      var c=document.createElement("canvas"), S=2; c.width=w*S+40; c.height=h*S+40; var g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); g.drawImage(P0.g, x0, y0, w, h, 20, 20, w*S, h*S);
      return wk.setParameters({tessedit_pageseg_mode:"7", tessedit_char_whitelist:""}).then(function(){ return wk.recognize(c); }).then(function(r){
        var ws=(r.data.words||[]).map(function(x){ return {t:String(x.text||"").replace(/[^A-Za-z]/g,""), c:(x.confidence||0)/100}; }).filter(function(x){ return m.re.test(x.t); })[0];
        if(window.__yzDbg) (window.__yzTry=window.__yzTry||[]).push([m.key,"mode",r.data.text]);
        if(ws) vals[m.key]={v:yzModeName(ws.t), c:Math.min(0.6, Math.max(0.45, ws.c)), x0:x0, x1:x0+w, y0:y0, y1:y0+h, text:true}; }, function(){}); }); }, Promise.resolve())
    .then(function(){ return wk.setParameters({tessedit_pageseg_mode:"11", tessedit_char_whitelist:""}); });
}
function yzWords(raw){
  var ws=(raw||[]).map(function(w){ var t=String(w.text||"").trim(); return {t:t, x0:w.bbox.x0, y0:w.bbox.y0, x1:w.bbox.x1, y1:w.bbox.y1, cx:(w.bbox.x0+w.bbox.x1)/2, cy:(w.bbox.y0+w.bbox.y1)/2, h:Math.max(1,w.bbox.y1-w.bbox.y0), c:(w.confidence||0)/100}; })
    .filter(function(w){ return w.t && w.h>4; });
  var hs=ws.filter(function(w){ return /[a-z]{3,}/i.test(w.t); }).map(function(w){ return w.h; }).sort(function(a,b){ return a-b; }), lh=hs.length? hs[hs.length>>1] : 20;
  var nums=[], txt=[]; ws.forEach(function(w){ if(yzIsNum(w.t) && yzNum(w.t)) { w.v=yzNum(w.t); nums.push(w); } else if(w.h<lh*2.5) txt.push(w); });
  // label segments: neighbouring text words on one line
  txt.sort(function(a,b){ return a.cy-b.cy || a.x0-b.x0; }); var segs=[];
  txt.slice().sort(function(a,b){ return a.x0-b.x0; }).forEach(function(w){
    var s=segs.find(function(g){ return Math.abs(g.cy-w.cy)<lh*0.45 && w.x0-g.x1>-lh*0.3 && w.x0-g.x1<lh*1.1; });
    if(s){ s.t+=" "+w.t; s.x1=w.x1; s.y0=Math.min(s.y0,w.y0); s.y1=Math.max(s.y1,w.y1); s.ws.push(w); }
    else segs.push({t:w.t, x0:w.x0, x1:w.x1, y0:w.y0, y1:w.y1, cy:w.cy, ws:[w]}); });
  segs.forEach(function(s){ s.t=s.t.replace(/[^A-Za-z0-9.\-\/ ]/g,"").replace(/\s+/g," ").trim(); s.cx=(s.x0+s.x1)/2; });
  return {words:ws, nums:nums, segs:segs, lh:lh};
}
function yzFind(P, re, opt){ opt=opt||{}; var r=opt.words? [] : P.segs.filter(function(s){ return re.test(s.t) && (!opt.y0 || s.cy>opt.y0) && (!opt.y1 || s.cy<opt.y1); });
  // single words inside a segment too ("To", "Set" may join their neighbours)
  if(!r.length) P.segs.forEach(function(s){ s.ws.forEach(function(w){ var t=w.t.replace(/[^A-Za-z.\-]/g,""); if(re.test(t) && (!opt.y0 || w.cy>opt.y0) && (!opt.y1 || w.cy<opt.y1)) r.push({t:t, x0:w.x0, x1:w.x1, y0:w.y0, y1:w.y1, cx:w.cx, cy:w.cy, ws:[w]}); }); });
  return r; }
function yzTabName(wk, P0){ var T=P0.tab; if(!T) return Promise.resolve("");
  var c=document.createElement("canvas"), y0=T.y0+T.h*0.45, h=T.h*0.55; c.width=Math.round(T.w*2)+40; c.height=Math.round(h*2)+40; var g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height);
  g.drawImage(P0.g, T.x0, y0, T.w, h, 20, 20, T.w*2, h*2);
  return wk.setParameters({tessedit_pageseg_mode:"7", tessedit_char_whitelist:""}).then(function(){ return wk.recognize(c); }).then(function(r){ return String(r.data.text||"").replace(/[^A-Za-z ]/g," ").trim().split(/\s+/).sort(function(a,b){ return b.length-a.length; })[0]||""; }, function(){ return ""; })
    .then(function(t){ return wk.setParameters({tessedit_pageseg_mode:"11"}).then(function(){ return t; }); });
}
function yzHomog(src, dst){ // 4 points → 3x3 mapping dst→src
  var A=[], b=[]; for(var i=0;i<4;i++){ var x=dst[i][0], y=dst[i][1], u=src[i][0], v=src[i][1];
    A.push([x,y,1,0,0,0,-u*x,-u*y]); b.push(u); A.push([0,0,0,x,y,1,-v*x,-v*y]); b.push(v); }
  for(var c=0;c<8;c++){ var p=c; for(var r=c+1;r<8;r++) if(Math.abs(A[r][c])>Math.abs(A[p][c])) p=r; var t=A[c]; A[c]=A[p]; A[p]=t; t=b[c]; b[c]=b[p]; b[p]=t;
    for(r=0;r<8;r++){ if(r===c) continue; var f=A[r][c]/A[c][c]; for(var k=c;k<8;k++) A[r][k]-=f*A[c][k]; b[r]-=f*b[c]; } }
  return b.map(function(v,i){ return v/A[i][i]; }).concat([1]); }
function yzRectify(im){
  var w0=im.naturalWidth||im.width, h0=im.naturalHeight||im.height, S=400/Math.max(w0,h0), W=Math.round(w0*S), H=Math.round(h0*S), c=document.createElement("canvas"); c.width=W; c.height=H;
  var g=c.getContext("2d"); g.drawImage(im,0,0,W,H); var d=g.getImageData(0,0,W,H).data, N=W*H, L=new Uint8Array(N), hist=new Array(256).fill(0);
  for(var i=0;i<N;i++){ L[i]=Math.round(0.3*d[i*4]+0.59*d[i*4+1]+0.11*d[i*4+2]); hist[L[i]]++; }
  var sum=0, sB=0, wB=0, mx=0, th=128, dk=0; for(i=0;i<256;i++) sum+=i*hist[i]; for(i=0;i<256;i++){ wB+=hist[i]; if(!wB) continue; var wF=N-wB; if(!wF) break; sB+=i*hist[i]; var m1=sB/wB, m2=(sum-sB)/wF, v=wB*wF*(m1-m2)*(m1-m2); if(v>mx){ mx=v; th=i; dk=m1; } }
  th=Math.round(dk+(th-dk)*0.6);   // dim screen edges still count; the bezel is far darker
  var M=new Uint8Array(N); for(i=0;i<N;i++) M[i]=L[i]>th? 1 : 0;
  var C=mscrComponents(M,W,H), k=C.comps.sort(function(a,b){ return b.n-a.n; })[0];
  // v2.8.8: some Yizumi screens are cut into panels by dark divider bars, so the brightest blob is only one panel —
  // close those thin gaps (the bezel around the screen is much wider) and use the joined screen when it is clearly bigger
  var yzDil=function(A, r){ var B=new Uint8Array(N), x, y, d; for(y=0;y<H;y++) for(x=0;x<W;x++){ if(!A[y*W+x]) continue; for(d=-r;d<=r;d++){ var xx=x+d; if(xx>=0 && xx<W) B[y*W+xx]=1; } }
    var Cc=new Uint8Array(N); for(y=0;y<H;y++) for(x=0;x<W;x++){ if(!B[y*W+x]) continue; for(d=-r;d<=r;d++){ var yy=y+d; if(yy>=0 && yy<H) Cc[yy*W+x]=1; } } return Cc; };
  var Mc=yzDil(M,4); for(i=0;i<N;i++) Mc[i]=Mc[i]? 0 : 1; Mc=yzDil(Mc,4); for(i=0;i<N;i++) Mc[i]=Mc[i]? 0 : 1;
  var C2=mscrComponents(Mc,W,H), k2=C2.comps.sort(function(a,b){ return b.n-a.n; })[0];
  if(k && k2 && (k2.n>k.n*1.4 || (k2.n>k.n*1.12 && k.y0-k2.y0>H*0.05)) && k2.n<N*0.92 && !(k2.w>W*0.97 && k2.h>H*0.97)){ C=C2; k=k2; }
  if(!k || k.n<N*0.12 || k.n>N*0.92 || (k.w>W*0.97 && k.h>H*0.97)) return null;   // already fills the photo (or no clear screen)
  var best=[null,null,null,null], sc=[-1e9,-1e9,-1e9,-1e9];
  for(var y=k.y0;y<=k.y1;y++) for(var x=k.x0;x<=k.x1;x++){ if(C.L[y*W+x]!==k.id) continue; var s=[-x-y, x-y, x+y, -x+y];
    for(var q=0;q<4;q++) if(s[q]>sc[q]){ sc[q]=s[q]; best[q]=[x,y]; } }
  var Q=best.map(function(p){ return [(p[0]+0.5)/S, (p[1]+0.5)/S]; }), dd=function(a,b){ return Math.hypot(a[0]-b[0],a[1]-b[1]); };
  var sw=Math.max(dd(Q[0],Q[1]),dd(Q[3],Q[2])), sh=Math.max(dd(Q[0],Q[3]),dd(Q[1],Q[2])); if(sw<200 || sh<200) return null;
  var OW=Math.round(Math.min(2000, Math.max(sw*1.4, 1400))), OH=Math.round(OW*sh/sw);
  var h=yzHomog(Q, [[0,0],[OW,0],[OW,OH],[0,OH]]);
  var sc2=document.createElement("canvas"); sc2.width=w0; sc2.height=h0; var sg=sc2.getContext("2d"); sg.drawImage(im,0,0); var sd=sg.getImageData(0,0,w0,h0).data;
  var o=document.createElement("canvas"); o.width=OW; o.height=OH; var og=o.getContext("2d"), od=og.createImageData(OW,OH), q2=od.data;
  for(y=0;y<OH;y++) for(x=0;x<OW;x++){ var z=h[6]*x+h[7]*y+1, u=(h[0]*x+h[1]*y+h[2])/z, v2=(h[3]*x+h[4]*y+h[5])/z, ux=Math.floor(u), vy=Math.floor(v2), fx=u-ux, fy=v2-vy, j=(y*OW+x)*4;
    if(ux<0||vy<0||ux>=w0-1||vy>=h0-1){ q2[j]=q2[j+1]=q2[j+2]=200; q2[j+3]=255; continue; }
    var a=(vy*w0+ux)*4, b2=a+4, cc=a+w0*4, e=cc+4;
    for(var ch=0;ch<3;ch++) q2[j+ch]=(sd[a+ch]*(1-fx)+sd[b2+ch]*fx)*(1-fy)+(sd[cc+ch]*(1-fx)+sd[e+ch]*fx)*fy; q2[j+3]=255; }
  // even out light: divide each channel by a blurred "paper white" (large-window bright level), so glare and dim corners flatten
  var T=96, gw=Math.ceil(OW/T), gh=Math.ceil(OH/T), ref=new Float32Array(gw*gh*3);
  for(var by=0;by<gh;by++) for(var bx=0;bx<gw;bx++){ var ls=[]; for(y=by*T;y<Math.min(OH,(by+1)*T);y+=3) for(x=bx*T;x<Math.min(OW,(bx+1)*T);x+=3){ j=(y*OW+x)*4; ls.push([q2[j]+q2[j+1]+q2[j+2], j]); }
    ls.sort(function(a,b){ return a[0]-b[0]; }); var top=ls.slice(Math.floor(ls.length*0.4), Math.floor(ls.length*0.7)), r=0,G=0,B=0; top.forEach(function(t){ r+=q2[t[1]]; G+=q2[t[1]+1]; B+=q2[t[1]+2]; });
    var n=Math.max(1,top.length); ref[(by*gw+bx)*3]=r/n; ref[(by*gw+bx)*3+1]=G/n; ref[(by*gw+bx)*3+2]=B/n; }
  for(var it=0;it<2;it++){ var r2=new Float32Array(ref.length); for(by=0;by<gh;by++) for(bx=0;bx<gw;bx++) for(ch=0;ch<3;ch++){ var s2=0,n2=0; for(var yy=-1;yy<=1;yy++) for(var xx=-1;xx<=1;xx++){ var X=bx+xx, Y=by+yy; if(X<0||Y<0||X>=gw||Y>=gh) continue; s2+=ref[(Y*gw+X)*3+ch]; n2++; } r2[(by*gw+bx)*3+ch]=s2/n2; } ref=r2; }
  for(y=0;y<OH;y++) for(x=0;x<OW;x++){ j=(y*OW+x)*4; var fxb=Math.min(gw-1.001,Math.max(0,x/T-0.5)), fyb=Math.min(gh-1.001,Math.max(0,y/T-0.5)), X0=Math.floor(fxb), Y0=Math.floor(fyb), ax=fxb-X0, ay=fyb-Y0, X1=Math.min(gw-1,X0+1), Y1=Math.min(gh-1,Y0+1);
    for(ch=0;ch<3;ch++){ var rv=(ref[(Y0*gw+X0)*3+ch]*(1-ax)+ref[(Y0*gw+X1)*3+ch]*ax)*(1-ay)+(ref[(Y1*gw+X0)*3+ch]*(1-ax)+ref[(Y1*gw+X1)*3+ch]*ax)*ay; q2[j+ch]=Math.max(0,Math.min(255, q2[j+ch]*205/Math.max(25,rv))); } }
  og.putImageData(od,0,0); o._rect={quad:Q.map(function(p){ return p.map(Math.round); }), w:OW, h:OH}; return o;
}
var YZ_TABS=[["yz-overview",/^overv/i],["yz-mold",/^mol[dg]$/i],["yz-eject",/^(e[jli]e|ele)ct/i],[null,/^core/i],["yz-inject",/^in[ijl1]?[ae]?ct/i],["yz-plast",/^p[il1]ast/i],["yz-nozzle",/^n[oa]z/i],["yz-heat",/^(h|m)eat$/i],[null,/^produ/i],[null,/^alar/i],[null,/^r[ea]tu/i]];
function yzTabIndex(P, P0){ var T=P0.tab; if(!T || T.y0<P0.H*0.7) return -1; var tcx=(T.x0+T.x1)/2, tcy=(T.y0+T.y1)/2, lh=P.lh||30;
  var hits=[]; P.words.forEach(function(w){ if(Math.abs(w.cy-tcy)>lh*3) return; var t=w.t.replace(/[^A-Za-z0-9\/]/g,""); YZ_TABS.forEach(function(d,k){ if(d[1].test(t)) hits.push({k:k, cx:w.cx}); }); });
  var est=[]; hits.forEach(function(a){ hits.forEach(function(b){ if(b.k<=a.k) return; var pitch=(b.cx-a.cx)/(b.k-a.k); if(pitch<T.w*0.6 || pitch>T.w*1.8) return; est.push(Math.round(a.k+(tcx-a.cx)/pitch)); }); });
  if(!est.length) return -1; est.sort(function(a,b){ return a-b; }); var m=est[est.length>>1]; return m>=0 && m<YZ_TABS.length? m : -1; }
function yzInk(P0, lh){
  var W=P0.W, H=P0.H, g=P0.g.getContext("2d").getImageData(0,0,W,H).data, N=W*H, L=new Uint8Array(N), I=new Float64Array((W+1)*(H+1));
  for(var y=0;y<H;y++){ var row=0; for(var x=0;x<W;x++){ var v=g[(y*W+x)*4]; L[y*W+x]=v; row+=v; I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+row; } }
  var R=Math.max(12, Math.round(lh*0.9)), TH=window.__yzInkT||55, TL=window.__yzInkL||30, M=new Uint8Array(N), ML=new Uint8Array(N);   // strict: thin strokes keep digits apart; lenient: faint decimal points
  for(y=0;y<H;y++){ var b=Math.max(0,y-R), d=Math.min(H,y+R+1); for(x=0;x<W;x++){ var v2=L[y*W+x]; if(v2>=200) continue; var a=Math.max(0,x-R), c=Math.min(W,x+R+1);
    var m=(I[d*(W+1)+c]-I[b*(W+1)+c]-I[d*(W+1)+a]+I[b*(W+1)+a])/((c-a)*(d-b)); if(v2<m-TH) M[y*W+x]=1; if(v2<m-TL) ML[y*W+x]=1; } }
  var M0=M.slice(), LV=Math.round(lh*1.3), LH2=Math.round(lh*2.6);   // box frames: long straight runs of ink are not text — erase them (a digit touching its frame stays)
  for(x=0;x<W;x++){ var st=-1; for(y=0;y<=H;y++){ var on=y<H && M0[y*W+x]; if(on && st<0) st=y; else if(!on && st>=0){ if(y-st>=LV) for(var e=st;e<y;e++) M[e*W+x]=0; st=-1; } } }
  for(y=0;y<H;y++){ st=-1; for(x=0;x<=W;x++){ on=x<W && M0[y*W+x]; if(on && st<0) st=x; else if(!on && st>=0){ if(x-st>=LH2) for(e=st;e<x;e++) M[y*W+e]=0; st=-1; } } }
  var C=mscrComponents(M, W, H), gl=[], dots=[], dash=[], yzRescN=0;
  C.comps.forEach(function(k){ k.cx=(k.x0+k.x1)/2; k.cy=(k.y0+k.y1)/2;
    if(k.h>=lh*0.42 && k.h<=lh*1.25 && k.w<=lh*1.5 && k.n>=k.h*0.8) gl.push(k);
    else if(k.h<=lh*0.26 && k.w>=lh*0.15 && k.w<=lh*0.8 && k.w>k.h*1.5) dash.push(k);
    else if(k.h>lh*0.6 && k.h<lh*3 && k.w<lh*8 && !window.__yzNoRescue) yzInkRescue(k); });
  // a digit stuck to the edge of its value box (heat zone actuals): inside that blob, erase shorter straight runs (the box edge) and look again
  function yzInkRescue(k){ var w=k.w, h=k.h, A=new Uint8Array(w*h), B, x, y, st, e, lv=Math.round(lh*0.8), lhz=Math.round(lh*1.2);
    for(y=0;y<h;y++) for(x=0;x<w;x++) if(C.L[(k.y0+y)*W+k.x0+x]===k.id) A[y*w+x]=1;
    B=A.slice();
    for(x=0;x<w;x++){ st=-1; for(y=0;y<=h;y++){ var on=y<h && A[y*w+x]; if(on && st<0) st=y; else if(!on && st>=0){ if(y-st>=lv) for(e=st;e<y;e++) B[e*w+x]=0; st=-1; } } }
    for(y=0;y<h;y++){ st=-1; for(x=0;x<=w;x++){ on=x<w && A[y*w+x]; if(on && st<0) st=x; else if(!on && st>=0){ if(x-st>=lhz) for(e=st;e<x;e++) B[y*w+e]=0; st=-1; } } }
    var sub=mscrComponents(B, w, h); sub.comps.forEach(function(q){ if(q.h>=lh*0.55 && q.h<=lh*0.95 && q.w>=q.h*0.35 && q.w<=q.h*0.9 && q.n>=q.w*q.h*0.22){
      var id=C.comps.length+(++yzRescN); // relabel its pixels so the glyph reader sees only this piece
      for(y=q.y0;y<=q.y1;y++) for(x=q.x0;x<=q.x1;x++) if(sub.L[y*w+x]===q.id) C.L[(k.y0+y)*W+k.x0+x]=id;
      gl.push({id:id, x0:q.x0+k.x0, x1:q.x1+k.x0, y0:q.y0+k.y0, y1:q.y1+k.y0, w:q.w, h:q.h, n:q.n, cx:(q.x0+q.x1)/2+k.x0, cy:(q.y0+q.y1)/2+k.y0, rescued:true}); if(window.__yzResc) window.__yzResc.push([q.x0+k.x0,q.y0+k.y0,q.w,q.h,k.x0,k.y0,k.w,k.h]); } }); }
  mscrComponents(ML, W, H).comps.forEach(function(k){ k.cx=(k.x0+k.x1)/2; k.cy=(k.y0+k.y1)/2; if(k.w<=lh*0.34 && k.h<=lh*0.34 && k.n>=3 && k.w>=2 && k.h>=2) dots.push(k); });
  gl.sort(function(a,b){ return a.x0-b.x0; }); var toks=[];
  // a box frame (a dark line taller than the text) between two glyphs keeps them apart: value | unit
  var sep=function(xa, xb, ya, yb){ var y0=Math.max(0,Math.round(ya)), y1=Math.min(H-1,Math.round(yb)), need=(y1-y0+1)*0.85;
    for(var x=Math.max(0,Math.round(xa)); x<=Math.min(W-1,Math.round(xb)); x++){ var n=0; for(var y=y0;y<=y1;y++) if(M0[y*W+x]) n++; if(n>=need) return true; } return false; };
  gl.forEach(function(k){ var t=null; for(var i=toks.length-1;i>=0;i--){ var q=toks[i]; if(Math.abs(q.cy-k.cy)<Math.max(lh*0.12, q.hm*0.16) && k.x0-q.x1<lh*0.45 && k.x0-q.x1>-lh*0.25 && (k.h>q.hm*0.82 && k.h<q.hm*1.22 || k.w<k.h*0.45 && k.h>q.hm*0.75 && k.h<q.hm*1.25) && !sep(q.x1+1, k.x0-1, Math.min(q.y0,k.y0)-q.hm*0.3, Math.max(q.y1,k.y1)+q.hm*0.3)){ t=q; break; } }
    if(t){ t.g.push(k); t.x1=Math.max(t.x1,k.x1); t.y0=Math.min(t.y0,k.y0); t.y1=Math.max(t.y1,k.y1); t.cy=(t.y0+t.y1)/2; t.hm=Math.max(t.hm,k.h); }
    else toks.push({g:[k], x0:k.x0, x1:k.x1, y0:k.y0, y1:k.y1, cy:k.cy, hm:k.h}); });
  // a decimal point between two groups joins them ("22" "." "3" → 22.3)
  toks.sort(function(a,b){ return a.x0-b.x0; });
  for(var ti=0; ti<toks.length; ti++){ var A=toks[ti]; if(!A) continue; for(var tj=ti+1; tj<toks.length; tj++){ var B=toks[tj]; if(!B) continue; var gp=B.x0-A.x1;
      if(Math.abs(A.cy-B.cy)>Math.max(lh*0.12, A.hm*0.16) || gp<0 || gp>lh*0.95 || B.hm<A.hm*0.82 || B.hm>A.hm*1.22 || sep(A.x1+1, B.x0-1, Math.min(A.y0,B.y0)-A.hm*0.3, Math.max(A.y1,B.y1)+A.hm*0.3)) continue;
      if(!dots.some(function(d){ return d.cx>A.x1-2 && d.cx<B.x0+2 && d.cy>A.cy && d.y1<=Math.max(A.y1,B.y1)+A.hm*0.2 && d.h<A.hm*0.42; })) continue;
      A.g=A.g.concat(B.g); A.x1=B.x1; A.y0=Math.min(A.y0,B.y0); A.y1=Math.max(A.y1,B.y1); A.cy=(A.y0+A.y1)/2; A.hm=Math.max(A.hm,B.hm); toks[tj]=null; } }
  toks=toks.filter(Boolean);
  // a decimal point sits low, between two glyphs of the token (or just after its first glyphs)
  dots.forEach(function(d){ toks.forEach(function(t){ if(d.cx>t.x0 && d.cx<t.x1 && d.cy>t.cy+t.hm*0.12 && d.y1<=t.y1+t.hm*0.2 && d.h<t.hm*0.42) (t.d=t.d||[]).push(d); }); });
  dash.forEach(function(d){ toks.forEach(function(t){ if(d.x1<=t.x0+2 && t.x0-d.x1<lh*0.3 && Math.abs(d.cy-t.cy)<t.hm*0.25) { t.neg=d; } }); });
  toks.forEach(function(t){ t.cx=(t.x0+t.x1)/2; t.w=t.x1-t.x0+1; t.h=t.y1-t.y0+1;
    var ws=0, dk=0, dn=0; t.nd=0; t.g.forEach(function(k){ k.nd=Math.max(1, Math.round(k.w/(k.h*0.62))); t.nd+=k.nd; });
    t.dot=-1; if(t.d && t.d.length===1){ var d=t.d[0], n=0; t.g.forEach(function(k){ if(k.cx<d.cx) n+=k.nd; }); if(n>0 && n<t.nd) t.dot=n; }
    for(var yy=t.y0; yy<=t.y1; yy++) for(var xx=t.x0; xx<=t.x1; xx++){ var p=yy*W+xx; if(M[p]){ dk+=L[p]; dn++; } } t.dark=dn? dk/dn : 255; });
  return {toks:toks, C:C, M:M, M0:M0, ML:ML, L:L, W:W, H:H};
}
var YZ_TPL_B64="AAAEHFGSwNfVvY1LFwIAAAADIXvN8Pn8/Pjvx3AbAgABFnLb+f7+/v7+/vjUZREABk/K+v/87dvc7/3/+cBBBR6d8//+5Y9ESJnr///vjRZJ0v3/+awuBgc3u/v//MU8dez///J2DwAAFYj2///mZJ/2//7mVgYAAAhk7///9IvA+v/910QDAAAEUOP+//ir1/z//c06AwAABEba/v/7w+P+//zINQIAAANB1f3//M/n/v/8xjICAAADPtL9//3W5/7//MYyAgAAAz7S/f/91uP+//zINQIAAANC1f3//M/X/P/9zToDAAAER9r+//vDwPr//ddFBAAABFHk/v/4rJ/2//7nVwYAAAhm7///9It17P//83gQAAAYi/b//+ZkSdL9//muLwYHOr37//zGPB6d8//+5pBESZzr///vjRYGT8r6//zu2tvv/f/5wEEFARZy2/n+/v7+/v741GURAAADIXzN8Pn8/Pjvx3AbAgAAAAQcUpPB19a+jUsXAgAAOWmJp8PZ4OHh3ag2AwAAAI3h7/X4/P39/fm/PQQAAACb8/79/f7////6wD0EAAAAme3z7uvx/f//+sA9BAAAAHanlntpnu7+//rAPQQAAAAUHBgQFnXo/v/6wD0EAAAAAAEBAAxx5/7/+sA9BAAAAAAAAAAMcef+//rAPQQAAAAAAAAADHHn/v/6wD0EAAAAAAAAAAxx5/7/+sA9BAAAAAAAAAAMcef+//rAPQQAAAAAAAAADHHn/v/6wD0EAAAAAAAAAAxx5/7/+sA9BAAAAAAAAAAMcef+//rAPQQAAAAAAAAADHHn/v/6wD0EAAAAAAAAAAxx5/7/+sA9BAAAAAAAAAAMcef+//rAPQQAAAAAAAAADHHn/v/6wD0EAAAAAQIDBBBz5/7/+sBACAMDAiI9QkJLlu3+//zQcEVCQTp31+Xl5vD8////+evl5eTOhO78/f3+///////+/f385ITu/P39/f39/f39/f39/OR10+Dh4eHh4eHh4eHh4eDKGTdbh6vI2NzUvpRbKQkAAHG24O/1+vz9/Pjy2pk/CAC68v3+/f79/v////zsozEFw/j68OLZ1t/y/f///ueBGb/lxZBfPTVVnub9///6wkCRhkMWCQQDCi+h9P///uNbMx4IAQAAAAAMZeH+///tagQCAAAAAAAABkzV/f//7GkAAAAAAAAAAAlc3P7//d1VAAAAAAAAAAEcjfD///izMwAAAAAAAAEMUsv7//3jdRQAAAAAAAALRLP1//7wpCsEAAAAAAEOS7Lx//7ytUEHAAAAAAEOTbnz/v7yt04LAAAAAAEMSLPz/v71vVERAQAAAAEOULXx/v7yvFIOAQAAAAEQVsH0/v7vsUsOAAAAAAAVVsL2/v7xrkYMAQEBAQEAXL70/v/4xV8kGBcXFxcVDLTz/v///OG+s7KysrKyqWTM+//////9+vr6+vr6+u6Nzvv////////////////ykM35/f39/f39/f39/f398Y+23uLi4uLi4uLi4uLi4td/Bz55nbvL19zYx6h4QRYCABSP5/P4+vz9/Pr16cFpGAEWm/f+/f79/v7///73zVkLFpnz7+HY1dro+f////SnKhOFuY1cOzNBdcb5///900sKPDYTCQQDBRVm4/7//uVbAQcFAQAAAAAEPs38//7kWgAAAAAAAAABB0fT/f/8zkcAAAACCAoNFjWO7//+8JoiAAABGVpwdYWw5v3877VHBwAAAzXA7O7w9v3+6qdPDwEAAAM5zfz+/v///++rSQ8BAAADNsXz9fb6/v/977xSDgAAAh9zjpOfvuf8//70sjcAAAADDREWIkSO5f7//uVtAAAAAAAAAQIHL675///1mwAAAAAAAAAAABCK9P//+LAGBgIAAAAAAAEWlPb///itO0EbDAUDAgUPRsL7///0l37An29KNTFBb7nx///+5WuO8PPn3NbV2ub3/v/+8qwyjvL+/f7+/f7+//788rxQC4Ti8vb6/P39+/fw3aVREQE5dJi3ydTc2s61j10tDQEAAAAAAAACHJPZ4eHgyUcEAAAAAAAAC1XX+/39/ONQBAAAAAAAAiag9v////7lUQQAAAAAAQpj2v7////+5VEEAAAAAAMvsvb79/7//uVRBAAAAAATden84s36//7lUQQAAAAFQcD786Oa9v/+5VEEAAABFonr+s9ZhPX//uVRBAAABkTM++2OKH71//7lUQQAASCV8/vAPRR99f/+5VEEAAtg2v3mcBEQffX//uVRBAAurPb3sy4EEH31//7lUQQAcuL932oMABB99f/+5VEEAMH5+KktBAITfvX//uVSBwHm/u6KRTs7SJv3//7rej416/787eXk5OXy/v///e3kzuv+//79/f39/v/////+/OXq/P39/f39/f7//////vzlydra2tra2tzs/v///ObaxSwwMDAwMDA+lff//ulyNCsBAQEBAQEBEn71//7lUgYBAAAAAAAAABB99f/+5VEEAAAAAAAAAAAQfPP9/ONQBAAAAAAAAAAADm7X4eDJRwQAQ7rf4eHh4eHh4eHh4dVxC0zS+/39/f39/f39/f3wfgxN1P3/////////////8X8MTdT9///+/f39/f39/fB+DE3U/f/73tDOzs7Ozs7EZwpN1P3+6nArJiYmJSUlIxICTdT9/uhgFRERDwsGAgEBAE3U/f/wmXiBfnJWLhEDAABN1P3/++bl7evizqprIQMATdT9//79/v7+/vz23ZApBU3U+/v29PP1+v7///3mhSBMzebKq5aSocnw/v//+85UPZV9TzAcFydUqvH////uixQsFwgEAgEDDUjL/f//+LoBAgEAAAAAAAEWmfX///3WAAAAAAAAAAAADIHv///+4ggDAAAAAAAAAA+L8v///t1HIgkCAAAAAAMmsPn///vJrpdNHw8IBQohc+D+///0odXu1KR0VElfmtz7///922TY/P327ejm6vT9///96pMozfb9/v3+/f7+//7766k8CX2/5PD2+/z8+/bu1ZZBCwEcOmOSs83Z2s+3i1QnCQEAAAAABRtPibzV3NCseD0SAQAABCh5zu74/P379eq4UAYAAh2E3Pn+/v7+/f396oELAA9n3fz//fHg19bf7euFDAM6vPr//OGZWTg3VIe0dAsOfOr+/ueGJAkDAwgTNjQGJ6/4//u4OAUBAQEAAQUFAErV/f/0gSEfJykjFQcBAABq6/7+64BupsbKt4ZJFQMAhvP//vLQ5Pb8/PnuyWkXAZb2///++v39/v7//vjJWAqh9/////7z3dfk+f//9K4tpff////zrVA6bcz7//7jZJ/3///+1E4KAxh88P//9ZKV9f//+7UnAQAGUeD9//isf/P///iiHQAAA0DT/f/6uWPp/v/4ohwAAANA0/3/+bJEz/3/+7UnAQAGUeD9//adIqr4//7UTgoDGHzw//7ueQtv4v7/861POm3M+//8zkcCLKj0/v7z3dfk+f/+6ooYAApMxPT+//7+/v/87qY1BAABEVy46/b8/fr04aNBCwAAAAERPoG20tnMqGswCgEAfdbh4eHh4eHh4eHh4eHbo47y/f39/f39/f39/f3997iP8/////////////////i3jvL9/f39/f39/v/////2p3PFzs7Ozs7Oz9nz/v/+6HQUIiUlJSUlJSlc1P3/+8E8AAEBAQEBAQEObOr+//CNFwAAAAAAAAABIaT4//7ZVQcAAAAAAAAABUnS/f/7sygCAAAAAAAAARKI7v//7nUOAAAAAAAAAAM2wPv//Mw9AwAAAAAAAAAMZ+X+//SXHAEAAAAAAAAAIJ/2//7gXwkAAAAAAAAAA0XR/f/8vCwDAAAAAAAAAA+E7f//8YIOAAAAAAAAAAMxvvr//dZEAwAAAAAAAAAKY+H+//elIQEAAAAAAAAAHp31//7mbQwAAAAAAAAAA0HS/P/7wzgDAAAAAAAAAA197///8Y4SAAAAAAAAAAIpufv//dhQBQAAAAAAAAAIW97+//itJwEAAAAAAAABGZPx/fzrdhAAAAAAAAAAAi2u3uHfukEFAAAAAAAAAAMVRoCyz9zazK56QRECAAEYaMXs9/v9/fr16b1dFAEIV8n4/v/+/v7+//72wEoGIqPz///769rb7fz///CUF0bQ/P/+4IVCRY/n///7wjZZ4/7/+agpBQYzuvv//dVJW+T+//WFFAAAHZz4//3XTEvW/f/2jhcBASGk+f/8xz0qsPb//MFIFRhTz/3/854dDGbU+f/xuYOHwfT/+cpUBwEfd9b6/vfw8fj++M1pFwEACTOW6f7//v7//uKIKgYABTCM2/n++fX2+v731H4mAyGP5/3+7LyYmcLx//zgfRZT1fv/+KpGGx1QuPr/+sY/hfH//uVeDAECEHDv///qbqP3//3TQQMAAARS5P7/9Yuo+P/910cFAAAHWej+//WNmfb//+xxFgMEG4Tz///yf3Ts/v/7x204O3nT/P/+4l9AxPn///jl19jo+///9rQwEnPZ+f7//v3+/v/++M9iDAIjeM7u9/v9/fr27MVrGwEABBpOh7XQ3NvNsH9GFQMAAAEMLmukyNjUvpBSGwQAAAALR6Th9Pr8/Pnwz3wlAwAGPK3w/P/+/v7+/vnefRgBJJbt/v/759nb7v3/+9FbC1vZ/f/81XU8R5Po/v/2qy6R8///74kbBQcxtfr//t5fuPn//t5ZCAAAEYrz///yj878//7URAQAAAl17P//+bvV/f/+1EQEAAAJdez///3ayPv//t5ZCAAAEYrz///+5634///viRsFBzG1+v///up86/7//NV0PEaS6P7///7rP7v2///759nb7v3////+6xFk0Pn+//7+/f35/P///ucCHHHM7/n8/Pfryuj+//3fAAIXSYe2ysque2LS/v/6xQAAAQcVIykoIBpY2/7/9JoABgUBAAEBAQMgk/L//uJnBjk1EggDAwYZZtb8//m6Nw1/todTNjVPi9D5//7hchEPkvLt39fW3e77//7vnicCDo3x/f3+/v7+//zrrD8HAAhZwOr1+/38+fLcmT4MAAABFUN5rtDc2MGXXykIAQAAAAILJlB5mKeqootnPBYFAAAIIlmWv9fh4t3Or3o8FAMDF0mV0Onw7evu7+K4cTAKCjR+y/Dz3sW9zur146pbGxhZrur44qp5a4vI8fbTiTcqfM7288ZxNiZKnOH56q5UPZjh+uysSxYKJnnP9/THb1Gu7PzklzUJAhVhv/T52IZivvP73IkpBgEPU7Tx/OKZbsn3+taAJAQBDEus7vzopnTO+fnTfCEDAQtIqOz97Kx30vr50nkgAwAKRqXr/e6wd9L6+dJ5IAMACkal6/3usHTO+fnTfCEDAQtIqOz97Kxuyff61oAkBAEMS63u/OimYr7z+9yJKQYBD1O18fzimVGu7PzkmDUJAhZiwfX52IY9mOH67K1LFgonfNH49MdvK33O9vPHcTYoS57i+equVRhZrur44qp5a4zI8fbTiTcKNH7L8PPexb3P6vbkqlsbAxdJldDp8O3r7u/iuXEwCgAIIlmWv9fh493Or3s8FAMAAgsmUHmYp6uii2c8FgUAIzhKV2NrbW5rWjcTAwAAAE96lqezu76/up5fIQUAAAB6s9Tg5+zv8OnGdykHAAAAh8Pe4uXv+f320n8sBwAAAG2bqaWvz/D899N/LAcAAABAV11aca3l+vfTfywHAAAAFRwcIUaW3/n3038sBwAAAAIDAw05j93599N/LAcAAAAAAAELOI/d+ffTfywHAAAAAAABCziP3fn3038sBwAAAAAAAQs4j93599N/LAcAAAAAAAELOI/d+ffTfywHAAAAAAABCziP3fn3038sBwAAAAAAAQs4j93599N/LAcAAAAAAAELOI/d+ffTfywHAAAAAAABCziP3fn3038sBwAAAAAAAQs4j93599N/LAcAAAAGCQsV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", YZ_TPL=null;
function yzTpl(){ if(YZ_TPL) return YZ_TPL; var bin=atob(YZ_TPL_B64), n=bin.length/384, T=[];
  for(var k=0;k<n;k++){ var a=new Float32Array(384), m=0, sd=0; for(var i=0;i<384;i++){ a[i]=bin.charCodeAt(k*384+i)/255; m+=a[i]; } m/=384; for(i=0;i<384;i++){ a[i]-=m; sd+=a[i]*a[i]; } sd=Math.sqrt(sd/384)||1; for(i=0;i<384;i++) a[i]/=sd; T.push({d:String(k%10), a:a}); }
  return (YZ_TPL=T); }
function yzGlyphNorm(A, w, h){ // A: ink 0..1 (w×h) → 16×24, height fitted, centred, z-scored
  var nw=Math.max(1,Math.min(16,Math.round(w*24/h))), o=new Float32Array(384), ox=Math.floor((16-nw)/2);
  for(var y=0;y<24;y++) for(var x=0;x<nw;x++){ var sx=Math.min(w-1.001,Math.max(0,(x+0.5)*w/nw-0.5)), sy=Math.min(h-1.001,Math.max(0,(y+0.5)*h/24-0.5)), x0=Math.floor(sx), y0=Math.floor(sy), fx=sx-x0, fy=sy-y0, x1=Math.min(w-1,x0+1), y1=Math.min(h-1,y0+1);
    o[y*16+ox+x]=(A[y0*w+x0]*(1-fx)+A[y0*w+x1]*fx)*(1-fy)+(A[y1*w+x0]*(1-fx)+A[y1*w+x1]*fx)*fy; }
  var m=0, sd=0, i; for(i=0;i<384;i++) m+=o[i]; m/=384; for(i=0;i<384;i++){ o[i]-=m; sd+=o[i]*o[i]; } sd=Math.sqrt(sd/384)||1; for(i=0;i<384;i++) o[i]/=sd; return o; }
function yzClassify(z){ var T=yzTpl(), best={}; T.forEach(function(t){ var s=0; for(var i=0;i<384;i++) s+=z[i]*t.a[i]; s/=384; if(best[t.d]==null || s>best[t.d]) best[t.d]=s; });
  var r=Object.keys(best).map(function(k){ return [k,best[k]]; }).sort(function(a,b){ return b[1]-a[1]; }); return {d:r[0][0], s:r[0][1], m:r[0][1]-r[1][1]}; }
function yzReadGlyphs(ink, t){ var W=ink.W, out=[];
  t.g.slice().sort(function(a,b){ return a.x0-b.x0; }).forEach(function(k){
    var w=k.x1-k.x0+1, h=k.y1-k.y0+1, A=new Float32Array(w*h), lo=1, hi=0;
    for(var y=0;y<h;y++) for(var x=0;x<w;x++){ var near=0; for(var dy=-1;dy<=1 && !near;dy++) for(var dx=-1;dx<=1;dx++){ var yy=k.y0+y+dy, xx=k.x0+x+dx; if(yy>=0 && xx>=0 && xx<W && yy<ink.H && ink.C.L[yy*W+xx]===k.id){ near=1; break; } }
      var v=near? (255-ink.L[(k.y0+y)*W+k.x0+x])/255 : 0; A[y*w+x]=v; if(near){ if(v<lo) lo=v; if(v>hi) hi=v; } }
    for(var i=0;i<w*h;i++) A[i]=A[i]>0? Math.max(0,(A[i]-lo)/Math.max(0.05,hi-lo)) : 0;
    // a decimal point stuck to a digit: columns at the left/right edge whose ink is only near the baseline
    var top=new Int32Array(w); for(x=0;x<w;x++){ top[x]=h; for(y=0;y<h;y++) if(A[y*w+x]>0.35){ top[x]=y; break; } }
    var L0=0, R0=w, dotL=false, dotR=false; if(window.__yzDotEdge) while(R0>0 && top[R0-1]>h*0.6) R0--; if(w-R0>=2 && R0>h*0.3){ dotR=true; } else R0=w;
    if(window.__yzDotEdge) while(L0<w && top[L0]>h*0.6) L0++; if(L0>=2 && w-L0>h*0.3){ dotL=true; } else L0=0;
    if(dotL) out.push({dot:true});
    var pr=new Float32Array(w); for(x=L0;x<R0;x++){ for(y=0;y<h;y++) pr[x]+=A[y*w+x]; }
    var part=function(a0,a1){ var X0=1e9, X1=-1, Y0=1e9, Y1=-1;
      for(var y=0;y<h;y++) for(var x=a0;x<a1;x++) if(A[y*w+x]>0.35){ if(x<X0) X0=x; if(x>X1) X1=x; if(y<Y0) Y0=y; if(y>Y1) Y1=y; }
      if(X1<0 || Y1-Y0+1<h*0.55){ if(window.__yzResc && k.rescued) window.__yzResc.push(['Q',k.x0,k.y0,w,h,X0,X1,Y0,Y1,a0,a1]); return {d:"?", s:0, m:0}; }
      var sw=X1-X0+1, sh=Y1-Y0+1, S=new Float32Array(sw*sh); for(y=0;y<sh;y++) for(x=0;x<sw;x++) S[y*sw+x]=A[(Y0+y)*w+X0+x];
      var z=yzGlyphNorm(S, sw, sh), cr=yzClassify(z); cr.z=z; cr.ar=sw/h; if(sw<h*0.33){ cr.s-=0.2; } return cr; };
    // touching digits: try 1-3 pieces, cut anywhere near the expected places, keep the reading that matches the font best
    var ww=R0-L0, bestR=null, maxN=Math.max(1,Math.min(3,Math.floor((ww+h*0.1)/(h*0.55))));
    var tryCuts=function(cuts){ var rr=[]; for(var j=0;j<cuts.length-1;j++){ if(cuts[j+1]-cuts[j]<h*0.3) return; rr.push(part(cuts[j],cuts[j+1])); }
      var sc=rr.reduce(function(a,q){ return a+q.s; },0)/rr.length-(rr.length-1)*0.03; if(rr.some(function(q){ return q.d==="?"; })) sc-=1; if(!bestR || sc>bestR.sc) bestR={sc:sc, r:rr}; };
    tryCuts([L0,R0]);
    if(maxN>=2){ var st=Math.max(1,Math.round(ww/40)); for(var c1=L0+Math.round(ww*0.28); c1<=L0+Math.round(ww*0.72); c1+=st) tryCuts([L0,c1,R0]); }
    if(maxN>=3){ st=Math.max(1,Math.round(ww/24)); for(c1=L0+Math.round(ww*0.22); c1<=L0+Math.round(ww*0.45); c1+=st) for(var c2=L0+Math.round(ww*0.55); c2<=L0+Math.round(ww*0.78); c2+=st) tryCuts([L0,c1,c2,R0]); }
    (bestR? bestR.r : [{d:"?", s:0, m:0}]).forEach(function(q){ out.push(q); }); if(dotR) out.push({dot:true}); });
  return out; }
function yzReadToks(wk, ink, toks, onProg){
  toks.forEach(function(t){ var r0=yzReadGlyphs(ink, t), di=-1, r=[]; r0.forEach(function(q){ if(q.dot){ if(di<0 && r.length) di=r.length; } else r.push(q); }); var trim=0; while(r.length>1 && r[r.length-1].d==="?" && !r[r.length-1].z){ r.pop(); trim++; } while(r.length>1 && r[0].d==="?" && !r[0].z){ r.shift(); if(di>0) di--; trim++; }   // v2.8.7: a sliver of the box edge stuck to the value if(di>0 && di<r.length) t.dot=di;
    if(window.__yzGlyphs) window.__yzGlyphs.push({x0:t.x0, x1:t.x1, cy:Math.round(t.cy), z:r.map(function(q){ return q.z? Array.from(q.z).map(function(v){ return Math.round(v*100)/100; }) : null; })});
    var ds=r.map(function(q){ return q.d; }).join(""), mn=Math.min.apply(null, r.map(function(q){ return q.s; })), av=r.reduce(function(a,q){ return a+q.s; },0)/Math.max(1,r.length), mm=Math.min.apply(null, r.map(function(q){ return q.m; }));
    t.td=ds; t.sc=+mn.toFixed(2); t.mg=+mm.toFixed(2);
    if(ds.indexOf("?")>=0 || av<0.68 || mn<0.5){ t.word=true; return; }
    var v=ds; if(t.dot>0 && t.dot<ds.length) v=ds.slice(0,t.dot)+"."+ds.slice(t.dot);
    v=v.replace(/^0+(?=\d)/,""); if(t.neg) v="-"+v;
    var c=mn>=0.8 && mm>=0.1? 0.92 : mn>=0.72 && mm>=0.05? 0.75 : 0.45; if(trim) c=Math.min(c,0.6); t.v=v; t.c=c; t.mn=mn; });
  // a faint decimal point leaves "0" and "60" as two tokens: join neighbours on one line with a dot-wide gap and some ink low in it
  var W=ink.W, nt=toks.filter(function(t){ return !t.word && t.v && t.v.indexOf(".")<0; }).sort(function(a,b){ return a.x0-b.x0; });
  nt.forEach(function(L){ if(L.word || L.joined) return; var h=L.y1-L.y0+1;
    var R=nt.filter(function(r){ return r!==L && !r.word && !r.joined && r.x0>L.x1 && r.x0-L.x1>=h*0.12 && r.x0-L.x1<h*0.75 && Math.abs(r.cy-L.cy)<h*0.15 && Math.abs((r.y1-r.y0+1)-h)<h*0.18; }).sort(function(a,b){ return a.x0-b.x0; })[0];
    if(!R || L.td.length>3 || R.td.length>3) return;
    var low=0, wall=false; for(var x=L.x1+1;x<R.x0;x++){ var n=0; for(var y=Math.round(L.y0-h*0.3);y<=Math.round(L.y1+h*0.3);y++) if(y>=0 && y<ink.H && ink.M0[y*W+x]) n++; if(n>=h*1.2) wall=true;
      for(y=Math.round(L.y1-h*0.3);y<=L.y1+2;y++) if(y>=0 && y<ink.H && ink.ML[y*W+x]) low++; }
    if(wall || low<3) return;
    L.v=L.td.replace(/^0+(?=\d)/,"")+"."+R.td; if(L.neg) L.v="-"+L.v; L.td=L.td+R.td; L.c=Math.min(L.c, R.c); L.x1=R.x1; L.w=L.x1-L.x0+1; L.cx=(L.x0+L.x1)/2; L.y0=Math.min(L.y0,R.y0); L.y1=Math.max(L.y1,R.y1);
    L.joinedDot=true; R.joined=true; R.word=true; R.v=""; });
  return Promise.resolve();
}
var YZ_STRIPS={
  top:{rows:[{dy:0, cols:[0,434,804], keys:["tb.ejPos","tb.screwPos","tb.rpm"], dec:[2,2,0]},
             {dy:76, cols:[0,434,804,1157,1506], keys:["tb.moldPos","tb.nozPos","tb.injP","tb.sysP","tb.valve"], dec:[2,2,0,0,0]}], pitch:380},
  mon:{rows:[{dy:0, cols:[0,338,677,1017,1358,1694,2038], keys:["bm.run","bm.last","bm.mc","bm.mo","bm.ef","bm.eb","bm.eo"], dec:[1,1,1,1,1,1,1]},
             {dy:103, cols:[0,338,677,1017,1358,1694,2038], keys:["bm.coolEl","bm.cool","bm.inj","bm.hold","bm.plast","bm.cush","bm.coP"], dec:[1,1,2,1,2,2,0]},
             {dy:208, cols:[0,339,663,1019], keys:["bm.shot","bm.clamp","bm.energy","bm.sysP"], dec:[2,0,2,0]}], pitch:340},
  // v2.8.8: HPM-badged Yizumi top bar — row 1 ejector in | screw in | Ⓟ psi | valve % | system psi | date time, row 2 mold in | rpm | status
  topH:{rows:[{dy:0, cols:[0,397,726,1016,1345], keys:["tb.ejPos","tb.screwPos","tb.injP","tb.valve","tb.sysP"], dec:[2,2,1,1,1]},
              {dy:72, cols:[0,395], keys:["tb.moldPos","tb.rpm"], dec:[2,0]}], pitch:400}
};
function yzDec(v, d, c){ var neg=/^-/.test(v), ds=String(v).replace(/[^0-9]/g,""), had=String(v).indexOf("."), out;
  if(!ds) return {v:"", c:0};
  if(d>0){ if(ds.length<=d) ds=new Array(d-ds.length+2).join("0")+ds; out=ds.slice(0,ds.length-d).replace(/^0+(?=\d)/,"")+"."+ds.slice(ds.length-d);
    if(had>=0 && String(v).length-1-had!==d) c=Math.min(c,0.45); }
  else { out=ds.replace(/^0+(?=\d)/,""); if(had>=0) c=Math.min(c,0.45); }
  return {v:(neg?"-":"")+out, c:c}; }
function yzTplFit(NT, T, sl, W, y0, y1){
  var tk=NT.filter(function(t){ return t.cy>=y0 && t.cy<=y1; }); if(tk.length<2) return null;
  var cyc=function(t){ return t.cy-sl*(t.cx-W/2); }, an=tk.filter(function(t){ return String(t.v).replace(/\D/g,"").length>=2 && t.c>0.6; }), best=null;
  var score=function(s, ox, oy){ var n=0, cs=0, used={}, got={}; T.rows.forEach(function(r){ r.cols.forEach(function(cx, ci){ var px=ox+s*cx, py=oy+s*r.dy, tol=0.065*s*T.pitch, b=null;
      tk.forEach(function(t, ti){ if(used[ti]) return; var dx=Math.abs(t.x1-px), dy=Math.abs(cyc(t)-py); if(dx<tol && dy<t.h*0.5 && (!b || t.w>b.t.w)) b={t:t, ti:ti}; });
      if(b){ used[b.ti]=1; n++; cs+=b.t.c; got[r.keys[ci]]={t:b.t, d:r.dec[ci]}; } }); }); return {n:n, cs:cs, got:got, s:s, ox:ox, oy:oy}; };
  an.forEach(function(A){ an.forEach(function(B){ if(B.x1<=A.x1+20 || Math.abs(cyc(A)-cyc(B))>A.h*0.5) return;
    T.rows.forEach(function(r){ for(var a=0;a<r.cols.length;a++) for(var b=a+1;b<r.cols.length;b++){ var s=(B.x1-A.x1)/(r.cols[b]-r.cols[a]); if(s<0.7 || s>1.5) continue;
      var ox=A.x1-s*r.cols[a], oy=cyc(A)-s*r.dy, q=score(s, ox, oy); if(!best || q.n>best.n || (q.n===best.n && q.cs>best.cs)) best=q; } }); }); });
  return best; }
function yzStrips(P, P0, vals, sl, out){
  var NT=P.nums.filter(function(t){ return t.tok; }), H=P0.H, W=P0.W, lh0=P.lh||30;
  [["top",0,H*0.16],["mon",H*0.55,H]].forEach(function(z){ var T=YZ_STRIPS[z[0]], f=yzTplFit(NT, T, sl, W, z[1], z[2]);
    if(z[0]==="top"){ var fh=yzTplFit(NT, YZ_STRIPS.topH, sl, W, z[1], z[2]); var hSign=P.words.some(function(w){ return w.cy<H*0.16 && (/^\d{1,2}\/\d{1,2}\/\d{2}$/.test(w.t) || /^admini/i.test(w.t)); });
      if(fh && ((hSign && fh.n>=4 && (!f || fh.n>=f.n)) || (fh.n>=6 && (!f || fh.n>f.n+2)))){ f=fh; z=["topH"]; T=YZ_STRIPS.topH; } }
    if(!f || f.n<3) return;
    Object.keys(f.got).forEach(function(k){ var g=f.got[k], t=g.t, tv=t.v, tc=t.c;
      // "1.89" sometimes splits at its decimal point: the whole part sits just left of the box's token
      if(g.d>0 && String(tv).indexOf(".")<0 && P.tok){ var L=P.tok.filter(function(u){ return u!==t && u.td && !/\?/.test(u.td) && u.td.length<=2 && u.x1<t.x0 && t.x0-u.x1<t.h*0.7 && t.x0-u.x1>=t.h*0.12 && Math.abs(u.cy-t.cy)<t.h*0.35 && Math.abs(u.h-t.h)<t.h*0.25; }).sort(function(a,b){ return b.x1-a.x1; })[0];
        if(L){ tv=L.td.replace(/^0+(?=\d)/,"")+"."+String(tv).replace(/\D/g,""); tc=Math.min(tc, L.c||0.45, 0.75); } }
      if(f.n<(z[0]==="topH"? 4 : 5)) tc=Math.min(tc,0.55);   // few boxes matched the strip layout (photo cropped there) → Allen checks it
      var r=yzDec(tv, g.d, tc); if(!r.v) return;
      vals[k]={v:r.v, c:+r.c.toFixed(2), x0:t.x0, x1:t.x1, y0:t.y0, y1:t.y1, state:"read", strip:z[0]}; });
    if(z[0]==="top"){ // date + time sit right of the rpm box on the first row
      var r0=f.oy, px=f.ox+f.s*804; var dt=NT.filter(function(t){ return Math.abs(t.cy-sl*(t.cx-W/2)-r0)<t.h*0.6 && t.x0>px+f.s*60 && t.x1<f.ox+f.s*1506; }).sort(function(a,b){ return a.x0-b.x0; });
      var d6=dt.filter(function(t){ return String(t.v).replace(/\D/g,"").length===6; })[0], tm=dt.filter(function(t){ return d6 && t.x0>d6.x1 && String(t.v).replace(/\D/g,"").length===4; })[0];
      if(d6){ var a=String(d6.v).replace(/\D/g,""), txt=a.slice(0,2)+"-"+a.slice(2,4)+"-"+a.slice(4); if(tm){ var b=String(tm.v).replace(/\D/g,""); txt+=" "+b.slice(0,2)+":"+b.slice(2); }
        vals["tb.dateTime"]={v:txt, c:Math.min(d6.c, tm? tm.c : 0.4), x0:d6.x0, x1:(tm||d6).x1, y0:d6.y0, y1:d6.y1, state:"read", strip:"top"}; } }
    if(z[0]==="topH"){ // date "10/23/26" + time "1:18" + AM/PM right of the system pressure box (US format on this machine)
      var r1=f.oy, px2=f.ox+f.s*1345, cyw=function(t){ return t.cy-sl*(t.cx-W/2); };
      var dw=P.words.filter(function(w){ return Math.abs(cyw(w)-r1)<lh0*0.9 && w.x0>px2+f.s*40; }).sort(function(a,b){ return a.x0-b.x0; });
      var dd=dw.filter(function(w){ return /^\d{1,2}[\/7]\d{1,2}[\/7]\d{2}$/.test(w.t) && /\//.test(w.t); })[0], tw=dd && dw.filter(function(w){ return w.x0>dd.x1 && /^\d{1,2}[:.]\d{2}$/.test(w.t); })[0], ap=tw && dw.filter(function(w){ return w.x0>tw.x1 && /^[AP]M$/i.test(w.t); })[0];
      if(!dd){ var t8=NT.filter(function(t){ return Math.abs(cyw(t)-r1)<t.h*0.6 && t.x0>px2+f.s*40 && /^\d{2}[71]\d{2}[71]\d{2}$/.test(String(t.v).replace(/\D/g,"")); })[0];
        if(t8){ var a8=String(t8.v).replace(/\D/g,""); dd={t:a8.slice(0,2)+"/"+a8.slice(3,5)+"/"+a8.slice(6), x0:t8.x0, x1:t8.x1, y0:t8.y0, y1:t8.y1, c:Math.min(t8.c,0.5)}; tw=NT.filter(function(t){ return Math.abs(cyw(t)-r1)<t.h*0.6 && t.x0>t8.x1 && t.x0-t8.x1<t8.h*3 && /^\d{1,2}\.\d{2}$/.test(String(t.v)); })[0]; if(tw) tw={t:String(tw.v).replace(".",":"), x1:tw.x1, c:tw.c}; } }
      if(dd && /^(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])\/\d{2}$/.test(dd.t)){ var tt2=dd.t+(tw && /^(0?[1-9]|1[0-2])[:.][0-5]\d$/.test(tw.t)? " "+tw.t.replace(".",":")+(ap? " "+ap.t.toUpperCase() : "") : "");
        vals["tb.dateTime"]={v:tt2, c:Math.min(dd.c==null? 0.6 : dd.c, tw && tw.c!=null? tw.c : 0.6, ap? 1 : 0.55), x0:dd.x0, x1:(ap||tw||dd).x1, y0:dd.y0, y1:dd.y1, state:"read", strip:"top"}; } } });
}
function yzRead(im, onProg, pre){
  if(!pre && !(im instanceof HTMLCanvasElement && im._rect)){ var rc=null; try{ rc=yzRectify(im); }catch(e){ console.warn('yz rectify',e); } if(rc) im=rc; }
  var P0=yzPrep(im); if(window.__yzImg) window.__yzImg=P0.g.toDataURL('image/jpeg',0.8); var wkP=tessWorker(), out={kind:"screen", rows:[], header:{}, notesList:[]}, P=null, vals={};
  return wkP.then(function(wk){
    if(onProg) onProg("Reading the machine screen…", 5);
    var restore=function(){ return wk.setParameters({tessedit_char_whitelist:"", tessedit_pageseg_mode:"6"}); };
    return (pre? Promise.resolve(pre) : wk.setParameters({tessedit_pageseg_mode:"11", tessedit_char_whitelist:""}).then(function(){ return wk.recognize(P0.g); }).then(function(r){ return r.data.words||[]; })).then(function(raw){ return yzTabName(wk, P0).then(function(tn){ return {raw:raw, tn:tn}; }); }).then(function(o){
      if(!P0.rect) return o;   // v2.8.5: photo of the whole monitor — a digits-only pass finds the values whose white box the picture lost
      if(onProg) onProg("Reading the screen numbers…", 25);
      return wk.setParameters({tessedit_pageseg_mode:"11", tessedit_char_whitelist:"0123456789.-"}).then(function(){ return wk.recognize(P0.g); }).then(function(r){ o.dig=r.data.words||[]; return wk.setParameters({tessedit_char_whitelist:""}); }).then(function(){ return o; }); }).then(function(o){
      if(!P0.rect || window.__yzNoTok) return o;   // v2.8.7: photo — find the values as dark digit tokens and read each one clean
      var Pw=yzWords(o.raw), ink=yzInk(P0, Pw.lh), lw=Pw.words.filter(function(w){ return !yzIsNum(w.t) && /[a-z]{3,}/i.test(w.t) && w.c>=0.55; });
      var cand=ink.toks.filter(function(t){ if(t.nd>9 || t.w>Pw.lh*9) return false; return !lw.some(function(w){ var ox=Math.min(w.x1,t.x1)-Math.max(w.x0,t.x0), oy=Math.min(w.y1,t.y1)-Math.max(w.y0,t.y0); return ox>t.w*0.5 && oy>t.h*0.4; }); });
      o.ink=ink; o.tok=cand; return yzReadToks(wk, ink, cand, onProg).then(function(){ return o; }); }).then(function(o){ var raw=o.raw;
      P=yzWords(raw); var lh=P.lh; if(window.__yzDbg) window.__yzDbgP=P.words.map(function(w){ return [w.t,Math.round(w.cx),Math.round(w.cy)]; }).concat([['LH',lh,0]]); P.nums=yzBoxes(P0, lh).filter(function(b){ var inW=P.words.filter(function(w){ return w.cx>b.x0 && w.cx<b.x1 && w.cy>b.y0 && w.cy<b.y1; });
        if(window.__yzDbg) (window.__yzRej=window.__yzRej||[]).push([Math.round(b.cx),Math.round(b.cy),inW.map(function(w){ return w.t; }).join('~')]);
        b.words=inW; b.v=yzNum(inW.map(function(w){ return w.t; }).join("")); b.c=0; return !inW.some(function(w){ return /^[a-z]{4,}$/i.test(w.t.replace(/[^A-Za-z]/g,'')) && !/\d/.test(w.t) && w.t.replace(/[^A-Za-z]/g,'').length>=4 && /[aeiou]/i.test(w.t) && w.t.length>=4; }); });   // v2.8.4: photo glare turns digits into letter junk ("aso", "HED") — drop only real words
      if(o.dig){ var nd0=P.nums.length; o.dig.forEach(function(w){ var v=yzNum(String(w.text||"").trim()), b=w.bbox, h=b.y1-b.y0; if(!v || h<lh*0.55 || h>lh*1.6 || (w.confidence||0)<30) return;
          var cx=(b.x0+b.x1)/2, cy=(b.y0+b.y1)/2; if(P.nums.some(function(n){ return cx>n.x0-lh*0.2 && cx<n.x1+lh*0.2 && cy>n.y0 && cy<n.y1; })) return;
          if(P.words.some(function(t){ return !yzIsNum(t.t) && /[a-z]{2,}/i.test(t.t) && cx>t.x0 && cx<t.x1 && cy>t.y0 && cy<t.y1; })) return;   // a word, not a value
          var x0=b.x0-lh*0.45, x1=b.x1+lh*0.45, y0=b.y0-lh*0.3, y1=b.y1+lh*0.3; P.nums.push({x0:x0, y0:y0, x1:x1, y1:y1, cx:(x0+x1)/2, cy:(y0+y1)/2, w:x1-x0, h:y1-y0, v:v, c:0, words:[], dig:true}); });
        out.digAdded=P.nums.length-nd0; }
      if(o.tok){ var tn=o.tok.filter(function(t){ return !t.word && t.v; }); if(tn.length>=8){ P.tok=o.tok; P.ink=o.ink; P.nums=tn.map(function(t){ return {x0:t.x0, y0:t.y0, x1:t.x1, y1:t.y1, cx:t.cx, cy:t.cy, w:t.w, h:t.h, v:t.v, c:t.c, words:[], tok:true, dark:t.dark, td:t.td, nd:t.nd}; }); out.tokens=tn.length; } }
      if(window.__yzDbg && P.tok) window.__yzTok=P.tok.map(function(t){ return [t.word?'W':'N', t.v||'', t.td||'', t.ta||'', Math.round(t.x0), Math.round(t.cy), Math.round(t.x1), t.c||0, Math.round(t.dark), t.nd, t.dot, t.hm]; });
      if(window.__yzDbg) window.__yzDbg=P.nums.map(function(w){return [w.v,Math.round(w.cx),Math.round(w.cy),w.w,w.h];}).concat([P.segs.map(function(s){return s.t;}).join("|")]); var  all=P.segs.map(function(s){ return s.t; });
      var brand=YZ_BRAND.filter(function(re){ return all.some(function(t){ return re.test(t) || t.split(" ").some(function(x){ return re.test(x); }); }); }).length;
      // highlighted tab: the label inside the green block
      var tabName=o.tn||""; if(!tabName && P0.tab){ var T=P0.tab; P.words.forEach(function(w){ if(w.cx>T.x0 && w.cx<T.x1 && w.cy>T.y0-lh && w.cy<T.y1+lh && /[a-z]{3,}/i.test(w.t)) tabName=w.t.replace(/[^A-Za-z]/g,""); }); }
      // v2.8.5: the green tab's label is often unreadable in a photo; its place in the tab strip (Overview, Mold, Ejector …) says which screen it is
      var tabIdx=yzTabIndex(P, P0), tabId=tabIdx>=0? YZ_TABS[tabIdx][0] : null; out.tabIdx=tabIdx;
      var best=null; YZ_DEFS.forEach(function(def){ var n=def.titles.filter(function(re){ return yzFind(P, re).length; }).length, sg=(def.sig||[]).filter(function(re){ return yzFind(P, re).length; }).length,
          sc=n/def.titles.length+(tabName && def.tab.test(tabName)? 1 : 0)+sg*0.25+(tabId===def.id? 0.8 : 0);
        if(!best || sc>best.sc) best={def:def, sc:sc, sg:sg, tabHit:tabId===def.id || !!(tabName && def.tab.test(tabName))}; });
      out.brandScore=brand; out.tab=tabName; out.tabBox=P0.tab? [P0.tab.x0,P0.tab.y0,P0.tab.w,P0.tab.h] : null;
      var tN=best? best.def.titles.filter(function(re){ return yzFind(P, re).length; }).length : 0;   // v2.8.4: real photos — the tab strip is small/glary, the panel titles are not
      if(!best || best.sc<0.6 || (brand<3 && tN<2 && best.sg<2 && !(best.tabHit && best.sg>=1))){ out.unknown=true; return restore(); }
      var def=best.def; out.screen={id:def.id, title:def.title, tab:tabName, kw:+best.sc.toFixed(2)};
      // v2.8.8: a row label too blurred to read, right under its twin (Decompression after plasticize under … before plasticize) — the row below stands in for it
      (def.twins||[]).forEach(function(tw){ if(yzFind(P, tw[1]).length) return; var a=yzFind(P, tw[0])[0]; if(!a) return;
        var below=P.nums.filter(function(n){ return n.cy>a.cy+lh*1.2 && n.cy<a.cy+lh*3.2 && n.x0>a.x1; }).sort(function(x,y){ return x.cy-y.cy; })[0]; if(!below) return;
        var cy=below.cy, row=P.nums.filter(function(n){ return Math.abs(n.cy-cy)<lh*0.6 && n.x0>a.x1; }); if(row.length<2) return;
        P.segs.push({t:tw[2], x0:a.x0, x1:a.x1, y0:cy-lh*0.5, y1:cy+lh*0.5, cy:cy, cx:(a.x0+a.x1)/2, ws:[], synth:true}); });
      // panel bounds: from its title down to the next panel title below it
      var titleY=[]; YZ_DEFS.forEach(function(d){ d.titles.slice(0,2).forEach(function(re){ yzFind(P, re).forEach(function(s){ titleY.push(s.cy); }); }); });
      var tabY=P.words.filter(function(w){ return /^(overvi|alarm|return|produ)/i.test(w.t); }).map(function(w){ return w.y0; }); var bottom=Math.min(tabY.length? Math.min.apply(null,tabY) : P0.H, P0.tab? P0.tab.y0 : P0.H);
      var cells=[];  // {key, v, c, x0,y0,x1,y1, d, found}
      def.grids.forEach(function(gd){
        var tt=yzFind(P, gd.panel)[0];
        var hdOf=function(tt){ var cs=gd.cols.map(function(cdef){ return yzFind(P, cdef[0], {y0:tt.cy, y1:tt.cy+lh*6, words:true}); }), bestH=null;   // v2.8.5: the column headers sit on one line, left to right (not "Inject pressure" / "Max. velocity" further right)
          cs.forEach(function(cl, ai){ cl.forEach(function(an){ var set=gd.cols.map(function(c, j){ if(j===ai) return an; return cs[j].filter(function(w){ return Math.abs(w.cy-an.cy)<lh*0.8 && (j>ai? w.cx>an.cx : w.cx<an.cx) && Math.abs(w.cx-an.cx)<lh*10*Math.abs(j-ai); }).sort(function(a,b){ return Math.abs(a.cx-an.cx)-Math.abs(b.cx-an.cx); })[0]||null; });
            var n=set.filter(Boolean).length, dd=Math.hypot(an.cx-tt.x1, an.cy-tt.cy), sc=n-dd/(lh*8); if(!bestH || sc>bestH.sc) bestH={set:set, n:n, d:dd, sc:sc}; }); });
          if((!bestH || bestH.n<2) && P.tok && tt.t!=="(header)"){ var rc=yzRowCols(P, gd, tt, def, lh); if(rc) return rc; }
          return bestH && bestH.n>=2? bestH.set : gd.cols.map(function(){ return null; }); }; var okH=function(h){ return h.filter(Boolean).length>=2; };
        if(!tt || !okH(hdOf(tt))){ tt=null; // v2.8.4: title missed (glare) or cropped off the photo → the grid's own header row (Pressure|Force + Velocity side by side)
          var hc=P.words.filter(function(w){ return gd.cols[0][0].test(w.t) && P.words.some(function(v){ return (gd.cols[1][0].test(v.t) && Math.abs(v.cy-w.cy)<lh*0.8 && v.x0>w.x1 && v.x0-w.x1<lh*4) || (/^psi$/i.test(v.t) && v.cy>w.cy+lh*0.4 && v.cy<w.cy+lh*2.2 && Math.abs(v.cx-w.cx)<lh*1.5); }); }).sort(function(a,b){ return a.cy-b.cy; });
          var gi=def.grids.indexOf(gd), others=def.grids.filter(function(g){ return yzFind(P, g.panel)[0]; }).map(function(g){ return yzFind(P, g.panel)[0].cy; });
          var cand=hc.filter(function(h){ return !others.some(function(oy){ return h.cy>oy && h.cy<oy+lh*4; }); });
          var h0=cand[Math.min(gi, cand.length-1)]; if(gi>0 && cand.length<def.grids.length) h0=null; if(!h0 && cand.length===1) h0=cand[0];
          var pwOf=function(h){ var ab=P.words.filter(function(w){ return w.cy<h.cy && w.cy>h.cy-lh*3.5; }); return def.grids.filter(function(g){ return g.pw && ab.some(function(w){ return g.pw.test(w.t); }); }); };   // v2.8.5: a lone header row belongs to the panel whose title word (close / open) sits just above it
          if(gd.pw){ var own=cand.filter(function(h){ return pwOf(h).indexOf(gd)>=0; }); if(own.length) h0=own[0]; else if(h0 && pwOf(h0).some(function(g){ return g!==gd; })) h0=null; }
          if(!h0) return; tt={cy:h0.cy-lh*1.6, x1:h0.x0-lh, x0:h0.x0-lh*6, t:"(header)"}; }
        var y1=Math.min.apply(null, [bottom].concat(titleY.filter(function(y){ return y>tt.cy+lh; })));
        var hd=hdOf(tt); if(window.__yzDbg) window.__yzDbgG=(window.__yzDbgG||[]).concat([['tt',tt.t,Math.round(tt.cx||0),Math.round(tt.cy)]]);
        if(window.__yzDbg) window.__yzDbgG=(window.__yzDbgG||[]).concat([[gd.k, hd.map(function(h){ return h? [h.t,Math.round(h.cx),Math.round(h.cy)] : null; })]]);
        var got=hd.map(function(h,i){ return h? i : -1; }).filter(function(i){ return i>=0; }); if(got.length<2) return;
        var sp=(hd[got[got.length-1]].cx-hd[got[0]].cx)/(got[got.length-1]-got[0]), hy=hd[got[0]].cy; P.words.forEach(function(w){ if(gd.cols[0][0].test(w.t) && w.cy>hy+lh*2.5 && w.cy-lh*1.5<y1) y1=w.cy-lh*1.5; });   // v2.8.5: stop at the next panel's header row (Mold open under Mold close)
        var xs=gd.cols.map(function(c,i){ return hd[i]? hd[i].cx : hd[got[0]].cx+(i-got[0])*sp; });
        if(P.tok){ // v2.8.7: photo — the units line (psi  %  in) sits under the headers; its "%" and "in" are not values
          var pu=P.words.filter(function(w){ return /^(psi|%|in|s)$/i.test(w.t) && w.cy>hy+lh*0.3 && w.cy<hy+lh*2.4 && w.cx>xs[0]-sp*0.8 && w.cx<xs[xs.length-1]+sp*0.8; })[0];
          hy=pu? Math.max(hy, pu.cy-lh*0.2) : hy+lh*0.9; }
        var ns=P.nums.filter(function(w){ return w.cy>hy+lh*0.8 && w.cy<y1-lh*0.5 && w.cx>xs[0]-sp*0.6 && w.cx<xs[xs.length-1]+sp*0.6; }).sort(function(a,b){ return a.cy-b.cy; });
        var mhs=ns.map(function(w){ return w.h; }).sort(function(a,b){ return a-b; }), mh=mhs[mhs.length>>1]||0; ns=ns.filter(function(w){ return w.h>mh*0.8 && w.h<mh*1.22 && w.w<sp*1.3; });
        var rows=[]; ns.forEach(function(w){ var r=rows.find(function(r){ return Math.abs(r.cy-w.cy)<lh*0.6; }); if(r){ r.ws.push(w); r.cy=(r.cy*(r.ws.length-1)+w.cy)/r.ws.length; } else rows.push({cy:w.cy, ws:[w]}); });
        rows=rows.filter(function(r){ var n=r.ws.filter(function(w){ return xs.some(function(x){ return Math.abs(w.cx-x)<sp*0.5; }); }).length; return n>=2 || (n===1 && P.words.some(function(w){ return Math.abs(w.cy-r.cy)<lh*0.6 && w.x1<xs[0]-sp*0.35 && w.x0>xs[0]-sp*3.2 && /^(end|[1-9]|prot|high)/i.test(w.t); })); });   // v2.8.5: a labelled row (End) may show one box when the others were not found // a grid row has 2+ boxes under the headers
        var pitch=rows.length>1? (rows[rows.length-1].cy-rows[0].cy)/(rows.length-1) : lh*1.9;
        // v2.8.4: name each grid row by its label at the left (1 / 2 / 3 / End / Protect / High pr…) — real screens show as many stages as are set
        var labOf=function(t){ t=String(t||"").trim(); if(/^[1-9]$/.test(t)) return t; if(/^[Il|]$/.test(t)) return "1"; if(/^end/i.test(t)) return "E"; if(/^(p|)rot/i.test(t)) return "pr"; if(/^high/i.test(t) || /^pres\.?$/i.test(t)) return "hp"; return null; };
        var labs=rows.map(function(r){ var ws=P.words.filter(function(w){ return Math.abs(w.cy-r.cy)<lh*0.9 && w.x1<xs[0]-sp*0.35 && w.x0>xs[0]-sp*3.2; }).map(function(w){ return labOf(w.t); }).filter(function(l){ return l && gd.rows.indexOf(l)>=0; }); return ws[0]||null; });
        var nl=labs.filter(Boolean).length, plan=null;
        if(nl && rows.length>0){ plan=[]; var prev=-1; labs.forEach(function(l, i){ var k=l? gd.rows.indexOf(l) : -1; if(k<0 && labs[i+1]==="hp" && gd.rows.indexOf("pr")>prev) k=gd.rows.indexOf("pr");  /* v2.8.5: unlabeled row just above a known one (cut-off "Protect") */ if(k<=prev) k=prev+1; if(!l && i===rows.length-1 && gd.rows.indexOf("E")>prev && rows.length<gd.rows.length && gd.rows[gd.rows.length-1]==="E") k=gd.rows.length-1; prev=k; plan.push(k<gd.rows.length? gd.rows[k] : null); }); }
        if(plan && new Set(plan.filter(Boolean)).size===plan.filter(Boolean).length){ rows.forEach(function(r, ri){ var rk=plan[ri]; if(!rk) return;
          gd.cols.forEach(function(cdef, ci){ var w=r.ws.filter(function(w){ return Math.abs(w.cx-xs[ci])<sp*0.5; })[0], bw=sp*0.42;
            cells.push({key:gd.k+rk+"."+ci, w:w||null, ghost:!w && !!P0.rect, v:w? w.v : "", c:w? w.c : 0, x0:xs[ci]-bw, x1:xs[ci]+bw, y0:r.cy-lh*0.8, y1:r.cy+lh*0.8, d:cdef[1], rows:rows.length, want:rows.length}); }); }); return; }
        gd.rows.forEach(function(rk, ri){ var r=rows[ri], cy=r? r.cy : (rows.length? rows[0].cy+ri*pitch : hy+lh*2.5+ri*lh*1.9);
          gd.cols.forEach(function(cdef, ci){ var w=r && r.ws.filter(function(w){ return Math.abs(w.cx-xs[ci])<sp*0.5; })[0];
            var bw=sp*0.42; cells.push({key:gd.k+rk+"."+ci, w:w||null, ghost:!!(P.tok && r && !w), v:w? w.v : "", c:w? w.c : 0, x0:xs[ci]-bw, x1:xs[ci]+bw, y0:cy-lh*0.85, y1:cy+lh*0.85, d:cdef[1], rows:rows.length, want:gd.rows.length}); }); });
      });
      // v2.8.8: Overview barrel strip — one box per heater zone (nozzle at the left) on a regular pitch; boxes the token pass missed get a box read of their own
      var yzSlope0=0;
      if(def.barrel && P.tok){ var bt=P.nums.filter(function(b){ return /^\d{3}\.\d$/.test(b.v) && b.cy<P0.H*0.45 && b.tok; }), bg=[];
        bt.forEach(function(b){ var g=bg.find(function(g){ return Math.abs(g.cy-b.cy)<lh*0.7; }); if(g) g.b.push(b); else bg.push({cy:b.cy, b:[b]}); });
        bg.sort(function(a,b){ return b.b.length-a.b.length; }); var B0=bg[0];
        if(B0 && B0.b.length>=3){ B0.b.sort(function(a,b){ return a.cx-b.cx; }); var dxs=[]; for(var bi=1;bi<B0.b.length;bi++) dxs.push(B0.b[bi].cx-B0.b[bi-1].cx);
          var mdx=Math.min.apply(null, dxs), pit=dxs.reduce(function(a,d){ return a+d/Math.max(1,Math.round(d/mdx)); },0)/dxs.length, x0b=B0.b[0].cx, bw2=B0.b[0].w/2+lh*0.3;
          if(pit>lh*2.5){ var idx=B0.b.map(function(b){ return Math.round((b.cx-x0b)/pit); }), lo=Math.max(-3, -Math.floor((x0b-lh*2)/pit)), hi=Math.max.apply(null, idx)+1;
            while(hi-lo+1>10) { if(-lo>hi-Math.max.apply(null, idx)) lo++; else hi--; }
            for(var ix=lo; ix<=hi; ix++){ var cx2=x0b+ix*pit; if(cx2+bw2>P0.W) break; var bb2=B0.b[idx.indexOf(ix)]||null, ccy=B0.cy+yzSlope0*(cx2-x0b);
              cells.push({key:"brl."+(ix+20), w:bb2, ghost:!bb2, v:bb2? bb2.v : "", c:bb2? bb2.c : 0, x0:cx2-bw2, x1:cx2+bw2, y0:ccy-lh*0.8, y1:ccy+lh*0.8, d:1}); } } } }
      // v2.8.8: "Stages [n]" at the right end of each grid panel's title bar — how many stages are set
      def.grids.forEach(function(gd){ var tt=yzFind(P, gd.panel)[0]; if(!tt) return;
        var sl2=yzFind(P, /^stages?$/i).concat(yzFind(P, /stages?$/i)).filter(function(l){ return Math.abs(l.cy-tt.cy)<lh*1.5 && l.x0>tt.x1; }).sort(function(a,b){ return Math.abs(a.cy-tt.cy)-Math.abs(b.cy-tt.cy); })[0]; if(!sl2) return;
        var w=P.nums.filter(function(n){ return Math.abs(n.cy-sl2.cy)<lh*0.8 && n.x0>sl2.x1-lh*0.2 && n.x0-sl2.x1<lh*9 && /^\d$/.test(String(n.v)); }).sort(function(a,b){ return a.x0-b.x0; })[0];
        var bx=sl2.x1+lh*3; cells.push({key:gd.k+"Stages", w:w||null, v:w? String(w.v) : "", c:w? w.c : 0, x0:w? w.x0-lh*0.3 : sl2.x1+lh, x1:w? w.x1+lh*0.3 : bx+lh*2, y0:sl2.cy-lh*0.8, y1:sl2.cy+lh*0.8, d:0}); });
      var yzSl=(function(){ var sl=[]; P.nums.forEach(function(a){ P.nums.forEach(function(b){ var dx=b.cx-a.cx; if(dx>lh*2 && dx<lh*14 && Math.abs(b.cy-a.cy)<lh*0.9) sl.push((b.cy-a.cy)/dx); }); });
        sl.sort(function(a,b){ return a-b; }); var m=sl.length>=4? sl[sl.length>>1] : 0; return Math.max(-0.12, Math.min(0.12, m)); })();  // v2.8.4: angled photo → rows slope
      if(window.__yzDbg) window.__yzSlope=yzSl;
      def.kvs.forEach(function(kd){
        var ls=yzFind(P, kd[1]); if(kd[4]==="last") ls.sort(function(a,b){ return b.cy-a.cy; }); if(kd[4]==="first") ls.sort(function(a,b){ return a.cy-b.cy; }); var l=ls[0]; if(!l) return;
        var ns=P.nums.filter(function(w){ return Math.abs(w.cy-l.cy-yzSl*(w.cx-l.cx))<lh*0.6 && w.x0>l.x1-lh*0.2; }).sort(function(a,b){ return a.x0-b.x0; });
        if(kd[5] && kd[5].mode){ var mw0=P.words.filter(function(w){ return Math.abs(w.cy-l.cy)<lh*0.8 && w.x0>l.x1 && YZ_MODE.test(w.t.replace(/[^A-Za-z]/g,"")); }).sort(function(a,b){ return a.x0-b.x0; })[0];   // v2.8.8: letters of the mode box (Position) are not values
          if(mw0){ var mx1=mw0.x1+lh*1.5; ns=ns.filter(function(w){ return w.x0>mx1 || w.x1<mw0.x0; }); } }
        if(P.tok && !ns.length){ // v2.8.7: photo — the value boxes can sit a little above/below the label's text line
          var nr=P.nums.filter(function(w){ return Math.abs(w.cy-l.cy-yzSl*(w.cx-l.cx))<lh*1.0 && w.x0>l.x1-lh*0.2 && w.x0<l.x1+lh*22; }).sort(function(a,b){ return a.x0-b.x0; })[0];
          if(nr){ var ry=nr.cy-yzSl*(nr.cx-l.cx); ns=P.nums.filter(function(w){ return Math.abs(w.cy-yzSl*(w.cx-l.cx)-ry)<lh*0.4 && w.x0>l.x1-lh*0.2; }).sort(function(a,b){ return a.x0-b.x0; }); } }
        if(P.tok){ // v2.8.7: "0" + "50" with a lost decimal point, where this box shows decimals → one value
          var dOf=function(i){ return Array.isArray(kd[3])? kd[3][i] : kd[3]; }, mg=[]; ns.forEach(function(w){ var L=mg[mg.length-1], hh=w.h||lh*0.7;
            if(L && !L.mergedDot && dOf(mg.length-1)>0 && String(L.v).indexOf(".")<0 && String(w.v).indexOf(".")<0 && String(L.v).replace(/\D/g,"").length<=2 && w.x0-L.x1>=0 && w.x0-L.x1<hh*0.95 && Math.abs(w.cy-L.cy)<hh*0.3){
              mg[mg.length-1]={x0:L.x0, x1:w.x1, y0:Math.min(L.y0,w.y0), y1:Math.max(L.y1,w.y1), cx:(L.x0+w.x1)/2, cy:(L.cy+w.cy)/2, w:w.x1-L.x0, h:Math.max(L.h,w.h), v:String(L.v)+"."+String(w.v).replace(/\D/g,""), c:Math.min(L.c,w.c,0.75), tok:true, mergedDot:true, words:[]}; }
            else mg.push(w); }); ns=mg;
          if(kd[5] && kd[5].col){ // a row of zone columns (Heat): each box sits under the Set box of its zone
            var colC=cells.filter(function(q){ return q.key.indexOf(kd[5].col+".")===0 && q.w; });
            if(colC.length>=2){ colC.forEach(function(q){ var i=+q.key.split(".")[1], cx=(q.w.x0+q.w.x1)/2, w=ns.filter(function(n){ return Math.abs(n.cx-cx)<lh*1.6; }).sort(function(a,b){ return Math.abs(a.cx-cx)-Math.abs(b.cx-cx); })[0];
                var ly=l.cy+yzSl*(cx-l.cx); cells.push({key:kd[0]+"."+i, w:w||null, ghost:!w, v:w? w.v : "", c:w? w.c : 0, x0:cx-lh*1.5, x1:cx+lh*1.5, y0:ly-lh*0.6, y1:ly+lh*0.6, d:dOf(i)}); }); return; } } }
        var step=ns.length>1? ns[1].cx-ns[0].cx : lh*4;
        for(var i=0;i<kd[2];i++){ var w=ns[i], d=Array.isArray(kd[3])? kd[3][i] : kd[3];
          var cx=w? w.cx : (ns.length? ns[ns.length-1].cx+(i-ns.length+1)*step : l.x1+lh*3+i*step), bw=w? (w.x1-w.x0)/2+lh*0.5 : lh*1.8;
          var ky=l.cy+yzSl*(cx-l.cx); cells.push({key:kd[0]+"."+i, w:w||null, v:w? w.v : "", c:w? w.c : 0, x0:cx-bw, x1:cx+bw, y0:ky-lh*0.85, y1:ky+lh*0.85, d:d}); }
      });
      var modePend=[];
      (def.texts||[]).forEach(function(td){ var l=yzFind(P, td[1])[0]; if(!l) return; var r;
        if(td[2]){ // v2.8.7: a mode box (No / Position / Time / Continuous / Shake) — take the first mode word right of the label
          r=P.words.filter(function(w){ return Math.abs(w.cy-l.cy-yzSl*(w.cx-l.cx))<lh*0.8 && w.x0>l.x1+lh*0.3 && w.x0<l.x1+lh*14 && td[2].test(w.t.replace(/[^A-Za-z]/g,"")); }).sort(function(a,b){ return a.x0-b.x0; })[0];
          if(!r) modePend.push({key:td[0], l:l, re:td[2]});
          if(r){ var mw=r.t.replace(/[^A-Za-z]/g,""); mw=/^no(ne)?$/i.test(mw)? "No" : /^pos/i.test(mw)? "Position" : /^time$/i.test(mw)? "Time" : /^continu/i.test(mw)? "Continuous" : /^shake$/i.test(mw)? "Shake" : /^hold$/i.test(mw)? "Hold" : mw;
            vals[td[0]]={v:mw, c:0.75, x0:r.x0, x1:r.x1, y0:r.y0, y1:r.y1, text:true}; } return; }
        r=P.segs.filter(function(s){ return Math.abs(s.cy-l.cy)<lh*0.6 && s.x0>l.x1+lh; }).sort(function(a,b){ return a.x0-b.x0; })[0];
        if(r) vals[td[0]]={v:r.t, c:0.8, x0:r.x0, x1:r.x1, y0:r.y0, y1:r.y1}; });
      // v2.8.8: Cut off — which switch-over conditions are ticked (green check left of each label); an unticked row's set box is greyed (not in use)
      if(def.cutoff){ var cot=yzFind(P, /^cut\s*off$/i)[0], gd0=P0.g.getContext("2d"), tk=[], cls=[];
        def.cutoff.forEach(function(cd){ var ls=yzFind(P, cd[1]).filter(function(l){ return !cot || (l.cy>cot.cy && l.cy<cot.cy+lh*9); }).sort(function(a,b){ return b.cy-a.cy; }), l=ls[0]; if(!l) return;
          var fw=(l.ws||[]).filter(function(w){ return /^(screw|inject)/i.test(w.t.replace(/[^A-Za-z]/g,"")); })[0]; cls.push({cd:cd, l:l, lx:fw? fw.x0 : l.x0}); });
        // the three labels are left-aligned; a tick can stick to its word and pull that edge left, so use the middle edge
        var lxs=cls.map(function(c){ return c.lx; }).sort(function(a,b){ return a-b; }), lxm=lxs[lxs.length>>1];
        cls.forEach(function(c){ var l=c.l, bX=Math.round(lxm-lh*3.0), bY=Math.round(l.cy-lh*0.45), bW=Math.round(lh*2.1), bH=Math.round(lh*0.9); if(bX<0 || bY<0) return;
          var big=gd0.getImageData(Math.round(lxm-lh*3.4), Math.round(l.cy-lh), Math.round(lh*3.2), Math.round(lh*2)).data, sum=0, n=0; for(var i=0;i<big.length;i+=4){ sum+=big[i]; n++; } var mean=sum/n;
          var id=gd0.getImageData(bX, bY, bW, bH).data, dk=0, nc=0; for(i=0;i<id.length;i+=4){ nc++; if(id[i]<mean-50) dk++; }
          if(window.__yzDbg) (window.__yzX=window.__yzX||[]).push([c.cd[0], Math.round(mean), dk, nc]);
          tk.push({name:c.cd[0], key:c.cd[2], dk:dk, nc:nc, l:l}); });
        var mnD=Math.min.apply(null, tk.map(function(t){ return t.dk; }).concat([1e9]));
        tk.forEach(function(t){ t.on=t.dk/t.nc>0.15 || (t.dk/t.nc>0.05 && t.dk>mnD*2.5+t.nc*0.01); });
        if(tk.length>=2){ var on=tk.filter(function(t){ return t.on; }); if(on.length){ var l0=on[0].l;
          vals.coMode={v:on.map(function(t){ return t.name; }).join(" + "), c:0.7, x0:l0.x0-lh*2, x1:l0.x1, y0:l0.y0, y1:l0.y1, text:true};
          tk.forEach(function(t){ if(!t.on) out.coOff=(out.coOff||[]).concat([t.key]); }); } } }
      // v2.8.7: a row with no label of its own, right above a labelled row (Heat: zone actual temperatures sit above Set)
      (def.above||[]).forEach(function(ad){ if(!P.tok) return; cells.filter(function(q){ return q.key.indexOf(ad[1]+".")===0 && q.w; }).forEach(function(q){
          var i=q.key.split(".")[1], cx=(q.w.x0+q.w.x1)/2, bh=q.w.y1-q.w.y0, n=P.nums.filter(function(w){ return Math.abs(w.cx-cx)<lh*1.6 && w.cy<q.w.cy-lh*0.8 && w.cy>q.w.cy-lh*4; }).sort(function(a,b){ return b.cy-a.cy; })[0];
          if(!n) return; var c=n.c, a=parseFloat(n.v), sv=parseFloat(q.w.v);
          if(String(n.v).replace(/\D/g,"").length<String(q.w.v).replace(/\D/g,"").length || !(a>=0) || (sv>0 && Math.abs(a-sv)>sv*0.5)) c=Math.min(c,0.4);   // a digit lost at the box edge, or far from its set point → Allen checks it
          var av=n.v; if(String(q.w.v).indexOf(".")<0 && q.d>0) sv=sv/Math.pow(10,q.d); if(sv>=100 && a>=0 && String(Math.floor(a)).length<String(Math.floor(sv)).length){   // v2.8.8: leading "3"/"40" lost at the box's left edge — put back the digits that bring it next to its set point, always checked
            var sI=String(Math.floor(sv)), fits=[]; [1,2].forEach(function(k){ for(var dg=(k===1? 1 : 10);dg<(k===1? 10 : 100);dg++){ var t=String(dg)+String(n.v); if((t.split(".")[0]).length!==sI.length) continue; var tv=parseFloat(t); if(Math.abs(tv-sv)<=sv*0.08) fits.push(t); } });
            if(fits.length===1){ av=fits[0]; c=Math.min(c,0.45); } }
          cells.push({key:ad[0]+"."+i, w:n, v:av, c:c, x0:n.x0, x1:n.x1, y0:n.y0, y1:n.y1, d:ad[2]}); }); });
      // second look at every box that is missing, unsure or has the wrong number of decimals: OCR that box alone
      cells.forEach(function(q){ var w=q.w; if(!P.tok || !w || !w.tok || !(q.d>0) || !w.td || String(w.v).indexOf(".")>=0 || w.td.length<=q.d || /\D/.test(w.td)) return;   // v2.8.7: "04" in a box that shows one decimal is 0.4 (the dot was too faint to see)
        q.v=(w.td.slice(0,w.td.length-q.d).replace(/^0+(?=\d)/,"")||"0")+"."+w.td.slice(w.td.length-q.d); if(w.td.charAt(0)!=="0") q.c=Math.min(q.c,0.55); });
      var redo=cells.filter(function(q){ return (q.w && !q.w.tok) || q.ghost; });   // v2.8.7: a box with no clean token (photo) still gets a Tesseract look, capped as check   // v2.8.7: tokens were already read clean, one by one   // v2.8.5: ghost = a grid cell whose box was not found in a photo: read the spot anyway, always checked by Allen  // no box at that spot (e.g. High pressure has no To) → left blank
      return yzModeRedo(wk, P0, modePend, vals, lh).then(function(){ return wk.setParameters({tessedit_pageseg_mode:"7", tessedit_char_whitelist:"0123456789.-"}); }).then(function(){
        return redo.reduce(function(p, q, i){ return p.then(function(){
          if(onProg) onProg("Checking screen values — "+(i+1)+" of "+redo.length, Math.round(40+i/Math.max(1,redo.length)*55));
          var bi=q.w? Math.max(3,q.w.h*0.12) : 0, qx0=q.w? q.w.x0+bi : q.x0, qx1=q.w? q.w.x1-bi : q.x1, x0=Math.max(0,qx0), y0=Math.max(0,q.w? q.w.y0+bi : q.y0), w=Math.max(8,qx1-x0), h=Math.max(8,(q.w? q.w.y1-bi : q.y1)-y0), S=Math.max(1,Math.min(4,60/h)), c=document.createElement("canvas");
          c.width=Math.round(w*S)+40; c.height=Math.round(h*S)+40; var g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); g.imageSmoothingQuality="high"; g.drawImage(P0.g, x0, y0, w, h, 20, 20, w*S, h*S); yzBin(c);
          if(window.__yzCrops) window.__yzCrops.push([q.key, c.toDataURL()]);
          var nd=c._nd, small=document.createElement("canvas"); small.width=Math.round(c.width*0.55); small.height=Math.round(c.height*0.55); small.getContext("2d").drawImage(c,0,0,small.width,small.height);
          var tries=[[c,"7"],[c,"8"],[small,"7"],[small,"13"]], ti=0, best=null;
          var T2=function(){ var m=document.createElement("canvas"); m.width=Math.round(c.width*0.75); m.height=Math.round(c.height*0.75); m.getContext("2d").drawImage(c,0,0,m.width,m.height); return m; };
          function attempt(){ var T=tries[ti++]; return wk.setParameters({tessedit_pageseg_mode:T[1]}).then(function(){ return wk.recognize(T[0]); }).then(function(r){
              var t=yzNum((r.data.text||"").replace(/\s+/g,"")), cf=(r.data.confidence||0)/100, okN=t && t.replace(/[.\-]/g,"").length===nd; if(window.__yzDbg) (window.__yzTry=window.__yzTry||[]).push([q.key, T[1], r.data.text, Math.round(cf*100), nd, q.v]);
              if(!best || (okN && !best.okN) || (okN===best.okN && cf>best.cf)) best={t:t, cf:cf, okN:okN, data:{text:t, confidence:cf*100}};
              if(okN && cf>0.5 || ti>=tries.length) return {data:best.data, okN:best.okN}; return attempt(); }); }
          return attempt().then(function(r){   // v2.8.5: page read and box read disagree → one more read of the box at another size; two box reads that agree are trusted
            var t1=yzNum((r.data.text||"").replace(/\s+/g,"")), first0=/^-?\d+(\.\d+)?$/.test(q.v||"")? q.v : "";
            if(!(r.okN && t1 && first0.replace(".","")!==t1.replace(".",""))) return r;
            var alt=T2(); return wk.setParameters({tessedit_pageseg_mode:"7"}).then(function(){ return wk.recognize(alt); }).then(function(r2){ var t2=yzNum((r2.data.text||"").replace(/\s+/g,""));
              if(window.__yzDbg) (window.__yzTry=window.__yzTry||[]).push([q.key,"v",r2.data.text,Math.round(r2.data.confidence)]);
              if(t2 && t2.replace(".","")===t1.replace(".","") && r2.data.confidence>=60){ q.v=t1; r.agree=true; } else r.disagree=true; return r; }); }).then(function(r){ var t0=yzNum((r.data.text||"").replace(/\s+/g,"")); if(!r.okN && nd && !(r.data.confidence>=85 && t0 && yzFixDec(t0, q.d).ok && t0===yzFixDec(t0,q.d).v)) r.data.confidence=Math.min(r.data.confidence,40); var t=yzNum((r.data.text||"").replace(/\s+/g,"")), cf=(r.data.confidence||0)/100;
            var first=/^-?\d+(\.\d+)?$/.test(q.v||"")? q.v : ""; if(!t){ q.v=""; q.c=0; return; } q.v=t; q.c=Math.min(0.97, cf);
            if(!q.w){ q.c=Math.min(q.c,0.5); return; }
            if(first && first.replace(".","")!==t.replace(".","")) q.c=Math.min(q.c,0.5); else if(first && r.okN) q.c=Math.max(q.c,0.9); if(r.agree) q.c=Math.max(q.c,0.9); if(r.disagree || (!first && !r.agree)) q.c=Math.min(q.c,0.5); });   // v2.8.5: one lone read, or two reads that differ → Allen checks it  // v2.8.4: two independent reads agree → trust it  // the two reads disagree: Allen checks it
        }); }, Promise.resolve());
      }).then(function(){
        cells.forEach(function(q){ var f=yzFixDec(q.v, q.d, q.want!=null); if(q.v){ q.v=f.v; if(!f.ok) q.c=Math.min(q.c,0.45); } if(!q.w && q.v) q.c=Math.min(q.c,0.6); if(q.want && q.rows!==q.want) q.c=Math.min(q.c,0.55);
          var bb=q.w||q; vals[q.key]={nr:q.rows, v:q.v, c:+Math.max(0,Math.min(1,q.c)).toFixed(2), x0:bb.x0, x1:bb.x1, y0:bb.y0, y1:bb.y1, state:q.v? "read" : "unread"}; });
        if(def.id==="yz-overview") ["cyc","mct","mot","ijt","plt","dct","cool"].forEach(function(k){ var A=vals[k+".0"], B=vals[k+".1"];  // v2.8.4: set/max is never below the actual; tilt can swap the pair
          if(A && B && A.v && B.v && +A.v > +B.v){ vals[k+".0"]=B; vals[k+".1"]=A; } });
        if(def.barrel){ var bk=Object.keys(vals).filter(function(k){ return /^brl\./.test(k); }).sort(function(a,b){ return +a.split(".")[1]-+b.split(".")[1]; }), okB=function(k){ return /^\d{3}\.\d$/.test(vals[k].v); };
          while(bk.length && !okB(bk[0])) bk.shift(); while(bk.length && !okB(bk[bk.length-1])) bk.pop();
          if(bk.length>8) bk=bk.slice(0,8);
          Object.keys(vals).forEach(function(k){ if(/^brl\./.test(k) && bk.indexOf(k)<0) delete vals[k]; });
          bk.forEach(function(k, i){ var q=vals[k], ok1=okB(k); delete vals[k]; if(!ok1 && q.v) q.c=Math.min(q.c,0.4); q.c=Math.min(q.c,0.75); vals["ov.barrel."+i]=q; }); }
        if(P.tok) yzStrips(P, P0, vals, yzSl, out);   // v2.8.7: top status bar + bottom cycle monitor (every screen)
        // v2.8.7: a mode of "No" turns its row off (greyed on the screen) — those numbers are not the job's settings
        (out.coOff||[]).forEach(function(k){ [".1"].forEach(function(sx){ if(vals[k+sx]) vals[k+sx].inactive=true; }); if(k==="coPress" && vals["coPress.1"]) vals["coPress.1"].inactive=true; });
        def.kvs.forEach(function(kd){ var mk=kd[5] && kd[5].mode, m=mk && vals[mk] && vals[mk].v; if(!m) return;
          for(var i=0;i<kd[2];i++){ var q=vals[kd[0]+"."+i]; if(!q) continue; if(m==="No" || (m==="Position" && i===3) || (m==="Time" && i===2)) q.inactive=true; } });

        out.found=cells.filter(function(q){ return q.w; }).length; out.total=cells.length; out.slots={}; Object.keys(vals).forEach(function(k){ out.slots[k]={v:vals[k].v, c:vals[k].c, nr:vals[k].nr}; if(vals[k].inactive) out.slots[k].inactive=true; if(window.__yzGlyphs) out.slots[k].pos=[vals[k].x0, vals[k].x1]; });
        function cropOf(ks){ var qs=ks.map(function(k){ return vals[k]; }).filter(Boolean); if(!qs.length) return ""; var pad=10, gap=16, H=Math.max.apply(null, qs.map(function(q){ return q.y1-q.y0; }))+pad*2;
          var Wt=qs.reduce(function(a,q){ return a+(q.x1-q.x0)+pad*2; },0)+gap*(qs.length-1), c=document.createElement("canvas"); c.width=Math.round(Wt); c.height=Math.round(H);
          var g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); var x=0;
          qs.forEach(function(q){ var w=q.x1-q.x0+pad*2, h=q.y1-q.y0+pad*2; g.drawImage(P0.c, Math.max(0,q.x0-pad), Math.max(0,q.y0-pad), w, h, x, (H-h)/2, w, h); x+=w+gap; });
          if(c.width>380){ var sc=380/c.width, d=document.createElement("canvas"); d.width=380; d.height=Math.round(c.height*sc); d.getContext("2d").drawImage(c,0,0,d.width,d.height); c=d; }
          return c.toDataURL("image/jpeg", 0.85); }
        var fds={}; Object.keys(def.fields).forEach(function(id){ fds[id]=def.fields[id]; }); Object.keys(YZ_STRIP_FIELDS).forEach(function(id){ if(!fds[id]) fds[id]=YZ_STRIP_FIELDS[id]; });
        Object.keys(fds).forEach(function(id){ var ks=fds[id], Pm=MS_P[id]; if(!Pm) return;
          if(YZ_STRIP_FIELDS[id] && ks!==YZ_STRIP_FIELDS[id] && !ks.some(function(k){ return vals[k] && vals[k].v; })) ks=YZ_STRIP_FIELDS[id];   // v2.8.7: the cycle monitor at the bottom of every screen
          if(ks.length>3) ks=ks.filter(function(k){ return vals[k]; });
          ks=ks.filter(function(k){ return !(vals[k] && vals[k].inactive); });   // v2.8.7: greyed (mode No) values are not the job's settings
          if(!ks.length) return;   // v2.8.4: stage list longer than 3 (1/2/3/End): only the stages on this screen
          var ss=ks.map(function(k){ return vals[k]; }), vs=ss.map(function(s){ return s && s.v? s.v : ""; }), any=vs.some(Boolean);
          var row={id:id, mean:yzMeanOf(def.id, id, ks), vals:Pm.staged? vs.concat(["","",""]).slice(0,3) : [vs[0]], extra:Pm.staged? vs.slice(3).filter(Boolean).join(" ") : "", same:false, crop:cropOf(ks), typed:true, screen:true,
            ocr:vs.join(" | "), state:any? "read" : "unread", conf:ss.filter(Boolean).length? +Math.min.apply(null, ss.filter(Boolean).map(function(s){ return s.v? s.c : 0.2; })).toFixed(2) : 0.2};   // v2.8.5: a stage that is not on the screen is not a doubt
          if(Pm.staged && vs.length>1 && vs.every(function(v){ return v===vs[0]; }) && vs.length===3) row.same=false;
          if(/^zone[6-8]$/.test(id) && !any && out.rows.some(function(r){ return r.id==="zone5" && r.state==="read"; })) return;   // v2.8.5: a 5-zone barrel has no zones 6-8 — leave them out instead of red blanks
          out.rows.push(row); });
        if(def.barrel && vals["ov.barrel.0"]){ var bvs=[]; for(var bi2=0;vals["ov.barrel."+bi2];bi2++) bvs.push(vals["ov.barrel."+bi2].v||"?"); out.notesList.push({label:"Barrel actual °F (nozzle at the left)", text:bvs.join(" / ")+" (check)", conf:0.5}); }
        else if(def.barrel){ var bx=P.nums.filter(function(b){ return /^\d{3}\.\d$/.test(b.v) && b.cy<P0.H*0.45; }), grp=[];   // v2.8.4: Overview barrel strip (actual temps, nozzle → hopper)
          bx.forEach(function(b){ var g=grp.find(function(g){ return Math.abs(g.cy-b.cy)<lh*0.7; }); if(g){ g.b.push(b); } else grp.push({cy:b.cy, b:[b]}); });
          grp.sort(function(a,b){ return b.b.length-a.b.length; }); if(grp[0] && grp[0].b.length>=4) out.notesList.push({label:"Barrel actual °F (left → right)", text:grp[0].b.sort(function(a,b){ return a.cx-b.cx; }).map(function(b){ return b.v; }).join(" / ")+" (check)", conf:0.5}); }
        (def.notes||[]).concat(P.tok? YZ_STRIP_NOTES : []).forEach(function(n){ var vs=n[1].map(function(k){ var s=vals[k]; return s && s.v? s.v+(s.inactive? " (off)" : "")+(s.c<0.6? " (check)" : "") : "?"; }); if(vs.every(function(v){ return v==="?"; })) return;
          out.notesList.push({label:n[0], text:vs.join(" / "), conf:Math.min.apply(null, n[1].map(function(k){ return vals[k]? vals[k].c : 0.3; }))}); });
        // date on the top status bar (setup date) — always let Allen check it
        var dw=P.words.filter(function(w){ return /^\d{1,2}\/\d{1,2}\/\d{2}$/.test(w.t) && w.cy<P0.H*0.5; })[0];
        if(dw) out.header.date={value:dw.t, conf:0.55, crop:mscrCropUrl(P0.c, dw.x0, dw.y0, dw.x1+lh*5, dw.y1, 10)};
        return restore();
      }, function(e){ return restore().then(function(){ throw e; }); });
    });
  }).then(function(){
    out.lines=P? [{text:P.segs.map(function(s){ return s.t; }).join(" "), conf:0.6}] : [];
    out.notes = out.notesList.length? "Machine 3 "+(out.screen? out.screen.title : "screen")+": "+out.notesList.map(function(n){ return n.label+" "+n.text; }).join("; ") : "";
    out.noteConf = out.notesList.length? Math.min.apply(null, out.notesList.map(function(n){ return n.conf; })) : 0;
    return out;
  });
}
var PP_CDN={ort:"https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.wasm.min.js", wasm:"https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/",
  det:"https://cdn.jsdelivr.net/npm/@gutenye/ocr-models@1.4.2/assets/ch_PP-OCRv4_det_infer.onnx", rec:"https://cdn.jsdelivr.net/npm/@gutenye/ocr-models@1.4.2/assets/ch_PP-OCRv4_rec_infer.onnx",
  keys:"https://cdn.jsdelivr.net/npm/@gutenye/ocr-models@1.4.2/assets/ppocr_keys_v1.txt"};
var ppEngineP=null;
function ppEngine(){
  if(window.__ppOff) return Promise.reject(new Error("reader off"));
  if(ppEngineP) return ppEngineP;
  ppEngineP=loadScript(PP_CDN.ort, "ort").then(function(ort){
    ort.env.wasm.wasmPaths=PP_CDN.wasm; ort.env.wasm.numThreads=1; try{ ort.env.logLevel="error"; }catch(e){}
    var get=function(u, txt){ return fetch(u).then(function(r){ if(!r.ok) throw new Error("reader download failed"); return txt? r.text() : r.arrayBuffer(); }); };
    return Promise.all([get(PP_CDN.det), get(PP_CDN.rec), get(PP_CDN.keys, true)]).then(function(a){
      var o={executionProviders:["wasm"], graphOptimizationLevel:"all"};
      return ort.InferenceSession.create(a[0], o).then(function(det){ return ort.InferenceSession.create(a[1], o).then(function(rec){
        var keys=a[2].split(/\r?\n/); while(keys.length && keys[keys.length-1]==="") keys.pop();
        return {ort:ort, det:det, rec:rec, keys:keys}; }); }); }); });
  ppEngineP.catch(function(){ ppEngineP=null; });
  return ppEngineP;
}
function ppOcr(src, onProg){ return ppEngine().then(function(E){
  var W0=src.width, H0=src.height, mx=window.__ppDetMax||1600, s=Math.min(1, mx/Math.max(W0,H0)), w=Math.max(32,Math.round(W0*s/32)*32), h=Math.max(32,Math.round(H0*s/32)*32), sx=w/W0, sy=h/H0;
  var c=document.createElement("canvas"); c.width=w; c.height=h; var g=c.getContext("2d"); g.imageSmoothingQuality="high"; g.drawImage(src,0,0,w,h);
  var d=g.getImageData(0,0,w,h).data, N=w*h, f=new Float32Array(3*N), mean=[0.406,0.456,0.485], sd=[0.225,0.224,0.229];
  for(var i=0;i<N;i++){ f[i]=(d[i*4+2]/255-mean[0])/sd[0]; f[N+i]=(d[i*4+1]/255-mean[1])/sd[1]; f[2*N+i]=(d[i*4]/255-mean[2])/sd[2]; }   // BGR, as the models were trained
  var feeds={}; feeds[E.det.inputNames[0]]=new E.ort.Tensor("float32", f, [1,3,h,w]);
  return E.det.run(feeds).then(function(res){ var P=res[E.det.outputNames[0]].data, M=new Uint8Array(N), y, x, p;
    for(y=0;y<h;y++) for(x=0;x<w;x++){ p=y*w+x; if(P[p]>0.3 || (x>0 && P[p-1]>0.3) || (y>0 && P[p-w]>0.3) || (x>0 && y>0 && P[p-w-1]>0.3)) M[p]=1; }
    var C=mscrComponents(M,w,h), boxes=[];
    C.comps.forEach(function(k){ if(Math.min(k.w,k.h)<3) return; var sum=0, n=0; for(var yy=k.y0;yy<=k.y1;yy++) for(var xx=k.x0;xx<=k.x1;xx++){ var q=yy*w+xx; if(C.L[q]===k.id){ sum+=P[q]; n++; } }
      if(!n || sum/n<0.5) return; var dd=k.w*k.h*1.6/(2*(k.w+k.h));
      boxes.push({x0:Math.max(0,(k.x0-dd)/sx), y0:Math.max(0,(k.y0-dd)/sy), x1:Math.min(W0,(k.x1+1+dd)/sx), y1:Math.min(H0,(k.y1+1+dd)/sy)}); });
    var out=[];
    return boxes.reduce(function(pr, b, bi){ return pr.then(function(){ if(onProg && bi%8===0) onProg(bi, boxes.length); return ppRec(E, src, b).then(function(r){ if(r && r.t) out.push(r); }); }); }, Promise.resolve()).then(function(){ return out; });
  }); }); }
function ppRec(E, src, b){
  var bw=b.x1-b.x0, bh=b.y1-b.y0; if(bw<4 || bh<4 || bh>bw*3) return Promise.resolve(null);
  var H=48, W=Math.max(16, Math.min(1600, Math.round(H*bw/bh))), c=document.createElement("canvas"); c.width=W; c.height=H;
  var g=c.getContext("2d"); g.imageSmoothingQuality="high"; g.drawImage(src, b.x0, b.y0, bw, bh, 0, 0, W, H);
  var d=g.getImageData(0,0,W,H).data, N=W*H, f=new Float32Array(3*N);
  for(var i=0;i<N;i++){ f[i]=(d[i*4+2]/255-0.5)/0.5; f[N+i]=(d[i*4+1]/255-0.5)/0.5; f[2*N+i]=(d[i*4]/255-0.5)/0.5; }
  var feeds={}; feeds[E.rec.inputNames[0]]=new E.ort.Tensor("float32", f, [1,3,H,W]);
  return E.rec.run(feeds).then(function(res){ var o=res[E.rec.outputNames[0]], T=o.dims[1], K=o.dims[2], a=o.data, txt="", ps=[], last=0;
    for(var t=0;t<T;t++){ var bi=0, bv=-1; for(var k=0;k<K;k++){ var v=a[t*K+k]; if(v>bv){ bv=v; bi=k; } }
      if(bi!==0 && bi!==last){ txt+= bi-1<E.keys.length? E.keys[bi-1] : " "; ps.push(bv); } last=bi; }
    txt=txt.replace(/\s+/g," ").trim(); if(!txt) return null;
    var cf=ps.reduce(function(s,v){ return s+v; },0)/Math.max(1,ps.length);
    return {t:txt, c:cf, x0:b.x0, y0:b.y0, x1:b.x1, y1:b.y1, cx:(b.x0+b.x1)/2, cy:(b.y0+b.y1)/2, w:bw, h:bh}; }); }
function ppTessBox(src, b){ return tessWorker().then(function(wk){ var w=Math.max(8,b.x1-b.x0), h=Math.max(8,b.y1-b.y0), S=Math.max(1,Math.min(4,60/h)), c=document.createElement("canvas");
  c.width=Math.round(w*S)+40; c.height=Math.round(h*S)+40; var g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); g.imageSmoothingQuality="high"; g.filter="grayscale(1)"; g.drawImage(src, b.x0, b.y0, w, h, 20, 20, w*S, h*S); g.filter="none"; if(window.__ppDbg){ var c0=document.createElement("canvas"); c0.width=c.width; c0.height=c.height; c0.getContext("2d").drawImage(c,0,0); (window.__ppCrops=window.__ppCrops||[]).push(c0.toDataURL()); } yzBin(c); if(window.__ppDbg) window.__ppCrops.push(c.toDataURL());
  return wk.setParameters({tessedit_pageseg_mode:"7", tessedit_char_whitelist:"0123456789.-"}).then(function(){ return wk.recognize(c); }).then(function(r){ var t=yzNum((r.data.text||"").replace(/\s+/g,"")), cf=(r.data.confidence||0)/100;
    return wk.setParameters({tessedit_pageseg_mode:"6", tessedit_char_whitelist:""}).then(function(){ return t && cf>=0.5 && c._nd>=1 && c._nd<=2? {t:t, c:0.55} : null; }); }); }); }
function ppProbeRight(src, Ls, T){ if(!Ls.length) return Promise.resolve(T); return ppEngine().then(function(E){
  var W=src.width, H=src.height, g=src.getContext("2d", {willReadFrequently:true}), seen={};
  // greyed boxes are no brighter than the panel: read the whole stretch between the label and the next word on its line instead
  var strip=function(L){ var th=L.h/2.4, Ly=L.ocy!=null? L.ocy : L.cy, nx=T.filter(function(t){ return t!==L && Math.abs(t.cy-L.cy)<L.h*0.5 && t.x0>L.x1+th*0.5; }).sort(function(a,b){ return a.x0-b.x0; })[0];
    var x0=L.x1+th*0.2, x1=Math.min(W, nx? nx.x0+th*0.3 : L.x1+W*0.4); if(x1-x0<th*1.5) return Promise.resolve();
    var b={x0:x0, y0:Math.max(0,Ly-th*0.85), x1:x1, y1:Math.min(H,Ly+th*0.85)};
    return ppRec(E, src, b).then(function(r){ if(window.__ppDbg) (window.__ppStrip=window.__ppStrip||[]).push(["strip", L.t, r && r.t, [b.x0,b.y0,b.x1,b.y1].map(Math.round)]); var tb=function(){ return ppTessBox(src, b).then(function(tr){ if(window.__ppDbg) (window.__ppStrip=window.__ppStrip||[]).push(["tess-strip", L.t, tr && tr.t]); if(tr) T.push({t:tr.t, c:0.5, x0:b.x0, x1:b.x1, y0:b.y0, y1:b.y1, cx:(b.x0+b.x1)/2, cy:(L.ocy!=null? L.ocy : L.cy), h:L.h, w:b.x1-b.x0, probe:true}); }, function(){}); };
      if(!r) return tb(); var t=r.t.replace(/\s+/g,""), m=t.match(/^[^0-9]*?(-?\d+(?:\.\d+)?)(psi|in|s|%|rpm|h|°?f|min)?[^0-9]*$/i); if(!m) return tb();
      if(window.__ppDbg) (window.__ppStrip=window.__ppStrip||[]).push([L.t, r.t]);
      T.push({t:m[1], c:Math.min(r.c, 0.7), x0:b.x0, x1:b.x1, y0:b.y0, y1:b.y1, cx:(b.x0+b.x1)/2, cy:(L.ocy!=null? L.ocy : L.cy), h:L.h, w:b.x1-b.x0, probe:true}); }); };
  return Ls.reduce(function(pr, L){ return pr.then(function(){ var key=Math.round(L.cx)+":"+Math.round(L.cy); if(seen[key]) return; seen[key]=1;
    var th=L.h/2.4, Ly=L.ocy!=null? L.ocy : L.cy, xa=Math.round(Math.min(W-2, L.x1+th*0.2)), xb=Math.round(Math.min(W, L.x1+W*0.45)), ya=Math.round(Math.max(0, Ly-th*0.45)), yb=Math.round(Math.min(H, Ly+th*0.45));
    if(window.__ppDbg) (window.__ppStrip=window.__ppStrip||[]).push(["want", L.t]); if(xb-xa<th*2 || yb<=ya) return; var d=g.getImageData(xa, ya, xb-xa, yb-ya).data, w=xb-xa, h=yb-ya, col=new Float32Array(w);
    for(var x=0;x<w;x++){ var s2=0; for(var y=0;y<h;y++){ var j=(y*w+x)*4; s2+=d[j]*0.3+d[j+1]*0.59+d[j+2]*0.11; } col[x]=s2/h; }
    var kk=Math.max(2,Math.round(th*0.5)), cm=new Float32Array(w); for(x=0;x<w;x++){ var mx2=0; for(var z=Math.max(0,x-kk);z<=Math.min(w-1,x+kk);z++) if(col[z]>mx2) mx2=col[z]; cm[x]=mx2; } col=cm;   // dark digit strokes do not split the box
    var sorted=Array.prototype.slice.call(col).sort(function(a,b){ return a-b; }), panel=sorted[Math.floor(w*0.3)], seg=null, st=-1;
    for(x=0;x<=w;x++){ var on=x<w && col[x]>panel+10; if(on && st<0) st=x; if(!on && st>=0){ if(x-st>=th*1.2){ seg=[st,x]; break; } st=-1; } }
    if(!seg) return strip(L); var bx0=xa+seg[0], bx1=Math.min(W, xa+seg[1]+th*0.6), bxA=xa+seg[1];   // right-aligned digits sit against the box edge
    var rowB=function(y){ if(y<0 || y>=H) return 0; var dd=g.getImageData(bx0, y, bx1-bx0, 1).data, s3=0; for(var i=0;i<dd.length;i+=4) s3+=dd[i]*0.3+dd[i+1]*0.59+dd[i+2]*0.11; return s3/(dd.length/4); };
    var y0=Math.round(Ly), y1=Math.round(Ly); while(y0>Ly-th*1.5 && rowB(y0-1)>panel+6) y0--; while(y1<Ly+th*1.5 && rowB(y1+1)>panel+6) y1++;
    if(y1-y0<th*0.8) { y0=Math.round(Ly-th*0.7); y1=Math.round(Ly+th*0.7); }
    var ins=Math.max(1,(y1-y0)*0.08); return ppRec(E, src, {x0:bx0+ins, y0:y0+ins, x1:bxA-ins, y1:y1-ins}).then(function(r){ return r && ppNumOf(r.t)? r : ppRec(E, src, {x0:bx0+ins, y0:y0+ins, x1:bx1-ins, y1:y1-ins}); }).then(function(r){ if(window.__ppDbg) (window.__ppStrip=window.__ppStrip||[]).push(["box", L.t, r && r.t, [bx0,y0,bx1,y1]]); if(!r || !ppNumOf(r.t)) return ppTessBox(src, {x0:bx0+ins, y0:y0+ins, x1:bx1-ins, y1:y1-ins}).then(function(tr){ if(window.__ppDbg) (window.__ppStrip=window.__ppStrip||[]).push(["tess", L.t, tr && tr.t]);
        if(tr){ T.push({t:tr.t, c:tr.c, x0:bx0, x1:bx1, y0:y0, y1:y1, cx:(bx0+bx1)/2, cy:(L.ocy!=null? L.ocy : L.cy), h:L.h, w:bx1-bx0, probe:true}); return; } return strip(L); }, function(){ return strip(L); }); r.c=Math.min(r.c, 0.8); r.probe=true;
      r.x0=bx0; r.x1=bx1; r.y0=y0; r.y1=y1; r.cx=(bx0+bx1)/2; r.cy=(L.ocy!=null? L.ocy : L.cy); r.h=L.h; r.w=bx1-bx0; T.push(r); }); }); }, Promise.resolve()).then(function(){ return T; }); }); }
function ppL(t){ return String(t||"").toLowerCase().replace(/[^a-z]/g,""); }
function ppLev(a, b){ var m=a.length, n=b.length, d=[], i, j; for(i=0;i<=m;i++){ d[i]=[i]; } for(j=1;j<=n;j++) d[0][j]=j;
  for(i=1;i<=m;i++) for(j=1;j<=n;j++) d[i][j]=Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(a[i-1]===b[j-1]? 0 : 1)); return d[m][n]; }
function ppScore(t, p){ var a=ppL(t); if(!a) return 0; if(a===p) return 3; if(a.length>=5 && p.length>=6 && Math.abs(a.length-p.length)<=2 && ppLev(a,p)<=Math.max(1, Math.floor(p.length*0.2))) return 2;
  if(a.length>=6 && p.indexOf(a)===0 && a.length>=p.length*0.55) return 1; return 0; }
function ppFind(T, p){ var best=0, out=[]; T.forEach(function(t){ var s=ppScore(t.t, p); if(!s) return; if(s>best){ best=s; out=[]; } if(s===best) out.push(t); }); out.sort(function(a,b){ return a.cy-b.cy; }); return out; }
function ppNumOf(s){ s=String(s).replace(/[\[\]{}()|'"`!]/g,"").replace(/\s+/g,"").replace(/,/g,".");
  var m=s.match(/^(-?\d+(?:\.\d+)?)(psi|ps|pst|psl|in|jn|n|m|s|%|rpm|us|h|°f|f|min|mm|ton)?\.?$/i); return m? {v:m[1], junk:!!m[2] && !/^(psi|in|s|%|rpm|h|min|°f)$/i.test(m[2])} : null; }
function ppNums(T){ var out=[];
  T.forEach(function(t){ var raw=t.t.replace(/\s+/g," ").trim(), parts=raw.split(" "), nums=parts.map(ppNumOf);
    if(parts.length>1 && nums.every(Boolean)){ var x=t.x0, tot=raw.length; parts.forEach(function(pt, i){ var w=t.w*pt.length/tot; out.push({v:nums[i].v, c:t.c, junk:nums[i].junk, x0:x, x1:x+w, cx:x+w/2, cy:t.cy, y0:t.y0, y1:t.y1, h:t.h, w:w, tok:t}); x+=w+t.w/tot; }); return; }
    var n=ppNumOf(raw); if(n){ out.push({v:n.v, c:t.c, junk:n.junk, x0:t.x0, x1:t.x1, cx:t.cx, cy:t.cy, y0:t.y0, y1:t.y1, h:t.h, w:t.w, tok:t}); return; }
    var s=raw.replace(/\s+/g,""), d=[2,1].map(function(k){ var re=new RegExp("\\d+\\.\\d{"+k+"}","g"), m=s.match(re); return m && m.join("")===s && m.length>1? m : null; }).filter(Boolean)[0];
    if(d){ var x2=t.x0; d.forEach(function(v){ var w=t.w*v.length/s.length; out.push({v:v, c:Math.min(t.c,0.55), x0:x2, x1:x2+w, cx:x2+w/2, cy:t.cy, y0:t.y0, y1:t.y1, h:t.h, w:w, tok:t}); x2+=w; }); } });
  return out; }
function ppSameLine(a, b){ return Math.abs(a.cy-b.cy) < Math.max(a.h, b.h)*0.55; }
function ppKV(T, N, p, n, pick, W){ var Ls=ppFind(T, p); if(!Ls.length) return null; var L=pick==="last"? Ls[Ls.length-1] : Ls[0];
  var r=N.filter(function(q){ return !q.used && ppSameLine(L,q) && q.x0>L.x1-L.h*0.4 && q.x0-L.x1<W*(n>2? 0.7 : 0.5); }).sort(function(a,b){ return a.cx-b.cx; }).slice(0,n);
  return {L:L, vals:r}; }
var YZP_ROWS={"1":"1","2":"2","3":"3","4":"4","5":"5","end":"E","protect":"pr","highpres":"hp"};
var YZP={
 "yz-mold":{sig:["moldclose","moldopen","moldprotecttime","protectfromto","actualclampforce","highpres"], grids:[{k:"cl", title:"moldclose", dec:[null,0,2]},{k:"op", title:"moldopen", dec:[null,0,2]}],
   kvs:[["prot","moldprotecttime",2],["protFT","protectfromto",2],["force","actualclampforce",2]]},
 "yz-eject":{sig:["ejectorforward","ejectorbackward","ejectormode","shakecounter"], grids:[{k:"ef", title:"ejectorforward", dec:[null,0,2]},{k:"eb", title:"ejectorbackward", dec:[null,0,2]}],
   kvs:[["shake","shakecounter",1],["efd","fwddelay",2],["ebd","bwddelay",2]], texts:[["mode","ejectormode"]]},
 "yz-inject":{sig:["plasticizestroke","allowableinjectpressure","cutoff","cutoffactivationposition","useinjectiondoholdoutput","inject","maxvelocity"], grids:[{k:"in", title:"inject", dec:[null,0,2]}],
   kvs:[["injP","injectpressure",1,"first"],["stroke","plasticizestroke",1],["allow","allowableinjectpressure",1],["coPos","screwposition",2],["coTime","injecttime",2],["coPress","injectpressure",2,"last"],["coAct","cutoffactivationposition",1],["maxV","maxvelocity",1]]},
 "yz-hold":{sig:["hold","cushion","coolingtime"], grids:[{k:"ho", title:"hold", dec:[null,0,2]}],
   kvs:[["hoP","injectpressure",1],["hoPos","screwposition",1],["hoCush","cushion",1],["hoCool","coolingtime",2]]},
 "yz-plast":{sig:["plasticizeandbackpressure","delayplast","screwrevolution","decompression","decompressionbeforeplasticize","decompressionafterplasticize","actbackpressure"], grids:[{k:"pl", title:"plasticizeandbackpressure", dec:[null,0,2]}],
   kvs:[["plPos","screwposition",1],["plRev","screwrevolution",1],["plBP","actbackpressure",1],["plP","pressure",1],["dly","delayplast",2],["decB","decompressionbeforeplasticize",4,null,"decB.mode"],["decA","decompressionafterplasticize",4,null,"decA.mode"]],
   texts:[["decB.mode","decompressionbeforeplasticize"],["decA.mode","decompressionafterplasticize"]]},
 "yz-nozzle":{sig:["beforelimitswitch","afterlimitswitch","contactforce","forcebuilduptime","nozzlebackward","nozzlebackmode","nozzleforward"], grids:[],
   kvs:[["bf","beforelimitswitch",2],["af","afterlimitswitch",4],["cf","contactforce",4],["bu","forcebuilduptime",2],["bk","backward",4,null,"bkMode"]], texts:[["bkMode","nozzlebackmode"]]},
 "yz-heat":{sig:["heatingzones","tolhigh","tollow","standbytemperature","coolpreventtime","autoheating","keepwarm","optimizenozzleheating"], grids:[],
   kvs:[["set","set",8],["tolH","tolhigh",8,null,null,"set"],["tolL","tollow",8,null,null,"set"],["outp","output",8,null,null,"set"],["stby","standbytemperature",1],["oil","oil",1],["cpt","coolpreventtime",2]], above:["act","set"]},
 "yz-overview":{sig:["prodinfo","molddata","cycletimemach","moldclosetime","moldopentime","plasticizetime","plastend","decomptime"], grids:[],
   kvs:[["prod","prodcounter",2],["cdly","cycledelaytime",2],["cyc","cycletime",2],["cool","coolingtime",2],["mct","moldclosetime",2],["mot","moldopentime",2],["ijt","injectiontime",2],["plt","plasticizetime",2],["dct","decomptime",2],["cush","cushion",1],["pend","plastend",1]]},
 "yz-prod":{sig:["productionsettings","numberofcavities","prodcounterlimit","cyclestartmode","powerontime","fullautotime","totalshotcounter","totalproductiontime","useproductioncounter"], grids:[],
   kvs:[["cav","numberofcavities",1,null,null,null,0],["pcl","prodcounterlimit",1,null,null,null,0],["pc","prodcounter",1,null,null,null,0],["pon","powerontime",1,null,null,null,1],["fat","fullautotime",1,null,null,null,1],["tsc","totalshotcounter",1,null,null,null,0],["tpt","totalproductiontime",1,null,null,null,2],["pt","prodtime",1,null,null,null,2],["cdly","cycledelaytime",2,null,null,null,2],["mxc","maxcycletime",2,null,null,null,2]], texts:[["mold","molddata","any"]]}
};
var YZ_XDEFS=[
 {id:"yz-hold", title:"Yizumi Injection › Hold", fields:{hold_press:["ho1.0","ho2.0","ho3.0","hoE.0"], hold_speed:["ho1.1","ho2.1","ho3.1","hoE.1"], hold_time:["ho1.2","ho2.2","ho3.2","hoE.2"], cooling:["hoCool.1"], cushion:["hoCush.0"]},
  notes:[["Hold stages",["hoStages"]],["Inject pressure psi (live)",["hoP.0"]],["Screw position in (live)",["hoPos.0"]],["Cushion in (live)",["hoCush.0"]],["Cooling time s actual / set",["hoCool.0","hoCool.1"]]]},
 {id:"yz-prod", title:"Yizumi Production settings", fields:{cavities:["cav.0"], cycle_int:["cdly.1"], cycle:["mxc.0"]},
  notes:[["Mold data",["mold"]],["Number of cavities",["cav.0"]],["Prod. counter / limit",["pc.0","pcl.0"]],["Cycle delay time s actual / set",["cdly.0","cdly.1"]],["Max. cycle time s actual / set",["mxc.0","mxc.1"]],["Power on time h",["pon.0"]],["Full auto time h",["fat.0"]],["Total shot counter",["tsc.0"]],["Total production time h",["tpt.0"]],["Prod. time h",["pt.0"]]]}];
function yzDefById(id){ return YZ_DEFS.filter(function(d){ return d.id===id; })[0] || YZ_XDEFS.filter(function(d){ return d.id===id; })[0] || null; }
function ppConf(q){ var c=q.c>=0.9? 0.9 : q.c*0.95; if(q.junk) c=Math.min(c,0.55); return c; }
function ppDecOk(v, d){ if(d==null) return true; var p=String(v).split("."); return (p[1]? p[1].length : 0)===d; }
function yzParsePP(T, W, H){
  var lh=T.length? T.map(function(t){ return t.h; }).sort(function(a,b){ return a-b; })[T.length>>1] : 30;
  // a photo a little rotated: lines of text slope — measure it from neighbouring words on one line and level them
  T.forEach(function(t){ if(t.ocy==null) t.ocy=t.cy; t.cy=t.ocy; }); var sl=[];
  T.forEach(function(a){ T.forEach(function(b){ var dx=b.cx-a.cx, dy=b.cy-a.cy; if(dx>lh*2 && dx<lh*15 && Math.abs(dy)<lh*0.45 && Math.abs(a.h-b.h)<lh*0.4) sl.push(dy/dx); }); });
  sl.sort(function(a,b){ return a-b; }); var k=sl.length>=6? sl[sl.length>>1] : 0; if(Math.abs(k)>0.08) k=0;
  T.forEach(function(t){ t.cy=t.ocy-k*(t.cx-W/2); });
  // the status bar at the top (date, user, live readings) is not part of the screen's settings
  var top=T.filter(function(t){ return /administrator|^\d{1,2}\/\d{1,2}\/?\d{2}/i.test(t.t.replace(/\s+/g,"")) && t.cy<H*0.3; }), topY=top.length? Math.max.apply(null, top.map(function(t){ return t.y1; }))+lh*0.3 : 0;
  var TT=T.filter(function(t){ return t.cy>topY; }), N=ppNums(TT);
  var best=null; Object.keys(YZP).forEach(function(id){ var sp=YZP[id], hits=sp.sig.filter(function(p){ return TT.some(function(t){ return ppScore(t.t,p)>=2; }); }).length;
    if(!best || hits>best.hits) best={id:id, hits:hits}; });
  if(!best || best.hits<2) return {unknown:true, lh:lh};
  var sp=YZP[best.id], vals={}, wants=[], put=function(k, q, d, cap){ if(!q) return; var c=ppConf(q), v=q.v; if(!ppDecOk(v, d)){ c=Math.min(c,0.45); v=yzFixDec(v, d).v; } if(cap!=null) c=Math.min(c,cap); vals[k]={v:v, c:+c.toFixed(2), x0:q.x0, x1:q.x1, y0:q.y0, y1:q.y1, state:"read"}; q.used=true; };
  // stage tables: the Velocity / Charge column header anchors each table; values sit under Pressure|Force / Velocity / To|Time
  var anchors=TT.filter(function(t){ return ppScore(t.t,"velocity")>=2 || ppScore(t.t,"charge")>=2; }).sort(function(a,b){ return a.cy-b.cy; }), used={};
  anchors.forEach(function(A, ai){ if(!sp.grids.length) return;
    var c0=TT.filter(function(t){ return t!==A && ppSameLine(t,A) && t.cx<A.cx && ["pressure","force","backpressure","backpre"].some(function(p){ return ppScore(t.t,p)>=1; }); }).sort(function(a,b){ return b.cx-a.cx; })[0];
    var c2=TT.filter(function(t){ return t!==A && ppSameLine(t,A) && t.cx>A.cx && /^(to|time|position)$/.test(ppL(t.t)); }).sort(function(a,b){ return a.cx-b.cx; })[0];
    if(!c0) return; var pitch=A.cx-c0.cx; if(pitch<lh*1.5) return; if(c2 && /^position$/.test(ppL(c2.t))) return;   // decompression rows (Mode | Pressure | Velocity | Position | Time) are read by their labels
    var cols=[c0.cx, A.cx, c2? c2.cx : A.cx+pitch];
    // which table: the nearest table title above the header
    var g=null, gd=1e9; sp.grids.forEach(function(gr){ if(used[gr.k]) return; ppFind(TT, gr.title).forEach(function(t){ var dy=A.cy-t.cy; if(dy>-lh*0.5 && dy<lh*8 && dy<gd){ gd=dy; g=gr; } }); });
    if(!g) g=sp.grids.filter(function(gr){ return !used[gr.k]; })[0]; if(!g) return; used[g.k]=1;
    var nextA=anchors[ai+1], yEnd=nextA? nextA.cy-lh*1.2 : A.cy+lh*12, x0=cols[0]-pitch*0.7, x1=cols[2]+pitch*0.7;
    var un=TT.filter(function(t){ return /^(psi|ps|bar|in|rpm|s|mm)$/.test(ppL(t.t)) && t.cy>A.cy && t.cy<A.cy+lh*2.5 && Math.abs(t.cx-cols[0])<pitch*0.6; })[0], yStart=un? un.cy+lh*0.45 : A.cy+lh*0.6;   // the units line (psi | % | in) — "%" reads as "96"
    N.forEach(function(q){ if(un && Math.abs(q.cy-un.cy)<lh*0.45 && q.cx>x0 && q.cx<x1) q.used=true; });
    var inG=N.filter(function(q){ return !q.used && q.cy>yStart && q.cy<yEnd && q.cx>x0 && q.cx<x1; }).sort(function(a,b){ return a.cy-b.cy; }), rows=[];
    inG.forEach(function(q){ var r=rows.filter(function(r){ return Math.abs(r.cy-q.cy)<lh*0.6; })[0]; if(r) r.q.push(q); else rows.push({cy:q.cy, q:[q]}); });
    var seq=["1","2","3","4","5","E"], taken={};
    rows.forEach(function(r, ri){ var qs=r.q.slice().sort(function(a,b){ return a.cx-b.cx; }), f0=qs[0], fl=qs[qs.length-1], sr=qs.length>1 && fl.cx-f0.cx>pitch*0.8? (fl.cy-f0.cy)/(fl.cx-f0.cx) : 0;   // the row's own slope (perspective) carried to its label
      var lab=TT.filter(function(t){ return Math.abs(t.cy-(f0.cy+sr*(t.cx-f0.cx)))<lh*0.55 && t.x1<x0+pitch*0.25 && t.cx>cols[0]-pitch*4; }).sort(function(a,b){ return b.cx-a.cx; })[0], key=null;
      if(lab){ var lt=ppL(lab.t), dg=lab.t.replace(/[^0-9]/g,""); if(!lt && dg.length===1) key=YZP_ROWS[dg]; else Object.keys(YZP_ROWS).forEach(function(k){ if(!key && /[a-z]/.test(k) && ppScore(lab.t,k)>=1) key=YZP_ROWS[k]; }); }
      if(window.__ppDbg) (window.__ppRows=window.__ppRows||[]).push([g.k, Math.round(r.cy), lab? lab.t : null, key, Math.round(lh), Math.round(x0), Math.round(cols[0]), Math.round(pitch), k]);
      var cap=null; if(!key || taken[key]){ key=seq.filter(function(s){ return !taken[s]; })[0]; cap=0.55; } if(!key) return; taken[key]=1;
      r.q.forEach(function(q){ var ci=0, bd=1e9; cols.forEach(function(cx, i){ var dd=Math.abs(q.cx-cx); if(dd<bd){ bd=dd; ci=i; } }); if(bd>pitch*0.6) return; put(g.k+key+"."+ci, q, g.dec[ci], cap); }); });
    // Stages box on the table's title line
    var st=ppFind(TT,"stages").filter(function(t){ return t.cy<A.cy && t.cy>A.cy-lh*6; }).pop(); if(st){ var sv=N.filter(function(q){ return !q.used && ppSameLine(st,q) && q.x0>st.x1-lh*0.3; }).sort(function(a,b){ return a.cx-b.cx; })[0]; if(sv) put(g.k+"Stages", sv); else wants.push(st); } });
  // label → values
  (sp.kvs||[]).forEach(function(kd){ var r=ppKV(TT, N, kd[1], kd[2], kd[3], W); if(!r) return; if(!r.vals.length) wants.push(r.L);
    if(kd[5] && vals[kd[5]+".0"]){ var ref=[]; for(var i=0;i<8;i++){ var s=vals[kd[5]+"."+i]; if(s) ref[i]=(s.x0+s.x1)/2; }
      r.vals.forEach(function(q){ var bi=-1, bd=1e9; ref.forEach(function(cx, i){ if(cx==null) return; var dd=Math.abs(q.cx-cx); if(dd<bd){ bd=dd; bi=i; } }); if(bi>=0 && bd<lh*2.5) put(kd[0]+"."+bi, q); }); return; }
    r.vals.forEach(function(q, i){ put(kd[0]+"."+i, q, kd[6]); }); });
  // a row with no label just above a labelled one (Heating: actual zone temperatures over Set)
  if(sp.above && vals[sp.above[1]+".0"]){ var sy=vals[sp.above[1]+".0"]; for(var i=0;i<8;i++){ var s=vals[sp.above[1]+"."+i]; if(!s) continue; var cx=(s.x0+s.x1)/2;
      var q=N.filter(function(q){ return !q.used && Math.abs(q.cx-cx)<lh*1.6 && q.cy<sy.y0 && q.cy>sy.y0-lh*4; }).sort(function(a,b){ return b.cy-a.cy; })[0]; if(q) put(sp.above[0]+"."+i, q, null, 0.75); } }
  // words next to a label (modes, mold data)
  (sp.texts||[]).forEach(function(td){ var Ls=ppFind(TT, td[1]); if(!Ls.length) return; var L=Ls[0];
    var w=TT.filter(function(t){ return t!==L && ppSameLine(L,t) && t.x0>L.x1-L.h*0.3 && t.x0-L.x1<W*0.45 && (td[2]==="any" || YZ_MODE.test(t.t.trim())); }).sort(function(a,b){ return a.cx-b.cx; })[0]; if(!w) return;
    var v=td[2]==="any"? w.t.replace(/^(\d+)\s*(?=[A-Za-z])/,"$1 ").replace(/([a-z])(?=[A-Z])/g,"$1 ").trim() : yzModeName(w.t.trim());
    vals[td[0]]={v:v, c:+Math.min(td[2]==="any"? 0.55 : 0.85, w.c).toFixed(2), x0:w.x0, x1:w.x1, y0:w.y0, y1:w.y1, state:"read", text:true}; });
  // a mode of "No" greys its row out — those numbers are not the job's settings
  (sp.kvs||[]).forEach(function(kd){ var m=kd[4] && vals[kd[4]] && vals[kd[4]].v; if(!m) return; for(var i=0;i<kd[2];i++){ var q=vals[kd[0]+"."+i]; if(!q) continue; if(m==="No" || (m==="Position" && i===3) || (m==="Time" && i===2)) q.inactive=true; } });
  return {screen:best.id, hits:best.hits, vals:vals, lh:lh, wants:wants};
}
function yzBuildRows(def, vals, srcC, out){
  out.rows=[]; out.notesList=out.notesList||[];
  function cropOf(ks){ var qs=ks.map(function(k){ return vals[k]; }).filter(function(q){ return q && q.x1>q.x0; }); if(!qs.length || !srcC) return ""; var pad=10, gap=16, H=Math.max.apply(null, qs.map(function(q){ return q.y1-q.y0; }))+pad*2;
    var Wt=qs.reduce(function(a,q){ return a+(q.x1-q.x0)+pad*2; },0)+gap*(qs.length-1), c=document.createElement("canvas"); c.width=Math.round(Wt); c.height=Math.round(H);
    var g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); var x=0;
    qs.forEach(function(q){ var w=q.x1-q.x0+pad*2, h=q.y1-q.y0+pad*2; g.drawImage(srcC, Math.max(0,q.x0-pad), Math.max(0,q.y0-pad), w, h, x, (H-h)/2, w, h); x+=w+gap; });
    if(c.width>380){ var sc=380/c.width, d=document.createElement("canvas"); d.width=380; d.height=Math.round(c.height*sc); d.getContext("2d").drawImage(c,0,0,d.width,d.height); c=d; }
    return c.toDataURL("image/jpeg", 0.85); }
  var fds={}; Object.keys(def.fields||{}).forEach(function(id){ fds[id]=def.fields[id]; }); Object.keys(YZ_STRIP_FIELDS).forEach(function(id){ if(!fds[id]) fds[id]=YZ_STRIP_FIELDS[id]; });
  Object.keys(fds).forEach(function(id){ var ks=fds[id], Pm=MS_P[id]; if(!Pm) return;
    if(YZ_STRIP_FIELDS[id] && ks!==YZ_STRIP_FIELDS[id] && !ks.some(function(k){ return vals[k] && vals[k].v; })) ks=YZ_STRIP_FIELDS[id];
    if(ks.length>3) ks=ks.filter(function(k){ return vals[k]; });
    ks=ks.filter(function(k){ return !(vals[k] && vals[k].inactive); }); if(!ks.length) return;
    var ss=ks.map(function(k){ return vals[k]; }), vs=ss.map(function(s){ return s && s.v? s.v : ""; }), any=vs.some(Boolean);
    if(!any && !ss.some(Boolean)) return;
    var row={id:id, mean:yzMeanOf(def.id, id, ks), vals:Pm.staged? vs.concat(["","",""]).slice(0,3) : [vs[0]], extra:Pm.staged? vs.slice(3).filter(Boolean).join(" ") : "", same:false, crop:cropOf(ks), typed:true, screen:true,
      ocr:vs.join(" | "), state:any? "read" : "unread", conf:ss.filter(Boolean).length? +Math.min.apply(null, ss.filter(Boolean).map(function(s){ return s.v? s.c : 0.2; })).toFixed(2) : 0.2};
    if(def.id==="yz-prod" && id==="cycle") row.conf=Math.min(row.conf, 0.55);   // "Max. cycle time" actual = the last cycle — Allen checks it
    if(/^zone[6-8]$/.test(id) && !any && out.rows.some(function(r){ return r.id==="zone5" && r.state==="read"; })) return;
    out.rows.push(row); });
  out.notesList=out.notesList.filter(function(n){ return !n.pp; });
  (def.notes||[]).forEach(function(n){ var vs=n[1].map(function(k){ var s=vals[k]; return s && s.v? s.v+(s.inactive? " (off)" : "")+(s.c<0.6? " (check)" : "") : "?"; }); if(vs.every(function(v){ return v==="?"; })) return;
    out.notesList.push({label:n[0], text:vs.join(" / "), conf:Math.min.apply(null, n[1].map(function(k){ return vals[k]? vals[k].c : 0.3; })), pp:true}); });
  out.notes = out.notesList.length? "Machine 3 "+(out.screen? out.screen.title : "screen")+": "+out.notesList.map(function(n){ return n.label+" "+n.text; }).join("; ") : "";
  out.noteConf = out.notesList.length? Math.min.apply(null, out.notesList.map(function(n){ return n.conf; })) : 0;
}
function yzReadPP(im, onProg){
  var src=im; if(!(im instanceof HTMLCanvasElement && im._rect)){ try{ var rc=yzRectify(im); if(rc) src=rc; }catch(e){} }
  if(!(src instanceof HTMLCanvasElement)){ var w0=src.naturalWidth||src.width, h0=src.naturalHeight||src.height, s=Math.min(1, 2400/w0), c=document.createElement("canvas"); c.width=Math.round(w0*s); c.height=Math.round(h0*s); c.getContext("2d").drawImage(src,0,0,c.width,c.height); src=c; }
  if(onProg) onProg("Reading the screen text…", 30);
  return ppOcr(src, function(i, n){ if(onProg) onProg("Reading the screen text — "+i+" of "+n, 30+Math.round(i/Math.max(1,n)*60)); }).then(function(T){
    if(window.__ppDbg) window.__ppT=T.map(function(t){ return [t.t, +t.c.toFixed(2), Math.round(t.cx), Math.round(t.cy), Math.round(t.h)]; });
    var r=yzParsePP(T, src.width, src.height);
    return (r.wants && r.wants.length? ppProbeRight(src, r.wants, T).then(function(T2){ return yzParsePP(T2, src.width, src.height); }, function(){ return r; }) : Promise.resolve(r)).then(function(r){ return {r:r, T:T}; }); }).then(function(o){ var r=o.r, T=o.T, out={kind:"screen", rows:[], header:{}, notesList:[], pp:true, ppTokens:T.length};
    if(r.unknown){ out.unknown=true; return out; }
    var def=yzDefById(r.screen); out.screen={id:r.screen, title:def.title, kw:r.hits}; out.vals=r.vals; out._src=src;
    out.slots={}; Object.keys(r.vals).forEach(function(k){ var q=r.vals[k]; out.slots[k]={v:q.v, c:q.c}; if(q.inactive) out.slots[k].inactive=true; });
    var cells=Object.keys(r.vals).filter(function(k){ return !r.vals[k].text; }); out.found=cells.length; out.total=Math.max(cells.length, 1);
    var md=r.vals.mold; if(md && md.v){ var mm=/^(\S*\d\S*)\s+(.+)$/.exec(md.v); out.header.mold={value:md.v, conf:Math.min(0.55, md.c), toolNumber:mm? mm[1] : "", partName:mm? mm[2] : "", crop:mscrCropUrl(src, md.x0, md.y0, md.x1, md.y1, 10)}; }
    yzBuildRows(def, r.vals, src, out);
    out.lines=[{text:T.map(function(t){ return t.t; }).join(" "), conf:0.6}];
    return out; }); }
function yzMerge(a, b){
  var aOk=a && !a.unknown && a.screen, bOk=b && !b.unknown && b.screen;
  if(!bOk) return a; if(!aOk) return b;
  var good=function(r){ return Object.keys(r.slots||{}).filter(function(k){ return r.slots[k].v && r.slots[k].c>=0.6; }).length; };
  if(a.screen.id!==b.screen.id) return good(b)>good(a)*1.5+2? b : a;
  var def=yzDefById(a.screen.id), sl={}, vals={};
  Object.keys(a.slots||{}).forEach(function(k){ sl[k]=1; }); Object.keys(b.slots||{}).forEach(function(k){ sl[k]=1; });
  var num=function(v){ return /^-?\d+(\.\d+)?$/.test(String(v))? parseFloat(v) : null; };
  Object.keys(sl).forEach(function(k){ var o=a.slots[k], p=b.slots[k], q=b.vals && b.vals[k], s;
    var oV=o && o.v, pV=p && p.v;
    if(oV && pV){ var same=String(oV)===String(pV) || (num(oV)!=null && num(oV)===num(pV) && String(oV).length===String(pV).length);
      if(same) s={v:oV, c:Math.min(0.97, Math.max(o.c, p.c, 0.9))};
      else { var pol=window.__ppPol||(a.screen.id==="yz-overview"? "keep" : "pp"); /* overview: many small boxes, the old grid reader is surer there */ var useP = pol==="pp"? !(o.c>=0.9 && p.c<0.6) : pol==="keep"? false : (p.c>o.c); s={v:useP? pV : oV, c:Math.min(useP? p.c : o.c, (useP && p.c>=0.85 && o.c<0.6 && a.screen.id!=="yz-overview")? 0.8 : 0.5)}; } }   // a clear PaddleOCR read beats a weak old guess (not on the crowded overview)
    else if(pV) s={v:pV, c:p.c}; else if(o) s={v:o.v, c:o.c}; else s={v:"", c:0};
    if((o && o.inactive) || (p && p.inactive)) s.inactive=true; if(o && o.nr!=null) s.nr=o.nr;
    sl[k]=s; vals[k]={v:s.v, c:s.c, inactive:s.inactive, x0:q? q.x0 : 0, x1:q? q.x1 : 0, y0:q? q.y0 : 0, y1:q? q.y1 : 0}; });
  var out=a; out.slots=sl; out.ppMerged=true;
  // rows: the older reader's rows keep their crops where the strong reader has no box picture
  var oldRows={}; (a.rows||[]).forEach(function(r){ oldRows[r.id]=r; });
  var tmp={screen:a.screen, notesList:(a.notesList||[]).filter(function(n){ return !(def.notes||[]).some(function(d){ return d[0]===n.label; }); })};
  yzBuildRows(def, vals, b._src, tmp);
  tmp.rows.forEach(function(r){ if(!r.crop && oldRows[r.id]) r.crop=oldRows[r.id].crop; });
  out.rows=tmp.rows; out.notesList=tmp.notesList; out.notes=tmp.notes; out.noteConf=tmp.noteConf;
  if(b.header && b.header.mold) out.header.mold=b.header.mold;
  return out;
}
function yzReadBest(im, onProg){
  var a=null;
  return yzRead(im, onProg).then(function(r){ a=r; }, function(e){ console.warn("yizumi read failed", e); }).then(function(){
    if(onProg) onProg("Reading the screen again with the stronger reader…", 5);
    return yzReadPP(im, onProg).then(function(b){ return yzMerge(a, b) || a || {kind:"screen", unknown:true, rows:[], header:{}, notesList:[]}; },
      function(e){ console.warn("strong reader unavailable", e); if(!a) throw e; return a; }); });
}
function msScanImage(src, label, prog){
  var isBlob = !(src instanceof HTMLCanvasElement), base=null;
  function readAt(o){
    return prepForOcr(o.canvas || src, {keepRaw:true}).then(function(c){
      if(prog) prog(null);
      return ocrCanvas(c, label).then(function(r){ r.rot=o.rot||0; r._c=c; return r; });
    });
  }
  function textOf(r){ return (r.lines||[]).map(function(l){ return l.text; }).join("\n"); }
  var screenRes=null, screenSeen=false;
  return (isBlob? loadImage(src) : Promise.resolve(src)).then(function(im){
    base=im;
    return im;   // crew demo: phone (OCR) reader only — the AI reader is not part of the crew app
  }).then(function(im){
    if(screenRes) return im;
    // v2.5.0: a photo of the press controller's screen (dark LCD, yellow boxes) is read box by box, not as a paper sheet
    var looks=false, yl=false; try{ looks=mscrLooksLikeScreen(im); }catch(e){} if(looks) screenSeen=true;
    if(!looks){ var yim=im; try{ yl=yzLooksLikeScreen(im); }catch(e){}
      if(!yl){ try{ var rc=yzRectify(im); if(rc && yzLooksLikeScreen(rc)){ yl=true; yim=rc; } }catch(e){ console.warn('yz rectify',e); } }   // v2.8.5: whole-monitor photos (dim, bezel)
      if(!yl) return im; screenSeen=true;
      // v2.6.0: Yizumi-HPM controller (light-grey screen, green highlighted tab)
      if(prog) prog("Machine screen photo (Yizumi) — reading it…");
      return yzReadBest(yim, function(t, pc){ if(prog) prog(t, pc); }).then(function(res){ if(!res.unknown) screenRes=res; return im; }, function(e){ console.warn("yizumi read failed", e); return im; }); }
    if(prog) prog("Machine screen photo — finding the value boxes…");
    return mscrRead(im, function(t, pc){ if(prog) prog(t, pc); }).then(function(res){ if(!res.unknown){ screenRes=res; } return im; }, function(e){ console.warn("screen read failed", e); return im; });
  }).then(function(im){
    if(screenRes) return null;
    if(prog) prog("Checking which way up the page is…");
    return orientForOcr(im).catch(function(){ return {canvas:null, rot:0}; });
  }).then(function(o){ return screenRes? {screen:true} : readAt(o); }).then(function(r){
    if(screenRes) return r;
    // rows of text but almost no real words: the page may be upside down — try it turned 180°
    if(r.rot===0 && !msIsForm(textOf(r)) && wordScore(r.words) < 40){
      if(prog) prog("Trying the page upside down…");
      return readAt({canvas:rotCanvas(base, 180), rot:180}).then(function(r2){
        if(wordScore(r2.words) > Math.max(30, wordScore(r.words)*2)){ r._c._raw=null; return r2; }
        r2._c._raw=null; return r;
      });
    }
    return r;
  }).then(function(r){
    if(screenRes){ if(screenRes.robot) screenRes.photo=label; return {lines:screenRes.lines||[], conf:0.6, label:label, kind:"screen", ms:screenRes, rot:0}; }
    var c=r._c; delete r._c;
    if(rbLooksText(textOf(r))){ var rbp=rbParseLines(r.lines); if(rbp.steps.length || /ditor for|easy program/i.test(textOf(r))){ c._raw=null; delete r.words;   // v2.9.7 robot QuickEditor
      if(prog) prog("Robot QuickEditor screen — checking the numbers…");
      var rsrc=r.rot? rotCanvas(base, r.rot) : base;
      return rbReadGeo(rsrc).then(function(gs){ if(gs.length){ var have={}; gs.forEach(function(x){ have[x.n]=1; }); rbp={steps:rbDedupe(gs), prog:rbp.prog}; return rbp; } return rbReread(rsrc, rbp); }).then(function(p){ if(!p.steps.length){ r.unknownScreen=true; return r; } var rres=rbResult(p, "ocr"); rres.photo=label; return {lines:r.lines, conf:0.6, label:label, kind:"screen", ms:rres, rot:r.rot||0}; }); } }
    if(!msIsForm(textOf(r))){
      var tt=textOf(r); if(r.rot===0 && YZ_BRAND.filter(function(re){ return tt.split(/\s+/).some(function(x){ return re.test(x); }); }).length>=5){
        c._raw=null; delete r.words; if(prog) prog("Machine screen photo (Yizumi) — reading it…");
        return yzReadBest(base, function(t, pc){ if(prog) prog(t, pc); }).then(function(res){ return res.unknown? r : {lines:res.lines||[], conf:0.6, label:label, kind:"screen", ms:res, rot:0}; }, function(){ return r; }); }
      c._raw=null; delete r.words; if(screenSeen) r.unknownScreen=true; return r; }
    if(prog) prog("Reading machine settings sheet…");
    return msExtract(c, c._raw, r.words, function(d, n){ if(prog) prog("Reading machine settings — cell "+d+" of "+n, Math.round(d/n*100)); }).then(function(res){
      res.rot=r.rot; r.ms=res; c._raw=null; delete r.words; return r;
    }, function(e){ console.warn("machine settings read failed", e); c._raw=null; delete r.words; return r; });
  });
}
function loadImage(blob){
  return new Promise(function(res, rej){ var u=URL.createObjectURL(blob); var im=new Image(); im.onload=function(){ URL.revokeObjectURL(u); res(im); }; im.onerror=function(){ URL.revokeObjectURL(u); rej(new Error("Couldn't read that image.")); }; im.src=u; });
}
function otsuT(hist, n){ var sum=0,i; for(i=0;i<256;i++) sum+=i*hist[i]; var sB=0,wB=0,best=0,t=128; for(i=0;i<256;i++){ wB+=hist[i]; if(!wB) continue; var wF=n-wB; if(!wF) break; sB+=i*hist[i]; var mB=sB/wB, mF=(sum-sB)/wF, v=wB*wF*(mB-mF)*(mB-mF); if(v>best){ best=v; t=i; } } return t; }
function prepForOcr(blobOrCanvas, opt){
  opt = opt||{};
  var p = blobOrCanvas instanceof HTMLCanvasElement ? Promise.resolve(blobOrCanvas) : loadImage(blobOrCanvas);
  return p.then(function(src){
    var t0=Date.now(), W0=src.naturalWidth||src.width, H0=src.naturalHeight||src.height, i, x, y, k;
    // --- 1. small analysis copy: page bounds + skew angle ---
    var as=Math.min(1, 900/Math.max(W0,H0)), aw=Math.max(1,Math.round(W0*as)), ah=Math.max(1,Math.round(H0*as));
    var ac=document.createElement("canvas"); ac.width=aw; ac.height=ah; var ag=ac.getContext("2d"); ag.drawImage(src,0,0,aw,ah);
    var ad=ag.getImageData(0,0,aw,ah).data, g=new Uint8Array(aw*ah), hist=new Uint32Array(256);
    for(i=0;i<aw*ah;i++){ g[i]=(ad[i*4]*0.299+ad[i*4+1]*0.587+ad[i*4+2]*0.114)|0; hist[g[i]]++; }
    var otsu=otsuT(hist, g.length), bright=Math.max(90, otsu);
    var rowFrac=function(yy){ var n=0; for(var xx=0;xx<aw;xx++) if(g[yy*aw+xx]>bright) n++; return n/aw; };
    var colFrac=function(xx){ var n=0; for(var yy=0;yy<ah;yy++) if(g[yy*aw+xx]>bright) n++; return n/ah; };
    var top=0, bot=ah-1, lef=0, rig=aw-1;
    if(opt.crop!==false){ // trim dark borders (table top, black scan edges) — rows/cols that aren't mostly paper
      while(top<ah*0.3 && rowFrac(top)<0.6) top++; while(bot>ah*0.7 && rowFrac(bot)<0.6) bot--;
      while(lef<aw*0.3 && colFrac(lef)<0.6) lef++; while(rig>aw*0.7 && colFrac(rig)<0.6) rig--;
      top=Math.min(ah-1,top+2); lef=Math.min(aw-1,lef+2); bot=Math.max(top,bot-2); rig=Math.max(lef,rig-2);
    }
    var angle=0, pts=[], lt=Math.min(otsu,150)-10;
    for(y=top;y<=bot;y++) for(x=lef;x<=rig;x+=2) if(g[y*aw+x]<lt) pts.push(x-aw/2, y-ah/2);
    if(pts.length>400 && opt.deskew!==false){ // projection profile: text rows are sharpest at the right angle
      var nb=ah*2, bestS=-1;
      var score=function(a){ var r=a*Math.PI/180, sn=Math.sin(r), cs=Math.cos(r), bins=new Float64Array(nb), q, v=0; for(q=0;q<pts.length;q+=2){ var yy=(-pts[q]*sn+pts[q+1]*cs+ah)|0; if(yy>=0&&yy<nb) bins[yy]++; } for(q=1;q<nb;q++){ var dd=bins[q]-bins[q-1]; v+=dd*dd; } return v; };
      var a, sc; for(a=-4;a<=4.001;a+=0.5){ sc=score(a); if(sc>bestS){ bestS=sc; angle=a; } }
      var a0=angle; for(a=a0-0.4;a<=a0+0.401;a+=0.1){ sc=score(a); if(sc>bestS){ bestS=sc; angle=a; } }
      if(Math.abs(angle)<0.15) angle=0;
    }
    // --- 2. crop + rotate + scale: page width ~2400 px (small print ≈ 2x a phone photo), capped for phone memory ---
    var cw=(rig-lef+1)/as, ch=(bot-top+1)/as, target=window.__ocrMax||opt.target||2400;
    var s=Math.min(2.5, target/cw), maxPx=opt.maxPx||8e6; if(cw*s*ch*s>maxPx) s=Math.sqrt(maxPx/(cw*ch));
    var ow=Math.max(1,Math.round(cw*s)), oh=Math.max(1,Math.round(ch*s));
    var c=document.createElement("canvas"); c.width=ow; c.height=oh; var og=c.getContext("2d");
    og.fillStyle="#fff"; og.fillRect(0,0,ow,oh); og.imageSmoothingQuality="high";
    og.translate(ow/2,oh/2); og.rotate(-angle*Math.PI/180); og.scale(s,s); og.drawImage(src, -(lef/as+cw/2), -(top/as+ch/2)); og.setTransform(1,0,0,1,0,0);
    if(opt.keepRaw){ var rc=document.createElement("canvas"); rc.width=ow; rc.height=oh; rc.getContext("2d").drawImage(c,0,0); c._raw=rc; }
    c._prep={angle:angle, crop:[Math.round(lef/as),Math.round(top/as),Math.round(cw),Math.round(ch)], scale:+s.toFixed(3), w:ow, h:oh};
    try{
      var id=og.getImageData(0,0,ow,oh), d=id.data, N=ow*oh, G=new Uint8Array(N), B=new Uint8Array(N), M=new Uint8Array(N);
      for(i=0;i<N;i++) G[i]=(d[i*4]*0.299+d[i*4+1]*0.587+d[i*4+2]*0.114)|0;
      // --- 3. adaptive threshold (Bradley, integral image): ink vs local paper level ---
      var ii=new Uint32Array((ow+1)*(oh+1)), r=Math.max(8,Math.round(ow/40)), T=0.15;
      for(y=0;y<oh;y++){ var rs=0, o1=(y+1)*(ow+1), o0=y*(ow+1); for(x=0;x<ow;x++){ rs+=G[y*ow+x]; ii[o1+x+1]=ii[o0+x+1]+rs; } }
      for(y=0;y<oh;y++){ var y0=Math.max(0,y-r), y1=Math.min(oh-1,y+r);
        for(x=0;x<ow;x++){ var x0=Math.max(0,x-r), x1=Math.min(ow-1,x+r), cnt=(x1-x0+1)*(y1-y0+1), pi=y*ow+x;
          var sum=ii[(y1+1)*(ow+1)+x1+1]-ii[y0*(ow+1)+x1+1]-ii[(y1+1)*(ow+1)+x0]+ii[y0*(ow+1)+x0];
          M[pi]=sum/cnt; B[pi]=(G[pi]*cnt < sum*(1-T) && G[pi]<235) ? 1 : 0; } }
      ii=null;
      // --- 4. table lines: long horizontal / vertical ink runs (+1 px halo) are erased ---
      if(opt.lines!==false){
        var LH=Math.max(60,Math.round(ow/22)), LV=Math.max(60,Math.round(oh/35)), E=new Uint8Array(N), s0;
        for(y=0;y<oh;y++){ x=0; while(x<ow){ if(!B[y*ow+x]){ x++; continue; } s0=x; while(x<ow && (B[y*ow+x] || (x+1<ow && B[y*ow+x+1]))) x++; if(x-s0>=LH) for(k=s0;k<x;k++) E[y*ow+k]=1; } }
        for(x=0;x<ow;x++){ y=0; while(y<oh){ if(!B[y*ow+x]){ y++; continue; } s0=y; while(y<oh && (B[y*ow+x] || (y+1<oh && B[(y+1)*ow+x]))) y++; if(y-s0>=LV) for(k=s0;k<y;k++) E[k*ow+x]=1; } }
        for(y=1;y<oh-1;y++) for(x=1;x<ow-1;x++){ k=y*ow+x; if(E[k]===1){ var nbh=[k-1,k+1,k-ow,k+ow]; for(var q2=0;q2<4;q2++) if(!E[nbh[q2]]) E[nbh[q2]]=2; } }
        var lineN=0; for(i=0;i<N;i++) if(E[i]){ B[i]=0; G[i]=255; lineN++; }
        c._prep.linePx=lineN;
      }
      // --- 5. flatten lighting: divide by local background; keep anti-aliased letter edges (reads better than hard B/W) ---
      for(i=0;i<N;i++){ var gv=(G[i]/Math.max(M[i],40)-0.45)*510; if(!B[i] && gv<225) gv=225; d[i*4]=d[i*4+1]=d[i*4+2]=gv<0?0:gv>255?255:gv; d[i*4+3]=255; }
      og.putImageData(id,0,0);
    }catch(e){ c._prep.err=String(e&&e.message||e); }
    c._prep.ms=Date.now()-t0;
    return c;
  });
}
var libP = {};
function loadScript(src, globalName){
  if(window[globalName]) return Promise.resolve(window[globalName]);
  if(libP[src]) return libP[src];
  libP[src] = new Promise(function(res, rej){
    var s=document.createElement("script"); s.src=src; s.async=true;
    s.onload=function(){ window[globalName]? res(window[globalName]) : rej(new Error(globalName+" didn't load")); };
    s.onerror=function(){ delete libP[src]; rej(new Error("Couldn't download the "+(globalName==="Tesseract"?"OCR":"PDF")+" engine. Connect once so it can be cached for offline use, or use Paste text.")); };
    document.head.appendChild(s);
  });
  return libP[src];
}
var tessWorkerP = null, ocrProgressCb = null;
function tessWorker(){
  if(tessWorkerP) return tessWorkerP;
  tessWorkerP = loadScript(CDN.tess, "Tesseract").then(function(T){
    return T.createWorker("eng", 1, {
      workerPath: CDN.tessWorker, corePath: CDN.tessCore, langPath: CDN.tessLang,
      logger: function(m){ if(ocrProgressCb) ocrProgressCb(m); }
    });
  }).catch(function(e){ tessWorkerP=null; throw e; });
  return tessWorkerP;
}
function linesFromWords(words){
  var ws = (words||[]).filter(function(w){ return w && w.bbox && String(w.text||"").trim(); }).map(function(w){
    return {t:String(w.text).trim(), x0:w.bbox.x0, x1:w.bbox.x1, y0:w.bbox.y0, y1:w.bbox.y1, h:Math.max(1,w.bbox.y1-w.bbox.y0), c:(w.confidence||0)/100};
  });
  // drop low-confidence specks ("Fu", "~") — usually photo texture or broken glyphs
  ws = ws.filter(function(w){ return !(w.c<0.4 && w.t.replace(/[^a-z0-9]/gi,"").length<=2 && !/^\d/.test(w.t)); });
  // "5 ½"" in a size: Tesseract has no ½ glyph and reads it as 52" / 5%" / 54" with ~0 confidence
  ws.forEach(function(w){ var m=w.t.match(/^(\d{1,2})[2%4½]["”]$/); if(m && w.c<0.3) w.t=m[1]+' 1/2"'; });
  // leftovers of table borders: "|", "[", "—", "_" glued to a cell edge
  ws.forEach(function(w){ if(/[a-z0-9]/i.test(w.t)) w.t = w.t.replace(/^[|\[\]{}_]+(?=\S)/,"").replace(/(\S)[|\[\]{}_]+$/,"$1"); });
  ws = ws.filter(function(w){ return w.t==="|" || !/^[|\[\]{}_~=©®«»—]+$/.test(w.t); });
  // Tesseract sometimes reads the same spot twice in two blocks ("Material:" + "terial:"): keep the more confident one
  ws.sort(function(a,b){ return b.c-a.c; });
  var kept=[];
  ws.forEach(function(w){
    var dup = kept.some(function(k){ var ix=Math.min(w.x1,k.x1)-Math.max(w.x0,k.x0), iy=Math.min(w.y1,k.y1)-Math.max(w.y0,k.y0); return ix>0 && iy>0 && ix*iy > 0.5*Math.min((w.x1-w.x0)*w.h, (k.x1-k.x0)*k.h); });
    if(!dup) kept.push(w);
  });
  ws = kept;
  if(ws.length<3) return null;
  var hs = ws.map(function(w){ return w.h; }).sort(function(a,b){ return a-b; }), mh = hs[hs.length>>1] || 12;
  ws.forEach(function(w){ w.cy=(w.y0+w.y1)/2; });
  ws.sort(function(a,b){ return a.cy-b.cy; });
  var rows=[];
  ws.forEach(function(w){
    var r=null, best=0;
    for(var i=rows.length-1; i>=0 && i>=rows.length-6; i--){
      var R=rows[i], ov=Math.min(w.y1,R.y1)-Math.max(w.y0,R.y0), need=0.3*Math.min(w.h, R.y1-R.y0, mh*1.5);
      if(ov>=need && ov>best){ best=ov; r=R; }
    }
    if(!r){ r={ws:[], y0:w.y0, y1:w.y1}; rows.push(r); }
    r.ws.push(w);
    var n=r.ws.length, sy0=r.ws.map(function(x){ return x.y0; }).sort(function(a,b){ return a-b; }), sy1=r.ws.map(function(x){ return x.y1; }).sort(function(a,b){ return a-b; });
    r.y0=sy0[n>>1]; r.y1=sy1[n>>1]; // median band: one tall box doesn't swallow the next line
  });
  rows.sort(function(a,b){ return (a.y0+a.y1)-(b.y0+b.y1); });
  var pw = ws.reduce(function(m,w){ return Math.max(m,w.x1); }, 1);
  return rows.map(function(r){
    r.ws.sort(function(a,b){ return a.x0-b.x0; });
    var txt="", prev=null, cs=0, cells=[], cell=null;
    r.ws.forEach(function(w, wi){
      var t=w.t;
      // "save | part" — a lone bar between two lower-case words is a misread "1"
      if(t==="|"){ var nx=r.ws[wi+1]; if(prev && nx && /[a-z]$/.test(prev.t) && /^[a-z]/.test(nx.t) && w.x0-prev.x1<mh*1.3 && nx.x0-w.x1<mh*1.3) t="1"; else return; }
      var colGap = prev && (w.x0-prev.x1) > mh*1.3;
      if(prev) txt += colGap ? "   " : " ";
      if(!cell || colGap){ cell={t:t, x0:w.x0, x1:w.x1}; cells.push(cell); } else { cell.t += " "+t; cell.x1=w.x1; }
      txt += t; prev=w; cs+=w.c;
    });
    return {text:txt, conf:cs/Math.max(1,r.ws.length), cells:cells, pw:pw, y:(r.y0+r.y1)/2, h:mh};
  }).filter(function(l){ return l.text.trim(); });
}
function ocrCanvas(canvas, label){
  return tessWorker().then(function(w){
    // PSM 6 on the cleaned page (grid lines removed): reads small print in forms/columns more completely than sparse mode
    // (PSM 11 dropped whole table rows on phone photos). Lines are rebuilt from word boxes below either way.
    return w.setParameters({tessedit_pageseg_mode:window.__ocrPsm||"6"}).then(function(){ return w.recognize(canvas); }).then(function(r){
      var data = r.data||{};
      // Rebuild lines from word boxes: keeps a label and its value on one line even when Tesseract splits a table into
      // blocks, and marks column gaps with 3 spaces (like the PDF text layer) so values don't run into the next column.
      var lines = linesFromWords(data.words) || (data.lines||[]).map(function(l){ return {text:String(l.text||"").replace(/\s+$/,""), conf:(l.confidence||0)/100}; }).filter(function(l){ return l.text.trim(); });
      if(!lines.length && data.text) lines = data.text.split(/\n/).filter(function(t){ return t.trim(); }).map(function(t){ return {text:t, conf:(data.confidence||60)/100}; });
      return {lines:lines, conf:(data.confidence||0)/100, label:label, kind:"ocr", prep:canvas._prep||null, words:data.words||[]};
    });
  });
}
function slRuns(j){ return (j && Array.isArray(j.settingsLog))? j.settingsLog : []; }
var RB_AX=["X","Y","Z","A","C","T"], RB_AXL={X:"X", Y:"Y", Z:"Z", A:"A", C:"C", T:"Time"};
function rbKey(n){ var d=String(n==null? "" : n).replace(/O/g,"0").replace(/\D/g,""); if(!d || d.length>3) return ""; d=String(parseInt(d,10)); return d.length<2? "0"+d : d; }
function rbCleanVal(v){ return String(v==null? "" : v).trim().replace(/,/g,".").replace(/\s+/g,"").replace(/^\+/,"").slice(0,16); }
function rbNormSteps(o){ var out={}; if(!o || typeof o!=="object" || Array.isArray(o)) return out;
  Object.keys(o).forEach(function(k){ var s=o[k], n=rbKey(k); if(!n || !s || typeof s!=="object") return; var v={};
    RB_AX.forEach(function(a){ var x=s.v && typeof s.v==="object"? rbCleanVal(s.v[a]) : ""; if(x) v[a]=x; });
    if(!Object.keys(v).length) return;
    out[n]={t:String(s.t||"").replace(/\s+/g," ").trim().slice(0,80), v:v, src:s.src==="manual"? "manual" : "scan"}; });
  return out; }
function rbSortKeys(o){ return Object.keys(o||{}).sort(function(a,b){ return parseInt(a,10)-parseInt(b,10); }); }
function rbEff(j, i){ var L=slRuns(j), out={}; for(var k=0;k<=i && k<L.length;k++){ var rs=L[k].rsteps||{};
  Object.keys(rs).forEach(function(n){ var s=rs[n], o=out[n]||(out[n]={t:"", v:{}}); if(s.t) o.t=s.t; Object.keys(s.v).forEach(function(a){ o.v[a]={v:s.v[a], n:L[k].n}; }); }); } return out; }
function rbNum(v){ return /^-?\d+(\.\d+)?$/.test(String(v||""))? parseFloat(v) : null; }
function rbCompare(a, b){ if(a==null || b==null || a==="" || b==="") return ""; if(a===b) return "same"; var x=rbNum(a), y=rbNum(b);
  if(x!=null && y!=null){ if(Math.abs(x-y)<1e-9) return "same"; return y>x? "up" : "down"; } return "chg"; }
var RB_HDR=/^[^A-Za-z0-9-]{0,3}((?=[O0-9]{0,2}\d)[O0-9]{2,3})\s*[.:|\-]?\s+([A-Z][A-Z0-9 &\/().,\-]{3,}?)\s*$/;
function rbTitleOk(t){ var s=String(t||"").replace(/[^A-Za-z]/g,""); return s.length>=4 && s===s.toUpperCase(); }
function rbLooksText(t){ t=String(t||""); if(/quick\s*-?\s*editor/i.test(t) || /ditor for quick|easy program change/i.test(t) || /\bWARE_{1,3}\d{3,}/i.test(t)) return true;
  var h=0, ax=0; t.split(/\n/).forEach(function(l){ var m=l.match(RB_HDR); if(m && rbTitleOk(m[2]) && /POSITION|TIME|DELAY|PART|MOLD|CLEAR|PLAC|TAKE|EXIT|WAIT|GATE|TRAVEL|CONVEYOR|RELEASE|INDEX/.test(m[2])) h++;
    var a=l.match(/(?:^|\s)[XYZAC]\s*[:=]?\s*-?\d+[.,]\d/g); if(a) ax+=a.length; });
  return (h>=1 && ax>=2) || h>=2; }
function rbPut(s, a, v, c){ v=rbCleanVal(v); if(!v) return; if(!/^-?\d+\.\d+$/.test(v)) c=Math.min(c, 0.5); if(!s.v[a] || c>s.v[a].c) s.v[a]={v:v, c:+(+c).toFixed(2)}; }
function rbDedupe(steps){ var by={}; steps.forEach(function(s){ if(!s.n || !Object.keys(s.v).length) return; var e=by[s.n]; if(!e){ by[s.n]=s; return; }
  if(!e.t || (s.t && (s.tc||0)>(e.tc||0))){ e.t=s.t; e.tc=s.tc; } Object.keys(s.v).forEach(function(a){ if(!e.v[a] || s.v[a].c>e.v[a].c) e.v[a]=s.v[a]; }); });
  return rbSortKeys(by).map(function(k){ return by[k]; }); }
function rbParseLines(lines){
  var steps=[], cur=null, prog="";
  var L=(lines||[]).map(function(l){ return {text:String(l.text||"").replace(/[|]/g," ").replace(/\s+/g," ").trim(), conf:l.conf==null? 0.6 : +l.conf}; }).filter(function(l){ return l.text; });
  L.forEach(function(l, i){
    var pm=l.text.match(/\bWARE_{1,3}\d{3,}/i); if(pm && !prog) prog=pm[0];
    var h=l.text.match(RB_HDR);
    if(h && rbTitleOk(h[2])){ cur={n:rbKey(h[1]), t:h[2].replace(/\s+/g," ").replace(/[\s.,\-]+$/,"").replace(/\s+[A-Z]$/,"").trim(), tc:l.conf, v:{}}; steps.push(cur); return; }
    if(!cur || l._used) return;
    var c=Math.min(0.9, l.conf), got=false, re=/(?:^|\s)([XYZACxyzac])[xyzac]?\s*[:=]?\s*(-?\d{1,5}(?:[.,]\d{1,3})?)(?=\s|$|[a-z°])/g, m;
    while((m=re.exec(l.text))){ rbPut(cur, m[1].toUpperCase(), m[2], c); got=true; }
    if(got) return;
    var toks=l.text.split(" ");   // labels on one line, the boxes on the next
    if(toks.every(function(x){ return /^[XYZAC]$/.test(x); }) && L[i+1]){ var nums=L[i+1].text.match(/-?\d{1,5}[.,]\d{1,3}/g)||[];
      if(nums.length===toks.length){ toks.forEach(function(a, k){ rbPut(cur, a, nums[k], Math.min(c, L[i+1].conf)); }); L[i+1]._used=true; } return; }
    var tm=l.text.match(/(?:^|\s)(\d{1,3}[.,]\d{1,3})\s*s\b/);
    if(tm){ if(!cur.v.T) rbPut(cur, "T", tm[1], c); return; }
    if(/TIME|DELAY/.test(cur.t) && !cur.v.T){ var tn=l.text.match(/^(?:time\s*[:=]?\s*)?(\d{1,3}[.,]\d{1,3})$/i); if(tn) rbPut(cur, "T", tn[1], Math.min(c, 0.7)); }
  });
  return {steps:rbDedupe(steps), prog:prog};
}
function rbResult(p, src){ var n=0; p.steps.forEach(function(s){ n+=Object.keys(s.v).length; });
  return {kind:"screen", screen:{id:"robot-qe", title:"Robot · QuickEditor"+(src==="ai"? " (AI reader)" : "")}, rows:[], header:{}, notesList:[], robot:{steps:p.steps, prog:p.prog||""}, found:n, total:Math.max(n,1),
    lines:[{text:p.steps.map(function(s){ return s.n+" "+s.t+" "+Object.keys(s.v).map(function(a){ return RB_AXL[a]+" "+s.v[a].v; }).join(" "); }).join("\n"), conf:0.6}]}; }
function rbReviewModel(results, job){
  var photo=0, cand={}, titles={}, order=[], L=slRuns(job), isNew=!!(state.scanTarget && state.scanTarget.newJob), prev=(!isNew && L.length)? rbEff(job, L.length-1) : {};
  results.forEach(function(res){ if(!res || !res.robot) return; photo++; var doc=res.photo? String(res.photo) : "Photo "+photo;
    res.robot.steps.forEach(function(s){ if(!cand[s.n]){ cand[s.n]={}; order.push(s.n); }
      if(s.t && (!titles[s.n] || (s.tc||0)>titles[s.n].c)) titles[s.n]={t:s.t, c:s.tc||0};
      Object.keys(s.v).forEach(function(a){ var list=cand[s.n][a]||(cand[s.n][a]=[]), x=s.v[a], e=list.filter(function(y){ return y.v===x.v; })[0];
        if(e){ e.c=Math.max(e.c, x.c); if(e.docs.indexOf(doc)<0) e.docs.push(doc); } else list.push({v:x.v, c:x.c, docs:[doc]}); }); }); });
  order.sort(function(a,b){ return parseInt(a,10)-parseInt(b,10); });
  var steps=order.map(function(n){ var p=prev[n], row={n:n, t:(titles[n] && titles[n].t)||(p && p.t)||"", vals:{}, conf:{}, opts:{}, prev:{}, picked:{}, conflict:false, differs:false};
    RB_AX.forEach(function(a){ var list=(cand[n][a]||[]).slice().sort(function(x,y){ return y.c-x.c; }), pv=p && p.v[a];
      if(pv) row.prev[a]={v:pv.v, n:pv.n};
      if(list.length>1 && list[0].c>=0.6) list=list.filter(function(x, k){ return k===0 || x.c>=0.6 || rbDigits(x.v)!==rbDigits(list[0].v); });   // "00" (unsure) vs "0.0" (sure) is one value read twice, not a disagreement
      if(!list.length) return;
      row.vals[a]=list[0].v; row.conf[a]=list[0].c;
      var opts=list.map(function(x){ return {v:x.v, doc:x.docs.join(", ")}; });
      if(list.length>1) row.conflict=true;
      if(pv && rbCompare(pv.v, list[0].v)!=="same"){ row.differs=true; var po=opts.filter(function(o){ return o.v===pv.v; })[0];
        if(po) po.doc+=" · last run"; else opts.push({v:pv.v, doc:"Last logged (Run "+pv.n+")"}); }
      if(opts.length>1) row.opts[a]=opts; });
    var cs=Object.keys(row.conf).map(function(a){ return row.conf[a]; }); row.c=cs.length? Math.min.apply(null, cs) : 0; if(titles[n] && titles[n].c<0.6 && !(p && p.t)) row.c=Math.min(row.c, 0.55);
    row.selected = row.c>=0.6 && !row.conflict && !row.differs;
    return row; });
  return {steps:steps, photos:photo};
}
function rbDigits(v){ return String(v||"").replace(/[^0-9]/g,""); }
function rbReread(src, p1){
  var w=src.naturalWidth||src.width, h=src.naturalHeight||src.height, s=Math.min(2.2, 2400/Math.max(w,h,1)), c=mkCanvas(w*s, h*s), g=c.getContext("2d");
  g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); g.drawImage(src, 0, 0, c.width, c.height);
  return tessWorker().then(function(wk){ return wk.setParameters({tessedit_pageseg_mode:"6", tessedit_char_whitelist:""}).then(function(){ return wk.recognize(c); }); }).then(function(res){
    c.width=c.height=1; var d=res && res.data || {};
    var lines=(d.lines||[]).map(function(l){ return {text:String(l.text||"").trim(), conf:(l.confidence||0)/100}; }).filter(function(l){ return l.text; });
    if(!lines.length && d.text) lines=String(d.text).split(/\n/).filter(function(t){ return t.trim(); }).map(function(t){ return {text:t, conf:(d.confidence||60)/100}; });
    var p2=rbParseLines(lines), by={}; p2.steps.forEach(function(x){ by[x.n]=x; });
    p1.steps.forEach(function(st){ var o=by[st.n]; if(!o) return; delete by[st.n];
      RB_AX.forEach(function(a){ var x=st.v[a], y=o.v[a]; if(!y) return;
        if(!x){ st.v[a]={v:y.v, c:Math.min(y.c, 0.75)}; return; }
        if(x.c<0.6 && y.c>=0.6 && /\./.test(y.v) && rbDigits(y.v)===rbDigits(x.v)) st.v[a]={v:y.v, c:Math.min(y.c, 0.85)}; });
      if(!st.t && o.t) st.t=o.t; });
    Object.keys(by).forEach(function(n){ var o=by[n]; Object.keys(o.v).forEach(function(a){ o.v[a].c=Math.min(o.v[a].c, 0.75); }); p1.steps.push(o); });
    p1.steps=rbDedupe(p1.steps); if(!p1.prog) p1.prog=p2.prog; return p1;
  }).catch(function(e){ console.warn("robot re-read failed", e); return p1; });
}
function rbScreenBox(src, w0, h0){
  try{ var k=Math.min(1, 360/Math.max(w0,h0,1)), cw=Math.max(8,Math.round(w0*k)), ch=Math.max(8,Math.round(h0*k)), q=mkCanvas(cw,ch), g=q.getContext("2d"); g.drawImage(src,0,0,cw,ch);
    var d=g.getImageData(0,0,cw,ch).data, col=new Array(cw).fill(0), row=new Array(ch).fill(0);
    for(var y=0;y<ch;y++) for(var x=0;x<cw;x++){ var i=(y*cw+x)*4, r=d[i], gg=d[i+1], b=d[i+2]; if(b>r+22 && b>gg+30 && b>110){ col[x]++; row[y]++; } }
    var xs=[], ys=[]; for(x=0;x<cw;x++) if(col[x]>ch*0.12) xs.push(x); for(y=0;y<ch;y++) if(row[y]>cw*0.12) ys.push(y);
    if(!xs.length || !ys.length) return {x:0,y:0,w:w0,h:h0};
    var x0=xs[0], x1=xs[xs.length-1], y0=ys[0], y1=ys[ys.length-1]; if((x1-x0)<cw*0.35 || (y1-y0)<ch*0.2) return {x:0,y:0,w:w0,h:h0};
    var m=3, X=Math.max(0,x0-m)/k, Y=Math.max(0,y0-m)/k, X1=Math.min(cw,x1+m)/k, Y1=Math.min(ch,y1+m)/k; q.width=q.height=1; return {x:X,y:Y,w:X1-X,h:Y1-Y,lit:true}; }catch(e){ return {x:0,y:0,w:w0,h:h0}; }
}
function rbBinarize(c){
  var W=c.width, H=c.height, g=c.getContext("2d"), im=g.getImageData(0,0,W,H), d=im.data, gray=new Uint8Array(W*H), i, x, y;
  for(i=0;i<W*H;i++) gray[i]=(d[i*4]*0.3+d[i*4+1]*0.59+d[i*4+2]*0.11)|0;
  var iw=W+1, S=new Float64Array(iw*(H+1));
  for(y=0;y<H;y++){ var row=0; for(x=0;x<W;x++){ row+=gray[y*W+x]; S[(y+1)*iw+x+1]=S[y*iw+x+1]+row; } }
  var r=Math.max(10, Math.round(H/60));
  for(y=0;y<H;y++){ var y0=Math.max(0,y-r), y1=Math.min(H,y+r+1);
    for(x=0;x<W;x++){ var x0=Math.max(0,x-r), x1=Math.min(W,x+r+1), m=(S[y1*iw+x1]-S[y0*iw+x1]-S[y1*iw+x0]+S[y0*iw+x0])/((x1-x0)*(y1-y0)), v=gray[y*W+x]<m*0.87? 0 : 255, o=(y*W+x)*4; d[o]=d[o+1]=d[o+2]=v; } }
  g.putImageData(im,0,0);
}
function rbBadgeCrop(c0, x0, y0, x1, y1){
  x0=Math.max(0,Math.round(x0)); y0=Math.max(0,Math.round(y0)); x1=Math.min(c0.width,Math.round(x1)); y1=Math.min(c0.height,Math.round(y1)); var w=x1-x0, h=y1-y0; if(w<8||h<8) return null;
  var s=Math.max(1, 130/h), k=mkCanvas(w*s+40, h*s+40), g=k.getContext("2d"); g.fillStyle="#808080"; g.fillRect(0,0,k.width,k.height); g.drawImage(c0, x0, y0, w, h, 20, 20, w*s, h*s);
  var im=g.getImageData(0,0,k.width,k.height), d=im.data, hist=new Uint32Array(256), n=k.width*k.height, i, v;
  for(i=0;i<n;i++){ v=(d[i*4]*0.3+d[i*4+1]*0.59+d[i*4+2]*0.11)|0; d[i*4]=v; hist[v]++; }
  var acc=0, lo=0, hi=255; for(v=0;v<256;v++){ acc+=hist[v]; if(acc>=n*0.1){ lo=v; break; } } acc=0; for(v=255;v>=0;v--){ acc+=hist[v]; if(acc>=n*0.06){ hi=v; break; } }
  var th=(lo+hi)/2; for(i=0;i<n;i++){ var o=d[i*4]>th? 0 : 255; d[i*4]=d[i*4+1]=d[i*4+2]=o; d[i*4+3]=255; }   // bright digits -> black on white
  g.putImageData(im,0,0); return k;
}
function rbBadge(wk, c0, t, hh, cy){
  var cuts=[[7.0,0.9,1.9],[6.2,1.1,1.6],[6.6,1.0,1.75],[5.8,1.2,1.5]];
  return wk.setParameters({tessedit_pageseg_mode:"7", tessedit_char_whitelist:"0123456789"}).then(function(){
    return cuts.reduce(function(p, o){ return p.then(function(acc){ var k=rbBadgeCrop(c0, t.x0-o[0]*hh, cy-o[2]*hh, t.x0-o[1]*hh, cy+o[2]*hh); if(!k){ acc.push(""); return acc; }
      return wk.recognize(k).then(function(r){ k.width=k.height=1; acc.push(String((r.data&&r.data.text)||"").replace(/\D/g,"")); return acc; }, function(){ acc.push(""); return acc; }); }); }, Promise.resolve([]));
  }).then(function(rs){ var cnt={}, best=""; rs.forEach(function(x){ if(x.length===2){ cnt[x]=(cnt[x]||0)+1; } }); Object.keys(cnt).forEach(function(k){ if(cnt[k]>=2 && cnt[k]>(cnt[best]||0)) best=k; }); if(Object.keys(cnt).filter(function(k){ return cnt[k]>=2; }).length>1) return ""; return best; });   // two crops must agree on the same two digits
}
function rbPrepBand(c0, x0, y0, x1, y1, mode){
  x0=Math.max(0,Math.round(x0)); y0=Math.max(0,Math.round(y0)); x1=Math.min(c0.width,Math.round(x1)); y1=Math.min(c0.height,Math.round(y1)); var w=x1-x0, h=y1-y0; if(w<20||h<20) return null;
  var s=Math.min(2, 1000/h), k=mkCanvas(w*s, h*s), g=k.getContext("2d"); g.drawImage(c0, x0, y0, w, h, 0, 0, k.width, k.height);
  if(mode==="bw") rbBinarize(k); else { var im=g.getImageData(0,0,k.width,k.height), d=im.data, n=k.width*k.height, hist=new Uint32Array(256), i, v; for(i=0;i<n;i++){ v=(d[i*4]*0.3+d[i*4+1]*0.59+d[i*4+2]*0.11)|0; hist[v]++; d[i*4]=v; }
    var a=0, lo=0, hi=255; for(v=0;v<256;v++){ a+=hist[v]; if(a>=n*0.04){ lo=v; break; } } a=0; for(v=255;v>=0;v--){ a+=hist[v]; if(a>=n*0.04){ hi=v; break; } }
    for(i=0;i<n;i++){ var o=Math.max(0, Math.min(255, (d[i*4]-lo)*255/Math.max(30,hi-lo))); d[i*4]=d[i*4+1]=d[i*4+2]=o; d[i*4+3]=255; } g.putImageData(im,0,0); }
  return k;
}
function rbAxVals(text, isTime){
  var out={}, t=String(text||"").replace(/[|]/g," "), re=/(?:^|[^A-Za-z])([XYZAC])\s*[:;.]?\s*(-?\s?\d{1,5}[.,]\d{1,3})(?!\d)/gi, m;
  while((m=re.exec(t))){ var a=m[1].toUpperCase(), v=m[2].replace(/\s/g,"").replace(",","."); if(out[a]!==undefined && out[a]!==v) out[a]=null; else if(out[a]===undefined) out[a]=v; }
  if(isTime){ var tm=t.match(/(?:^|\s)(\d{1,3}[.,]\d{2})\s*[sS5]?\b/); if(tm) out.T=tm[1].replace(",","."); }
  return out;
}
function rbBandRead(wk, c0, x0, y0, x1, y1, isTime){
  var modes=["gray","bw"];
  return wk.setParameters({tessedit_pageseg_mode:"6", tessedit_char_whitelist:""}).then(function(){
    return modes.reduce(function(p, md){ return p.then(function(acc){ var k=rbPrepBand(c0, x0, y0, x1, y1, md); if(!k){ acc.push({}); return acc; }
      return wk.recognize(k).then(function(r){ k.width=k.height=1; acc.push(rbAxVals((r.data&&r.data.text)||"", isTime)); return acc; }, function(){ acc.push({}); return acc; }); }); }, Promise.resolve([]));
  }).then(function(rs){ var out={}; RB_AX.forEach(function(a){ var u=rs[0][a], v=rs[1][a]; if(u===null || v===null) return;
      if(u && v && u===v) out[a]={v:u, c:0.9}; else if(u && v && rbDigits(u)===rbDigits(v)) out[a]={v:u.indexOf("-")>=0? u : v, c:0.5};
      else if(u && v) out[a]={v:u, c:0.4}; else if(u || v) out[a]={v:u||v, c:0.5}; });
    if(out.T && isTime && !/^\d{1,3}\.\d{2}$/.test(out.T.v)) out.T.c=Math.min(out.T.c, 0.5); return out; });
}
function rbReadGeo(src){
  var w0=src.naturalWidth||src.width, h0=src.naturalHeight||src.height, bx=rbScreenBox(src, w0, h0);
  var lit0=!!bx.lit;
  if(bx.lit){ var fx=bx.x+bx.w*0.125, fy=bx.y+bx.h*0.14, fw=bx.w*0.565, fh=bx.h*0.73; bx={x:fx, y:fy, w:fw, h:fh}; }   // the step list only: no side buttons, picture column, menu or soft keys
  bx.lit0=lit0; var s=Math.min(3.4, 2600/Math.max(bx.w,bx.h,1)), c=mkCanvas(bx.w*s, bx.h*s), g=c.getContext("2d");
  g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); g.drawImage(src, bx.x, bx.y, bx.w, bx.h, 0, 0, c.width, c.height); var c0=mkCanvas(c.width, c.height); c0.getContext('2d').drawImage(c,0,0); if(bx.lit0) rbBinarize(c);
  var wk;
  return tessWorker().then(function(x){ wk=x; return wk.setParameters({tessedit_pageseg_mode:"6", tessedit_char_whitelist:""}); }).then(function(){ return wk.recognize(c); }).then(function(res){
    var d=res.data||{}, lines=(d.lines||[]).filter(function(l){ return l.bbox && String(l.text||"").trim(); }), words=(d.words||[]).filter(function(x){ return x.bbox && String(x.text||"").trim(); });
    var titles=[], foot=c.height;
    lines.forEach(function(l){ if(/ditor for|easy program/i.test(l.text)) foot=Math.min(foot, l.bbox.y0); });
    // a title = a run of 2+ CAPITAL words on one row (descriptions are mixed case, so they never match)
    var cw=words.filter(function(x){ var t=String(x.text).replace(/[^A-Za-z0-9]/g,""); return t.length>=2 && t===t.toUpperCase() && /[A-Z]/.test(t) && (x.confidence||0)>=45 && !/^(ADMIN|PROFILE|WARE|FILE|INIT|VIEW)$/.test(t); }).sort(function(a,b){ return a.bbox.y0-b.bbox.y0; });
    var used={};
    cw.forEach(function(w, i){ if(used[i]) return; var hh=w.bbox.y1-w.bbox.y0, cy=(w.bbox.y0+w.bbox.y1)/2, run=[w]; used[i]=1;
      cw.forEach(function(v, k){ if(used[k]) return; var vy=(v.bbox.y0+v.bbox.y1)/2; if(Math.abs(vy-cy)<0.6*Math.max(hh,v.bbox.y1-v.bbox.y0)) { run.push(v); used[k]=1; } });
      run.sort(function(a,b){ return a.bbox.x0-b.bbox.x0; });
      var seg=[run[0]]; for(var q=1;q<run.length;q++){ if(run[q].bbox.x0-run[q-1].bbox.x1<2.6*hh) seg.push(run[q]); else break; }
      seg=seg.filter(function(x){ return String(x.text).replace(/[^A-Z]/g,"").length>=2; });
      while(seg.length && (seg[seg.length-1].confidence||0)<60 && String(seg[seg.length-1].text).length<4) seg.pop();
      var letters=seg.map(function(x){ return String(x.text).replace(/[^A-Z]/g,""); }).join("");
      if(seg.length<2 || letters.length<8) return;
      var conf=seg.reduce(function(a,x){ return a+(x.confidence||0); },0)/seg.length/100;
      titles.push({text:seg.map(function(x){ return String(x.text).replace(/[^A-Z0-9&\/().,\-]/g,""); }).join(" ").replace(/^(\d{1,3}\s+)/,""), x0:seg[0].bbox.x0, y0:Math.min.apply(null, seg.map(function(x){ return x.bbox.y0; })), y1:Math.max.apply(null, seg.map(function(x){ return x.bbox.y1; })), h:Math.max(10, hh), tc:conf}); });
    titles.sort(function(a,b){ return a.y0-b.y0; });
    var out=[], p=Promise.resolve(), boxes=null;
    titles.forEach(function(t, i){ p=p.then(function(){
      var cy=(t.y0+t.y1)/2, hh=t.h;
      return rbBadge(wk, c0, t, hh, cy).then(function(dg){
        dg=dg.replace(/\D/g,""); var n=(dg.length===2)? dg : ""; if(!n) return;
        var top=t.y0-0.5*hh, bot=(titles[i+1]? titles[i+1].y0-0.6*hh : foot-2);
        var st={n:n, t:t.text.replace(/\s+[A-Z]$/,""), tc:Math.min(0.9, t.tc), v:{}};
        var q=rbBandRead(wk, c0, 0, t.y1, c0.width, bot, /TIME|DELAY/.test(st.t)).then(function(vals){ st.v=vals; });
        return q.then(function(){ if(Object.keys(st.v).length) out.push(st); }); }); }); });
    return p.then(function(){ return wk.setParameters({tessedit_pageseg_mode:"6", tessedit_char_whitelist:""}); }).then(function(){ c.width=c.height=c0.width=c0.height=1;
      var ok=out.filter(function(st, i){ var prev=out[i-1], nx=out[i+1]; return !((prev && parseInt(st.n,10)<=parseInt(prev.n,10)) && (nx && parseInt(st.n,10)>=parseInt(nx.n,10))); });   // steps run top to bottom in number order; an out-of-order number is a misread
      for(var q=ok.length-1;q>0;q--) if(parseInt(ok[q].n,10)<=parseInt(ok[q-1].n,10)){ ok.splice(q,1); }
      return ok; });
  }).catch(function(e){ console.warn("robot geometry read failed", e); return []; });
}
function mkCanvas(w, h){ var c=document.createElement("canvas"); c.width=Math.max(1,Math.round(w)); c.height=Math.max(1,Math.round(h)); return c; }
window.__tessW=function(){ return tessWorker(); };
window.__yzPrep=function(i){ return yzPrep(i); };
// Only the crew log supplies a profile; the practice app continues to use its original reader.
function crewMappedPages(pages,brand){
  var P=window.TJLMoldProfiles, rows=new Map(), conflicts=new Map(), legacy=[], warnings=[];
  pages.forEach(function(p){
    var sc=p.ms.screen, detected=sc && P.brandOf(sc.id);
    if(!detected){ legacy.push(p); return; }
    if(detected!==brand){ warnings.push(p.label+": "+detected+" screen skipped (job uses "+brand+")."); return; }
    var mapped=P.read(sc.id,Object.assign({},p.ms.status||{},p.ms.slots||{}));
    if(!mapped.length){ warnings.push(p.label+": no values matched the "+brand+" sheet."); return; }
    mapped.forEach(function(r){
      r.stitle=sc.title;
      if(!rows.has(r.id)){ rows.set(r.id,r); return; }
      var old=rows.get(r.id), bad=conflicts.get(r.id)||new Set();
      r.vals.forEach(function(v,i){
        if(!bad.has(i) && v && old.vals[i] && old.vals[i]!==v){
          bad.add(i); warnings.push(p.label+": conflicting readings left blank. Check the original and enter the value manually.");
        }
        old.vals[i]=bad.has(i)? "" : (old.vals[i]||v||"");
      });
      conflicts.set(r.id,bad); old.conf=Math.min(old.conf,r.conf);
    });
  });
  return {rows:Array.from(rows.values()).filter(function(r){return r.vals.some(Boolean);}),legacy:legacy,warnings:Array.from(new Set(warnings))};
}
function scanFiles(files, job, prog){
  var pages=[], unknown=[], i=0;
  function next(){
    if(i>=files.length) return Promise.resolve();
    var f=files[i++], label=f.name||("Photo "+i);
    if(prog) prog("Photo "+i+" of "+files.length+": reading…", 0);
    return msScanImage(f, label, function(t, pc){ if(prog && t) prog("Photo "+i+" of "+files.length+": "+t, pc); }).then(function(r){
      if(r && r.ms) pages.push(r); else unknown.push(label);
    }, function(e){ console.warn("scan failed", e); unknown.push(label); }).then(next);
  }
  return next().then(function(){
    var result=job && job.machineType && window.TJLMoldProfiles ? crewMappedPages(pages,job.machineType) : {legacy:pages,rows:[],warnings:[]};
    var M = result.legacy.length? msReviewModel(result.legacy.map(function(p){ return p.ms; }), job) : null;
    if(result.rows.length){
      M=M||{rows:[],kind:"screen"};
      M.rows=M.rows.concat(result.rows);
    }
    return {model:M, unknown:unknown, warnings:result.warnings, pages:pages.map(function(p){ return {label:p.label, kind:p.kind}; })};
  });
}
window.TJLReader = {scan:scanFiles, crewMappedPages:crewMappedPages, tessWorker:tessWorker, ppOcr:ppOcr, ppTessBox:ppTessBox, MS_DEFS:MS_DEFS, MS_P:MS_P, msNormalize:msNormalize, rbNormSteps:rbNormSteps, msRowText:msRowText, RB_AX:RB_AX};
})();
