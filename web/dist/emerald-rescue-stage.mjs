// Adapted from Superdream Encounter.swift, Renderer.swift, BattleStage.swift
// and the native rig files. Copyright 2026 Anshu Chimala and contributors;
// PolyForm Noncommercial 1.0.0. Uses externally installed original artwork.
// This first visual rescue pass covers the authored starter and battle stages,
// native bind skin, partial idle tracks and actual-health response.
import * as T from './vendor/three/three.module.min.js';
import {checkedAsset} from './emerald-assets.mjs';
import {validateChunk,decodeNativeChunk,sampleNativePose} from './emerald-mesh.mjs';
import {validateRig,decodeSkin,idleRig} from './emerald-skin.mjs';
import {RescuePerformance,battlePose,stagedBattlePose,neutralPose,departurePose,trainerThrow} from './emerald-rescue-motion.mjs';
import {STARTERS,FOE} from './emerald-rescue.mjs';
const SOURCE='rescue/scene.bin',LENS=2.58,V=(...p)=>new T.Vector3(...p),Q=(a)=>new T.Quaternion().setFromEuler(new T.Euler(...a,'YXZ'));
const smooth=(v,a,b)=>{let u=Math.min(1,Math.max(0,(v-a)/(b-a)));return u*u*(3-2*u)};
function applyPose(group,pose){group.position.set(pose.x,pose.y||0,pose.z);group.rotation.set(pose.tilt||0,pose.yaw||0,0,'YXZ');group.scale.setScalar(pose.scale??1)}
export function starterPoses(weights,t){
 return STARTERS.map((id,i)=>{const hop=Math.max(0,Math.sin(t*.57+i));return{species:id,x:10+(i-1)*1.61,z:14.7+.62*weights[i],y:weights[i]*hop**3*.09,yaw:(1-i)*.33+.12*Math.sin(t*.5),scale:.78+.46*weights[i]}});
}
export function rescueCamera(mode,aspect,visual=null,departure=0){
 let center,theta,slope,size;
 if(mode<3){const pan=smooth(departure,18,124),settle=smooth(departure,48,141);center=[9.64+(7.29-9.64)*pan,.76+(1.19-.76)*pan-.26*Math.sin(Math.PI*pan),15.08+(15.56-15.08)*pan];theta=.51*pan;slope=.45-.35*pan;size=Math.max(1.77,3.18/aspect)*(1-settle)+Math.max(1.13,.94/aspect)*settle}
 else{
  center=[10,.42,15.30];theta=-.17;slope=.46;size=Math.max(1.8,2.35/aspect);
  // Original neutral lane spread. Adjacent move-specific camera shots remain open.
  if(visual&&visual.releaseFrame<149){const throwTime=Math.max(0,visual.releaseFrame-40),lead=smooth(visual.entrance,4,140)*(1-smooth(visual.releaseFrame,0,63)),follow=smooth(throwTime,23,54),settle=smooth(throwTime,43,85),aim=[7.29+(10.91-7.29)*lead+1.66*follow,1.19+(.59-1.19)*lead+.37*Math.sin(Math.PI*follow)-.38*follow,15.56+(14.43-15.56)*lead],close=Math.max(1.13,.94/aspect)+.05*lead+.49*Math.sin(Math.PI*lead)+.27*Math.sin(Math.PI*follow);center=aim.map((x,i)=>x+(center[i]-x)*settle);size=close+(size-close)*settle;slope=.10+.18*lead+.36*settle;theta=.51*(1-follow)-.62*lead-.17*settle}
  const beat=visual?.beat;
  if(beat){const a=beat.age,h=beat.contact??-1,leer=beat.move==='leer',push=smooth(a,5,leer?65:91)*(1-(beat.status?smooth(a,150,211):smooth(h,7,37))),cross=smooth(a,beat.status?82:91,beat.status?139:150),actor=battlePose(beat.side,beat,null,1).pose,target=battlePose(-beat.side,beat,null,1).pose,weight=beat.status?.08+.43*cross:.40+.09*cross,aim=[actor.x+(target.x-actor.x)*weight,(leer?1:beat.side>0?.68:.47)+actor.y*.66,actor.z+(target.z-actor.z)*weight],width=beat.status?1.31+.96*cross:1.86-.56*smooth(a,109,177),angle=(beat.side>0?.45:-.04)*(1-cross)+.34*cross;center=center.map((c,i)=>c+(aim[i]-c)*push*.75);size+=(Math.max(1.35,width/aspect)-size)*push*.48;theta+=(angle-theta)*push;slope+=(.42-slope)*push}
  const ratio=2.05/1.3,wide=smooth(aspect,.8,1.7),lane=Math.atan2(-.8,.6),off=theta-lane,gain=.30+.45*wide;
  const sine=Math.min(.985,Math.abs(Math.sin(off))*(1+(ratio-1)*gain)/ratio);
  let turned=Math.asin(sine);if(Math.abs(off)>Math.PI/2)turned=Math.PI-turned;
  const turn=(off<0?-turned:turned)-off,orbit=smooth(Math.abs(Math.cos(off)),0,.058);theta+=turn*orbit;
  slope+=Math.min(.3,.14*(ratio-1))*(1-.6*wide);size*=1+Math.min(.42,(ratio-1)*(.20+.10*wide));
 }
 return{center,eye:[center[0]+Math.sin(theta)*size*LENS,center[1]+slope*size*LENS,center[2]+Math.cos(theta)*size*LENS],fov:2*Math.atan(1/LENS)*180/Math.PI}
}
class RigModel{
 constructor(joints,parts){
  validateRig(joints);this.joints=joints;this.group=new T.Group();this.bones=joints.map(j=>{const b=new T.Bone();b.name=j.name;return b});
  for(let i=0;i<joints.length;i++){const j=joints[i],parent=j.parent>=0?joints[j.parent]:null;this.bones[i].position.copy(V(...j.pivot).sub(parent?V(...parent.pivot):V(0,0,0)));(j.parent>=0?this.bones[j.parent]:this.group).add(this.bones[i])}
  const meshes=parts.map(p=>{const material=p.material.clone();material.emissive?.setHex(0xfff9dc);material.emissiveIntensity=0;const m=new T.SkinnedMesh(p.geometry,material);m.frustumCulled=false;this.group.add(m);return m});this.group.updateMatrixWorld(true);
  this.meshes=meshes;this.skeleton=new T.Skeleton(this.bones);this.skeleton.calculateInverses();for(const mesh of meshes)mesh.bind(this.skeleton,new T.Matrix4());
 }
 flash(value){for(const m of this.meshes)m.material.emissiveIntensity=Math.min(.5,Math.max(0,value||0)*.32)}
 idle(species,time,side,action){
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
  this.scene=new T.Scene();this.scene.background=new T.Color(0x748b58);this.scene.add(new T.HemisphereLight(0xfff0c4,0x7094a1,1.5));let sun=new T.DirectionalLight(0xffedbb,2);sun.position.set(32.4,20,8.6);this.scene.add(sun);
  this.camera=new T.PerspectiveCamera(42,1,.1,100);this.ground=new T.Group();this.scene.add(this.ground);
  this.models=new Map();this.parts=new Map();this.weights=[0,1,0];this.ready=false;this.dead=false;this.firstFrame=null;this.lastHP=null;this.hit={ally:-1000,foe:-1000};this.lastDraw=0;this.performance=new RescuePerformance();this.lastCamera=null;
 }
 async part(c,rig=null){
  const key=[c.vertex,c.start,c.count,c.tex,c.skin??''].join(':');
  if(!this.parts.has(key))this.parts.set(key,(async()=>{
   const animate=c.actor===410&&c.poses>1;
   const [v,i]=await Promise.all([this.source.read(SOURCE,c.vertex,c.vertex+c.stride*(animate?c.poses:1)),this.source.read(SOURCE,c.start,c.start+c.count*4)]);
   // Clip original clearing triangles outside the largest neutral view.
   // The native mesh itself remains authoritative; cropping saves GPU memory.
   const a=decodeNativeChunk(c,v,i,{animate,step:this.software&&c.actor===0&&c.material===11?5:1,crop:c.actor===0?{left:-1,right:22,near:4,far:26}:null});
   const g=new T.BufferGeometry();for(const [name,values,n] of [['position',a.positions,3],['normal',a.normals,3],['color',a.colors,3],['uv',a.uv,2]])g.setAttribute(name,new T.BufferAttribute(values,n));g.setIndex(new T.BufferAttribute(a.indices,1));
   if(animate){g.userData.nativeFrames=[a.positions.slice(),...a.poses];g.userData.nativeNormals=[a.normals.slice(),...a.poseNormals];g.attributes.position.setUsage(T.DynamicDrawUsage);g.attributes.normal.setUsage(T.DynamicDrawUsage);}
   if(rig){
    if(!Number.isSafeInteger(c.skin)||c.skin<0||c.skin+c.stride/20*8>this.meta.bytes)throw Error('Invalid native model skin');
    const b=await this.source.read(SOURCE,c.skin,c.skin+c.stride/20*8),skin=decodeSkin(b,a.sourceIndices,c.stride/20,rig.length);
    g.setAttribute('skinIndex',new T.BufferAttribute(skin.indices,4));g.setAttribute('skinWeight',new T.BufferAttribute(skin.weights,4));
   }
   g.computeBoundingSphere();g.computeBoundingBox();const material=await this.field.material({...c,texture:c.tex?'rescue/t'+c.tex+'.png':null});
   return{geometry:g,material};
  })().catch(e=>{this.parts.delete(key);throw e}));
  return this.parts.get(key)
 }
 async init(){
  if(this.ready)return;
  const b=await checkedAsset(this.source,this.catalog,'rescue/scene.json'),meta=JSON.parse(new TextDecoder().decode(b));
  if(meta.bytes!==this.catalog.entries[SOURCE].bytes||!meta.chunks?.length||meta.chunks.length>128)throw Error('Invalid native rescue metadata');this.meta=meta;
  const chunks=meta.chunks.map(c=>validateChunk(c,meta.bytes));
  // The native clearing enables 10/11 and skips the ordinary field layer 1.
  for(const c of chunks.filter(c=>c.actor===0&&c.material!==1)){const p=await this.part(c);if(this.dead)throw Error('Stage closed');this.ground.add(new T.Mesh(p.geometry,p.material));await new Promise(r=>setTimeout(r,0))}
  for(const id of [...STARTERS,FOE,400,401,402,403,410]){
   const rig=meta.rigs?.[String(id)],parts=await Promise.all(chunks.filter(c=>c.actor===id).map(c=>this.part(c,rig)));
   if(!parts.length)throw Error('Missing original rescue model '+id);
   let model;if(rig)model=new RigModel(rig,parts);else{const group=new T.Group();for(const p of parts)group.add(new T.Mesh(p.geometry,p.material));model={group}}
   model.front=Math.max(...parts.map(p=>p.geometry.boundingBox.max.z));model.height=Math.max(...parts.map(p=>p.geometry.boundingBox.max.y));model.group.visible=false;this.scene.add(model.group);this.models.set(id,model)
  }
  const birch=await this.field.getModel({kind:'human',key:'humans/64',scale:1.25}),group=new T.Group();
  for(const part of birch.parts)group.add(new T.Mesh(part.g,part.mat));group.visible=false;this.scene.add(group);this.models.set(8,{group});
  if(this.dead)throw Error('Stage closed');this.ready=true
 }
 layout(state,dt){
  const rect=this.canvas.hidden?this.canvas.parentElement.getBoundingClientRect():this.canvas.getBoundingClientRect(),w=Math.max(2,rect.width),h=Math.max(2,rect.height);
  // Field and rescue share one context; set the dimensions on each handoff.
  const size=this.renderer.getSize(new T.Vector2());if(size.x!==w||size.y!==h)this.renderer.setSize(w,h,false);
  const cam=rescueCamera(state.mode,w/h,state.performance,state.departure||0),prior=this.lastCamera;
  if(prior&&Math.abs(prior.aspect-w/h)<.24){const response=1-Math.pow(.68,dt);for(const key of ['eye','center'])cam[key]=cam[key].map((v,i)=>prior[key][i]+(v-prior[key][i])*response)}
  this.lastCamera={...cam,aspect:w/h};this.camera.aspect=w/h;this.camera.fov=cam.fov;this.camera.position.set(...cam.eye);this.camera.lookAt(...cam.center);this.camera.updateProjectionMatrix()
 }
 poseTrainer(s,elapsed,releaseFrame,departure){
  const cast=trainerThrow(this.meta.grip,s.starter,elapsed,releaseFrame,departure),trainer=this.models.get(410);
  trainer.group.visible=true;applyPose(trainer.group,cast.trainer);
  for(const mesh of trainer.group.children){const g=mesh.geometry,{nativeFrames,nativeNormals}=g.userData;if(!nativeFrames)continue;sampleNativePose(nativeFrames,cast.phase,g.attributes.position.array);sampleNativePose(nativeNormals,cast.phase,g.attributes.normal.array);g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;mesh.frustumCulled=false}
  if(cast.ball){const ball=this.models.get(401+s.starter);ball.group.visible=cast.ball.scale>.003;applyPose(ball.group,cast.ball)}
 }
 draw(s){
  if(!this.ready||s?.phase!=='rescue')return false;
  if(!s.performance&&!s.departing)s=this.performance.observe(s)||s;
  if(this.firstFrame===null||s.frame<this.firstFrame)this.firstFrame=s.frame;
  const elapsed=Math.max(0,s.frame-this.firstFrame),t=elapsed/60,dt=Math.min(12,Math.max(0,s.frame-(this.lastFrame??s.frame-1)));this.lastFrame=s.frame;this.layout(s,dt||1);
  for(const model of this.models.values())model.group.visible=false;
  if(s.mode<3){
   for(let i=0;i<3;i++){const desired=i===s.starter?1:0;this.weights[i]+=(desired-this.weights[i])*(1-Math.pow(.83,dt))}
   for(let pose of starterPoses(this.weights,elapsed*.065)){if(s.departing)pose=departurePose(pose,s.departure);const m=this.models.get(pose.species);m.group.visible=pose.scale>.003;applyPose(m.group,pose);m.idle(pose.species,t,1);m.flash(pose.flash)}
   for(let i=0;i<3;i++){const m=this.models.get(401+i);m.group.visible=true;applyPose(m.group,{x:10+(i-1)*1.61,z:16.33,y:.19-.44*smooth(s.departure||0,32,60),scale:1.18+.44*this.weights[i],tilt:-.39,yaw:0})}
   for(const [id,pose] of [[8,{x:9.04,z:13.55,scale:1.25,yaw:.41}],[400,{x:10.59,z:13.51,yaw:-.2}]]){const m=this.models.get(id);m.group.visible=true;applyPose(m.group,pose)}
   if(s.departing)this.poseTrainer(s,elapsed,0,s.departure);
  }else{
   const vis=s.performance||{release:1,releaseFrame:149},beat=vis.beat,hit=vis.hit,fronts=[this.models.get(s.ally.id)?.front??.6,this.models.get(s.foe.id)?.front??.6];
   for(const [side,mon] of [[1,s.ally],[-1,s.foe]]){
    const m=this.models.get(mon.id);if(!m)continue;const {pose,action}=stagedBattlePose(side,beat,hit,vis.release,fronts);
    const falling=beat?.knockout&&beat.side!==side||hit?.knockout&&hit.side!==side;
    if(mon.hp===0&&!falling||pose.scale<.003)continue;
    m.group.visible=true;applyPose(m.group,pose);m.idle(mon.id,t,side,action);m.flash(pose.flash)
   }
   if(vis.releaseFrame<149)this.poseTrainer(s,elapsed,vis.releaseFrame,0);
  }
  this.renderer.render(this.scene,this.camera);return true
 }
 anchors(s){
  if(s.mode<3)return null;const marks={};
  for(const [side,mon,key] of [[1,s.ally,"ally"],[-1,s.foe,"foe"]]){const m=this.models.get(mon.id),p=neutralPose(side),v=V(p.x,(m?.height??.8)+.18,p.z).project(this.camera);marks[key]={x:Math.max(12,Math.min(88,(v.x+1)*50)),y:Math.max(12,Math.min(58,(1-v.y)*50))}}
  if(Math.abs(marks.ally.x-marks.foe.x)<18&&Math.abs(marks.ally.y-marks.foe.y)<12){marks.ally.x=Math.max(12,marks.ally.x-9);marks.foe.x=Math.min(88,marks.foe.x+9)}return marks
 }
 exit(){this.firstFrame=null;this.lastFrame=null;this.lastCamera=null;this.performance.reset()}
 dispose(){this.dead=true;for(const part of this.parts.values())part.then(p=>p.geometry.dispose()).catch(()=>{});for(const m of this.models.values()){m.skeleton?.dispose();for(const mesh of m.meshes||[])mesh.material.dispose()}this.models.clear()}
}
