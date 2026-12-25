// The shared job list (team.js): several people on one list, history, undo, pictures, no signal. Firestore is a stand-in that applies the
// same limits as firestore.rules.   node tools/check-team.cjs   (needs Playwright; TJL_SHOTS=<folder> saves screenshots)
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..'),OUT=process.env.TJL_SHOTS||'';
const {merge,describe}=(()=>{const w={};new Function('Login','window','document',fs.readFileSync(path.join(ROOT,'team.js'),'utf8'))({addTab(){}},w,{});return w.Team._t;})();
{ // merging: both people keep their own change
  const b={a:1,t:'x',photos:[{id:'p1',label:'A'},{id:'p2',label:'B'}],s:[{id:'s',fields:[{id:'f1',value:'1'},{id:'f2',value:'2'}]}]},c=o=>JSON.parse(JSON.stringify(o)),m=c(b),t=c(b);
  m.s[0].fields[0].value='10';m.photos.push({id:'p3'});t.s[0].fields[1].value='20';t.photos.shift();t.t='y';
  const r=merge(b,m,t);assert.deepEqual(r,{a:1,t:'y',photos:[{id:'p2',label:'B'},{id:'p3'}],s:[{id:'s',fields:[{id:'f1',value:'10'},{id:'f2',value:'20'}]}]});
  m.a=2;t.a=3;assert.equal(merge(b,m,t).a,2);const d=c(b);delete d.t;assert(!('t' in merge(b,d,b)));assert.deepEqual(merge(b,b,t),t);
}
const users={own:{uid:'own',name:'Administrator',email:'owner@example.com'},pat:{uid:'pat',name:'Pat',email:'pat@tooling.login.uniquelyurs.com'},lee:{uid:'lee',name:'Lee',email:'lee@tooling.login.uniquelyurs.com'}};
const db={};let clock=Date.parse('2026-12-25T13:00:00Z'),down={},refused=[];const P='projects/tooling-job-log/databases/(default)/documents/',iso=()=>new Date(clock+=1000).toISOString();
const val=v=>v&&(v.stringValue??v.booleanValue??v.timestampValue??v.bytesValue??(v.integerValue!==undefined?+v.integerValue:undefined)),flat=f=>Object.fromEntries(Object.entries(f||{}).map(([k,v])=>[k,val(v)]));
db['config/app']={f:{ownerUid:{stringValue:'own'}},t:iso()};for(const u of ['pat','lee'])db['logins/'+u]={f:{uid:{stringValue:u},email:{stringValue:users[u].email},name:{stringValue:users[u].name},status:{stringValue:'approved'},tooling:{booleanValue:true},spec:{booleanValue:false},asked:{arrayValue:{}},at:{timestampValue:iso()}},t:iso()};
const team=u=>u==='own'||(()=>{const l=flat((db['logins/'+u]||{}).f);return l.status==='approved'&&l.tooling;})();
function rules(u,k,o,w,after){const [c,id,sub]=k.split('/'),was=db[k]&&flat(db[k].f);if(c==='logins')return Object.keys(o).join()==='uid'&&u===id;if(!team(u))return false;
  if(c==='shared'){const ch=after['changes/'+o.last];return o.rev===(was?was.rev+1:1)&&o.last===id+'_'+o.rev&&o.uid===u&&typeof o.deleted==='boolean'&&!!ch&&Object.keys(o).every(x=>['rev','last','at','uid','title','data','deleted'].includes(x));}
  if(c==='changes'){const s=after['shared/'+o.jobId],old=db['shared/'+o.jobId];return !was&&o.uid===u&&o.by===users[u].name&&s&&s.last===id&&s.rev===o.rev&&o.before===(o.rev===1?'':flat(old.f).data)&&o.what.length<=2000&&Object.keys(o).every(x=>['jobId','rev','at','uid','by','action','title','what','before','undoOf'].includes(x));}
  if(c==='pics')return !was&&o.uid===u;return false;}
