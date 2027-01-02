const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
(async()=>{
 const c=require('../dist/emerald-graphics-catalog.json'),{supportedField,normalizeMap,planPlacements,actorAsset}=await import('../dist/emerald-regions.mjs'),{nativeGroveName,decodeGroveMap,decodeGrovePlants}=await import('../dist/emerald-grove.mjs');
 for(const [id,name,w,h,key] of [[4864,'Route 104',40,80,'0.19'],[2840,'Petalburg Woods',48,44,'24.11'],[768,'Rustboro City',40,60,'0.3']]){
  const a=c.areas[id];assert.deepEqual([a.name,a.width,a.height,a.indoor],[name,w,h,false]);assert.equal(nativeGroveName(id),key);assert.ok(c.entries[a.mesh]);assert.ok(c.derived['grove/'+key+'.raw.bin']);assert.ok(supportedField({id,width:w,height:h,phase:'field',player:{graphic:0}},c));assert.equal(supportedField({id,width:w-1,height:h,phase:'field',player:{graphic:0}},c),false);
 }
 const plan=planPlacements({id:4864,links:[{id:768,x:0,z:-60},{id:0,x:40,z:50},{id:5120,x:0,z:80}]},c);assert.deepEqual(plan.map(v=>v.id),[4864,768,0,5120]);
 for(const g of [12,13,116,117]){assert.ok(c.entries['humans/'+g+'/scene.json']);assert.ok(c.entries['humans/'+g+'/scene.bin']);assert.equal(actorAsset({id:1,graphic:g},{id:768,propIDs:[],graphics:{}},c).key,'humans/'+g)}
 assert.equal(actorAsset({id:7,graphic:88},{id:4864,propIDs:[],graphics:{7:88},actors:{7:0}},c),null);
 const root=process.env.PRISM_GRAPHICS_ROOT;if(root){
  const read=k=>{const b=new Uint8Array(fs.readFileSync(path.join(root,k))),e=c.entries[k]||c.derived[k];assert.equal(b.length,e.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),e.sha256);return b};
  const plants=decodeGrovePlants(read('grove/plants.raw.bin'));
  for(const [id,chunks,trees,cells] of [[4864,1075,283,1011],[2840,1910,773,858],[768,743,187,497]]){const a=c.areas[id],m=normalizeMap(JSON.parse(new TextDecoder().decode(read(a.metadata))),a,c),g=decodeGroveMap(read('grove/'+nativeGroveName(id)+'.raw.bin'),plants);read(a.mesh);assert.deepEqual([m.chunks.length,g.trees.length,g.cells.length],[chunks,trees,cells])}
 }
 console.log('PASS original Route 104, Petalburg Woods and Rustboro map dimensions, Grove descriptors, live actor lookup and strict fallback');
})().catch(e=>{console.error(e);process.exit(1)});
