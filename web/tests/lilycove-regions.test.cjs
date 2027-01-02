const assert=require('node:assert/strict');
const c=require('../dist/emerald-graphics-catalog.json');
const all=[1280,...Array.from({length:23},(_,i)=>13+256*i)];
for(const id of all){const a=c.areas[id];assert.ok(a&&a.width>0&&a.height>0, 'map '+id);for(const k of [a.metadata,a.mesh])assert.match(c.entries[k].sha256,/^[a-f0-9]{64}$/)}
assert.equal(c.areas[1280].name,'Lilycove City');assert.equal(c.areas[1280].width,80);
for(const k of ['0.5','13.21']){const raw=c.derived['grove/'+k+'.raw.bin'];assert.match(raw.sha256,/^[a-f0-9]{64}$/);assert.ok(c.entries[raw.source]);}
console.log('PASS Lilycove city and 23 original interior/roof map registrations and decoded visual packet descriptors');
