// v2.22.0 settings for each machine: TMC 4, TMC 2 and Yizumi 9 on one job, copy + "not checked", compare, scans and crew entries go to the right machine,
// print, remove + undo, shared-list merge, and the first machine stays where older versions expect it.   node tools/check-machines.cjs   (needs Playwright)
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..'),SHOTS=process.env.TJL_SHOTS||'';
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.ttf':'font/ttf'};
const ERR=[];
(async()=>{
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r);});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const U='http://127.0.0.1:'+srv.address().port+'/';
const b=await chromium.launch({executablePath:process.env.TJL_CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
const c=await b.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'}),pg=await c.newPage(),errors=ERR;pg.on('pageerror',e=>errors.push(e.stack));
await pg.addInitScript(()=>{window.__tjlPhotoAutoMs=1e9;});await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await pg.goto(U);await pg.waitForFunction(()=>!!window.__tjl);
const jid=await pg.evaluate(()=>{const a=window.__tjl,s=a.state,mk=o=>{const j=a.newJob(o);s.jobs.unshift(j);return j;};s.meta.offerCleanup=false;mk({toolNumber:'OTHER',partName:'Other',machineType:'TMC',press:'7'});
  const j=mk({toolNumber:'T-100',partName:'Lid',customer:'C',machineType:'TMC',press:'4'});return j.id;});
const J=()=>pg.evaluate(i=>JSON.parse(JSON.stringify(window.__tjl.state.jobs.find(j=>j.id===i))),jid),shot=async(n,sel)=>{if(SHOTS){if(sel)await pg.evaluate(q=>document.querySelector(q).scrollIntoView({block:'center'}),sel);await pg.waitForTimeout(350);await pg.screenshot({path:path.join(SHOTS,n+'.png')});}};
await pg.evaluate(id=>{location.hash='#/job/'+id;},jid);await pg.waitForSelector('#msCard');
// 25 TMC settings on the first machine, typed in the real boxes
await pg.evaluate(()=>{document.querySelectorAll('#msCard .ms-sec').forEach(x=>x.classList.add('open'));const seen={};let n=0;document.querySelectorAll('#msCard input.msv').forEach(i=>{const id=i.dataset.msv;if(seen[id]||n>=25)return;seen[id]=1;n++;i.value=String(100+n);i.dispatchEvent(new Event('input',{bubbles:true}));});});
let j=await J();const ids=Object.keys(j.machineSettings.rows);assert.equal(ids.length,25);assert.equal(j.mach,undefined);const first=ids[0],v=(m,id)=>m.machineSettings.rows[id].vals.find(Boolean);
// ---- add TMC 2 with a copy ----
await shot('m1','#machBox');
// a recent machine on a job that already has settings asks first; "wrong number" keeps the settings
await pg.click('#machBox [data-act="pickMachine"][data-n="7"]');assert.match(await pg.textContent('.sheet'),/Add TMC 7 as another machine/);await shot('m8');await pg.click('[data-act="mmWhichFix"]');j=await J();assert.equal(j.press,'7');assert.equal(Object.keys(j.machineSettings.rows).length,25);await pg.fill('#h_press','4');await pg.keyboard.press('Tab');
await pg.click('[data-act="mmAdd"]');await pg.fill('#mmNo','4');await pg.click('[data-act="mmAddGo"]');assert.match(await pg.textContent('#mmErr'),/already on this job/);
await pg.fill('#mmNo','2');await shot('m2');await pg.click('[data-act="mmAddGo"]');await pg.waitForSelector('.mm-b.on');
j=await J();assert.equal(j.press,'4');assert.equal(j.mach.length,1);assert.equal(j.mach[0].name,'TMC 2');assert.deepEqual(Object.keys(j.mach[0].machineSettings.rows).sort(),ids.slice().sort());
assert.match(await pg.textContent('#mmCopied'),/25 numbers copied from TMC 4/);assert.equal(await pg.locator('#msCard .mm-un').count(),25);assert.equal(await pg.inputValue('#h_press'),'2');await shot('m3','#msCard');
// change one number on TMC 2: TMC 4 keeps its own
await pg.evaluate(id=>{document.querySelectorAll('#msCard .ms-sec').forEach(x=>x.classList.add('open'));const i=document.querySelector('#msCard input[data-msv="'+id+'"]');i.focus();i.value='999';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));},first);
j=await J();assert.equal(v(j,first),'101');assert.equal(v(j.mach[0],first),'999');assert.match(await pg.textContent('#mmCopied'),/24 numbers/);assert.match(await pg.textContent('.mm-b.on'),/TMC 2.*24 not checked/);
// ---- compare ----
await pg.click('[data-act="mmCmp"]');assert.match(await pg.textContent('.sheet'),/1 different, 24 the same/);assert.equal(await pg.locator('.mm-cmp .df').count(),1);await pg.click('[data-act="mmCmpAll"]');assert.equal(await pg.locator('.mm-cmp tbody tr:not(.gp)').count(),25);await shot('m4');await pg.click('.sheet .actions [data-act="closeModal"]');
// checklist: not done until the copied numbers are checked
const ms=()=>pg.evaluate(i=>window.__tjl.need.of(window.__tjl.state.jobs.find(j=>j.id===i)).items.find(x=>x.n.id==='ms').st,jid);assert.equal(await ms(),'need');await pg.click('[data-act="mmChecked"]');assert.equal(await ms(),'done');assert.equal(await pg.locator('#msCard .mm-un').count(),0);
// ---- Yizumi 9 starts blank and has its own sheet ----
await pg.click('[data-act="mmAdd"]');await pg.click('.sheet [data-act="mmType"][data-t="Yizumi"]');assert.match(await pg.textContent('.sheet'),/nothing to copy/);await pg.fill('#mmNo','9');await pg.click('[data-act="mmAddGo"]');await pg.waitForFunction(()=>document.querySelectorAll('#machBox .mm-b').length===3);
assert.match(await pg.textContent('#msCard'),/Yizumi 9/);assert.equal(await ms(),'need');await pg.click('[data-act="needTog"][data-g="set"]');assert.match(await pg.textContent('#needCard'),/Yizumi 9: none yet/);assert.equal(await pg.locator('#machBox [data-act="pickMachine"]').count(),0,'no renaming by a tap');await shot('m5','#machBox');
await pg.click('[data-act="mmCmp"]');assert.match(await pg.textContent('.sheet'),/can’t be lined up/);await pg.click('.sheet .actions [data-act="closeModal"]');
// setup photos remember the machine; printing takes the chosen machine's
const P=await pg.evaluate(i=>{const a=window.__tjl,raw=a.state.jobs.find(j=>j.id===i),y=a.mm.cur();y.photos.push({id:'ph1',label:'hoses',cat:'waterHoses'},{id:'ph2',label:'Mold top view'});a.touch?a.touch(y):0;return y===a.mm.cur()&&raw.photos.length;},jid);assert.equal(P,2);
await pg.click('[data-act="setStatus"][data-v="setup"]');j=await J();assert.equal(j.photos[0].mach,j.mach[1].id);assert.equal(j.photos[1].mach,undefined);
const print=id=>pg.evaluate(([i,id])=>{const a=window.__tjl,v=a.mm.view(a.state.jobs.find(j=>j.id===i),id),p=a.mm.printJob(v);return {ph:p.photos.map(x=>x.id),mm:p._mm,n:(a.mm.print(p)||{groups:[]}).groups.reduce((s,g)=>s+g.rows.length,0)};},[jid,id]);
assert.deepEqual(await print('main'),{ph:['ph2'],mm:'TMC 4',n:25});assert.deepEqual(await print(j.mach[1].id),{ph:['ph1','ph2'],mm:'Yizumi 9',n:0});
// ---- each machine has its own set of setup photos; mold photos are shared ----
const jpg=Buffer.from(await pg.evaluate(()=>{const k=document.createElement('canvas');k.width=800;k.height=600;const g=k.getContext('2d');g.fillStyle='#456';g.fillRect(0,0,800,600);return k.toDataURL('image/jpeg').split(',')[1];}),'base64'),img={name:'a.jpg',mimeType:'image/jpeg',buffer:jpg};
await pg.evaluate(i=>{const j=window.__tjl.state.jobs.find(j=>j.id===i);j.photos=[];},jid);
const mach=async n=>{await pg.locator('#machBox .mm-b',{hasText:n}).click();},need=async()=>pg.evaluate(i=>window.__tjl.need.of(window.__tjl.state.jobs.find(j=>j.id===i)).items.find(x=>x.n.id==='hoses').st,jid);
const add=async()=>{const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('.sheet [data-act="needAdd"][data-m="lib"]')]);const n=(await J()).photos.length;await fc.setFiles(img);await pg.waitForFunction(([i,n])=>window.__tjl.state.jobs.find(j=>j.id===i).photos.length>n,[jid,n]);await pg.waitForFunction(()=>!document.querySelector('.sheet'));};
await pg.evaluate(()=>{window.scrollTo(0,0);});await pg.waitForTimeout(100);await mach('TMC 4');await pg.click('[data-act="needTog"][data-g="setup"]');assert.match(await pg.locator('.nd-i:has([data-id="hoses"])').textContent(),/Missing for TMC 4, TMC 2, Yizumi 9/);
for(const m of ['TMC 4','TMC 2','Yizumi 9']){assert.equal(await need(),'need');await pg.click('[data-act="needGo"][data-id="hoses"]');assert.match(await pg.textContent('.sheet h3'),new RegExp('Water hoses.*'+m));await add();}
assert.equal(await need(),'done');j=await J();assert.deepEqual(j.photos.map(p=>[p.cat,p.mach]),[['waterHoses','main'],['waterHoses',j.mach[0].id],['waterHoses',j.mach[1].id]]);
await pg.evaluate(i=>{const a=window.__tjl,j=a.state.jobs.find(j=>j.id===i);j.photos.push(Object.assign({},j.photos[0],{id:'top',label:'Mold top view'}));delete j.photos[3].cat;delete j.photos[3].mach;},jid);await mach('TMC 2');
assert.equal(await pg.locator('#photosCard .ph').count(),2,'its own hoses and the shared mold photo');assert.match(await pg.textContent('#photosCard'),/2 setup photos belong to the other machines/);assert.match(await pg.textContent('#spCard .meta'),/TMC 2 · 1 of/);await shot('m9','#spCard');
const own=await pg.evaluate(i=>window.__tjl.state.jobs.find(j=>j.id===i).photos[1].id,jid);
// the section page has the machines too; move the photo to every machine
await pg.locator('#spCard .sp-row',{hasText:'Water hoses'}).click();await pg.waitForFunction(()=>!document.querySelector('#photosCard')&&document.querySelector('.photogrid'));assert.equal(await pg.locator('.photogrid .ph').count(),1);await shot('m10');await pg.locator('.photogrid .ph').click();await pg.click('#spMoveBtn');await pg.selectOption('#spMach','all');await shot('m11');await pg.click('[data-act="spMoveGo"]');
await pg.locator('.mm-b',{hasText:'TMC 4'}).click();assert.equal(await pg.locator('.photogrid .ph').count(),2);await pg.click('[data-act="toastAct"]');j=await J();assert.equal(j.photos.find(p=>p.id===own).mach,j.mach[0].id);
await pg.evaluate(id=>{location.hash='#/job/'+id;},jid);await pg.waitForSelector('#machBox');
// print screen: pick the machine there
await pg.evaluate(id=>{location.hash='#/job/'+id+'/print';},jid);await pg.waitForSelector('#printArea');await pg.locator('.mm-b',{hasText:'TMC 2'}).click();await pg.waitForFunction(()=>/TMC 2/.test(document.querySelector('#printArea').textContent)&&/999/.test(document.querySelector('#printArea').textContent));assert.match(await pg.inputValue('#pdfNameInp'),/TMC 2/);await shot('m6');
// ---- job list: every machine is on the card, and a machine's list opens that machine ----
await pg.evaluate(()=>{location.hash='#/';});await pg.waitForSelector('#jobList');assert.match(await pg.locator('.jobcard',{hasText:'Lid'}).textContent(),/TMC 4.*TMC 2.*Yizumi 9/);await shot('m7');
await pg.click('[data-act="fPress"][data-v="Yizumi|9"]');assert.equal(await pg.locator('.jobcard').count(),1);await pg.locator('.jobcard').click();await pg.waitForSelector('#msCard');assert.match(await pg.textContent('#machBox .mm-b.on'),/Yizumi 9/);
// ---- a crew entry from a machine: known one, and one the job doesn't have yet ----
const crew=(type,no,val)=>pg.evaluate(async([i,type,no,val,row])=>{const a=window.__tjl.mm,it={cj:{toolNumber:'T-100',partName:'Lid',machineType:type,machineNumber:no,values:[{key:'ms:'+row,value:{vals:[val]}}],photos:[]},target:i,dec:{},blobs:{},from:'Pat'};const w=a.crew(it,window.__tjl.state.jobs.find(j=>j.id===i)),plan=a.plan(it).map(r=>r.id+':'+r.st);await a.apply(it);return {w,plan};},[jid,type,no,val,first]);
let r=await crew('TMC','2','500');assert.equal(r.w.id,j.mach[0].id);assert(r.plan.includes('ms:'+first+':conflict'));j=await J();assert.equal(v(j,first),'101');assert.equal(v(j.mach[0],first),'999','a different value waits for you');
r=await crew('TMC','8','321');assert.equal(r.w.no,'8');j=await J();assert.equal(j.mach.length,3);assert.equal(j.mach[2].name,'TMC 8');assert.equal(v(j.mach[2],first),'321');assert.equal(j.mach[2].settingsLog.length,1);assert.equal(v(j,first),'101');assert.equal(j.press,'4');
// ---- removing the first machine moves the next one up; undo puts all back ----
await pg.evaluate(()=>{location.hash='#/';});await pg.waitForSelector('#jobList');await pg.evaluate(id=>{location.hash='#/job/'+id;},jid);await pg.waitForSelector('#machBox');await pg.locator('#machBox .mm-b',{hasText:'TMC 4'}).click();const was=await J();
await pg.click('[data-act="mmDel"]');await pg.click('[data-act="confirmOk"]');j=await J();assert.equal(j.press,'2');assert.equal(v(j,first),'999');assert.equal(j.mach.length,2);assert.deepEqual(j.photos.map(p=>p.mach),['main',j.mach[0].id,undefined],'its own photos went, the next machine kept its own');await pg.click('[data-act="toastAct"]');j=await J();delete j.updatedAt;delete was.updatedAt;assert.deepEqual(j,was);
// ---- kept after a restart; a backup of the job holds every machine ----
await pg.evaluate(()=>window.__tjl.store.flush());await pg.reload();await pg.waitForFunction(()=>!!window.__tjl&&window.__tjl.state.jobs.length);j=await J();assert.deepEqual(j.mach.map(m=>m.name),['TMC 2','Yizumi 9','TMC 8']);assert.equal(v(j.mach[0],first),'999');
// ---- two people, two machines of the same job, at the same time: both changes stay ----
const T=fs.readFileSync(path.join(ROOT,'team.js'),'utf8'),src=T.slice(T.indexOf('  function sorted('),T.indexOf('  /* ---------- what changed'));const merge=new Function(src+';return merge;')();
const A=JSON.parse(JSON.stringify(j)),B=JSON.parse(JSON.stringify(j));A.machineSettings.rows[first].vals[0]='A';B.mach[0].machineSettings.rows[first].vals[0]='B';const M=merge(j,A,B);assert.equal(v(M,first),'A');assert.equal(v(M.mach[0],first),'B');
assert.deepEqual(errors,[]);console.log('check-machines: ok');
}catch(e){console.error(e.message,(b.contexts()[0]&&1)||'',ERR);throw e;}finally{await b.close();srv.close();}
})().catch(e=>{console.error(e);process.exit(1);});
