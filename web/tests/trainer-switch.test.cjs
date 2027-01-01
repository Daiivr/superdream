const assert=require('node:assert/strict');
(async()=>{
 const {battleSlots,supportsSingleMeadow,SingleMeadowPerformance}=await import('../dist/emerald-single-battle.mjs'),{supportsTrainerMeadow,TrainerFinishClock}=await import('../dist/emerald-trainer-battle.mjs'),{battlePose}=await import('../dist/emerald-rescue-motion.mjs'),{rescueRigBeat}=await import('../dist/emerald-torchic-rig.mjs'),{RescueInkMotion}=await import('../dist/emerald-rescue-ink.mjs'),{nativeRescueLens}=await import('../dist/emerald-rescue-camera.mjs'),T=await import('../dist/vendor/three/three.module.min.js');
 assert.deepEqual(battleSlots(290,290),[290,14290]);assert.deepEqual(battleSlots(280,286),[280,286]);assert.deepEqual(battleSlots(400,410),[13400,14410]);
 const trainer={trainer:true,flags:12,origin:0x1100,terrain:9,opponent:{id:318,portrait:53,partySize:1},battlers:[{command:-1,stringID:12},{command:8,stringID:-1}],frame:1,outcome:1,printerOwner:0};
 assert.ok(supportsTrainerMeadow(trainer));assert.ok(!supportsTrainerMeadow({...trainer,terrain:5}));assert.equal(new TrainerFinishClock().sample(trainer).speaker,35);
 const v=(x,y,z)=>new T.Vector3(x,y,z),a={x:8.96,y:0,z:15.78,scale:1,yaw:2.2,tilt:0},b={x:11.04,y:0,z:14.22,scale:1,yaw:-.9,tilt:0},body={face:[v(0,.5,.2),v(0,.4,.3)],top:v(0,.85,0)},eye=v(10,3,20);
 for(const [move,duration]of [['howl',239],['stringShot',364]]){
  const ink=new RescueInkMotion();let vertices=0;
  for(let age=0;age<duration;age++){const beat={move,side:-1,age,status:true,contact:null},rig=rescueRigBeat(beat),g=ink.draw(beat,b,a,eye,{tick:age,body});assert.equal(rig.statusDuration,duration);assert.ok(g.vertices.every(x=>x.p.toArray().every(Number.isFinite)&&x.c.every(Number.isFinite)));vertices+=g.vertices.length;const lens=nativeRescueLens(3,1.8,{beat,release:1,releaseFrame:149,entrance:149});assert.ok(lens.center.every(Number.isFinite));if(move==='howl')assert.equal(battlePose(1,beat,null,1).pose.tilt,0)}
  assert.ok(vertices>1000,move)
 }
 console.log('PASS same-species slots, original trainer portrait, and native Howl and String Shot timelines, root poses, camera and ink');
})().catch(e=>{console.error(e);process.exit(1)});
