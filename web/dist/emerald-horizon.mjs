// Direct translation of Superdream Horizon.swift / Region.swift, native
// compact far and far/base meshes and the original 0.7s veil transition.
// Copyright 2026 Anshu Chimala/contributors; PolyForm Noncommercial 1.0.0.
import * as T from './vendor/three/three.module.min.js';
import {checkedAsset} from './emerald-assets.mjs';
import {validateChunk,decodeNativeChunk} from './emerald-mesh.mjs';
import {TOWN,ROUTE} from './emerald-regions.mjs';
export const HORIZON={west:27,east:27,north:50,south:18,border:[25,46],seconds:.7};
export function horizonName(id){return (id&255)+'.'+(id>>8)}
// Same nearest-first placement; a conflicting map never displaces the first.
export async function horizonLayout(id,near,maps){
 const own=await maps.size(id);if(!own)return near.slice();const placed=near.slice(),{west,east,north,south,border}=HORIZON;
 for(let i=0;i<placed.length;i++){const from=placed[i];for(const exit of await maps.links(from.id)){
  const x=from.x+exit.x,z=from.z+exit.z;if(placed.some(p=>p.id===exit.id))continue;const s=await maps.size(exit.id);if(!s||x>=own[0]+east+border[0]||x+s[0]<=-west-border[0]||z>=own[1]+south+border[1]||z+s[1]<=-north-border[1])continue;
  let free=true;for(const q of placed){const t=await maps.size(q.id);if(t&&!(x+s[0]<=q.x||q.x+t[0]<=x||z+s[1]<=q.z||q.z+t[1]<=z)){free=false;break}}
  if(free)placed.push({id:exit.id,x,z})
 }}return placed
}
export function horizonVeil(since,time,quiet=false){const t=(time-since)/HORIZON.seconds;return quiet||t>=1||t<0?0:Math.max(t,.001)}
export function regionChunkVisible(c,offset,planes){const [x,z]=[c.x+offset.x,c.z+offset.z],r=c.radius;return !planes.some(p=>p.normal.x*x+p.normal.z*z+p.constant+(Math.abs(p.normal.x)+Math.abs(p.normal.z))*r+Math.max(-p.normal.y,p.normal.y*(c.top+(c.y||0)))<0)}
export function normalizeHorizonMeta(meta,id,kind,entry){
 if(!meta||meta.id!==id||!Number.isInteger(meta.width)||!Number.isInteger(meta.height)||meta.width<1||meta.width>1024||meta.height<1||meta.height>1024||meta.bytes!==entry.bytes||!Array.isArray(meta.chunks)||!meta.chunks.length||meta.chunks.length>8192||kind==='far'&&meta.light!==true)throw Error('Invalid native Horizon metadata');
 const source=(kind==='base'?'far/base/':kind==='far'?'far/':'regions/')+horizonName(id)+'.bin';
 return {...meta,chunks:meta.chunks.map((c,i)=>{const{x,z,radius,yaw,scale,y=0}=c;if(![x,z,radius,yaw,scale,y,c.top].every(Number.isFinite)||radius<0||radius>1024||scale<=0||scale>100)throw Error('Invalid Horizon chunk placement');return {...validateChunk({...c,actor:0,poses:1,stride:c.start-c.vertex,left:x-radius,right:x+radius,near:z-radius,far:z+radius},meta.bytes),i,source,texture:c.tex?'t'+c.tex+'.png':null,region:true,y}})}
}
const label=(kind,id)=>(kind==='base'?'far/base/':kind==='far'?'far/':'regions/')+horizonName(id);
export class HorizonMaps{
 constructor(source,catalog){this.source=source;this.catalog=catalog;this.cache=new Map()}
 read(kind,id){
  if(kind==='full'&&id===TOWN)return Promise.resolve(null);const key=label(kind,id);if(this.cache.has(key))return this.cache.get(key);
  if(!this.catalog.entries[key+'.json'])return Promise.resolve(null);
  let pending=(async()=>{const raw=await checkedAsset(this.source,this.catalog,key+'.json'),m=JSON.parse(new TextDecoder().decode(raw));if(m.id!==id||!Number.isInteger(m.width)||!Number.isInteger(m.height)||m.width<1||m.height<1||m.width>1024||m.height>1024||!Array.isArray(m.links)||m.links.some(l=>!Number.isInteger(l.id)||!Number.isFinite(l.x)||!Number.isFinite(l.z)))throw Error('Invalid native Horizon topology '+key);return m})().catch(()=>null);this.cache.set(key,pending);return pending
 }
 async size(id){if(id===TOWN)return [20,20];const m=await this.read('full',id)||await this.read('far',id);return m?[m.width,m.height]:null}
 async links(id){if(id===TOWN){const route=await this.read('full',ROUTE);return route?[{id:ROUTE,x:0,z:-route.height}]:[]}return (await this.read('full',id))?.links||[]}
}
function geometry(c,bytes){const v=bytes.subarray(c.vertex,c.vertex+c.stride),ix=bytes.subarray(c.start,c.start+c.count*4),a=decodeNativeChunk(c,v,ix),g=new T.BufferGeometry();for(const [k,b,size]of [['position',a.positions,3],['normal',a.normals,3],['color',a.colors,3],['uv',a.uv,2],['tree',a.tree,1]])g.setAttribute(k,new T.BufferAttribute(b,size));g.setIndex(new T.BufferAttribute(a.indices,1));g.computeBoundingSphere();return g}
export class HorizonScene{
 constructor(renderer){this.owner=renderer;this.maps=new HorizonMaps(renderer.source,renderer.catalog);this.cache=new Map();this.active=[];this.extras=[];this.fades=[];this.id=null;this.epoch=0;this.since=null;this.error=null}
 async part(kind,id){const key=label(kind,id);if(this.cache.has(key))return this.cache.get(key);const entry=this.owner.catalog.entries[key+'.bin'];if(!entry)return null;const pending=(async()=>{const meta=await this.maps.read(kind,id);if(!meta)return null;const m=normalizeHorizonMeta(meta,id,kind,entry),bytes=await checkedAsset(this.owner.source,this.owner.catalog,key+'.bin'),root=new T.Group();root.visible=false;const pool=new Map(),part={meta:m,root,kind,id,veil:0,meshes:new Map(),pool};for(const c of m.chunks){if(this.owner.dead)break;const s=[c.vertex,c.start,c.count].join(':');let g=pool.get(s);if(!g){g=geometry(c,bytes);pool.set(s,g)}const parts=await this.owner.nativeMaterial(c,0),mesh=this.owner.setupNativeMesh(new T.Mesh(g,parts.material),parts,c,part);mesh.frustumCulled=false;mesh.position.set(c.x,c.y,c.z);mesh.rotation.y=c.yaw;mesh.scale.setScalar(c.scale);mesh.visible=false;root.add(mesh);part.meshes.set(c.i,mesh)}if(this.owner.dead){for(const g of pool.values())g.dispose();return null}this.owner.scene.add(root);return part})().catch(e=>{this.error=e.message;this.cache.delete(key);return null});this.cache.set(key,pending);return pending}
 // Keep exactly the installed neighbouring full meshes; unsupported connected
 // maps use their own authored light pack until their full field/water port exists.
 async select(state,current,placements,before,epoch){
  const token=++this.epoch,previous=this.id,old=this.active.slice();this.id=state.id;this.active=[];this.extras=[];this.fades=[];this.since=null;for(const p of old)p.root.visible=false;
  if(current.meta.indoor||!this.owner.catalog.entries[label('base',state.id)+'.bin'])return;
  const near=[{id:state.id,x:0,z:0},...current.meta.links.filter(l=>l.id!==state.id)],all=await horizonLayout(state.id,near,this.maps),full=new Set(placements.map(l=>l.id));
  const want=[...all.filter(l=>!full.has(l.id)).map(l=>({kind:'far',...l})),{kind:'base',id:state.id,x:0,z:0}],known=previous!==null&&all.some(l=>l.id===previous),quiet=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const built=await Promise.all(want.map(async l=>({...l,part:await this.part(l.kind,l.id)})));
  if(token!==this.epoch||epoch!==this.owner.epoch||this.owner.dead)return;
  for(const l of built){const p=l.part;if(!p)continue;p.root.position.set(l.x,0,l.z);p.root.visible=true;p.veil=0;this.active.push(p)}
  if(known&&!quiet){
   for(const l of placements){const m=this.owner.maps.get(l.id),p=old.find(q=>q.kind==='far'&&q.id===l.id);if(!m||!p||p.veil!==0)continue;p.root.position.set(l.x,0,l.z);p.root.visible=true;p.veil=.001;m.veil=-.001;this.active.push(p);this.fades.push({old:p,next:m,extra:false})}
   for(const l of built){const p=l.part,m=before.find(q=>q.id===l.id)?.map;if(l.kind!=='far'||!p||!m||full.has(l.id))continue;m.root.position.set(l.x,0,l.z);m.root.visible=true;m.veil=.001;p.veil=-.001;this.extras.push({id:l.id,x:l.x,z:l.z});this.fades.push({old:m,next:p,extra:true})}
  }
  this.owner.shadowDirty=true;this.trim(new Set(this.active.map(p=>label(p.kind,p.id))))
 }
 // Source complementary grain masks, not a cross-alpha blend.
 update(time){if(!this.fades.length)return;if(this.since===null)this.since=time;const t=horizonVeil(this.since,time,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);if(!t){for(const f of this.fades){f.old.root.visible=false;f.old.veil=0;f.next.veil=0;if(f.extra&&f.old.grove)f.old.grove.scene.root.visible=false}this.active=this.active.filter(p=>p.root.visible);this.extras=[];this.fades=[];this.owner.shadowDirty=true;return}
  for(const f of this.fades){f.old.veil=t;f.next.veil=-t}
 }
 pass(planes,casting){for(const p of this.active)for(const mesh of p.meshes.values()){const c=mesh.userData.chunk;mesh.visible=p.root.visible&&(!casting||![1,6,7,48,49].includes(c.material))&&regionChunkVisible(c,{x:p.root.position.x,z:p.root.position.z},planes)}}
 trim(keep){if(this.cache.size<=12)return;for(const [key,p]of this.cache){if(keep.has(key)||this.cache.size<=12)continue;this.cache.delete(key);p.then(x=>{if(x){this.owner.scene.remove(x.root);for(const g of x.pool.values())g.dispose()}})}}
 conceal(){this.epoch++;for(const p of this.active)p.root.visible=false;this.active=[];this.extras=[];this.fades=[]}
 dispose(){this.conceal();for(const p of this.cache.values())p.then(x=>{if(x){this.owner.scene.remove(x.root);for(const g of x.pool.values())g.dispose()}});this.cache.clear()}
}
