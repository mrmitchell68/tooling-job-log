// v2.13.0 checks: Inserts (own list, kept apart from jobs), photo gallery, insert sheet PDF, backups and restore.
// Needs Playwright. Nothing leaves this machine.
//   node tools/check-inserts.cjs
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const ROOT=path.join(__dirname,'..');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.ttf':'font/ttf','.css':'text/css'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r);});
  s.listen(0,'127.0.0.1',()=>res(s));});}

(async()=>{
const server=await serve(), URL0='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.TJL_CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
async function phone(){
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block',acceptDownloads:true});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.route(/accounts\.google\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|gstatic\.com\/firebasejs|googleapis\.com/,r=>r.abort());
  const open=async(hash)=>{await page.goto(URL0+(hash||''));await page.waitForFunction(()=>!!window.__tjl&&!!document.querySelector('#app').innerHTML);};
  return {ctx,page,open};
}
// a real JPEG made by the browser, so the app's photo path (decode, shrink, store) runs for real
const jpeg=(page,color)=>page.evaluate(c=>{const k=document.createElement('canvas');k.width=640;k.height=480;const g=k.getContext('2d');g.fillStyle=c;g.fillRect(0,0,640,480);g.fillStyle='#fff';g.fillRect(200,150,240,180);return k.toDataURL('image/jpeg',0.8).split(',')[1];},color);
const settle=(page,ms)=>page.waitForTimeout(ms||600);
try{
  let P=await phone(); await P.open();
  const pg=P.page;
  // ---- Jobs screen has the Inserts button; Inserts is its own screen ----
  await pg.click('button[aria-label="Inserts"]'); await pg.waitForSelector('#insSearch');
  assert.match(await pg.textContent('#app'),/No inserts yet/);
  // ---- an empty new insert is dropped when you leave it ----
  await pg.click('[data-act="insNew"]'); await pg.waitForSelector('#ins_pn');
  await pg.click('.back'); await pg.waitForSelector('#insSearch'); await settle(pg);
  assert.equal(await pg.evaluate(()=>window.__tjl.ins.all().length),0,'empty insert removed');
  // ---- fill in an insert; the mold # links the job and fills the customer ----
  await pg.click('[data-act="insNew"]'); await pg.waitForSelector('#ins_pn');
  await pg.fill('#ins_pn','INS-77-A'); await pg.fill('#ins_name','Brass threaded insert');
  await pg.fill('#ins_tool','146-6000-00');
  assert.equal(await pg.inputValue('#ins_cust'),'C.U.E. of WV, LLC','customer filled from the mold job');
  assert.match(await pg.textContent('#insJobLine'),/146-6000-00/);
  await pg.fill('#ins_qty','40'); await pg.fill('#ins_loc','Shelf B2'); await pg.fill('#ins_notes','Load on core pin 2 before each shot.');
  // ---- photo gallery: two photos from the library ----
  const a=await jpeg(pg,'#c0392b'), b=await jpeg(pg,'#1f6feb');
  await pg.setInputFiles('#inPhotoLib',[{name:'a.jpg',mimeType:'image/jpeg',buffer:Buffer.from(a,'base64')},{name:'b.jpg',mimeType:'image/jpeg',buffer:Buffer.from(b,'base64')}]);
  await pg.waitForFunction(()=>document.querySelectorAll('#insPhotos .ph').length===2);
  // caption via the viewer
  await pg.click('#insPhotos .ph >> nth=0'); await pg.waitForSelector('#viewer');
  await pg.click('[data-act="insPhotoCaption"]'); await pg.click('[data-act="insCapChip"][data-v="Markings"]');
  await pg.waitForSelector('#viewer'); assert.match(await pg.textContent('#viewer .vl'),/Markings/);
  await pg.click('[data-act="insPhotoNav"][data-d="1"]'); assert.match(await pg.textContent('#viewer .vl'),/2\/2/);
  await pg.click('[data-act="closeModal"]');
  // jobs are untouched
  const jobsBefore=await pg.evaluate(()=>JSON.stringify(window.__tjl.ins.all().length&&localStorage.getItem('tjl2.jobs')));
  assert(!/INS-77-A/.test(jobsBefore),'insert is not stored in the jobs');
  await settle(pg,800);
  // ---- survives a reload, and the mold job shows it ----
  await P.open('#/');
  let ins=await pg.evaluate(()=>window.__tjl.ins.all());
  assert.equal(ins.length,1); const x=ins[0];
  assert.deepEqual([x.partNumber,x.partName,x.toolNumber,x.customer,x.qty,x.location,x.photos.length,x.photos[0].label],['INS-77-A','Brass threaded insert','146-6000-00','C.U.E. of WV, LLC','40','Shelf B2',2,'Markings']);
  assert(await pg.evaluate(id=>window.__tjl.ins.ref(id),x.photos[0].id),'insert photos count as in use (never cleaned up)');
  assert(await pg.evaluate(id=>window.__tjl.ins.blobIds().includes(id),x.photos[1].id),'insert photos go to the Drive backup');
  const jid=await pg.evaluate(()=>window.__tjl.ins.all()[0].jobId); assert(jid,'linked to the job');
  await P.open('#/job/'+encodeURIComponent(jid)); await pg.waitForSelector('#insCard');
  assert.match(await pg.textContent('#insCard'),/INS-77-A/);
  await pg.click('#insCard .inscard'); await pg.waitForSelector('#ins_pn');
  assert.match(await pg.textContent('.topbar .back'),/146-6000-00/,'back goes to the mold job');
  // search on the list
  await P.open('#/inserts'); await pg.fill('#insSearch','shelf b2'); assert.match(await pg.textContent('#insList'),/INS-77-A/);
  await pg.fill('#insSearch','nothing-like-this'); assert.match(await pg.textContent('#insList'),/No inserts match/);
  // ---- insert sheet PDF (one insert = page 1 with details + photos) ----
  const pdf=await pg.evaluate(async()=>{const b=await window.__tjl.ins.pdf(window.__tjl.ins.all());const t=new TextDecoder('latin1').decode(new Uint8Array(await b.arrayBuffer()));return {type:b.type,size:b.size,pages:(t.match(/\/Type \/Page\b/g)||[]).length,imgs:(t.match(/\/Subtype \/Image/g)||[]).length,txt:/INSERT SHEET/.test(t)&&/INS-77-A/.test(t)&&/Shelf B2/.test(t)};});
  assert.equal(pdf.type,'application/pdf'); assert.equal(pdf.pages,1,'one insert fits on one page'); assert(pdf.imgs>=2,'photos are in the PDF'); assert(pdf.txt,'details are on the sheet');
  // many photos continue on more pages; two inserts each start a new page
  const many=await pg.evaluate(async()=>{const L=window.__tjl.ins.all(), y=JSON.parse(JSON.stringify(L[0])); y.id='copy'; y.photos=[].concat(y.photos,y.photos,y.photos,y.photos,y.photos);
    const b=await window.__tjl.ins.pdf([L[0],y]);const t=new TextDecoder('latin1').decode(new Uint8Array(await b.arrayBuffer()));return (t.match(/\/Type \/Page\b/g)||[]).length;});
  assert(many>=3,'second insert on its own page, extra photos continue ('+many+' pages)');
  // ---- backup file carries inserts + photos; restoring on a new phone brings them back ----
  const bk=await pg.evaluate(async()=>{const o=await window.__tjl.ins.backup();return JSON.stringify(o);});
  const o=JSON.parse(bk); assert.equal(o.inserts.length,1); assert(o.photos[x.photos[0].id],'insert photo in backup');
  const Q=await phone(); await Q.open();
  const r=await Q.page.evaluate(async s=>{const r=await window.__tjl.ins.merge(JSON.parse(s));return r;},bk);
  assert.equal(r.ins,1,'insert restored'); await settle(Q.page,800);
  await Q.open('#/inserts/'+encodeURIComponent(x.id)); await Q.page.waitForSelector('#insPhotos');
  await Q.page.waitForFunction(()=>[...document.querySelectorAll('#insPhotos img')].every(i=>i.src&&i.src.startsWith('blob:')));
  // ---- delete ----
  await pg.goto(URL0+'#/inserts/'+encodeURIComponent(x.id)); await pg.waitForSelector('#ins_pn');
  await pg.click('[data-act="insDelete"]'); await pg.click('[data-act="confirmOk"]'); await pg.waitForSelector('#insSearch');
  await settle(pg); assert.equal(await pg.evaluate(()=>window.__tjl.ins.all().length),0);
  assert.equal(await pg.evaluate(id=>window.__tjl.ins.ref(id),x.photos[0].id),false);
  assert.deepEqual(errors,[],'no page errors');
  console.log('Inserts checks passed (own list, mold link, photo gallery, insert sheet PDF, backup and restore, delete).');
}catch(e){ console.error(e); process.exitCode=1; }
finally{ await browser.close(); server.close(); }
})();
