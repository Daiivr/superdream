const assert=require('node:assert/strict');
(async()=>{
 const {WindWindow,windLattice,windNoise,WIND_CELLS,WIND_CELL}=await import('../dist/emerald-wind.mjs');
 assert.equal(WIND_CELLS,160);assert.equal(WIND_CELL,.25);
 for(const [i,j,k,value] of [[0,0,61,16147530],[1,-2,62,7077416],[-33,78,92,9564302],[2147483647,-2147483648,96,6765446]]){assert.equal(windLattice(i,j,k)*16777216,value);assert.equal(windNoise(i,j,k),windLattice(i,j,k))}
 const w=new WindWindow(),a=w.step(1,1,[5,9],[[5,9],[4,8]],false,.46);
 assert.deepEqual(a.now,[1,0,0,0]);assert.deepEqual(a.base,[-60,-60,0,0]);assert.deepEqual(a.airAt,[0,0,.025,1]);assert.equal(a.cell[2],1);
 const b=w.step(1.05,1,[5.25,9],[[5.25,9],[4,8]],false,.46);assert.equal(b.now[2],6);assert.ok(Math.abs(b.now[1]-.05/6)<1e-8);assert.ok(Math.abs(b.body[0][2]-5)<1e-8);assert.equal(b.cell[2],0);
 const c=w.step(1.06,2,[5.25,39],[[5.25,39]],true,.46);assert.deepEqual(c.airAt,[0,-30,.025,1]);assert.ok(Math.abs(c.body[0][0]-5.25)<1e-8);assert.deepEqual(c.body[0].slice(2),[0,0]);assert.equal(c.now[3],1);
 const d=w.step(3,2,[5.25,39],[[5.25,39]],true,.46);assert.equal(d.cell[2],1);assert.equal(d.now[2],0);
 const e=w.step(2,2,[5.25,39],[[5.25,39]],true,.46);assert.equal(e.cell[2],1);
 console.log('PASS native wind lattice, anchored toroidal map, substeps, body velocity, map crossing, time reset and calm');
})().catch(e=>{console.error(e);process.exit(1)});
