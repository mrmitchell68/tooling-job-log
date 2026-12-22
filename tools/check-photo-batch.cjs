// v2.16.0 checks: several photos labeled / moved / deleted at once, Get Grok photos (pair, swap, undo, revert), one bad picture
// doesn't stop the rest, rotate keeps the size. Needs Playwright. Google Drive is mocked; nothing leaves this machine.
//   node tools/check-photo-batch.cjs
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const ROOT=path.join(__dirname,'..'), SHOTS=process.env.TJL_SHOTS||'';
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.ttf':'font/ttf'};
const serve=()=>new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r);});s.listen(0,'127.0.0.1',()=>res(s));});
(async()=>{
const server=await serve(), URL0='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.TJL_CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'});
const pg=await ctx.newPage(), errors=[], ops=[]; pg.on('pageerror',e=>errors.push(e.message));
await pg.addInitScript(()=>{window.__tjlPhotoAutoMs=1e9;window.__tjlDriveToken=s=>{window.testScope=s;return 'fake';};});
await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
let D={studio:[],named:[],folders:[]}, img={};
await pg.route('https://www.googleapis.com/drive/v3/**',async route=>{
  const r=route.request(), u=new URL(r.url()), q=u.searchParams.get('q')||''; ops.push(r.method());
  if(u.searchParams.has('alt')){const id=u.pathname.split('/').pop();return img[id]? route.fulfill({contentType:'image/jpeg',body:img[id]}) : route.fulfill({status:404,body:'{}'});}
  const j=files=>route.fulfill({json:{files}});
  if(q.includes("name contains 'Studio'")) return j(D.studio);
  if(q.includes('(name=') && q.includes('image/')) return j(D.named.filter(f=>q.includes("name='"+f.name+"'")));
  if(q.includes("name='DCT'")) return j([{id:'DCT',name:'DCT'}]);
  if(q.includes("'DCT' in parents")) return j([{id:'ROOT',name:'Photos'},{id:'SPECROOT',name:'Spec Photos'}].filter(f=>q.includes('name=')? f.name==='Photos' : true));
  if(q.includes("'SPECROOT' in parents")) return j(D.spec||[]);
  if(q.includes("'SPECDIR' in parents")) return j(D.specFiles||[]);
  if(q.includes("'ROOT' in parents")) return j(D.folders);
  return j([]);
});
const jpg=async(color,text,w=2400,h=1800)=>Buffer.from(await pg.evaluate(([c,t,w,h])=>{const k=document.createElement('canvas');k.width=w;k.height=h;const g=k.getContext('2d');g.fillStyle=c;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='bold '+Math.round(h/4)+'px sans-serif';g.textAlign='center';g.fillText(t,w/2,h*0.6);return k.toDataURL('image/jpeg',0.85).split(',')[1];},[color,text,w,h]),'base64');
const J=()=>pg.evaluate(()=>{const s=window.__tjl.state;return JSON.parse(JSON.stringify(s.jobs.find(j=>j.id===s.route.id)));});
const has=id=>pg.evaluate(async i=>!!(await window.__tjl.getPhoto(i)),id);
const shot=async n=>{ if(SHOTS){ await pg.waitForTimeout(350); await pg.screenshot({path:path.join(SHOTS,n+'.png')}); } };
const file=(name,buffer,mimeType='image/jpeg')=>({name,mimeType,buffer});
await pg.goto(URL0); await pg.waitForFunction(()=>!!window.__tjl);
const jid=await pg.evaluate(()=>{const a=window.__tjl,j=a.newJob({toolNumber:'86177',partName:'Sample Lid',customer:'Sample Customer'});a.state.jobs.unshift(j);a.state.meta.offerCleanup=false;return j.id;});
await pg.evaluate(id=>{location.hash='#/job/'+id;},jid); await pg.waitForSelector('#photosCard');

