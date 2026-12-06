/* Tooling Job Log — crew demo: on-phone reader for the Engel teach pendant (Teachbox · QuickEditor step cards).
   Each card has a purple step badge (01, 02 … white digits), a CAPITAL title, and value boxes after "X:", "Y:", "Z:", "A:", "C:"
   (or one time box like "0.50s"). Photos are often sideways, so the reader first finds which way is up.
   Only cards whose step number is actually read are used; a card cut off at the top (no badge) is skipped — never guessed.
   Runs on the phone with the same Tesseract engine as the screen reader. No AI, no key, nothing is uploaded. */
(function(){
"use strict";
var R=window.TJLReader, WORK=2400;
function mk(w, h){ var c=document.createElement("canvas"); c.width=Math.max(1,Math.round(w)); c.height=Math.max(1,Math.round(h)); return c; }
function loadCanvas(file){
  var p=window.createImageBitmap? createImageBitmap(file, {imageOrientation:"from-image"}) : Promise.reject();
  return p.catch(function(){ return new Promise(function(res, rej){ var u=URL.createObjectURL(file), im=new Image(); im.onload=function(){ res(im); }; im.onerror=function(){ rej(new Error("Not a picture")); }; im.src=u; }); })
    .then(function(src){ var w=src.width||src.naturalWidth, h=src.height||src.naturalHeight, s=Math.min(1, WORK/Math.max(w,h)), c=mk(w*s, h*s); c.getContext("2d").drawImage(src, 0, 0, c.width, c.height); if(src.close) src.close(); return c; });
}
function rotate(c, deg){ if(!deg) return c; var r=deg%180? mk(c.height, c.width) : mk(c.width, c.height), g=r.getContext("2d");
  g.translate(r.width/2, r.height/2); g.rotate(deg*Math.PI/180); g.drawImage(c, -c.width/2, -c.height/2); return r; }
function scaled(c, longSide){ var s=Math.min(1, longSide/Math.max(c.width,c.height)), k=mk(c.width*s, c.height*s); k.getContext("2d").drawImage(c, 0, 0, k.width, k.height); return k; }
// grey + contrast stretch + light sharpen: the pendant text is thin dark type on a pale blue screen
function enhance(c){
  var k=mk(c.width, c.height), g=k.getContext("2d"); g.drawImage(c, 0, 0); var im=g.getImageData(0,0,k.width,k.height), d=im.data, n=k.width*k.height, gr=new Float32Array(n), i, hist=new Uint32Array(256);
  for(i=0;i<n;i++){ var v=(d[i*4]*0.3+d[i*4+1]*0.59+d[i*4+2]*0.11); gr[i]=v; hist[v|0]++; }
  var a=0, lo=0, hi=255; for(i=0;i<256;i++){ a+=hist[i]; if(a>=n*0.02){ lo=i; break; } } a=0; for(i=255;i>=0;i--){ a+=hist[i]; if(a>=n*0.02){ hi=i; break; } }
  var W=k.width, out=new Float32Array(n);
  for(i=0;i<n;i++){ var x=i%W, y=(i/W)|0; if(x<1||y<1||x>=W-1||y>=k.height-1){ out[i]=gr[i]; continue; } var bl=(gr[i-1]+gr[i+1]+gr[i-W]+gr[i+W])/4; out[i]=gr[i]+0.8*(gr[i]-bl); }
  for(i=0;i<n;i++){ var o=Math.max(0, Math.min(255, (out[i]-lo)*255/Math.max(40,hi-lo))); d[i*4]=d[i*4+1]=d[i*4+2]=o; d[i*4+3]=255; }
  g.putImageData(im,0,0); return k;
}
function words(wk, c, psm, white){
  return wk.setParameters({tessedit_pageseg_mode:String(psm), tessedit_char_whitelist:white||""}).then(function(){ return wk.recognize(c); }).then(function(r){
    return ((r.data && r.data.words)||[]).filter(function(w){ return w.bbox && String(w.text||"").trim(); }).map(function(w){ var b=w.bbox; return {t:String(w.text).trim(), x0:b.x0, x1:b.x1, y0:b.y0, y1:b.y1, h:Math.max(1,b.y1-b.y0), c:(w.confidence||0)/100}; }); });
}
var KEY=/^(position|file|init|view|quickeditor|parameter|selected|override|home|dry|cycle|mold|parts|time|the|robot|end|main|delay|clear|above|waiting|exit|placing|conveyor|reference|travel|release|takeout|gate)$/i;
function orientScore(ws){ var s=0; ws.forEach(function(w){ var t=w.t.replace(/[^A-Za-z]/g,""); if(w.c>=0.6 && KEY.test(t)) s+=1; else if(w.c>=0.85 && t.length>=4) s+=0.2; }); return s; }
// which way is up: try upright, then sideways both ways, then upside down
function orient(wk, c, prog){
  var tries=[0, 90, 270, 180], best={deg:0, s:-1}, i=0;
  function next(){ if(i>=tries.length) return Promise.resolve(best); var deg=tries[i++]; if(prog) prog("Finding which way is up…", 10+i*6);
    var k=enhance(scaled(rotate(c, deg), 1400));
    return words(wk, k, 11).then(function(ws){ var s=orientScore(ws); k.width=k.height=1; if(s>best.s) best={deg:deg, s:s}; if(s>=8) return best; return next(); }); }
  return next();
}
// card titles: a run of 2+ CAPITAL words on one line (descriptions are mixed case)
var UI=/^(WARE|ADMIN|PROFILE|FILE|INIT|VIEW|MAIN|END|HOME)$/;
function titles(ws, W){
  var cw=ws.filter(function(w){ var t=w.t.replace(/[^A-Za-z0-9]/g,""); return t.length>=2 && /[A-Z]/.test(t) && t===t.toUpperCase() && w.c>=0.4 && !UI.test(t); }).sort(function(a,b){ return a.y0-b.y0; });
  var used={}, out=[];
  cw.forEach(function(w, i){ if(used[i]) return; used[i]=1; var cy=(w.y0+w.y1)/2, run=[w];
    cw.forEach(function(v, k){ if(used[k]) return; if(Math.abs((v.y0+v.y1)/2-cy)<0.6*Math.max(w.h, v.h)){ run.push(v); used[k]=1; } });
    run.sort(function(a,b){ return a.x0-b.x0; });
    var seg=[run[0]]; for(var q=1;q<run.length;q++){ if(run[q].x0-run[q-1].x1<3*w.h) seg.push(run[q]); else break; }
    var letters=seg.map(function(x){ return x.t.replace(/[^A-Z]/g,""); }).join("");
    if(seg.length<2 || letters.length<7 || seg[0].x0>W*0.6) return;
    var h=Math.max.apply(null, seg.map(function(x){ return x.h; })); h=Math.min(h, seg.map(function(x){ return x.h; }).sort(function(a,b){ return a-b; })[Math.floor(seg.length/2)]*1.3);
    out.push({t:seg.map(function(x){ return x.t.replace(/[^A-Z0-9&\/().,\-]/g,""); }).join(" ").trim(), x0:seg[0].x0, y0:Math.min.apply(null, seg.map(function(x){ return x.y0; })), y1:Math.max.apply(null, seg.map(function(x){ return x.y1; })), h:h}); });
  return out.sort(function(a,b){ return a.y0-b.y0; });
}
// the step number: white digits on the dark badge just left of the title
function badgeCrop(c, t, frac){
  var cy=(t.y0+t.y1)/2, h=t.h, x0=Math.max(0, Math.round(t.x0-8.5*h)), x1=Math.max(0, Math.round(t.x0-0.2*h)), y0=Math.max(0, Math.round(cy-2.6*h)), y1=Math.min(c.height, Math.round(cy+2.6*h)), w=x1-x0, hh=y1-y0;
  if(w<8 || hh<8) return null;
  var s=Math.max(1, 120/hh), k=mk(w*s, hh*s), g=k.getContext("2d"); g.imageSmoothingQuality="high"; g.drawImage(c, x0, y0, w, hh, 0, 0, k.width, k.height);
  var im=g.getImageData(0,0,k.width,k.height), d=im.data, n=k.width*k.height, mn=new Uint8Array(n), hist=new Uint32Array(256), i;
  for(i=0;i<n;i++){ mn[i]=Math.min(d[i*4], d[i*4+1], d[i*4+2]); hist[mn[i]]++; }
  var a=0, p99=255; for(i=255;i>=0;i--){ a+=hist[i]; if(a>=n*0.01){ p99=i; break; } }
  var thr=p99*frac; for(i=0;i<n;i++){ var v=mn[i]>thr? 0 : 255; d[i*4]=d[i*4+1]=d[i*4+2]=v; d[i*4+3]=255; }
  g.putImageData(im,0,0); var o=mk(k.width+40, k.height+40), og=o.getContext("2d"); og.fillStyle="#fff"; og.fillRect(0,0,o.width,o.height); og.drawImage(k, 20, 20); return o;
}
function badgeNum(wk, c, t){
  var got=[];
  return [0.78, 0.88].reduce(function(p, fr){ return p.then(function(){ var k=badgeCrop(c, t, fr); if(!k){ got.push(""); return; } return textOf(wk, k, 7, "0123456789").then(function(r){ var d=r.t.replace(/\D/g,""); got.push(d.length===2? d : ""); }); }); }, Promise.resolve())
    .then(function(){ if(got[0] && got[0]===got[1]) return {n:got[0], c:0.92}; if(got[0] && got[1]) return {n:"", c:0}; var one=got[0]||got[1]; return one? {n:one, c:0.55} : {n:"", c:0}; });
}
function cropBin(c, b, pad, thr, invertWhite){
  var x0=Math.max(0,b.x0-pad), y0=Math.max(0,b.y0-pad), x1=Math.min(c.width,b.x1+pad), y1=Math.min(c.height,b.y1+pad), w=x1-x0, h=y1-y0, s=Math.max(1, 90/h);
  var k=mk(w*s, h*s), g=k.getContext("2d"); g.imageSmoothingQuality="high"; g.drawImage(c, x0, y0, w, h, 0, 0, k.width, k.height);
  var im=g.getImageData(0,0,k.width,k.height), d=im.data;
  for(var i=0;i<k.width*k.height;i++){ var r=d[i*4], gg=d[i*4+1], bb=d[i*4+2], v;
    if(invertWhite){ var mn=Math.min(r,gg,bb); v=(mn>thr)? 0 : 255; } else { var l=r*0.3+gg*0.59+bb*0.11; v=l<thr? 0 : 255; }
    d[i*4]=d[i*4+1]=d[i*4+2]=v; d[i*4+3]=255; }
  g.putImageData(im,0,0);
  var o=mk(k.width+40, k.height+40), og=o.getContext("2d"); og.fillStyle="#fff"; og.fillRect(0,0,o.width,o.height); og.drawImage(k, 20, 20); return o;
}
function textOf(wk, k, psm, white){ return words(wk, k, psm, white).then(function(ws){ return {t:ws.map(function(w){ return w.t; }).join(" "), c:ws.length? Math.min.apply(null, ws.map(function(w){ return w.c; })) : 0}; }); }
function cleanNum(t){ return String(t||"").replace(/[Oo]/g,"0").replace(/[lI|]/g,"1").replace(/,/g,".").replace(/[^0-9.\-s]/g,""); }
var POS=/^-?\d{1,5}\.\d$/, TIME=/^\d{1,3}\.\d{2}s?$/;
function valueCheck(wk, c, w, isTime){
  var k=cropBin(c, {x0:w.x0, y0:w.y0, x1:w.x1, y1:w.y1}, Math.round(w.h*0.35), 150, false);
  return textOf(wk, k, 7, "0123456789.-s").then(function(r){ return cleanNum(r.t); });
}
function med(a){ if(!a.length) return 0; var b=a.slice().sort(function(x,y){ return x-y; }); return b[Math.floor(b.length/2)]; }
function numOf(t){ var x=String(t||"").replace(/\s+/g,"").replace(/[Oo]/g,"0").replace(/[lI|]/g,"1").replace(/,/g,"."); var m=x.match(/^(-?\d{1,5}\.\d{1,2})(s)?$/); return m? {v:m[1], s:!!m[2]} : null; }
// glare: a blown-out patch inside a value box can hide digits ("650.0" reads as "50.0")
function glare(c, x0, y0, x1, y1){ x0=Math.max(0,Math.round(x0)); y0=Math.max(0,Math.round(y0)); x1=Math.min(c.width,Math.round(x1)); y1=Math.min(c.height,Math.round(y1)); if(x1-x0<4||y1-y0<4) return 0;
  var d=c.getContext("2d").getImageData(x0,y0,x1-x0,y1-y0).data, n=0, b=0; for(var i=0;i<d.length;i+=4){ n++; if(Math.min(d[i],d[i+1],d[i+2])>=250) b++; } return b/n; }
function otsu(h, n){ var sum=0, i; for(i=0;i<256;i++) sum+=i*h[i]; var sB=0, wB=0, best=0, thr=128; for(i=0;i<256;i++){ wB+=h[i]; if(!wB) continue; var wF=n-wB; if(!wF) break; sB+=i*h[i]; var mB=sB/wB, mF=(sum-sB)/wF, v=wB*wF*(mB-mF)*(mB-mF); if(v>best){ best=v; thr=i; } } return thr; }
// value boxes: light rectangles on the blue card (red channel separates them well)
function findBoxes(c, top, bot, bh){
  var s=20/bh, x0=0, W=c.width, H=Math.max(1,bot-top), k=mk(W*s, H*s), g=k.getContext("2d"); g.imageSmoothingQuality="high"; g.drawImage(c, 0, top, W, H, 0, 0, k.width, k.height);
  var w=k.width, h=k.height, d=g.getImageData(0,0,w,h).data, R=new Uint8Array(w*h), hist=new Array(256).fill(0), i;
  for(i=0;i<w*h;i++) R[i]=d[i*4];
  var B=new Uint8Array(w*h); for(var yy=0;yy<h;yy++) for(var xx=0;xx<w;xx++){ var sm=0, cn=0; for(var dy=-1;dy<=1;dy++) for(var dx=-1;dx<=1;dx++){ var X=xx+dx, Y=yy+dy; if(X>=0&&Y>=0&&X<w&&Y<h){ sm+=R[Y*w+X]; cn++; } } B[yy*w+xx]=sm/cn; hist[B[yy*w+xx]]++; }
  R=B; var md=0, acc=0; for(i=0;i<256;i++){ acc+=hist[i]; if(acc>=w*h/2){ md=i; break; } }
  var out=[];
  [18, 30, 45, 60].forEach(function(off){ var thr=Math.min(240, md+off), m=new Uint8Array(w*h), i;
  for(i=0;i<w*h;i++) m[i]=R[i]>thr? 1:0;
  var seen=new Uint8Array(w*h), st=new Int32Array(w*h);
  for(i=0;i<w*h;i++){ if(!m[i]||seen[i]) continue; var sp=0, n=0, mnx=w, mny=h, mxx=0, mxy=0; st[sp++]=i; seen[i]=1;
    var rl={}, rr={};
    while(sp){ var p=st[--sp], px=p%w, py=(p-px)/w; n++; if(px<mnx) mnx=px; if(px>mxx) mxx=px; if(py<mny) mny=py; if(py>mxy) mxy=py; if(rl[py]===undefined||px<rl[py]) rl[py]=px; if(rr[py]===undefined||px>rr[py]) rr[py]=px;
      var nb=[px>0?p-1:-1, px<w-1?p+1:-1, py>0?p-w:-1, py<h-1?p+w:-1]; for(var q=0;q<4;q++){ var z=nb[q]; if(z>=0 && m[z] && !seen[z]){ seen[z]=1; st[sp++]=z; } } }
    var bw=mxx-mnx+1, bhh=mxy-mny+1, span=0; for(var ry in rl) span+=rr[ry]-rl[ry]+1; var fill=span/(bw*bhh);
    if(bhh>=11 && bhh<=34 && bw/bhh>=1.1 && bw/bhh<=4.2 && fill>=0.7) out.push({x0:mnx/s, y0:top+mny/s, x1:(mxx+1)/s, y1:top+(mxy+1)/s, fill:fill}); }
  });
  var keep=[]; out.sort(function(a,z){ return (z.x1-z.x0)*(z.y1-z.y0)-(a.x1-a.x0)*(a.y1-a.y0); }).forEach(function(b){ if(!keep.some(function(k){ var ix=Math.max(0,Math.min(b.x1,k.x1)-Math.max(b.x0,k.x0)), iy=Math.max(0,Math.min(b.y1,k.y1)-Math.max(b.y0,k.y0)); return ix*iy>0.3*Math.min((b.x1-b.x0)*(b.y1-b.y0),(k.x1-k.x0)*(k.y1-k.y0)); })) keep.push(b); }); out=keep;
  return out;
}
function binBox(c, b, pad, ink){ var x0=Math.max(0,Math.round(b.x0-pad)), y0=Math.max(0,Math.round(b.y0-pad)), x1=Math.min(c.width,Math.round(b.x1+pad)), y1=Math.min(c.height,Math.round(b.y1+pad)), w=Math.max(2,x1-x0), h=Math.max(2,y1-y0), s=Math.max(1, 70/h);
  var k=mk(w*s, h*s), g=k.getContext("2d"); g.imageSmoothingQuality="high"; g.drawImage(c, x0, y0, w, h, 0, 0, k.width, k.height);
  var im=g.getImageData(0,0,k.width,k.height), d=im.data, n=k.width*k.height, L=new Uint8Array(n), hist=new Array(256).fill(0), i;
  for(i=0;i<n;i++){ L[i]=Math.round(d[i*4]*0.3+d[i*4+1]*0.59+d[i*4+2]*0.11); hist[L[i]]++; }
  var thr=otsu(hist, n); if(ink){ var acc=0, md=0; for(i=0;i<256;i++){ acc+=hist[i]; if(acc>=n/2){ md=i; break; } } thr=Math.min(thr, md-40); } for(i=0;i<n;i++){ var v=L[i]<=thr? 0:255; d[i*4]=d[i*4+1]=d[i*4+2]=v; d[i*4+3]=255; } g.putImageData(im,0,0);
  var o=mk(k.width+40, k.height+40), og=o.getContext("2d"); og.fillStyle="#fff"; og.fillRect(0,0,o.width,o.height); og.drawImage(k, 20, 20); return o; }
function meanR(c, b){ var x0=Math.round(b.x0+(b.x1-b.x0)*0.08), y0=Math.round(b.y0+(b.y1-b.y0)*0.15), w=Math.max(1,Math.round((b.x1-b.x0)*0.84)), h=Math.max(1,Math.round((b.y1-b.y0)*0.7));
  var d=c.getContext("2d").getImageData(x0,y0,w,h).data, cols=[0,0,0], cn=[0,0,0], all=[]; for(var i=0;i<w*h;i++){ var x=i%w, t=Math.min(2,Math.floor(3*x/w)); cols[t]+=d[i*4]; cn[t]++; all.push(d[i*4]); }
  all.sort(function(a,b){ return a-b; }); return {bg:all[Math.floor(all.length*0.75)], l:cols[0]/Math.max(1,cn[0]), r:cols[2]/Math.max(1,cn[2])}; }
// axis letters are faint and tiny, so compare the letter's shape with drawn X Y Z A C (several fonts)
var GW=14, GH=18, TPL=null;
function norm(g, w, h, x0, y0, x1, y1){ var o=new Float32Array(GW*GH), d=g.getImageData(0,0,w,h).data;
  for(var j=0;j<GH;j++) for(var i=0;i<GW;i++){ var sx0=x0+(x1-x0)*i/GW, sx1=x0+(x1-x0)*(i+1)/GW, sy0=y0+(y1-y0)*j/GH, sy1=y0+(y1-y0)*(j+1)/GH, n=0, k=0;
    for(var y=Math.floor(sy0);y<Math.max(Math.floor(sy0)+1,Math.ceil(sy1));y++) for(var x=Math.floor(sx0);x<Math.max(Math.floor(sx0)+1,Math.ceil(sx1));x++){ n++; if(d[(y*w+x)*4]<128) k++; } o[j*GW+i]=k/Math.max(1,n); }
  return o; }
function inkBox(g, w, h, xa, xb){ var x0=w, y0=h, x1=-1, y1=-1, d=g.getImageData(0,0,w,h).data; for(var y=0;y<h;y++) for(var x=xa;x<xb;x++) if(d[(y*w+x)*4]<128){ if(x<x0) x0=x; if(x>x1) x1=x; if(y<y0) y0=y; if(y>y1) y1=y; } return x1<0? null : {x0:x0, y0:y0, x1:x1+1, y1:y1+1}; }
function templates(){ if(TPL) return TPL; TPL=[]; ["Courier New","Courier","Liberation Mono","DejaVu Sans Mono","Droid Sans Mono","monospace"].forEach(function(f){ ["","bold "].forEach(function(wt){ "XYZAC".split("").forEach(function(L){
  var c=mk(80,90), g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,80,90); g.fillStyle="#000"; g.font=wt+"64px '"+f+"', monospace"; g.textBaseline="middle"; g.fillText(L, 10, 45);
  var b=inkBox(g, 80, 90, 0, 80); if(b) TPL.push({L:L, v:norm(g, 80, 90, b.x0, b.y0, b.x1, b.y1)}); }); }); }); return TPL; }
function letterOf(lc){ var w=lc.width, h=lc.height, g=lc.getContext("2d"), d=g.getImageData(0,0,w,h).data, cols=[];
  for(var x=0;x<w;x++){ var k=0; for(var y=0;y<h;y++) if(d[(y*w+x)*4]<128) k++; cols.push(k); }
  // first run of ink columns that is tall enough to be a letter (skip specks), stop at a gap
  var x=0, best=null; while(x<w){ while(x<w && cols[x]===0) x++; var a=x; while(x<w && cols[x]>0) x++; if(x>a){ var b=inkBox(g, w, h, a, x); if(b && b.y1-b.y0>h*0.12 && b.y1-b.y0<h*0.6 && b.x1-b.x0>=(b.y1-b.y0)*0.35){ best=b; break; } } }
  if(!best) return null; var bh=best.y1-best.y0, bw=best.x1-best.x0; if(bw>bh*1.4) return null;
  var v=norm(g, w, h, best.x0, best.y0, best.x1, best.y1), sc={};
  templates().forEach(function(t){ var a=0, b=0, c=0; for(var i=0;i<v.length;i++){ a+=v[i]*t.v[i]; b+=v[i]*v[i]; c+=t.v[i]*t.v[i]; } var r=a/Math.sqrt(b*c||1); if(!(sc[t.L]>=r)) sc[t.L]=r; });
  // Z has full bars across the top and bottom; X and Y do not (their middle top is open)
  function band(ya, yb){ var k=0, n=0, xa=best.x0+Math.floor(bw/3), xb=best.x0+Math.ceil(2*bw/3); for(var y=ya;y<yb;y++) for(var x=xa;x<xb;x++){ n++; if(d[(y*w+x)*4]<128) k++; } return k/Math.max(1,n); }
  var bb=Math.max(1,Math.round(bh/6)), tb=band(best.y0, best.y0+bb), bt=band(best.y1-bb, best.y1);
  if(tb>=0.8 && bt>=0.8){ sc.Z=(sc.Z||0)+0.2; sc.X=(sc.X||0)-0.2; sc.Y=(sc.Y||0)-0.2; } else if(tb<=0.66 && bt<=0.66){ sc.Z=(sc.Z||0)-0.2; } if(tb<=0.45 && bt>=0.6){ sc.Y=(sc.Y||0)+0.1; }
  return sc; }
var AXES=["X","Y","Z","A","C"];
// the card lists its axes in X Y Z A C order, so boxes in reading order take letters in that order;
// pick the order that best fits the letter evidence and call a letter sure only when it clearly wins
function assignAxes(bs){ var n=bs.length, m=AXES.length;
  function best(force){ var D=[], P=[], i, j, k;
    for(i=0;i<n;i++){ D.push([]); P.push([]); for(j=0;j<m;j++){ D[i][j]=-1e9; P[i][j]=-1; if(force && force.i===i && force.j===j) continue;
      var e=bs[i].E[AXES[j]]||0; if(i===0) D[i][j]=e; else for(k=0;k<j;k++) if(D[i-1][k]+e>D[i][j]){ D[i][j]=D[i-1][k]+e; P[i][j]=k; } } }
    var bj=-1, bv=-1e9; for(j=0;j<m;j++) if(D[n-1][j]>bv){ bv=D[n-1][j]; bj=j; } var path=[]; for(i=n-1;i>=0;i--){ path[i]=bj; bj=P[i][bj]; } return {v:bv, path:path}; }
  var B=best(null); return B.path.map(function(j, i){ var alt=best({i:i, j:j}); return {L:AXES[j], sure:(B.v-alt.v)>=0.12}; }); }
function axAlias(t){ t=String(t||"").trim().replace(/[:;.,'"]+$/,""); if(t.length>2) return ""; var c=t.charAt(0); return /[Xx×%K]/.test(c)? "X" : /[Yy¥V]/.test(c)? "Y" : /[Zz2]/.test(c)? "Z" : /[AaĀ4À]/.test(c)? "A" : /[Cc(G]/.test(c)? "C" : ""; }
// the pendant's step names come from a small fixed vocabulary; fix one-letter misreads (UAITING→WAITING), flag any word it doesn't know
var VOC="GATE CLEAR POSITION WAITING ABOVE MOLD TAKEOUT EXIT PARTS PART PLACING REFERENCE TRAVEL RELEASE TIME DELAY CONVEYOR INDEX HOME PLACE OPEN CLOSE GRIP VACUUM DROP SAFE WAIT START END CYCLE".split(" ");
function lev(a, b){ var p=[], i, j; for(j=0;j<=b.length;j++) p[j]=j; for(i=1;i<=a.length;i++){ var q=[i]; for(j=1;j<=b.length;j++) q[j]=Math.min(p[j]+1, q[j-1]+1, p[j-1]+(a[i-1]===b[j-1]?0:1)); p=q; } return p[b.length]; }
function fixTitle(t){ var unknown=false, out=String(t).split(/\s+/).map(function(w){ if(/^\d+$/.test(w)) return w; var u=w.toUpperCase(); if(VOC.indexOf(u)>=0) return u;
  var best=null; VOC.forEach(function(v){ if(Math.abs(v.length-u.length)<=1 && u.length>=4 && lev(u, v)===1){ if(best===null) best=v; else if(best!==v) best=false; } }); if(best) return best; unknown=true; return u; }); return {t:out.join(" "), lo:unknown}; }
function readOne(wk, file, prog){
  var c0, up, deg;
  return loadCanvas(file).then(function(c){ c0=c; return orient(wk, c, prog); }).then(function(o){
    if(o.s<3) return {ok:false, why:"not a pendant screen"};
    deg=o.deg; up=rotate(c0, deg); if(prog) prog("Reading the step cards…", 40);
    var keep=window.__ppDetMax; window.__ppDetMax=2048;
    return R.ppOcr(up, function(i, n){ if(prog) prog("Reading the step cards…", 40+Math.round(50*i/Math.max(1,n))); }).then(function(T){ window.__ppDetMax=keep; return T; }, function(e){ window.__ppDetMax=keep; throw e; }).then(function(T){
      T=T.filter(function(t){ return t.t && t.c>=0.3; });
      var W=up.width, mh=med(T.map(function(t){ return t.h; }));
      var foot=up.height, head=0;
      T.forEach(function(t){ if(/quick\s*editor|dry\s*cycle|override|no\s*parameter/i.test(t.t)) foot=Math.min(foot, t.y0); if(/^(file|init|view)$/i.test(t.t.trim())) head=Math.max(head, t.y1); });
      // step badges: a two-digit number, bigger than the text, at the left of a CAPITAL title on the same row
      var steps=[];
      T.forEach(function(t){ var n=String(t.t).replace(/\s/g,"").replace(/[Oo]/g,"0").replace(/[lI|]/g,"1"); if(!/^\d{2}$/.test(n) || t.y0<head-2 || t.y1>foot+2 || t.h<mh*1.15) return;
        var title=T.filter(function(u){ return u!==t && u.x0>t.x1 && u.x0-t.x1<t.h*3 && Math.abs(u.cy-t.cy)<t.h*0.7 && /[A-Z]{3}/.test(u.t) && u.t===u.t.toUpperCase(); }).sort(function(a,b){ return a.x0-b.x0; })[0];
        if(!title) return;
        steps.push({n:n, bh:t.h, nc:Math.min(t.c, 0.97), t:title.t.replace(/\s+/g," ").trim(), top:t.y0, x0:t.x0, v:{}, vc:{}, why:{}}); });
      steps.forEach(function(st){ var f=fixTitle(st.t); st.t=f.t; st.tlo=f.lo; }); steps.sort(function(a,b){ return a.top-b.top; }); steps.forEach(function(st, i){ st.bot=steps[i+1]? steps[i+1].top : foot; });
      var q=Promise.resolve();
      steps.forEach(function(st, si){
        var bh=st.bh, isTime=/TIME|DELAY/.test(st.t), bx=findBoxes(up, st.top+bh*1.2, st.bot, bh);
        var inCard=T.filter(function(u){ return u.cy>st.top && u.cy<st.bot; });
        bx.forEach(function(b){ q=q.then(function(){
          var pp=inCard.filter(function(u){ return u.cx>b.x0 && u.cx<b.x1 && u.cy>b.y0 && u.cy<b.y1; }).sort(function(a,z){ return a.x0-z.x0; });
          var ppt=pp.map(function(u){ return u.t; }).join("").replace(/\s+/g,""), ppc=pp.length? Math.min.apply(null, pp.map(function(u){ return u.c; })) : 0;
          var bH=b.y1-b.y0, lz={x0:b.x0-bH*1.15, y0:b.y0, x1:b.x0-bH*0.2, y1:b.y1};
          var lpp=inCard.filter(function(u){ return u.cx>lz.x0-bh*0.2 && u.cx<b.x0 && u.cy>b.y0 && u.cy<b.y1; }).map(function(u){ return u.t.trim(); }).join(" ");
          b.lw=T.filter(function(u){ return u.x1<b.x0+2 && u.cy>b.y0 && u.cy<b.y1 && /[A-Za-z]{3}/.test(u.t); }).sort(function(a,z){ return z.x1-a.x1; })[0];
          var pre=pp.length? valueCheck(wk, up, {x0:Math.min.apply(null,pp.map(function(u){ return u.x0; })), y0:Math.min.apply(null,pp.map(function(u){ return u.y0; })), x1:Math.max.apply(null,pp.map(function(u){ return u.x1; })), y1:Math.max.apply(null,pp.map(function(u){ return u.y1; })), h:pp[0].h}, false).then(function(t){ b.alt=numOf(t); }) : Promise.resolve();
          return pre.then(function(){ return textOf(wk, binBox(up, b, -Math.max(2,bH*0.08)), 7, "0123456789.-s"); }).then(function(tv){
            var lc=binBox(up, lz, 0, true);
            return textOf(wk, lc, 7, "XYZAC:").then(function(lt){
              var tn=numOf(cleanNum(tv.t)), pn=numOf(ppt); if(tn && pn && tn.v!==pn.v && b.alt) tn=b.alt; else if(!tn && b.alt) tn=b.alt; var L0=(lt.t||"").replace(/[^XYZAC]/g,"").charAt(0), L2=(lpp.match(/^([XYZAC2])\s*[:;.]?$/)||[])[1]; if(L2==="2") L2="Z";
              var sc=letterOf(lc)||{}, E={}; AXES.forEach(function(A){ E[A]=(sc[A]||0)+(L0===A? 0.25:0)+(L2===A? 0.35:0); });
              b.mr=meanR(up, b); b.val=pn? pn.v : tn? tn.v : null; b.vals=[pn&&pn.v, tn&&tn.v]; b.ppc=ppc; b.E=E;
            }); }); }); });
        st.bx=bx; st.isTime=isTime;
      });
      return q.then(function(){ 
        var bgs=[]; steps.forEach(function(st){ st.bx.forEach(function(b){ if(b.val) bgs.push(b.mr.bg); }); }); var mbg=med(bgs);
        steps.forEach(function(st){
          var vb=st.bx.filter(function(b){ return b.val; });
          // reading order: rows top to bottom, then left to right
          vb.sort(function(a,z){ var h=Math.min(a.y1-a.y0, z.y1-z.y0); return Math.abs(a.y0-z.y0)<h*0.5? a.x0-z.x0 : a.y0-z.y0; });
          var time=vb.filter(function(b){ return /^\d{1,3}\.\d{2}$/.test(b.val); }), pos=vb.filter(function(b){ return POS.test(b.val); }), asg=null;
          if(!st.isTime && pos.length && pos.length<=AXES.length) asg=assignAxes(pos);
          vb.forEach(function(b){
            var ax=null, sure=true;
            if(st.isTime){ if(time.length===1 && b===time[0]) ax="T"; }
            else if(asg && pos.indexOf(b)>=0){ var k=asg[pos.indexOf(b)]; ax=k.L; sure=k.sure; }
            var agree=b.vals[0] && b.vals[1] && b.vals[0]===b.vals[1], c=agree? Math.min(0.95, Math.max(b.ppc, 0.8)) : (b.vals[0]&&b.vals[1])? 0.45 : 0.5, why=agree? "" : (b.vals[0]&&b.vals[1])? "two readings differ ("+b.vals[0]+" / "+b.vals[1]+")" : "read once only";
            if(b.mr.bg>mbg+14 || Math.abs(b.mr.l-b.mr.r)>22){ c=Math.min(c, 0.4); why="glare or uneven light on the box"; }
            if(!ax){ if(!st.isTime && b.lw) (st.extras=st.extras||[]).push({name:b.lw.t.trim(), value:b.val, conf:Math.min(c,0.5)}); return; }
            if(!sure){ c=Math.min(c, 0.5); why=why? why+"; axis letter unclear" : "axis letter unclear"; }
            st.v[ax]=b.val; st.vc[ax]=Math.min(c, st.nc); if(why) st.why[ax]=why; });
        });
        up.width=up.height=c0.width=c0.height=1;
        return {ok:true, deg:deg, steps:steps.map(function(s){ return {n:s.n, t:s.t, tlo:s.tlo, nc:s.nc, v:s.v, vc:s.vc, why:s.why, extras:s.extras||[]}; }), titles:steps.length, titleText:steps.map(function(s){ return s.n+" "+s.t; })}; });
    });
  });
}
// several photos: the same step read twice and agreeing is surer; disagreeing is flagged
function merge(results){
  var by={}, order=[];
  results.forEach(function(r){ (r.steps||[]).forEach(function(s){ var m=by[s.n]; if(!m){ m=by[s.n]={n:s.n, t:s.t, tlo:s.tlo, v:{}, vc:{}, why:{}, extras:[], seen:0}; order.push(s.n); } (s.extras||[]).forEach(function(x){ if(!m.extras.some(function(y){ return y.name===x.name; })) m.extras.push(x); }); Object.keys(s.why||{}).forEach(function(a){ m.why[a]=s.why[a]; }); m.seen++; if(m.seen>1) m.tlo=m.tlo && s.tlo; if(!m.t || (s.t && s.t.length>m.t.length)) m.t=s.t;
    Object.keys(s.v).forEach(function(a){ var nv=s.v[a], nc=s.vc[a]||0; if(m.v[a]===undefined){ m.v[a]=nv; m.vc[a]=nc; return; }
      if(m.v[a]===nv){ if(!m.why[a] || nc>=0.6 || m.vc[a]>=0.6){ m.vc[a]=Math.min(0.97, Math.max(m.vc[a], nc)+0.1); if(m.vc[a]>=0.6) delete m.why[a]; } } else { if(nc>m.vc[a]){ m.v[a]=nv; } m.vc[a]=Math.min(0.45, Math.max(m.vc[a], nc)); m.conflict=true; m.why[a]="photos disagree"; } }); }); });
  order.sort(function(a,b){ return parseInt(a,10)-parseInt(b,10); });
  return order.map(function(n){ var m=by[n], cs=Object.keys(m.vc).map(function(a){ return m.vc[a]; }); m.c=cs.length? Math.min.apply(null, cs) : 0; return m; });
}
function scan(files, prog){
  var wk, res=[], unknown=[], i=0;
  return R.tessWorker().then(function(w){ wk=w;
    function next(){ if(i>=files.length) return Promise.resolve(); var f=files[i++], label=f.name||("Photo "+i);
      var pr=function(t, pc){ if(prog) prog("Photo "+i+" of "+files.length+": "+t, pc); };
      return readOne(wk, f, pr).then(function(r){ r.label=label; if(!r.ok || !r.steps.length) unknown.push(label); res.push(r); }, function(e){ console.warn("pendant read failed", e); unknown.push(label); }).then(next); }
    return next();
  }).then(function(){ return wk.setParameters({tessedit_pageseg_mode:"6", tessedit_char_whitelist:""}); }).then(function(){ return {steps:merge(res), per:res, unknown:unknown}; });
}
window.TJLPendant = {scan:scan, readOne:readOne};
})();
