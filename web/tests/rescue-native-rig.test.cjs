const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const T=await import('../dist/vendor/three/three.module.min.js'),{rescuePalette,treeckoLeg}=await import('../dist/emerald-rescue-rig.mjs'),{bindPalette}=await import('../dist/emerald-torchic-rig.mjs');
 const [hip,knee]=treeckoLeg(.252,.003);assert.ok(Number.isFinite(hip)&&Number.isFinite(knee));
 // Solve the original sagittal links back to the target with the source bind angles.
 const thigh=Math.hypot(.121,.048),shin=Math.hypot(.131,.045),upper=Math.atan2(.048,.121)-hip,lower=Math.atan2(-.045,.131)-hip-knee;
 assert.ok(Math.abs(thigh*Math.cos(upper)+shin*Math.cos(lower)-.252)<1e-8);
 assert.ok(Math.abs(thigh*Math.sin(upper)+shin*Math.sin(lower)-.003)<1e-8);
 if(process.env.PRISM_TEST_RESCUE){
  const rigs=JSON.parse(fs.readFileSync(path.join(process.env.PRISM_TEST_RESCUE,'rescue/scene.json'))).rigs;
  for(const species of [277,288]){
   const joints=rigs[species],bones=joints.map(()=>new T.Bone()),g=new T.Group();
   for(let i=0;i<joints.length;i++)(joints[i].parent<0?g:bones[joints[i].parent]).add(bones[i]);
   for(let tick=0;tick<300;tick+=3)for(const side of [1,-1])for(const move of ['scratch','pound','tackle','growl','leer']){
    const beat={move,side,age:tick,contact:tick<190?null:tick-190,status:['growl','leer'].includes(move)},pal=rescuePalette(joints,species,{tick,ally:277,beat});
    bindPalette(joints,bones,pal);g.updateMatrixWorld(true);
    for(let i=0;i<joints.length;i++){
     const {pivot,parent}=joints[i],p=new T.Vector3(...pivot);assert.ok(pal[i].elements.every(Number.isFinite));assert.ok(Math.abs(pal[i].determinant()-1)<1e-8);
     if(parent>=0)assert.ok(p.clone().applyMatrix4(pal[i]).distanceTo(p.clone().applyMatrix4(pal[parent]))<1e-8);
     const m=bones[i].matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(...pivot.map(x=>-x)));for(let k=0;k<16;k++)assert.ok(Math.abs(m.elements[k]-pal[i].elements[k])<1e-8);
    }
   }
  }
  console.log('PASS original Treecko/Zigzagoon joints: preserved socket and skin matrices throughout five initial moves');
 }
 console.log('PASS original Treecko two-link leg solver');
})().catch(e=>{console.error(e);process.exit(1)});
