const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const {readBattlePartyMon,observeSingleBattle,singleBattleEvents}=await import('../dist/emerald-battle-reader.mjs'),{EMERALD_SHA1}=await import('../dist/emerald-observer.mjs');
 const bus=new Map(),r={gameCode:'BPEE',crc32:0x1f1c08fb,frame:1,byte:a=>bus.get(a)||0,half:a=>(bus.get(a)||0)|((bus.get(a+1)||0)<<8),word:a=>((bus.get(a)||0)|((bus.get(a+1)||0)<<8)|((bus.get(a+2)||0)<<16)|((bus.get(a+3)||0)<<24))>>>0};
 const w=(a,n,v)=>{for(let i=0;i<n;i++)bus.set(a+i,(v>>>(8*i))&255)},label=(a,s)=>{for(let i=0;i<s.length;i++)w(a+i,1,0xbb+s.charCodeAt(i)-65);w(a+s.length,1,255)};
 const p=0x020244ec;w(p,4,0);w(p+4,4,0x12345678);w(p+19,1,2);label(p+8,'TORCHIC');w(p+84,1,5);w(p+86,2,20);w(p+88,2,20);
 label(0x083185c8+11*280,'TORCHIC');w(0x0831dc82+2*279,2,255);label(0x0831977c+13*10,'SCRATCH');w(0x0831c898+12*10+4,1,35);
 const data=[280,125,0,10,0,35,0,0,0,0,0,0],checksum=data.reduce((n,v)=>n+(v&65535)+(v>>>16),0)&65535;
 w(p+28,2,checksum);for(let i=0;i<12;i++)w(p+32+4*i,4,data[i]^0x12345678);
 const m=readBattlePartyMon(r,p);assert.equal(m.id,280);assert.equal(m.national,255);assert.equal(m.moves[0].pp,35);assert.equal(m.hp,20);for(let i=0;i<12;i++)w(p+32+4*i,4,data[i]);assert.deepEqual(readBattlePartyMon(r,p),m);w(p+32,4,281);assert.equal(readBattlePartyMon(r,p),null);
 assert.equal(observeSingleBattle(r,EMERALD_SHA1),null);w(0x030022c4,4,0x08038421);w(0x02022fec,4,0x0d);w(0x0202406c,1,4);assert.equal(observeSingleBattle(r,EMERALD_SHA1),null);assert.equal(observeSingleBattle(r,'wrong'),null);
 const b={...m, moves:m.moves.map(x=>({...x}))},bat=(mon)=>({slot:0,mon,status2:0,status3:0,stages:Array(8).fill(6),command:-1,stringID:-1}),before={frame:10,flags:4,battlers:[bat(m),bat(b)],menu:0,owner:-1},after={...before,frame:11,battlers:[bat(m),bat({...b,hp:0})]};
 assert.deepEqual(singleBattleEvents(before,after).map(e=>e.kind),['hp','faint']);assert.equal(singleBattleEvents(before,{...after,frame:12}).length,0);
 console.log('PASS exact shuffled battle party checksum, identity/move/HP fields and consecutive events; unsupported callbacks and flags rejected');
 if(process.env.PRISM_PRIVATE_TEST){
  const {Emulator}=await import('../dist/core.mjs'),{GbaObservation}=await import('../dist/gba-observation.mjs'),dir=process.env.PRISM_PRIVATE_TEST,rom=fs.readFileSync(path.join(dir,'cartridge.gba')),c=await Emulator.create(require('../dist/vendor/mgba/mgba.js'),{wasmBinary:fs.readFileSync(path.join(__dirname,'../dist/vendor/mgba/mgba.wasm'))});c.boot(rom,0);
  for(const [file,expected] of [['north3.state',286],['rivalspot2.state',288]]){
   c.loadState(fs.readFileSync(path.join(dir,file)));let valid=0,missing=0,before=null,menus=new Set(),events=new Set();
   for(let i=0;i<2200;i++){const mem=GbaObservation.capture(c,rom);if(mem.word(0x030022c4)!==0x08038421&&i>20)break;const s=observeSingleBattle(mem,EMERALD_SHA1);if(s){valid++;assert.equal(s.battlers[1].mon.id,expected);menus.add(s.menu);for(const e of singleBattleEvents(before,s))events.add(e.kind);before=s}else{missing++;before=null}c.step(i%12===0?1:0)}
   assert.ok(valid>=1900);assert.equal(missing,0);assert.ok([1,2].every(x=>menus.has(x)));assert.ok(['move','hp','faint','moves'].every(x=>events.has(x)));console.log('PASS actual private wild battle '+expected+': '+valid+' verified frames, zero rejected in supported replays');
  }c.close()
 }
})().catch(e=>{console.error(e);process.exit(1)});