// ---- one bad picture is skipped and named, the rest go in, and one screen opens for all of them ----
const cols=['#c0392b','#1f6feb','#1b7a43','#8e44ad'], pics=[]; for(let i=0;i<4;i++) pics.push(await jpg(cols[i],String(i+1)));
await pg.setInputFiles('#inPhotoLib',[file('a.jpg',pics[0]),file('b.jpg',pics[1]),file('broken.jpg',Buffer.from('not a picture')),file('c.jpg',pics[2]),file('d.jpg',pics[3])]);
await pg.waitForSelector('#mpGrid'); assert.equal((await J()).photos.length,4,'photos after the bad one are kept');
assert.match(await pg.textContent('#toastRoot'),/4 added\. 1 photo couldn’t be read: broken\.jpg/);
assert.equal(await pg.evaluate(()=>JSON.parse(localStorage.getItem('tjl.photoQueue')).length),4,'all four wait for Drive');
assert.match(await pg.textContent('#mpHead'),/4 photos added/);
const cell=i=>pg.locator('#mpGrid .mp-cell').nth(i);
// ---- label two at once ----
await cell(0).click(); await cell(2).click(); assert.match(await pg.textContent('#mpHead'),/2 selected/); await shot('1-label');
await pg.click('[data-act="mpLabel"][data-v="Mold top view"]');
let j=await J(); assert.deepEqual(j.photos.map(p=>p.label),['Mold top view','','Mold top view','']); assert.match(await pg.textContent('#mpHead'),/0 selected/);
await pg.click('[data-act="mpUnl"]'); await pg.fill('#mpText','Gate close-up'); await pg.click('[data-act="mpLabelGo"]');
j=await J(); assert.deepEqual(j.photos.map(p=>p.label),['Mold top view','Gate close-up','Mold top view','Gate close-up']);
await pg.click('[data-act="toastAct"]'); assert.deepEqual((await J()).photos.map(p=>p.label),['Mold top view','','Mold top view',''],'undo');
await pg.click('[data-act="mpUnl"]'); await pg.fill('#mpText','Gate close-up'); await pg.click('[data-act="mpLabelGo"]');
// ---- move to a section, and to Other with a name ----
await cell(1).click(); await pg.click('[data-act="mpTab"][data-v="move"]'); await shot('2-section'); await pg.click('[data-act="mpMove"][data-v="waterHoses"]');
await cell(3).click(); await pg.click('[data-act="mpMove"][data-v="other"]'); await pg.fill('#mpOther','Controller'); await pg.click('[data-act="mpOtherGo"]');
j=await J(); assert.equal(j.photos[1].cat,'waterHoses'); assert.equal(j.photos[1].label,'Gate close-up'); assert.equal(j.photos[3].cat,'other'); assert.equal(j.photos[3].catLabel,'Controller');
// ---- delete, undo ----
await cell(0).click(); await cell(1).click(); await pg.click('[data-act="mpTab"][data-v="del"]'); await pg.click('[data-act="mpDelete"]');
assert.equal((await J()).photos.length,2); await pg.click('[data-act="toastAct"]'); assert.deepEqual((await J()).photos.map(p=>p.id),j.photos.map(p=>p.id),'delete undone, same order');
await pg.click('[data-act="mpDone"]'); await pg.waitForSelector('#mpGrid',{state:'detached'});
// ---- one photo keeps the simple label box ----
await pg.setInputFiles('#inPhotoCam',[file('e.jpg',await jpg('#555','5'))]); await pg.waitForSelector('#plCustom'); await pg.click('[data-act="photoPreset"][data-v="Gate"]');
assert.equal((await J()).photos[4].label,'Gate');

