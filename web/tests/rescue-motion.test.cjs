const assert=require('node:assert/strict');
(async()=>{
 const {RescuePerformance,battlePose,stagedBattlePose,neutralPose,nativeApproach,departurePose,trainerThrow,announcement}=await import('../dist/emerald-rescue-motion.mjs');
 const {observeRescue,choiceKey,rescueOptions}=await import('../dist/emerald-rescue.mjs');
 const {EMERALD_SHA1}=await import('../dist/emerald-observer.mjs');
 const {idleRig}=await import('../dist/emerald-skin.mjs');
 const phase=(frame,mode=3,caption='',hp=13,own=19)=>({phase:'rescue',mode,frame,caption,starter:1,cursor:-1,ally:{id:280,name:'TORCHIC',hp:own,maxHP:19,moves:[{name:'SCRATCH'},{name:'GROWL'}]},foe:{id:288,name:'ZIGZAGOON',hp,maxHP:13,moves:[{name:'TACKLE'},{name:'GROWL'}]}});
 const clock=new RescuePerformance();
 const ready={phase:'rescue',mode:2,frame:100,starter:1,selected:{id:280,name:'TORCHIC'},cursor:0,ready:true};
 const trans=frame=>({phase:'rescue-transition',frame});
 assert.equal(clock.observe(trans(90)),null);clock.observe(ready);
 const depart=clock.observe(trans(110));assert.equal(depart.departing,true);assert.equal(depart.departure,10);assert.deepEqual(rescueOptions(depart),[]);assert.equal(choiceKey(depart,0),0);
 assert.equal(clock.observe(trans(150)).departure,50);assert.equal(clock.observe(trans(320)),null);
 console.log('PASS confirmed callback latch and bounded transition');
 const mem={gameCode:'BPEE',crc32:0x1f1c08fb,frame:123,word:a=>a===0x030022c4?0x080b1159:0,byte:()=>0,half:()=>0};
 assert.equal(observeRescue(mem,EMERALD_SHA1).phase,'rescue-transition');assert.equal(observeRescue(mem,'wrong'),null);
 clock.observe(ready);clock.observe(trans(120));let intro=clock.observe(phase(140,3,'Wild ZIGZAGOON appeared!'));assert.equal(intro.performance.release,0);
 let go=clock.observe(phase(150,3,'Go! TORCHIC!'));assert.ok(go.performance.releaseFrame>0);
 let menu=clock.observe(phase(290,4));assert.equal(menu.performance.release,1);
 const first=clock.observe(phase(300,3,'TORCHIC used SCRATCH!'));assert.equal(first.performance.beat.move,'scratch');
 const wind=clock.observe(phase(440,3,'TORCHIC used SCRATCH!'));assert.equal(wind.performance.beat.age,140);assert.equal(wind.performance.beat.contact,null);
 const root=battlePose(1,wind.performance.beat,null,1);assert.ok(root.pose.x>neutralPose(1).x);assert.ok(root.pose.y>0);
 // No contact until observed health changes; a later unchanged buffer never restarts.
 const hit=clock.observe(phase(480,3,'TORCHIC used SCRATCH!',8));assert.equal(hit.performance.beat.contact,0);assert.equal(hit.foe.hp,8);const plan=nativeApproach('scratch');assert.ok(plan.go[1]>plan.go[0]);const near=stagedBattlePose(1,hit.performance.beat,null,1,[.6,.6]).pose;assert.ok(near.x>battlePose(1,hit.performance.beat,null,1).pose.x);
 const hit2=clock.observe(phase(494,3,'TORCHIC used SCRATCH!',8));assert.equal(hit2.performance.beat.contact,14);
 const recoil=battlePose(-1,hit2.performance.beat,null,1);assert.ok(recoil.pose.x>neutralPose(-1).x);
 const done=clock.observe(phase(525,3,'TORCHIC used SCRATCH!',8));assert.equal(done.performance.beat,null);
 assert.equal(announcement(phase(526,3,'TORCHIC used TACKLE!')),null);
 const foe=clock.observe(phase(540,3,'Wild ZIGZAGOON used TACKLE!',8));assert.equal(foe.performance.beat.side,-1);
 assert.equal(clock.observe(phase(650,3,'Wild ZIGZAGOON used TACKLE!',8,14)).performance.beat.contact,0);
 clock.reset();clock.observe(phase(700,4));let status=clock.observe(phase(710,3,'TORCHIC used GROWL!'));assert.equal(status.performance.beat.status,true);
 status=clock.observe(phase(814,3,'TORCHIC used GROWL!'));assert.ok(battlePose(1,status.performance.beat,null,1).action.voice>0);assert.equal(status.foe.hp,13);
 assert.equal(clock.observe(phase(930,4)).performance.beat,null);
 clock.observe(phase(940,3,'TORCHIC used SCRATCH!'));let knockout=clock.observe(phase(1080,3,'TORCHIC used SCRATCH!',0));assert.equal(knockout.performance.beat.knockout,true);knockout=clock.observe(phase(1158,3,'TORCHIC used SCRATCH!',0));assert.equal(battlePose(-1,knockout.performance.beat,null,1).pose.scale,0);
 assert.equal(clock.observe(phase(100,4)).performance.beat,null);
 console.log('PASS actual HP gating, attacker side, status beat, knockout and save rewind');
 const base={x:8,z:15,y:0,scale:1};assert.equal(departurePose(base,31).scale,0);assert.equal(departurePose(base,31).z,16.33);
 const grip=Array.from({length:7},(_,i)=>[.1*i,1.2,.2]);
 assert.ok(trainerThrow(grip,1,100,75).phase>6);assert.ok(trainerThrow(grip,1,100,85).ball.y>0);assert.equal(trainerThrow(grip,1,100,149).ball,null);
 for(const id of [277,280,283,288]){const neutral=idleRig(id,.1),strike=idleRig(id,.1,1,{coil:1,drive:1});assert.notDeepEqual(neutral.angles,strike.angles)}
 const {sampleNativePose}=await import('../dist/emerald-mesh.mjs');
 const firstPose=Float32Array.of(0,1,2),lastPose=Float32Array.of(2,3,4),target=new Float32Array(3);
 assert.deepEqual([...sampleNativePose([firstPose,lastPose],.25,target)],[.5,1.5,2.5]);assert.deepEqual([...sampleNativePose([firstPose,lastPose],15,target)],[2,3,4]);assert.deepEqual([...firstPose],[0,1,2]);
 console.log('PASS original starter absorb, throw phase, ball flight, exact adjacent mesh frames and rig gestures');
})().catch(e=>{console.error(e);process.exit(1)})
