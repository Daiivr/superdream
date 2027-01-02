const assert=require('node:assert/strict');
(async()=>{
 const {CyclingPose,FieldCycling,cyclingGraphic,acroGraphic,sampleCyclingFrames}=await import('../dist/emerald-cycling.mjs'),{supportedField,actorAsset}=await import('../dist/emerald-regions.mjs'),cat=require('../dist/emerald-graphics-catalog.json'),area=cat.areas[512];
 const p=(graphic,px=5,pz=5,action=0,progress=1,facing=1)=>({id:255,mapId:512,graphic,px,pz,x:Math.round(px),z:Math.round(pz),action,progress,facing});
 const field=(graphic,frame=1)=>({id:512,width:area.width,height:area.height,phase:'field',frame,player:p(graphic)});
 for(const graphic of [1,63,90,91,101,102,106,107]){
  assert.ok(cyclingGraphic(graphic));assert.ok(supportedField(field(graphic),cat));const id=({101:1,102:63,106:90,107:91})[graphic]??graphic;assert.equal(actorAsset(p(graphic),area,cat).key,'humans/'+id);
 }
 assert.ok(!cyclingGraphic(137)&&!acroGraphic(1)&&acroGraphic(63));
 const noArt={...cat,entries:{}};assert.equal(supportedField(field(63),noArt),false);
 const rider=new CyclingPose();let a=rider.step(p(1),100,512);assert.equal(rider.mount,1);assert.equal(a.phase,2*Math.PI*5/18);assert.equal(a.weight,1);let b=rider.step(p(1,5,5.2,8,.2),101,512);assert.ok(rider.crank>0&&b.phase>a.phase);assert.equal(rider.step(p(1,5,5.2,8,.2),101,512),b);
 let coast=rider.step(p(0,5,5.2),102,512);assert.equal(coast.graphic,1);for(let i=103;i<160;i++)coast=rider.step(p(0,5,5.2),i,512);assert.equal(coast.graphic,0);assert.equal(rider.costume,null);
 const mount=new CyclingPose();mount.step(p(89),1,512);const m=mount.step(p(91),2,512);assert.equal(m.graphic,91);assert.equal(mount.mount,.079);assert.ok(m.phase<2*Math.PI*5/18);
 const acro=new CyclingPose();acro.step(p(63),1,512);const hop=acro.step(p(63,5,5,112,.5),2,512);assert.ok(hop.tilt<0&&hop.lift>.39&&hop.pz>5);assert.ok(acro.wheelie>0);
 const saved=acro.step(p(63),200,512);assert.equal(acro.mount,1);assert.equal(saved.tilt,0);assert.equal(acro.wheelie,0);
 const cast=new FieldCycling();cast.sample(field(0),[p(0)]);let result=cast.sample(field(1,2),[p(1),{...p(63),id:12}]);assert.equal(result[0].cycling,true);assert.equal(cast.poses.get('512:12').mount,1);assert.equal(cast.poses.get('player').mount,.079);assert.equal(cast.sample(field(1,2),[p(1)])[0],result[0]);assert.equal(cast.poses.size,1);
 const fromBag=new FieldCycling();fromBag.sample(field(0,1),[p(0)]);fromBag.suspend();let mounted=fromBag.sample(field(1,400),[p(1)])[0];assert.equal(fromBag.poses.get('player').mount,.079);assert.equal(mounted.graphic,1);fromBag.reset();assert.equal(fromBag.sample(field(1,500),[p(1)])[0].phase,2*Math.PI*5/18);
 const frames=Array.from({length:18},(_,i)=>new Float32Array([i,2*i]));let target=new Float32Array(2);assert.deepEqual([...sampleCyclingFrames(frames,2*Math.PI*5.5/18,target)],[5.5,11]);assert.deepEqual([...sampleCyclingFrames(frames,2*Math.PI*17.5/18,target)],[8.5,17]);
 console.log('PASS original cycling graphics, mount/dismount, crank, hop, rear hub, map/seek and frame guards');
})().catch(e=>{console.error(e);process.exitCode=1});
