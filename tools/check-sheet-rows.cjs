// v2.11.2 Check sheet rows: one tap checks the Smart Mold Scan rows that are on the machine's sample information sheet,
// leaves rows that are not on the sheet unchecked, and still leaves rows that differ from the job for Allen.
// Needs Playwright.   node tools/check-sheet-rows.cjs
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const ROOT=path.join(__dirname,'..');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.ttf':'font/ttf'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r);});
  s.listen(0,'127.0.0.1',()=>res(s));});}
(async()=>{
const server=await serve(), URL0='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.TJL_CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
try{
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},serviceWorkers:'block'});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.route(/google|gstatic|jsdelivr|cloudflare|staticimgly/,r=>r.abort());
  await page.goto(URL0);await page.waitForFunction(()=>!!window.__tjl&&!!document.querySelector('#jobList'));
  // rows that are not on the sample sheets are gone from the layouts
  const ids=await page.evaluate(()=>{const P=window.TJLMoldProfiles.profiles,o={};for(const b of ['TMC','Yizumi'])o[b]=P[b].flatMap(s=>s.params.map(p=>p[0]));
    o.cushion=P.TMC.flatMap(s=>s.params).find(p=>p[0]==='tmc_cushion')[3];return o;});
  for(const id of ['yz_heat_act','yz_heat_outp','yz_heat_oil','yz_noz_cf_t','yz_overview_cush','yz_prod_pc','yz_prod_pcl','yz_prod_tsc','yz_inj_stroke','yz_core3_mode','yz_core3_Pressure','yz_core3_Velocity','yz_core3_Position','yz_core3_Time'])assert.ok(!ids.Yizumi.includes(id),id+' is not in the Yizumi layout');
  assert.equal(ids.Yizumi.length,88);assert.equal(ids.TMC.length,87);
  // an Actual / Set pair shows only the box the sheet leaves blank; heating has the sheet's 7 zones
  const cols=await page.evaluate(()=>{const P=window.TJLMoldProfiles.profiles.Yizumi.flatMap(s=>s.params),c=id=>P.find(p=>p[0]===id)[3];
    return {protect:c('yz_protect'),cyc:c('yz_overview_cyc'),mct:c('yz_overview_mct'),bk:c('yz_noz_bk_t'),heat:c('yz_heat_set'),pos:c('yz_protect_pos')};});
  assert.deepEqual(cols.protect,[null,'Set']);assert.deepEqual(cols.cyc,[null,'Set']);assert.deepEqual(cols.mct,[null,'Max']);assert.deepEqual(cols.bk,[null,'Set']);
  assert.deepEqual(cols.heat,['1','2','3','4','5','6','7',null]);assert.deepEqual(cols.pos,['From','To']);
  assert.deepEqual(ids.cushion,['Low limit','High limit',null],'TMC cushion shows Low / High only');
  for(const id of ['yz_heat_set','yz_heat_tolH','yz_noz_cf_p','yz_noz_bk_t','yz_core2_Time'])assert.ok(ids.Yizumi.includes(id),id+' is still there');

  // A Yizumi job with one value already set differently, and a Yizumi heating + nozzle screen read
  const run=(brand,results,pre)=>page.evaluate(([brand,results,pre])=>{
    const a=window.__tjl,j=a.newJob({toolNumber:'T-'+brand,partName:'Sheet test',machineType:brand});
    if(pre){j.machineSettings=j.machineSettings||{};j.machineSettings.profile=brand;j.machineSettings.rows=j.machineSettings.rows||{};Object.assign(j.machineSettings.rows,pre);}
    a.state.jobs.unshift(j);a.saveJobs();a.state.scanTarget={jobId:j.id,smart:true};
    const M=a.msTest.reviewModel(results,j);a.msTest.open(M);return j.id;},[brand,results,pre]);
  const sl=(o)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{v:String(v),c:0.95}]));
  const heat={};for(let i=0;i<8;i++){heat['set.'+i]=400+i;heat['act.'+i]=395+i;heat['tolH.'+i]=20;heat['tolL.'+i]=20;heat['outp.'+i]=30+i;}
  heat['stby.0']=300;
  const noz={'cf.0':1200,'cf.1':40,'cf.2':1.5,'cf.3':2.0,'bk.0':900,'bk.1':30,'bk.2':0.8,'bk.3':1.0};
  const jid=await run('Yizumi',[{kind:'screen',screen:{id:'yz-heat',title:'Heating'},slots:sl(heat),found:40,total:40,notes:'Mold temp 120',noteConf:0.9},
                                {kind:'screen',screen:{id:'yz-nozzle',title:'Nozzle'},slots:sl(noz),found:8,total:8}],
                     {yz_heat_standby:{vals:['250']}});
  await page.locator('#msSheetBtn').waitFor();
  const sel=()=>page.evaluate(()=>Object.fromEntries(window.__tjl.state.modal.ms.rows.filter(r=>r.smart).map(r=>[r.id,r.selected])));
  let s0=await sel();assert.ok(Object.values(s0).every(v=>v===false),'Smart rows all start unchecked, as before');
  for(const id of ['yz_heat_act','yz_heat_outp','yz_noz_cf_t'])assert.ok(!(id in s0),id+' is not offered in the review');
  await page.locator('#msSheetBtn').click();await page.locator('#msSheetResult').waitFor();
  let s1=await sel();
  for(const id of ['yz_heat_set','yz_heat_tolH','yz_heat_tolL','yz_noz_cf_p','yz_noz_cf_v','yz_noz_bk_p','yz_noz_bk_v','yz_noz_bk_t'])assert.equal(s1[id],true,id+' is on the sheet → checked');
  assert.equal(s1.yz_heat_standby,false,'the job already has a different standby value → left for Allen');
  const txt=await page.locator('#msSheetResult').innerText();
  assert.match(txt,/8 sheet rows checked/);assert.match(txt,/1 row left for you: the job already has a different value/);
  await page.locator('[data-act="rvApply"]').click();
  await page.waitForFunction(()=>!window.__tjl.state.modal||window.__tjl.state.modal.type!=='review');
  const saved=await page.evaluate(id=>window.__tjl.state.jobs.find(x=>x.id===id).machineSettings.rows,jid);
  assert.deepEqual(saved.yz_heat_set.vals.slice(0,8),['400','401','402','403','404','405','406',''],'zones 1-7 saved; there is no zone 8 on the sheet');
  assert.deepEqual(saved.yz_noz_bk_t.vals.slice(0,2),['','1'],'only the Set time is saved, not the machine reading');
  for(const id of ['yz_heat_act','yz_heat_outp','yz_noz_cf_t'])assert.ok(!saved[id]||!(saved[id].vals||[]).some(Boolean),id+' not saved');
  assert.equal(saved.yz_heat_standby.vals[0],'250','the existing value was not overwritten');

  // TMC: the cushion Actual box is not read; Low / High are
  const tid=await run('TMC',[{kind:'screen',screen:{id:'tmc-inject',title:'Injection'},slots:sl({cushL:0.1,cushH:0.4,cushA:0.25,hspd:30,'hP1':500}),found:5,total:5}]);
  await page.locator('#msSheetBtn').click();await page.locator('#msSheetResult').waitFor();
  const cush=await page.evaluate(()=>window.__tjl.state.modal.ms.rows.find(r=>r.id==='tmc_cushion'));
  assert.equal(cush.selected,true);assert.deepEqual(cush.vals,['0.1','0.4','']);
  await page.locator('[data-act="rvApply"]').click();
  await page.waitForFunction(()=>!window.__tjl.state.modal||window.__tjl.state.modal.type!=='review');
  assert.deepEqual((await page.evaluate(id=>window.__tjl.state.jobs.find(x=>x.id===id).machineSettings.rows.tmc_cushion.vals,tid)).slice(0,3),['0.1','0.4','']);

  // an older job with values in the removed rows: they are kept in the job, not shown, and survive a reload and Tidy's plan
  const oid=await page.evaluate(()=>{const a=window.__tjl,j=a.newJob({toolNumber:'T-old',partName:'Old',machineType:'Yizumi'});
    j.machineSettings={profile:'Yizumi',rows:{yz_heat_act:{vals:['390','','','','','','','']},yz_core3_Time:{vals:['2','3']},yz_heat_set:{vals:['400','','','','','','','']}}};
    a.state.jobs.unshift(j);a.saveJobs();return j.id;});
  await page.goto(URL0+'#/job/'+oid);await page.waitForTimeout(800);
  await page.goto(URL0);await page.waitForFunction(()=>!!window.__tjl&&!!document.querySelector('#jobList'));
  const old=await page.evaluate(id=>window.__tjl.state.jobs.find(x=>x.id===id).machineSettings.rows,oid);
  assert.deepEqual(old.yz_heat_act.vals.slice(0,1),['390'],'old value kept');assert.deepEqual(old.yz_core3_Time.vals.slice(0,2),['2','3'],'old Core 3 value kept');

  // a job whose machine type is not set: no button
  await page.evaluate(()=>{const a=window.__tjl,j=a.newJob({toolNumber:'T-none'});a.state.jobs.unshift(j);a.state.scanTarget={jobId:j.id,smart:true};a.msTest.open(a.msTest.reviewModel([],j));});
  assert.equal(await page.locator('#msSheetBtn').count(),0);
  await ctx.close();
  assert.deepEqual(errors,[],'no page errors');
  console.log('Check sheet rows passed: only sample-sheet fields are in the layouts and get checked; older values are kept; differing rows left for review.');
}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
