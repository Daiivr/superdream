const assert=require('node:assert/strict');
(async()=>{
 const catalog=require('../dist/emerald-graphics-catalog.json'),{actorAsset,supportedField}=await import('../dist/emerald-regions.mjs');
 const expected=[[3072,20,20,false,'0.12'],[3096,40,47,false,'24.12'],[3352,30,46,false,'24.13'],[4,11,8,true,'4.0'],[260,17,19,true,'4.1'],[516,17,19,true,'4.2'],[772,10,8,true,'4.3'],[1028,11,8,true,'4.4'],[1284,14,9,true,'4.5'],[1540,14,10,true,'4.6']];
 for(const [id,width,height,indoor,stem] of expected){const a=catalog.areas[id];assert.deepEqual([a.width,a.height,a.indoor,a.metadata,a.mesh],[width,height,indoor,'regions/'+stem+'.json','regions/'+stem+'.bin']);assert.ok(catalog.entries[a.metadata]&&catalog.entries[a.mesh]);assert.ok(supportedField({id,width,height,phase:'field',player:{graphic:0}},catalog));assert.equal(supportedField({id,width:width+1,height,phase:'field',player:{graphic:0}},catalog),false)}
 for(const name of ['0.12','24.12','24.13'])assert.equal(catalog.derived['grove/'+name+'.raw.bin'].source,'grove/'+name+'.bin');
 for(const id of [120,128,139,196])for(const f of ['scene.json','scene.bin','t1.png'])assert.ok(catalog.entries['humans/'+id+'/'+f]);
 // Static field species only for the exact native mount and the map's own
 // matching event graphic. Unknown, dynamic or unmounted creatures must not be guessed.
 const a={id:11,graphic:220},map={id:3096,graphics:{11:220}},d=actorAsset(a,map,catalog);assert.equal(d.key,'dex/286');assert.ok(d.scale>.4&&d.scale<.7);
 assert.equal(actorAsset(a,{id:3096,graphics:{11:119},actors:{}},catalog),null);
 assert.equal(actorAsset({id:1,graphic:243},{id:3072,graphics:{},actors:{}},catalog),null);
 console.log('PASS exact original Lavaridge, Mt. Chimney, Jagged Pass and interior metadata, native Grove descriptors, scoped field creatures and strict fallback');
})().catch(e=>{console.error(e);process.exitCode=1});
