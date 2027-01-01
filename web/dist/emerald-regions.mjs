// Derived from Superdream Region.swift, Renderer.swift and HumanCatalog.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Original region metadata, chunk transforms, actor graphics and connected-map offsets;
// do not guess unknown costumes or load unverified maps.
import {validateChunk} from './emerald-mesh.mjs';
export const TOWN=0x0900,ROUTE=0x1000;
export const actorKey=(actor,mapId)=>actor.id===255?'player':String(actor.mapId??mapId)+':'+actor.id;
export const fieldName=(state,catalog)=>catalog?.areas?.[state?.id]?.name||'Classic scene';
export function supportedField(state,catalog){
 const a=catalog?.areas?.[state?.id];return !!(a&&state.phase==='field'&&state.width===a.width&&state.height===a.height&&[0,89].includes(state.player?.graphic))
}
export function normalizeMap(meta,spec,catalog){
 if(!meta||meta.bytes!==catalog.entries[spec.mesh].bytes||!Array.isArray(meta.chunks)||meta.chunks.length>8192||!meta.chunks.length)throw Error('Invalid native map metadata');
 const town=spec.id===TOWN;
 if(!town&&(meta.id!==spec.id||meta.width!==spec.width||meta.height!==spec.height||!!meta.indoor!==spec.indoor))throw Error('Map metadata disagrees with original region');
 const chunks=meta.chunks.map((c,i)=>{
  if(town)return {...validateChunk(c,meta.bytes),i,source:spec.mesh,texture:c.tex?'t'+c.tex+'.png':null,region:false};
  const {x,z,radius,yaw,scale,y=0}=c;
  if(![x,z,radius,yaw,scale,y].every(Number.isFinite)||radius<0||radius>1024||scale<=0||scale>100)throw Error('Invalid native region placement');
  const normalized={...c,actor:0,poses:1,stride:c.start-c.vertex,left:x-radius,right:x+radius,near:z-radius,far:z+radius,i,source:spec.mesh,texture:c.tex?'t'+c.tex+'.png':null,region:true,y};
  return validateChunk(normalized,meta.bytes);
 });
 const links=town?[{id:ROUTE,x:0,z:-catalog.areas[ROUTE].height}]:(meta.links||[]);
 if(!Array.isArray(links)||links.length>16||links.some(l=>!Number.isSafeInteger(l.id)||!Number.isFinite(l.x)||!Number.isFinite(l.z)))throw Error('Invalid region links');
 return {...meta,...spec,chunks,links,actors:meta.actors||{},graphics:meta.graphics||{},buildings:meta.buildings||[]};
}
export function planPlacements(map,catalog){
 return [{id:map.id,x:0,z:0},...map.links.filter(l=>Object.hasOwn(catalog.areas,l.id)&&l.id!==map.id)];
}
const smooth=(a,b,v)=>{const q=Math.max(0,Math.min(1,(v-a)/(b-a)));return q*q*(3-2*q)};
export function fieldCamera(x,z,aspect,map,{lead=0,liveRoom=false}={}){
 const lane=(cx,cz,w)=>(1-smooth(w,w+3.55,Math.abs(x-cx)))*(1-smooth(.25,4.8,Math.abs(z-cz)));
 let blocking=map.id===TOWN?Math.max(lane(4,4.45,2.45),lane(15,4.45,2.45),lane(6,12.45,3.5)):map.indoor?.57:0;
 if(map.id!==TOWN)for(const door of map.buildings||[])if(door.length>=2)blocking=Math.max(blocking,lane(door[0],door[1]-3.1,2.3));
 const tilt=.76+.326*blocking,fieldScale=Math.sqrt(Math.min(2.22,Math.max(.97,1.05/aspect))),scale=liveRoom?Math.min(fieldScale,1.15):fieldScale,radius=(map.indoor?11.9:13.6)*scale;
 let offset=Math.max(-.78,Math.min(.78,(map.width*.5-.5-x)*.11))*Math.min(1,aspect);
 if(map.links.some(l=>l.x<0&&l.z===0))offset*=smooth(0,5,x);
 if(map.links.some(l=>l.x>0&&l.z===0))offset*=smooth(0,5,map.width-1-x);
 let target=[x+lead+offset,.96,z-.64];if(liveRoom){const rear=1-smooth(2,Math.max(3,map.height-1),z);target=[target[0],.3,z+rear*(1+smooth(1,1.32,fieldScale))]}
 return {target,eye:[target[0],target[1]+radius*Math.sin(tilt),target[2]+radius*Math.cos(tilt)],fov:2*Math.atan(.38*scale)*180/Math.PI,scale};
}
const rival={100:0,101:1,105:89};
// LabProps.swift's exact tile triples and authored furniture offsets. Item
// props use live actors or clear hide-flag templates, never an invented pickup.
export function fieldActors(state,map){
 const cast=[state.player,...state.actors].map(a=>({...a}));const ids=new Set(map.propIDs||[]);
 if(map.id===0x0401){
  const t=state.tiles,layout=t?.length===169?(t[60]===0x3202&&t[61]===0x0631&&t[62]===0x0642?'lab-cartons':t[60]===0x0693&&t[61]===0x0694&&t[62]===0x0695?'lab-table':null):null;
  if(!layout)return [...cast,{id:1100,graphic:-1,px:9,pz:4,facing:1,unsupported:true}];
  cast.push({id:1100,graphic:-1,px:9,pz:4,facing:1,asset:'props/'+layout,lift:-.018});
  for(const a of cast)if(a.graphic===59&&ids.has(a.id)){
   if(layout==='lab-table'&&a.x===a.id+4&&a.z===4){a.asset='props/lab-ball';a.lift=.845}
   else if(state.props?.some(p=>p.id===a.id&&p.x===a.x&&p.z===a.z))a.asset='props/item';
  }
  return cast;
 }
 for(const p of state.props||[])if(ids.has(p.id)&&p.graphic===59&&!cast.some(a=>a.id===p.id&&(a.mapId??state.id)===state.id))cast.push({...p,px:p.x,pz:p.z,facing:1,asset:'props/item'});
 return cast;
}
export function actorAsset(actor,map,catalog){
 if(actor.unsupported)return null;
 if(actor.asset&&Object.hasOwn(catalog.entries,actor.asset+'/scene.json'))return {kind:'prop',key:actor.asset,scale:1};
 if(map.id!==0x0401&&actor.graphic===59&&map.propIDs?.includes(actor.id)&&Object.hasOwn(catalog.entries,'props/item/scene.json'))return {kind:'prop',key:'props/item',scale:1};
 const g=actor.graphic;let id=Object.hasOwn(catalog.entries,`humans/${g}/scene.json`)?g:rival[g];
 if(id!==undefined&&Object.hasOwn(catalog.entries,`humans/${id}/scene.json`))return {kind:'human',key:'humans/'+id,scale:.84};
 // Native town has authored local slots, including its delivery truck.
 let alias=map.id===TOWN?actor.id:map.actors[String(actor.id)];
 if(map.id===TOWN&&actor.id===255&&g!==0)return null;
 if(map.id!==TOWN&&map.graphics[String(actor.id)]!==g)return null;
 // The map's original alias is accepted only for ordinary animated humans or
 // truck figures represented in the mounted scene. Special rigs remain Classic.
 if(Number.isInteger(alias)&&[1,2,3,4,5,6,7,8,255].includes(alias)&&![95,96,97,98].includes(g))return {kind:'town',key:'town/'+alias,alias,scale:[5,6].includes(alias)?1:.84};
 return null;
}
