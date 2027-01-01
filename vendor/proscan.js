/* Tooling Job Log — guided scan (v2.9.13). Shared by the main app and the crew demo.
   Pick what you are scanning (paper sheet / TMC screen / Yizumi screen / robot pendant) -> a matching frame and tips ->
   camera shot or gallery pick -> an on-phone check (blurry, glare, screen cropped off or too small) that asks for a retake but
   lets you "Use it anyway" -> the original photo goes to the app's existing reader unchanged.
   Fully offline: plain canvas maths, no library, no AI, no network, no storage. Exposes window.TJLProScan. */
(function(){
"use strict";

/* ---------------- what can be scanned ---------------- */
var TYPES = {
  sheet:  { still:true, label:"Paper sheet", noun:"paper sheet", sub:"Process or operator sheet", icon:"📄", aspect:0.77,
            frame:"Fit the whole page inside the frame, all four corners showing.",
            tips:["Lay the sheet flat on a dark table.","Stand straight over it so the edges look square.","Use room light — no flash, no shadow of your hand.","All four corners inside the frame."] },
  tmc:    { label:"TMC screen", noun:"TMC screen", sub:"Yellow boxes on a dark screen", icon:"🟨", aspect:1.25,
            frame:"Line the yellow screen up with the frame.",
            tips:["Stand straight in front of the screen, not off to one side.","Get close enough that the yellow area fills the frame.","Hold still for a second — the yellow digits blur easily.","Keep the whole yellow area in view, nothing cut off."] },
  yizumi: { label:"Yizumi screen", noun:"Yizumi screen", sub:"Light grey panel, icons along the bottom", icon:"🟩", aspect:1.45,
            frame:"Line the whole grey panel up with the frame.",
            tips:["Stand straight in front of the screen.","Tilt away from the ceiling lights — a white blob means glare.","The whole panel inside the frame, including the bottom icons.","Hold still until the Sharp light turns green."] },
  pendant:{ label:"Robot pendant", noun:"robot pendant", sub:"Step list with the big step numbers", icon:"🤖", aspect:1.25,
            frame:"Keep the blue screen inside the frame with the step card in view.",
            tips:["Keep the step card and its big step number in view.","Stand straight in front of the pendant.","Tilt away from lights so the glass doesn't shine.","One screen per photo — scroll to the next steps and shoot again."] },
  // not in ORDER: only the Job Log's Mold drawings open it (with lockType)
  drawing:{ still:true, label:"Mold drawing", noun:"drawing", sub:"Paper print", icon:"📐", aspect:0,
            frame:"Get the whole sheet in, all four corners showing.",
            tips:["Lay the drawing flat on something darker than the paper.","Stand over it. A little angle is fine, it gets straightened.","Turn the phone sideways for a wide drawing."] }
};
var ORDER = ["sheet","tmc","yizumi","pendant"];

/* ---------------- the quality check (calibrated on real shop photos) ---------------- */
var TH = {
  blurRatio: 0.82,        // share of edge detail left after a 3x3 blur (at 1000px): sharp shop photos 0.64-0.76, blurry 0.89+ (see the tests)
  minGrad: 0.8,           // below this average edge strength there is nothing to judge sharpness on
  glareScreen: { def:0.008, yizumi:0.02 },   // blown-out white blob, as a share of the screen / page… (a Yizumi panel is bright anyway, so it needs a bigger blob)
  glareBlob: { def:0.002, yizumi:0.008 },    // …and as a share of the whole photo
  minAreaFrac: { sheet:0.30, tmc:0.07, yizumi:0.25, pendant:0.22, drawing:0.30 },   // screen box area / photo area
  minWidthPx:  { sheet:1400, tmc:480, yizumi:800, pendant:800, drawing:1400 },      // screen box width in real photo pixels
  minLong: 900,           // a whole picture smaller than this is too small to read well
  cropMargin: 0.012       // object runs off the picture if it touches the edge within this share
};

function sizeOf(src){ return { w: src.videoWidth||src.naturalWidth||src.width, h: src.videoHeight||src.naturalHeight||src.height }; }
function drawTo(src, long){
  var d=sizeOf(src), s=Math.min(1, long/Math.max(d.w, d.h)), w=Math.max(8, Math.round(d.w*s)), h=Math.max(8, Math.round(d.h*s));
  var c=document.createElement("canvas"); c.width=w; c.height=h; var g=c.getContext("2d", {willReadFrequently:true});
  g.imageSmoothingEnabled=true; g.imageSmoothingQuality="high"; g.drawImage(src, 0, 0, w, h); return c;
}
function loadBitmap(blob){
  return new Promise(function(res, rej){
    var u=URL.createObjectURL(blob), im=new Image();
    im.onload=function(){ res({img:im, done:function(){ URL.revokeObjectURL(u); }}); };
    im.onerror=function(){ URL.revokeObjectURL(u); rej(new Error("That file isn’t a picture this phone can open.")); };
    im.src=u; });
}

/* mask of "the thing we want in the frame" for each type */
function maskFor(type, d, n){
  var M=new Uint8Array(n), i, r, g, b, mx, mn, lum;
  if(type==="tmc"){ for(i=0;i<n;i++){ r=d[i*4]; g=d[i*4+1]; b=d[i*4+2]; M[i]=(r>100 && g>75 && r-b>65 && g-b>40)?1:0; } return M; }
  if(type==="pendant"){ for(i=0;i<n;i++){ r=d[i*4]; g=d[i*4+1]; b=d[i*4+2]; M[i]=(b>120 && b-r>22 && b-g>10)?1:0; } return M; }
  // yizumi + sheet: the bright area (panel / paper) against the dark bezel or table (Otsu on brightness, nudged a little low)
  var hist=new Float64Array(256), L=new Uint8Array(n);
  for(i=0;i<n;i++){ lum=(d[i*4]*0.299+d[i*4+1]*0.587+d[i*4+2]*0.114)|0; L[i]=lum; hist[lum]++; }
  var tot=n, sum=0; for(i=0;i<256;i++) sum+=i*hist[i];
  var wB=0, sB=0, best=-1, thr=128;
  for(i=0;i<256;i++){ wB+=hist[i]; if(!wB) continue; var wF=tot-wB; if(!wF) break; sB+=i*hist[i]; var mB=sB/wB, mF=(sum-sB)/wF, v=wB*wF*(mB-mF)*(mB-mF); if(v>best){ best=v; thr=i; } }
  thr=Math.max(60, Math.round(thr*0.9));
  for(i=0;i<n;i++) M[i]=L[i]>thr?1:0;
  return M;
}
/* largest blob of the mask on a coarse grid -> box, share of the photo, and which edges it runs off */
function region(M, w, h){
  var C=8, gw=Math.ceil(w/C), gh=Math.ceil(h/C), G=new Uint8Array(gw*gh), x, y, k;
  for(var gy=0;gy<gh;gy++) for(var gx=0;gx<gw;gx++){ var cnt=0, tot=0;
    for(y=gy*C;y<Math.min(h,gy*C+C);y++) for(x=gx*C;x<Math.min(w,gx*C+C);x++){ cnt+=M[y*w+x]; tot++; }
    G[gy*gw+gx]= cnt>=tot*0.22 ? 1 : 0; }
  // connect cells that are 2 apart (the gaps between lines of text), then take the biggest connected blob
  var D=new Uint8Array(gw*gh); for(y=0;y<gh;y++) for(x=0;x<gw;x++) if(G[y*gw+x]) for(var dy=-1;dy<=1;dy++) for(var dx=-1;dx<=1;dx++){ var yy=y+dy, xx=x+dx; if(yy>=0&&yy<gh&&xx>=0&&xx<gw) D[yy*gw+xx]=1; }
  var lab=new Int32Array(gw*gh), nl=0, bestL=0, bestN=0, st=[];
  for(k=0;k<gw*gh;k++){ if(!D[k]||lab[k]) continue; nl++; var n=0; st.length=0; st.push(k); lab[k]=nl;
    while(st.length){ var q=st.pop(), qy=(q/gw)|0, qx=q-qy*gw; n+=G[q];
      for(var ey=-1;ey<=1;ey++) for(var ex=-1;ex<=1;ex++){ var ny=qy+ey, nx=qx+ex; if(ny<0||ny>=gh||nx<0||nx>=gw) continue; var nk=ny*gw+nx; if(D[nk]&&!lab[nk]){ lab[nk]=nl; st.push(nk); } } }
    if(n>bestN){ bestN=n; bestL=nl; } }
  if(!bestN) return {found:false, share:0};
  var x0=1e9, y0=1e9, x1=-1, y1=-1, cells=0, inb=new Uint8Array(gw*gh);
  for(k=0;k<gw*gh;k++) if(G[k] && lab[k]===bestL){ var ky=(k/gw)|0, kx=k-ky*gw; inb[k]=1; cells++; if(kx<x0) x0=kx; if(kx>x1) x1=kx; if(ky<y0) y0=ky; if(ky>y1) y1=ky; }
  var bw=x1-x0+1, bh=y1-y0+1, edges=[];
  function run(list){ var hit=0; list.forEach(function(kk){ if(inb[kk]) hit++; }); return list.length? hit/list.length : 0; }
  var colL=[], colR=[], rowT=[], rowB=[]; for(y=y0;y<=y1;y++){ colL.push(y*gw); colR.push(y*gw+gw-1); } for(x=x0;x<=x1;x++){ rowT.push(x); rowB.push((gh-1)*gw+x); }
  var edgeCells=Math.max(1, Math.round(TH.cropMargin*w/C));   // how many grid columns count as "at the edge"
  function edgeRun(side){ var best2=0; for(var e=0;e<edgeCells;e++){
      var list=[]; if(side==="L"){ for(y=y0;y<=y1;y++) list.push(y*gw+e); } else if(side==="R"){ for(y=y0;y<=y1;y++) list.push(y*gw+gw-1-e); }
      else if(side==="T"){ for(x=x0;x<=x1;x++) list.push(e*gw+x); } else { for(x=x0;x<=x1;x++) list.push((gh-1-e)*gw+x); }
      best2=Math.max(best2, run(list)); } return best2; }
  var touch={L:edgeRun("L"), R:edgeRun("R"), T:edgeRun("T"), B:edgeRun("B")};
  return { found:true, share:cells/(gw*gh), x0:x0*C/w, y0:y0*C/h, x1:Math.min(1,(x1+1)*C/w), y1:Math.min(1,(y1+1)*C/h),
           wf:Math.min(1,bw*C/w), hf:Math.min(1,bh*C/h), area:Math.min(1,(bw*bh*C*C)/(w*h)), touch:touch, cover:cells/(gw*gh) };
}
/* glare = a blown-out white blob on the screen / sheet */
function glareOf(d, w, h, reg, type){
  var n=w*h, hot=new Uint8Array(n), nh=0, i;
  var thr = type==="tmc" ? 236 : 248;
  for(i=0;i<n;i++){ var mn=Math.min(d[i*4], d[i*4+1], d[i*4+2]); if(mn>=thr){ hot[i]=1; nh++; } }
  // biggest blob of blown-out pixels (flood fill on the coarse picture)
  var lab=new Int32Array(n), best=0, st=[], k;
  for(k=0;k<n;k++){ if(!hot[k]||lab[k]) continue; var cnt=0; st.length=0; st.push(k); lab[k]=1;
    while(st.length){ var q=st.pop(); cnt++; var qy=(q/w)|0, qx=q-qy*w;
      if(qx>0&&hot[q-1]&&!lab[q-1]){ lab[q-1]=1; st.push(q-1); } if(qx<w-1&&hot[q+1]&&!lab[q+1]){ lab[q+1]=1; st.push(q+1); }
      if(qy>0&&hot[q-w]&&!lab[q-w]){ lab[q-w]=1; st.push(q-w); } if(qy<h-1&&hot[q+w]&&!lab[q+w]){ lab[q+w]=1; st.push(q+w); } }
    if(cnt>best) best=cnt; }
  var regArea = reg && reg.found ? reg.area*n : n, med=255;
  if(reg && reg.found){ var hs=new Uint32Array(256), cn=0, x0=Math.floor(reg.x0*w), x1=Math.ceil(reg.x1*w), y0=Math.floor(reg.y0*h), y1=Math.ceil(reg.y1*h);
    for(var yy=y0;yy<y1;yy+=2) for(var xx=x0;xx<x1;xx+=2){ var o=(yy*w+xx)*4; hs[(d[o]*0.299+d[o+1]*0.587+d[o+2]*0.114)|0]++; cn++; }
    var acc=0; for(var v=0;v<256;v++){ acc+=hs[v]; if(acc>=cn*0.5){ med=v; break; } } }
  return { blob: best/n, blobOfScreen: best/Math.max(1, regArea), hotTotal: nh/n, paperMed: med };
}
/* blur = how much edge detail survives a small blur (a sharp photo loses a lot, a blurry one barely changes) */
function blurOf(src){
  var c=drawTo(src, 1000), w=c.width, h=c.height, d=c.getContext("2d").getImageData(0,0,w,h).data, n=w*h, G=new Float32Array(n), i;
  for(i=0;i<n;i++) G[i]=d[i*4]*0.299+d[i*4+1]*0.587+d[i*4+2]*0.114;
  function energy(A){ var e=0; for(var y=1;y<h-1;y++) for(var x=1;x<w-1;x++){ var k=y*w+x; e+=Math.abs(A[k+1]-A[k-1])+Math.abs(A[k+w]-A[k-w]); } return e; }
  var e1=energy(G), B=new Float32Array(n), T=new Float32Array(n), x, y;
  for(y=0;y<h;y++) for(x=1;x<w-1;x++){ var kk=y*w+x; T[kk]=(G[kk-1]+G[kk]+G[kk+1])/3; }
  for(y=1;y<h-1;y++) for(x=0;x<w;x++){ var k2=y*w+x; B[k2]=(T[k2-w]+T[k2]+T[k2+w])/3; }
  var e2=energy(B);
  return { ratio: e1>0? e2/e1 : 1, grad: e1/n, w:w, h:h };   // a sharp photo loses a lot of edge energy to the blur, a blurry one barely changes
}

/* the whole check. src: Blob/File, or a canvas/video/image already in memory. Resolves {ok, reasons[], m{}} */
function analyze(src, type, opts){
  opts=opts||{}; type=TYPES[type]? type : "sheet";
  var loaded = (src instanceof Blob)? loadBitmap(src) : Promise.resolve({img:src, done:function(){}});
  return loaded.then(function(L){
    try{
      var full=sizeOf(L.img), W0=opts.nativeW||full.w, H0=opts.nativeH||full.h;
      var c=drawTo(L.img, opts.fast? 240 : 420), w=c.width, h=c.height, d=c.getContext("2d").getImageData(0,0,w,h).data;
      var M=maskFor(type, d, w*h), reg=region(M, w, h);
      var gl=glareOf(d, w, h, reg, type);
      var bl= opts.fast? blurOf(L.img) : blurOf(L.img);
      var reasons=[], m={ type:type, w:W0, h:H0, region:reg, glare:gl, blur:bl };
      var noun = type==="sheet" || type==="drawing"? "page" : type==="pendant"? "pendant screen" : TYPES[type].noun;
      // 1) blur
      if(bl.grad>TH.minGrad && bl.ratio>TH.blurRatio) reasons.push({id:"blur", text:"Blurry — hold the phone steady, let it focus, then shoot again."});
      // 2) glare: a blown-out white blob. A white sheet of paper can be bright all over, so there it only counts when the page itself is not blown out.
      var glary = gl.blobOfScreen>(TH.glareScreen[type]||TH.glareScreen.def) && gl.blob>(TH.glareBlob[type]||TH.glareBlob.def);
      if(type==="sheet" || type==="drawing") glary = glary && reg.found && gl.paperMed<232;
      if(glary) reasons.push({id:"glare", text:"Glare — there’s a bright patch on the "+(type==="sheet"?"page":"screen")+". Tilt the phone or step to one side so the light doesn’t bounce back."});
      // 3) found / cropped off / too small
      var flat = reg.found && reg.cover>0.97;   // the picture IS the page (a saved scan or screenshot): nothing to crop
      if(!reg.found || reg.share<0.004){ reasons.push({id:"nofind", text:"I can’t find the "+noun+" in this photo. Make sure it’s in the frame."}); }
      else if(!flat){
        var t=reg.touch, sides=[];
        // pendants are photographed close with the step list running past the edges, and a screen's top or bottom edge being clipped doesn't hide any values, so those are not flagged
        var lim = (type==="yizumi")? 0.75 : (type==="tmc")? 0.25 : 0.5;
        if(type!=="pendant"){
          if(t.L>lim) sides.push("left"); if(t.R>lim) sides.push("right");
          if(type!=="yizumi"){ if(t.T>lim) sides.push("top"); if(t.B>lim) sides.push("bottom"); }
        }
        if(sides.length>=3) sides=[];   // runs off three or four sides = the picture IS the page (a saved scan or screenshot with no table showing), nothing to step back from
        if(sides.length) reasons.push({id:"crop", text:"The "+noun+" runs off the "+sides.join(" and ")+" edge of the photo. Step back a little so all of it is in the frame."});
        else if(reg.area<TH.minAreaFrac[type] || reg.wf*W0<TH.minWidthPx[type]) reasons.push({id:"far", text:"The "+noun+" is small in the photo ("+Math.round(reg.area*100)+"% of it). Move closer so it fills the frame."});
      }
      if(Math.max(W0, H0)<TH.minLong) reasons.push({id:"small", text:"This picture is small ("+W0+"×"+H0+"). Small pictures read worse."});
      return { ok:!reasons.length, reasons:reasons, m:m };
    } finally { L.done(); }
  });
}

/* ---------------- the screens ---------------- */
var CSS = [
".tps{position:fixed;inset:0;z-index:300;background:var(--bg,#f4f6f9);color:var(--text,#16202c);font-family:Barlow,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;display:flex;flex-direction:column;-webkit-tap-highlight-color:transparent}",
".tps *{box-sizing:border-box}",
".tps button{font:inherit;cursor:pointer}",
".tps-hd{display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 12px 10px;background:var(--surface,#fff);border-bottom:1px solid var(--border,#d7dde5)}",
".tps-hd h2{margin:0;font-family:'Barlow Condensed',Barlow,sans-serif;font-size:22px;line-height:1.1;font-weight:700;letter-spacing:.01em;flex:1}",
".tps-hd small{display:block;font-family:Barlow,sans-serif;font-size:13px;font-weight:500;color:var(--text-dim,#5a6878);letter-spacing:0}",
".tps-x{width:44px;height:44px;border-radius:12px;border:1px solid var(--border,#d7dde5);background:var(--surface,#fff);color:inherit;font-size:20px;line-height:1}",
".tps-scroll{flex:1;overflow:auto;padding:14px 14px 8px;-webkit-overflow-scrolling:touch}",
".tps-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}",
".tps-tile{position:relative;text-align:left;min-height:104px;padding:12px;border-radius:14px;border:2px solid var(--border,#d7dde5);background:var(--surface,#fff);color:inherit;display:flex;flex-direction:column;gap:4px}",
".tps-tile .ti{font-size:28px;line-height:1}",
".tps-tile b{font-family:'Barlow Condensed',Barlow,sans-serif;font-size:20px;line-height:1.05;font-weight:700}",
".tps-tile span{font-size:13px;color:var(--text-dim,#5a6878);line-height:1.2}",
".tps-tile.on{border-color:var(--primary,#0d3f7a);box-shadow:0 0 0 3px rgba(13,63,122,.18);background:var(--primary-dim,#e9f0f9)}",
".tps-tile.on::after{content:'✓';position:absolute;top:8px;right:10px;color:var(--primary,#0d3f7a);font-weight:800;font-size:18px}",
".tps-tips{margin:12px 0 0;padding:12px 14px;border-radius:14px;background:var(--surface,#fff);border:1px solid var(--border,#d7dde5)}",
".tps-tips b{font-family:'Barlow Condensed',Barlow,sans-serif;font-size:18px}",
".tps-tips ul{margin:6px 0 0;padding-left:20px;font-size:15px;line-height:1.35}",
".tps-tips li{margin:3px 0}",
".tps-ft{padding:10px 14px calc(12px + env(safe-area-inset-bottom,0px));background:var(--surface,#fff);border-top:1px solid var(--border,#d7dde5);display:flex;flex-direction:column;gap:8px}",
".tps-row{display:flex;gap:8px}",
".tps-btn{flex:1;min-height:52px;padding:0 14px;border-radius:14px;border:2px solid var(--border,#d7dde5);background:var(--surface,#fff);color:inherit;font-size:17px;font-weight:700}",
".tps-btn.p{background:var(--primary,#0d3f7a);border-color:var(--primary,#0d3f7a);color:#fff}",
".tps-btn.w{background:var(--warn,#9a6a00);border-color:var(--warn,#9a6a00);color:#fff}",
".tps-btn[disabled]{opacity:.45}",
".tps-note{font-size:13px;color:var(--text-dim,#5a6878);text-align:center;line-height:1.3}",
/* camera */
".tps-cam{background:#000;color:#fff}",
".tps-cam .tps-hd{position:absolute;left:0;right:0;top:0;z-index:3;background:linear-gradient(#000c,#0000);border:0;color:#fff;padding-bottom:22px}",
".tps-cam .tps-x{background:#0007;border-color:#fff4;color:#fff}",
".tps-chip{border:1px solid #fff5;background:#0008;color:#fff;border-radius:999px;padding:8px 14px;font-weight:700;font-size:15px;min-height:44px}",
".tps-stage{position:relative;flex:1;overflow:hidden;background:#000}",
".tps-stage video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}",
".tps-shade{position:absolute;pointer-events:none;border-radius:10px;border:3px solid #fff;box-shadow:0 0 0 2000px rgba(0,0,0,.52);transition:border-color .2s}",
".tps-shade.ok{border-color:#3ddc84}",
".tps-shade i{position:absolute;width:26px;height:26px;border:5px solid #fff;opacity:.95}",
".tps-shade.ok i{border-color:#3ddc84}",
".tps-shade i:nth-child(1){left:-5px;top:-5px;border-right:0;border-bottom:0;border-radius:10px 0 0 0}",
".tps-shade i:nth-child(2){right:-5px;top:-5px;border-left:0;border-bottom:0;border-radius:0 10px 0 0}",
".tps-shade i:nth-child(3){left:-5px;bottom:-5px;border-right:0;border-top:0;border-radius:0 0 0 10px}",
".tps-shade i:nth-child(4){right:-5px;bottom:-5px;border-left:0;border-top:0;border-radius:0 0 10px 0}",
".tps-cue{position:absolute;left:12px;right:12px;text-align:center;color:#fff;font-weight:600;font-size:15px;line-height:1.25;text-shadow:0 1px 3px #000;pointer-events:none}",
".tps-camft{background:#000;padding:10px 14px calc(14px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px}",
".tps-dots{display:flex;gap:8px;justify-content:center}",
".tps-dot{font-size:13px;font-weight:700;padding:5px 11px;border-radius:999px;background:#2a2f36;color:#aab4c0}",
".tps-dot.ok{background:#12351f;color:#7ff0ad}",
".tps-dot.bad{background:#4a3200;color:#ffcf6b}",
".tps-shutrow{display:flex;align-items:center;justify-content:space-between}",
".tps-side{width:92px;display:flex;justify-content:center}",
".tps-side button{background:#1c2128;color:#fff;border:1px solid #fff3;border-radius:14px;min-height:52px;min-width:84px;font-size:14px;font-weight:700;padding:0 8px}",
".tps-shut{width:76px;height:76px;border-radius:50%;border:5px solid #fff;background:#fff;box-shadow:inset 0 0 0 4px #000}",
".tps-shut:active{transform:scale(.94)}",
".tps-msg{padding:24px 18px;text-align:center;color:#fff;font-size:16px;line-height:1.4;position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}",
/* review */
".tps-view{position:relative;border-radius:14px;overflow:hidden;background:#111;display:flex;align-items:center;justify-content:center;height:min(46vh,420px)}",
".tps-view img{max-width:100%;max-height:100%;object-fit:contain}",
".tps-verdict{margin-top:12px;border-radius:14px;padding:12px 14px;font-size:16px;line-height:1.35}",
".tps-verdict.ok{background:var(--good-dim,#e6f5ec);border:1px solid var(--good,#1f8a4d);color:var(--text,#16202c)}",
".tps-verdict.bad{background:var(--warn-dim,#fff4d6);border:1px solid var(--warn,#9a6a00);color:var(--text,#16202c)}",
".tps-verdict.wait{background:var(--surface,#fff);border:1px solid var(--border,#d7dde5);color:var(--text-dim,#5a6878)}",
".tps-verdict b{display:block;font-family:'Barlow Condensed',Barlow,sans-serif;font-size:20px;margin-bottom:2px}",
".tps-verdict ul{margin:4px 0 0;padding-left:20px}",
".tps-strip{display:flex;gap:8px;margin-top:10px;overflow-x:auto;padding-bottom:4px}",
".tps-th{position:relative;flex:0 0 auto;width:64px;height:64px;border-radius:10px;overflow:hidden;border:3px solid transparent;background:#111;padding:0}",
".tps-th img{width:100%;height:100%;object-fit:cover}",
".tps-th.cur{border-color:var(--primary,#0d3f7a)}",
".tps-th s{position:absolute;right:2px;bottom:2px;width:20px;height:20px;border-radius:50%;text-decoration:none;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;background:#9a6a00;color:#fff}",
".tps-th s.ok{background:#1f8a4d}",
".tps-th s.wait{background:#667}",
""
].join("\n");

function el(tag, cls, html){ var e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; }
function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
function stamp(){ var d=new Date(), p=function(n){ return (n<10?"0":"")+n; }; return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+"-"+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds()); }

var open_=null;
function open(opts){
  opts=opts||{}; if(open_) open_.close(true);
  if(!document.getElementById("tps-css")){ var st=el("style"); st.id="tps-css"; st.textContent=CSS; document.head.appendChild(st); }
  var S={ type: TYPES[opts.defaultType]? opts.defaultType : "sheet", items:[], cur:0, mode:"", stream:null, timer:0, live:{}, seq:0 };
  var root=el("div","tps"); root.setAttribute("role","dialog"); root.setAttribute("aria-label","Guided scan"); document.body.appendChild(root);
  var prevOverflow=document.body.style.overflow; document.body.style.overflow="hidden";

  function stopCam(){ S.camTok=null; if(S.timer){ clearInterval(S.timer); S.timer=0; } if(S.stream){ try{ S.stream.getTracks().forEach(function(t){ t.stop(); }); }catch(e){} S.stream=null; } if(S.video){ S.video.pause(); S.video.srcObject=null; S.video=null; } if(S.layout){ window.removeEventListener("resize",S.layout); S.layout=null; } }
  function close(silent){ stopCam(); S.items.forEach(function(it){ if(it.url) URL.revokeObjectURL(it.url); }); document.removeEventListener("visibilitychange", onVis);
    if(root.parentNode) root.parentNode.removeChild(root); document.body.style.overflow=prevOverflow; open_=null; if(!silent && opts.onCancel) opts.onCancel(); }
  function onVis(){ if(document.hidden && S.mode==="cam"){ stopCam(); S.mode="camPaused"; } else if(!document.hidden && S.mode==="camPaused"){ showCam(); } }
  document.addEventListener("visibilitychange", onVis);
  open_={close:close};

  /* ---- adding photos (camera shot or gallery pick) ---- */
  function add(file, source){
    var it={ file:file, url:URL.createObjectURL(file), source:source, status:"wait", res:null, id:++S.seq };
    S.items.push(it); check(it); return it;
  }
  function check(it){
    it.status="wait"; it.res=null; var type=S.type;
    analyze(it.file, type).then(function(res){ if(it.dead || type!==S.type) return; it.res=res; it.status= it.forced? "used" : (res.ok? "ok":"warn"); settle(); refresh(); },
      function(e){ if(it.dead || type!==S.type) return; it.res={ok:false, reasons:[{id:"err", text:(e&&e.message)||"Couldn’t check this photo."}]}; it.status= it.forced? "used":"warn"; settle(); refresh(); });
  }
  function settle(){ if(S.items.some(function(o){ return o.status==="wait"; })) return; if(S.focusWarn){ S.focusWarn=false; var w=firstWarn(); if(w>=0) S.cur=w; } }
  function recheckAll(){ S.items.forEach(function(it){ check(it); }); }
  function firstWarn(){ for(var i=0;i<S.items.length;i++) if(S.items[i].status==="warn") return i; return -1; }
  function pickFiles(){
    var inp=el("input"); inp.type="file"; inp.accept="image/*"; inp.multiple=true; inp.style.display="none"; document.body.appendChild(inp);
    inp.addEventListener("change", function(){ var L=Array.prototype.slice.call(inp.files||[]); inp.remove(); if(!L.length) return; stopCam(); if(opts.singleCapture){ close(true); if(opts.onDone) opts.onDone(L,S.type); return; } S.focusWarn=true; L.forEach(function(f){ add(f, "gallery"); }); S.mode="review"; S.cur=S.items.length-L.length; showReview(); });
    inp.addEventListener("cancel", function(){ inp.remove(); });
    inp.click();
  }
  function finish(){
    var files=S.items.map(function(it){ return it.file; }), type=S.type;
    if(!files.length) return; close(true); if(opts.onDone) opts.onDone(files, type);
  }

  /* ---- screen 1: what are you scanning ---- */
  function showType(){
    stopCam(); S.mode="type";
    var T=TYPES[S.type], n=S.items.length;
    root.className="tps"; root.innerHTML="";
    var hd=el("div","tps-hd"); var x=el("button","tps-x","✕"); x.setAttribute("aria-label","Close"); x.onclick=function(){ close(); };
    var h=el("h2", null, "What are you scanning?<small>"+esc(opts.context||"Pick one so the frame, tips and photo check fit it.")+"</small>");
    hd.appendChild(x); hd.appendChild(h); root.appendChild(hd);
    var sc=el("div","tps-scroll"), grid=el("div","tps-grid");
    ORDER.forEach(function(k){ var t=TYPES[k], b=el("button","tps-tile"+(k===S.type?" on":""), '<div class="ti">'+t.icon+'</div><b>'+esc(t.label)+'</b><span>'+esc(t.sub)+'</span>');
      b.setAttribute("data-type", k); b.setAttribute("aria-pressed", k===S.type?"true":"false");
      b.onclick=function(){ var changed=S.type!==k; S.type=k; if(changed && S.items.length) recheckAll(); showType(); }; grid.appendChild(b); });
    sc.appendChild(grid);
    sc.appendChild(el("div","tps-tips","<b>For a good "+esc(T.noun)+" photo</b><ul>"+T.tips.map(function(t){ return "<li>"+esc(t)+"</li>"; }).join("")+"</ul>"));
    root.appendChild(sc);
    var ft=el("div","tps-ft"), row=el("div","tps-row");
    var cam=el("button","tps-btn p","📷 Open camera"), gal=el("button","tps-btn","🖼️ Pick from gallery");
    cam.setAttribute("data-go","cam"); gal.setAttribute("data-go","gallery");
    cam.onclick=function(){ showCam(); }; gal.onclick=pickFiles; row.appendChild(cam); row.appendChild(gal); ft.appendChild(row);
    if(n){ var rv=el("button","tps-btn","Review "+n+" photo"+(n>1?"s":"")+" you already added"); rv.onclick=function(){ S.mode="review"; showReview(); }; ft.appendChild(rv); }
    ft.appendChild(el("div","tps-note","The photo is checked on this phone only. Nothing is sent anywhere."));
    root.appendChild(ft);
  }

  /* ---- screen 2: camera with the frame ---- */
  function showCam(){
    stopCam();
    if(document.hidden){ S.mode="camPaused"; return; }
    S.mode="cam"; var T=TYPES[S.type];
    root.className="tps tps-cam"; root.innerHTML="";
    var hd=el("div","tps-hd"); var x=el("button","tps-x","✕"); x.setAttribute("aria-label","Back");
    x.onclick=function(){ if(opts.singleCapture){ close(); return; } if(S.items.length){ S.mode="review"; showReview(); } else showType(); };
    var chip=el("button","tps-chip", esc(T.icon+" "+T.label)+(opts.lockType? "" : " ▾")); if(!opts.lockType){ chip.setAttribute("aria-label","Change what you are scanning"); chip.onclick=showType; }
    hd.appendChild(x); hd.appendChild(el("div",null,"")).style.flex="1"; hd.appendChild(chip); root.appendChild(hd);
    var stage=el("div","tps-stage"); var vid=el("video"); vid.setAttribute("playsinline",""); vid.muted=true; vid.autoplay=true; stage.appendChild(vid);
    var shade=el("div","tps-shade","<i></i><i></i><i></i><i></i>"); shade.style.display="none"; stage.appendChild(shade);
    var cue=el("div","tps-cue", esc(T.frame)); stage.appendChild(cue);
    root.appendChild(stage);
    var ft=el("div","tps-camft"), dots=el("div","tps-dots");
    var dSharp=el("span","tps-dot","Sharp"), dGlare=el("span","tps-dot","No glare"), dFill=el("span","tps-dot","Fills frame");
    dots.appendChild(dSharp); dots.appendChild(dGlare); dots.appendChild(dFill); ft.appendChild(dots);
    var sr=el("div","tps-shutrow"), left=el("div","tps-side"), right=el("div","tps-side");
    var gal=el("button",null,"🖼️ Gallery"); gal.onclick=pickFiles; left.appendChild(gal);
    var shut=el("button","tps-shut"); shut.setAttribute("aria-label","Take photo"); shut.setAttribute("data-go","shutter"); shut.disabled=true;
    var status=el("div","tps-note","Starting camera…"); status.setAttribute("role","status"); status.style.color="#ddd";
    if(S.items.length){ var dn=el("button",null,"Done ("+S.items.length+")"); dn.onclick=function(){ S.mode="review"; showReview(); }; right.appendChild(dn); }
    sr.appendChild(left); sr.appendChild(shut); sr.appendChild(right); ft.appendChild(sr); ft.appendChild(status); root.appendChild(ft);

    function fail(msg){
      stopCam(); status.textContent=""; vid.style.display="none"; shade.style.display="none"; cue.style.display="none"; dots.style.display="none"; shut.disabled=true; shut.style.opacity=".35";
      var m=el("div","tps-msg","<div style=\"font-size:34px\">📷</div><div>"+esc(msg)+"</div>"); var g=el("button","tps-btn","🖼️ Pick from gallery"); g.style.flex="none"; g.style.minWidth="240px"; g.style.background="#1c2128"; g.style.color="#fff"; g.onclick=pickFiles; m.appendChild(g); stage.appendChild(m); }
    if(!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)){ fail("This browser can’t show a live camera here."); return; }
    var mine=++S.seq; S.camTok=mine;
    navigator.mediaDevices.getUserMedia({ video:{ facingMode:{ideal:"environment"}, width:{ideal:2560,max:2560}, height:{ideal:1920,max:2560} }, audio:false }).then(function(stream){
      if(S.camTok!==mine || S.mode!=="cam"){ stream.getTracks().forEach(function(t){ t.stop(); }); return; }
      S.stream=stream; S.video=vid; S.layout=layout; vid.srcObject=stream; var pl=vid.play(); if(pl&&pl.catch) pl.catch(function(){});
      function ready(){ if(S.camTok===mine && S.mode==="cam" && vid.videoWidth && vid.readyState>=2){ shut.disabled=false; status.textContent="Tap the white button to take the photo."; } }
      vid.addEventListener("loadeddata", ready); vid.addEventListener("playing", ready); ready();
      vid.addEventListener("loadedmetadata", layout); vid.addEventListener("resize", layout); window.addEventListener("resize", layout);
      S.timer=setInterval(tick, 500); layout();
    }, function(e){ if(S.camTok!==mine || S.mode!=="cam") return; fail(e && /denied|permission|notallowed/i.test(e.name+" "+e.message)? "Camera access is blocked for this page. Allow the camera for this site in Chrome’s site settings, or use the phone’s camera app." : "Couldn’t start the camera ("+((e&&e.name)||"error")+"). You can use the phone’s camera app instead."); });

    function layout(){
      if(!vid.videoWidth){ return; }
      var sw=stage.clientWidth, sh=stage.clientHeight, vw=vid.videoWidth, vh=vid.videoHeight, sc=Math.min(sw/vw, sh/vh), dw=vw*sc, dh=vh*sc, ox=(sw-dw)/2, oy=(sh-dh)/2;
      var fw=dw*0.92, fh=T.aspect? fw/T.aspect : dh*0.92; if(T.aspect && fh>dh*0.86){ fh=dh*0.86; fw=fh*T.aspect; }
      shade.style.display="block"; shade.style.width=fw+"px"; shade.style.height=fh+"px"; shade.style.left=(ox+(dw-fw)/2)+"px"; shade.style.top=(oy+(dh-fh)/2)+"px";
      cue.style.top=Math.max(64, oy+(dh-fh)/2-46)+"px"; cue.style.maxWidth="none";
      var topCue=oy+(dh-fh)/2; if(topCue<110) cue.style.top="auto", cue.style.bottom="8px";
    }
    var smooth={sharp:[], glare:[], fill:[]}, busy=false;
    function vote(a, v){ a.push(v); if(a.length>3) a.shift(); var s=a.reduce(function(x,y){ return x+(y?1:0); },0); return s>=2; }
    function setDot(e, label, ok){ e.className="tps-dot "+(ok?"ok":"bad"); e.textContent=(ok?"✓ ":"⚠ ")+label; }
    function tick(){
      if(busy || !vid.videoWidth || vid.readyState<2 || S.mode!=="cam") return; busy=true;
      analyze(vid, S.type, {fast:true, nativeW:vid.videoWidth, nativeH:vid.videoHeight}).then(function(r){
        var ids=r.reasons.map(function(x){ return x.id; });
        var sharp=vote(smooth.sharp, ids.indexOf("blur")<0), glareOk=vote(smooth.glare, ids.indexOf("glare")<0);
        var fillOk=vote(smooth.fill, !(ids.indexOf("far")>=0 || ids.indexOf("crop")>=0 || ids.indexOf("nofind")>=0));
        setDot(dSharp, "Sharp", sharp); setDot(dGlare, "No glare", glareOk); setDot(dFill, "Fills frame", fillOk);
        shade.className="tps-shade"+(sharp&&glareOk&&fillOk? " ok":""); busy=false;
      }, function(){ busy=false; });
    }
    shut.onclick=function(){
      if(!S.stream || vid.readyState<2 || !vid.videoWidth || !vid.videoHeight) return;
      shut.disabled=true;
      status.textContent="Capturing photo…";
      // Snapshot before releasing the camera. A visibility change must not discard a frame already taken.
      var c;
      try{ c=drawTo(vid,2560); }catch(e){ shut.disabled=false; status.textContent="No photo captured. Tap the white button to try again."; return; }
      S.mode="encoding"; var capture=++S.seq, track=S.stream.getVideoTracks()[0], wantStill=T.still && window.ImageCapture && track && track.readyState==="live"; S.encodeTok=capture;
      if(S.timer){ clearInterval(S.timer); S.timer=0; }
      if(!wantStill) stopCam();
      var timeout=setTimeout(function(){ complete(null); }, wantStill? 14000 : 6000);
      // Paper: a real photo from the camera has far more detail than a frame of the live picture. Any trouble -> the frame is used.
      function still(){
        var cap=new window.ImageCapture(track), frame=c.width*c.height;
        return Promise.race([new Promise(function(_, rej){ setTimeout(function(){ rej(new Error("slow")); }, 7000); }), Promise.resolve().then(function(){ return cap.getPhotoCapabilities(); }).catch(function(){ return {}; }).then(function(k){
          var o={}, w=k.imageWidth, h=k.imageHeight; if((k.fillLightMode||[]).indexOf("off")>=0) o.fillLightMode="off";
          if(w && h && w.max>0 && h.max>0){ var r=Math.min(1, 4096/Math.max(w.max, h.max)); o.imageWidth=Math.round(w.max*r); o.imageHeight=Math.round(h.max*r); }
          return cap.takePhoto(o).catch(function(){ return cap.takePhoto(); }); })])
        .then(function(b){ return loadBitmap(b).then(function(x){ var px=x.img.naturalWidth*x.img.naturalHeight; x.done(); if(px<frame*1.1) throw new Error("small"); return b; }); });
      }
      function complete(blob){
        clearTimeout(timeout);
        if(S.encodeTok!==capture || S.mode!=="encoding" || !root.isConnected) return;
        S.encodeTok=null;
        c.width=c.height=0;
        if(!blob || !blob.size){
          status.textContent="No photo captured.";
          var retry=el("button","tps-btn p","Try camera again");
          retry.onclick=showCam; ft.appendChild(retry); return;
        }
        var f=new File([blob], "scan-"+S.type+"-"+stamp()+"-"+(S.items.length+1)+".jpg", {type:"image/jpeg"});
        if(opts.singleCapture){ close(true); if(opts.onDone) opts.onDone([f],S.type); return; }
        S.focusWarn=true; add(f, "camera"); S.mode="review"; S.cur=S.items.length-1; showReview();
      }
      function useFrame(){ stopCam(); try{ c.toBlob(complete, "image/jpeg", 0.95); }catch(e){ complete(null); } }
      if(wantStill){ status.textContent="Hold still…"; still().then(function(b){ stopCam(); complete(b); }, useFrame); } else useFrame();
    };
  }

  /* ---- screen 3: review + the quality verdict ---- */
  function showReview(){
    stopCam(); S.mode="review"; var T=TYPES[S.type];
    if(!S.items.length){ showType(); return; }
    if(S.cur>=S.items.length) S.cur=S.items.length-1; if(S.cur<0) S.cur=0;
    root.className="tps"; root.innerHTML="";
    var hd=el("div","tps-hd"), x=el("button","tps-x","‹"); x.setAttribute("aria-label","Back to what I’m scanning"); x.style.fontSize="28px"; x.onclick=showType;
    x.textContent="‹"; hd.appendChild(x); hd.appendChild(el("h2",null,"Check the photo<small>"+esc(T.icon+" "+T.label)+" · "+S.items.length+" photo"+(S.items.length>1?"s":"")+"</small>"));
    var cl=el("button","tps-x","✕"); cl.setAttribute("aria-label","Close"); cl.onclick=function(){ close(); }; hd.appendChild(cl); root.appendChild(hd);
    var sc=el("div","tps-scroll"), it=S.items[S.cur];
    var vw=el("div","tps-view"); var im=el("img"); im.src=it.url; im.alt="Photo "+(S.cur+1); vw.appendChild(im); sc.appendChild(vw);
    var vd=el("div","tps-verdict"); sc.appendChild(vd); vd.id="tpsVerdict";
    if(S.items.length>1){ var strip=el("div","tps-strip"); S.items.forEach(function(o, i){ var b=el("button","tps-th"+(i===S.cur?" cur":"")); var ii=el("img"); ii.src=o.url; ii.alt=""; b.appendChild(ii);
        var badge=el("s", o.status==="warn"?"": (o.status==="wait"?"wait":"ok"), o.status==="warn"?"!":(o.status==="wait"?"…":"✓")); b.appendChild(badge); b.setAttribute("aria-label","Photo "+(i+1)); b.onclick=function(){ S.cur=i; showReview(); }; strip.appendChild(b); }); sc.appendChild(strip); }
    root.appendChild(sc);
    var ft=el("div","tps-ft"); ft.id="tpsFt"; root.appendChild(ft);
    fill();
    function fill(){
      var it2=S.items[S.cur]; if(!it2) return; var st=it2.status, pending=S.items.some(function(o){ return o.status==="wait"; }), warnAt=firstWarn();
      if(st==="wait"){ vd.className="tps-verdict wait"; vd.innerHTML="<b>Checking the photo…</b>Looking for blur, glare and whether the "+esc(T.noun)+" fills the picture."; }
      else if(st==="ok"){ vd.className="tps-verdict ok"; vd.innerHTML="<b>✓ Looks good</b>Sharp, no glare, and the "+esc(T.noun)+" is in the frame."; }
      else if(st==="used"){ vd.className="tps-verdict ok"; vd.innerHTML="<b>Using it anyway</b>"+(it2.res&&it2.res.reasons.length? "Heads up: "+esc(it2.res.reasons.map(function(r){ return r.text.split(" — ")[0].split(".")[0]; }).join("; "))+". The reading may need checking." : "OK."); }
      else { vd.className="tps-verdict bad"; vd.innerHTML="<b>⚠ Retake this one?</b><ul>"+(it2.res? it2.res.reasons : []).map(function(r){ return "<li>"+esc(r.text)+"</li>"; }).join("")+"</ul>"; }
      ft.innerHTML="";
      var row=el("div","tps-row");
      if(st==="warn"){
        var rt=el("button","tps-btn p", it2.source==="gallery"? "Pick a different photo" : "📷 Retake"); rt.setAttribute("data-go","retake");
        rt.onclick=function(){ it2.dead=true; URL.revokeObjectURL(it2.url); S.items.splice(S.cur,1); if(it2.source==="gallery"){ if(S.items.length){ S.cur=Math.max(0,S.cur-1); showReview(); } pickFiles(); if(!S.items.length) showType(); } else { showCam(); } };
        var ua=el("button","tps-btn","Use it anyway"); ua.setAttribute("data-go","anyway");
        ua.onclick=function(){ it2.forced=true; it2.status="used"; var nw=firstWarn(); if(nw>=0) S.cur=nw; showReview(); };
        row.appendChild(rt); row.appendChild(ua); ft.appendChild(row);
        ft.appendChild(el("div","tps-note","“Use it anyway” sends this photo to the reader as it is."));
      } else {
        var go=el("button","tps-btn p",S.items.length>1? "Read "+S.items.length+" photos →" : "Use photo and scan →"); go.setAttribute("data-go","read");
        go.disabled = pending || warnAt>=0; go.onclick=finish; ft.appendChild(go);
        if(warnAt>=0){ var nx=el("button","tps-btn w","Fix photo "+(warnAt+1)+" first"); nx.onclick=function(){ S.cur=warnAt; showReview(); }; ft.insertBefore(nx, go); }
        var row2=el("div","tps-row"), more=el("button","tps-btn", it2.source==="gallery"? "🖼️ Add more" : "📷 Add another photo"); more.setAttribute("data-go","more");
        more.onclick=function(){ if(it2.source==="gallery") pickFiles(); else showCam(); }; row2.appendChild(more);
        var rm=el("button","tps-btn","Remove this one"); rm.onclick=function(){ it2.dead=true; URL.revokeObjectURL(it2.url); S.items.splice(S.cur,1); if(!S.items.length) showType(); else { S.cur=Math.max(0,S.cur-1); showReview(); } };
        if(S.items.length>1) row2.appendChild(rm); ft.appendChild(row2);
      }
    }
    S.refresh=function(){ if(S.mode==="review") showReview(); };
  }
  function refresh(){ if(S.mode==="review") showReview(); }

  if(opts.startCamera) showCam(); else showType();
  return { close:close, setType:function(t){ if(TYPES[t]){ S.type=t; showType(); } } };
}

window.TJLProScan = { open:open, analyze:analyze, TYPES:TYPES, ORDER:ORDER, thresholds:TH, version:"2.24.0" };
})();
