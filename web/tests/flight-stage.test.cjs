const assert=require('node:assert/strict');
(async()=>{
 const {rideSkeleton,flightPath,flightPose,flightLens}=await import('../dist/emerald-flight-pose.mjs');
 const {chartCells,reliefIndices,shaderSources}=await import('../dist/emerald-flight-stage.mjs');
 const {flightSkyTime,skyMotion}=await import('../dist/emerald-flight-sky.mjs');
 const {FLIGHT}=await import('../dist/emerald-fly.mjs');
 const joints=Array.from({length:17},(_,i)=>({name:i===0?'Root':i===4?'LWing':i===9?'RWing':'Joint'+i,parent:i?0:-1,pivot:[i===4?1:i===9?-1:0,.1,0]}));
 assert.equal(rideSkeleton(309,joints),'bird');assert.equal(rideSkeleton(357,joints),null);
 assert.equal(rideSkeleton(309,joints.map((j,i)=>({...j,parent:i}))),null);
 const page={home:[2,10],cursor:[18,5]};
 const path=flightPath(page,0);assert.ok(path.path(0).distanceTo(path.path(259))>0);
 assert.ok(path.path(0).distanceTo(path.path(129))>0);
 for(const t of [0,45,130,221,259]){
   const pose=flightPose('bird',joints,page,t);assert.ok(pose.center.toArray().every(Number.isFinite));assert.equal(pose.bones.length,17);
   const lens=flightLens(pose,page,t,900/480);assert.ok(lens.clip.elements.every(Number.isFinite));assert.ok(lens.eye.every(Number.isFinite));
 }
 assert.ok(flightPath(page,130).lift>.9);assert.ok(flightPath(page,259).lift<.1);
 assert.ok(flightPath({home:[3,3],cursor:[3,3]},120).path(120).toArray().every(Number.isFinite));
 const g=Array(420).fill(60);g[0]=0;g[1]=56;g[2]=20;const chart=chartCells(g);assert.equal(chart.length,30*17*2);assert.equal(chart[62],1);assert.equal(chart[63],1);assert.ok(Math.abs(chart[64]-1.55)<.0001);assert.equal(chart[65],0);assert.equal(chartCells([]),null);
 const idx=reliefIndices();assert.equal(idx.length,464*256*6);assert.deepEqual(Array.from(idx.slice(0,6)),[0,1,465,465,1,466]);assert.ok(Math.max(...idx.slice(-6))<465*257);
 for(const key of ['horizon','relief','village','orchard','cloud','spray','actor','cape'])assert.ok(shaderSources(key));
 assert.equal(flightSkyTime({phase:FLIGHT.lift,age:100}),134);assert.equal(flightSkyTime({phase:FLIGHT.land,age:20}),282);
 assert.ok(skyMotion({...page,phase:FLIGHT.cross,age:5},900,480));
 console.log('PASS source flight rig gate, circular flight and camera, chart relief, all eight shader pipelines and fallback sky phases');
})().catch(e=>{console.error(e);process.exitCode=1})
