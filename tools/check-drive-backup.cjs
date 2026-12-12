// v2.10.0 checks: job storage (second copy + larger store), automatic Drive backup, Restore from Drive.
// Needs Playwright. Google Drive is mocked in memory; nothing leaves this machine.
//   node tools/check-drive-backup.cjs            (serves the repository itself)
//   TJL_TEST_URL=http://127.0.0.1:8766/ node tools/check-drive-backup.cjs
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const ROOT=path.join(__dirname,'..');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.ttf':'font/ttf','.css':'text/css'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r);});
  s.listen(0,'127.0.0.1',()=>res(s));});}

// ---- in-memory Google Drive ----
function makeDrive(){
  const D={files:[],n:0,ops:[],fail401:false};
  const FOLDER='application/vnd.google-apps.folder';
  D.match=(q)=>{let L=D.files.filter(f=>!f.trashed);
    let m;const re=/(mimeType|name)='((?:[^'\\]|\\.)*)'|'([^']+)' in parents/g;
    while((m=re.exec(q))){if(m[1]==='mimeType')L=L.filter(f=>f.mimeType===m[2]);else if(m[1]==='name')L=L.filter(f=>f.name===m[2].replace(/\\(.)/g,'$1'));else L=L.filter(f=>(f.parents||[]).includes(m[3]));}
    return L;};
  D.add=(meta,body,mime)=>{const f={id:'F'+(++D.n),name:meta.name,mimeType:meta.mimeType||mime||'application/octet-stream',parents:meta.parents||['root'],createdTime:new Date(Date.now()+D.n).toISOString(),body:body||null,size:body?String(body.length):undefined};D.files.push(f);return f;};
  D.route=async(route)=>{
    const r=route.request(),u=new URL(r.url()),auth=r.headers().authorization;
    D.ops.push(r.method()+' '+u.pathname+(u.searchParams.get('alt')?'?alt=media':''));
    if(D.fail401)return route.fulfill({status:401,json:{error:{message:'Invalid Credentials'}}});
    assert.equal(auth,'Bearer fake-token');
    if(r.method()==='GET'&&u.pathname==='/drive/v3/files'){return route.fulfill({json:{files:D.match(u.searchParams.get('q')||'').map(f=>({id:f.id,name:f.name,size:f.size,createdTime:f.createdTime}))}});}
    if(r.method()==='POST'&&u.pathname==='/drive/v3/files'){const meta=JSON.parse(r.postData());assert.equal(meta.mimeType,FOLDER);const f=D.add(meta);return route.fulfill({json:{id:f.id,name:f.name}});}
    if(r.method()==='POST'&&u.pathname==='/upload/drive/v3/files'){
      const buf=r.postDataBuffer();assert(buf,'upload body visible to the test');
      const ct=r.headers()['content-type'],b='--'+/boundary=(.+)$/.exec(ct)[1];
      const p1=buf.indexOf(b)+b.length+2,p2=buf.indexOf(b,p1),part1=buf.subarray(p1,p2-2),h1=part1.indexOf('\r\n\r\n');
      const meta=JSON.parse(part1.subarray(h1+4).toString('utf8'));
      const q1=p2+b.length+2,q2=buf.lastIndexOf('\r\n'+b+'--'),part2=buf.subarray(q1,q2),h2=part2.indexOf('\r\n\r\n');
      const mime=/Content-Type: ([^\r\n]+)/.exec(part2.subarray(0,h2).toString('latin1'))[1];
      const f=D.add(meta,Buffer.from(part2.subarray(h2+4)),mime);return route.fulfill({json:{id:f.id,name:f.name}});}
    const one=/^\/drive\/v3\/files\/([^/]+)$/.exec(u.pathname);
    if(r.method()==='GET'&&one&&u.searchParams.get('alt')==='media'){const f=D.files.find(x=>x.id===decodeURIComponent(one[1]));if(!f)return route.fulfill({status:404,json:{error:{message:'not found'}}});return route.fulfill({contentType:f.mimeType,body:f.body});}
    return route.fulfill({status:400,json:{error:{message:'unexpected '+r.method()+' '+u.pathname}}});
  };
  D.snaps=()=>D.files.filter(f=>/^tjl-backup-/.test(f.name));
  D.photos=()=>{const ph=D.files.find(f=>f.name==='photos');return ph?D.files.filter(f=>(f.parents||[]).includes(ph.id)):[];};
  return D;
}

