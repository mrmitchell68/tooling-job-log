// v2.25.0 TMC press screens: a made-up photo of a screen (tilted, far away, white reflection, cut off) is found, named and read;
// numbers the two readers don't agree on are red and never saved by "Check all matching"; leaving with nothing checked warns first.
// Needs Playwright.   node tools/check-tmc-screen.cjs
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
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:412,height:870},serviceWorkers:'block'});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.route(/google|gstatic|jsdelivr|cloudflare|staticimgly/,r=>r.abort());
  await page.goto(URL0);await page.waitForFunction(()=>!!window.__tjl&&!!document.querySelector('#jobList'));
  await page.evaluate(()=>{
    // draws a screen from its stored map and the screen font, then "photographs" it: corners = where the screen's corners land in the picture
    window.shoot=async (id,vals,corners,opt)=>{ opt=opt||{}; const a=window.__tjl,K=await a.scr.load(),M=K.maps[id].a,at=K.screens[id].at,W=1280,H=800,S=new Float32Array(W*H);
      for(let y=0;y<H;y++)for(let x=0;x<W;x++)S[y*W+x]=M[(y>>1)*640+(x>>1)];
      const font={};a.scr.font().forEach(t=>{if(/[0-9]/.test(t.ch)&&!font[t.ch])font[t.ch]=t;});
      for(const k in vals){const [r,c,n]=at[k],v=vals[k].padStart(n,' ');for(let i=0;i<n;i++){const t=font[v[i]];if(!t)continue;const w=v[i]==='1'?12:17,o=(c+i)*16+(v[i]==='1'?5:3);for(let y=0;y<22;y++)for(let x=0;x<w;x++)if(t.b[Math.floor(y/22*24)*24+Math.floor(x/w*24)])for(let e=-1;e<2;e++)S[(r*32+3+y)*W+o+x+e]=1;   // the machine's strokes are bold
      }}
      const w=opt.w||1500,h=opt.h||2000,o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d'),I=g.createImageData(w,h),d=I.data;
      // homography photo → screen, from the four corners
      const src=corners,dst=[[0,0],[W,0],[W,H],[0,H]],A=[],b=[];for(let i=0;i<4;i++){const [x,y]=src[i],[u,v]=dst[i];A.push([x,y,1,0,0,0,-u*x,-u*y]);b.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);b.push(v);}
      for(let i=0;i<8;i++){let p=i;for(let j=i;j<8;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];for(let j=0;j<8;j++)if(j!==i){const f=A[j][i]/A[i][i];for(let k=i;k<8;k++)A[j][k]-=f*A[i][k];b[j]-=f*b[i];}}
      const q=b.map((v,i)=>v/A[i][i]);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){const D=q[6]*x+q[7]*y+1,u=(q[0]*x+q[1]*y+q[2])/D,v=(q[3]*x+q[4]*y+q[5])/D;let s=0;if(u>=1&&v>=1&&u<W-2&&v<H-2){const a0=u|0,b0=v|0,p=u-a0,r=v-b0,i=b0*W+a0;s=(S[i]*(1-p)+S[i+1]*p)*(1-r)+(S[i+W]*(1-p)+S[i+W+1]*p)*r;}
        let wh=opt.glare?Math.max(0,1-Math.hypot((x-w*.55)/260,(y-h*.52)/200))*110:0;if(y<h*.05)wh=220;const n=(rnd()-.5)*14,i=(y*w+x)*4;d[i]=Math.min(255,26+s*225+wh+n);d[i+1]=Math.min(255,22+s*165+wh+n);d[i+2]=Math.min(255,14+s*8+wh*1.02+n);d[i+3]=255;}
      g.putImageData(I,0,0);const o2=document.createElement('canvas');o2.width=w;o2.height=h;const g2=o2.getContext('2d');g2.filter='blur(0.8px)';g2.drawImage(o,0,0);return o2; };
    window.readShot=async(id,vals,corners,opt)=>{const c=await shoot(id,vals,corners,opt),r=await window.__tjl.scr.tmc(c);window.__last=r;const s=r.slots||{},o={id:r.screen&&r.screen.id,unknown:!!r.unknown,fit:r.fit,right:0,wrongSure:[],wrong:[],red:0,n:0,cut:0};
      for(const k in vals){const x=s[k];if(!x)continue;o.n++;if(x.state==='cut')o.cut++;else if(x.v===vals[k])o.right++;else{o.wrong.push(k+':'+vals[k]+'>'+x.v);if(x.sure)o.wrongSure.push(k+':'+vals[k]+'>'+x.v);}if(!x.sure)o.red++;}return o;};
  });
  const V={inject:{spd7:'25',spd6:'25',spd5:'35',spd4:'40',spd3:'50',spd2:'60',spd1:'75',pos7:'0100',pos6:'0200',pos5:'0350',pos4:'0400',pos3:'0700',pos2:'1200',ip3:'100',ip2:'110',ip1:'095',mont:'0450',hspd:'20',hP5:'000',hP4:'000',hP3:'005',hP2:'020',hP1:'045',hT5:'0000',hT4:'0000',hT3:'0100',hT2:'0150',hT1:'0200',tprs:'1000',tpos:'0175',ttmr:'0060',cushL:'0020',cushH:'0250'},temp:{},mon:{}};
  'H1 H2 H3 H4 H5 H6 Collar Oil'.split(' ').forEach((z,i)=>{V.temp['tp:'+z+'.set']=String([520,540,530,425,100,100,125,105][i]);V.temp['tp:'+z+'.act']=String([521,544,531,426,105,106,137,112][i]);V.temp['tp:'+z+'.high']='060';V.temp['tp:'+z+'.low']='030';});V.temp['tp:cold']='0060';V.temp['tp:cut']='600';
  Object.assign(V.mon,{'mon:Cycle time':'1500','mon:Mold protect time':'0040','mon:Ejector counter':'0001','mon:Cooling time':'0750','mon:Injection monit. time':'0350','mon:Part counter':'9999','mon:Cavities on mold':'002','mon:Charge monitor time':'2500','mon:Lubrication time':'0200','mon:Air blast delay T.-M.':'0020'});
  const close=[[40,520],[1440,480],[1460,1400],[60,1430]], far=[[250,700],[1130,745],[1118,1290],[262,1258]], off=[[-130,500],[1300,520],[1290,1390],[-120,1400]];
  const show=(t,o)=>console.log(t,o.id,'fit',o.fit,'right',o.right+'/'+o.n,'red',o.red,'cut',o.cut,o.wrong.join(' '));
  for(const [t,id,v,c,opt] of [['close, tilted','tmc-inject',V.inject,close,{}],['far away, white reflection','tmc-inject',V.inject,far,{glare:true}],['temperature','tmc-temp',V.temp,close,{glare:true}],['monitor, far','tmc-monitor',V.mon,far,{}]]){
    const o=await page.evaluate(a=>readShot(...a),[id,v,c,opt]);show(t,o);
    assert.equal(o.id,id,t+': right screen');assert.deepEqual(o.wrongSure,[],t+': nothing wrong is marked as matching');assert.ok(o.right>=o.n*0.8,t+': most numbers right');assert.ok(o.red<o.n*0.75,t+': a good part is settled (the made-up font is not exactly the machine’s)');
  }
  // left edge cut off: the numbers outside the picture are red, the rest is still read
  const cut=await page.evaluate(a=>readShot(...a),['tmc-temp',V.temp,off,{}]);show('cut off',cut);assert.equal(cut.id,'tmc-temp');assert.deepEqual(cut.wrongSure,[]);
  const ej={ejP1:'040',ejP2:'060',ejP3:'060',ejS1:'40',ejS2:'50',ejS3:'95',ejT1:'0100',ejT2:'0350',ejT3:'0570',opP3:'050',opP2:'050',opP1:'050',clP1:'070',clP2:'035',clP3:'150'};
  const cut2=await page.evaluate(a=>readShot(...a),['tmc-ejclamp',ej,off,{}]);show('cut off, clamp',cut2);assert.equal(cut2.id,'tmc-ejclamp');assert.ok(cut2.cut>=2,'numbers off the edge are marked');assert.deepEqual(cut2.wrongSure,[]);
  // not a press screen
  const no=await page.evaluate(async()=>{const c=document.createElement('canvas');c.width=900;c.height=1200;const g=c.getContext('2d');g.fillStyle='#ddd';g.fillRect(0,0,900,1200);g.fillStyle='#c80';g.fillRect(200,300,400,300);return (await window.__tjl.scr.tmc(c)).unknown;});assert.equal(no,true,'an orange box is not a screen');

  // review: one red number, Check all matching leaves it, "It's right" settles it, leaving with nothing checked asks first
  const jid=await page.evaluate(async a=>{await readShot(...a);const r=window.__last,t=window.__tjl,j=t.newJob({toolNumber:'T-1',partName:'Screen test',machineType:'TMC'});t.state.jobs.unshift(j);t.saveJobs();t.state.scanTarget={jobId:j.id,smart:true};
    Object.assign(r.slots.hspd,{v:'20',sure:false,c:.4});Object.assign(r.slots.tprs,{v:'1800',sure:false,eight:true,c:.45});['mont','spd1','spd2','spd3','spd4','spd5','spd6','spd7'].forEach(k=>Object.assign(r.slots[k],{sure:true,state:'read',c:.9}));
    t.msTest.open(t.msTest.reviewModel([r],j));return j.id;},['tmc-inject',V.inject,close,{}]);
  await page.locator('#msSheetBtn').waitFor();assert.match(await page.locator('#msSheetBtn').innerText(),/Check all matching \(\d+\)/);
  const row=id=>page.evaluate(id=>{const r=window.__tjl.state.modal.ms.rows.find(r=>r.id===id);return {sel:r.selected,vals:r.vals};},id);
  await page.locator('[data-act="closeModal"]').first().click();assert.match(await page.locator('#rvLeave').innerText(),/Nothing is checked/);
  await page.locator('[data-act="rvLeaveStay"]').click();assert.equal(await page.locator('#rvLeave').count(),0);
  await page.locator('[data-act="rvApply"]').click();await page.locator('#rvLeave').waitFor();await page.locator('[data-act="rvLeaveCheck"]').click();
  assert.equal((await row('tmc_hold_speed')).sel,false,'a red row is not checked');assert.equal((await row('tmc_inj_speed')).sel,true,'a matching row is checked');
  assert.match(await page.locator('#msSheetResult').innerText(),/red row/);
  await page.locator('[data-p="tmc_hold_speed"] .mscok').click();assert.equal((await row('tmc_hold_speed')).sel,true,'It’s right → checked');
  await page.locator('[data-p="tmc_trans_tprs"] input[data-msri="0"]').fill('1000');assert.equal((await row('tmc_trans_tprs')).sel,true,'typing the right number → checked');
  if(process.env.TJL_SHOTS)await page.screenshot({path:path.join(process.env.TJL_SHOTS,'tmc-review.png')});
  await page.locator('[data-act="rvApply"]').click();await page.waitForFunction(()=>!window.__tjl.state.modal);
  const saved=await page.evaluate(id=>window.__tjl.state.jobs.find(j=>j.id===id).machineSettings.rows,jid);
  assert.equal(saved.tmc_hold_speed.vals[0],'20');assert.equal(saved.tmc_trans_tprs.vals[0],'1000');assert.deepEqual(saved.tmc_inj_speed.vals,['75','60','50','40','35','25','25']);

  // two photos of the same screen: the settled number wins; two settled numbers that differ are a conflict
  const mg=await page.evaluate(()=>{const t=window.__tjl,j=t.newJob({machineType:'TMC'}),S=(v,sure)=>({kind:'screen',screen:{id:'tmc-inject',title:'x'},slots:{hspd:{v,c:sure?.9:.4,sure,state:'read'}}}),f=(a,b)=>{const r=t.msTest.reviewModel([a,b],j).rows.find(r=>r.id==='tmc_hold_speed');return [r.vals[0],r.cells[0].sure,!!r.scanConflict];};
    return [f(S('80',false),S('20',true)),f(S('20',true),S('80',false)),f(S('20',true),S('30',true))];});
  assert.deepEqual(mg,[['20',true,false],['20',true,false],['',false,true]]);
  // v2.25.1: a refused AI key is tried once, and a job with no machine type gets the sheet of the press in the photos
  let asked=0;await page.route(/api\.anthropic\.com/,r=>{asked++;return r.fulfill({status:401,body:'{}',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});});
  const pic=Buffer.from((await page.evaluate(async a=>(await shoot(...a)).toDataURL('image/jpeg',.95),['tmc-inject',V.inject,close,{}])).split(',')[1],'base64');
  const nid=await page.evaluate(()=>{localStorage.setItem('tjl.aiKey','old');localStorage.setItem('tjl.aiReader','1');const t=window.__tjl,j=t.newJob({toolNumber:'T-2',partName:'No machine type'});t.state.jobs.unshift(j);t.saveJobs();location.hash='#/job/'+j.id;return j.id;});
  await page.waitForFunction(()=>/no machine type/i.test(document.body.innerText)&&!!document.querySelector('#msCard [data-act="msScan"]'));await page.locator('#msCard [data-act="msScan"]').click();
  const [fc]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#modalRoot [data-act="scanHere"][data-kind="img"]').click()]);await fc.setFiles([{name:'a.jpg',mimeType:'image/jpeg',buffer:pic},{name:'b.jpg',mimeType:'image/jpeg',buffer:Buffer.concat([pic,Buffer.from([0])])}]);
  await page.locator('#msBrandSet').waitFor({timeout:120000});assert.match(await page.locator('#msBrandSet').innerText(),/TMC/);assert.equal(asked,1,'a refused key is tried once, not for every photo');assert.equal(await page.evaluate(()=>localStorage.getItem('tjl.aiReader')),null);
  await page.locator('#msSheetBtn').click();await page.locator('[data-act="rvApply"]').click();await page.waitForFunction(()=>!window.__tjl.state.modal);
  const nj=await page.evaluate(id=>{const j=window.__tjl.state.jobs.find(j=>j.id===id);return {t:j.machineType,v:j.machineSettings.rows.tmc_inj_speed&&j.machineSettings.rows.tmc_inj_speed.vals};},nid);assert.equal(nj.t,'TMC');assert.deepEqual(nj.v,['75','60','50','40','35','25','25']);
  assert.deepEqual(errors,[]);console.log('TMC press screens OK');
}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
