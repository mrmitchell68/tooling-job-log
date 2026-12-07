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
  ["yz_heat_set",["380","","","","","","",""]],
  ["yz_heat_act",["374","","","","","","",""]]
]);
assert.equal(read("wrong-screen",{spd1:v("1")}).length,0);
console.log("Controller layouts and OCR mapping checks passed.");
