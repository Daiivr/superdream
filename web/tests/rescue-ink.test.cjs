const assert=require('node:assert/strict');
(async()=>{
 const T=await import('../dist/vendor/three/three.module.min.js'),{RescueInkMotion,InkGeometry,drawScratch,slashTiming,placeInk,RescueInkRenderer}=await import('../dist/emerald-rescue-ink.mjs'),{rescueRigBeat}=await import('../dist/emerald-torchic-rig.mjs'),{rescueStageLens}=await import('../dist/emerald-rescue-camera.mjs');
 const raw={move:'scratch',side:1,age:190,status:false,contact:null,knockout:false},actor={x:8.96,z:15.78,y:0,yaw:2.215,scale:1,tilt:0},target={x:11.04,z:14.22,y:0,yaw:-.927,scale:1,tilt:0},eye=new T.Vector3(10,3,20),motion=new RescueInkMotion();
 const check=g=>{assert.equal(g.vertices.length%3,0);for(const v of g.vertices){assert.ok(v.p.toArray().every(Number.isFinite));assert.ok(v.c.every(Number.isFinite));assert.ok(v.brush.every(Number.isFinite));}};
 const before=motion.draw(raw,actor,target,eye,{tick:190});check(before);assert.equal(before.impact,null);assert.ok(before.vertices.length>0); // source anticipation, not contact
 for(const move of ['scratch','pound','tackle','growl','leer'])for(const side of [1,-1]){
  motion.reset();let count=0,impacts=0;for(let tick=0;tick<265;tick++){
   const status=move==='growl'||move==='leer',beat={...raw,move,side,status,age:Math.min(tick,190),contact:status||tick<190?null:tick-190},forms=[{front:.6,back:.6,half:.5,height:1.2},{front:.8,back:.6,half:.5,height:1}],stage=rescueStageLens(beat,null,1,forms,149),g=motion.draw(beat,stage.raw[side>0?0:1],stage.raw[side>0?1:0],eye,{tick,stage,species:280});check(g);count+=g.vertices.length;if(g.impact){impacts++;assert.ok(beat.contact!==null);assert.ok(g.impact.age>=0)}
  }assert.ok(count>0,move);assert.equal(impacts>0,!['growl','leer'].includes(move),move)
 }
 motion.reset();assert.equal(motion.draw({...raw,missed:true,contact:6},actor,target,eye,{tick:196}).vertices.length,0);
 const g=new InkGeometry(),v=(x,y,z)=>new T.Vector3(x,y,z);g.quad(v(1,1,1),v(2,1,1),v(2,2,1),v(1,2,1),[1,0,0,1],[0,1,0,1]);assert.equal(g.vertices.length,6);
 const beforePositions=g.vertices.map(v=>v.p.toArray());placeInk(g,{root:[-1.3,1.3],shift:[0,0],home:[0,0],side:1,surface:[0,0]});assert.deepEqual(g.vertices.map(v=>v.p.toArray()),beforePositions);
 const ink=new RescueInkRenderer();ink.update(g);assert.equal(ink.geometry.drawRange.count,6);assert.equal(ink.mesh.visible,true);ink.update(new InkGeometry());assert.equal(ink.mesh.visible,false);ink.dispose();
 console.log('PASS native Scratch claws, Tackle/Pound ribbons and sparks, Growl rings, Leer glints, rigid lane placement, real-hit gating, dynamic vertex buffer');
})().catch(e=>{console.error(e);process.exit(1)});
