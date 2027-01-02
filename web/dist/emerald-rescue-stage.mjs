// Adapted from Superdream Encounter.swift, Renderer.swift, BattleStage.swift
// and the native rig files. Copyright 2026 Anshu Chimala and contributors;
// PolyForm Noncommercial 1.0.0. Uses externally installed original artwork.
// This first visual rescue pass covers the authored starter and battle stages,
// native bind skin, partial idle tracks and actual-health response.
import * as T from './vendor/three/three.module.min.js';
import {readBodyPart,measureBody,nativeMeasureEye,bodyForm,bodyPerch,bodyShape,skinContact} from './emerald-rescue-body.mjs';
import {RescueInkMotion,RescueInkRenderer,RescueTurf,captureInk} from './emerald-rescue-ink.mjs';
import {RescueLaneTimeline,placeRescuePose,rescueStageLens,nativeRescueLens,followRescueLens,rescueCameraFromLens,rescueHome} from './emerald-rescue-camera.mjs';
import {RescueLighting,rescueGroundBatches} from './emerald-rescue-shading.mjs';
import {checkedAsset} from './emerald-assets.mjs';
import {validateChunk,decodeNativeChunk,sampleNativePose} from './emerald-mesh.mjs';
import {mudkipPalette} from './emerald-mudkip-rig.mjs';
import {isRescueEye,rescueEyes} from './emerald-rescue-eyes.mjs';
import {rescuePalette} from './emerald-rescue-rig.mjs';
import {torchicPalette,bindPalette} from './emerald-torchic-rig.mjs';
import {validateRig,decodeSkin,idleRig} from './emerald-skin.mjs';
import {RescuePerformance,battlePose,stagedBattlePose,neutralPose,departurePose,trainerThrow} from './emerald-rescue-motion.mjs';
import {appearancePalette,appearanceEyes} from './emerald-appearance-motion.mjs';
import {modelKey} from './emerald-viewer-art.mjs';
import {nativeWalkWeights} from './emerald-field-shading.mjs';
import {trainerFoeBall,trainerFinishAlly,trainerFinishSpeaker,TRAINER_SPEAKERS} from './emerald-trainer-battle.mjs';
import {captureBall,captureFoe,capturePortraitLens} from './emerald-capture.mjs';
import {STARTERS,FOE} from './emerald-rescue.mjs';
import {battleSlots} from './emerald-single-battle.mjs';
import {pairedLayout,pairedCamera,pairedScale,pairedMarks,pairedHome} from './emerald-paired-battle.mjs';
const SOURCE='rescue/scene.bin',LENS=2.58,V=(...p)=>new T.Vector3(...p),Q=(a)=>new T.Quaternion().setFromEuler(new T.Euler(...a,'YXZ'));
const smooth=(v,a,b)=>{let u=Math.min(1,Math.max(0,(v-a)/(b-a)));return u*u*(3-2*u)};
function applyPose(group,pose){group.position.set(pose.x,(pose.y||0)+.012,pose.z);group.rotation.set(pose.tilt||0,pose.yaw||0,0,'YXZ');group.scale.setScalar(pose.scale??1);group.userData.nativePose=pose;group.traverse(mesh=>{if(!mesh.isMesh||!mesh.material.uniforms?.flash)return;const u=mesh.material.uniforms;u.lift.value=pose.y||0;u.scale.value=pose.scale??1;u.flash.value=pose.flash||0;u.action.value=pose.open||pose.pitch||0})}
export function starterPoses(weights,t){
 return STARTERS.map((id,i)=>{const hop=Math.max(0,Math.sin(t*.57+i));return{species:id,x:10+(i-1)*1.61,z:14.7+.62*weights[i],y:weights[i]*hop**3*.09,yaw:(1-i)*.33+.12*Math.sin(t*.5),scale:.78+.46*weights[i]}});
}
export function rescueCamera(mode,aspect,visual=null,departure=0,forms,quiet=false){return rescueCameraFromLens(nativeRescueLens(mode,aspect,visual,departure,forms,quiet),aspect)}
class RigModel{
 constructor(joints,parts){
  validateRig(joints);this.joints=joints;this.group=new T.Group();this.bones=joints.map(j=>{const b=new T.Bone();b.name=j.name;return b});
  for(let i=0;i<joints.length;i++){const j=joints[i],parent=j.parent>=0?joints[j.parent]:null;this.bones[i].position.copy(V(...j.pivot).sub(parent?V(...parent.pivot):V(0,0,0)));(j.parent>=0?this.bones[j.parent]:this.group).add(this.bones[i])}
  const meshes=parts.map(p=>{const m=new T.SkinnedMesh(p.geometry,p.material);m.userData.nativeShadow=p.shadow;m.userData.nativeEye=p.eye;m.frustumCulled=false;this.group.add(m);return m});this.group.updateMatrixWorld(true);
  this.meshes=meshes;this.skeleton=new T.Skeleton(this.bones);this.skeleton.calculateInverses();for(const mesh of meshes)mesh.bind(this.skeleton,new T.Matrix4());
 }
 flash(value){for(const m of this.meshes)m.material.uniforms.flash.value=Math.max(0,Math.min(1,value||0))}
 idle(species,time,side,action,event={}){
  const tick=Math.round(time*60),eyes=this.appearance?appearanceEyes(species,tick,side,event.beat):rescueEyes(species,{tick,...event});for(const m of this.meshes)if(m.userData.nativeEye)m.material.uniforms.eyeUV.value.set(...eyes);
  if(this.appearance){this.palette=appearancePalette(this.joints,{tick,side,beat:event.beat});bindPalette(this.joints,this.bones,this.palette);return}
  if(species===283){this.palette=mudkipPalette(this.joints,{tick,...event});bindPalette(this.joints,this.bones,this.palette);return}
  if(species===277||species===288){this.palette=rescuePalette(this.joints,species,{tick,...event});bindPalette(this.joints,this.bones,this.palette);return}
  if(species===280){this.palette=torchicPalette(this.joints,{tick,hero:side===1,...event});bindPalette(this.joints,this.bones,this.palette);return}
  const m=idleRig(species,time,side,action),world=[];
  for(let i=0;i<this.joints.length;i++){
   const j=this.joints[i],parent=j.parent>=0?this.joints[j.parent]:null,b=this.bones[i],q=Q(m.angles[j.name]||[0,0,0]);
   b.position.copy(V(...j.pivot).sub(parent?V(...parent.pivot):V(...m.offset).negate()));
   if(m.absolute&&Object.hasOwn(m.angles,j.name)){const p=j.parent>=0?world[j.parent]:new T.Quaternion();b.quaternion.copy(p.clone().invert().multiply(q));world[i]=q}
   else {b.quaternion.copy(q);world[i]=j.parent>=0?world[j.parent].clone().multiply(q):q}
  }
 }
}
export class RescueStage{
 constructor(field,canvas,source,catalog){
  this.field=field;this.canvas=canvas;this.source=source;this.catalog=catalog;this.renderer=field.renderer;this.software=field.software;
  this.scene=new T.Scene();this.scene.background=new T.Color().setRGB(.52,.78,1);this.lighting=new RescueLighting(this.renderer,field);
  this.camera=new T.PerspectiveCamera(42,1,.1,100);this.ground=new T.Group();this.scene.add(this.ground);
  this.ink=new RescueInkMotion();this.turf=new RescueTurf();this.lane=new RescueLaneTimeline();this.inkRenderer=new RescueInkRenderer();this.scene.add(this.inkRenderer.mesh,this.inkRenderer.depthMesh);this.models=new Map();this.parts=new Map();this.weights=[0,1,0];this.ready=false;this.dead=false;this.firstFrame=null;this.lastHP=null;this.hit={ally:-1000,foe:-1000};this.lastDraw=0;this.performance=new RescuePerformance();this.lastCamera=null;this.strike=null;
 }
 async part(c,rig=null,pack=null){
  const path=pack?.path??'rescue/',source=path+'scene.bin',bytes=pack?.meta.bytes??this.meta.bytes;
  const key=[path,c.vertex,c.start,c.count,c.tex,c.skin??''].join(':');
  if(!this.parts.has(key))this.parts.set(key,(async()=>{
   const animate=c.actor===410&&c.poses>1;
   const [v,i]=await Promise.all([this.source.read(source,c.vertex,c.vertex+c.stride*(animate?c.poses:1)),this.source.read(source,c.start,c.start+c.count*4)]);
   const texture=c.tex?await this.field.texture(path+'t'+c.tex+'.png',c.material===2):null;if(texture&&c.actor>=256&&c.actor<400&&texture.wrapS!==T.RepeatWrapping){texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.needsUpdate=true}
   const {material,shadow}=this.lighting.material(c,texture);
   if(c.actor===0)return {batches:rescueGroundBatches(c,v,i),material,shadow,noCast:[1,6,7,10].includes(c.material)};
   const a=decodeNativeChunk(c,v,i,{animate});
   const g=new T.BufferGeometry();for(const [name,values,n] of [['position',a.positions,3],['normal',a.normals,3],['color',a.colors,3],['uv',a.uv,2],['tree',a.tree,1]])g.setAttribute(name,new T.BufferAttribute(values,n));g.setIndex(new T.BufferAttribute(a.indices,1));
   if(animate){g.userData.nativeFrames=[a.positions.slice(),...a.poses];g.userData.nativeNormals=[a.normals.slice(),...a.poseNormals];g.attributes.position.setUsage(T.DynamicDrawUsage);g.attributes.normal.setUsage(T.DynamicDrawUsage);}
   const eye=pack?pack.detail.atlases[c.tex-1]?.materials?.includes('eyes')===true:isRescueEye(c.actor,c.tex);
   let bodyPart=null;
   if(rig){
    if(!Number.isSafeInteger(c.skin)||c.skin<0||c.skin+c.stride/20*8>bytes)throw Error('Invalid native model skin');
    const b=await this.source.read(source,c.skin,c.skin+c.stride/20*8),skin=decodeSkin(b,a.sourceIndices,c.stride/20,rig.length);
    g.setAttribute('skinIndex',new T.BufferAttribute(skin.indices,4));g.setAttribute('skinWeight',new T.BufferAttribute(skin.weights,4));
    bodyPart=readBodyPart(v,b,pack?eye:nativeMeasureEye(c.actor,c.tex));
   }
   g.computeBoundingSphere();g.computeBoundingBox();
   return{geometry:g,material,shadow,bodyPart,eye};
  })().catch(e=>{this.parts.delete(key);throw e}));
  return this.parts.get(key)
 }
 async init(){
  if(this.ready)return;
  await this.lighting.init(this.source,this.catalog);const b=await checkedAsset(this.source,this.catalog,'rescue/scene.json'),meta=JSON.parse(new TextDecoder().decode(b));
  if(meta.bytes!==this.catalog.entries[SOURCE].bytes||!meta.chunks?.length||meta.chunks.length>128)throw Error('Invalid native rescue metadata');this.meta=meta;
  const chunks=meta.chunks.map(c=>validateChunk(c,meta.bytes));
  // The native clearing enables 10/11 and skips the ordinary field layer 1.
  for(const c of chunks.filter(c=>c.actor===0&&c.material!==1)){const p=await this.part(c);if(this.dead)throw Error('Stage closed');for(const g of p.batches){const m=new T.Mesh(g,p.material);m.userData.nativeShadow=p.shadow;m.userData.noCast=p.noCast;m.userData.staticShadow=true;this.ground.add(m)}await new Promise(r=>setTimeout(r,0))}
  for(const id of [...STARTERS,FOE,400,401,402,403,410]){
   const rig=meta.rigs?.[String(id)],parts=await Promise.all(chunks.filter(c=>c.actor===id).map(c=>this.part(c,rig)));
   if(!parts.length)throw Error('Missing original rescue model '+id);
   let model;if(rig)model=new RigModel(rig,parts);else{const group=new T.Group();for(const p of parts){const m=new T.Mesh(p.geometry,p.material);m.userData.nativeShadow=p.shadow;group.add(m)}model={group}}
   model.front=Math.max(...parts.map(p=>p.geometry.boundingBox.max.z));model.back=-Math.min(...parts.map(p=>p.geometry.boundingBox.min.z));model.half=Math.max(...parts.map(p=>p.geometry.boundingBox.max.x));model.height=Math.max(...parts.map(p=>p.geometry.boundingBox.max.y));if(STARTERS.includes(id)||id===FOE){model.body=measureBody(parts.map(p=>p.bodyPart).filter(Boolean));if(!model.body)throw Error('Missing original body pins');model.form=bodyForm(model.body);model.front=model.body.front;for(const p of parts)p.bodyPart=null;}model.group.visible=false;this.scene.add(model.group);this.models.set(id,model)
  }
  const birch=await this.field.getModel({kind:'human',key:'humans/64',scale:1.25}),group=new T.Group();
  for(const part of birch.parts){const c=part.chunk,{material,shadow}=this.lighting.material({...c,actor:8},c.tex?await this.field.texture('humans/64/t'+c.tex+'.png'):null),m=new T.Mesh(part.g,material);m.userData.nativeShadow=shadow;group.add(m);}group.visible=false;this.scene.add(group);this.models.set(8,{group});
  if(this.dead)throw Error('Stage closed');this.ready=true;this.appearanceTask=Promise.all([...([286,290].map(id=>this.loadAppearance(id).catch(()=>null))),...Object.values(TRAINER_SPEAKERS).map(id=>this.loadTrainerSpeaker(id).catch(()=>null))]);
 }
 async loadAppearance(id){
  const read=async name=>JSON.parse(new TextDecoder().decode(await checkedAsset(this.source,this.catalog,name))),index=await read('dex/manifest.json');
  const pack=modelKey(index,{species:id,national:index.internalToNational[id],comparison:{personality:0}});if(!pack||pack.source!=='appearance-v4/'+id)throw Error('No matching original appearance');
  const path='dex/'+pack.key+'/',[detail,meta]=await Promise.all([read(path+'manifest.json'),read(path+'scene.json')]);
  for(const k of ['key','species','national','form','shiny','actor','heightDm','geometry','joints','source','baseGeometry'])if(detail[k]!==pack[k])throw Error('Appearance mismatch');
  if(meta.bytes!==this.catalog.entries[path+'scene.bin']?.bytes||pack.geometry!==this.catalog.entries[path+'scene.bin']?.sha256||meta.textures!==detail.atlases.length+1||!meta.chunks?.length||meta.chunks.some(c=>c.actor!==pack.actor||c.tex<0||c.tex>=meta.textures)||detail.atlases.some((a,i)=>a.file!=='t'+(i+1)+'.png'||!this.catalog.entries[path+a.file]?.bytes))throw Error('Invalid original appearance');
  await checkedAsset(this.source,this.catalog,path+"scene.bin");const rig=meta.rigs?.[String(pack.actor)];if(rig?.length!==pack.joints)throw Error('Appearance rig mismatch');validateRig(rig);
  const parts=await Promise.all(meta.chunks.map(c=>this.part(validateChunk(c,meta.bytes),rig,{path,detail,meta})));if(this.dead)return;
  const model=new RigModel(rig,parts);model.appearance=true;const h=pack.bounds?.[1]?.[1];model.captureHeight=h>=.05&&h<=2.66?h:1.12;model.pairScale=pairedScale(pack.bounds);model.body=measureBody(parts.map(p=>p.bodyPart));if(!model.body)throw Error('Missing original appearance body');model.form=bodyForm(model.body);model.front=model.body.front;model.back=model.body.back;model.half=model.body.half;model.height=model.body.fullHeight;model.group.visible=false;this.scene.add(model.group);this.models.set(id,model);
 }
 async loadTrainerSpeaker(id){
  // MoveFinish.loadPortraits maps portrait 72 to the original field look 89.
  // Use its exact 13 exported rest/walk meshes; no substitute trainer.
  const path='humans/'+id+'/',raw=await checkedAsset(this.source,this.catalog,path+'scene.json'),meta=JSON.parse(new TextDecoder().decode(raw));
  if(meta.graphics!==id||meta.bytes!==this.catalog.entries[path+'scene.bin']?.bytes||!meta.chunks?.length)throw Error('Missing original speaking trainer');
  const group=new T.Group();
  for(const c of meta.chunks){validateChunk(c,meta.bytes);if(c.poses!==13)throw Error('Invalid original speaker walk');
   const [v,i,tex]=await Promise.all([this.source.read(path+'scene.bin',c.vertex,c.vertex+c.stride*c.poses),this.source.read(path+'scene.bin',c.start,c.start+c.count*4),c.tex?this.field.texture(path+'t'+c.tex+'.png'):null]),a=decodeNativeChunk(c,v,i,{animate:true}),g=new T.BufferGeometry();
   for(const [name,values,n] of [['position',a.positions,3],['normal',a.normals,3],['color',a.colors,3],['uv',a.uv,2],['tree',a.tree,1]])g.setAttribute(name,new T.BufferAttribute(values,n));g.setIndex(new T.BufferAttribute(a.indices,1));
   g.userData.nativeFrames=[a.positions.slice(),...a.poses];g.userData.nativeNormals=[a.normals.slice(),...a.poseNormals];
   const {material,shadow}=this.lighting.material({...c,actor:8135},tex),mesh=new T.Mesh(g,material);mesh.userData.nativeShadow=shadow;mesh.frustumCulled=false;group.add(mesh)
  }if(this.dead)return;group.visible=false;this.scene.add(group);this.models.set("speaker:"+id,{group})
 }
 poseSpeaker(p,stage,id){
  const speaker=this.models.get("speaker:"+id);if(!speaker||!p)return;speaker.group.visible=true;applyPose(speaker.group,placeRescuePose(p,stage));
  for(const mesh of speaker.group.children){const g=mesh.geometry,{nativeFrames,nativeNormals}=g.userData;if(!nativeFrames)continue;const weights=nativeWalkWeights(new Float32Array(nativeFrames.length-1),p.phase,p.weight);
   for(const [name,frames] of [['position',nativeFrames],['normal',nativeNormals]]){const a=g.attributes[name],rest=frames[0];a.array.set(rest);for(let k=0;k<weights.length;k++){const w=weights[k];if(!w)continue;const b=frames[k+1];for(let j=0;j<a.array.length;j++)a.array[j]+=(b[j]-rest[j])*w}a.needsUpdate=true}
  }
 }
 // Native Duel.slots isolates two identical Pokémon. Share immutable
 // mesh buffers but bind independent bones, flash, eye and shadow uniforms.
 fighterKey(s,side){return battleSlots(s.ally.id,s.foe.id)[side>0?0:1]}
 fighter(s,side){return this.models.get(this.fighterKey(s,side))}
 ensureFighters(s){
  for(const [i,mon]of [s.ally,s.foe].entries()){
   if(!this.models.has(mon.id))return false;const slot=this.fighterKey(s,i===0?1:-1);
   if(this.models.has(slot))continue;
   const original=this.models.get(mon.id);if(!original.joints||!original.meshes?.length)return false;
   const parts=original.meshes.map(m=>{const u=m.material.uniforms,{material,shadow}=this.lighting.material({actor:u.actor.value,material:u.kind.value},u.paint.value);return{geometry:m.geometry,material,shadow,eye:m.userData.nativeEye}});
   const model=new RigModel(original.joints,parts);for(const k of ['appearance','captureHeight','body','form','front','back','half','height'])model[k]=original[k];
   model.group.visible=false;model.duplicate=true;this.models.set(slot,model);this.scene.add(model.group);
  }return true;
 }
 measureStrike(s){
  const b=s.performance?.beat;if(s.mode<3||!b){this.strike=null;return null}const key=[s.ally.id,s.foe.id,b.move,b.side].join('/');if(this.strike?.key===key)return this.strike;
  const attacker=b.side>0?s.ally:s.foe,target=b.side>0?s.foe:s.ally,a=this.fighter(s,b.side)?.body,z=this.fighter(s,-b.side)?.body;if(!a||!z)return null;
  const still=neutralPose(b.side),probe={...b,age:b.status?90:206,contact:b.status?null:3,knockout:false},pose=b.status?still:battlePose(b.side,probe,null,1).pose,travel=b.side*(.8*(pose.x-still.x)-.6*(pose.z-still.z)),local={...pose,yaw:pose.yaw-still.yaw};
  const edge=skinContact(bodyShape(a,null,local),bodyShape(z,null),travel);this.strike=edge?{key,...edge}:null;return this.strike;
 }
 layout(state,dt){
  const rect=this.canvas.hidden?this.canvas.parentElement.getBoundingClientRect():this.canvas.getBoundingClientRect(),w=Math.max(2,rect.width),h=Math.max(2,rect.height);
  // Field and rescue share one context; set the dimensions on each handoff.
  const size=this.renderer.getSize(new T.Vector2());if(size.x!==w||size.y!==h)this.renderer.setSize(w,h,false);
  const aspect=w/h,forms=state.mode>=3?[this.fighter(state,1)?.form,this.fighter(state,-1)?.form]:undefined,quiet=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // Source MoveCamera's own reduced-motion framing is a safe visual fallback
  // for the late faint insert: the current translated moving fit can put
  // the camera inside the original foreground canopy. Keep the authentic
  // fighter motion and mesh and use the source calm shot for this interval.
  const shot=state.performance?.beat,lateFaint=state.general&&shot?.knockout&&(shot.contact??0)>=21;
  let lens=nativeRescueLens(state.mode,aspect,state.performance,state.departure||0,forms,quiet||lateFaint);if(state.performance?.capture?.returning){const m=this.fighter(state,-1),pose=state.performance.stage?.actual[1]??neutralPose(-1);lens=capturePortraitLens(pose,m.body,m.captureHeight,aspect)}else if(state.mode>=3&&!quiet&&this.lastCamera)lens=followRescueLens(this.lastCamera,lens,state.frame,aspect);
  this.lastCamera=state.mode>=3&&!quiet?{...lens,tick:state.frame,aspect}:null;
  const cam=rescueCameraFromLens(lens,aspect);this.camera.aspect=aspect;this.camera.fov=cam.fov;this.camera.position.set(...cam.eye);this.camera.lookAt(...cam.center);this.camera.updateMatrixWorld(true);this.camera.projectionMatrix.copy(cam.projection);this.camera.projectionMatrixInverse.copy(cam.projection).invert();

 }
 poseTrainer(s,elapsed,releaseFrame,departure,stage=null){
  const cast=trainerThrow(this.meta.grip,s.starter,elapsed,releaseFrame,departure,!!s.performance?.trainerOpening),trainer=this.models.get(410);
  trainer.group.visible=true;applyPose(trainer.group,placeRescuePose(cast.trainer,stage));
  for(const mesh of trainer.group.children){const g=mesh.geometry,{nativeFrames,nativeNormals}=g.userData;if(!nativeFrames)continue;sampleNativePose(nativeFrames,cast.phase,g.attributes.position.array);sampleNativePose(nativeNormals,cast.phase,g.attributes.normal.array);g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;mesh.frustumCulled=false}
  if(cast.ball){const ball=this.models.get(401+s.starter);ball.group.visible=cast.ball.scale>.003;applyPose(ball.group,placeRescuePose(cast.ball,stage));ball.group.userData.authoredPose=cast.ball}
 }
 // Original shared-party command formation. Each physical battler receives
 // its own actor binding, even when two share the same original model.
 warmPaired(p){
  this.pairLoads??=new Map();for(const b of p.battle.battlers){if(b.absent||!b.mon.hp)continue;const id=b.mon.id;if(!this.models.has(id)&&!this.pairLoads.has(id))this.pairLoads.set(id,(async()=>{if([286,290].includes(id))await this.appearanceTask;if(!this.models.has(id))await this.loadAppearance(id)})().catch(()=>null))}
 }
 pairedFighter(id,species){
  const key='pair:'+id+':'+species;if(this.models.has(key))return this.models.get(key);
  const orig=this.models.get(species);if(!orig?.joints||!orig.meshes?.length)return null;
  const parts=orig.meshes.map(m=>{const u=m.material.uniforms,{material,shadow}=this.lighting.material({actor:u.actor.value,material:u.kind.value},u.paint.value);return{geometry:m.geometry,material,shadow,eye:m.userData.nativeEye}});
  const model=new RigModel(orig.joints,parts);for(const k of ['appearance','captureHeight','body','form','front','back','half','height','pairScale'])model[k]=orig[k];model.group.visible=false;model.duplicate=true;this.models.set(key,model);this.scene.add(model.group);return model;
 }
 drawPaired(clock){
  if(!this.ready||!clock?.state||this.renderer.getContext().isContextLost())return null;const p=clock.state,f=p.battle;
  // Encounter.Arena(trainer:-1,map:0x1618) is nil, so original open meadow.
  // Other courts or moving attack/entrance sequences retain Classic.
  if(f.origin!==0x1618||!clock.visible)return null;
  if(f.battlers.some(b=>!b.absent&&b.mon.hp&&((((b.mon.personality^b.mon.trainerID)>>>16)^((b.mon.personality^b.mon.trainerID)&65535))<8)))return null;
  this.warmPaired(p);const rect=this.canvas.hidden?this.canvas.parentElement.getBoundingClientRect():this.canvas.getBoundingClientRect(),w=Math.max(2,rect.width),h=Math.max(2,rect.height),layout=pairedLayout(w,h,{portrait:h>w});if(!layout)return null;
  const viewport={x:0,y:0,w,h},first=pairedCamera(layout.stage,viewport,clock.pan,clock.wide),poses=clock.poses(first.spread);
  if(poses.length!==f.battlers.filter(b=>!b.absent&&b.mon.hp).length)return null;
  for(const pose of poses){const model=this.pairedFighter(pose.id,pose.mon.id);if(!model||!model.body)return null;pose.scale*=model.pairScale??1}
  const cam=pairedCamera(layout.stage,viewport,clock.pan,clock.wide,poses),size=this.renderer.getSize(new T.Vector2());if(size.x!==w||size.y!==h)this.renderer.setSize(w,h,false);
  this.camera.position.set(...cam.eye);this.camera.lookAt(...cam.center);this.camera.updateMatrixWorld(true);this.camera.projectionMatrix.set(...cam.projection);this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
  for(const model of this.models.values())model.group.visible=false;
  const actors=[],marks=pairedMarks(cam.spread),cards=[],clip=this.camera.projectionMatrix.clone().multiply(this.camera.matrixWorldInverse),project=v=>{const q=new T.Vector4(v.x,v.y,v.z,1).applyMatrix4(clip);return q.w>.05?{x:w*(.5+.5*q.x/q.w),y:h*(.5-.5*q.y/q.w)}:null};
  for(const pose of poses){const m=this.pairedFighter(pose.id,pose.mon.id);m.group.visible=true;applyPose(m.group,pose);m.idle(pose.mon.id,pose.phase*45/Math.PI/60,pose.id%2===0?1:-1,null,{inBattle:true,hero:pose.id%2===0,ally:f.battlers[0].mon.id,pose});m.flash(pose.flash);
   const actor=pose.mon.id>=277?pose.mon.id:256;actors.push({id:actor,slot:pose.id,species:pose.mon.id,x:pose.x,z:pose.z,lift:pose.y,scale:pose.scale});
   const mark=marks[pose.id],perch=bodyPerch(m.body,mark,pairedHome(pose.id),v=>{const z=project(v);return z?{x:z.x/w,y:z.y/h}:null},m.pairScale??1,72/w),center=project({x:pose.x,y:0,z:pose.z}),edge=project({x:pose.x+.51,y:0,z:pose.z});if(perch&&center&&edge)cards.push({id:pose.id,perch,center,radius:Math.max(17,Math.abs(edge.x-center.x))});
  }
  const ink={vertices:[],impact:null,fronts:[]};this.inkRenderer.update(ink);this.lighting.impact(ink,null,f.frame*.065);this.lighting.draw(this.scene,this.camera,actors,ink,true,true);
  return this.renderer.getContext().isContextLost()?null:{layout,cards,w,h};
 }
 draw(s){
  if(!this.ready||s?.phase!=='rescue'||s.mode>=3&&!this.ensureFighters(s))return false;
  if(!s.performance&&!s.departing)s=this.performance.observe(s)||s;
  if(this.firstFrame===null||s.frame<this.firstFrame)this.firstFrame=s.frame;
  const elapsed=Math.max(0,s.frame-this.firstFrame),t=elapsed/60,dt=Math.min(12,Math.max(0,s.frame-(this.lastFrame??s.frame-1)));this.lastFrame=s.frame;const edge=this.measureStrike(s);const forms=s.mode>=3?[this.fighter(s,1).form,this.fighter(s,-1).form]:null;
  if(s.performance&&forms){const vis=s.performance,captureHeight=this.fighter(s,-1)?.captureHeight??({277:1.38,280:1.14,283:1.21,288:1.02}[s.foe.id]||1.12),stage=this.lane.update(elapsed,vis.beat,vis.hit,vis.release??1,forms,vis.entrance??149,edge,!!s.general);s={...s,performance:{...vis,strike:edge,stage,captureHeight,finishSpeaker:this.models.has("speaker:"+vis.finish?.speaker)}}}else if(s.mode<3)this.lane.reset();this.layout(s,dt||1);
  for(const model of this.models.values())model.group.visible=false;
  let cast=null;
  if(s.mode<3){
   for(let i=0;i<3;i++){const desired=i===s.starter?1:0;this.weights[i]+=(desired-this.weights[i])*(1-Math.pow(.83,dt))}
   for(let pose of starterPoses(this.weights,elapsed*.065)){if(s.departing)pose=departurePose(pose,s.departure);const m=this.models.get(pose.species);m.group.visible=pose.scale>.003;applyPose(m.group,pose);m.idle(pose.species,t,1,null,{starter:s.starter,inBattle:false,hero:false,ally:0});m.flash(pose.flash)}
   for(let i=0;i<3;i++){const m=this.models.get(401+i);m.group.visible=true;applyPose(m.group,{x:10+(i-1)*1.61,z:16.33,y:.19-.44*smooth(s.departure||0,32,60),scale:1.18+.44*this.weights[i],tilt:-.39,yaw:0,flash:Math.sin(Math.PI*smooth(s.departure||0,6,31))})}
   for(const [id,pose] of [[8,{x:9.04,z:13.55,scale:1.25,yaw:.41}],[400,{x:10.59,z:13.51,yaw:-.2}]]){const m=this.models.get(id);m.group.visible=true;applyPose(m.group,pose)}
   if(s.departing)this.poseTrainer(s,elapsed,0,s.departure);
  }else{
   const vis=s.performance||{release:1,releaseFrame:149},beat=vis.beat,hit=vis.hit,cap=vis.capture,fronts=[this.fighter(s,1)?.front??.6,this.fighter(s,-1)?.front??.6];
   if(cap)cast=captureBall(cap,vis.captureHeight,this.meta.grip,elapsed);
   for(const [side,mon] of [[1,s.ally],[-1,s.foe]]){if(cap?.returning&&side>0)continue;
    const m=this.fighter(s,side);if(!m)continue;const {pose:fallback,action}=stagedBattlePose(side,beat,hit,vis.release,fronts,vis.entrance??149,vis.strike??null),original=vis.stage?.actual[side>0?0:1]||fallback,raw=vis.stage?.raw[1],captured=side<0&&cap?captureFoe(cap,raw||fallback,vis.captureHeight,cast?.hand):null,poseBase=side<0&&cap?(captured?placeRescuePose(captured,vis.stage):null):original;let pose=poseBase;
    if(side>0&&pose&&vis.finish)pose=trainerFinishAlly(vis.finish,pose,this.models.has("speaker:"+vis.finish.speaker));
    if(side<0&&pose&&vis.foeThrow!=null){const release=smooth(vis.foeThrow,32,57);if(release<1)pose={...pose,scale:release*(2-release),flash:1-release,y:pose.y+.62*Math.sin(release*Math.PI)}}
    const falling=beat?.knockout&&beat.side!==side||hit?.knockout&&hit.side!==side;
    if(!pose||mon.hp===0&&!falling||pose.scale<.003)continue;
    m.group.visible=true;applyPose(m.group,pose);m.idle(mon.id,t,side,action,{inBattle:true,ally:s.ally.id,beat,pose,throwTime:Math.max(0,vis.releaseFrame-(vis.trainerOpening?63:40)),sending:vis.releaseFrame>0&&vis.releaseFrame<149,foeThrow:vis.foeThrow,foeSpecies:s.foe.id,cheer:vis.finish?.age<81?vis.finish.age:0});m.flash(pose.flash)
   }
   if(cast?.trainer){const trainer=this.models.get(410);trainer.group.visible=true;applyPose(trainer.group,placeRescuePose(cast.trainer,vis.stage));for(const mesh of trainer.group.children){const g=mesh.geometry,{nativeFrames,nativeNormals}=g.userData;if(!nativeFrames)continue;sampleNativePose(nativeFrames,cast.phase,g.attributes.position.array);sampleNativePose(nativeNormals,cast.phase,g.attributes.normal.array);g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;mesh.frustumCulled=false}}
   if(cast?.ball){const ball=this.models.get(401);ball.group.visible=cast.ball.scale>.003;applyPose(ball.group,placeRescuePose(cast.ball,vis.stage));ball.group.userData.authoredPose=cast.ball;}
   if(!cap&&(vis.trainer||vis.releaseFrame<149&&(!s.general||vis.playerOpening)))this.poseTrainer(s,elapsed,vis.releaseFrame,0,vis.stage);
   if(vis.foeThrow!=null){const foeBall=trainerFoeBall(s.starter,vis.foeThrow);if(foeBall){const m=this.models.get(foeBall.id);m.group.visible=foeBall.scale>.003;applyPose(m.group,placeRescuePose(foeBall,vis.stage));m.group.userData.authoredPose=foeBall}}
   if(vis.finish)this.poseSpeaker(trainerFinishSpeaker(vis.finish),vis.stage,vis.finish.speaker);
  }
  const vis=s.performance,beat=vis?.beat;
  const quiet=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,ballPose=i=>{const m=this.models.get(401+i);return m?.group.visible?(s.mode>=3?m.group.userData.authoredPose:m.group.userData.nativePose):null};
  const stage=vis?.stage||(forms?rescueStageLens(beat,vis?.hit,vis?.release??1,forms,vis?.entrance??149,vis?.strike):null);
  let ink;if(!quiet&&s.departing)ink=this.ink.recall(s.departure,s.starter,[0,1,2].map(ballPose));
  else if(!quiet&&s.mode>=3&&vis?.releaseFrame>0&&vis.releaseFrame<149)ink=this.ink.summon(Math.max(0,vis.releaseFrame-(vis.trainerOpening?63:40)),elapsed,ballPose(s.starter),this.camera.position.clone().addScaledVector(V(.8,0,-.6),-(stage?.shift[stage.side>0?1:0]||0)),stage);
  else if(vis?.foeThrow!=null&&vis.foeThrow>=0&&vis.foeThrow<=70&&!quiet)ink=this.ink.summon(vis.foeThrow+20,elapsed,ballPose((s.starter+1)%3),this.camera.position.clone().addScaledVector(V(.8,0,-.6),-(stage?.shift[1]||0)),stage,true);
  else if(vis?.capture&&!vis.capture.returning&&!quiet){this.ink.reset();ink=captureInk(vis.capture,cast,vis.captureHeight,this.camera.position.clone(),stage);}
  else if(s.mode>=3&&beat&&!quiet){
   const a=this.fighter(s,beat.side),species=beat.side>0?s.ally.id:s.foe.id,eye=this.camera.position.clone().addScaledVector(V(.8,0,-.6),-(beat.side>0?stage.shift[1]:stage.shift[0]));
   ink=this.ink.draw(beat,stage.raw[beat.side>0?0:1],stage.raw[beat.side>0?1:0],eye,{tick:elapsed,body:a.body,palette:a.palette,species,stage});
  }else {this.ink.reset();ink={vertices:[],impact:null,fronts:[]}}
  if(s.mode>=3&&!quiet)ink.tracks=this.turf.update(elapsed,[s.ally,s.foe].map((mon,i)=>{const m=this.fighter(s,i===0?1:-1);return{id:this.fighterKey(s,i===0?1:-1),pose:m?.group.visible?(stage?.raw[i]||m.group.userData.nativePose):null}})).map(t=>{if(!stage||t[3]<=0)return t;const p=placeRescuePose({x:t[0],z:t[1]},stage);return[p.x,p.z,t[2],t[3]]});else this.turf.reset();
  this.inkRenderer.update(ink);this.lighting.impact(ink,beat,elapsed*.065);
  const actors=[];for(const id of s.mode>=3?[this.fighterKey(s,1),this.fighterKey(s,-1),"speaker:"+vis?.finish?.speaker,410]:[277,280,283,288,410,400]){const m=this.models.get(id),p=m?.group.userData.nativePose;if(m?.group.visible&&p&&p.scale!==0)actors.push({id:typeof id==="string"?8135:id>=14000?id-14000:id>=13000?id-13000:id,x:p.x,z:p.z,lift:p.y||0,scale:p.scale??1})}if(cast?.ball){const p=this.models.get(401).group.userData.nativePose;if(this.models.get(401).group.visible){const altitude=Math.max(0,p.y-(.115*1.13+.003-.012)),width=.14*p.scale+.09*altitude;actors.unshift({id:401,x:p.x,z:p.z,captureShadow:[1/Math.max(.001,width*width),.77/(1+7*altitude)],scale:p.scale})}}this.lighting.draw(this.scene,this.camera,actors,ink,quiet);return true
 }
 anchors(s){
  if(s.mode<3)return null;const marks={};this.camera.updateMatrixWorld(true);
  const clip=this.camera.projectionMatrix.clone().multiply(this.camera.matrixWorldInverse),project=p=>{const q=new T.Vector4(p.x,p.y,p.z,1).applyMatrix4(clip);return q.w>.05?{x:.5+.5*q.x/q.w,y:.5-.5*q.y/q.w}:null};
  for(const [side,mon,key] of [[1,s.ally,"ally"],[-1,s.foe,"foe"]]){
   const m=this.fighter(s,side);if(!m?.body)continue;const home=this.lane.live?Math.abs(this.lane.home[side>0?0:1]):rescueHome(m.body.front,s.performance?.entrance??149),post=[10-.8*side*(1.3+home),15+.6*side*(1.3+home)],perch=bodyPerch(m.body,post,[.8*side,-.6*side],project);if(!perch)continue;
   const p=m.group.userData.nativePose,away=p?Math.abs((p.x-post[0])*.8-(p.z-post[1])*.6)>.5:false;marks[key]={...perch,away};
  }
  return marks;
 }
 exit(){this.firstFrame=null;this.lastFrame=null;this.lastCamera=null;this.strike=null;this.ink.reset();this.turf.reset();this.lane.reset();this.lighting.optics.reset();this.performance.reset()}
 dispose(){this.dead=true;for(const part of this.parts.values())part.then(p=>{p.geometry?.dispose();p.batches?.forEach(g=>g.dispose());p.material.dispose();p.shadow.dispose()}).catch(()=>{});for(const m of this.models.values()){m.skeleton?.dispose();if(m.duplicate)for(const mesh of m.meshes){mesh.material.dispose();mesh.userData.nativeShadow?.dispose()}}const birch=this.models.get(8);birch?.group.traverse(o=>{if(o.isMesh){o.material.dispose();o.userData.nativeShadow?.dispose()}});for(const [key,m]of this.models)if(typeof key==="string"&&key.startsWith("speaker:"))m.group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();o.userData.nativeShadow?.dispose()}});this.lighting.dispose();this.inkRenderer.dispose();this.models.clear()}
}
