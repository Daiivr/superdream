const assert=require('node:assert/strict');
(async()=>{
 const {readFieldBreak}=await import('../dist/emerald-observer.mjs'),{FieldBreak,FIELD_PARTNER}=await import('../dist/emerald-field-break.mjs'),{fieldActors}=await import('../dist/emerald-regions.mjs');
 const words=new Map(),halves=new Map(),bytes=new Map(),r={gameCode:'BPEE',crc32:0x1f1c08fb,word:a=>words.get(a)||0,half:a=>halves.get(a)||0,byte:a=>bytes.get(a)||0},obj=0x02037350,rock=obj+36,task=0x03005e00;
 bytes.set(0x03000f2c,1);words.set(0x03000e48,0x082908f7);bytes.set(obj,1);bytes.set(obj+8,255);bytes.set(obj+28,57);bytes.set(obj+24,3);halves.set(obj+16,15);halves.set(obj+18,29);
 bytes.set(rock,1);bytes.set(rock+5,87);bytes.set(rock+8,5);bytes.set(rock+28,255);halves.set(rock+16,14);halves.set(rock+18,29);
 assert.equal(readFieldBreak(r,22040),null);bytes.set(task+4,1);words.set(task,0x0813552d);
 assert.deepEqual(readFieldBreak(r,22040),{graphic:87,phase:1,id:5,x:7,z:22,species:0});
 words.set(task,0x08135579);halves.set(0x02038c08,183);assert.equal(readFieldBreak(r,22040),null);halves.set(0x0203ccee,183);
 const signal=readFieldBreak(r,22040);assert.equal(signal.species,183);bytes.set(rock+28,4);assert.equal(readFieldBreak(r,22040),null);bytes.set(rock+28,255);
 const p={id:255,mapId:22040,graphic:0,px:8,pz:22,facing:3},b={id:5,mapId:22040,graphic:87,px:7,pz:22,facing:1},map={id:22040,propIDs:[],graphics:{},actors:{}},state={id:22040,player:p,actors:[b],props:[],obstacle:signal};
 const stage=new FieldBreak();let out,gravel=false,partner=false;
 for(let i=0;i<117;i++){state.frame=i;state.obstacle=i<26?{...signal,species:0}:signal;out=stage.sample(state,fieldActors(state,map));assert.deepEqual(out.find(a=>a.id===5),fieldActors(state,map)[1]);if(out.some(a=>a.id===FIELD_PARTNER))partner=true;if(i===75)gravel=stage.draw(false).positions?.length>0||Object.values(stage.draw(false)).some(v=>Array.isArray(v)&&v.length>0)}
 assert.ok(partner&&gravel);state.frame++;state.obstacle=null;assert.equal(stage.sample(state,fieldActors(state,map)).length,2);
 const moved=fieldActors({...state,actors:[{...b,px:6.5}]},map)[1];assert.equal(moved.px,6.5);assert.ok(moved.lift>0&&moved.tilt>0);
 console.log('PASS exact Strength caller/visible species, non-destructive source summon/brace/gravel and fractional live boulder movement');
})().catch(e=>{console.error(e);process.exit(1)})
