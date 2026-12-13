const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const page = fs.readFileSync(require("node:path").join(__dirname, "../index.html"), "utf8");
const scripts = [...page.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)];
const app = scripts.find(m=>m[1].includes('var APP_VERSION'))[1];
new vm.Script(app);
const start=app.indexOf("/* Independent machine layouts.");
const end=app.indexOf("var MS_P = {};",start);
assert(start>=0 && end>start);
const ctx=vm.createContext({window:{}});
vm.runInContext(app.slice(start,end),ctx);
const {profiles,brandOf,read}=ctx.window.TJLMoldProfiles;
const all=Object.values(profiles).flatMap(defs=>defs.flatMap(s=>s.params.map(r=>r[0])));
assert.equal(all.length,new Set(all).size);
assert.equal(brandOf("tmc-inject"),"TMC");
assert.equal(brandOf("yz-heat"),"Yizumi");
assert.equal(brandOf("robot-qe"),"");
const v=(v,c=.88)=>({v,c});
const asPlain=x=>JSON.parse(JSON.stringify(x));
const t=read("tmc-inject",{spd1:v("001"),spd3:v("033"),spd7:v("007")});
assert.deepEqual(asPlain(t[0].vals),["001","","033","","","","007"]);
const y=read("yz-heat",{"set.0":v("380"),"set.6":{...v("390"),inactive:true},"act.0":v("374"),"act.1":v("bad"),"act.7":v("400",.18)});
assert.deepEqual(asPlain(y.map(r=>[r.id,r.vals])),[
  ["yz_heat_set",["380","","","","","","",""]]
]);   // v2.11.2: Actual temperature is not on the Yizumi sheet, so it is not read
assert.equal(read("wrong-screen",{spd1:v("1")}).length,0);
console.log("Controller layouts and OCR mapping checks passed.");

const yf=Object.fromEntries(profiles.Yizumi.flatMap(section=>section.params.map(row=>[row[0],row])));
const shows=(key,names)=>assert.deepEqual(asPlain(yf[key][3].filter(Boolean)),names);
shows("yz_open0",["1","2","End"]);
shows("yz_close2",["1","2","3","Protect"]);
shows("yz_inject0",["1","2","End"]);
shows("yz_inject2",["1","2"]);
shows("yz_plast1",["End"]);
shows("yz_hold0",["End"]);
shows("yz_ef0",["End"]);
shows("yz_eb2",["End"]);
assert.equal(yf.yz_plast1[1],"Plasticize · Charge speed (RPM)");
assert.deepEqual(asPlain(read("yz-mold",{"op1.0":v("100"),"op3.0":v("300"),"opE.0":v("400")})[0].vals),["100","","","400"]);
assert.equal(read("yz-inject",{"in3.2":v("123"),"inE.2":v("234")}).length,0);
assert.deepEqual(asPlain(read("yz-eject",{"ef1.0":v("100"),"efE.0":v("200")})[0].vals),["","","","200"]);
console.log("Yizumi sheet column and unit checks passed.");

const tf=Object.fromEntries(profiles.TMC.flatMap(section=>section.params.map(row=>[row[0],row])));
const display=key=>(tf[key][4]||tf[key][3].map((_,i)=>i)).map(i=>tf[key][3][i]).filter(Boolean);
assert.deepEqual(asPlain(display("tmc_inj_speed")),["7","6","5","4","3","2","1"]);
assert.deepEqual(asPlain(display("tmc_opP")),["3","2","1"]);
assert.deepEqual(asPlain(display("tmc_clP")),["1","2","3"]);
assert.deepEqual(asPlain(display("tmc_screw_pt")),["PT 1","PT 2","Timer"]);
assert.deepEqual(asPlain(display("tmc_trans_tprs")),["I/O","Set"]);
assert.equal(tf.tmc_inj_pressure[3].length,3);
assert.equal(tf.tmc_eject_return[1],"Ejector return pressure");
assert.deepEqual(asPlain(read("tmc-charge",{chPT2:v("20"),chTmr:v("0030")}).find(x=>x.id==="tmc_screw_pt").vals),["","20","0030"]);
assert.deepEqual(asPlain(read("tmc-inject",{tprs:v("100"),tprsA:v("200")}).find(x=>x.id==="tmc_trans_tprs").vals),["100","",""]);
assert.deepEqual(asPlain(read("tmc-monitor",{"mon:Cooling time":v("0099")})[0].vals),["0099"]);
console.log("TMC order, labels, and non-destructive scan destinations passed.");
