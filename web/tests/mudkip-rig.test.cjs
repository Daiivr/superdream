const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const T=await import('../dist/vendor/three/three.module.min.js'),{mudkipPalette}=await import('../dist/emerald-mudkip-rig.mjs'),{bindPalette}=await import('../dist/emerald-torchic-rig.mjs'),{rescueEyes,isRescueEye}=await import('../dist/emerald-rescue-eyes.mjs');
 const invalid=[{name:'root',parent:-1,pivot:[0,0,0]}];assert.deepEqual(mudkipPalette(invalid,{tick:0})[0].elements,new T.Matrix4().elements);
 assert.deepEqual(rescueEyes(277,{tick:119,inBattle:true}),[0,-.25]);assert.deepEqual(rescueEyes(277,{tick:121,inBattle:true}),[0,-.75]);
 assert.deepEqual(rescueEyes(280,{tick:140,inBattle:true}),[0,.5]);
 assert.deepEqual(rescueEyes(283,{tick:150,inBattle:true}),[0,.5]);
 assert.deepEqual(rescueEyes(283,{tick:0,inBattle:true,ally:283,sending:true,throwTime:60}),[.5,.25]);
 assert.deepEqual(rescueEyes(283,{tick:0,inBattle:true,ally:283,beat:{side:1,move:'tackle',age:100,status:false,contact:null}}),[.5,0]);
 assert.deepEqual(rescueEyes(283,{tick:0,inBattle:true,ally:283,beat:{side:-1,move:'tackle',age:100,status:false,contact:9}}),[0,.75]);
 assert.deepEqual(rescueEyes(288,{tick:0,inBattle:true,ally:283,beat:{side:1,move:'tackle',age:190,status:false,contact:9}}),[0,.25]);
 for(const [a,t] of [[277,2],[280,4],[283,6],[288,7]]){assert.equal(isRescueEye(a,t),true);assert.equal(isRescueEye(a,t+1),false)}
 if(process.env.PRISM_TEST_RESCUE){
  const metadata=JSON.parse(fs.readFileSync(path.join(process.env.PRISM_TEST_RESCUE,'rescue/scene.json'))),j=metadata.rigs[283],bones=j.map(()=>new T.Bone()),g=new T.Group(),eps=1e-8;assert.equal(j.length,31);
  for(let i=0;i<j.length;i++)(j[i].parent<0?g:bones[j[i].parent]).add(bones[i]);
  let checked=0;function verify(pal){checked++;bindPalette(j,bones,pal);g.updateMatrixWorld(true);
   for(let i=0;i<j.length;i++){const {pivot,parent}=j[i],p=new T.Vector3(...pivot);assert.ok(pal[i].elements.every(Number.isFinite));assert.ok(Math.abs(pal[i].determinant()-1)<eps);if(parent>=0)assert.ok(p.clone().applyMatrix4(pal[i]).distanceTo(p.clone().applyMatrix4(pal[parent]))<eps);const mat=bones[i].matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(...pivot.map(x=>-x)));for(let k=0;k<16;k++)assert.ok(Math.abs(mat.elements[k]-pal[i].elements[k])<eps)}
  }
  for(let tick=0;tick<300;tick++){verify(mudkipPalette(j,{tick,inBattle:false}));verify(mudkipPalette(j,{tick,inBattle:true,ally:283}))}
  for(let t=52;t<86;t++)verify(mudkipPalette(j,{tick:t,inBattle:true,ally:283,sending:true,throwTime:t}));
  for(const move of ['scratch','pound','tackle','growl','leer'])for(const side of [1,-1])for(let tick=0;tick<264;tick+=3){const beat={move,side,age:Math.min(tick,190),contact:tick<190?null:tick-190,status:['growl','leer'].includes(move),knockout:side<0&&tick>=190};verify(mudkipPalette(j,{tick,inBattle:true,ally:283,beat,foeSpecies:288,pose:{tilt:.08*Math.sin(tick/20)}}))}
  assert.equal(metadata.chunks.filter(c=>isRescueEye(c.actor,c.tex)).length,4);
  console.log('PASS '+checked+' native Mudkip 31-joint pose frames, all parent sockets and matrix bindings preserved');
 }
 console.log('PASS native rescue eye chunk identity, blink cycles, focus, emerge and impact atlas selection');
})().catch(e=>{console.error(e);process.exit(1)});
