const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
(async()=>{
const {GbaObservation}=await import('../dist/gba-observation.mjs');
const {EMERALD_SHA1}=await import('../dist/emerald-observer.mjs');
const {observeRescue,RescueChoice,choiceKey}=await import('../dist/emerald-rescue.mjs');
const {validateRig,decodeSkin,idleRig}=await import('../dist/emerald-skin.mjs');
const s={phase:'rescue',mode:1,ready:true,cursor:1};
assert.equal(choiceKey(s,2),16);assert.equal(choiceKey(s,0),32);assert.equal(choiceKey(s,1),1);assert.equal(choiceKey({...s,ready:false},1),0);
const c=new RescueChoice();c.request(s,2,0);assert.equal(c.step(s,0),16);assert.equal(c.step(s,1),0);assert.equal(c.step(s,2),0);assert.equal(c.step({...s,cursor:2},3),1);
assert.equal(c.step({...s,mode:2},4),0);assert.equal(c.step(s,5,64),64);assert.equal(observeRescue(null,EMERALD_SHA1),null);assert.equal(observeRescue({gameCode:'BPEE',crc32:0},EMERALD_SHA1),null);
console.log('PASS cursor-directed input, neutral samples, cancellation and revision gate');
const rig=[{name:'Root',parent:-1,pivot:[0,0,0]},{name:'Child',parent:0,pivot:[1,0,0]}];assert.equal(validateRig(rig),rig);
const skin=decodeSkin(Uint8Array.of(0,1,0,0,128,127,0,0),Uint32Array.of(0),1,2);
assert.deepEqual([...skin.indices],[0,1,0,0]);assert.ok(Math.abs(skin.weights[0]+skin.weights[1]-1)<1e-6);assert.throws(()=>decodeSkin(Uint8Array.of(2,1,0,0,128,127,0,0),Uint32Array.of(0),1,2));assert.throws(()=>validateRig([{...rig[0],parent:0}]));
for(const id of [277,280,283,288])assert.ok(Object.keys(idleRig(id,0.2).angles).length);
console.log('PASS packed skin weights, hierarchy and initial idle tracks');
if(process.env.PRISM_TEST_ROM&&process.env.PRISM_TEST_STARTER_STATE&&process.env.PRISM_TEST_BATTLE_STATE){
 const {Emulator}=await import('../dist/core.mjs');const create=require('../dist/vendor/mgba/mgba.js'),rom=fs.readFileSync(process.env.PRISM_TEST_ROM),digest=crypto.createHash('sha1').update(rom).digest('hex');assert.equal(digest,EMERALD_SHA1);
 const core=await Emulator.create(create,{wasmBinary:fs.readFileSync(__dirname+'/../dist/vendor/mgba/mgba.wasm')});core.boot(rom,0);const load=p=>assert.ok(core.loadState(fs.readFileSync(p))),read=()=>observeRescue(GbaObservation.capture(core,rom),digest);
 const choose=(target,done)=>{let state=read(),intent=new RescueChoice();intent.request(state,target,0);for(let tick=0;tick<720;tick++){if(tick%3===0)state=read();if(done(state))return state;core.step(intent.step(state,tick))}throw Error('No real cursor transition')};
 load(process.env.PRISM_TEST_STARTER_STATE);assert.equal(read().mode,1);assert.equal(choose(2,s=>s?.mode===2).selected.id,283);console.log('PASS real cartridge starter selection using normal inputs');
 load(process.env.PRISM_TEST_BATTLE_STATE);let start=read();assert.equal(start.ally.id,280);assert.equal(start.foe.hp,13);let moves=choose(0,s=>s?.mode===5);assert.equal(moves.ally.moves[0].pp,35);
 let hit=choose(0,s=>s?.foe?.hp<13);assert.equal(hit.foe.hp,8);assert.equal(hit.ally.moves[0].pp,34);console.log('PASS real Fight and Scratch input decreases actual HP and PP');core.close();
}
})().catch(e=>{console.error(e);process.exit(1)})
