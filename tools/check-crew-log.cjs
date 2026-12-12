// Crew Log checks (v2.10.1): opens from the saved copy on a weak signal, entries wait offline and send later,
// the phone's own copy opens when the server can't be reached, a failed save is shown, storage protection is requested,
// and sent photos are tidied only when it is safe.
// Needs Playwright. Firebase is replaced by a small in-memory stand-in; nothing leaves this machine.
//   node tools/check-crew-log.cjs
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const ROOT=path.join(__dirname,'..');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.ttf':'font/ttf'};
const net={mode:'ok',hits:0};   // ok | slow (answers after 25 s) | down (drops the connection)
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);net.hits++;
  if(net.mode==='down'){q.socket.destroy();return;}
  const go=()=>{if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}
    r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r);};
  if(net.mode==='slow')setTimeout(go,25000);else go();});
  s.listen(0,'127.0.0.1',()=>res(s));});}

// ---- in-memory Firebase (only what the Crew Log calls) ----
function fakeFirebase(){
  const docs=window.__fs={}, subs=[], st=window.__st={};
  window.__fbDown=localStorage.getItem('fbDown')==='1';   // lets a check keep Firebase unreachable across a reload
  const fire=()=>subs.slice().forEach(s=>setTimeout(()=>s.run(),0));
  const snap=(p)=>({id:p.split('/').pop(),exists:()=>p in docs,data:()=>docs[p]&&JSON.parse(JSON.stringify(docs[p]))});
  const colSnap=(ref)=>({docs:Object.keys(docs).filter(p=>p.startsWith(ref.path+'/')&&p.slice(ref.path.length+1).indexOf('/')<0).filter(p=>(ref.w||[]).every(w=>docs[p][w.f]===w.v)).map(snap)});
  const offline=()=>{if(window.__fbDown){const e=new Error('offline');e.code='unavailable';return Promise.reject(e);}return null;};
  const user={uid:'u1',email:'pat@example.com',displayName:'Pat Crew',getIdToken:()=>Promise.resolve('id-token')};
  window.__fsSet=(p,d)=>{docs[p]=d;fire();};window.__fsMerge=(p,d)=>{docs[p]=Object.assign({},docs[p],d);fire();};
  docs['config/app']={ownerUid:'owner-uid'};docs['members/u1']={role:localStorage.getItem('revoked')==='1'?'revoked':'viewer',name:'Pat Crew',email:'pat@example.com'};
  docs['jobs/j1']={toolNumber:'T-900',partName:'Test Part',customer:'Test Customer',press:'7',status:'active',data:JSON.stringify({id:'j1',toolNumber:'T-900',partName:'Test Part',customer:'Test Customer',press:'7',machineType:'TMC',status:'active',sections:[],photos:[]})};
  window.TJLFirebase={SDK_VERSION:'fake',getApps:()=>[],initializeApp:(cfg,name)=>({name,options:cfg}),initializeAuth:()=>({}),indexedDBLocalPersistence:{},browserLocalPersistence:{},
    initializeFirestore:()=>({}),memoryLocalCache:()=>({}),getStorage:()=>({}),
    onAuthStateChanged:(a,cb)=>{setTimeout(()=>cb(user),0);return()=>{};},signOut:()=>Promise.resolve(),
    doc:(db,p)=>({path:p}),collection:(db,p)=>({path:p}),query:(c,...w)=>({path:c.path,w}),where:(f,op,v)=>({f,v}),serverTimestamp:()=>Date.now(),
    getDoc:(ref)=>offline()||Promise.resolve(snap(ref.path)),
    setDoc:(ref,d)=>offline()||(docs[ref.path]=JSON.parse(JSON.stringify(d)),fire(),Promise.resolve()),
    updateDoc:(ref,d)=>offline()||(docs[ref.path]=Object.assign({},docs[ref.path],d),fire(),Promise.resolve()),
    onSnapshot:(ref,cb)=>{const s={run:()=>cb(ref.path.indexOf('/')>0&&!ref.w&&ref.path.split('/').length%2===0?snap(ref.path):colSnap(ref))};subs.push(s);setTimeout(()=>s.run(),0);return()=>{const i=subs.indexOf(s);if(i>=0)subs.splice(i,1);};},
    sref:(s,p)=>({path:p}),uploadBytes:(ref,blob)=>offline()||(st[ref.path]=blob.size,Promise.resolve({})),getBlob:()=>Promise.reject(new Error('not used'))};
}

