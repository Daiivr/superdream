const assert=require('node:assert/strict');
(async()=>{
 const {Circuit,validCircuit}=await import('../dist/emerald-circuit.mjs');
 // Small synthetic grid using the same native field tile IDs as Circuit.swift.
 // A painted switch must follow the observed low ten tile bits, never a tap.
 const beams=Array.from({length:7},(_,i)=>({x:i+1,z:11,on:i<4?552:554,bank:i<4?'green':'red',from:{x:i+.2,y:.81,z:11},to:{x:i+1.8,y:.81,z:11}}));
 const switches=Array.from({length:4},(_,i)=>({x:i,z:12,y:.038,pressed:518}));
 const spec={beams,switches},tiles=new Uint16Array(210),s={id:10,width:10,height:21,frame:1,tiles};
 assert(validCircuit(spec));assert(!validCircuit({...spec,beams:spec.beams.slice(1)}));
 for(const b of beams.slice(0,4))tiles[b.z*10+b.x]=b.on|0x3c00;
 const c=new Circuit();assert(c.sample(spec,s));assert.deepEqual(c.gates,[true,true,true,true,false,false,false]);
 assert.equal(c.buttons().length,4);assert.equal(c.buttons()[0].id,9300);assert.equal(c.buttons()[0].asset,'props/dynamo-key');assert.equal(Math.abs(c.buttons()[0].lift),0);
 const k=c.draw(true);assert(k.vertices.length>0);assert(k.vertices.every(x=>Number.isFinite(x.p.x)&&x.c.every(Number.isFinite)));
 // Live tile changes propagate per emulated frame and repeated observations don't advance time.
 tiles[111]=568;tiles[115]=554|0x3c00;tiles[120]=518;
 assert(c.sample(spec,{...s,frame:2}));assert.equal(c.gates[0],false);assert.equal(c.gates[4],true);assert(Math.abs(c.buttons()[0].lift+.018*.37)<1e-9);
 const before=c.draw(false).vertices.length;const clock=c.clock;c.sample(spec,{...s,frame:2});assert.equal(c.clock,clock);assert.equal(c.draw(false).vertices.length,before);
 // Save-state seek snaps to the correct grid rather than animating an old circuit.
 c.sample(spec,{...s,frame:3});assert(c.buttons()[0].lift<-.006);
 c.sample(spec,{...s,frame:1000});assert.equal(c.buttons()[0].lift,-.018);assert.deepEqual(c.gates,[false,true,true,true,true,false,false]);
 assert.equal(c.sample(spec,{...s,id:512}),false);assert.equal(c.buttons().length,0);assert.equal(c.draw().vertices.length,0);
 assert.equal(c.sample(spec,{...s,tiles:[]}),false);
 console.log('PASS native circuit grid, seven beams, four dynamic buttons, pulse interpolation, save seek and field exit');
})().catch(e=>{console.error(e);process.exit(1)});
