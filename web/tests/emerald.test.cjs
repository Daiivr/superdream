// Synthetic memory and geometry fixtures only. No copyrighted ROM or assets.
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),crypto=require('crypto');
(async()=>{
 const {GbaObservation,GBA_STATE_SIZE,GBA_STATE_MAGIC}=await import('../dist/gba-observation.mjs');
 const {observeEmerald,EMERALD_SHA1}=await import('../dist/emerald-observer.mjs');
 const {decodeNativeChunk,validateChunk}=await import('../dist/emerald-mesh.mjs');
 const {expandFrames}=await import('../scripts/install-emerald-graphics.mjs');
 const {normalizeMap,planPlacements,fieldCamera,fieldActors,actorAsset,actorKey,supportedField}=await import('../dist/emerald-regions.mjs');
 const catalog=require('../dist/emerald-graphics-catalog.json');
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
 // The original gym shaft hides the live hero sprite, but its validated
 // transfer task provides the avatar; ordinary hidden sprites remain Classic.
 h(save+4,0x104);w(0x08486578+4*4,table);w(table+4,header);w(layout,17);w(layout+4,19);
 b(object+1,32);b(0x03000f2c,1);b(0x03005e04,1);w(0x03005e00,0x080b7a8d);h(0x03005e08,2);b(object+24,3);
 const shaft=observeEmerald(make(),EMERALD_SHA1);assert.equal(shaft.phase,'field');assert.equal(shaft.id,260);assert.equal(shaft.spring.kind,1);assert.deepEqual([shaft.player.x,shaft.player.z,shaft.player.facing],[5,9,3]);
 b(0x03005e04,0);assert.equal(observeEmerald(make(),EMERALD_SHA1).phase,'classic');b(object+1,0);b(0x03000f2c,0);b(object+24,1);h(save+4,0x900);w(layout,20);w(layout+4,20);
 console.log('PASS native hidden shaft avatar only accepted for validated transfer task');
 const r=make();assert.equal(r.word(0x03005d8c),save);assert.equal(r.valid(0x0203ffff,2),false);assert.equal(r.word(0x01000000),0);const copy=r.copy(0x02010000,4);copy[0]=200;assert.equal(r.half(save),5);console.log('PASS bounded read-only memory view');
 const v=Buffer.alloc(60),i=Buffer.alloc(12);for(let k=0;k<3;k++){v.writeInt16LE(k*768,k*20);v[k*20+11]=255;v[k*20+10]=v[k*20+12]=128;v[k*20+14]=160;i.writeUInt32LE(k,k*4)}
 const c={vertex:0,start:60,stride:60,count:3,poses:1,actor:0,material:0,tex:0,left:0,right:2,near:0,far:1,top:2};
 const mesh=decodeNativeChunk(c,v,i);assert.deepEqual([...mesh.positions],[0,0,0,1,0,0,2,0,0]);assert.equal(mesh.colors[0],1);assert.equal(mesh.normals[1],1);assert.equal(mesh.indices[2],2);i.writeUInt32LE(3,8);assert.throws(()=>decodeNativeChunk(c,v,i));assert.throws(()=>validateChunk({...c,start:61},72));console.log('PASS exact packed native vertex decode and index validation');
 const raw=Buffer.from([1,2,3,4]),fr=Buffer.concat([Buffer.from([0,4,0,0,0]),raw]);assert.deepEqual(expandFrames(fr,4),raw);assert.throws(()=>expandFrames(fr.subarray(0,-1),4));console.log('PASS graphics frame decoder rejects truncation');
 const house=catalog.areas[1],meta={id:1,width:11,height:9,indoor:true,bytes:catalog.entries[house.mesh].bytes,actors:{1:4},graphics:{1:215},links:[],buildings:[],chunks:[{vertex:0,start:60,count:3,material:0,tex:0,x:3,z:4,radius:2,top:4,yaw:0,scale:1}]};
 const region=normalizeMap(meta,house,catalog);assert.equal(region.chunks[0].stride,60);assert.equal(region.chunks[0].left,1);assert.equal(region.chunks[0].far,6);assert.deepEqual(planPlacements(region,catalog),[{id:1,x:0,z:0}]);assert.throws(()=>normalizeMap({...meta,width:12},house,catalog));
 assert.equal(actorAsset({id:1,graphic:215},region,catalog).key,'humans/215');assert.equal(actorAsset({id:1,graphic:97},region,catalog),null);
 assert.notEqual(actorKey({id:1,mapId:2304},4096),actorKey({id:1,mapId:4096},4096));
 const camera=fieldCamera(8,7,1.5,region);assert.ok(camera.fov>0&&camera.eye[1]>camera.target[1]);assert.ok(supportedField({phase:'field',id:1,width:11,height:9,player:{graphic:89}},catalog));console.log('PASS native region mesh transforms, identity, exact costumes and separate actor map keys');
 const lab={id:1025,propIDs:[4,5,6]},tiles=new Uint16Array(169);tiles.set([0x3202,0x0631,0x0642],60);const labState={id:1025,tiles,player:{id:255,graphic:0,px:6,pz:11},actors:[],props:[]};let labCast=fieldActors(labState,lab);
 assert.equal(labCast.find(a=>a.id===1100).asset,'props/lab-cartons');tiles.set([0x0693,0x0694,0x0695],60);labState.actors=[{id:4,graphic:59,x:8,z:4,px:8,pz:4}];labCast=fieldActors(labState,lab);assert.equal(labCast.find(a=>a.id===1100).asset,'props/lab-table');assert.equal(labCast.find(a=>a.id===4).asset,'props/lab-ball');assert.equal(labState.actors[0].asset,undefined);console.log('PASS original live lab grid chooses cartons or table and ball, without mutating cartridge observation');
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
  assert.ok(core.loadState(snapshot));assert.equal(read().player.z,a.player.z);console.log('PASS private compatible cartridge walks live field and restores position');
  if(process.env.PRISM_TEST_TRANSITIONS){for(let j=0;j<56;j++)core.step(KEYS.UP);for(let j=0;j<100;j++)core.step();const house=read();assert.equal(house.id,1);assert.ok(supportedField(house,catalog));for(let j=0;j<48;j++)core.step(KEYS.DOWN);for(let j=0;j<100;j++)core.step();assert.equal(read().id,0x900);assert.ok(core.loadState(snapshot));console.log('PASS real game door transition to house and back to Littleroot');}
  if(process.env.PRISM_TEST_ROUTE_STATE){core.loadState(new Uint8Array(fs.readFileSync(process.env.PRISM_TEST_ROUTE_STATE)));const route=read();assert.equal(route.id,0x1000);const copies=route.actors.filter(a=>a.id===1);assert.ok(copies.length>=2);assert.notEqual(actorKey(copies[0],route.id),actorKey(copies[1],route.id));console.log('PASS real Route 101 observation keeps adjacent-map actor identities distinct');}
  if(process.env.PRISM_TEST_LAB_STATE){core.loadState(new Uint8Array(fs.readFileSync(process.env.PRISM_TEST_LAB_STATE)));const l=read();assert.equal(l.id,0x401);assert.equal(fieldActors(l,{id:l.id,propIDs:[4,5,6]}).find(a=>a.id===1100).asset,'props/lab-cartons');console.log('PASS real laboratory state chooses original carton furniture');}
  core.close();
 }
})().catch(e=>{console.error(e);process.exit(1)})