(async()=>{
const server=process.env.TJL_TEST_URL?null:await serve();
const URL0=process.env.TJL_TEST_URL||('http://127.0.0.1:'+server.address().port+'/');
const browser=await chromium.launch({executablePath:process.env.TJL_CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
async function phone(D,init){
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    window.__tjlDriveToken=()=>{window.__tokenAsks=(window.__tokenAsks||0)+1;return 'fake-token';};
    // test-only: Chromium hides Blob request bodies from the test's network mock, so send them as bytes
    const of=window.fetch;window.fetch=async(u,o)=>{if(o&&o.body instanceof Blob)o=Object.assign({},o,{body:await o.body.arrayBuffer()});return of(u,o);};
  });
  if(init)await page.addInitScript(init);
  await page.route('https://www.googleapis.com/**',D.route);
  await page.route(/accounts\.google\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|gstatic\.com\/firebasejs/,r=>r.abort());
  const open=async()=>{await page.goto(URL0);await page.waitForFunction(()=>!!window.__tjl&&!!document.querySelector('#jobList'));};
  // leave the app (same site, no app code) so nothing the app does while closing interferes with a storage change
  const away=async()=>{await page.goto(URL0+'icons/favicon-64.png');};
  return {ctx,page,open,away};
}
const addJob=(page,tool,nPhotos)=>page.evaluate(async([tool,n])=>{
  const app=window.__tjl,j=app.newJob({toolNumber:tool,partName:'Part '+tool,customer:'Test Customer',press:'7',machineType:'TMC'});
  for(let i=0;i<n;i++){const id=tool+'_p'+i,blob=new Blob([new Uint8Array(1000+i*37+tool.length).fill(65+i)],{type:'image/jpeg'});
    await new Promise((res,rej)=>{const rq=indexedDB.open('toolingJobLogPhotos',1);rq.onupgradeneeded=()=>rq.result.createObjectStore('photos');rq.onerror=()=>rej(rq.error);rq.onsuccess=()=>{const tx=rq.result.transaction('photos','readwrite');tx.objectStore('photos').put(blob,id);tx.oncomplete=()=>{rq.result.close();res();};tx.onerror=()=>rej(tx.error);};});
    j.photos.push({id,label:'photo '+i,addedAt:new Date().toISOString(),bytes:blob.size,w:10,h:10});}
  j.updatedAt=new Date().toISOString();app.state.jobs.unshift(j);app.saveJobs();return j.id;},[tool,nPhotos]);
const tools=(page)=>page.evaluate(()=>window.__tjl.state.jobs.filter(j=>!j.example).map(j=>j.toolNumber).sort());
const ls=(page,k)=>page.evaluate(k=>localStorage.getItem(k),k);
const settle=(page)=>page.evaluate(()=>new Promise(r=>setTimeout(r,800)).then(()=>window.__tjl.store.flush()));
try{
  // ---------- A. job storage ----------
  let D=makeDrive(),P=await phone(D);
  await P.open();
  assert.equal(await P.page.evaluate(()=>window.__tjl.store.st().mode),'ls');
  await addJob(P.page,'T-100',0);await settle(P.page);
  let copy=await P.page.evaluate(()=>window.__tjl.store.kvGet('jobs'));
  assert.equal(copy.raw,await ls(P.page,'tjl2.jobs'),'second copy matches the working copy');
  await P.open();assert.deepEqual(await tools(P.page),['T-100'],'job survives a reload');
  // the working copy is lost → recovered from the second copy
  await settle(P.page);await P.away();await P.page.evaluate(()=>localStorage.removeItem('tjl2.jobs'));
  await P.open();assert.deepEqual(await tools(P.page),['T-100'],'recovered from the second copy');
  assert.equal(await P.page.evaluate(()=>window.__tjl.store.st().recovered),true);
  assert.ok(await ls(P.page,'tjl2.jobs'),'working copy written back');
  // the working copy is unreadable → recovered as well (never overwritten with an empty list)
  await settle(P.page);await P.away();await P.page.evaluate(()=>localStorage.setItem('tjl2.jobs','{broken'));
  await P.open();assert.deepEqual(await tools(P.page),['T-100'],'recovered from an unreadable working copy');
  await P.ctx.close();

  // localStorage full → jobs move to the larger store and keep saving
  P=await phone(D,()=>{const set=Storage.prototype.setItem;window.__lsFull=false;Storage.prototype.setItem=function(k,v){if(window.__lsFull&&k==='tjl2.jobs')throw new DOMException('full','QuotaExceededError');return set.call(this,k,v);};
    if(sessionStorage.getItem('full')==='1')window.__lsFull=true;});
  await P.open();await addJob(P.page,'T-200',0);await settle(P.page);
  await P.page.evaluate(()=>{sessionStorage.setItem('full','1');window.__lsFull=true;});
  await addJob(P.page,'T-201',0);
  await P.page.waitForFunction(()=>localStorage.getItem('tjl2.jobsIn')==='idb');
  assert.equal(await ls(P.page,'tjl2.jobs'),null,'old working copy removed after the move');
  assert.equal(await P.page.evaluate(()=>window.__tjl.store.st().mode),'idb');
  await P.open();assert.deepEqual(await tools(P.page),['T-200','T-201'],'jobs load from the larger store');
  await addJob(P.page,'T-202',0);await settle(P.page);
  await P.open();assert.deepEqual(await tools(P.page),['T-200','T-201','T-202'],'saves keep working in the larger store');
  // larger store unreadable → stop, never seed sample jobs over real ones
  await P.away();await P.page.evaluate(()=>new Promise((res,rej)=>{const rq=indexedDB.open('toolingJobLogData',1);rq.onsuccess=()=>{const tx=rq.result.transaction('kv','readwrite');tx.objectStore('kv').delete('jobs');tx.oncomplete=()=>{rq.result.close();res();};tx.onerror=()=>rej(tx.error);};}));
  await P.page.goto(URL0);await P.page.getByText('Couldn’t open your saved jobs').waitFor();
  assert.equal(await ls(P.page,'tjl2.jobs'),null,'nothing was written over the missing jobs');
  assert.equal(await P.page.locator('#jobList').count(),0);
  await P.ctx.close();

  // ---------- B. automatic Drive backup ----------
  D=makeDrive();P=await phone(D);await P.open();
  // sample jobs only: nothing is sent
  assert.equal(await P.page.evaluate(()=>window.__tjl.abk.run(true)),null);assert.equal(D.ops.length,0,'sample jobs are never backed up');
  await addJob(P.page,'T-300',2);await addJob(P.page,'T-301',1);
  assert.equal(await P.page.evaluate(()=>window.__tjl.abk.due()),false,'off until Allen turns it on');
  await P.page.goto(URL0+'#/settings');await P.page.locator('#abkOnBox').waitFor();
  await P.page.locator('#abkOnBox').check();
  await P.page.waitForFunction(()=>{const m=window.__tjl.state.meta.abk;return m&&m.lastAt&&!window.__tjl.abk.st().run;});
  assert.equal(D.files.filter(f=>f.name==='Tooling Job Log Backup').length,1);
  assert.equal(D.snaps().length,1);assert.match(D.snaps()[0].name,/^tjl-backup-\d{4}-\d\d-\d\d-\d{4}-2jobs\.json$/);
  assert.deepEqual(D.photos().map(f=>f.name).sort(),['T-300_p0.jpg','T-300_p1.jpg','T-301_p0.jpg']);
  assert.equal(D.photos().find(f=>f.name==='T-300_p1.jpg').body.length,1000+37+5);
  const snap=JSON.parse(D.snaps()[0].body.toString('utf8'));
  assert.equal(snap.app,'tooling-job-log');assert.deepEqual(Object.keys(snap.photos),[]);assert.ok(snap.jobs.some(j=>j.toolNumber==='T-300'));
  let meta=await P.page.evaluate(()=>window.__tjl.state.meta);
  assert.equal(meta.abk.photos,3);assert.ok(meta.lastBackupAt,'counts as a full backup');assert.equal(meta.abk.err,'');
  await P.page.getByText(/Last Drive backup:/).waitFor();
  // nothing changed → nothing uploaded
  let posts=()=>D.ops.filter(o=>o.startsWith('POST')).length,before=posts();
  await P.page.evaluate(()=>window.__tjl.abk.run(true));assert.equal(posts(),before,'second run uploads nothing');
  // a change → a new job file, pictures are not sent again; a new picture is sent once
  await addJob(P.page,'T-302',1);
  await P.page.evaluate(()=>window.__tjl.abk.run(false));
  assert.equal(D.snaps().length,2);assert.equal(D.photos().length,4);assert.equal(posts(),before+2);
  // sign-in ran out and a day has passed → no network, one-tap banner on the job list
  await P.page.evaluate(()=>{const a=window.__tjl;a.abk.st().tok=null;a.state.meta.abk.lastAt=new Date(Date.now()-30*3600000).toISOString();});
  await addJob(P.page,'T-303',0);
  const opsBefore=D.ops.length;
  await P.page.evaluate(()=>{location.hash='#/';});await P.page.locator('#jobList').waitFor();
  await P.page.evaluate(()=>window.__tjl.abk.kick());
  assert.equal(D.ops.length,opsBefore,'no Drive calls without a sign-in');
  await P.page.locator('#abkBanner').waitFor();
  await P.page.locator('#abkBanner button').click();
  await P.page.waitForFunction(()=>!window.__tjl.abk.wantsTap()&&!window.__tjl.abk.st().run);
  assert.equal(D.snaps().length,3);assert.equal(await P.page.locator('#abkBanner').count(),0);
  // Google says the sign-in is no longer valid during a background run → asks for a tap, no error stored
  await P.page.evaluate(()=>{window.__tjl.state.meta.abk.lastAt=new Date(Date.now()-30*3600000).toISOString();});
  D.fail401=true;await P.page.evaluate(()=>window.__tjl.abk.run(false));D.fail401=false;
  assert.equal(await P.page.evaluate(()=>window.__tjl.abk.wantsTap()),true);
  assert.equal(await P.page.evaluate(()=>window.__tjl.state.meta.abk.err),'');
  await P.page.evaluate(()=>window.__tjl.abk.run(true));
  // mobile data: a background run sends the job file, pictures wait
  await P.page.evaluate(()=>{Object.defineProperty(navigator,'connection',{value:{type:'cellular'},configurable:true});});
  await addJob(P.page,'T-304',2);await P.page.evaluate(()=>window.__tjl.abk.run(false));
  assert.equal(D.photos().length,4,'pictures wait for Wi-Fi');assert.equal(await P.page.evaluate(()=>window.__tjl.state.meta.abk.deferred),2);
  await P.page.evaluate(()=>window.__tjl.abk.run(true));assert.equal(D.photos().length,6,'a tap sends them anyway');
  const want=await tools(P.page);
  await P.ctx.close();

  // ---------- C. Restore from Drive on a new phone ----------
  P=await phone(D);await P.open();
  assert.deepEqual(await tools(P.page),[]);
  await P.page.goto(URL0+'#/settings');await P.page.locator('#abkRestoreBtn').click();
  await P.page.getByRole('heading',{name:'Restore from Drive'}).waitFor();
  assert.ok(await P.page.locator('[data-act="abkPick"]').count()>=2,'recent backups are listed');
  assert.match(await P.page.locator('[data-act="abkPick"]').first().innerText(),/5 jobs/);
  await P.page.locator('[data-act="abkPick"]').first().click();
  await P.page.getByRole('heading',{name:'Restore from Drive?'}).waitFor();
  await P.page.getByRole('button',{name:'Restore',exact:true}).click();
  await P.page.getByRole('heading',{name:'Restore complete'}).waitFor();
  assert.deepEqual(await tools(P.page),want,'every job is back');
  assert.equal(await P.page.evaluate(()=>window.__tjl.state.jobs.some(j=>j.example)),false,'untouched samples are dropped');
  const sizes=await P.page.evaluate(async()=>{const out={};for(const id of window.__tjl.abk.blobIds(window.__tjl.state.jobs)){const b=await window.__tjl.getPhoto(id);out[id]=b?[b.size,b.type]:null;}return out;});
  assert.equal(Object.keys(sizes).length,6);
  assert.deepEqual(sizes['T-300_p1'],[1000+37+5,'image/jpeg']);assert.ok(Object.values(sizes).every(Boolean),'every picture is back');
  assert.equal(await P.page.evaluate(()=>window.__tjl.state.meta.abkOn),true);
  await P.page.getByRole('button',{name:'OK',exact:true}).click();
  // restoring again changes nothing and downloads nothing
  const dl=()=>D.ops.filter(o=>/alt=media/.test(o)).length,dl0=dl(),raw0=await P.page.evaluate(()=>window.__tjl.store.raw());
  await P.page.locator('#abkRestoreBtn').click();await P.page.locator('[data-act="abkPick"]').first().click();
  await P.page.getByRole('button',{name:'Restore',exact:true}).click();await P.page.getByRole('heading',{name:'Restore complete'}).waitFor();
  assert.equal(dl(),dl0+1,'only the job file is read again');assert.equal(await P.page.evaluate(()=>window.__tjl.store.raw()),raw0);
  // wrong Google account / nothing there
  const E=makeDrive(),Q=await phone(E);await Q.open();await Q.page.goto(URL0+'#/settings');await Q.page.locator('#abkRestoreBtn').click();
  await Q.page.getByText(/There is no “Tooling Job Log Backup” folder/).waitFor();
  assert.equal(E.files.length,0,'looking for a backup creates nothing');
  await Q.ctx.close();await P.ctx.close();

  assert.deepEqual(errors,[],'no page errors');
  console.log('Job storage, automatic Drive backup and Restore from Drive checks passed.');
}finally{await browser.close();if(server)server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
