// v2.11.0 checks: "Side profile view" is a part photo; "Tidy old mold settings" is reversible, leaves the TMC / Yizumi sheet rows alone,
// and keeps hand-typed notes. Pure logic only (no browser): the app functions are lifted out of index.html and run in a sandbox.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const page = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const app = [...page.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].find(m => m[1].includes("var APP_VERSION"))[1];
function fn(name) {
  const i = app.indexOf("function " + name + "(");
  assert(i >= 0, "missing function " + name);
  let d = 0;
  for (let p = app.indexOf("{", i); p < app.length; p++) { if (app[p] === "{") d++; else if (app[p] === "}") { d--; if (d === 0) return app.slice(i, p + 1); } }
  throw new Error("unbalanced " + name);
}
const defs = app.slice(app.indexOf("var MS_DEFS = ["), app.indexOf("var MS_P = {};"));
const smart = app.slice(app.indexOf("var MS_P = {};"), app.indexOf("function msColumnIndices"));
const retired = app.match(/var MS_TMC_RETIRED=\{[^}]*\};/)[0];
const names = ["msColumnIndices", "msVisibleRowHas", "msEmpty", "msRow", "machTypeOf", "msNormalize", "msTidyIsScreenLine", "msTidyCavity", "msTidyPlan", "msTidyApply", "msTidyRestoreJob", "pgLegacy"];
const helpers = "function clone(o){ return JSON.parse(JSON.stringify(o)); }\nfunction nowIso(){ return '2026-12-12T00:00:00.000Z'; }\nfunction touch(j){ j.updatedAt = nowIso(); }\nfunction pfield(j,key){ for(const s of (j.sections||[])) for(const f of (s.fields||[])) if(f.key===key) return {sec:s,f:f}; return null; }";
const ctx = vm.createContext({ window: {}, console });
vm.runInContext(app.slice(app.indexOf("/* Independent machine layouts."), app.indexOf("var MS_P = {};")), ctx);   // defines window.TJLMoldProfiles
vm.runInContext([helpers, defs, smart, retired, names.map(fn).join("\n"), "var MS_TIDY_HDR = " + app.match(/var MS_TIDY_HDR = (\{[^}]*\});/)[1] + ";"].join("\n"), ctx);
const run = (src) => JSON.parse(vm.runInContext("JSON.stringify(" + src + ")", ctx));

// 1. photo classification
for (const [label, want] of [["Side profile view", "part"], ["Side profile view (panel)", "part"], ["Finished part - top view", "part"], ["Finished Part - back edge view", "part"],
  ["Mold front view (A - cavity side)", "mold"], ["Mold insert detail", "mold"], ["Water Lines: A side", "waterHoses"], ["Hinges", "uncategorized"]]) {
  assert.equal(vm.runInContext("pgLegacy(" + JSON.stringify({ label }) + ")", ctx), want, label);
}

// 2. tidy on a synthetic job
const job = () => ({ id: "j1", sections: [{ type: "fields", fields: [{ key: "cavities", value: "" }, { key: "cycle", value: "" }] }],
  machineSettings: { v: 1, header: { partNumber: "", machine: "", date: "" }, corePull: "", notes:
    "Machine 3 Yizumi Overview (AI reader): Production counter actual / set 11 / 999999\nTMC 250E · Machine monitor screen: Cycle time 1060 / 2500\nCheck the water on A side before start-up.\nMachine 3 Yizumi Heating: Zone actual °F 412",
    rows: {
      cycle: { vals: ["2500"], extra: "", same: false }, cavities: { vals: ["002"], extra: "", same: false }, clamp_tonnage: { vals: ["0.0", "", ""], extra: "", same: false },
      zone1: { vals: ["440"], extra: "", same: false }, hold_press: { vals: ["", "", ""], extra: "", same: false },
      tmc_monitor_cycle: { vals: ["2500"], extra: "", same: false }, yz_overview_cyc: { vals: ["1", "70"], extra: "", same: false } } } });
