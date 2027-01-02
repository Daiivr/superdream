const assert=require('node:assert/strict');
(async()=>{
 const {readSurfSignal,selectSurfPartner,surfSupported,SurfRide,SurfWake,surfPalette,applySurfSkin,SURF_MOUNT}=await import('../dist/emerald-surf.mjs');
 const O=0x02037350,TASK=0x03005e00,SPR=0x02020630;
 const byte=new Map([[0x02037590,8],[0x03000f2c,1],[O,1],[O+8,255],[O+5,0],[O+4,2],[TASK+4,1]]),word=new Map([[0x030022c4,0x08085e5d],[TASK,0x080b8d85]]),half=new Map([[0x0203ccee,183],[0x02038c08,183],[SPR+68*2+58,16]]);
 const r={gameCode:'BPEE',crc32:0x1f1c08fb,byte:a=>byte.get(a)||0,word:a=>word.get(a)||0,half:a=>half.get(a)||0,signedHalf:a=>half.get(a)||0};
 assert.equal(readSurfSignal({...r,crc32:0},0x1000),null);
 assert.deepEqual(readSurfSignal(r,0x1000),{phase:1,partner:183,selected:0,jump:0,diveTick:0,forced:false});
 byte.set(O+5,2);byte.set(O+28,59);assert.equal(readSurfSignal(r,0x1000).phase,2);assert.equal(readSurfSignal(r,0x1000).jump,.5);
 byte.set(0x03000f2c,0);assert.equal(readSurfSignal(r,0x1000).phase,3);
 byte.set(0x02037590,0);byte.set(0x03000f2c,1);word.set(TASK,0x0808c815);assert.equal(readSurfSignal(r,0x1000).phase,4);
 const party=[{id:183,moves:[{id:57}]},{id:184,moves:[{id:57}]}];
 assert.equal(selectSurfPartner(183,party),183);assert.equal(selectSurfPartner(0,party),0);assert.equal(selectSurfPartner(0,party.slice(0,1)),183);
 const cat={entries:Object.fromEntries(['humans/2','humans/3','dex/183','dex/313'].flatMap(k=>['scene.json','scene.bin'].map(n=>[k+'/'+n,{}])))};
 const hero={id:255,graphic:0,x:5,z:5,px:5,pz:5,facing:1},canvas={id:0x1200,width:20,height:20,tiles:new Uint16Array(400).fill(4096),player:hero,frame:1,surf:{phase:1,partner:183,selected:183,jump:0,diveTick:0,forced:false}},map={links:[]};
 assert.ok(surfSupported(canvas.surf,hero,cat));assert.equal(surfSupported({...canvas.surf,selected:129},hero,cat),false);assert.equal(surfSupported({...canvas.surf,forced:true},hero,cat),false);assert.equal(surfSupported({...canvas.surf,phase:5},hero,cat),false);
 const ride=new SurfRide();let out=ride.sample(canvas,[hero],cat,map);assert.equal(out[0].graphic,3);assert.ok(out[1].scale>0);assert.equal(out[1].id,SURF_MOUNT);assert.equal(ride.sample(canvas,[hero],cat,map),out);
 canvas.surf.phase=2;canvas.surf.jump=.5;canvas.frame++;canvas.player={...hero,graphic:2,z:6,pz:5.5};out=ride.sample(canvas,[canvas.player],cat,map);assert.equal(out[0].graphic,2);assert.ok(out[0].lift>.6);
 canvas.surf.phase=3;canvas.surf.jump=0;canvas.frame++;canvas.player={...hero,graphic:2,z:6,pz:6};out=ride.sample(canvas,[canvas.player],cat,map);assert.equal(out[1].graphic,183);assert.equal(out[1].scale,1.045);assert.equal(ride.wake.rings.length,1);assert.ok(ride.wake.draw().vertices.length>32);assert.equal(ride.wake.draw(true).vertices.length,0);
 for(let i=0;i<10;i++){canvas.frame++;canvas.player={...canvas.player,pz:6+(i+1)*.1};out=ride.sample(canvas,[canvas.player],cat,map)}
 assert.ok(ride.wake.history.length>0);assert.ok(ride.wake.uniforms().enabled);assert.ok(ride.wake.course[1]>0);assert.ok(ride.wake.draw().vertices.every(v=>v.p.toArray().every(Number.isFinite)&&v.c.every(Number.isFinite)));
 const q=new SurfWake();q.shore({width:20,tiles:new Uint16Array(400).fill(0)});q.splash([10,10],.075,true);assert.equal(q.draw().vertices.length,0);for(let i=0;i<44;i++)q.advance();assert.equal(q.rings.length,0);assert.equal(q.compression,0);
 const joints=[{name:'Root',parent:-1,pivot:[0,0,0]},{name:'LArm',parent:0,pivot:[.2,.4,0]}],palette=surfPalette(joints,{graphic:183,phase:1,weight:.5});assert.equal(palette.length,2);assert.ok(palette.every(m=>m.elements.every(Number.isFinite)));let pos=new Float32Array(3),normal=new Float32Array(3);applySurfSkin(Float32Array.of(.2,.4,0),Float32Array.of(0,1,0),{indices:Uint16Array.of(1,0,0,0),weights:Float32Array.of(1,0,0,0)},palette,pos,normal);assert.ok(Math.abs(pos[0]-.2)<1e-6&&Math.abs(pos[1]-.4)<1e-6);assert.ok(Math.abs(Math.hypot(...normal)-1)<1e-6);
 console.log('PASS original surface-surf phase guards, rider/mount poses, wake shore mask and authored rig palette');
})().catch(e=>{console.error(e);process.exitCode=1})
