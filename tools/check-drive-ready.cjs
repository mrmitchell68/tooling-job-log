// v2.21.0 photos ready in Drive: counted per job, copies left out, picked with labels, added with undo.   node tools/check-drive-ready.cjs   (needs Playwright)
// Google Drive is mocked and only ever read; nothing leaves this machine.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..'),SHOTS=process.env.TJL_SHOTS||'';
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.ttf':'font/ttf'};
const tag=(jpg,label)=>{const v=[[0x10E,Buffer.from(label+'\0')],[0x131,Buffer.from('Spec Photos\0')]],body=Buffer.concat(v.map(x=>x[1].length%2?Buffer.concat([x[1],Buffer.alloc(1)]):x[1])),t=Buffer.alloc(38);let at=38;t.write('II',0);t.writeUInt16LE(42,2);t.writeUInt32LE(8,4);t.writeUInt16LE(2,8);
  v.forEach(([k,b],i)=>{const p=10+12*i;t.writeUInt16LE(k,p);t.writeUInt16LE(2,p+2);t.writeUInt32LE(b.length,p+4);t.writeUInt32LE(at,p+8);at+=b.length+b.length%2;});
  const seg=Buffer.concat([Buffer.from('Exif\0\0'),t,body]),h=Buffer.from([0xFF,0xE1,0,0]);h.writeUInt16BE(seg.length+2,2);return Buffer.concat([jpg.subarray(0,2),h,seg,jpg.subarray(2)]);};
