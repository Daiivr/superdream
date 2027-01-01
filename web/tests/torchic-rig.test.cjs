const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const T=await import('../dist/vendor/three/three.module.min.js'),{torchicPalette,bindPalette,rescueRigBeat}=await import('../dist/emerald-torchic-rig.mjs');
 const {stagedBattlePose}=await import('../dist/emerald-rescue-motion.mjs');
 const eps=1e-8,near=(a,b)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b),vec=(a,b)=>assert.ok(a.distanceTo(b)<eps,a.toArray()+' != '+b.toArray()),point=j=>new T.Vector3(...j.pivot);
 const beat={move:'scratch',age:150,side:1,status:false,contact:null},clock=rescueRigBeat(beat);
 assert.equal(clock.impact,-1);assert.equal(clock.smash,0);assert.equal(rescueRigBeat({...beat,contact:6}).impact,6);assert.equal(rescueRigBeat({...beat,move:'tackle',side:-1,contact:4}).impact,-1);assert.equal(rescueRigBeat({...beat,move:'pound',contact:4}).impact,0);
 assert.equal(rescueRigBeat({...beat,move:'growl',age:100,status:true}).force,1);
 assert.equal(rescueRigBeat({...beat,move:'leer',age:135,status:true}).pressure,1);
 const invalid=[{name:'root',parent:-1,pivot:[0,0,0]}];assert.deepEqual(torchicPalette(invalid,{tick:0})[0].elements,new T.Matrix4().elements);
 if(process.env.PRISM_TEST_RESCUE){
  const j=JSON.parse(fs.readFileSync(path.join(process.env.PRISM_TEST_RESCUE,'rescue/scene.json'))).rigs['280'];assert.equal(j.length,31);
  const bones=j.map(x=>new T.Bone()),group=new T.Group();for(let i=0;i<j.length;i++)(j[i].parent<0?group:bones[j[i].parent]).add(bones[i]);
  // A point at a child socket must yield the identical position under its
  // parent and child's palettes. Limb segment lengths therefore stay fixed.
  const verify=pal=>{for(let i=0;i<j.length;i++){assert.ok(pal[i].elements.every(Number.isFinite));near(pal[i].determinant(),1);if(j[i].parent>=0)vec(point(j[i]).applyMatrix4(pal[i]),point(j[i]).applyMatrix4(pal[j[i].parent]))}
   bindPalette(j,bones,pal);group.updateMatrixWorld(true);
   for(let i=0;i<j.length;i++){const inverse=new T.Matrix4().makeTranslation(...j[i].pivot.map(x=>-x)),m=bones[i].matrixWorld.clone().multiply(inverse);for(let p=0;p<16;p++)near(m.elements[p],pal[i].elements[p])}
  };
  const idle=tick=>torchicPalette(j,{tick,hero:true,inBattle:true,starter:1});
  for(let t=0;t<297;t++){const p=idle(t);verify(p)}
  // Original source root pivot at tick zero: exact 0.016 downward shift.
  vec(point(j[0]).applyMatrix4(idle(0)[0]),point(j[0]).add(new T.Vector3(0,-.016,0)));
  for(let tick=0;tick<50;tick++)verify(torchicPalette(j,{tick,hero:false,inBattle:false,starter:1}));
  for(let tick=52;tick<86;tick++)verify(torchicPalette(j,{tick,hero:true,inBattle:true,throwTime:tick}));
  for(const move of ['scratch','pound','tackle','growl','leer'])for(const side of [1,-1]){
   for(let age=0;age<264;age+=3){const beat={move,side,status:['growl','leer'].includes(move),age,contact:null},pose=stagedBattlePose(1,beat,null,1).pose;verify(torchicPalette(j,{tick:age,hero:true,inBattle:true,beat,pose,foeSpecies:288}));}
   for(let contact=0;contact<80;contact++){const beat={move,side,status:false,age:190,contact,knockout:side===-1},pose=stagedBattlePose(1,beat,null,1).pose;verify(torchicPalette(j,{tick:190+contact,hero:true,inBattle:true,beat,pose,foeSpecies:288}));}
  }
  console.log('PASS original 31-joint Torchic palette: preserved parent sockets, lengths and GPU bind transforms through idle, picker, release, 5 move cues, impact and knockout');
 }
 console.log('PASS native cue timing and invalid rig fallback');
})().catch(e=>{console.error(e);process.exit(1)});