// ---- Get Grok photos: nothing there yet ----
await pg.click('[data-act="gkOpen"]'); await pg.getByText('No finished Grok photos for this job yet').waitFor(); assert.equal(await pg.evaluate(()=>window.testScope),'https://www.googleapis.com/auth/drive.readonly'); await pg.click('.sheet [data-act="closeModal"]');
// photo 1 pairs by its Drive file name, photo 2 by the Drive file it was copied from, one extra has no original here, one belongs to another part
await pg.evaluate(()=>{const s=window.__tjl.state,j=s.jobs.find(x=>x.id===s.route.id);j.photos[0].driveName="Sample Lid 2026-12-22 photo 1.jpg";j.photos[1].suggestSource='drive:ORIGINAL_0002';});
D.named=[{id:'ORIGINAL_0001',name:'Sample Lid 2026-12-22 photo 1.jpg',parents:['F1']}]; D.folders=[{id:'F1',name:'Sample Lid'},{id:'F2',name:'Other Part'}];
D.studio=[{id:'S1old',name:'Sample Lid - Studio [ORIGINAL_0001].jpg',parents:['F1'],createdTime:'2026-12-20T00:00:00Z',size:'9'},{id:'S1',name:'Sample Lid - Studio [ORIGINAL_0001].jpg',parents:['F1'],createdTime:'2026-12-21T00:00:00Z',size:'9'},
 {id:'S2',name:'Sample Lid - Studio [ORIGINAL_0002].jpg',parents:['F2'],createdTime:'2026-12-21T00:00:00Z',size:'9'},{id:'S3',name:'Sample Lid - Studio [ORIGINAL_0003].jpg',parents:['F1'],createdTime:'2026-12-21T00:00:00Z',size:'9'},
 {id:'S9',name:'Other Part - Studio [ORIGINAL_0009].jpg',parents:['F2'],createdTime:'2026-12-21T00:00:00Z',size:'9'},{id:'S8',name:'Sample Lid - Finished part - Studio photo 1 of 5.jpg',parents:['F1'],createdTime:'2026-12-21T00:00:00Z',size:'9'}];
