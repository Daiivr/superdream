// Adapted from Superdream Encounter.swift, Renderer.swift, BattleStage.swift
// and the native rig files. Copyright 2026 Anshu Chimala and contributors;
// PolyForm Noncommercial 1.0.0. Uses externally installed original artwork.
// This first visual rescue pass covers the authored starter and battle stages,
// native bind skin, partial idle tracks and actual-health response.
import * as T from './vendor/three/three.module.min.js';
import {checkedAsset} from './emerald-assets.mjs';
import {validateChunk,decodeNativeChunk} from './emerald-mesh.mjs';
import {validateRig,decodeSkin,idleRig} from './emerald-skin.mjs';
import {STARTERS,FOE} from './emerald-rescue.mjs';
const SOURCE='rescue/scene.bin',LENS=2.58,V=(...p)=>new T.Vector3(...p),Q=(a)=>new T.Quaternion().setFromEuler(new T.Euler(...a,'YXZ'));
const smooth=(v,a,b)=>{let u=Math.min(1,Math.max(0,(v-a)/(b-a)));return u*u*(3-2*u)};
function applyPose(group,pose){group.position.set(pose.x,pose.y||0,pose.z);group.rotation.set(pose.tilt||0,pose.yaw||0,0,'YXZ');group.scale.setScalar(pose.scale??1)}
export function starterPoses(weights,t){
 return STARTERS.map((id,i)=>{const hop=Math.max(0,Math.sin(t*.57+i));return{species:id,x:10+(i-1)*1.61,z:14.7+.62*weights[i],y:weights[i]*hop**3*.09,yaw:(1-i)*.33+.12*Math.sin(t*.5),scale:.78+.46*weights[i]}});
}
export function rescueCamera(mode,aspect){
 let center,theta,slope,size;
 if(mode<3){center=[9.64,.76,15.08];theta=0;slope=.45;size=Math.max(1.77,3.18/aspect)}
 else{
  center=[10,.42,15.30];theta=-.17;slope=.46;size=Math.max(1.8,2.35/aspect);
  // Original neutral lane spread. Adjacent move-specific camera shots remain open.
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
  const meshes=parts.map(p=>{const m=new T.SkinnedMesh(p.geometry,p.material);m.frustumCulled=false;this.group.add(m);return m});this.group.updateMatrixWorld(true);
  this.skeleton=new T.Skeleton(this.bones);this.skeleton.calculateInverses();for(const mesh of meshes)mesh.bind(this.skeleton,new T.Matrix4());
 }
 idle(species,time,side){
  const m=idleRig(species,time,side),world=[];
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
  this.models=new Map();this.parts=new Map();this.weights=[0,1,0];this.ready=false;this.dead=false;this.firstFrame=null;this.lastHP=null;this.hit={ally:-1000,foe:-1000};this.lastDraw=0;
 }
 async part(c,rig=null){
  const key=[c.vertex,c.start,c.count,c.tex,c.skin??''].join(':');
  if(!this.parts.has(key))this.parts.set(key,(async()=>{
   const [v,i]=await Promise.all([this.source.read(SOURCE,c.vertex,c.vertex+c.stride),this.source.read(SOURCE,c.start,c.start+c.count*4)]);
   // Clip original clearing triangles outside the largest neutral view.
   // The native mesh itself remains authoritative; cropping saves GPU memory.
   const a=decodeNativeChunk(c,v,i,{step:this.software&&c.actor===0&&c.material===11?5:1,crop:c.actor===0?{left:-1,right:22,near:4,far:26}:null});
   const g=new T.BufferGeometry();for(const [name,values,n] of [['position',a.positions,3],['normal',a.normals,3],['color',a.colors,3],['uv',a.uv,2]])g.setAttribute(name,new T.BufferAttribute(values,n));g.setIndex(new T.BufferAttribute(a.indices,1));
   if(rig){
    if(!Number.isSafeInteger(c.skin)||c.skin<0||c.skin+c.stride/20*8>this.meta.bytes)throw Error('Invalid native model skin');
    const b=await this.source.read(SOURCE,c.skin,c.skin+c.stride/20*8),skin=decodeSkin(b,a.sourceIndices,c.stride/20,rig.length);
    g.setAttribute('skinIndex',new T.BufferAttribute(skin.indices,4));g.setAttribute('skinWeight',new T.BufferAttribute(skin.weights,4));
   }
   g.computeBoundingSphere();const material=await this.field.material({...c,texture:c.tex?'rescue/t'+c.tex+'.png':null});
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
  for(const id of [...STARTERS,FOE,400,401,402,403]){
   const rig=meta.rigs?.[String(id)],parts=await Promise.all(chunks.filter(c=>c.actor===id).map(c=>this.part(c,rig)));
   if(!parts.length)throw Error('Missing original rescue model '+id);
   let model;if(rig)model=new RigModel(rig,parts);else{const group=new T.Group();for(const p of parts)group.add(new T.Mesh(p.geometry,p.material));model={group}}
   model.group.visible=false;this.scene.add(model.group);this.models.set(id,model)
  }
  const birch=await this.field.getModel({kind:'human',key:'humans/64',scale:1.25}),group=new T.Group();
  for(const part of birch.parts)group.add(new T.Mesh(part.g,part.mat));group.visible=false;this.scene.add(group);this.models.set(8,{group});
  if(this.dead)throw Error('Stage closed');this.ready=true
 }
 layout(mode){
  const rect=this.canvas.hidden?this.canvas.parentElement.getBoundingClientRect():this.canvas.getBoundingClientRect(),w=Math.max(2,rect.width),h=Math.max(2,rect.height);
  // Field and rescue share one context; set the dimensions on each handoff.
  const size=this.renderer.getSize(new T.Vector2());if(size.x!==w||size.y!==h)this.renderer.setSize(w,h,false);
  const cam=rescueCamera(mode,w/h);this.camera.aspect=w/h;this.camera.fov=cam.fov;this.camera.position.set(...cam.eye);this.camera.lookAt(...cam.center);this.camera.updateProjectionMatrix()
 }
 draw(s){
  if(!this.ready||s?.phase!=='rescue')return false;
  this.layout(s.mode);if(this.firstFrame===null||s.frame<this.firstFrame)this.firstFrame=s.frame;
  const elapsed=Math.max(0,s.frame-this.firstFrame),t=elapsed/60,dt=Math.max(1,Math.min(12,s.frame-(this.lastFrame??s.frame-1)));this.lastFrame=s.frame;
  for(const model of this.models.values())model.group.visible=false;
  if(s.mode<3){
   this.lastHP=null;for(let i=0;i<3;i++){const desired=i===s.starter?1:0;this.weights[i]+=(desired-this.weights[i])*(1-Math.pow(.83,dt))}
   for(const pose of starterPoses(this.weights,elapsed*.065)){const m=this.models.get(pose.species);m.group.visible=true;applyPose(m.group,pose);m.idle(pose.species,t,1)}
   for(let i=0;i<3;i++){const m=this.models.get(401+i);m.group.visible=true;applyPose(m.group,{x:10+(i-1)*1.61,z:16.33,y:.19,scale:1.18+.44*this.weights[i],tilt:-.39,yaw:0})}
   for(const [id,pose] of [[8,{x:9.04,z:13.55,scale:1.25,yaw:.41}],[400,{x:10.59,z:13.51,yaw:-.2}]]){const m=this.models.get(id);m.group.visible=true;applyPose(m.group,pose)}
  }else{
   if(this.lastHP){if(s.ally.hp<this.lastHP.ally)this.hit.ally=s.frame;if(s.foe.hp<this.lastHP.foe)this.hit.foe=s.frame}
   this.lastHP={ally:s.ally.hp,foe:s.foe.hp};
   for(const [side,mon,key] of [[1,s.ally,'ally'],[-1,s.foe,'foe']]){
    let m=this.models.get(mon.id);if(!m)continue;
    const since=s.frame-this.hit[key],pulse=since>=0&&since<32?1-smooth(since,6,32):0;
    if(mon.hp<=0&&since>=32)continue;m.group.visible=true;
    const yaw=side===1?2.215:-.927;
    // Authored lane, spread to the original neutral standing marks.
    const shift=(2.05-1.3)*side,flinch=pulse*.11;
    applyPose(m.group,{x:10-side*1.04-.8*shift,z:15+side*.78+.6*shift,y:pulse*.035,yaw,tilt:mon.hp===0?-.45*Math.min(1,since/32):-flinch,scale:1});
    m.idle(mon.id,t,side)
   }
  }
  this.renderer.render(this.scene,this.camera);return true
 }
 exit(){this.firstFrame=null;this.lastFrame=null;this.lastHP=null;this.hit={ally:-1000,foe:-1000}}
 dispose(){this.dead=true;for(const part of this.parts.values())part.then(p=>p.geometry.dispose()).catch(()=>{});for(const m of this.models.values())m.skeleton?.dispose();this.models.clear()}
}
