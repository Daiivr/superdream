// Portions adapted from Superdream Emerald Renderer.swift, Region.swift and EmeraldProfile.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
import * as T from './vendor/three/three.module.min.js';
import {validateChunk,decodeNativeChunk} from './emerald-mesh.mjs';
import {checkedAsset} from './emerald-assets.mjs';
import {TOWN,normalizeMap,planPlacements,fieldCamera,supportedField,actorAsset,fieldActors,actorKey} from './emerald-regions.mjs';
const angle=face=>face===2?Math.PI:face===3?-Math.PI/2:face===4?Math.PI/2:0;
const nextTick=()=>new Promise(r=>setTimeout(r,0));
// Retain the original native pose/camera interface while streaming current
// region chunks and only the linked regions that intersect the visible view.
export class EmeraldRenderer {
 constructor(canvas,source,catalog){
  this.source=source;this.catalog=catalog;this.canvas=canvas;this.dead=false;
  this.renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
  const gl=this.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info'),gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'';
  this.software=/software|swiftshader|llvmpipe/i.test(gpu);
  this.renderer.setPixelRatio(this.software?.60:Math.min(1.25,devicePixelRatio||1));this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.scene=new T.Scene();this.scene.background=new T.Color(0x99c7b2);
  this.scene.add(new T.HemisphereLight(0xfff0c4,0x7094a1,1.5));const sun=new T.DirectionalLight(0xffedbb,2.0);sun.position.set(32.4,20,8.6);this.scene.add(sun);
  this.camera=new T.PerspectiveCamera(42,1,.1,250);
  this.frustum=new T.Frustum();this.matrix=new T.Matrix4();
  this.maps=new Map();this.mapRequests=new Map();this.placements=[];this.textures=new Map();this.materials=new Map();this.models=new Map();this.people=new Map();this.spans=new Map();this.pending=new Set();
  this.currentId=null;this.current=null;this.active=false;this.busy=false;this.last=0;this.epoch=0;this.clock=0;this.error=null;this.blockedActors='';
 }
 // Metadata is small; actual artwork is mounted only when a region is visited.
 async init(){await this.getMap(TOWN)}
 supports(s){return supportedField(s,this.catalog)}
 get meshes(){return new Map(Array.from(this.maps).flatMap(([id,m])=>Array.from(m.meshes,([i,mesh])=>[`${id}:${i}`,mesh])))}
 async getMap(id){
  if(this.maps.has(id))return this.maps.get(id);if(!this.catalog.areas[id])throw Error('Map not ported');
  if(!this.mapRequests.has(id))this.mapRequests.set(id,(async()=>{
   const spec=this.catalog.areas[id],raw=await checkedAsset(this.source,this.catalog,spec.metadata);
   const meta=normalizeMap(JSON.parse(new TextDecoder().decode(raw)),spec,this.catalog);
   if(this.dead)throw Error('Graphics session was closed');
   const root=new T.Group();root.visible=false;this.scene.add(root);
   const m={meta,root,meshes:new Map(),geometries:new Map(),stamp:++this.clock};this.maps.set(id,m);return m;
  })().finally(()=>this.mapRequests.delete(id)));
  return this.mapRequests.get(id);
 }
 async texture(name){
  if(!name)return null;
  if(!this.textures.has(name))this.textures.set(name,(async()=>{
   const b=await checkedAsset(this.source,this.catalog,name),url=URL.createObjectURL(new Blob([b],{type:'image/png'}));try{
    const t=await new T.TextureLoader().loadAsync(url);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=2;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;return t;
   }finally{URL.revokeObjectURL(url)}
  })().catch(e=>{this.textures.delete(name);throw e}));
  return this.textures.get(name);
 }
 async material(c){
  const key=c.material+':'+(c.texture||'none');
  if(!this.materials.has(key))this.materials.set(key,(async()=>new T.MeshLambertMaterial({vertexColors:true,map:await this.texture(c.texture),side:T.DoubleSide,alphaTest:c.texture&&c.actor===0?.35:0}))().catch(e=>{this.materials.delete(key);throw e}));
  return this.materials.get(key);
 }
 async geometry(c,pool,animate=false){
  const step=this.software&&c.actor===0?([3,5,6,7].includes(c.material)?5:c.material===2?2:1):1;
  const key=[c.source,c.vertex,c.start,c.count,c.stride,c.poses,step,animate].join(':');
  if(!pool.has(key))pool.set(key,(async()=>{
   const end=c.vertex+c.stride*(animate?c.poses:1),spanKey=[c.source,c.vertex,end].join(':');let span=this.spans.get(spanKey);
   if(!span){span=this.source.read(c.source,c.vertex,end);this.spans.set(spanKey,span)}
   const [vertices,indexBytes]=await Promise.all([span,this.source.read(c.source,c.start,c.start+c.count*4)]);
   const a=decodeNativeChunk(c,vertices,indexBytes,{step,animate});
   if(this.dead)throw Error('Graphics session closed');
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a.positions,3));g.setAttribute('normal',new T.BufferAttribute(a.normals,3));g.setAttribute('color',new T.BufferAttribute(a.colors,3));g.setAttribute('uv',new T.BufferAttribute(a.uv,2));g.setIndex(new T.BufferAttribute(a.indices,1));if(a.poses.length)g.morphAttributes.position=a.poses.map(p=>new T.BufferAttribute(p,3));g.computeBoundingSphere();return g;
  })().catch(e=>{pool.delete(key);throw e}));
  return pool.get(key);
 }
 async loadTerrain(m,c){
  const [g,material]=await Promise.all([this.geometry(c,m.geometries),this.material(c)]);
  if(this.dead||m.disposed)return;
  const mesh=new T.Mesh(g,material);mesh.visible=false;
  if(c.region){mesh.position.set(c.x,c.y+.012,c.z);mesh.rotation.y=c.yaw;mesh.scale.setScalar(c.scale)}
  m.root.add(mesh);m.meshes.set(c.i,mesh);
 }
 async getModel(desc){
  if(this.models.has(desc.key)){const model=await this.models.get(desc.key);model.last=++this.clock;return model}
  this.models.set(desc.key,(async()=>{
   let chunks;
   if(desc.kind==='town'){
    const town=await this.getMap(TOWN);chunks=town.meta.chunks.filter(c=>c.actor===desc.alias);
   }else{
    const file=desc.key+'/scene.json',mesh=desc.key+'/scene.bin',raw=await checkedAsset(this.source,this.catalog,file),meta=JSON.parse(new TextDecoder().decode(raw));
    if(meta.bytes!==this.catalog.entries[mesh].bytes||!meta.chunks?.length||meta.chunks.length>64)throw Error('Invalid native actor model');
    chunks=meta.chunks.map(c=>({...validateChunk(c,meta.bytes),source:mesh,texture:c.tex?desc.key+'/t'+c.tex+'.png':null}));
   }
   if(!chunks.length)throw Error('Missing native actor artwork');
   const pool=new Map(),parts=await Promise.all(chunks.map(async c=>({g:await this.geometry(c,pool,c.poses>1&&!this.software),mat:await this.material(c),chunk:c})));
   return {parts,pool,last:++this.clock};
  })().catch(e=>{this.models.delete(desc.key);throw e}));
  return this.models.get(desc.key);
 }
 descriptor(a,map){
  const d=actorAsset(a,map,this.catalog);
  if(!d)return null;
  // Earlier local artwork installs have only the native town archive.
  if(d.kind==='human'&&this.source.has&&!this.source.has(d.key+'/scene.json')&&map.id===TOWN&&a.graphic!==89)return {kind:'town',key:'town/'+a.id,alias:a.id,scale:[5,6].includes(a.id)?1:.84};
  return d;
 }
 async ensureActors(s,map,epoch){
  const cast=fieldActors(s,map);
  for(const a of cast){
   const d=this.descriptor(a,map);if(!d)throw Error('Original actor model not yet supported');
   const key=actorKey(a,map.id),old=this.people.get(key);if(old?.key===d.key)continue;
   let model;try{model=await this.getModel(d)}catch(e){
    if(map.id!==TOWN||d.kind!=='human'||a.graphic===89||a.id===255&&a.graphic!==0)throw e;
    const exact={0:255,6:1,17:2,9:3,215:4}[a.graphic];
    if(exact!==a.id)throw e;const fallback={kind:'town',key:'town/'+a.id,alias:a.id,scale:.84};model=await this.getModel(fallback);
   }
   if(this.dead||epoch!==this.epoch)return;
   if(old)this.scene.remove(old.group);
   const group=new T.Group(),parts=model.parts.map(part=>{const mesh=new T.Mesh(part.g,part.mat);group.add(mesh);return mesh});group.visible=false;this.scene.add(group);
   this.people.set(key,{key:d.key,group,parts,phase:0,yaw:0,px:0,pz:0,placed:false,scale:d.scale});
  }
  for(const [id,a] of this.people)if(!cast.some(c=>actorKey(c,map.id)===id)){this.scene.remove(a.group);this.people.delete(id)}
 }
 actorReady(s){return !!this.current&&fieldActors(s,this.current.meta).every(a=>{const d=this.descriptor(a,this.current.meta);return d&&this.people.get(actorKey(a,this.current.meta.id))?.key===d.key})}
 layout(s){
  const bounds=this.canvas.hidden?this.canvas.parentElement.getBoundingClientRect():this.canvas.getBoundingClientRect(),w=Math.max(2,bounds.width),h=Math.max(2,bounds.height),aspect=w/h;
  if(this.w!==w||this.h!==h){this.w=w;this.h=h;this.renderer.setSize(w,h,false)}
  const cam=fieldCamera(s.player.px,s.player.pz,aspect,this.current.meta);this.camera.aspect=aspect;this.camera.fov=cam.fov;this.camera.position.set(...cam.eye);this.camera.lookAt(...cam.target);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
  this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse))
 }
 visible(c,s,l){
  if(c.actor!==0)return false;
  const x=s.player.px,z=s.player.pz,rad=this.software?10:14;
  if(c.right+l.x<x-rad||c.left+l.x>x+rad||c.far+l.z<z-rad||c.near+l.z>z+rad)return false;
  return this.frustum.intersectsBox(new T.Box3(new T.Vector3(c.left+l.x-1.4,-2,c.near+l.z-1.4),new T.Vector3(c.right+l.x+1.4,Math.max(2,c.top+(c.y||0)+2),c.far+l.z+1.4)))
 }
 async populate(s,epoch,{currentOnly=false}={}){
  if(this.dead||epoch!==this.epoch)return;this.layout(s);
  let wanted=[];
  for(const l of this.placements){
   if(currentOnly&&l.id!==this.currentId)continue;
   const m=this.maps.get(l.id);if(!m)continue;
   for(const c of m.meta.chunks){let key=m.meta.id+':'+c.i;if(this.visible(c,s,l)&&!m.meshes.has(c.i)&&!this.pending.has(key))wanted.push({m,c,key,l})}
  }
  wanted.sort((a,b)=>(a.l.id===s.id?0:1)-(b.l.id===s.id?0:1)||Math.hypot((a.c.left+a.c.right)/2+a.l.x-s.player.px,(a.c.near+a.c.far)/2+a.l.z-s.player.pz)-Math.hypot((b.c.left+b.c.right)/2+b.l.x-s.player.px,(b.c.near+b.c.far)/2+b.l.z-s.player.pz));
  for(const w of wanted)this.pending.add(w.key);
  try{for(let i=0;i<wanted.length&&!this.dead&&epoch===this.epoch;i+=4){const batch=wanted.slice(i,i+4);await Promise.all(batch.map(w=>this.loadTerrain(w.m,w.c)));await nextTick()}}
  finally{for(const w of wanted)this.pending.delete(w.key);if(epoch===this.epoch)this.spans.clear()}
 }
 trim(){
  const retain=new Set(this.placements.map(l=>l.id));const old=[...this.maps.entries()].filter(([id])=>!retain.has(id)).sort((a,b)=>a[1].stamp-b[1].stamp);
  while(this.maps.size>4&&old.length){const [id,m]=old.shift();m.disposed=true;this.scene.remove(m.root);for(const g of m.geometries.values())g.then(g=>g.dispose()).catch(()=>{});this.maps.delete(id)}
 }
 async prepare(s){
  if(!this.supports(s))throw Error('Map is not supported');
  const epoch=++this.epoch;this.active=false;this.error=null;this.busy=false;this.blockedActors='';
  for(const a of this.people.values())this.scene.remove(a.group);this.people.clear();
  const current=await this.getMap(s.id);if(epoch!==this.epoch||this.dead)return false;
  this.currentId=s.id;this.current=current;this.placements=planPlacements(current.meta,this.catalog);this.scene.background.set(current.meta.indoor?0x171525:0x99c7b2);
  for(const m of this.maps.values())m.root.visible=false;current.root.position.set(0,0,0);current.root.visible=true;current.stamp=++this.clock;
  // Current map models and visible terrain must arrive before enabling 3D.
  await Promise.all([this.populate(s,epoch,{currentOnly:true}),this.ensureActors(s,current.meta,epoch)]);
  if(epoch!==this.epoch||this.dead)return false;this.active=current.meshes.size>0&&this.actorReady(s);this.trim();
  // Adjacent native maps are asynchronous. Failure leaves the current map
  // playable and Classic fallback remains available at an unsupported exit.
  const adjacent=this.placements.filter(l=>l.id!==s.id);
  this.busy=true;Promise.allSettled(adjacent.map(async l=>{
   const m=await this.getMap(l.id);if(this.dead||epoch!==this.epoch)return;m.root.position.set(l.x,0,l.z);m.root.visible=true;m.stamp=++this.clock;
  })).then(()=>{if(epoch!==this.epoch||this.dead)return;return this.populate(s,epoch).catch(()=>{})}).finally(()=>{if(epoch===this.epoch){this.busy=false;this.trim()}});
  return this.active;
 }
 draw(s){
  if(!this.supports(s)||!this.active||s.id!==this.currentId)return false;
  const epoch=this.epoch;
  if(!this.actorReady(s)){
   const signature=fieldActors(s,this.current.meta).map(a=>actorKey(a,this.currentId)+':'+a.graphic+':'+(a.asset||'')).join(',');
   if(!this.busy&&this.blockedActors!==signature){this.busy=true;this.ensureActors(s,this.current.meta,epoch).catch(e=>{this.error=e;this.blockedActors=signature}).finally(()=>{if(epoch===this.epoch)this.busy=false})}
   return false;
  }
  this.layout(s);
  for(const l of this.placements){let m=this.maps.get(l.id);if(!m)continue;for(const c of m.meta.chunks){let mesh=m.meshes.get(c.i);if(mesh)mesh.visible=this.visible(c,s,l)}}
  const cast=fieldActors(s,this.current.meta);
  for(const [id,p] of this.people){
   const a=cast.find(a=>actorKey(a,this.currentId)===id);p.group.visible=!!a;if(!a)continue;
   const dx=a.px-p.px,dz=a.pz-p.pz,r=Math.hypot(dx,dz),moving=p.placed&&r>.0001&&r<.8;
   const yaw=moving?Math.atan2(dx,dz):angle(a.facing);
   p.yaw=p.placed?p.yaw+Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw))*.48:yaw;if(moving)p.phase+=r*4.38/.84;
   p.group.position.set(a.px,.012+(a.lift||0),a.pz);p.group.rotation.y=p.key.startsWith("props/")?0:p.key==='town/5'||p.key==='town/6'?0:p.yaw;p.group.scale.setScalar(p.scale);
   for(const mesh of p.parts)if(mesh.morphTargetInfluences){const weights=mesh.morphTargetInfluences;weights.fill(0);if(moving&&weights.length){const frame=(p.phase/(Math.PI*2)%1)*weights.length,k=Math.floor(frame);weights[k]=1-(frame-k);weights[(k+1)%weights.length]=frame-k}}
   p.px=a.px;p.pz=a.pz;p.placed=true
  }
  this.renderer.render(this.scene,this.camera);
  if(!this.busy&&performance.now()-this.last>800){this.last=performance.now();this.busy=true;this.populate(s,epoch).catch(e=>{this.error=e}).finally(()=>{if(epoch===this.epoch)this.busy=false})}
  return true;
 }
 dispose(){
  this.dead=true;this.epoch++;
  for(const m of this.maps.values())for(const g of m.geometries.values())g.then(x=>x.dispose()).catch(()=>{});
  for(const model of this.models.values())model.then(m=>{for(const g of m.pool.values())g.then(g=>g.dispose()).catch(()=>{})}).catch(()=>{});
  for(const m of this.materials.values())m.then(m=>m.dispose()).catch(()=>{});
  for(const t of this.textures.values())t.then(t=>t.dispose()).catch(()=>{});
  this.spans.clear();this.renderer.dispose()
 }
}