(async()=>{
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r);});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const U='http://127.0.0.1:'+srv.address().port+'/';
const b=await chromium.launch({executablePath:process.env.TJL_CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
const c=await b.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'}),pg=await c.newPage(),errors=[],ops=[];pg.on('pageerror',e=>errors.push(e.message));
await pg.addInitScript(()=>{window.__tjlPhotoAutoMs=1e9;window.__tjlDriveToken=s=>{window.testScope=s;return 'fake';};});
await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
const img={},F=[],dirs=[{id:'P1',name:'Lid',r:'ROOT'},{id:'S1',name:'Lid',r:'SPECROOT'},{id:'P2',name:'Other',r:'ROOT'}];
await pg.route('https://www.googleapis.com/drive/v3/**',async route=>{const r=route.request(),u=new URL(r.url()),q=u.searchParams.get('q')||'',j=files=>route.fulfill({json:{files}});ops.push(r.method());
  if(u.searchParams.has('alt')){const id=u.pathname.split('/').pop();return img[id]?route.fulfill({contentType:'image/jpeg',body:img[id]}):route.fulfill({status:404,body:'{}'});}
  if(q.includes("mimeType contains 'image/'"))return j(F.filter(f=>q.includes("'"+f.parents[0]+"' in parents")));
  if(q.includes("name='DCT'"))return j([{id:'DCT',name:'DCT'}]);
  if(q.includes("'DCT' in parents"))return j([{id:'ROOT',name:'Photos'},{id:'SPECROOT',name:'Spec Photos'}].filter(f=>q.includes('name=')?f.name==='Photos':true));
  return j(dirs.filter(d=>q.includes("'"+d.r+"' in parents")));});
await pg.goto(U);await pg.waitForFunction(()=>!!window.__tjl);
const pic=async(seed,w=1600,h=1200,q=.9)=>Buffer.from(await pg.evaluate(([s,w,h,q])=>{const k=document.createElement('canvas');k.width=w;k.height=h;const g=k.getContext('2d');g.fillStyle='#223';g.fillRect(0,0,w,h);for(let i=0;i<9;i++){const x=Math.abs(Math.sin(s*7+i*3)),y=Math.abs(Math.sin(s*5+i*11));g.fillStyle='hsl('+(s*67+i*30)%360+' 60% '+(35+i*6)+'%)';g.fillRect(x*w*.8,y*h*.8,w*.22,h*.16);}return k.toDataURL('image/jpeg',q).split(',')[1];},[seed,w,h,q]),'base64');
const add=(id,name,dir,buf,t='2026-12-27T10:00:00Z')=>{F.push({id,name,parents:[dir],createdTime:t,size:String(buf.length)});img[id]=buf;};
add('ORIG_TOPVIEW1','Lid_01.jpg','S1',tag(await pic(1),'Mold top view'));                   // Spec Photos original with a Grok version
add('GROK_TOPVIEW1','Lid - Studio [ORIG_TOPVIEW1].jpg','P1',await pic(11,1200,1600));
add('ORIG_HOSES_02','Lid_02.jpg','S1',tag(await pic(2),'Water hoses'));                    // labeled, no Grok version
add('COPY_HOSES_02','Lid from phone.jpg','P1',await pic(2,1200,900,.7));           // the same picture again in the other folder
add('PLAIN_PHOTO_3','Lid_03.jpg','S1',await pic(3));                                       // no label
add('COPY_OF_JOB_4','Lid_04.jpg','S1',await pic(4,2000,1500,.8));                          // already on the job, saved again
add('LINKED_PHOTO5','Lid 2026-12-26 photo 5.jpg','P1',await pic(5));                       // already on the job by its Drive name
add('SAME_BYTES_07','Lid 2026-11-20 photo 1.jpg','P1',await pic(7));                          // uploaded by an older version, nothing noted on the job
add('OLD_UPLOAD_08','Lid 2026-10-13 photo 2.jpg','P1',await pic(8));                          // an earlier upload by the app, not counted
add('OTHER_PART_01','Other_01.jpg','P2',await pic(6));
const [jid,oid]=await pg.evaluate(()=>{const a=window.__tjl,s=a.state,mk=o=>{const j=a.newJob(o);s.jobs.unshift(j);return j;};s.meta.offerCleanup=false;const o=mk({toolNumber:'O-1',partName:'Other',customer:'C'}),j=mk({toolNumber:'T-100',partName:'Lid',customer:'C'});return [j.id,o.id];});
const J=()=>pg.evaluate(id=>JSON.parse(JSON.stringify(window.__tjl.state.jobs.find(j=>j.id===id))),jid),shot=async n=>{if(SHOTS){await pg.waitForTimeout(350);await pg.screenshot({path:path.join(SHOTS,n+'.png')});}};
const file=buffer=>({name:'a.jpg',mimeType:'image/jpeg',buffer}),dx=()=>pg.locator('#needCard [data-act="dxOpen"]'),loaded=()=>pg.waitForFunction(()=>document.querySelector('#dxGrid')&&!/Loading/.test(document.querySelector('.sheet').textContent));
await pg.evaluate(id=>{location.hash='#/job/'+id;},jid);await pg.waitForSelector('#needCard');
await pg.setInputFiles('#inPhotoLib',[file(await pic(4)),file(await pic(5))]);await pg.waitForSelector('#mpGrid');await pg.click('[data-act="mpDone"]');
await pg.evaluate(id=>{window.__tjl.state.jobs.find(j=>j.id===id).photos[1].driveName='Lid 2026-12-26 photo 5.jpg';},jid);
// ---- first check: one tap, then a list without copies ----
await pg.evaluate(([id,n])=>{window.__tjl.state.jobs.find(j=>j.id===id).photos[0].origBytes=n;},[jid,img.SAME_BYTES_07.length]);
assert.match(await dx().textContent(),/Check Drive for photos/);await shot('d1');await dx().click();await loaded();
assert.equal(await pg.evaluate(()=>window.testScope),'https://www.googleapis.com/auth/drive.readonly');
const cells=()=>pg.locator('#dxGrid .mp-cell').evaluateAll(L=>L.map(x=>[x.classList.contains('on'),x.querySelector('select').value,!!x.querySelector('.stg')]));
assert.deepEqual(await cells(),[[true,'Mold top view',true],[true,'Water hoses',false],[false,'',false]]);assert.match(await pg.textContent('.sheet'),/2 already on this job or doubled/);assert.equal(await pg.textContent('#dxGo'),'Add 2 photos');await shot('d2');
await pg.getByText('Show 1 earlier upload from this app').click();await loaded();assert.equal((await cells()).length,4);assert.equal(await pg.getByText('earlier upload').count(),0);
await pg.locator('.dx-zoom').first().click();await pg.waitForSelector('.gk-big');await pg.click('[data-act="dxZoomBack"]');
await pg.locator('.dx-sel').nth(2).selectOption('Gate');assert.equal(await pg.textContent('#dxGo'),'Add 3 photos');await pg.locator('.dx-im').nth(2).click();assert.equal(await pg.textContent('#dxGo'),'Add 2 photos');
const before=await J();
await pg.click('#dxGo');await pg.waitForFunction(id=>window.__tjl.state.jobs.find(j=>j.id===id).photos.length===4,jid);let j=await J();
assert.deepEqual(j.photos.slice(2).map(p=>[p.label,p.cat||'',!!p.studio,p.studioSrc||'',p.suggestSource,!!p.origId]),[['Mold top view','',true,'GROK_TOPVIEW1','drive:ORIG_TOPVIEW1',true],['Water hoses','waterHoses',false,'','drive:ORIG_HOSES_02',false]]);
for(const p of j.photos.slice(2))for(const id of [p.id,p.origId].filter(Boolean)){assert(await pg.evaluate(async i=>!!(await window.__tjl.getPhoto(i)),id));assert(await pg.evaluate(i=>!!JSON.parse(localStorage.getItem('tjl.photoUploaded'))[i],id),'not sent to Drive again');}
assert.match(await dx().textContent(),/1 photo in Drive to add/);await shot('d3');
await pg.click('[data-act="toastAct"]');assert.deepEqual((await J()).photos,before.photos,'undo');assert.match(await dx().textContent(),/3 photos in Drive to add/);
// ---- from a missing photo: the one you tap gets that label ----
await pg.click('[data-act="needTog"][data-g="part"]');const want=pg.locator('#needCard [data-act="needGo"][data-id^="p"]').first(),id=await want.getAttribute('data-id');await want.click();await shot('d4');assert.match(await pg.textContent('.sheet'),/Choose from 3 in Drive/);
await pg.click('.sheet [data-act="dxOpen"]');await loaded();const label=await pg.evaluate(i=>window.__tjl.need.of(window.__tjl.state.jobs[0]).items.find(x=>x.n.id===i).n.label,id);
await pg.locator('.dx-im').nth(2).click();assert.equal((await cells())[2][1],label);await pg.locator('.dx-im').nth(0).click();await pg.locator('.dx-im').nth(1).click();await pg.click('#dxGo');await pg.waitForFunction(i=>window.__tjl.need.of(window.__tjl.state.jobs[0]).items.find(x=>x.n.id===i).st!=='need',id);assert.equal((await J()).photos.length,3);
// ---- hide what isn't wanted, and bring it back ----
await dx().click();await loaded();await pg.locator('.dx-im').nth(0).click();await pg.click('[data-act="dxSkip"]');assert.equal((await cells()).length,1);await pg.click('.sheet .actions [data-act="closeModal"]');assert.match(await dx().textContent(),/1 photo in Drive to add/);
await dx().click();await loaded();await pg.click('[data-act="dxUnhide"]');await loaded();assert((await cells()).length>=2);await pg.click('.sheet .actions [data-act="closeModal"]');
// ---- job list and reload: the count is there without asking Google again ----
await pg.evaluate(()=>{location.hash='#/';});await pg.waitForSelector('#jobList');assert.match(await pg.textContent('#jobList'),/in Drive/);await shot('d5');
assert.equal(await pg.evaluate(i=>window.__tjl.dx.ready(window.__tjl.state.jobs.find(j=>j.id===i)).rows.map(r=>r.did).join(),oid),'OTHER_PART_01','other parts only get their own');
await pg.evaluate(()=>{window.__tjl.saveJobs&&window.__tjl.saveJobs();});await pg.waitForTimeout(800);const n=ops.length;assert.equal(await pg.evaluate(()=>window.__tjl.dx.ready({id:'x',partName:'Lid',photos:[]}).old.length),0,'a job without photos counts them');await pg.reload();await pg.waitForFunction(()=>window.__tjl&&window.__tjl.dx.get().at>0);assert.equal(ops.length,n);
assert(ops.every(m=>m==='GET'),'Drive is only read');assert.deepEqual(errors,[]);console.log('check-drive-ready: ok');
}finally{await b.close();srv.close();}
})().catch(e=>{console.error(e);process.exit(1);});
