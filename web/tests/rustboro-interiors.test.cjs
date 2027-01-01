const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
(async()=>{
 const c=require('../dist/emerald-graphics-catalog.json'),{supportedField,normalizeMap,actorAsset}=await import('../dist/emerald-regions.mjs');
 const names=['Devon Corporation 1F','Devon Corporation 2F','Devon Corporation 3F','Rustboro City Gym','Rustboro Pokémon School','Rustboro City Pokémon Center 1F','Rustboro City Pokémon Center 2F','Rustboro City Mart','Rustboro City Flat 1 · 1F','Rustboro City Flat 1 · 2F','Rustboro City · Trader’s House','Cutter’s House','Rustboro City · Family Home','Rustboro Flat 2 · 1F','Rustboro Flat 2 · 2F','Rustboro Flat 2 · 3F','Rustboro City · Elders’ House'];
 const root=process.env.PRISM_GRAPHICS_ROOT;
 const read=k=>{const b=new Uint8Array(fs.readFileSync(path.join(root,k))),e=c.entries[k];assert.equal(b.length,e.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),e.sha256);return b};
 for(let n=0;n<names.length;n++){const id=11+n*256,a=c.areas[id];assert.equal(a.name,names[n]);assert.equal(a.indoor,true);assert.equal(a.metadata,'regions/11.'+n+'.json');assert.equal(a.mesh,'regions/11.'+n+'.bin');assert.ok(c.entries[a.mesh]);assert.ok(c.entries[a.metadata]);assert.ok(supportedField({id,width:a.width,height:a.height,phase:'field',player:{graphic:0}},c));assert.equal(supportedField({id,width:a.width,height:a.height,phase:'classic',player:{graphic:0}},c),false);
 if(root){const m=normalizeMap(JSON.parse(new TextDecoder().decode(read(a.metadata))),a,c);read(a.mesh);for(const k of new Set(m.chunks.map(ch=>ch.texture).filter(Boolean)))read(k);for(const g of new Set(Object.values(m.graphics)))if(c.entries['humans/'+g+'/scene.json']){read('humans/'+g+'/scene.json');read('humans/'+g+'/scene.bin')}}
 }
 for(const g of [35,58,83,116,125]){const key='humans/'+g;if(c.entries[key+'/scene.json'])assert.equal(actorAsset({id:1,graphic:g},{id:779,graphics:{},actors:{}},c).key,key)}
 console.log('PASS 17 original Rustboro interior map definitions, native geometry and available actor assets, strict Classic fallback');
})().catch(e=>{console.error(e);process.exit(1)});
