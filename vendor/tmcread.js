/* TMC 250E press-screen reader (v2.25.0). Runs on the phone, no internet, no account.
   1. The screen's digits are amber; reflections, the cover and the frame are white → amber light alone finds the screen.
   2. The photo is laid over a stored map of each of the six screens until boxes and headings line up (tilt, distance and cut-off edges included).
   3. Every TMC screen is 80 letters wide and 25 lines high, so each number has one fixed address (row, column).
   4. Two separately trained small networks read each digit. Both must agree, or the number is flagged for a look. */
(function(root){
"use strict";
var CW=16, CH=32, W=1280, HH=800, MW=640, MH=400;
function F32(n){ return new Float32Array(n); }
/* ---------- picture helpers ---------- */
function gauss(a, w, h, s){
  if(s<0.3) return a.slice(); var r=Math.ceil(s*3), k=F32(r+1), t=0, i, x, y, j; for(i=0;i<=r;i++){ k[i]=Math.exp(-i*i/(2*s*s)); t+=i? 2*k[i] : k[i]; } for(i=0;i<=r;i++) k[i]/=t;
  var b=F32(w*h), o=F32(w*h), line=F32(Math.max(w,h)+2*r), n, v;
  for(y=0;y<h;y++){ n=y*w; for(x=-r;x<w+r;x++) line[x+r]=a[n+(x<0? 0 : x>=w? w-1 : x)]; for(x=0;x<w;x++){ v=line[x+r]*k[0]; for(i=1;i<=r;i++) v+=(line[x+r-i]+line[x+r+i])*k[i]; b[n+x]=v; } }
  for(y=0;y<h;y++){ n=y*w; for(x=0;x<w;x++) o[n+x]=b[n+x]*k[0]; for(i=1;i<=r;i++){ var u=Math.max(0,y-i)*w, d=Math.min(h-1,y+i)*w, ki=k[i]; for(x=0;x<w;x++) o[n+x]+=(b[u+x]+b[d+x])*ki; } }
  return o; }
function erode(a, w, h, r){ var b=F32(w*h), o=F32(w*h), q=new Int32Array(Math.max(w,h)+1), x, y, hd, tl, n;
  for(y=0;y<h;y++){ n=y*w; hd=0; tl=0; for(x=0;x<w+r;x++){ if(x<w){ while(tl>hd && a[n+q[tl-1]]>=a[n+x]) tl--; q[tl++]=x; } if(x>=r){ while(q[hd]<x-2*r) hd++; b[n+x-r]=a[n+q[hd]]; } } }
  for(x=0;x<w;x++){ hd=0; tl=0; for(y=0;y<h+r;y++){ if(y<h){ while(tl>hd && b[q[tl-1]*w+x]>=b[y*w+x]) tl--; q[tl++]=y; } if(y>=r){ while(q[hd]<y-2*r) hd++; o[(y-r)*w+x]=b[q[hd]*w+x]; } } }
  return o; }
// takes the soft glow / reflection off: what is left is only what is brighter than its surroundings
function deglow(g, w, h, r){ var e=gauss(erode(gauss(g,w,h,0.8), w, h, r), w, h, r), o=F32(w*h); for(var i=0;i<o.length;i++){ var v=g[i]-e[i]; o[i]=v>0? v : 0; } return o; }
function pct(a, p, over){ var H=new Int32Array(1024), n=0, mx=1e-9, i; for(i=0;i<a.length;i++) if(a[i]>mx) mx=a[i]; for(i=0;i<a.length;i++) if(over==null || a[i]>over){ H[Math.min(1023, a[i]/mx*1023|0)]++; n++; } var t=n*p, c=0; for(i=0;i<1024;i++){ c+=H[i]; if(c>=t) return (i+0.5)/1023*mx; } return mx; }
function unit(a){ var p=Math.max(20, pct(a,0.97,5)), o=F32(a.length); for(var i=0;i<a.length;i++){ var v=a[i]/p; o[i]=v>1? 1 : v; } return o; }
function shrink(a, w, h, f){ // box average by an integer factor
  if(f<=1) return {a:a, w:w, h:h}; var ow=Math.floor(w/f), oh=Math.floor(h/f), o=F32(ow*oh), q=1/(f*f); for(var y=0;y<oh;y++) for(var x=0;x<ow;x++){ var s=0; for(var j=0;j<f;j++){ var n=(y*f+j)*w+x*f; for(var i=0;i<f;i++) s+=a[n+i]; } o[y*ow+x]=s*q; } return {a:o, w:ow, h:oh}; }
/* ---------- 3x3 matrices (row major) ---------- */
function mul(A,B){ var o=new Float64Array(9); for(var i=0;i<3;i++) for(var j=0;j<3;j++) o[i*3+j]=A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j]; return o; }
function nrm3(A){ var o=new Float64Array(9); for(var i=0;i<9;i++) o[i]=A[i]/A[8]; return o; }
function at(H,x,y){ var d=H[6]*x+H[7]*y+H[8]; return [(H[0]*x+H[1]*y+H[2])/d, (H[3]*x+H[4]*y+H[5])/d]; }
function solve(A,b,n){ for(var i=0;i<n;i++){ var p=i, j, k; for(j=i+1;j<n;j++) if(Math.abs(A[j*n+i])>Math.abs(A[p*n+i])) p=j; if(Math.abs(A[p*n+i])<1e-14) return null; if(p!==i){ for(k=0;k<n;k++){ var t=A[i*n+k]; A[i*n+k]=A[p*n+k]; A[p*n+k]=t; } var t2=b[i]; b[i]=b[p]; b[p]=t2; }
    for(j=i+1;j<n;j++){ var f=A[j*n+i]/A[i*n+i]; if(!f) continue; for(k=i;k<n;k++) A[j*n+k]-=f*A[i*n+k]; b[j]-=f*b[i]; } }
  for(var r=n-1;r>=0;r--){ var s=b[r]; for(var c=r+1;c<n;c++) s-=A[r*n+c]*b[c]; b[r]=s/A[r*n+r]; } return b; }
/* ---------- line a stored screen map up with the photo ---------- */
function level(img, H, sig){ // the photo blurred to match the map at this step, on a smaller copy (fast)
  var s=Math.sqrt(Math.abs(H[0]*H[4]-H[1]*H[3])), sp=Math.max(0.6, sig*s), f=Math.max(1, Math.floor(sp/2.2)), key=f+"_"+Math.round(sp*4), L=img.lv[key]; if(L) return L;
  var q=shrink(img.a, img.w, img.h, f), b=gauss(q.a, q.w, q.h, Math.max(0.5, sp/f)), gx=F32(b.length), gy=F32(b.length), w=q.w, h=q.h;
  for(var y=1;y<h-1;y++) for(var x=1;x<w-1;x++){ var i=y*w+x; gx[i]=(b[i+1]-b[i-1])/2; gy[i]=(b[i+w]-b[i-w])/2; }
  return img.lv[key]={b:b, gx:gx, gy:gy, w:w, h:h, f:f}; }
function mapPts(M, sig, step){ var key=sig+"_"+step, P=M.pts[key]; if(P) return P;
  var b=gauss(M.a, MW, MH, sig/2), u=[], v=[], t=[]; for(var y=0;y<MH;y+=step) for(var x=0;x<MW;x+=step) if(M.m[y*MW+x]){ u.push(x/320-1); v.push(y/200-1); t.push(b[y*MW+x]); }
  return M.pts[key]={u:F32.from? Float32Array.from(u) : new Float32Array(u), v:new Float32Array(v), t:new Float32Array(t)}; }
var NN=[1/640,0,-1, 0,1/400,-1, 0,0,1], NI=[640,0,640, 0,400,400, 0,0,1];
function refine(M, img, H, sig, step, iters){
  var P=mapPts(M,sig,step), L=level(img,H,sig), n=P.u.length, f=L.f, w=L.w, h=L.h, G=nrm3(mul([1/f,0,0.5/f-0.5, 0,1/f,0.5/f-0.5, 0,0,1], mul(H,NI)));
  var X=F32(n), Y=F32(n), I=F32(n), ok=new Uint8Array(n), D=F32(n), u=P.u, v=P.v, t=P.t;
  function ev(G){ var c=0, st=0, si=0, k; for(k=0;k<n;k++){ var d=G[6]*u[k]+G[7]*v[k]+1, x=(G[0]*u[k]+G[1]*v[k]+G[2])/d, y=(G[3]*u[k]+G[4]*v[k]+G[5])/d; if(x>1 && y>1 && x<w-2 && y<h-2){ var a=x|0, b=y|0, p=x-a, q=y-b, i=b*w+a, B=L.b; X[k]=x; Y[k]=y; D[k]=d; ok[k]=1; I[k]=(B[i]*(1-p)+B[i+1]*p)*(1-q)+(B[i+w]*(1-p)+B[i+w+1]*p)*q; c++; st+=t[k]; si+=I[k]; } else ok[k]=0; }
    if(c<n*0.35) return null; var tm=st/c, im=si/c, tt=0, ii=0, ti=0; for(k=0;k<n;k++) if(ok[k]){ var T0=t[k]-tm, I0=I[k]-im; tt+=T0*T0; ii+=I0*I0; ti+=T0*I0; } var g=Math.sqrt(tt/(ii+1e-12)); return {c:ti/(Math.sqrt(tt*ii)+1e-12), g:g, tm:tm, im:im}; }
  var e=ev(G); if(!e) return {H:H, c:-1}; var lam=1e-3;
  for(var it=0; it<iters; it++){
    var A=new Float64Array(64), r8=new Float64Array(8), J=new Float64Array(8), g=e.g, k, i, j;
    for(k=0;k<n;k++) if(ok[k]){ var x=X[k], y=Y[k], a0=x|0, b0=y|0, p=x-a0, q=y-b0, o=b0*w+a0, gx=((L.gx[o]*(1-p)+L.gx[o+1]*p)*(1-q)+(L.gx[o+w]*(1-p)+L.gx[o+w+1]*p)*q)*g/D[k], gy=((L.gy[o]*(1-p)+L.gy[o+1]*p)*(1-q)+(L.gy[o+w]*(1-p)+L.gy[o+w+1]*p)*q)*g/D[k], z=-(gx*x+gy*y), r=(I[k]-e.im)*g-(t[k]-e.tm);
      J[0]=gx*u[k]; J[1]=gx*v[k]; J[2]=gx; J[3]=gy*u[k]; J[4]=gy*v[k]; J[5]=gy; J[6]=z*u[k]; J[7]=z*v[k]; for(i=0;i<8;i++){ var ji=J[i]; r8[i]-=ji*r; for(j=i;j<8;j++) A[i*8+j]+=ji*J[j]; } }
    for(i=0;i<8;i++) for(j=0;j<i;j++) A[i*8+j]=A[j*8+i];
    var won=false, done=false; for(var tr=0;tr<6;tr++){ var A2=A.slice(), b2=r8.slice(); for(i=0;i<8;i++) A2[i*9]+=lam*(A[i*9]+1e-9); var dl=solve(A2,b2,8); if(dl){ var G2=G.slice(); for(i=0;i<8;i++) G2[i]+=dl[i]; var e2=ev(G2); if(e2 && e2.c>e.c){ done=e2.c-e.c<1e-5; G=G2; e=e2; lam=Math.max(1e-6,lam/5); won=true; break; } } lam*=5; }
    if(!won || done) break; if(!won) break; ev(G); }
  return {H:nrm3(mul([f,0,f/2-0.5, 0,f,f/2-0.5, 0,0,1], mul(G,NN))), c:e.c}; }
/* ---------- where is the screen, roughly ---------- */
function blob(am, w, h){ var f=Math.max(1, Math.round(w/160)), s=shrink(am,w,h,f), t=Math.max(12, pct(s.a,0.99)*0.3), n=s.w*s.h, B=new Uint8Array(n), C=new Uint8Array(n), x, y, i, r=3;
  for(i=0;i<n;i++) B[i]=s.a[i]>t? 1 : 0;
  var dil=function(S,v){ var o=new Uint8Array(n); for(y=0;y<s.h;y++) for(x=0;x<s.w;x++){ var hit=0; for(var j=-r;j<=r&&!hit;j++) for(var k=-r;k<=r;k++){ var yy=y+j, xx=x+k; if(yy<0||xx<0||yy>=s.h||xx>=s.w) continue; if(S[yy*s.w+xx]===v){ hit=1; break; } } o[y*s.w+x]= v? hit : hit? 0 : 1; } return o; };
  C=dil(dil(B,1),0); var best=null, st=[]; for(i=0;i<n;i++) if(C[i]){ var b={n:0,x0:1e9,y0:1e9,x1:-1,y1:-1}; C[i]=0; st.push(i); while(st.length){ var p=st.pop(), px=p%s.w, py=(p-px)/s.w; b.n++; if(px<b.x0) b.x0=px; if(px>b.x1) b.x1=px; if(py<b.y0) b.y0=py; if(py>b.y1) b.y1=py; for(var dy=-1;dy<=1;dy++) for(var dx=-1;dx<=1;dx++){ var qx=px+dx, qy=py+dy; if(qx>=0&&qy>=0&&qx<s.w&&qy<s.h&&C[qy*s.w+qx]){ C[qy*s.w+qx]=0; st.push(qy*s.w+qx); } } } if(!best || b.n>best.n) best=b; }
  if(!best || best.n<n*0.01) return null; return {x0:best.x0, y0:best.y0, x1:best.x1+1, y1:best.y1+1, w:s.w, h:s.h, f:f, a:s.a}; }
function highpass(a,w,h,s1,s2){ var b=gauss(a,w,h,s1), c=gauss(b,w,h,s2); for(var i=0;i<b.length;i++) b[i]-=c[i]; return b; }
function coarse(img, B, maps){ // try each map at the sizes / tilts the amber patch allows
  var f=B.f, q=shrink(img.a,img.w,img.h,f), I=highpass(q.a,q.w,q.h,1.2,6), w=q.w, h=q.h, out=[], bw=B.x1-B.x0, bh=B.y1-B.y0, L=B.x0<=1, R=B.x1>=w-2, TP=B.y0<=1, BT=B.y1>=h-2;
  [-7.5,-5,-2.5,0,2.5,5,7.5].forEach(function(dg){ var c=Math.cos(dg*Math.PI/180), sn=Math.sin(dg*Math.PI/180), as=Math.abs(sn), szs=[];
    if(!(TP&&BT)) szs.push(bh/(0.625*c+as)); if(!(L||R)) szs.push(bw/(c+0.625*as)); if(!szs.length) szs.push(bw);
    var ss=[]; szs.forEach(function(z){ [0.92,0.97,1.02,1.07].forEach(function(k){ var v=z*k; if(v>=bw*0.85 && !ss.some(function(o){ return Math.abs(o-v)<v*0.02; })) ss.push(v); }); });
    ss.forEach(function(sz){ var z=sz/W, ew=sz*(c+0.625*as), eh=sz*(0.625*c+as), cxs= L&&!R? [B.x1-ew/2] : R&&!L? [B.x0+ew/2] : [(B.x0+B.x1)/2], cy= TP&&!BT? B.y1-eh/2 : BT&&!TP? B.y0+eh/2 : (B.y0+B.y1)/2;
      Object.keys(maps).forEach(function(id){ var P=tplPts(maps[id], sz), n=P.n; cxs.forEach(function(cx){
        var rx=F32(n), ry=F32(n), k; for(k=0;k<n;k++){ var X=(P.x[k]-640)*z, Y=(P.y[k]-400)*z; rx[k]=c*X-sn*Y+cx; ry[k]=sn*X+c*Y+cy; }
        var bs=-1, bx=0, by=0; for(var dy=-7;dy<=7;dy++) for(var dx=-7;dx<=7;dx++){ var s=0, e=0, m=0; for(k=0;k<n;k++){ var xx=(rx[k]+dx)|0, yy=(ry[k]+dy)|0; if(xx<0||yy<0||xx>=w||yy>=h) continue; var v=I[yy*w+xx]; s+=v*P.t[k]; e+=v*v; m+=P.t[k]*P.t[k]; } if(m<P.e*0.5) continue; var sc=s/Math.sqrt(e*m+1e-9); if(sc>bs){ bs=sc; bx=dx; by=dy; } }
        if(bs>0) out.push({s:bs, id:id, H:mul([f,0,0, 0,f,0, 0,0,1],[z*c,-z*sn,cx+bx-z*(c*640-sn*400), z*sn,z*c,cy+by-z*(sn*640+c*400), 0,0,1])}); }); }); }); });
  out.sort(function(a,b){ return b.s-a.s; }); var r=[], cnt={}; out.forEach(function(o){ if(r.length>=12 || (cnt[o.id]||0)>=3) return; cnt[o.id]=(cnt[o.id]||0)+1; r.push(o); }); return r; }
function tplPts(M, sz){ var key=Math.round(Math.log(sz)/0.12), C=M.tp[key]; if(C) return C; var k=Math.exp(key*0.12)/MW; // map pixels → coarse pixels
  var a=highpass(M.a, MW, MH, 1.2/k, 6/k), st=Math.max(2, Math.round(0.9/k)), x=[], y=[], t=[], e=0; for(var j=st>>1;j<MH;j+=st) for(var i=st>>1;i<MW;i+=st) if(M.m[j*MW+i]){ var v=a[j*MW+i]; x.push(i*2); y.push(j*2); t.push(v); e+=v*v; }
  return M.tp[key]={x:x, y:y, t:new Float32Array(t), n:x.length, e:e}; }
/* ---------- digit networks ---------- */
function conv(inp,C,H,Wd,w,b,O,K,S){ var oh=((H-K)/S|0)+1, ow=((Wd-K)/S|0)+1, out=F32(O*oh*ow); for(var o=0;o<O;o++) for(var y=0;y<oh;y++) for(var x=0;x<ow;x++){ var s=b[o]; for(var c=0;c<C;c++){ var wo=(o*C+c)*K*K, io=c*H*Wd+y*S*Wd+x*S; for(var ky=0;ky<K;ky++){ var ii=io+ky*Wd, wi=wo+ky*K; for(var kx=0;kx<K;kx++) s+=inp[ii+kx]*w[wi+kx]; } } out[(o*oh+y)*ow+x]= s>0? s : 0; } return {a:out,h:oh,w:ow}; }
function pool(a,C,H,Wd){ var oh=H>>1, ow=Wd>>1, o=F32(C*oh*ow); for(var c=0;c<C;c++) for(var y=0;y<oh;y++) for(var x=0;x<ow;x++){ var i=c*H*Wd+2*y*Wd+2*x; o[(c*oh+y)*ow+x]=Math.max(a[i],a[i+1],a[i+Wd],a[i+Wd+1]); } return {a:o,h:oh,w:ow}; }
function fc(f,w,b,O,relu){ var n=f.length, o=F32(O); for(var i=0;i<O;i++){ var s=b[i]; for(var k=0;k<n;k++) s+=f[k]*w[i*n+k]; o[i]= relu&&s<0? 0 : s; } return o; }
function soft(z){ var m=Math.max.apply(null,z), s=0, i, o=[]; for(i=0;i<z.length;i++){ o[i]=Math.exp(z[i]-m); s+=o[i]; } for(i=0;i<z.length;i++) o[i]/=s; return o; }
function netA(N,x){ var n1=N["c1.bias"].length, n2=N["c2.bias"].length, a=conv(x,1,28,28,N["c1.weight"],N["c1.bias"],n1,5,1); a=pool(a.a,n1,a.h,a.w); a=conv(a.a,n1,a.h,a.w,N["c2.weight"],N["c2.bias"],n2,5,1); a=pool(a.a,n2,a.h,a.w); return soft(fc(fc(a.a,N["f1.weight"],N["f1.bias"],N["f1.bias"].length,true),N["f2.weight"],N["f2.bias"],11)); }
function netB(N,x){ var n1=N["c1.bias"].length, n2=N["c2.bias"].length, n3=N["c3.bias"].length, a=conv(x,1,28,28,N["c1.weight"],N["c1.bias"],n1,3,1); a=pool(a.a,n1,a.h,a.w); a=conv(a.a,n1,a.h,a.w,N["c2.weight"],N["c2.bias"],n2,3,1); a=pool(a.a,n2,a.h,a.w); a=conv(a.a,n2,a.h,a.w,N["c3.weight"],N["c3.bias"],n3,3,1); return soft(fc(a.a,N["f1.weight"],N["f1.bias"],11)); }
function digit(net, N, R, c, row){ // four slightly shifted looks, averaged
  var P=new Array(11).fill(0); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(d){ var x=F32(784), m=0, s=0, i, X=c*CW-4+d[0], Y=row*CH+d[1]; for(var y=0;y<28;y++) for(var k=0;k<28;k++){ var xx=X+k, yy=Y+y, v=(xx<0||yy<0||xx>=W||yy>=HH)? 0 : R[yy*W+xx]; x[y*28+k]=v; m+=v; } m/=784; for(i=0;i<784;i++){ x[i]-=m; s+=x[i]*x[i]; } s=Math.sqrt(s/783)+0.03; for(i=0;i<784;i++) x[i]/=s; var p=net(N,x); for(i=0;i<11;i++) P[i]+=p[i]/4; });
  var b=0; for(var j=1;j<11;j++) if(P[j]>P[b]) b=j; return {d:b, p:P[b]}; }
