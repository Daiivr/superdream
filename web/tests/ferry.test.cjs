const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
(async()=>{
 const {Ferry,FerryWake,FERRY_VESSEL,FERRY_HELM,FERRY_GULL,nativeCoastalStride}=await import('../dist/emerald-ferry.mjs'),{ferryServes,ferryPassenger}=await import('../dist/emerald-observer.mjs'),{normalizeMap,actorAsset,supportedField,fieldCamera}=await import('../dist/emerald-regions.mjs'),{decodeGroveMap,decodeGrovePlants}=await import('../dist/emerald-grove.mjs'),c=require('../dist/emerald-graphics-catalog.json');
 assert.deepEqual([0x1300,0x1400,0x1500,0x0b00,0x1600,0x1700,0x1800,17,0x1900].map(ferryServes),[true,true,true,true,true,true,true,false,false]);
 const mock=new Map(),r={byte:a=>mock.get(a)||0},object=0x02037350;mock.set(0x03000f2c,1);
 for(const [i,id,g,hidden] of [[0,255,89,32],[2,7,88,0]])for(const [o,v] of [[0,1],[1,hidden],[4,i],[5,g],[8,id]])mock.set(object+i*36+o,v);
 const launch={id:7,graphic:88,px:22,pz:10,facing:1,mapId:4864};
 assert.deepEqual(ferryPassenger(r,5120,[launch]),{...launch,id:255,graphic:89});
 assert.equal(ferryPassenger(r,17,[launch]),null);assert.equal(ferryPassenger(r,5120,[]),null);mock.set(object+1,0);assert.equal(ferryPassenger(r,5120,[launch]),null);mock.set(object+1,32);mock.set(0x03000f2c,0);assert.equal(ferryPassenger(r,5120,[launch]),null);
 const maps=[{id:5120,links:[{id:4864,x:0,z:-80},{id:5376,x:0,z:80}]},{id:5376,links:[{id:5120,x:0,z:-80},{id:2816,x:60,z:20}]}],f=new Ferry();
 const rider=(frame,map,x,z)=>{let b={...launch,px:x,pz:z};return {s:{frame,id:map.id,ferryAboard:true},a:[b,{...b,id:255,graphic:0}]}};
 let a=rider(1,maps[0],22,79);let cast=f.sample(a.s,maps[0],a.a);assert.deepEqual(cast.map(v=>v.id),[FERRY_VESSEL,FERRY_HELM,255,FERRY_GULL]);assert.equal(actorAsset(cast[0],maps[0],c).key,'props/launch');
 assert.equal(cast.find(v=>v.id===255).scale,.74);assert.equal(cast.find(v=>v.id===FERRY_HELM).scale,.76);assert.equal(f.sample(a.s,maps[0],a.a),cast);
 for(let i=2;i<=6;i++){a=rider(i,maps[0],22,79+(i-1)*.15);f.sample(a.s,maps[0],a.a)}
 const before=f.center[1];a=rider(7,maps[1],22,0);cast=f.sample(a.s,maps[1],a.a);assert.ok(Math.abs(f.center[1]+80-before)<.5,'map transfer preserves world-space center');assert.ok(f.riding&&f.camera);assert.deepEqual(f.wake.offset,[0,-80]);
 assert.ok(cast.every(v=>Number.isFinite(v.px)&&Number.isFinite(v.pz)));
 const wake=new FerryWake();for(let i=0;i<20;i++)wake.sample([2,i*.2],[0,1],.8,0,i);
 assert.ok(wake.quads().length>0);const n=wake.history.length;wake.rebase([0,-80]);assert.equal(wake.history.length,n);assert.deepEqual(wake.offset,[0,-80]);
 for(let i=0;i<55;i++)wake.sample([2,4],[0,1],0,0,20+i);assert.equal(wake.history.length,0);
 const swim=nativeCoastalStride(43,0,0,.84,0);assert.ok(swim.lift<-.77&&swim.lift>-.83);assert.ok(swim.tilt>.14);const peeko=nativeCoastalStride(211,0,.15,.84,0);assert.equal(peeko.weight,.16);assert.ok(peeko.lift>0);assert.equal(nativeCoastalStride(21,0,0,.84,0),null);
 const specs=[17,2816,5120,5376,5632].map(id=>c.areas[id]);assert.deepEqual(specs.map(s=>[s.name,s.width,s.height]),[['Mr. Briney’s Cottage',12,9],['Dewford Town',20,20],['Route 105',40,80],['Route 106',80,20],['Route 107',60,20]]);
 assert.equal(c.areas[5120].nativeWithoutGrove,true);assert.equal(c.areas[5376].nativeWithoutGrove,true);assert.ok(c.derived['grove/0.11.raw.bin']&&c.derived['grove/0.22.raw.bin']);for(const s of specs)assert.ok(supportedField({id:s.id,phase:'field',width:s.width,height:s.height,player:{graphic:89}},c));
 const edge=fieldCamera(1,1,1.5,{id:5120,width:40,height:80,links:[]});assert.ok(edge.target[0]<1.1);
 if(process.env.PRISM_GRAPHICS_ROOT){const read=k=>{const b=new Uint8Array(fs.readFileSync(path.join(process.env.PRISM_GRAPHICS_ROOT,k))),d=c.entries[k]||c.derived[k];assert.equal(b.length,d.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),d.sha256);return b};for(const spec of specs){const m=normalizeMap(JSON.parse(new TextDecoder().decode(read(spec.metadata))),spec,c);assert.ok(m.chunks.length);read(spec.mesh);for(const t of new Set(m.chunks.map(x=>x.texture).filter(Boolean)))read(t)}
  for(const name of ['props/launch','humans/21','humans/211','humans/42','humans/43']){let s=JSON.parse(new TextDecoder().decode(read(name+'/scene.json')));read(name+'/scene.bin');for(const t of new Set(s.chunks.map(x=>x.tex).filter(Boolean)))read(name+'/t'+t+'.png')}
  const plants=decodeGrovePlants(read('grove/plants.raw.bin'));for(const n of ['0.11','0.22']){const g=decodeGroveMap(read('grove/'+n+'.raw.bin'),plants);console.log('Verified original Grove',n,g.trees.length,'trees',g.cells.length,'cells')}
 }
 console.log('PASS native ferry passenger gates, launch/crew/Peeko deck placement, cross-map rebase and wake, original cottage and coastal assets');
})().catch(e=>{console.error(e);process.exit(1)});
