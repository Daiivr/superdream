const assert=require('node:assert/strict');
(async()=>{
 const {SpringJet,springFirstFrame,readFieldSpring,readSpringTrainers,springFloor}=await import('../dist/emerald-spring.mjs');
 const O=0x02037350,T=0x03005e00,S=0x02020630,byte=new Map([[O,1],[O+8,255],[O+4,3],[O+5,89],[O+24,4],[T+4,1],[0x03000f2c,1]]),word=new Map([[T,0x080b7891],[0x030022c4,0x08085e5d]]),half=new Map([[T+8,3],[O+16,12],[O+18,14],[S+68*3+58,8]]);
 const r={gameCode:'BPEE',crc32:0x1f1c08fb,byte:a=>byte.get(a)||0,word:a=>word.get(a)||0,half:a=>half.get(a)||0,signedHalf:a=>half.get(a)||0,valid:()=>true};
 assert.equal(springFloor(260),true);assert.equal(springFloor(516),true);assert.equal(readFieldSpring(r,260),null);byte.set(O+28,69);
 const hop=readFieldSpring(r,260);assert.deepEqual(hop,{kind:4,step:3,count:0,graphic:89,x:5,z:7,face:4,leap:8});assert.equal(readFieldSpring(r,516),null);
 assert.equal(springFirstFrame(hop),40);assert.equal(springFirstFrame({kind:1,step:4}),49);assert.equal(springFirstFrame({kind:2,step:5,count:5}),40);
 const jet=new SpringJet(),avatar=jet.sample(260,true,hop,10);assert.equal(avatar.px,4.5);assert.equal(jet.rising,true);
 const cast=jet.stage([avatar,{id:1,graphic:66,px:1,pz:1}], [avatar.px,avatar.pz],{buried:2},10);assert.equal(cast.length,1);assert.equal(cast[0].graphic,89);assert.ok(cast[0].springPose);assert.equal(jet.stage([avatar],[0,0],null,10),cast);assert.equal(jet.sample(260,true,hop,10),avatar);
 const pit={...hop,kind:1,step:4,leap:0};jet.sample(260,true,pit,11);assert.equal(jet.rising,false);const p=jet.stage([],[5,7],null,11)[0];assert.ok(p.lift< -1.5);assert.ok(jet.vapor>0&&jet.vapor<1);assert.ok(jet.draw().vertices.length>300);assert.equal(jet.draw(true).vertices.length,0);
 for(let f=12;f<=32;f++)jet.sample(260,true,pit,f);assert.equal(jet.vapor,1);for(let f=33;f<49;f++)assert.ok(jet.hold(true,f));assert.equal(jet.hold(true,49),false);
 const fall={...hop,kind:2,step:1,leap:0};jet.sample(516,true,fall,50);assert.ok(jet.stage([],[5,7],null,50)[0].lift>3.5);assert.equal(jet.lens(true)[1],0);
 assert.deepEqual(readSpringTrainers(r,3),{buried:0,challenger:0,height:0});
 console.log('PASS original gym shaft task guards, both floor timing, actual avatar offset, floor bridge, pose math, steam and buried trainer filtering');
})().catch(e=>{console.error(e);process.exitCode=1});
