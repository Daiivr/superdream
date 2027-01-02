const assert=require('node:assert/strict');
(async()=>{
 const {readIceCells,iceGymCamera,iceGymGeometry,IceGymMotion}=await import('../dist/emerald-ice-gym.mjs');
 const grid=new Uint16Array(17*26), stairs=[4,5,10,11,15,16];
 for(const z of stairs)grid[z*17+8]=0x20f;
 let count=0;for(let z=4;z<=19;z++)for(let x=3;x<=13&&count<64;x++)if(!grid[z*17+x]){grid[z*17+x]=0x20d;count++}
 const cells=readIceCells(grid);assert.equal(cells.length,70);assert.equal(cells.filter(c=>c.kind===0).length,64);
 assert.equal(readIceCells(grid,16,26),null);const bad=grid.slice();bad[4*17+3]=0;assert.equal(readIceCells(bad),null);
 const varied=grid.slice();varied[4*17+3]=0x20e;varied[4*17+4]=0x206;varied[5*17+8]=0x207;const mixed=readIceCells(varied);assert.equal(mixed.filter(c=>c.kind===1).length,1);assert.equal(mixed.filter(c=>c.kind===2).length,1);assert.equal(mixed.filter(c=>c.kind===4).length,1);
 const s={map:15,tick:12,x:3,z:4,phase:0,progress:0,cells};
 let g=iceGymGeometry(mixed,s);assert.ok(g.index.count>0);for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));assert.ok(g.index.array.every(i=>i<g.attributes.position.count));assert.ok(g.attributes.color.array.every(c=>c>=0&&c<=1));g.dispose();
 const cam=iceGymCamera(s,[8,16],2);assert.ok(cam.projection.elements.every(Number.isFinite));assert.equal(iceGymCamera({...s,map:16},[8,16],2),null);assert.equal(iceGymCamera(s,[8,16],0),null);
 const motion=new IceGymMotion();motion.sample(s);motion.sample({...s,tick:13,cells:mixed});assert.ok(motion.strike);motion.sample({...s,tick:20,cells:mixed});assert.equal(motion.strike,null);motion.sample({...s,phase:3,progress:10});assert.ok(motion.draw(false).vertices.length);assert.equal(motion.draw(true).vertices.length,0);
 console.log('PASS original Ice Gym grid, fracture/hole/chute/stair geometry, camera and effects');
})().catch(e=>{console.error(e);process.exit(1)});
