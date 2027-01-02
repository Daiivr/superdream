const assert=require('node:assert/strict');
(async()=>{
 const T=await import('../dist/vendor/three/three.module.min.js');
 const {FlightArrival,arrivalSupported,arrivalGrip,arrivalPalette,FLIGHT_MOUNT,FLIGHT_SHELL}=await import('../dist/emerald-flight-arrival.mjs');
 const crew={species:309,girl:false,shiny:false},page={phase:7,stage:1,descent:35,tick:100,crew},player={id:255,px:5,pz:7,graphic:2},actors=[player],f=new FlightArrival();
 const keys=['dex/309','humans/2','humans/3','rescue'];let entries={};for(const k of keys)for(const ext of ['json','bin'])entries[k+'/scene.'+ext]={};assert.ok(arrivalSupported(page,{entries}));assert.ok(!arrivalSupported({...page,crew:{...crew,species:357}},{entries}));assert.ok(!arrivalSupported(page,{entries:{}}));
 let cast=f.sample(page,actors,1024);let a=cast.find(a=>a.id===FLIGHT_MOUNT);assert.equal(a.scale,1.13);assert.ok(a.px<5);assert.equal(cast[0].graphic,2);assert.equal(f.shell,null);
 cast=f.sample({...page,stage:2,descent:3,tick:132},actors,1024);assert.ok(f.zoom>.9);assert.ok(cast[0].px>5);assert.ok(cast[0].lift>0);
 cast=f.sample({...page,stage:3,descent:0,tick:135},actors,1024);assert.equal(cast[0].graphic,3);assert.equal(f.clock,0);
 const grip={rest:new T.Vector3(-.24,.57,.1),raised:new T.Vector3(-.24,.9,.3),phase:1};cast=f.sample({...page,stage:4,descent:0,tick:152},actors,1024,grip);let shell=cast.find(a=>a.id===FLIGHT_SHELL);assert.ok(shell.lid>.95);assert.ok(f.draw(()=>0).vertices.length>0);assert.equal(cast[0].phase,1);
 const p=new T.Matrix4().makePerspective(-1,1,1,-1,.1,100),v=new T.Matrix4().makeTranslation(0,0,-10);f.frame(p,v,1.8);assert.ok(p.elements.every(Number.isFinite));
 cast=f.sample({...page,stage:5,descent:0,tick:173},actors,1024,grip);assert.ok(!cast.some(a=>a.id===FLIGHT_MOUNT));assert.ok(f.draw(()=>0).vertices.length>0);
 cast=f.sample({...page,stage:6,descent:0,tick:190},actors,1024);assert.deepEqual(cast,actors);assert.equal(f.zoom,0);
 f.reset();cast=f.sample({...page,stage:5,descent:0,tick:162},actors,1024);assert.equal(f.clock,27);
 assert.equal(arrivalGrip(new Uint8Array(30),0,20,2),null);
 const js=Array.from({length:17},(_,i)=>({name:i===0?'Root':i===4?'LWing':i===9?'RWing':'Joint'+i,parent:i?0:-1,pivot:[i===4?1:i===9?-1:0,.1,0]}));const palette=arrivalPalette(js,{graphic:309,flightTime:270});assert.equal(palette.length,17);assert.ok(palette.every(m=>m.elements.every(Number.isFinite)));
 console.log('PASS native FlightArrival descent, dismount, cartridge stage/tick recall, shell grip, pulse, seal and camera');
})().catch(e=>{console.error(e);process.exitCode=1});