const j = job(); ctx.j = j;
const plan = run("msTidyPlan(j)");
assert.deepEqual(plan.rows.sort(), ["cavities", "clamp_tonnage", "cycle", "zone1"]);
assert.deepEqual(plan.blank, ["hold_press"]);
assert.deepEqual(plan.hdr.sort(), ["cavities", "clamp_tonnage", "cycle"]);
assert.equal(plan.noteLines.length, 3);
assert.equal(plan.keep, "Check the water on A side before start-up.");
assert.equal(plan.cav, "2");
vm.runInContext("msTidyApply(j);", ctx);
const after = run("j");
assert.deepEqual(Object.keys(after.machineSettings.rows).sort(), ["tmc_monitor_cycle", "yz_overview_cyc"], "only sheet rows remain");
assert.deepEqual(after.machineSettings.rows.tmc_monitor_cycle.vals, ["2500"], "sheet row untouched");
assert.equal(after.machineSettings.notes, "Check the water on A side before start-up.");
assert.equal(after.sections[0].fields[0].value, "2", "plausible cavities copied to the header");
assert.equal(after.sections[0].fields[1].value, "", "cycle is never copied (misreads such as 2500)");
assert.equal(after.machineSettings.tidyArchive.length, 1);
assert.equal(Object.keys(after.machineSettings.tidyArchive[0].rows).length, 4);
assert.equal(run("msTidyPlan(j).rows.length + msTidyPlan(j).noteLines.length"), 0, "second run finds nothing");
assert.equal(run("msNormalize(j.machineSettings).tidyArchive.length"), 1, "the archive survives msNormalize (autosave, backup, restore)");
vm.runInContext("msTidyRestoreJob(j);", ctx);
const back = run("j");
assert.deepEqual(back.machineSettings.rows.cycle.vals, ["2500"]); assert.deepEqual(back.machineSettings.rows.zone1.vals, ["440"]);
assert.ok(back.machineSettings.notes.includes("(AI reader)") && back.machineSettings.notes.includes("Check the water"));
assert.equal(back.machineSettings.tidyArchive, undefined);
const j2 = job(); j2.machineSettings.rows.cavities.vals = ["201"]; ctx.j2 = j2; assert.equal(run("msTidyPlan(j2).cav"), "");
const j3 = job(); j3.sections[0].fields[0].value = "4"; ctx.j3 = j3; assert.equal(run("msTidyPlan(j3).cav"), "");
const j4 = job(); j4.machineSettings.rows = {}; j4.machineSettings.notes = "Nozzle: 0.125 orifice.\nUse black clamps."; ctx.j4 = j4;
assert.equal(run("msTidyPlan(j4).noteLines.length"), 0, "hand-typed notes are never flagged");

// 3. optional: the real 2026-12-11 backup, when it is on this box (dry run in memory only)
const real = "/workspace/tjl-study/tjl-backup-2026-12-11-1929-83jobs.json";
if (fs.existsSync(real)) {
  ctx.jobs = JSON.parse(fs.readFileSync(real, "utf8")).jobs;
  const sum = run("(function(){ var n=0,r=0,l=0,c=0,sheet=0; jobs.forEach(function(j){ var p=msTidyPlan(j); if(p.rows.length||p.noteLines.length){ n++; r+=p.rows.length; l+=p.noteLines.length; if(p.cav) c++; } Object.keys(j.machineSettings.rows||{}).forEach(function(id){ if(MS_P[id]&&MS_P[id].smart) sheet++; }); }); return {jobs:n,rows:r,lines:l,cav:c,sheetRows:sheet}; })()");
  console.log("Real backup dry run (in memory only, nothing written):", JSON.stringify(sum));
  assert.equal(sum.jobs, 25);
  vm.runInContext("jobs.forEach(function(j){ msTidyApply(j); })", ctx);
  const left = run("(function(){ var sheet=0,legacy=0; jobs.forEach(function(j){ Object.keys(j.machineSettings.rows||{}).forEach(function(id){ if(MS_P[id]&&MS_P[id].smart) sheet++; else if(MS_P[id]) legacy++; }); }); return {sheet:sheet,legacy:legacy}; })()");
  assert.equal(left.sheet, sum.sheetRows, "every sheet row survives");
  assert.equal(left.legacy, 0);
}
console.log("Side profile + Tidy old mold settings checks passed.");
