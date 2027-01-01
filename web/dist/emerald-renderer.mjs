// Portions adapted from Superdream Emerald Renderer.swift and EmeraldProfile.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
import * as T from './vendor/three/three.module.min.js';
import {validateChunk,decodeNativeChunk} from './emerald-mesh.mjs';
import {checkedAsset} from './emerald-assets.mjs';
// Native Littleroot scene prototype. Real artwork, real player positions; remaining
// Meadow shader passes, advanced actor variants, menus, other maps and battles
// deliberately fall back to the cartridge display.
const TOWN=0x0900;
const smooth=(a,b,v)=>{const q=Math.max(0,Math.min(1,(v-a)/(b-a)));return q*q*(3-2*q)};
export function townCamera(x,z,aspect){
 const lane=(cx,cz,w)=>(1-smooth(w,w+3.55,Math.abs(x-cx)))*(1-smooth(.25,4.8,Math.abs(z-cz)));
 const blocking=Math.max(lane(4,4.45,2.45),lane(15,4.45,2.45),lane(6,12.45,3.5));
 const tilt=.76+.326*blocking,scale=Math.sqrt(Math.min(2.22,Math.max(.97,1.05/aspect))),radius=13.6*scale;
 const offset=Math.max(-.78,Math.min(.78,(9.5-x)*.11))*Math.min(1,aspect),target=[x+offset,.96,z-.64];
 return {target,eye:[target[0],target[1]+radius*Math.sin(tilt),target[2]+radius*Math.cos(tilt)],fov:2*Math.atan(.38*scale)*180/Math.PI};
}
const angle=face=>face===2?Math.PI:face===3?-Math.PI/2:face===4?Math.PI/2:0;
export class EmeraldRenderer{
 constructor(canvas,source,catalog){
  this.source=source;this.catalog=catalog;this.canvas=canvas;this.dead=false;
  this.renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
  const gl=this.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info'),gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'';
  this.software=/software|swiftshader|llvmpipe/i.test(gpu);
  this.renderer.setPixelRatio(this.software?.65:Math.min(1.25,devicePixelRatio||1));this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.scene=new T.Scene();this.scene.background=new T.Color(0x99c7b2);
  this.scene.add(new T.HemisphereLight(0xfff0c4,0x7094a1,1.5));const sun=new T.DirectionalLight(0xffedbb,2.0);sun.position.set(32.4,20,8.6);this.scene.add(sun);
  this.camera=new T.PerspectiveCamera(42,1,.1,250);this.frustum=new T.Frustum();this.matrix=new T.Matrix4();
  this.groups=new Map();this.textures=new Map();this.materials=new Map();this.spans=new Map();this.pending=new Set();this.meshes=new Map();this.people=new Map();this.chunks=[];this.active=false;this.busy=false;this.last=0;
 }
 async init(){
  const raw=await checkedAsset(this.source,this.catalog,'scene.json'),meta=JSON.parse(new TextDecoder().decode(raw));
  if(meta.bytes!==this.catalog.entries['scene.bin'].bytes||meta.textures<1||meta.textures>64||meta.chunks.length>4096)throw Error('Unexpected native scene');
  this.chunks=meta.chunks.map((c,i)=>({...validateChunk(c,meta.bytes),i}));
 }
 supports(s){return s?.phase==='field'&&s.id===TOWN&&s.width===20&&s.height===20&&s.player?.graphic===0}
 async texture(slot){
  if(!slot)return null;
  if(!this.textures.has(slot))this.textures.set(slot,(async()=>{const b=await checkedAsset(this.source,this.catalog,'t'+slot+'.png');
   const url=URL.createObjectURL(new Blob([b],{type:'image/png'}));try{
    const t=await new T.TextureLoader().loadAsync(url);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=2;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;return t;
   }finally{URL.revokeObjectURL(url)}
  })());
  return this.textures.get(slot);
 }
 async material(c){
  const key=c.material+':'+c.tex;
  if(!this.materials.has(key))this.materials.set(key,(async()=>{
   let map=await this.texture(c.tex);
   return new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide,alphaTest:c.tex&&c.actor===0?.35:0});
  })());
  return this.materials.get(key);
 }
 async load(c){
  const animate=c.actor!==0&&c.poses>1&&!this.software,key=c.vertex+':'+c.stride*(animate?c.poses:1);
  let span=this.spans.get(key);
  if(!span){span=this.source.read('scene.bin',c.vertex,c.vertex+c.stride*(animate?c.poses:1));this.spans.set(key,span)}
  const [vertices,indices,material]=await Promise.all([span,this.source.read('scene.bin',c.start,c.start+c.count*4),this.material(c)]);
  if(this.dead)return;
  // A reduced-density fallback affects only foliage/grass in software WebGL.
  // Standard hardware preserves every native triangle.
  const step=this.software&&c.actor===0?([3,5,6,7].includes(c.material)?5:c.material===2?2:1):1;
  const a=decodeNativeChunk(c,vertices,indices,{step,animate});
  let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a.positions,3));g.setAttribute('normal',new T.BufferAttribute(a.normals,3));g.setAttribute('color',new T.BufferAttribute(a.colors,3));g.setAttribute('uv',new T.BufferAttribute(a.uv,2));g.setIndex(new T.BufferAttribute(a.indices,1));
  if(a.poses.length)g.morphAttributes.position=a.poses.map(p=>new T.BufferAttribute(p,3));
  g.computeBoundingSphere();const mesh=new T.Mesh(g,material);mesh.visible=false;this.scene.add(mesh);this.meshes.set(c.i,mesh);
  if(c.actor!==0)this.people.set(c.actor,{mesh,c,phase:0,px:0,pz:0,yaw:0,placed:false});
 }
 layout(s){
  const r=this.canvas.hidden?this.canvas.parentElement.getBoundingClientRect():this.canvas.getBoundingClientRect(),w=Math.max(2,r.width),h=Math.max(2,r.height),aspect=w/h;
  if(this.w!==w||this.h!==h){this.w=w;this.h=h;this.renderer.setSize(w,h,false)}
  // Adapt the native perspective camera without any map scaling.
  const cam=townCamera(s.player.px,s.player.pz,aspect);this.camera.aspect=aspect;this.camera.fov=cam.fov;this.camera.position.set(...cam.eye);this.camera.lookAt(...cam.target);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse));
 }
 visible(c,s){
  if(c.actor!==0)return c.actor===255||s.actors.some(a=>a.id===c.actor);
  // Native mesh has bounded chunks; pad the view to prefetch geometry just beyond it.
  const x=s.player.px,z=s.player.pz,rad=this.software?10:14;
  if(c.right<x-rad||c.left>x+rad||c.far<z-rad||c.near>z+rad)return false;
  return this.frustum.intersectsBox(new T.Box3(new T.Vector3(c.left-2,-2,c.near-2),new T.Vector3(c.right+2,Math.max(2,c.top+2),c.far+2)));
 }
 async populate(s){
  this.layout(s);
  const wanted=this.chunks.filter(c=>this.visible(c,s)&&!this.meshes.has(c.i)&&!this.pending.has(c.i));
  // Load actor/nearby terrain first; avoid saturating range requests and CPU.
  wanted.sort((a,b)=>(a.actor?0:1)-(b.actor?0:1)||Math.hypot((a.left+a.right)/2-s.player.px,(a.near+a.far)/2-s.player.pz)-Math.hypot((b.left+b.right)/2-s.player.px,(b.near+b.far)/2-s.player.pz));
  if(!wanted.length)return;
  for(const c of wanted)this.pending.add(c.i);
  try{for(let i=0;i<wanted.length&&!this.dead;i+=3){await Promise.all(wanted.slice(i,i+3).map(c=>this.load(c)));await new Promise(r=>setTimeout(r,0));}}
  finally{for(const c of wanted)this.pending.delete(c.i);this.spans.clear()}
 }
 async prepare(s){if(!this.supports(s))throw Error('Littleroot field not active');await this.populate(s);this.active=this.meshes.size>0&&this.people.has(255)}
 draw(s){
  if(!this.supports(s)||!this.active)return false;this.layout(s);
  for(const c of this.chunks){const m=this.meshes.get(c.i);if(m&&c.actor===0)m.visible=this.visible(c,s)}
  const cast=[s.player,...s.actors];
  for(const [id,p] of this.people){
   const a=cast.find(a=>id===a.id);p.mesh.visible=!!a;if(!a)continue;
   const dx=a.px-p.px,dz=a.pz-p.pz,r=Math.hypot(dx,dz),moving=p.placed&&r>.0001&&r<.8;
   const yaw=moving?Math.atan2(dx,dz):angle(a.facing);
   p.yaw=p.placed?p.yaw+Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw))*.48:yaw;
   if(moving)p.phase+=r*4.38/.84;
   p.mesh.position.set(a.px,.012,a.pz);p.mesh.rotation.y=id===5||id===6?0:p.yaw;p.mesh.scale.setScalar(id===5||id===6?1:.84);
   if(p.mesh.morphTargetInfluences){const weights=p.mesh.morphTargetInfluences;weights.fill(0);if(moving&&weights.length){const frame=(p.phase/(Math.PI*2)%1)*weights.length,k=Math.floor(frame);weights[k]=1-(frame-k);weights[(k+1)%weights.length]=frame-k}}
   p.px=a.px;p.pz=a.pz;p.placed=true;
  }
  this.renderer.render(this.scene,this.camera);
  if(!this.busy&&performance.now()-this.last>700){this.last=performance.now();this.busy=true;this.populate(s).catch(e=>{this.error=e;this.active=false}).finally(()=>this.busy=false)}
  return true;
 }
 dispose(){this.dead=true;for(const m of this.meshes.values())m.geometry.dispose();for(const m of this.materials.values())m.then(m=>m.dispose()).catch(()=>{});for(const t of this.textures.values())t.then(t=>t.dispose()).catch(()=>{});this.spans.clear();this.renderer.dispose()}
}