/* ---------- models + maps file ---------- */
function unpack(js){ var o={}; ["a","b"].forEach(function(k){ o[k]={}; Object.keys(js.nets[k]).forEach(function(n){ var t=js.nets[k][n], b=atob(t.q), a=F32(b.length); for(var i=0;i<b.length;i++){ var v=b.charCodeAt(i); a[i]=(v>127? v-256 : v)*t.s; } o[k][n]=a; }); }); o.screens=js.screens;
  o.maps={}; Object.keys(js.screens).forEach(function(id){ var S=js.screens[id], b=atob(S.map), a=F32(MW*MH), m=new Uint8Array(MW*MH).fill(1), p=0, i, j;   // run lengths: high 3 bits = brightness, low 5 = run
    for(i=0;i<b.length;i++){ var c=b.charCodeAt(i), v=(c>>5)/7, n=(c&31)+1; for(j=0;j<n;j++) a[p++]=v; }
    S.blank.forEach(function(r){ for(var y=Math.max(0,r[1]>>1);y<Math.min(MH,r[3]>>1);y++) for(var x=Math.max(0,r[0]>>1);x<Math.min(MW,r[2]>>1);x++) m[y*MW+x]=0; });
    o.maps[id]={a:a, m:m, pts:{}, tp:{}}; }); return o; }
