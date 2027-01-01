const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
(async()=>{
 const {grovePacket,decodeGrovePlants,decodeGroveMap,grassDetail,crownDetail,grassDraw,crownDraw,groveBudget,replacesGrass,nativeWoodIndices,nativeGroveName}=await import('../dist/emerald-grove.mjs');
 const packet=(head,raw)=>{let h=Buffer.from(JSON.stringify(head)),prefix=Buffer.alloc(8);prefix.writeBigUInt64LE(BigInt(h.length));return Buffer.concat([prefix,h,raw])};
 const raw=Buffer.alloc(8);raw.writeUInt16LE(1,2);const p=grovePacket(packet({bytes:8,table:{ix:[0,2]}},raw));assert.deepEqual([...p.indices('ix',2,2)],[0,1]);assert.throws(()=>p.indices('ix',2,1));assert.throws(()=>p.span('ix',4,3));assert.throws(()=>grovePacket(packet({bytes:9,table:{}},raw)));
 assert.equal(nativeGroveName(0x900),'town');assert.equal(nativeGroveName(0x1000),'0.16');assert.equal(grassDetail(13),1);assert.ok(Math.abs(grassDetail(38)-.24)<1e-9);assert.equal(crownDetail(0),1);assert.ok(Math.abs(crownDetail(42)-.07)<1e-8);
 const c={x:0,z:0};assert.equal(grassDraw(c,[0,10,0],26).indexCount,390);assert.equal(grassDraw(c,[0,10,0],26,1,true,1).indexCount,21);let t={at:[0,0,0,1]};assert.equal(crownDraw(t,[0,10,0],[0,0]).level,3);assert.equal(crownDraw(t,[0,30,0],[0,14]).level,2);assert.ok(Math.abs(groveBudget(1,1900000,950000)-.875)<1e-9);
 // Native material-6 classifier and TownAssets filtered wood.
 const verts=Buffer.alloc(120),indices=Buffer.alloc(24);for(let i=0;i<6;i++){indices.writeUInt32LE(i,i*4);verts[i*20+14]=10;verts[i*20+15]=30;verts[i*20+16]=10;if(i<3)verts[i*20+17]=1}
 assert.ok(replacesGrass({material:6,count:6},verts,indices));assert.equal(nativeWoodIndices({actor:0,count:6},verts,indices,false).length,12);verts[3*20+17]=1;assert.equal(nativeWoodIndices({actor:0,count:6},verts,indices,false).length,24);
 console.log('PASS native Grove bounds, exact triangle/LOD curves, adaptive budget, green-grass and wood filters');
 if(process.env.PRISM_TEST_GROVE){const base=process.env.PRISM_TEST_GROVE,catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/emerald-graphics-catalog.json'))),read=name=>{const b=fs.readFileSync(path.join(base,name)),e=catalog.derived[name];assert.equal(b.length,e.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),e.sha256);return b};const plants=decodeGrovePlants(read('grove/plants.raw.bin'));assert.equal(plants.kinds.length,7);assert.equal(plants.strokes,26);
 for(const [name,trees,cells,tufts]of [['town',231,349,9636],['0.16',132,288,7528],['0.10',53,213,4319]]){const map=decodeGroveMap(read('grove/'+name+'.raw.bin'),plants);assert.equal(map.trees.length,trees);assert.equal(map.cells.length,cells);assert.equal(map.tufts.at.length/4,tufts);assert.ok(map.fields.every(f=>f.length===map.w*map.h*4));}
 console.log('PASS authentic original seven plant kinds, three map packets, placement counts, field textures and native packet SHA-256');
 }
})().catch(e=>{console.error(e);process.exit(1)})
