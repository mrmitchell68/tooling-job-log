const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const ctx = vm.createContext({window: {}, console});
vm.runInContext(read('crew-log/mold-profiles.js'), ctx);
vm.runInContext(read('crew-demo/reader.js'), ctx);
const {crewMappedPages} = ctx.window.TJLReader;
const page = (label, id, slots) => ({label,ms:{screen:{id,title:id},slots}});
const v = (v,c=0.8) => ({v,c});
const cast = o => JSON.parse(JSON.stringify(o));
let open = result => result.rows.find(r => r.id === 'yz_open0');
let out = crewMappedPages([page('mold','yz-mold',{'op1.0':v('20'),'op2.0':v('35'),'op3.0':v('98'),'opE.0':v('55')})], 'Yizumi');
assert.deepEqual(cast(open(out).vals),['20','35','','55']);
out = crewMappedPages([page('first','yz-mold',{'op1.0':v('20'),'opE.0':v('55')}),
  page('second','yz-mold',{'op1.0':v('22'),'opE.0':v('55')}),page('again','yz-mold',{'op1.0':v('20')}),
  page('wrong machine','tmc-ejclamp',{}),{label:'paper',ms:{kind:'form'}}], 'Yizumi');
assert.deepEqual(cast(open(out).vals),['','','','55']);
assert(out.warnings.some(s=>s.includes('conflicting')));
assert(out.warnings.some(s=>s.includes('TMC screen skipped')));
assert.equal(out.legacy.length,1);
out=crewMappedPages([page('temp','tmc-temp',{'tp:H6.set':v('382'),'tp:H6.act':v('399')})], 'TMC');
assert.deepEqual(cast(out.rows.find(r=>r.id==='tmc_temp_set').vals),['','','','','','382','','']);
console.log('Crew scan matches the owner sheet, preserves stage positions, separates set/actual values, and skips conflicting or wrong-machine photos.');
