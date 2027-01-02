const assert=require('node:assert/strict'),c=require('../dist/emerald-graphics-catalog.json');
const ids=[9472,...Array.from({length:8},(_,i)=>24+(15+i)*256)];
for(const id of ids){const a=c.areas[id];assert.ok(a&&a.width>0&&a.height>0);for(const k of [a.metadata,a.mesh])assert.match(c.entries[k].sha256,/^[a-f0-9]{64}$/)}
assert.equal(c.areas[9472].name,'Route 122');assert.equal(c.areas[5656].name,'Mt. Pyre Summit');
for(const k of ['0.37','24.21','24.22']){const raw=c.derived['grove/'+k+'.raw.bin'];assert.match(raw.sha256,/^[a-f0-9]{64}$/);assert.ok(c.entries[raw.source]);}
console.log('PASS original Route 122 and Mt. Pyre 8 maps, mesh descriptors and exact vegetation decode descriptors');
