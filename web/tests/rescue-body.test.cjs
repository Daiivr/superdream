const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const T=await import('../dist/vendor/three/three.module.min.js'),{readBodyPart,measureBody,nativeMeasureEye,bodyPerch,posePin,bodyShape,skinContact,BodyPostures,bodyForm,leerOrigin,howlOrigin}=await import('../dist/emerald-rescue-body.mjs'),{settleBoxes,RescueBoard,brushPoint}=await import('../dist/emerald-rescue-board.mjs'),{rescuePalette}=await import('../dist/emerald-rescue-rig.mjs'),{torchicPalette}=await import('../dist/emerald-torchic-rig.mjs'),{mudkipPalette}=await import('../dist/emerald-mudkip-rig.mjs');
 const p={point:new T.Vector3(1,2,3),joints:[0,1,0,0],weights:[.25,.75,0,0]},m=[new T.Matrix4().makeTranslation(4,0,0),new T.Matrix4().makeTranslation(0,4,0)];assert.deepEqual(posePin(p,m).toArray(),[2,5,3]);
 const area={x:6,y:2,w:888,h:300},items=[{key:'foe',w:140,h:41,visible:true,crown:{x:440,y:120},face:{x:416,y:120,w:45,h:30},body:{x:389,y:120,w:90,h:100}},{key:'ally',w:140,h:41,visible:true,crown:{x:455,y:132},face:{x:435,y:132,w:45,h:34},body:{x:403,y:132,w:90,h:105}}],boxes=settleBoxes(items,area);assert.ok(boxes[0].y+boxes[0].h<=boxes[1].y||boxes[0].x+boxes[0].w<=boxes[1].x||boxes[1].x+boxes[1].w<=boxes[0].x);
 const board=new RescueBoard(),a=board.settle(items,area);assert.equal(a[0].alpha,.07);const b=board.settle(items,area,{frames:12});assert.ok(b[0].alpha>.90);const c=board.settle(items.map(i=>({...i,visible:false})),area,{quiet:true});assert.equal(c[0].alpha,0);assert.equal(brushPoint(140,41,70,12),'M61 36 Q67 40 70 50 Q74 40 78 35 Z');
 if(process.env.PRISM_TEST_RESCUE){
  const dir=process.env.PRISM_TEST_RESCUE,meta=JSON.parse(fs.readFileSync(path.join(dir,'rescue/scene.json'))),bytes=fs.readFileSync(path.join(dir,'rescue/scene.bin'));
  for(const species of [277,280,283,288]){
   const chunks=meta.chunks.filter(c=>c.actor===species),parts=chunks.map(c=>readBodyPart(bytes.subarray(c.vertex,c.vertex+c.stride),bytes.subarray(c.skin,c.skin+c.stride/20*8),nativeMeasureEye(c.actor,c.tex))),body=measureBody(parts),j=meta.rigs[species],all=parts.flatMap(p=>p.pins);
   assert.equal(body.front,Math.max(...all.map(p=>p.point.z)));assert.equal(body.back,-Math.min(...all.map(p=>p.point.z)));assert.equal(body.cloud.length,Math.ceil(all.length/Math.max(1,Math.floor(all.length/420))));assert.ok(body.crest.length<=60&&body.ridge.length<=10);
   assert.equal(body.eyes.length,(species===280||species===283)?6:0);assert.ok(body.face[0].y<body.face[1].y);
   const id=j.map(()=>new T.Matrix4());assert.ok(posePin(body.cloud[0],id).distanceTo(body.cloud[0].point)<1e-8);
   const pal=species===280?torchicPalette(j,{tick:89,hero:true,inBattle:true}):species===283?mudkipPalette(j,{tick:89,ally:283,inBattle:true}):rescuePalette(j,species,{tick:89,ally:277});
   const observer=new BodyPostures(),now=observer.observe(species,String(species),body,pal);assert.ok(now.ridge.length===body.crest.length);assert.ok(now.ridge.every(p=>Number.isFinite(p.y)));
   assert.equal(observer.observe(species,String(species),body,id,{hold:true}),now);assert.ok(bodyForm(now).height>0);assert.ok(Number.isFinite(lerpPoint(leerOrigin(body,pal,true),howlOrigin(body,pal))));
   const perch=bodyPerch(body,[10,15],[.8,-.6],p=>({x:p.x/20,y:1-p.y/5}));assert.ok(perch.face.w>0&&perch.body.h>0);
   const shape=bodyShape(body,pal);assert.ok(shape.length===body.cloud.length);assert.ok(skinContact(shape,shape,1)?.gap===1.6);
   console.log(species,'pins',all.length,'sampled',body.cloud.length,'crest',body.crest.length,'eye pins',body.eyes.length);
  }
 }
 console.log('PASS native packed body, 420-sample cloud, pin deformation, posture hold, face/perch, contact reach and StageBoard plate layout');
 function lerpPoint(a,b){return a.clone().lerp(b,.5).length()}
})().catch(e=>{console.error(e);process.exit(1)});