for(const [k,t] of [['S1','G1'],['S2','G2'],['S3','G3']]) img[k]=await jpg('#222',t,1500,2000);
const before=await J();
await pg.click('[data-act="gkOpen"]'); await pg.waitForSelector('#gkGo'); await pg.waitForFunction(()=>document.querySelectorAll('.gk-im[id] img').length===3);
assert.equal(await pg.locator('.gk-row').count(),3); assert.match(await pg.textContent('#gkGo'),/Use 2 Grok photos/); await shot('3-grok');
await pg.click('[data-act="gkZoom"] >> nth=1'); await pg.waitForSelector('.gk-big'); await pg.click('[data-act="gkZoomBack"]');
await pg.click('#gkB0'); assert.match(await pg.textContent('#gkGo'),/Use 1 Grok photo$/); await pg.click('#gkB0');
await pg.locator('[data-act="gkMatch"]').first().click(); assert.match(await pg.textContent('#gkGo'),/Use 3 Grok photos/);
assert.deepEqual(await J(),before,'nothing changes before you confirm');
await pg.click('#gkGo'); await pg.waitForSelector('#gkGo',{state:'detached'}); await pg.waitForFunction(()=>window.__tjl.state.jobs[0].photos.filter(p=>p.studio).length===3);
j=await J(); assert.equal(j.photos.length,5);
for(const [i,s] of [[0,'S1'],[1,'S2'],[2,'S3']]){ const p=j.photos[i], o=before.photos[i]; assert.equal(p.studioSrc,s,'newest version, right photo'); assert.equal(p.origId,o.id); assert.equal(p.label,o.label); assert.equal(p.cat,o.cat); assert(await has(o.id),'original kept'); assert(await has(p.id)); assert.equal(await pg.evaluate(i=>!!JSON.parse(localStorage.getItem('tjl.photoUploaded'))[i],p.id),true,'not sent to Drive again'); }
assert.deepEqual(j.photos.slice(3),before.photos.slice(3)); assert.equal(await pg.locator('#photosCard .stg.on').count(),3); await pg.locator('#photosCard').scrollIntoViewIfNeeded(); await shot('4-tags');
// ---- undo, then again ----
await pg.click('[data-act="toastAct"]'); assert.deepEqual((await J()).photos,before.photos,'undo puts the originals back');
await pg.click('[data-act="gkOpen"]'); await pg.waitForSelector('#gkGo'); await pg.getByText('Use 2 Grok photos').waitFor(); await pg.click('#gkGo'); await pg.waitForFunction(()=>window.__tjl.state.jobs[0].photos.filter(p=>p.studio).length===2);
await pg.click('[data-act="gkOpen"]'); await pg.waitForSelector('#gkGo'); assert.equal(await pg.locator('.gk-row').count(),1,'used ones are not offered again'); await pg.click('.sheet .actions [data-act="closeModal"]');
// ---- viewer: peek at the original, then revert ----
await pg.locator('#photosCard .ph').first().click(); await pg.waitForFunction(()=>(document.querySelector('#vimg img')||{}).src); const src=()=>pg.evaluate(()=>document.querySelector('#vimg img').src), s0=await src();
await pg.click('[data-act="photoPeek"]'); await pg.getByText('Show Grok photo').waitFor(); assert.notEqual(await src(),s0); await shot('5-peek'); await pg.click('[data-act="photoPeek"]'); await pg.getByText('Show original').waitFor(); assert.equal(await src(),s0);
await pg.click('[data-act="photoRevert"]'); await pg.click('[data-act="confirmOk"]'); j=await J(); assert.equal(j.photos[0].id,before.photos[0].id); assert.equal(j.photos[0].studio,undefined); assert.equal(j.photos[0].origId,undefined);
await pg.click('#viewer [data-act="closeModal"]');
// ---- rotate keeps the size ----
await pg.click('[data-act="arrangeOpen"]'); await pg.waitForSelector('#arrGrid'); await pg.waitForTimeout(300); await pg.locator('.arr-cell').first().click(); await pg.click('[data-act="arrRotate"]');
await pg.waitForFunction(id=>window.__tjl.state.jobs[0].photos[0].id!==id,before.photos[0].id); j=await J(); assert.deepEqual([j.photos[0].w,j.photos[0].h],[1500,2000],'rotated at full size');
await pg.click('.sheet .actions [data-act="closeModal"]'); assert.match(await pg.textContent('[data-act="ceBatchOpen"]'),/from 4 photos/,'cut-out skips Studio photos');
await pg.click('.arrbar [data-act="arrUndo"]'); assert.equal((await J()).photos[0].id,before.photos[0].id);
await pg.click('[data-act="mpOpen"]'); await cell(4).click(); await pg.click('[data-act="mpTab"][data-v="del"]'); await pg.click('[data-act="mpDelete"]'); assert.equal((await J()).photos.length,4); await pg.click('[data-act="mpDone"]'); await pg.click('.arrbar [data-act="arrUndo"]'); assert.equal((await J()).photos.length,5,'arrange undo covers it');
// ---- photos taken in Spec Photos: label read from inside the original, checked already, one tap, original kept ----
const tag=(jpegBuf,label,soft='Spec Photos')=>{ // same layout Spec Photos writes: EXIF ImageDescription + Software
  const v=[[0x10E,Buffer.from(label+'\0')],[0x131,Buffer.from(soft+'\0')]], head=8+2+24+4, body=Buffer.concat(v.filter(x=>x[1].length>4).map(x=>x[1].length%2?Buffer.concat([x[1],Buffer.alloc(1)]):x[1])), t=Buffer.alloc(head); let at=head;
  t.write('II',0); t.writeUInt16LE(42,2); t.writeUInt32LE(8,4); t.writeUInt16LE(2,8);
  v.forEach(([k,b],i)=>{const p=10+12*i;t.writeUInt16LE(k,p);t.writeUInt16LE(2,p+2);t.writeUInt32LE(b.length,p+4);if(b.length<=4)b.copy(t,p+8);else{t.writeUInt32LE(at,p+8);at+=b.length+b.length%2;}});
  const seg=Buffer.concat([Buffer.from('Exif\0\0'),t,body]), h=Buffer.from([0xFF,0xE1,0,0]); h.writeUInt16BE(seg.length+2,2); return Buffer.concat([jpegBuf.subarray(0,2),h,seg,jpegBuf.subarray(2)]); };
