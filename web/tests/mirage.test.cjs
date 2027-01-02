const assert=require('node:assert/strict');
(async()=>{
 const {MIRAGE_ROUTE,MIRAGE_SECOND,readMirage,mirageCamera,mirageInk}=await import('../dist/emerald-mirage.mjs');
 const {readMirageFloor,mirageFloor,mirageFloorGeometry,mirageFloorPlayer,mirageFloorPose,mirageFloorOpacity,mirageFloorInk}=await import('../dist/emerald-mirage-floor.mjs');
 const save=0x02025000,layout=0x083f8324,words=new Map([[0x03005d8c,save],[0x02037318,layout]]),halves=new Map([[save,19],[save+2,59],[0x02032318+2*((58+7)*55+19+7),0x3e4]]),bytes=new Map();
 const r={gameCode:'BPEE',crc32:0x1f1c08fb,word:a=>words.get(a)||0,half:a=>halves.get(a)||0,signedHalf:a=>halves.get(a)||0,byte:a=>bytes.get(a)||0};
 assert.equal(readMirage({...r,crc32:0},MIRAGE_ROUTE,false),null);
 const tower=readMirage(r,MIRAGE_ROUTE,false);assert.equal(tower.height,1);const ink=mirageInk(tower,[19,59]);assert.ok(ink.vertices.length>500);assert.ok(ink.vertices.every(v=>v.p.toArray().every(Number.isFinite)&&v.c.every(Number.isFinite)));assert.deepEqual(mirageCamera(tower,[19,59]),[19,59]);
 words.set(0x02037318,0x08470bd8);assert.equal(readMirage(r,MIRAGE_ROUTE,false).height,0);
 assert.equal(mirageFloor(MIRAGE_SECOND),true);assert.equal(readMirageFloor(r,MIRAGE_SECOND,false),null);
 const cells=[{x:3,z:4,kind:6},{x:4,z:4,kind:5}],g=mirageFloorGeometry(cells);assert.ok(g.index.count>100);for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));assert.ok(Math.max(...g.index.array)<g.attributes.position.count);g.dispose();
 const s={face:2,x:3,z:4,graphic:0,phase:4,progress:21,fade:8};const a=mirageFloorPlayer(s,MIRAGE_SECOND,0);assert.equal(a.id,255);assert.ok(mirageFloorPose(s,[a])[0].scale<.84);assert.equal(mirageFloorOpacity(s),.5);assert.equal(mirageFloorOpacity({...s,fade:16}),0);assert.ok(mirageFloorInk({...s,progress:8}).vertices.length>0);assert.equal(mirageFloorInk(s,true).vertices.length,0);
 console.log('PASS original Mirage layout, source-matched masonry, cracked metatile geometry, hidden avatar and fracture phase poses');
})().catch(e=>{console.error(e);process.exitCode=1});
