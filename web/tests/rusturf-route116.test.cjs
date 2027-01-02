const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
(async()=>{const c=require('../dist/emerald-graphics-catalog.json'),{normalizeMap,supportedField,fieldActors,actorAsset,planPlacements}=await import('../dist/emerald-regions.mjs'),{decodeGrovePlants,decodeGroveMap,nativeGroveName}=await import('../dist/emerald-grove.mjs');
 const root=process.env.PRISM_GRAPHICS_ROOT,ids=[0x1f00,0x0418],specs=ids.map(id=>c.areas[id]);assert.deepEqual(specs.map(s=>[s.name,s.width,s.height,s.indoor]),[['Route 116',100,20,false],['Rusturf Tunnel',36,24,true]]);
 assert.equal(nativeGroveName(ids[0]),'0.31');assert.ok(c.derived['grove/0.31.raw.bin']);assert.ok(c.entries['grove/0.31.bin']);
 for(const spec of specs){assert.ok(supportedField({phase:'field',id:spec.id,width:spec.width,height:spec.height,player:{graphic:0}},c));assert.equal(supportedField({phase:'classic',id:spec.id,width:spec.width,height:spec.height,player:{graphic:0}},c),false);assert.ok(c.entries[spec.metadata]&&c.entries[spec.mesh])}
 const t={id:ids[1],propIDs:[2,3,4,8],actors:{6:3,7:0},graphics:{6:117,7:211}},s={id:t.id,player:{graphic:0,id:255},actors:[{id:6,graphic:117,mapId:t.id},{id:7,graphic:211,mapId:t.id}],props:[{id:2,graphic:86,x:5,z:10},{id:3,graphic:59,x:4,z:12}]};
 assert.deepEqual(fieldActors(s,t).map(a=>actorAsset(a,t,c).key),['humans/0','humans/117','humans/211','props/smash','props/item']);
 for(const k of ['humans/211','props/smash','humans/117'])assert.ok(c.entries[k+'/scene.json']&&c.entries[k+'/scene.bin']);
 assert.deepEqual(planPlacements({id:ids[0],links:[{id:3584,x:80,z:20},{id:768,x:-40,z:0}]},c).map(p=>p.id),[ids[0],768]);
 if(root){const read=k=>{const b=new Uint8Array(fs.readFileSync(path.join(root,k))),e=c.entries[k]||c.derived[k];assert.equal(b.length,e.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),e.sha256);return b};
 for(const spec of specs){const m=normalizeMap(JSON.parse(new TextDecoder().decode(read(spec.metadata))),spec,c),b=read(spec.mesh);assert.ok(m.chunks.length>80);for(const tex of new Set(m.chunks.map(ch=>ch.texture).filter(Boolean)))read(tex);assert.equal(b.length,m.bytes)}
 for(const k of ['humans/211','props/smash','humans/117']){const m=JSON.parse(new TextDecoder().decode(read(k+'/scene.json')));assert.equal(read(k+'/scene.bin').length,m.bytes);for(const i of new Set(m.chunks.map(ch=>ch.tex).filter(Boolean)))read(k+'/t'+i+'.png')}
 const plants=decodeGrovePlants(read('grove/plants.raw.bin')),grove=decodeGroveMap(read('grove/0.31.raw.bin'),plants);assert.ok(grove.trees.length>0&&grove.cells.length>0&&grove.tufts.at.length>0);console.log('Verified original meshes, Peeko, smash rocks and Route 116 Grove:',grove.trees.length,'trees,',grove.cells.length,'cells')
 }
 console.log('PASS exact original Route 116 and Rusturf Tunnel catalog, prop and Peeko actor guards, linked city, Classic fallback')
})().catch(e=>{console.error(e);process.exit(1)});
