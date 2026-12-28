// v2.20.0 "Still needed" checklist: ticks itself from what is on the job, jumps to the empty box, adds an already labeled photo and offers the next,
// "I already have it" / "Not needed" with undo, the job list filter, and the standard list.   node tools/check-still-needed.cjs   (needs Playwright)
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..'),SHOTS=process.env.TJL_SHOTS||'';
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.ttf':'font/ttf'};
(async()=>{
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r);});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const U='http://127.0.0.1:'+srv.address().port+'/';
const b=await chromium.launch({executablePath:process.env.TJL_CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
const c=await b.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'}),pg=await c.newPage(),errors=[];pg.on('pageerror',e=>errors.push(e.message));
await pg.addInitScript(()=>{window.__tjlPhotoAutoMs=1e9;});await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
await pg.goto(U);await pg.waitForFunction(()=>!!window.__tjl);
const jid=await pg.evaluate(()=>{const a=window.__tjl,s=a.state,mk=o=>{const j=a.newJob(o);s.jobs.unshift(j);return j;};s.meta.offerCleanup=false;
  const old=mk({toolNumber:'OLD-1',partName:'Old lid',customer:'C'});old.updatedAt='2026-01-02T00:00:00Z';return mk({toolNumber:'T-100',partName:'Lid'}).id;});
const J=()=>pg.evaluate(()=>{const s=window.__tjl.state;return JSON.parse(JSON.stringify(s.jobs.find(j=>j.id===s.route.id)));});
const meta=()=>pg.textContent('#needCard .meta'),shot=async n=>{if(SHOTS){await pg.waitForTimeout(300);await pg.screenshot({path:path.join(SHOTS,n+'.png')});}},toast=()=>pg.textContent('#toastRoot');
const grp=g=>pg.click('[data-act="needTog"][data-g="'+g+'"]'),go=id=>pg.click('[data-act="needGo"][data-id="'+id+'"]'),row=id=>pg.locator('.nd-i:has([data-id="'+id+'"])').first();
await pg.evaluate(id=>{location.hash='#/job/'+id;},jid);await pg.waitForSelector('#needCard');
assert.equal(await meta(),'2 of 28');await shot('n1');
// ---- job information: jump to the empty box, type, and the card follows without losing the page ----
await grp('info');assert.match(await row('tool').getAttribute('class'),/done/);await shot('n2');await go('cust');assert.equal(await pg.evaluate(()=>document.activeElement.id),'h_cust');
await pg.keyboard.type('Acme');await pg.keyboard.press('Tab');await pg.waitForFunction(()=>document.querySelector('#needCard .meta').textContent==='3 of 28');
await go('mat');assert.equal(await pg.evaluate(()=>{const s=window.__tjl.state,j=s.jobs.find(x=>x.id===s.route.id),id=document.activeElement.id.slice(2);return j.sections.flatMap(x=>x.fields||[]).find(f=>f.id===id).key;}),'material');
await pg.keyboard.type('PP');await pg.keyboard.press('Tab');await pg.waitForFunction(()=>document.querySelector('#needCard .meta').textContent==='4 of 28');
// a field somebody deleted comes back
await pg.evaluate(()=>{const s=window.__tjl.state,j=s.jobs.find(x=>x.id===s.route.id);j.sections.forEach(x=>{if(x.fields)x.fields=x.fields.filter(f=>f.key!=='color');});});await go('color');await pg.keyboard.type('Blue');await pg.keyboard.press('Tab');await pg.waitForFunction(()=>document.querySelector('#needCard .meta').textContent==='5 of 28');
// ---- photos: labeled by themselves, next one offered ----
const jpg=Buffer.from(await pg.evaluate(()=>{const k=document.createElement('canvas');k.width=800;k.height=600;k.getContext('2d').fillRect(0,0,800,600);return k.toDataURL('image/jpeg').split(',')[1];}),'base64'),file={name:'a.jpg',mimeType:'image/jpeg',buffer:jpg};
const pick=async btn=>{const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click(btn)]);await fc.setFiles(file);};
await grp('mold');await go('mfront');await shot('n3');await pick('[data-act="needAdd"][data-m="cam"]');await pg.waitForFunction(()=>window.__tjl.state.jobs[0].photos.length===1);
let j=await J();assert.equal(j.photos[0].label,'Mold front view (A - cavity side)');assert(!j.photos[0].cat);await pg.waitForFunction(()=>/Next: Mold rear view/.test(document.querySelector('#toastRoot').textContent));assert.equal(await pg.locator('.sheet').count(),0,'no label box');await shot('n4');
await pg.click('[data-act="toastAct"]');assert.match(await pg.textContent('.sheet h3'),/Mold rear view/);await pg.click('.sheet .actions [data-act="closeModal"]');
await grp('setup');await go('hoses');await pick('[data-act="needAdd"][data-m="lib"]');await pg.waitForFunction(()=>window.__tjl.state.jobs[0].photos.length===2);j=await J();assert.equal(j.photos[1].cat,'waterHoses');assert.equal(j.photos[1].label,'Water hoses');assert.equal(await meta(),'7 of 28');
// the normal buttons still ask for a label
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act="photoCam"]')]);await fc.setFiles(file);await pg.waitForSelector('#plCustom');await pg.click('[data-act="photoPreset"][data-v="Mold top view"]');await pg.waitForFunction(()=>document.querySelector('#needCard .meta').textContent==='8 of 28');
// ---- your own marks ----
const more=id=>pg.click('[data-act="needMore"][data-id="'+id+'"]');
await more('nozzle');await shot('n5');await pg.click('[data-act="needMark"][data-v="na"]');assert.equal(await meta(),'8 of 27');assert.deepEqual((await J()).needMarks,{nozzle:'na'});await pg.click('[data-act="toastAct"]');assert.equal(await meta(),'8 of 28');assert.equal((await J()).needMarks,undefined);
await more('clamps');await pg.click('[data-act="needMark"][data-v="have"]');assert.equal(await meta(),'9 of 28');
// ---- standard list ----
await pg.click('[data-act="needEdit"]');await pg.click('[data-need="mbot"]');await pg.click('[data-need="swt"]');await pg.fill('#needOwn','Box label');await pg.click('[data-act="needOwnAdd"]');await shot('n6');await pg.click('[data-act="needListDone"]');assert.equal(await meta(),'9 of 29');
await grp('own');assert.equal(await row('own:box label').count(),1);
// ---- machine settings: a few values is "started", a full sheet is done; then everything ----
const r=await pg.evaluate(()=>{const a=window.__tjl,s=a.state,j=s.jobs.find(x=>x.id===s.route.id);return window.__tjl.need.of(j).items.filter(x=>x.st==='need').map(x=>x.n.id);});assert(r.includes('ms')&&r.includes('mbot')&&!r.includes('swt')&&!r.includes('mfront'));
// ---- job list ----
await pg.evaluate(()=>{location.hash='#/';});await pg.waitForSelector('.nd-line');assert.match(await pg.locator('.jobcard',{hasText:'T-100'}).locator('.nd-line').textContent(),/9\/29 · Needs job information, settings \+ 5 more/);
await pg.click('[data-act="fStatus"][data-v="todo"]');assert.equal(await pg.locator('.jobcard').count(),2,'examples are left out');await pg.selectOption('#sortSel','old');assert.match(await pg.locator('.jobcard').first().textContent(),/OLD-1/);await shot('n7');
await pg.evaluate(id=>{const s=window.__tjl.state,j=s.jobs.find(x=>x.id===id),m={};window.__tjl.need.of(j).items.forEach(x=>{if(x.st==='need')m[x.n.id]='have';});j.needMarks=Object.assign(j.needMarks||{},m);location.hash='#/job/'+id;},jid);
await pg.getByText('Mark this job Done').click();assert.equal((await J()).status,'done');assert.match(await pg.textContent('#needCard h2'),/Complete/);await shot('n8');
await pg.waitForTimeout(500);await pg.reload();await pg.waitForSelector('#needCard');assert.equal(await meta(),'29 of 29','kept after a restart');
// ---- labels the way people really write them ----
const hit=await pg.evaluate(()=>{const a=window.__tjl,t=(l,cat)=>{const j=a.newJob({});j.photos=[{id:'x',label:l,cat}];return a.need.of(j).items.filter(x=>x.hit).map(x=>x.n.id).join();};
  return [t('Finished Part - buttom edge view'),t('Finished part - top view'),t('A-side Clamps'),t('Water hoses on the bottom of the A-side.'),t('Mold side view (left)'),t('Ejector Rod.'),t('Nozzle tip.'),t('Mold top view'),t('Accessories'),t('anything','moldClamps')];});
assert.deepEqual(hit,['pside','ptop','clamps','hoses','mleft','ejrod','nozzle','mtop','','clamps']);
assert.deepEqual(errors,[]);console.log('Still needed checks passed.');
}catch(e){console.error(e);process.exitCode=1;}finally{await b.close();srv.close();}
})();
