const fs=require('fs'), assert=require('node:assert/strict'), crypto=require('crypto'),{pathToFileURL}=require('url'),path=require('path');
const create=require('../dist/vendor/mgba/mgba.js');
(async()=>{
 const {Emulator,observeGrove,groveKeys,SAMPLE_SHA1}=await import(pathToFileURL(path.join(__dirname,'../dist/core.mjs')));
 let core=await Emulator.create(create,{wasmBinary:fs.readFileSync(__dirname+'/../dist/vendor/mgba/mgba.wasm')});
 const rom=new Uint8Array(fs.readFileSync(__dirname+'/../dist/samples/sunseed.gba'));
 assert.equal(crypto.createHash('sha1').update(rom).digest('hex'),SAMPLE_SHA1);console.log('PASS exact upstream Sunseed ROM SHA-1');
 core.boot(rom,0);for(let i=0;i<12;i++)core.step();let initial=observeGrove(core.frame());assert.deepEqual(initial,{bee:[0,0],flower:[34,26]});assert.equal(core.frame().width,240);assert.equal(core.frame().height,160);assert.ok(Math.abs(core.rate-59.7275)<.001);console.log('PASS real GBA emulation boots and provides framebuffer markers at native framerate');
 const snapshot=core.saveState();assert.ok(snapshot.length>0);
 for(let i=0;i<12;i++)core.step(16);let moved=observeGrove(core.frame());assert.deepEqual(moved.bee,[12,0]);console.log('PASS actual ROM responds to D-pad movement');
 for(let i=0;i<80;i++){const s=observeGrove(core.frame());core.step(groveKeys(s,initial.flower));}let pollinated=observeGrove(core.frame());assert.notDeepEqual(pollinated.flower,initial.flower);console.log('PASS Grove adapter directs real ROM input and cartridge advances to a new flower');
 assert.ok(core.loadState(snapshot));core.step();assert.deepEqual(observeGrove(core.frame()).bee,[0,0]);console.log('PASS native save-state restores cartridge position');
 const stateSize=snapshot.length;assert.equal(core.loadState(new Uint8Array(stateSize-1)),false);console.log('PASS wrong-length state rejected');
 core.reset();for(let i=0;i<12;i++)core.step();assert.deepEqual(observeGrove(core.frame()),initial);core.close();assert.equal(core.loaded,false);console.log('PASS power-cycle and session teardown');
})().catch(e=>{console.error(e);process.exit(1)})
