const assert=require('node:assert/strict');
(async()=>{
 const c=require('../dist/emerald-graphics-catalog.json'),{supportedField,actorAsset}=await import('../dist/emerald-regions.mjs'),{nativeGroveName}=await import('../dist/emerald-grove.mjs');
 for(const [id,name,w,h] of [[6656,'Route 111',40,140],[6912,'Route 112',40,60],[8192,'Route 117',60,20],[8448,'Route 118',80,20]]){
  const a=c.areas[id],n=nativeGroveName(id);assert.deepEqual([a.name,a.width,a.height,a.indoor],[name,w,h,false]);assert.equal(a.metadata,'regions/'+n+'.json');assert.equal(a.mesh,'regions/'+n+'.bin');
  for(const file of [a.metadata,a.mesh,'grove/'+n+'.bin'])assert.ok(c.entries[file]?.sha256&&c.entries[file].bytes);
  assert.ok(c.derived['grove/'+n+'.raw.bin']?.sha256);assert.ok(supportedField({id,phase:'field',width:w,height:h,player:{graphic:1}},c));
 }
 const map=c.areas[8192];assert.equal(actorAsset({id:7,graphic:209},{...map,actors:{},graphics:{}},c),null,'Unsupported special creature stays Classic; never substitute human');
 console.log('PASS four exact regional definitions, Grove sources and honest creature fallback');
})().catch(e=>{console.error(e);process.exitCode=1});
