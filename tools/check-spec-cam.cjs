// Spec Photos Camera checks: the main app's worker no longer answers for it, it opens on a weak or missing signal,
// a photo the phone can't store is reported, and an interrupted upload resumes by itself to the confirmed part.
// Needs Playwright. The Apps Script is replaced by a stand-in; nothing leaves this machine.
//   node tools/check-spec-cam.cjs
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const ROOT=path.join(__dirname,'..');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.ttf':'font/ttf'};
const net={mode:'ok'};   // ok | slow (answers after 25 s) | down (drops the connection)
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(net.mode==='down'){q.socket.destroy();return;}
  const go=()=>{if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}
    r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r);};
  if(net.mode==='slow')setTimeout(go,25000);else go();});
  s.listen(0,'127.0.0.1',()=>res(s));});}
(async()=>{
const server=await serve(), BASE='http://127.0.0.1:'+server.address().port+'/', URL0=BASE+'spec-cam/';
const browser=await chromium.launch({executablePath:process.env.TJL_CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const errors=[];
// stand-in for the Apps Script
const api={down:false,posts:[],reject:''};
const apiRoute=async(route)=>{const r=route.request();
  if(api.down)return route.abort('internetdisconnected');
  if(r.method()==='GET')return route.fulfill({json:{ok:true,parts:['Dekko','Closet Flange']}});
  const b=JSON.parse(r.postData());assert.equal(b.key,'test-key');assert.match(b.dataUrl,/^data:image\/jpeg;base64,/);
  if(api.reject)return route.fulfill({json:{ok:false,error:api.reject}});
  api.posts.push({part:b.part,id:b.id});return route.fulfill({json:{ok:true,folderName:b.part,folderUrl:'https://drive.example/'+encodeURIComponent(b.part)}});};
try{
  // ---------- A. with the main app installed, each page gets its own files ----------
  {
    const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
    const page=await ctx.newPage();
    await page.route(/google|gstatic|jsdelivr|cloudflare|staticimgly/,r=>r.abort());
    await page.goto(BASE);await page.waitForFunction(()=>!!window.__tjl);
    await page.evaluate(async()=>{await navigator.serviceWorker.ready;for(let i=0;i<100&&!navigator.serviceWorker.controller;i++)await new Promise(r=>setTimeout(r,100));if(!navigator.serviceWorker.controller)throw Error('main worker did not take control');});
    await page.goto(URL0);assert.equal(await page.title(),'Spec Photos Camera','first visit shows Spec Photos, not the main app');
    await page.goto(BASE);assert.equal(await page.title(),'Tooling Job Log','the main app still opens as itself');
    await page.goto(BASE);assert.equal(await page.title(),'Tooling Job Log');
    await ctx.close();
  }
  // ---------- B. opens on a weak signal and with no signal ----------
  {
    const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
    const page=await ctx.newPage();page.on('pageerror',e=>errors.push('B: '+e.message));
    await page.route('https://script.google.com/**',apiRoute);
    const ready=()=>page.locator('#keyIn').waitFor({timeout:12000});
    await page.goto(URL0);await ready();
    await page.evaluate(async()=>{await navigator.serviceWorker.ready;for(let i=0;i<100&&!navigator.serviceWorker.controller;i++)await new Promise(r=>setTimeout(r,100));if(!navigator.serviceWorker.controller)throw Error('worker did not take control');});
    net.mode='slow';let t=Date.now();await page.reload();await ready();let ms=Date.now()-t;assert.ok(ms<9000,'weak signal: opened from the saved copy in '+ms+' ms');
    net.mode='down';t=Date.now();await page.reload();await ready();assert.ok(Date.now()-t<9000,'no signal: opened from the saved copy');
    net.mode='ok';
    const man=JSON.parse(fs.readFileSync(path.join(ROOT,'spec-cam/manifest.webmanifest'),'utf8'));
    for(const i of man.icons)assert.ok(fs.existsSync(path.join(ROOT,'spec-cam',i.src)),'icon exists: '+i.src);
    await ctx.close();
  }
  // ---------- C. waiting photos ----------
  {
    const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},serviceWorkers:'block',permissions:['camera']});
    const page=await ctx.newPage();page.on('pageerror',e=>errors.push('C: '+e.message));
    await page.addInitScript(()=>{window.__persist=0;try{Object.defineProperty(navigator,'storage',{configurable:true,value:{persist:()=>{window.__persist++;return Promise.resolve(true);}}});}catch(e){}});
    await page.route('https://script.google.com/**',apiRoute);
    const pic=path.join(ROOT,'icons/icon-192.png');
    const queued=()=>page.evaluate(()=>new Promise((res,rej)=>{const r=indexedDB.open('specCamQueue',1);r.onsuccess=()=>{const q=r.result.transaction('q').objectStore('q').getAll();q.onsuccess=()=>{r.result.close();res(q.result.map(x=>({id:x.id,part:x.part||''})));};q.onerror=()=>rej(q.error);};r.onerror=()=>rej(r.error);}));
    await page.goto(URL0+'#key=test-key');await page.locator('#cam.on').waitFor();
    assert.equal(new URL(page.url()).hash,'','the key is removed from the address');
    // two photos from the gallery are stored on the phone, and the phone is asked to protect them
    await page.locator('#gal').setInputFiles([pic,pic]);await page.locator('#review.on').waitFor();
    let q=await queued();assert.equal(q.length,2);assert.deepEqual(q.map(x=>x.part),['',''],'not tied to a part until Upload is tapped');
    assert.equal(await page.evaluate(()=>window.__persist),1,'storage protection requested');
    // no signal: Upload ties them to the part and keeps them
    api.down=true;await page.locator('#part').fill('Dekko');await page.locator('#upload').click();
    await page.getByText(/2 photos kept on this phone/).waitFor({timeout:20000});
    q=await queued();assert.deepEqual(q.map(x=>x.part),['Dekko','Dekko'],'the confirmed part is saved with each waiting photo');
    const ids=q.map(x=>x.id).sort();
    // a photo taken afterwards for something else is NOT tied to that part
    await page.locator('#back').click();await page.locator('#gal').setInputFiles([pic]);await page.locator('#review.on').waitFor();
    // the page is closed and opened again with the signal still gone: everything is still there
    await page.reload();await page.getByText(/3 photos were still waiting/).waitFor();
    assert.equal((await queued()).length,3);assert.equal(api.posts.length,0);
    // signal back: the two confirmed photos go up by themselves, with the same one-time ids; the third waits for a part name
    api.down=false;await page.evaluate(()=>window.dispatchEvent(new Event('online')));
    await page.getByText(/2 saved to Dekko/).waitFor({timeout:20000});
    assert.deepEqual(api.posts.map(p=>p.part),['Dekko','Dekko']);assert.deepEqual(api.posts.map(p=>p.id).sort(),ids,'same one-time ids as the first try');
    q=await queued();assert.equal(q.length,1);assert.equal(q[0].part,'');
    assert.equal(await page.locator('#upload').innerText(),'⬆ Upload 1 photo');
    // the list of existing parts, which could not load without a signal, is fetched now (other real parts must not look new)
    await page.waitForFunction(()=>document.querySelectorAll('#parts option').length===2);
    // the server says no (bad key): shown, and not retried by itself
    api.reject='bad key';await page.locator('#part').fill('Closet Flange');await page.locator('#upload').click();
    await page.getByText(/bad key — 1 left/).waitFor();const n=api.posts.length;
    await page.evaluate(()=>window.dispatchEvent(new Event('online')));await page.waitForTimeout(2500);assert.equal(api.posts.length,n);
    api.reject='';await page.locator('#upload').click();await page.getByText(/1 saved to Closet Flange/).waitFor();
    assert.equal((await queued()).length,0);
    // the phone can't store a photo: a warning, and the photo is still there to upload
    await page.evaluate(()=>{IDBObjectStore.prototype.put=function(){throw new DOMException('full','QuotaExceededError');};});
    await page.locator('#back').click();await page.locator('#gal').setInputFiles([pic]);
    await page.getByText(/could not store that photo/).waitFor();
    await page.locator('#review.on').waitFor();assert.equal(await page.locator('#upload').innerText(),'⬆ Upload 1 photo');
    await page.locator('#part').fill('Dekko');await page.locator('#upload').click();await page.getByText(/1 saved to Dekko/).waitFor();
    await ctx.close();
  }
  assert.deepEqual(errors,[],'no page errors');
  console.log('Spec Photos checks passed: own page with the main app installed, weak-signal start, save warning, upload resume.');
}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
