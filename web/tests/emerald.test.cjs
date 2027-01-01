// Synthetic memory and geometry fixtures only. No copyrighted ROM or assets.
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),crypto=require('crypto');
(async()=>{
 const {GbaObservation,GBA_STATE_SIZE,GBA_STATE_MAGIC}=await import('../dist/gba-observation.mjs');
 const {observeEmerald,EMERALD_SHA1}=await import('../dist/emerald-observer.mjs');
 const {decodeNativeChunk,validateChunk}=await import('../dist/emerald-mesh.mjs');
 const {expandFrames}=await import('../scripts/install-emerald-graphics.mjs');
 const ram=Buffer.alloc(GBA_STATE_SIZE),rom=Buffer.alloc(0x500000);
 rom.write('BPEE',0xac);ram.write('BPEE',0x1c);ram.writeUInt32LE(GBA_STATE_MAGIC,0);ram.writeUInt32LE(0x1f1c08fb,8);
 const rOff=a=>a>=0x08000000?[rom,a-0x08000000]:a>=0x03000000?[ram,0x19000+a-0x03000000]:[ram,0x21000+a-0x02000000];
 const w=(a,x)=>{let [b,p]=rOff(a);b.writeUInt32LE(x,p)},h=(a,x)=>{let [b,p]=rOff(a);b.writeUInt16LE(x,p)},b=(a,x)=>{let [buf,p]=rOff(a);buf[p]=x};
 const make=()=>new GbaObservation(ram,rom);
 const save=0x02010000,layout=0x08000100,events=0x08000200,table=0x08000300,header=0x08000400;
 w(0x030022c4,0x08085e5d);w(0x03005d8c,save);h(save+4,0x900);h(save,5);h(save+2,9);
 w(0x02037318,layout);w(0x0203731c,events);w(0x08486578,table);w(table+9*4,header);w(header,layout);w(header+4,events);w(layout,20);w(layout+4,20);
 const object=0x02037350;b(object,1);b(object+2,1);b(object+4,0);b(object+8,255);h(object+16,12);h(object+18,16);h(object+20,12);h(object+22,16);b(object+24,1);
 h(0x02032318+2*(7*35+7),0x1234);
 const correct=observeEmerald(make(),EMERALD_SHA1);assert.equal(correct.phase,'field');assert.equal(correct.id,0x900);assert.deepEqual([correct.player.x,correct.player.z],[5,9]);assert.equal(correct.tiles[0],0x1234);console.log('PASS exact native save layout, field identity and coordinates');
 assert.equal(observeEmerald(make(),'mismatch'),null);w(0x030022c4,0x08000000);assert.equal(observeEmerald(make(),EMERALD_SHA1).phase,'classic');w(0x030022c4,0x08085e5d);w(header,layout+4);assert.equal(observeEmerald(make(),EMERALD_SHA1).phase,'classic');w(header,layout);console.log('PASS wrong ROM and map/menu handoffs fall back');
 const r=make();assert.equal(r.word(0x03005d8c),save);assert.equal(r.valid(0x0203ffff,2),false);assert.equal(r.word(0x01000000),0);const copy=r.copy(0x02010000,4);copy[0]=200;assert.equal(r.half(save),5);console.log('PASS bounded read-only memory view');
 const v=Buffer.alloc(60),i=Buffer.alloc(12);for(let k=0;k<3;k++){v.writeInt16LE(k*768,k*20);v[k*20+11]=255;v[k*20+10]=v[k*20+12]=128;v[k*20+14]=160;i.writeUInt32LE(k,k*4)}
 const c={vertex:0,start:60,stride:60,count:3,poses:1,actor:0,material:0,tex:0,left:0,right:2,near:0,far:1,top:2};
 const mesh=decodeNativeChunk(c,v,i);assert.deepEqual([...mesh.positions],[0,0,0,1,0,0,2,0,0]);assert.equal(mesh.colors[0],1);assert.equal(mesh.normals[1],1);assert.equal(mesh.indices[2],2);i.writeUInt32LE(3,8);assert.throws(()=>decodeNativeChunk(c,v,i));assert.throws(()=>validateChunk({...c,start:61},72));console.log('PASS exact packed native vertex decode and index validation');
 const raw=Buffer.from([1,2,3,4]),fr=Buffer.concat([Buffer.from([0,4,0,0,0]),raw]);assert.deepEqual(expandFrames(fr,4),raw);assert.throws(()=>expandFrames(fr.subarray(0,-1),4));console.log('PASS graphics frame decoder rejects truncation');
 // A private cartridge may optionally be tested by passing explicit local paths.
 // Never track those files in the repo; no fixture state is distributed.
 if(process.env.PRISM_TEST_ROM&&process.env.PRISM_TEST_STATE){
  const {Emulator,KEYS}=await import('../dist/core.mjs'),create=require('../dist/vendor/mgba/mgba.js');
  const game=new Uint8Array(fs.readFileSync(process.env.PRISM_TEST_ROM)),digest=crypto.createHash('sha1').update(game).digest('hex');assert.equal(digest,EMERALD_SHA1);
  const core=await Emulator.create(create,{wasmBinary:fs.readFileSync(path.join(__dirname,'../dist/vendor/mgba/mgba.wasm'))});core.boot(game,0);
  const snapshot=new Uint8Array(fs.readFileSync(process.env.PRISM_TEST_STATE));assert.ok(core.loadState(snapshot));
  const read=()=>observeEmerald(GbaObservation.capture(core,game),digest);
  const a=read();assert.equal(a.phase,'field');assert.equal(a.id,0x900);
  for(let j=0;j<48;j++)core.step(KEYS.DOWN);const moved=read();assert.equal(moved.phase,'field');assert.ok(moved.player.z>a.player.z);
  assert.ok(core.loadState(snapshot));assert.equal(read().player.z,a.player.z);core.close();console.log('PASS private compatible cartridge walks live field and restores position');
 }
})().catch(e=>{console.error(e);process.exit(1)})