(async()=>{
const server=await serve(), URL0='http://127.0.0.1:'+server.address().port+'/crew-log/';
const browser=await chromium.launch({executablePath:process.env.TJL_CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
try{
  // ---------- A. weak signal: the app opens from the saved copy ----------
  {
    const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
    const page=await ctx.newPage();page.on('pageerror',e=>errors.push('A: '+e.message));
    await page.route(/googleapis\.com|gstatic\.com|google\.com|jsdelivr|cloudflare/,r=>r.abort());
    const signIn=()=>page.getByRole('button',{name:'Sign in',exact:true}).waitFor({timeout:12000});
    await page.goto(URL0);await signIn();
    await page.evaluate(async()=>{await navigator.serviceWorker.register('sw.js',{scope:'./'});await navigator.serviceWorker.ready;
      for(let i=0;i<100&&!navigator.serviceWorker.controller;i++)await new Promise(r=>setTimeout(r,100));if(!navigator.serviceWorker.controller)throw Error('worker did not take control');});
    const cached=await page.evaluate(async()=>{const k=(await caches.keys()).find(k=>k.startsWith('tjl-crewlog-v'));return (await (await caches.open(k)).keys()).length;});
    assert.ok(cached>=15,'the app files are saved for offline use');
    // good signal: the page comes fresh from the network
    let h=net.hits;await page.reload();await signIn();assert.ok(net.hits>h,'good signal: files are fetched fresh');
    // weak signal: the server takes 25 s to answer anything
    net.mode='slow';let t=Date.now();await page.reload();await signIn();let ms=Date.now()-t;
    assert.ok(ms<9000,'weak signal: opened from the saved copy in '+ms+' ms');
    // no signal at all
    net.mode='down';t=Date.now();await page.reload();await signIn();assert.ok(Date.now()-t<9000,'no signal: opened from the saved copy');
    net.mode='ok';await ctx.close();
  }
  // ---------- B. entries, saving and photos (Firebase stand-in) ----------
  {
    const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},serviceWorkers:'block'});
    const page=await ctx.newPage();page.on('pageerror',e=>errors.push('B: '+e.message));
    await page.addInitScript(fakeFirebase);
    await page.addInitScript(()=>{window.__persistAsked=0;try{Object.defineProperty(navigator,'storage',{configurable:true,value:{persisted:()=>Promise.resolve(false),persist:()=>{window.__persistAsked++;return Promise.resolve(true);},estimate:()=>Promise.resolve({})}});}catch(e){}});
    const storageHits=[];
    await page.route('https://firebasestorage.googleapis.com/**',r=>{storageHits.push(decodeURIComponent(new URL(r.request().url()).pathname));return r.fulfill({json:{downloadTokens:'tok123'}});});
    await page.route(/gstatic\.com|google\.com|jsdelivr|cloudflare/,r=>r.abort());
    await page.goto(URL0);
    await page.waitForFunction(()=>window.CrewDemo&&window.CrewDemo.auth.state==='in'&&window.CrewDemo.db&&window.CrewDemo.db.jobs.length===1);
    const D=(fn,arg)=>page.evaluate(fn,arg);
    assert.equal(await D(()=>CrewDemo.job('j1').toolNumber),'T-900');
    // storage protection is requested once the crew member is in
    await page.waitForFunction(()=>CrewDemo.sync.persisted===true);assert.equal(await D(()=>window.__persistAsked),1);
    // no signal: a photo entry is kept on the phone and counted as waiting
    await ctx.setOffline(true);await D(()=>{window.__fbDown=true;});
    const addPhoto=(id)=>D(async(id)=>{const d=CrewDemo;await d.blobPut('b_'+id,new Blob([new Uint8Array(2048)],{type:'image/jpeg'}));
      d.db.entries.push({id,kind:'photo',by:'u1',jobId:'j1',status:'pending',blob:'b_'+id,cat:'other',caption:'clamp',at:Date.now(),changeDate:d.today()});d.save();},id);
    await addPhoto('e1');
    await page.waitForFunction(()=>CrewDemo.sync.err&&CrewDemo.waiting().length===1);
    assert.match(await D(async()=>await CrewDemo.kvGet('db:u1')),/"id":"e1"/,'the unsent entry is saved on this phone');
    assert.equal(await D(()=>Object.keys(window.__fs).filter(k=>k.startsWith('crewEntries/')).length),0);
    await D(()=>CrewDemo.saveNow());await D(()=>localStorage.setItem('fbDown','1'));await ctx.setOffline(false);
    await page.reload();await page.waitForFunction(()=>window.CrewDemo&&CrewDemo.db&&CrewDemo.db.entries.length===1);
    assert.equal(await D(()=>CrewDemo.auth.state),'in','opens from this phone’s copy when the server can’t be reached');
    assert.equal(await D(()=>CrewDemo.auth.verified),false);assert.equal(await D(()=>CrewDemo.db.jobs.length),1,'the jobs are there without a signal');
    assert.equal(await D(()=>CrewDemo.waiting().length),1,'still waiting after the app is closed and reopened');
    assert.ok(await D(async()=>!!(await CrewDemo.blobGet('b_e1'))),'its photo is still on the phone');
    // signal back: it sends by itself, photo first then the entry
    await D(()=>{localStorage.removeItem('fbDown');window.__fbDown=false;window.dispatchEvent(new Event('online'));});
    await page.waitForFunction(()=>CrewDemo.waiting().length===0&&CrewDemo.entry('e1').up===true&&CrewDemo.auth.verified===true,null,{timeout:45000});
    assert.equal(await D(()=>window.__st['crew/u1/e1/e1.jpg']),2048);assert.equal(await D(()=>window.__fs['crewEntries/e1'].status),'pending');
    // a save that fails is shown, and clears once saving works again
    await D(()=>{const d=CrewDemo;window.__kvSet=d.kvSet;d.kvSet=()=>Promise.reject(new Error('QuotaExceededError'));d.db.typed.customer=['x'];d.save();});
    await page.getByText(/couldn’t save your last change/).first().waitFor();
    await D(()=>{CrewDemo.kvSet=window.__kvSet;});
    await page.getByRole('button',{name:'Try saving again'}).first().click();
    await page.waitForFunction(()=>CrewDemo.sync.saveErr==='');assert.equal(await page.getByText(/couldn’t save your last change/).count(),0);
    // tidy: nothing is removed while a photo is unsent, waiting for Allen, or decided less than 14 days ago
    const DAY=86400000,now=Date.now();
    assert.equal(await D(t=>CrewDemo.tidyPhotos(t),now+400*DAY),0,'a photo still waiting for Allen is never removed');
    await addPhoto('e2');await page.waitForFunction(()=>CrewDemo.entry('e2').up===true);
    await D(()=>window.__fsMerge('crewEntries/e1',{status:'accepted',decidedAt:Date.now(),decidedBy:'owner-uid'}));
    await page.waitForFunction(()=>CrewDemo.entry('e1').status==='accepted'&&CrewDemo.entry('e1').decidedBy==='allen');
    assert.equal(await D(t=>CrewDemo.tidyPhotos(t),now+13*DAY),0,'kept for 14 days after the decision');
    assert.equal(await D(t=>CrewDemo.tidyPhotos(t),now+15*DAY),1,'removed 15 days after Allen accepted it');
    assert.equal(await D(()=>CrewDemo.blobGet('b_e1')),null);assert.ok(await D(async()=>!!(await CrewDemo.blobGet('b_e2'))),'the pending photo is still on the phone');
    assert.equal(await D(()=>CrewDemo.entry('e1').cleared),true);
    // the tidied photo is shown from the uploaded copy
    const u=await D(()=>CrewDemo.blobUrl('b_e1'));
    assert.match(u,/crew%2Fu1%2Fe1%2Fe1\.jpg\?alt=media&token=tok123$/);assert.ok(storageHits.some(p=>p.endsWith('/o/crew/u1/e1/e1.jpg')));
    // Allen's own phone is never tidied (his accepted photos still have to go into his crew file)
    await D(()=>{CrewDemo.auth.isOwner=true;CrewDemo.entry('e2').status='accepted';CrewDemo.entry('e2').decidedBy='allen';CrewDemo.entry('e2').decidedAt=1;});
    assert.equal(await D(t=>CrewDemo.tidyPhotos(t),now+400*DAY),0);
    await D(()=>{CrewDemo.auth.isOwner=false;});
    // access taken away: the server still decides, even though this phone remembered the person
    await D(()=>CrewDemo.saveNow());await D(()=>localStorage.setItem('revoked','1'));
    await page.reload();await page.waitForFunction(()=>window.CrewDemo&&CrewDemo.auth.state==='revoked');
    assert.equal(await D(()=>CrewDemo.db),null);assert.equal(await D(()=>CrewDemo.kvGet('access:u1')),null,'remembered access is dropped');
    // and with no signal after that, the local copy no longer opens
    await D(()=>localStorage.setItem('fbDown','1'));await page.reload();
    await page.waitForFunction(()=>window.CrewDemo&&CrewDemo.auth.state==='error');assert.equal(await D(()=>CrewDemo.db),null);
    await ctx.close();
  }
  assert.deepEqual(errors,[],'no page errors');
  console.log('Crew Log checks passed: weak-signal start, offline queue, visible save errors, storage protection, photo tidy.');
}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