/* ---------- the reader: rgba pixels → {id, fit, H, slots} ---------- */
function find(px, w, h, K){
  var n=w*h, R=F32(n), G=F32(n), B=F32(n), g=F32(n), am=F32(n), i; for(i=0;i<n;i++){ R[i]=px[i*4]; G[i]=px[i*4+1]; B[i]=px[i*4+2]; g[i]=Math.min(R[i],G[i]); am[i]=(R[i]+G[i])/2-B[i]; }
  am=gauss(am,w,h,0.8); for(i=0;i<n;i++) if(am[i]<0) am[i]=0; var bb=blob(am,w,h); if(!bb) return null;
  var r=Math.max(3, Math.floor(Math.min(w,h)*0.006)), A={a:unit(deglow(am,w,h,r)), w:w, h:h, lv:{}}, raw=deglow(g,w,h,r), D={a:unit(raw), w:w, h:h, lv:{}};
  var cs=coarse(A,bb,K.maps), best=null; for(i=0;i<cs.length;i++){ var M=K.maps[cs[i].id], e={H:cs[i].H,c:0}; [22,13,8].forEach(function(s){ if(e.c>=0) e=refine(M,A,e.H,s,3,25); }); if(!best || e.c>best.c) best={c:e.c, H:e.H, id:cs[i].id, tries:i+1}; if(best.c>0.75) break; }
  if(!best || best.c<0.55) return {id:null, fit:best? best.c : 0};
  var M2=K.maps[best.id], e2={H:best.H,c:0}; [8,4,2.5].forEach(function(s){ var q=refine(M2,D,e2.H,s,s>3? 2 : 1,40); if(q.c>0) e2=q; });
  best.coarse=best.c; best.H=e2.H; best.fit=e2.c; best.raw=raw; return best; }
