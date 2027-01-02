const assert=require('node:assert/strict');
const c=require('../dist/emerald-graphics-catalog.json');
const all=[1280,...Array.from({length:23},(_,i)=>13+256*i)];
for(const id of all){const a=c.areas[id];assert.ok(a&&a.width>0&&a.height>0, 'map '+id);for(const k of [a.metadata,a.mesh])assert.match(c.entries[k].sha256,/^[a-f0-9]{64}$/)}
assert.equal(c.areas[1280].name,'Lilycove City');assert.equal(c.areas[1280].width,80);
for(const k of ['0.5','13.21']){const raw=c.derived['grove/'+k+'.raw.bin'];assert.match(raw.sha256,/^[a-f0-9]{64}$/);assert.ok(c.entries[raw.source]);}
console.log('PASS Lilycove city and 23 original interior/roof map registrations and decoded visual packet descriptors');
;(async()=>{
 const {actorAsset,fieldActors}=await import('../dist/emerald-regions.mjs');
 const map={id:4109,graphics:{'6':210},actors:{'6':0}},a=actorAsset({id:6,graphic:210},map,c);assert.equal(a.key,'dex/184');assert.ok(a.scale>.4&&a.scale<.7);assert.equal(actorAsset({id:7,graphic:210},map,c),null);
 const harbor={id:2573,fieldModels:true,berths:{'2':-1},graphics:{'2':140},actors:{'2':0}},cast=fieldActors({id:2573,player:{id:255,graphic:0,px:3,pz:3},actors:[{id:2,graphic:140,px:5,pz:8}],props:[]},harbor);
 assert.equal(cast[1].asset,'props/liner');assert.equal(cast[1].pz,7.5);assert.equal(cast[1].yaw,Math.PI);
 assert.equal(actorAsset({id:9,graphic:28},{id:1293,graphics:{'9':28},actors:{}},c).key,'humans/24');
 console.log('PASS exact native Lilycove Azumarill model, harbor berth and uniform mapping');
})().catch(e=>{console.error(e);process.exitCode=1});
