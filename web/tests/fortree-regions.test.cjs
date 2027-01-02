const assert=require('node:assert/strict');
(async()=>{
 const c=require('../dist/emerald-graphics-catalog.json'),{supportedField}=await import('../dist/emerald-regions.mjs'),{ledgeRelief,reliefHeight,regionGround,actorGround}=await import('../dist/emerald-ledge-relief.mjs');
 const expected=[[8704,40,140,false,'0.34'],[1024,40,20,false,'0.4'],[8960,40,100,false,'0.35'],[9216,80,20,false,'0.36'],[9728,140,20,false,'0.38'],[32,20,13,true,'32.0'],[288,20,11,true,'32.1'],[544,10,9,true,'32.2'],[12,8,6,true,'12.0'],[268,20,25,true,'12.1'],[524,14,9,true,'12.2'],[780,14,10,true,'12.3'],[1036,11,8,true,'12.4'],[1292,8,6,true,'12.5'],[1548,8,6,true,'12.6'],[1804,8,6,true,'12.7'],[2060,8,6,true,'12.8'],[2316,8,6,true,'12.9']];
 for(const [id,w,h,indoor,stem] of expected){const a=c.areas[id];assert.deepEqual([a.width,a.height,a.indoor,a.metadata,a.mesh],[w,h,indoor,'regions/'+stem+'.json','regions/'+stem+'.bin']);assert.ok(c.entries[a.metadata]&&c.entries[a.mesh]);assert.ok(supportedField({id,width:w,height:h,phase:'field',player:{graphic:0},airGates:id===268?Array.from({length:8},()=>({orientation:0,remaining:0})):null},c));if(!indoor){const k='grove/'+stem+'.raw.bin';assert.equal(c.derived[k].source,'grove/'+stem+'.bin');assert.match(c.derived[k].sha256,/^[0-9a-f]{64}$/);assert.ok(c.entries[c.derived[k].source].stored)}}
 // Native relief is a (rate+1)^2 tile sample, interpolated in native X/Z coordinates.
 const heights=Buffer.from([0,128,255,0,128,255,0,128,255]).toString('base64');
 const ledge=ledgeRelief({rate:2,tiles:[3],heights},3,4);assert.ok(Math.abs(reliefHeight(ledge,0,1,3)-128/255)<1e-10);
 assert.equal(reliefHeight(ledge,2,1,3),0);assert.equal(reliefHeight(ledge,-1,1,3),0);
 const maps=[{offset:{x:5,z:-2},map:{width:3,height:4,ledge}}];
 assert.ok(Math.abs(regionGround(maps,5,-1)-128/255)<1e-10);
 // Native Pose.ground blends the actual two-tile jump endpoints.
 const g=(x,z)=>z<0?1:0;
 assert.equal(actorGround({px:0,pz:0,action:12,progress:.5,facing:1},g),.5);
 assert.equal(actorGround({px:0,pz:0,action:255,progress:1,facing:1},g),0);
 assert.throws(()=>ledgeRelief({rate:2,tiles:[1,1],heights:Buffer.alloc(18).toString('base64')},3,4));
 assert.throws(()=>ledgeRelief({rate:2,tiles:[1],heights:''},3,4));
 console.log('PASS native Route 119/Fortree map shapes and strict source-derived two-tile ledge relief interpolation');
})().catch(e=>{console.error(e);process.exitCode=1});
