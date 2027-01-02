const assert=require('node:assert/strict');
(async()=>{
 const {CurrentRide,readCurrent,bankPalette}=await import('../dist/emerald-current.mjs');
 const T=await import('../dist/vendor/three/three.module.min.js'),words=new Map(),bytes=new Map(),half=new Map(),r={byte:a=>bytes.get(a)||0,word:a=>words.get(a)||0,half:a=>half.get(a)||0},avatar=0x02037590,layout=0x08400100,o=0x02037350,s=0x02020630,grid=0x02032318,set=0x08400500,traits=0x08401000;
 words.set(0x080000ac,0x45455042);words.set(0x02037318,layout);words.set(layout,20);words.set(layout+4,20);words.set(layout+16,set);words.set(set+16,traits);bytes.set(traits+2*5,0x51);
 bytes.set(avatar,72);bytes.set(avatar+2,2);bytes.set(o,1);bytes.set(o+2,1);bytes.set(o+8,255);bytes.set(o+5,2);bytes.set(o+28,43);bytes.set(o+24,0x33);bytes.set(o+32,3);bytes.set(s+62,1);
 half.set(o+16,17);half.set(o+18,17);half.set(o+20,18);half.set(o+22,17);half.set(s+52,3);half.set(s+54,2);half.set(s+56,3);
 for(let y=-4;y<4;y++)for(let x=-4;x<4;x++)half.set(grid+2*((17+y)*35+17+x),0x1005);
 const packet=readCurrent(r,0x2f00);assert.ok(packet);assert.equal(packet.face,3);assert.equal(packet.outgoing,3);assert.equal(packet.frame,3);assert.equal(packet.footprint.filter(Boolean).length,64);assert.equal(readCurrent(r,0x2700),null);bytes.set(o+28,44);assert.equal(readCurrent(r,0x2f00),null);bytes.set(o+28,43);
 const ride=new CurrentRide(),hero={x:10,z:10,px:10.5,pz:10,facing:3},s1={phase:3,current:packet};const heading=ride.sample(s1,hero,0x2f00,-Math.PI/2);assert.equal(heading,-Math.PI/2);assert.ok(Math.abs(ride.center.x-10.5)<1e-8);
 const rider={px:10.5,pz:10,lift:.02,tilt:0,yaw:heading},body={graphic:183,px:10.7,pz:10,lift:-.3,tilt:.09,yaw:heading,scale:1.045};ride.fit(rider,body);assert.ok(rider.tilt>0&&rider.lift<.02);assert.ok(ride.draw().vertices.length>0);assert.equal(ride.draw(true).vertices.length,0);ride.rebase([-80,0]);assert.ok(ride.center.x<0);
 assert.notDeepEqual(bankPalette([new T.Matrix4()],{bankY:.5,bankZ:.2})[0].elements,new T.Matrix4().elements);
 console.log('PASS source current packet, exact padded water footprint, heading, saddle bank and original bow spray');
})().catch(e=>{console.error(e);process.exit(1)});
