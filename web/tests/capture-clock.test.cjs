const assert=require('node:assert/strict');
(async()=>{const {NativeCaptureClock,captureTime,captureCenter,captureBall,captureFoe}=await import('../dist/emerald-capture.mjs');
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
 if(process.env.PRISM_PRIVATE_TEST){const fs=require('node:fs'),path=require('node:path'),dir=process.env.PRISM_PRIVATE_TEST,{Emulator}=await import('../dist/core.mjs'),{GbaObservation}=await import('../dist/gba-observation.mjs'),{observeSingleBattle}=await import('../dist/emerald-battle-reader.mjs'),{EMERALD_SHA1}=await import('../dist/emerald-observer.mjs'),rom=fs.readFileSync(path.join(dir,'cartridge.gba')),emu=await Emulator.create(require('../dist/vendor/mgba/mgba.js'),{wasmBinary:fs.readFileSync(path.join(__dirname,'../dist/vendor/mgba/mgba.wasm'))});
  emu.boot(rom,0);emu.loadState(fs.readFileSync(path.join(dir,'capture-bag.state')));const clock=new NativeCaptureClock(),phases=new Set();let valid=0,active=0,caught=false,throwFrame=-1,registration=false;
  for(let i=0;i<2500;i++){const obs=GbaObservation.capture(emu,rom),f=observeSingleBattle(obs,EMERALD_SHA1);if(f){valid++;assert.ok(clock.sample(f));if(clock.state){phases.add(clock.state.phase);if(clock.state.phase==='ball'){active++;if(throwFrame<0)throwFrame=f.frame;assert.equal(clock.state.code,4);assert.equal(clock.state.kind,4);assert.equal(captureTime(clock.state).t,f.frame-throwFrame)}}if(f.outcome===7)caught=true;if(f.captureReturn)registration=true;if(f.menu===1&&i>300)break}else clock.reset();
   let key=i%16===0?1:0;if(f?.menu===4)key=i%16===0?2:0;emu.step(key)}
  emu.close();assert.ok(valid>1100&&active===448&&caught&&['ready','ball','caught'].every(k=>phases.has(k)));
  console.log('PASS real cartridge ball-use transition, '+active+' throw frames, '+valid+' valid battle frames, actual caught outcome; registration portrait observed: '+registration)
 }
 console.log('PASS source capture ready/throw/escape/caught gate, discontinuous restores and cartridge-owned outcome timing')
})().catch(e=>{console.error(e);process.exit(1)})
