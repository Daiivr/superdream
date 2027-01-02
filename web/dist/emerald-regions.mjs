import {arrivalSupported} from './emerald-flight-arrival.mjs';
import {AIR_GATE_MAP,validAirGates} from './emerald-air-gate.mjs';
import {ledgeRelief} from './emerald-ledge-relief.mjs';
import {surfSupported} from './emerald-surf.mjs';
import {CABLE_SKYWAY,cableAssetsReady,cablePlatform,cableStation} from './emerald-cable.mjs';
import {ASH_MAP} from './emerald-ash-reader.mjs';
// Derived from Superdream Region.swift, Renderer.swift and HumanCatalog.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Original region metadata, chunk transforms, actor graphics and connected-map offsets;
// do not guess unknown costumes or load unverified maps.
import {ferryServes} from './emerald-observer.mjs';
import {cyclingGraphic} from './emerald-cycling.mjs';
import {validateChunk} from './emerald-mesh.mjs';
export const TOWN=0x0900,ROUTE=0x1000;
export const actorKey=(actor,mapId)=>actor.id===255?'player':String(actor.mapId??mapId)+':'+actor.id;
export const fieldName=(state,catalog)=>catalog?.areas?.[state?.id]?.name||'Classic scene';
export function supportedField(state,catalog){
 const a=catalog?.areas?.[state?.id];if(a?.renderOnly)return !!(state.id===CABLE_SKYWAY&&state.renderOnly&&state.phase==='field'&&state.cable?.phase===2&&state.cableFlight&&cableAssetsReady(catalog));return !!(a&&(!!a.underwater===(state.surf?.phase===5))&&state.phase==='field'&&(!state.mirageTower||state.mirage?.height>0)&&(!a.requiresMirageFloor||!!state.mirageFloor)&&(!a.requiresIceGym||!!state.iceGym)&&(state.id!==ASH_MAP||!!state.ash)&&(state.id!==AIR_GATE_MAP||validAirGates(state.airGates))&&state.width===a.width&&state.height===a.height&&(!a.requiresDojo||state.dojo?.map===state.id)&&(state.surf?surfSupported(state.surf,state.player,catalog):([0,89].includes(state.player?.graphic)||!!state.arrival&&[2,3,92,93].includes(state.player?.graphic)&&arrivalSupported(state.arrival,catalog)||cyclingGraphic(state.player?.graphic)&&bikeAvailable(state.player.graphic,catalog)||!!state.obstacle&&[3,93].includes(state.player?.graphic)&&Object.hasOwn(catalog.entries,'humans/'+state.player.graphic+'/scene.json')))&&(!state.obstacle||!state.obstacle.species||Object.hasOwn(catalog.entries,'dex/'+state.obstacle.species+'/scene.json')))
}
export function normalizeMap(meta,spec,catalog){
 if(!meta||meta.bytes!==catalog.entries[spec.mesh].bytes||!Array.isArray(meta.chunks)||meta.chunks.length>8192||!meta.chunks.length)throw Error('Invalid native map metadata');
 const town=spec.id===TOWN;
 if(!town&&(meta.id!==spec.id||meta.width!==spec.width||meta.height!==spec.height||!!meta.indoor!==spec.indoor))throw Error('Map metadata disagrees with original region');
 const chunks=meta.chunks.map((c,i)=>{
  if(town)return {...validateChunk(c,meta.bytes),i,source:spec.mesh,texture:c.tex?'t'+c.tex+'.png':null,region:false};
  const {x,z,radius,yaw,scale,y=0}=c;
  if(![x,z,radius,yaw,scale,y].every(Number.isFinite)||radius<0||radius>1024||scale<=0||scale>100)throw Error('Invalid native region placement');
  const ashTag=spec.id===ASH_MAP&&c.material>=1130&&c.material<=1134?c.material:0;
  const normalized={...c,ashTag,material:ashTag===1130?6:ashTag?0:c.material,actor:0,poses:1,stride:c.start-c.vertex,left:x-radius,right:x+radius,near:z-radius,far:z+radius,i,source:spec.mesh,texture:c.tex?'t'+c.tex+'.png':null,region:true,y};
  return validateChunk(normalized,meta.bytes);
 });
 const links=town?[{id:ROUTE,x:0,z:-catalog.areas[ROUTE].height}]:(meta.links||[]);
 if(!Array.isArray(links)||links.length>16||links.some(l=>!Number.isSafeInteger(l.id)||!Number.isFinite(l.x)||!Number.isFinite(l.z)))throw Error('Invalid region links');
 return {...meta,...spec,chunks,links,ledge:ledgeRelief(meta.relief,spec.width,spec.height),actors:meta.actors||{},graphics:meta.graphics||{},buildings:meta.buildings||[]};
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
 if(ferryServes(map.id))offset*=smooth(0,6,Math.min(x,z,map.width-1-x,map.height-1-z));
 let target=[x+lead+offset,.96,z-.64];if(liveRoom){const rear=1-smooth(2,Math.max(3,map.height-1),z);target=[target[0],.3,z+rear*(1+smooth(1,1.32,fieldScale))]}
 return {target,eye:[target[0],target[1]+radius*Math.sin(tilt),target[2]+radius*Math.cos(tilt)],fov:2*Math.atan(.38*scale)*180/Math.PI,scale};
}
const rival={100:0,101:1,102:63,105:89,106:90,107:91};
const bikeAvailable=(g,c)=>[g,rival[g]].some(i=>i!==undefined&&Object.hasOwn(c.entries,"humans/"+i+"/scene.json")&&Object.hasOwn(c.entries,"humans/"+i+"/scene.bin"));
// LabProps.swift's exact tile triples and authored furniture offsets. Item
// props use live actors or clear hide-flag templates, never an invented pickup.
export function fieldActors(state,map){
 if(state.renderOnly)return state.cableFlight?.actors||[];
 let cast=[state.player,...state.actors].map(a=>{
  // Native PropCatalog liveBerths: the harbor hull shares the actual event.
  if(map.fieldModels&&a.id>=1&&a.id<=64&&a.graphic===140){const sea=map.berths?.[String(a.id)];if(map.graphics?.[String(a.id)]!==140||![1,-1].includes(sea))return {...a,unsupported:true};return {...a,asset:'props/liner',pz:a.pz+.5*sea,yaw:sea>0?0:Math.PI,scale:1}}

  if(map.fieldModels&&a.graphic===199&&a.id>=1&&a.id<=64)return {...a,asset:'props/fossil',scale:1,yaw:0};
  // PropCatalog.swift: Strength boulders preserve actual live fractional
  // coordinates and fixed orientation; do not reconstruct save-template tiles.
  if(a.id!==255&&a.graphic===87&&(a.mapId??state.id)===state.id){
   const heave=Math.sin(Math.PI*Math.max(Math.abs(a.px-Math.round(a.px)),Math.abs(a.pz-Math.round(a.pz))));
   return {...a,asset:'props/boulder',lift:.021*heave,tilt:.052*heave,yaw:(a.id%8)*.7853982,scale:1,phase:0,weight:0}
  }
  return {...a}
 });const ids=new Set(map.propIDs||[]);
 // PropCatalog.swift: zero-alias smash rocks use their live save templates.
 for(const [local,alias] of Object.entries(map.actors||{}))if(alias===0&&map.graphics?.[local]===86&&+local>=1&&+local<=64)ids.add(+local);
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
 // PropCatalog.swift removes the original live sprite and replaces it with
 // the matching save-template mesh, not a generic actor or a stale berry.
 const props=(state.props||[]).filter(p=>ids.has(p.id));
 cast=cast.filter(a=>a.id===255||((a.mapId??state.id)===state.id?!ids.has(a.id):![59,60,61,62,82,86].includes(a.graphic)));
 const pose=(p,id,asset,x=p.x,z=p.z,lift=0,yaw=0,scale=1)=>({...p,id,mapId:state.id,px:x,pz:z,facing:1,progress:1,action:0,asset:'props/'+asset,lift,yaw,scale});
 for(const p of props){
  if(p.graphic===59||p.graphic===82||p.graphic===86){cast.push(pose(p,p.id,{59:'item',82:'sapling',86:'smash'}[p.graphic]));continue}
  if(p.graphic!==60)continue;
  const m=p.motion||{stage:p.stage},wet=p.watered&&p.stage===m.stage,stage=m.stage;
  cast.push(pose(p,p.id,'plot-'+stage+(wet?'-wet':'')));
  if(stage===5&&p.stage===5&&p.berry>0)for(const [i,v] of (map.berryBranches||[]).slice(0,p.yieldCount).entries())cast.push(pose(p,2000+p.id*16+i,'fruit-'+p.berry,p.x+v[0],p.z+v[2],v[1],v[3]));
  if(m.pour||m.sparkle)for(let i=0;i<8;i++){
   const slot=-16*p.id-i,angle=i*2.4;
   if(m.pour){const t=((m.pour-1+2*i)%16)/16,forward=.88*t-.64,side=.38*t*Math.sin(angle);cast.push(pose(p,slot,'fruit-22',p.x+m.dx*forward-m.dz*side,p.z+m.dz*forward+m.dx*side,.84+.51*t-1.25*t*t,angle,.26))}
   else{const t=((m.sparkle+5*i)%32+.5)/32,reach=stage>=4?.62:.36;cast.push(pose(p,slot,'fruit-5',p.x+Math.cos(angle)*(reach+.14*t),p.z+Math.sin(angle)*(reach+.14*t),reach*(.48+1.8*t),angle,.4*Math.sin(Math.PI*t)))}
  }
 }
 return cableStation(map.id)?cablePlatform(cast,map.id):cast;
}
export function actorAsset(actor,map,catalog){
 if(actor.unsupported)return null;
 // Sky Pillar living Rayquaza requires Awakening.swift and FieldLegend.swift
 // stage/rig rather than a generic static costume; keep Classic until ported.
 if((map.id&65535)===0x5518&&[207,41].includes(actor.graphic)&&!actor.legend)return null;
 if((map.id&65535)===0x2418&&[197,205].includes(actor.graphic)&&!actor.legend)return null;
 if(actor.asset&&Object.hasOwn(catalog.entries,actor.asset+'/scene.json'))return {kind:'prop',key:actor.asset,scale:actor.scale??1};
 if(actor.graphic>=240)return null; // unresolved cartridge graphics variables are not costumes
 if(map.id!==0x0401&&actor.graphic===59&&map.propIDs?.includes(actor.id)&&Object.hasOwn(catalog.entries,'props/item/scene.json'))return {kind:'prop',key:'props/item',scale:1};
 const g=actor.graphic;
 // HumanCatalog.fieldModel, SpeciesAppearance.Pack.pairScale and FieldScale.person.
 // Only exact verified catalog bounds and mounted geometry may be used.
 const species=catalog.fieldSpecies?.[g];if(species&&((g===203&&(map.id===5&&actor.id===4||map.id===0x080e&&actor.id===3&&map.graphics?.[String(actor.id)]===203))||(g===210&&(map.id===4109&&actor.id===6||map.id===0x080f&&actor.id===3)&&map.graphics?.[String(actor.id)]===210)||(g===220&&(map.id===7424&&actor.id===13||map.id===3096&&map.graphics?.[String(actor.id)]===g)))&&!Object.hasOwn(catalog.entries,'humans/'+g+'/scene.json')){const b=species.bounds,key='dex/'+species.species;if(!Array.isArray(b)||b.length!==2||b.some(v=>v.length!==3||!v.every(Number.isFinite))||!catalog.entries[key+'/scene.json']||!catalog.entries[key+'/scene.bin'])return null;const d=Math.max(b[1][0]-b[0][0],b[1][2]-b[0][2]);return {kind:'prop',key,scale:.84*(g<200&&g!==187&&g!==188?.38:.7)*Math.min(1,1.63/Math.max(.1,d),1.56/Math.max(.1,b[1][1]))}}
 let id=Object.hasOwn(catalog.entries,`humans/${g}/scene.json`)?g:rival[g];
 // HumanCatalog.uniforms: only the original live regional object may use its authored uniform alias.
 if(id===undefined&&actor.id>=1&&actor.id<=64&&map.graphics?.[String(actor.id)]===g)id={28:24,115:46,227:58}[g];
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