const jid2=await pg.evaluate(()=>{const a=window.__tjl,j=a.newJob({toolNumber:'777',partName:'Water Lid',customer:'C'});a.state.jobs.unshift(j);return j.id;}); await pg.evaluate(id=>{location.hash='#/job/'+id;},jid2); await pg.waitForFunction(()=>/Water Lid/i.test(document.querySelector('.topbar').textContent));
D.spec=[{id:'SPECDIR',name:'Water Lid'}]; D.specFiles=['SP_ORIG_0001','SP_ORIG_0002','SP_ORIG_0003','SP_ORIG_0004'].map(id=>({id,name:id+'.jpg',parents:['SPECDIR']})); D.folders=[];
D.studio=[1,2,3,4].map(i=>({id:'W'+i,name:'Water Lid - Studio [SP_ORIG_000'+i+'].jpg',parents:['ELSEWHERE'],createdTime:'2026-12-22T00:00:0'+i+'Z',size:'9'})).concat([{id:'W9',name:'Other - Studio [SP_ORIG_0009].jpg',parents:['ELSEWHERE'],createdTime:'2026-12-22T00:00:00Z',size:'9'}]);
for(let i=1;i<=4;i++) img['W'+i]=await jpg('#222','W'+i,1500,2000);
img.SP_ORIG_0001=tag(await jpg('#c0392b','1'),'Mold top view'); img.SP_ORIG_0002=tag(await jpg('#1f6feb','2'),'Water hoses'); img.SP_ORIG_0003=tag(await jpg('#555','3'),'SAMSUNG','phone camera'); img.SP_ORIG_0004=tag(await jpg('#1b7a43','4'),'M\u00f8 2'); 
await pg.click('[data-act="gkOpen"]'); await pg.getByText('Use 3 Grok photos').waitFor(); assert.equal(await pg.locator('.gk-row').count(),4,'other parts are left out');
assert.deepEqual(await pg.locator('.gk-row .inp').evaluateAll(L=>L.map(x=>x.value)),['Mold top view','Water hoses','','M\u00f8 2'],'only Spec Photos labels are used'); await shot('6-spec-photos');
await pg.fill('#gkLab3','Gate close-up'); await pg.locator('[data-act="gkZoom"]').first().click(); await pg.waitForSelector('.gk-big img >> nth=1'); await pg.click('[data-act="gkZoomBack"]'); assert.equal(await pg.inputValue('#gkLab3'),'Gate close-up','typed label survives');
await pg.click('#gkGo'); await pg.waitForFunction(()=>window.__tjl.state.jobs[0].photos.length===3); j=await J();
assert.deepEqual(j.photos.map(p=>[p.label,p.cat||'',p.studio,p.suggestSource]),[['Mold top view','',true,'drive:SP_ORIG_0001'],['Water hoses','waterHoses',true,'drive:SP_ORIG_0002'],['Gate close-up','',true,'drive:SP_ORIG_0004']]);
for(const p of j.photos){ assert(await has(p.id)); assert(await has(p.origId),'original kept'); }
await pg.click('[data-act="toastAct"]'); assert.equal((await J()).photos.length,0,'undo');
await pg.click('[data-act="gkOpen"]'); await pg.getByText('Use 3 Grok photos').waitFor(); await pg.click('#gkGo'); await pg.waitForFunction(()=>window.__tjl.state.jobs[0].photos.length===3); await shot('7-in-job');
D.studio.push({id:'W1b',name:'Water Lid - Studio [SP_ORIG_0001].jpg',parents:['ELSEWHERE'],createdTime:'2026-12-23T00:00:00Z',size:'9'}); img.W1b=img.W1;
await pg.click('[data-act="gkOpen"]'); await pg.getByText('newer version').waitFor(); assert.equal(await pg.locator('.gk-row').count(),2,'a newer edit is offered as a swap'); await pg.click('.sheet .actions [data-act="closeModal"]');
await pg.evaluate(id=>{const s=window.__tjl.state;s.jobs=s.jobs.filter(j=>j.id!==id);location.hash='#/';},jid2);
// ---- saved for real ----
await pg.waitForTimeout(600); await pg.goto(URL0+'?r=1#/job/'+jid); await pg.waitForFunction(()=>!!window.__tjl&&!!document.querySelector('#photosCard')); j=await J(); assert.equal(j.photos[1].studioSrc,'S2'); assert(await has(j.photos[1].origId));
assert(ops.every(m=>m==='GET'),'Drive is only read'); assert.deepEqual(errors,[],'no page errors');
console.log('Photo batch checks passed (bad picture skipped, label / move / delete several with undo, Grok pairing and swap, original kept, peek, revert, Spec Photos labels, rotate size).');
}catch(e){ console.error(e); process.exitCode=1; }
finally{ await browser.close(); server.close(); }
})();