async function fake(route){
  const q=route.request(),u=new URL(q.url()),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},send=(s,j)=>route.fulfill({status:s,headers:H,contentType:'application/json',body:JSON.stringify(j)}),no=(s,st,m)=>send(s,{error:{code:s,status:st,message:m||st}});
  if(q.method()==='OPTIONS')return send(200,{});const me=(q.headers().authorization||'').replace('Bearer tok-','');if(down[me]||u.host!=='firestore.googleapis.com')return route.abort();
  const p=decodeURIComponent(u.pathname).replace('/v1/'+P.slice(0,-1),''),doc=k=>({name:P+k,fields:db[k].f,updateTime:db[k].t});
  if(p===':commit'){const ws=q.postDataJSON().writes,after={};for(const w of ws){const k=w.update.name.slice(P.length),cur=db[k],cd=w.currentDocument||{};if(cd.exists===false&&cur)return no(409,'ALREADY_EXISTS');if(cd.exists===true&&!cur)return no(404,'NOT_FOUND');if(cd.updateTime&&(!cur||cur.t!==cd.updateTime))return no(400,'FAILED_PRECONDITION');after[k]=flat(w.update.fields);}
    for(const w of ws){const k=w.update.name.slice(P.length);if(!rules(me,k,after[k],w,after)){refused.push(me+' '+k);return no(403,'PERMISSION_DENIED');}}
    const t=iso();for(const w of ws){const k=w.update.name.slice(P.length),f=Object.assign(w.updateMask?Object.assign({},db[k].f):{},w.update.fields);(w.updateTransforms||[]).forEach(x=>f[x.fieldPath]={timestampValue:t});db[k]={f,t};}return send(200,{writeResults:ws.map(()=>({updateTime:t})),commitTime:t});}
  if(p===':runQuery'){const s=q.postDataJSON().structuredQuery,c=s.from[0].collectionId;if(c==='changes'?me!=='own':!team(me))return no(403,'PERMISSION_DENIED');let l=Object.keys(db).filter(k=>k.startsWith(c+'/')&&k.split('/').length===2);const at=k=>db[k].f.at.timestampValue;if(s.where)l=l.filter(k=>at(k)>=s.where.fieldFilter.value.timestampValue);l.sort((a,b)=>at(a)<at(b)?-1:1);if(s.orderBy[0].direction==='DESCENDING')l.reverse();l=l.slice(s.offset||0,(s.offset||0)+s.limit);
    return send(200,l.length?l.map(k=>{const d=doc(k);if(s.select)d.fields=Object.fromEntries(s.select.fields.map(f=>[f.fieldPath,d.fields[f.fieldPath]]).filter(x=>x[1]));return{document:d};}):[{readTime:iso()}]);}
  const k=p.slice(1);if(k==='logins')return send(200,{documents:Object.keys(db).filter(x=>x.startsWith('logins/')).map(doc)});if(/^changes\//.test(k)&&me!=='own'||/^(shared|pics)\//.test(k)&&!team(me))return no(403,'PERMISSION_DENIED');return db[k]?send(200,doc(k)):no(404,'NOT_FOUND');
}
(async()=>{
const srv=http.createServer((q,r)=>{let p=new URL(q.url,'http://x').pathname;if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.png':'image/png'}[path.extname(f)]||'application/json'});fs.createReadStream(f).pipe(r);});
await new Promise(r=>srv.listen(0,r));const URL0='http://localhost:'+srv.address().port+'/',b=await chromium.launch({args:['--no-sandbox']}),errors=[];
const job=(id,x)=>Object.assign({id,toolNumber:'T-'+id,partName:'Part '+id,customer:'Acme',press:'3',status:'setup',updatedAt:'2026-12-20T00:00:00Z',sections:[{id:'s1',type:'fields',title:'Settings',fields:[{id:'f1',label:'Side lock',value:'800',unit:'psi',key:''},{id:'f2',label:'Fixture torque',value:'30',unit:'s',key:''}]}],photos:[]},x);
const person=async(u,jobs,pic)=>{const c=await b.newContext({viewport:{width:412,height:880},serviceWorkers:'block'});await c.route(/^https?:\/\/(?!localhost)/,fake);
  await c.addInitScript(([s,jobs])=>{window.__TJL_LOGIN=true;if(!localStorage.getItem('login.session.tooling')){localStorage.setItem('login.session.tooling',JSON.stringify(s));if(jobs){localStorage.setItem('tjl2.jobs',JSON.stringify(jobs));localStorage.setItem('tjl2.meta',JSON.stringify({seeded:true,cueSeeded:true}));}}},[{uid:u,email:users[u].email,name:users[u].name,id:'tok-'+u,refresh:'r',until:Date.now()+36e5},jobs]);
  const p=await c.newPage();p.u=u;p.on('pageerror',e=>errors.push(u+': '+e.message));await p.goto(URL0);await p.waitForFunction(()=>window.Team&&document.querySelector('[data-hash="#/settings"]'));if(pic)await p.evaluate(async id=>{const c=document.createElement('canvas');c.width=1500;c.height=1100;const x=c.getContext('2d'),d=x.createImageData(1500,1100);for(let i=0;i<d.data.length;i++)d.data[i]=i%4===3?255:Math.random()*255;x.putImageData(d,0,0);const bl=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));window.__size=bl.size;const D=await new Promise(r=>{const q=indexedDB.open('toolingJobLogPhotos',1);q.onsuccess=()=>r(q.result);});await new Promise(r=>{const t=D.transaction('photos','readwrite');t.objectStore('photos').put(bl,id);t.oncomplete=r;});},pic);await sync(p);return p;};
const sync=async p=>{for(let i=0;i<3;i++)await p.evaluate(()=>Team.sync());},J=(p,id)=>p.evaluate(id=>{const raw=JSON.parse(__tjl.store.raw());return raw.find(j=>j.id===id)||null;},id),n=p=>p.evaluate(()=>JSON.parse(__tjl.store.raw()).length);
const edit=async(p,id,f,v)=>{await p.evaluate(id=>{location.hash='#/job/'+id;},id);await p.waitForTimeout(150);await p.evaluate(([id,f,v])=>{const st=__tjlState();const j=st.jobs.find(x=>x.id===id);f==='photo-'?j.photos=j.photos.filter(x=>x.id!==v):f.startsWith('f')?j.sections.flatMap(x=>x.fields||[]).find(x=>x.id===f).value=v:j[f]=v;j.updatedAt=new Date().toISOString();Team.dirty();},[id,f,v]);};
const F=async(p,id,f)=>(await J(p,id)).sections.flatMap(x=>x.fields||[]).find(x=>x.id===f).value,shot=async(p,x)=>{if(OUT)await p.screenshot({path:path.join(OUT,'team-'+x+'.png')});};
try{
  // the administrator's jobs become the shared list; a new person gets them, and their example jobs go
  const own=await person('own',[...Array(45)].map((_,i)=>job('j'+i,i?{}:{photos:[{id:'pic1',label:'Mold front',addedAt:'2026-12-20T00:00:00Z'}]})),'pic1');
  assert.equal(Object.keys(db).filter(k=>k.startsWith('shared/')).length,45);await own.waitForFunction(()=>Team._t.state().picsLeft===0);assert(db['pics/pic1']&&db['pics/pic1/parts/1'],'big pictures go in parts');
  const pat=await person('pat'),lee=await person('lee');assert.equal(await n(pat),45);assert.equal(await n(lee),45);
  await pat.evaluate(()=>{location.hash='#/job/j0';});await pat.waitForFunction(()=>[...document.querySelectorAll('img[data-pid=pic1]')].some(i=>i.naturalWidth===1500),null,{timeout:15000});
  const before=Object.keys(db).length;await pat.reload();await pat.waitForFunction(()=>window.Team);await sync(pat);await sync(own);assert.equal(Object.keys(db).filter(k=>k.startsWith('changes/')).length,45,'opening the app makes no changes');
  // changes show for everybody; two people in one job at once both keep theirs
  await edit(pat,'j1','f1','850');await edit(lee,'j1','f2','28');await sync(pat);await sync(lee);await sync(pat);await sync(own);
  for(const p of [own,pat,lee]){assert.equal(await F(p,'j1','f1'),'850',p.u);assert.equal(await F(p,'j1','f2'),'28',p.u);}
  // no signal: kept here, sent later, also after a restart
  down.pat=true;await edit(pat,'j2','f1','900');await sync(pat);assert.match(await pat.evaluate(()=>Team._t.state().err),/No signal/);await pat.evaluate(()=>{const s=__tjlState();localStorage.setItem('tjl2.jobs',JSON.stringify(s.jobs));});await pat.reload();await pat.waitForFunction(()=>window.Team&&document.querySelector('[data-hash="#/settings"],.topbar'));await sync(pat);await sync(own);assert.equal(await F(own,'j2','f1'),'800');
  down.pat=false;await sync(pat);await sync(own);assert.equal(await F(own,'j2','f1'),'900');
  // someone typing isn't interrupted
  await lee.evaluate(()=>{location.hash='#/job/j3';});await lee.waitForTimeout(200);await lee.evaluate(()=>{const i=document.createElement('input');i.id='typing';document.body.appendChild(i);i.focus();});await edit(pat,'j3','f1','777');await sync(pat);await sync(lee);assert.equal(await F(lee,'j3','f1'),'800');await lee.evaluate(()=>document.querySelector('#typing').remove());await sync(lee);assert.equal(await F(lee,'j3','f1'),'777');
  // delete with the button; a picture taken off a job; a job lost on one device isn't a delete
  await pat.evaluate(()=>{location.hash='#/job/j4';});await pat.waitForTimeout(200);await pat.evaluate(()=>{const b=document.createElement('button');b.setAttribute('data-act','deleteJob');b.id='del';document.querySelector('#app').appendChild(b);b.click();});await sync(pat);await sync(own);assert.equal(await n(own),45,'still time to undo');await pat.waitForTimeout(8600);await sync(pat);await sync(own);await sync(lee);assert.equal(await n(own),44);assert.equal(await n(lee),44);
  await edit(pat,'j0','photo-','pic1');await sync(pat);await sync(own);assert.equal((await J(own,'j0')).photos.length,0);
  await lee.evaluate(()=>{const s=__tjlState();s.jobs.splice(3,5);Team.dirty();});await sync(lee);assert.equal(await n(lee),44);await sync(own);assert.equal(await n(own),44);
  // the administrator sees it all and undoes it
  await own.evaluate(()=>{location.hash='#/';});await own.waitForTimeout(200);await own.click('[data-act="loginOpen"]');await own.click('.lg >> text=Changes');await own.getByText('Pat deleted T-j4').waitFor();await shot(own,'changes');
  const card=t=>own.locator('.lg .one').filter({hasText:t}),undo=async t=>{await card(t).last().getByText('Undo',{exact:true}).click();await shot(own,'confirm');await own.locator('text=/^Tap again/').click();await own.locator('.lg .ok',{hasText:'Undone.'}).waitFor();await own.waitForTimeout(300);};
  assert.match(await card('Lee changed T-j1').textContent(),/Fixture torque: 30 → 28/);assert.match(await card('Pat changed T-j0').textContent(),/Photo removed: Mold front/);
  await undo('Pat deleted T-j4');await undo('Pat changed T-j0');await undo('Pat changed T-j1');await shot(own,'undone');await sync(pat);await sync(lee);
  for(const p of [own,pat,lee]){assert.equal(await n(p),45,p.u);assert.equal((await J(p,'j0')).photos.length,1);assert.equal(await F(p,'j1','f1'),'800');assert.equal(await F(p,'j1','f2'),'28','the other person’s change stays');}
  // the crew has no list of changes and can't undo; a blocked person is out
  assert.equal(await pat.evaluate(async()=>{try{await Login.store(Login.root+'/changes/j1_2');return 'read';}catch(e){return e.status;}}),403);
  await pat.evaluate(()=>Login.open());assert(!/Changes/.test(await pat.locator('.lg').textContent()));await pat.click('.lg >> text=Close');
  db['logins/lee'].f.status={stringValue:'blocked'};await edit(lee,'j5','f1','1');await sync(lee);await sync(own);assert.equal(await F(own,'j5','f1'),'800');refused.length=0;
  // an older copy of the jobs on another device (same person) doesn't overwrite newer work; a newer one does count
  const own2=await person('own',[job('j1'),job('j6',{updatedAt:'2027-01-01T00:00:00Z',customer:'Newer'}),job('extra')]);await sync(own);assert.equal(await n(own2),46);assert.equal(await F(own2,'j1','f2'),'28');assert.equal((await J(own,'j6')).customer,'Newer');assert(await J(own,'extra'));
  assert.deepEqual(refused,[]);assert.deepEqual(errors,[]);console.log('Shared job list checks passed.');
}catch(e){console.error(e,errors,refused.slice(0,5));for(const c of b.contexts())for(const p of c.pages())console.error(p.u,JSON.stringify(await p.evaluate(()=>window.Team&&Team._t.state()).catch(()=>'')));process.exitCode=1;}finally{await b.close();srv.close();}
})();
