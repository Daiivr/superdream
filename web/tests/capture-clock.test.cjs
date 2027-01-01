const assert=require('node:assert/strict');
(async()=>{const {NativeCaptureClock,captureTime,captureCenter,captureBall,captureFoe,captureCompose,captureThrowWide}=await import('../dist/emerald-capture.mjs');
 const base={count:2,flags:4,trainer:false,frame:1,item:4,script:0x082dbd79,opcode:0xef,battlers:[{command:16},{mon:{personality:44},absent:false}],executing:1,attacker:0,target:1,menu:0,outcome:0};
 const thrown=(frame,code)=>({...base,frame,script:code===4?0x082dbd84:0x082dbdd4,battlers:[{command:13,argument:code},base.battlers[1]]});
 const landing=.115*1.13+.003-.012;for(const tick of [107,133,155,174])assert.ok(Math.abs(captureCenter(tick,1.12)[1]-landing)<1e-8);const ball=captureBall({phase:'ball',code:4,origin:0,frame:205,kind:4},1.12,null,205);assert.ok(ball.ball.scale>1);assert.equal(captureFoe({phase:'ball',code:4,origin:0,frame:78},{x:11,z:14,y:0,scale:1,tilt:0,yaw:0},1.12),null);const c=new NativeCaptureClock();assert.equal(c.sample(thrown(1,4)),false);assert.equal(c.state,null);
 assert.ok(c.sample(base));assert.equal(c.state.phase,'ready');assert.equal(captureTime(c.state).t,-26);
 assert.ok(c.sample({...base,frame:2,battlers:[{command:-1},base.battlers[1]]}));assert.ok(c.sample(thrown(3,4)));assert.equal(c.state.phase,'ball');assert.equal(captureTime(c.state).t,0);
 assert.ok(c.sample(thrown(4,4)));assert.equal(captureTime(c.state).t,1);
 assert.ok(c.sample({...base,frame:5,script:0x082dbda5,battlers:[{command:16},base.battlers[1]]}));assert.equal(c.state.phase,'caught');assert.equal(captureTime(c.state).t,448);
 c.reset();assert.ok(c.sample(base));assert.ok(c.sample(thrown(2,2)));assert.equal(captureTime({...c.state,frame:326}).breakAge,0);
 assert.equal(c.sample(thrown(5,2)),false);assert.equal(c.state,null);
 assert.ok(c.sample({...base,frame:20,outcome:7,script:0,captureReturn:true}));assert.equal(c.state.returning,true);assert.equal(captureTime(c.state).swing,null);
 const {captureInk}=await import('../dist/emerald-rescue-ink.mjs'),T=await import('../dist/vendor/three/three.module.min.js');let geometryFrames=0,impactFrames=0,stars=0;const lens={center:[10,.61,15],values:[-.17,.46,0,1.6]};
 for(let n=0;n<=448;n++){const shot={phase:'ball',code:4,origin:0,frame:n,kind:4},portion=captureBall(shot,1.12,null,n),camera=captureThrowWide(shot,1.8,1.12,captureCompose(shot,1.8,1.12,lens),v=>v),g=captureInk(shot,portion,1.12,new T.Vector3(10,3,18),null);assert.ok(camera.center.every(Number.isFinite)&&camera.values.every(Number.isFinite)&&camera.values[3]>0);assert.ok(g.vertices.every(v=>v.p.toArray().every(Number.isFinite)&&v.c.every(Number.isFinite)));if(g.vertices.length)geometryFrames++;if(g.impact)impactFrames++;if(n>=392&&n<424&&g.vertices.length)stars++;}
 assert.ok(geometryFrames>80&&impactFrames>50&&stars>0);const escape={phase:'escape',code:1,origin:0,frame:270,kind:4};assert.ok(captureInk(escape,captureBall(escape,1.12,null,270),1.12,new T.Vector3(10,3,18),null).vertices.length>0);console.log('PASS capture source camera and analytic dry-field ink over 449 success frames plus escape');
 console.log('PASS source capture ready/throw/escape/caught gate, discontinuous restores and cartridge-owned outcome timing')
})().catch(e=>{console.error(e);process.exit(1)})