function flatten(raw, w, h, H){ var R=F32(W*HH), In=new Uint8Array(W*HH); for(var y=0;y<HH;y++) for(var x=0;x<W;x++){ var p=at(H,x,y), a=Math.floor(p[0]), b=Math.floor(p[1]); if(a<0||b<0||a>=w-1||b>=h-1) continue; var u=p[0]-a, v=p[1]-b, i=b*w+a; R[y*W+x]=(raw[i]*(1-u)+raw[i+1]*u)*(1-v)+(raw[i+w]*(1-u)+raw[i+w+1]*u)*v; In[y*W+x]=1; }
  R=gauss(R,W,HH,0.7); var q=Math.max(20, pct(R,0.97)); for(var k=0;k<R.length;k++){ R[k]/=q; if(R[k]>1) R[k]=1; } return {R:R, In:In}; }
function slots(K, id, Fl){ var S=K.screens[id].at, out={}; Object.keys(S).forEach(function(k){ var a=S[k], row=a[0], c=a[1], n=a[2], v="", mn=1, same=true, out1=0, ta="", tb="";
    for(var i=0;i<n;i++){ var cx=(c+i)*CW, cy=row*CH, miss=0; for(var y=2;y<24;y+=3) for(var x=1;x<20;x+=3){ var q=(cy+y)*W+Math.min(W-1,cx+x); if(!Fl.In[q]) miss++; } if(miss>4) out1++;
      var A=digit(netA,K.a,Fl.R,c+i,row), B=digit(netB,K.b,Fl.R,c+i,row), dA=A.d===10? "" : ""+A.d, dB=B.d===10? "" : ""+B.d; ta+=dA||" "; tb+=dB||" "; if(A.d!==B.d) same=false; mn=Math.min(mn,A.p,B.p); }
    v=ta.trim(); var blank=!v && !tb.trim(), gap=/\d\s+\d/.test(ta) || /\d\s+$/.test(ta);
    var q0=0, q1=0, m=0; for(var yy=row*CH;yy<row*CH+28 && yy<HH;yy++) for(var xx=c*CW;xx<(c+n)*CW;xx++){ q0+=Fl.R[yy*W+xx]; m++; } var ink=q0/m;
    out[k]={v:out1? "" : v, c:+mn.toFixed(3), same:same, cut:out1>0, blank:blank && !out1, gap:gap, a:ta, b:tb, ink:+ink.toFixed(3)}; }); return out; }
root.TMCRead={find:find, flatten:flatten, slots:slots, unpack:unpack, at:at, W:W, H:HH, CW:CW, CH:CH};
})(typeof window!=="undefined"? window : globalThis);
