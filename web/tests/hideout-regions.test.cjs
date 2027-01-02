const assert=require('node:assert/strict'),c=require('../dist/emerald-graphics-catalog.json');
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
(async()=>{
 const {normalizeMap,actorAsset,fieldActors}=await import('../dist/emerald-regions.mjs');
 const ids=[23,24,25,86,87,88,89,90,91,92,93].map(i=>24+256*i);
 for(const id of ids){const a=c.areas[id];assert.ok(a?.indoor&&a.width>0&&a.height>0);for(const k of [a.metadata,a.mesh])assert.match(c.entries[k].sha256,/^[a-f0-9]{64}$/);
  if(process.env.PRISM_GRAPHICS_CACHE){const bytes=fs.readFileSync(path.join(process.env.PRISM_GRAPHICS_CACHE,a.metadata)),mesh=fs.readFileSync(path.join(process.env.PRISM_GRAPHICS_CACHE,a.mesh));for(const [k,b] of [[a.metadata,bytes],[a.mesh,mesh]]){assert.equal(b.length,c.entries[k].bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),c.entries[k].sha256)}const meta=normalizeMap(JSON.parse(bytes),a,c);assert.ok(meta.chunks.length);assert.equal(meta.id,id)}
 }
 const a=c.areas[22040];assert.equal(a.name,'Magma Hideout 1F');assert.equal(c.areas[6424].name,'Aqua Hideout B2F');
 assert.equal(actorAsset({id:1,graphic:119}, {id:22040,graphics:{1:119}},c).key,'humans/119');
 const map={id:22040,propIDs:[],actors:{},graphics:{4:87}};
 const cast=fieldActors({id:22040,player:{id:255,graphic:0},actors:[{id:4,graphic:87,px:2.5,pz:4,mapId:22040}]},map);
 assert.equal(cast[1].asset,'props/boulder');assert.ok(cast[1].lift>0);
 console.log('PASS eight original Magma Hideout and three Aqua Hideout metadata/geometry registrations, live boulder binding'+(process.env.PRISM_GRAPHICS_CACHE?' and original byte-level SHA verification':''));
})().catch(e=>{console.error(e);process.exit(1)});
