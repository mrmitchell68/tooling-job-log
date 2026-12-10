// Run against a local server of the repository with Playwright installed. Google Drive calls are mocked.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.TJL_CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'});
const page=await ctx.newPage(), errors=[], ops=[];
page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{window.__tjlDriveToken=(scope)=>{window.testScope=scope;return 'fake-read-token';}});
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAAEAQMAAACTPww9AAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAGUExURYAAgP///1YwPT4AAAABYktHRAH/Ai3eAAAAB3RJTUUH6gwKAxAqQnn6/wAAAAtJREFUCNdjYIAAAAAIAAEvIN0xAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI2LTEyLTEwVDAzOjE2OjQyKzAwOjAwipcWHAAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyNi0xMi0xMFQwMzoxNjo0MiswMDowMPvKrqAAAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjYtMTItMTBUMDM6MTY6NDIrMDA6MDCs349/AAAAAElFTkSuQmCC','base64');
await page.route('https://www.googleapis.com/drive/v3/**',async(route)=>{
 const r=route.request(), u=new URL(r.url());ops.push([r.method(),u.toString()]); assert.equal(r.method(),'GET');assert.equal(r.headers().authorization,'Bearer fake-read-token');
 const j=(obj)=>route.fulfill({json:obj});
 if(u.searchParams.has('alt'))return route.fulfill({contentType:'image/png',body:png});
 const q=u.searchParams.get('q')||'';
 if(q.includes("name='DCT'"))return j({files:[{id:'DCT_ID',name:'DCT'}]});
 if(q.includes("'DCT_ID' in parents"))return j({files:[{id:'PHOTOS_ROOT',name:'Photos'}]});
 if(q.includes("'PHOTOS_ROOT' in parents"))return j({files:[{id:'YES',name:'Sample PT-123'},{id:'BAD',name:'Sample PT-123-WT'},{id:'BAD2',name:'Sample PT-123A'}]});
 assert(u.searchParams.get('q').includes("'YES' in parents"));return j({files:[{id:'photo-a',name:'Sample PT-123 studio.png',mimeType:'image/png',size:'256',sha256Checksum:'a'},{id:'photo-b',name:'Sample PT-123 other.png',mimeType:'image/png',size:'255',sha256Checksum:'b'},{id:'dupe',name:'zz duplicate.png',mimeType:'image/png',size:'256',sha256Checksum:'a'},{id:'oldscreen',name:'Sample - Setup [id].jpg',mimeType:'image/jpeg',size:'255'}]});
});
await page.goto(process.env.TJL_TEST_URL||'http://127.0.0.1:8766/');
await page.waitForFunction(()=>!!window.__tjl);
await page.evaluate(async()=>{
 const app=window.__tjl;
 const pack=[['right','7','moldClamps','Physical clamp'],['wrong','8','waterHoses','Wrong machine'],['screencap','7','nozzleTip','Press screen']];
 const blob=await (await fetch('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAEAQMAAACTPww9AAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAGUExURYAAgP///1YwPT4AAAABYktHRAH/Ai3eAAAAB3RJTUUH6gwKAxAqQnn6/wAAAAtJREFUCNdjYIAAAAAIAAEvIN0xAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI2LTEyLTEwVDAzOjE2OjQyKzAwOjAwipcWHAAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyNi0xMi0xMFQwMzoxNjo0MiswMDowMPvKrqAAAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjYtMTItMTBUMDM6MTY6NDIrMDA6MDCs349/AAAAAElFTkSuQmCC')).blob();
 await new Promise((resolve,reject)=>{let rq=indexedDB.open('toolingJobLogPhotos',1);rq.onupgradeneeded=()=>rq.result.createObjectStore('photos');rq.onerror=()=>reject(rq.error);rq.onsuccess=()=>{let tx=rq.result.transaction('photos','readwrite');for(const x of pack)tx.objectStore('photos').put(blob,x[0]);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);};});
 for(const [id,press,cat,label] of pack){const j=app.newJob({toolNumber:'TOOL-9',partName:'Sample',customer:'Sample Customer',press,machineType:'Yizumi'});const f=app.pfield(j,'part_no');if(!f)throw Error('missing part_no');f.f.value='PT-123';j.photos.push({id,label,cat,driveName:id==="right"?"Sample PT-123 other.png":undefined});app.state.jobs.unshift(j);}
});
await page.getByRole('button',{name:'New job',exact:true}).click();await page.getByRole('button',{name:/Blank process sheet/}).click();
await page.locator('#nfTool').fill('TOOL-9');await page.locator('#nfPart').fill('Sample');await page.locator('#nfPN').fill('PT-123');await page.locator('#nfMach').fill('7');
await page.locator('[data-act="nfType"][data-t="Yizumi"]').click();
await page.getByRole('button',{name:'Create job',exact:true}).click();
await page.getByRole('heading',{name:'Preview suggested photos'}).waitFor();
assert.equal(ops.length,0);
assert.equal(await page.locator('#psCat0').inputValue(),'moldClamps');
assert.equal(await page.locator('#psCat1').count(),0);
const jdat=()=>page.evaluate(()=>{let st=window.__tjl.state;let j=st.jobs.find(j=>j.id===st.route.id);return [j.photos,j.machineSettings,window.__tjl.pfield(j,'part_no').f.value];});
const old=await jdat(); assert.equal(old[0].length,0);assert.equal(old[2],'PT-123');
await page.getByRole('button',{name:'Open DCT / Photos'}).click();
await page.getByText('Sample PT-123 studio.png',{exact:true}).waitFor();
assert.equal(await page.locator('#psCat3').count(),0);
assert.equal(await page.locator('#psCat1').inputValue(),'moldClamps');
assert.equal(await page.evaluate(()=>window.testScope),'https://www.googleapis.com/auth/drive.readonly');
await page.locator('#psPrev0 img').waitFor();await page.locator('#psPrev1 img').waitFor();
await page.locator('#psPrev0 button').click();await page.getByRole('button',{name:'Back to previews'}).click();
await page.locator('#psCat0').selectOption('part');await page.locator('[data-act="psSelect"][data-i="0"]').click();
assert.equal((await jdat())[0].length,0);
await page.getByRole('button',{name:'Cancel',exact:true}).click();
assert.equal((await jdat())[0].length,0);
await page.getByRole('button',{name:'Preview suggested photos'}).click();
if(await page.getByRole('button',{name:'Open DCT / Photos'}).count())await page.getByRole('button',{name:'Open DCT / Photos'}).click();
await page.locator('#psPrev0 img').waitFor();await page.locator('#psPrev1 img').waitFor();
await page.locator('#psCat0').selectOption('part');await page.locator('[data-act="psSelect"][data-i="0"]').click();
await page.getByRole('button',{name:'Add selected (1)',exact:true}).click();
await page.getByRole('heading',{name:'Preview suggested photos'}).waitFor({state:'hidden'});
const j=await jdat();assert.equal(j[0].length,1);assert.equal(j[0][0].suggestSource,'drive:photo-a');assert.equal(j[0][0].label,'Finished part');assert.deepEqual(j[1],old[1]);
assert.equal(await page.evaluate(async id=>!!(await window.__tjl.getPhoto(id)),j[0][0].id),true);
assert.equal(ops.some(x=>x[1].includes('oldscreen')||x[1].includes('dupe')),false);
assert.deepEqual(errors,[]);
console.log('Mobile mock: blank New Job, correct part number and suffix, matching setup only, read-only Drive, previews, cancel, one selected photo, IndexedDB and no settings edits.');
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
