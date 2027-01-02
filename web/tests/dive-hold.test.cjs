const assert=require('node:assert/strict'),catalog=require('../dist/emerald-graphics-catalog.json');
(async()=>{
 const {readDiveTransition}=await import('../dist/emerald-dive.mjs'),{SurfRide}=await import('../dist/emerald-surf.mjs');
 const B=new Map(),H=new Map(),W=new Map(),r={gameCode:'BPEE',crc32:0x1f1c08fb,byte:x=>B.get(x)||0,half:x=>H.get(x)||0,word:x=>W.get(x)||0};
 W.set(0x030022c4,0x08085fcd);assert.equal(readDiveTransition(r),'load');assert.equal(readDiveTransition({...r,crc32:0}),null);
 W.set(0x030022c4,0x081371d5);assert.equal(readDiveTransition(r),null);B.set(0x03005e04,1);W.set(0x03005e00,0x08137575);assert.equal(readDiveTransition(r),'load');
 W.set(0x030022c4,0x08085e5d);W.set(0x03005e00,0x080afa0d);B.set(0x03000f2c,1);H.set(0x04000000,0x100);H.set(0x04000008,0x1f08);assert.equal(readDiveTransition(r),'fade');W.set(0x0600f800,1);assert.equal(readDiveTransition(r),null);W.delete(0x0600f800);B.set(0x03005e2c,1);W.set(0x03005e28,0xdeadbeef);assert.equal(readDiveTransition(r),null);B.delete(0x03005e2c);
 const field=(id,phase,frame,tick=0)=>({id,phase:'field',frame,width:catalog.areas[id].width,height:catalog.areas[id].height,tiles:new Uint16Array(catalog.areas[id].width*catalog.areas[id].height),player:{id:255,graphic:phase===5?111:2,x:20,z:20,px:20,pz:20,facing:2},actors:[],surf:{phase,partner:183,selected:183,jump:0,diveTick:tick,forced:false}});
 const surface=0x2700,deep=0x3200,ride=new SurfRide(),s=field(surface,3,10,80);ride.sample(s,[s.player],catalog,{id:surface,links:[]});assert.ok(ride.crossing);
 assert.equal(ride.hold({frame:11,diveTransition:'load',destination:0x900},catalog,{id:surface,links:[]}),null);
 assert.equal(ride.hold({frame:11,diveTransition:'load',destination:deep},catalog,{id:surface,links:[]}).diveHold,true);assert.equal(ride.crossing.frame,1);assert.equal(ride.cached.length,2);
 const h=ride.hold({frame:11,diveTransition:'load',destination:deep},catalog,{id:surface,links:[]});assert.equal(h.frame,11);assert.equal(ride.crossing.frame,1);
 const prior=ride.cached[0].lift;ride.hold({frame:18,diveTransition:'load',destination:deep},catalog,{id:surface,links:[]});assert.ok(ride.cached[0].lift<prior);
 const d=field(deep,5,19);ride.sample(d,[d.player],catalog,{id:deep,links:[{id:0x3300,x:0,z:80}]});assert.ok(ride.arrival>0);assert.equal(ride.cached[0].graphic,111);
 const door=new SurfRide();door.sample(d,[d.player],catalog,{id:deep,links:[{id:0x3300,x:0,z:80}]});const time=door.time;
 assert.ok(door.hold({frame:20,diveTransition:'fade',destination:0x3300},catalog,{id:deep,links:[{id:0x3300,x:0,z:80}]}));assert.equal(door.time,time+1);assert.ok(door.column);
 assert.equal(door.hold({frame:21,diveTransition:null,destination:0x3300},catalog,{id:deep,links:[{id:0x3300,x:0,z:80}]}),null);
 console.log('PASS exact native Dive fade/load gates, no unrelated menu hold, cached crossing/warp continuation and arrival');
})().catch(e=>{console.error(e);process.exit(1)});
