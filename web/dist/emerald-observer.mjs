import {readShoalDeposits} from './emerald-shoal-cave.mjs';
import {ICE_GYM,ICE_PILLAR,readIceGym,iceGymPlayer} from './emerald-ice-gym.mjs';
import {readAwakening} from './emerald-awakening.mjs';
import {readAirGates,AIR_GATE_MAP} from './emerald-air-gate.mjs';
import {readFieldScope} from './emerald-field-scope.mjs';
import {readSurfSignal} from './emerald-surf.mjs';
import {readDiveTransition} from './emerald-dive.mjs';
import {readMirage} from './emerald-mirage.mjs';
import {readMirageFloor,mirageFloorPlayer} from './emerald-mirage-floor.mjs';
import {springFloor,readFieldSpring,readSpringTrainers} from './emerald-spring.mjs';
import {readFieldCable,cableLoading} from './emerald-cable.mjs';
import {readWaterfallSpans} from './emerald-waterfall.mjs';
import {readAshField} from './emerald-ash-reader.mjs';
import {dojoRequired,readDojoLight} from './emerald-dojo-light.mjs';
// Derived from Superdream Emerald Sources/Region.c and Emerald.c.
// Copyright 2026 Anshu Chimala and contributing authors. PolyForm Noncommercial 1.0.0.
// Strict subset: ordinary live field layout/tiles and on-screen actor interpolation.
// Unsupported alternate layouts and transitional states remain Classic.
export const EMERALD_SHA1='f3ae088181bf583e55daf962a92bb46f4f1d07b7';
const MAP=0x02037318,OBJECT=0x02037350,SPRITES=0x02020630,PLAY=0x08085e5d;
const RAM=(r,a,n)=>a>=0x02000000&&a<=0x02040000-n&&r.valid(a,n);
const ROM=(r,a,n)=>a>=0x08000000&&a<0x09000000&&r.valid(a,n);
function mapHeader(r,id){
 const group=id&255;if(group>=34)return 0;
 const table=r.word(0x08486578+group*4),off=(id>>>8)*4;
 if(!ROM(r,table+off,4))return 0;
 const header=r.word(table+off);return ROM(r,header,8)?header:0;
}
// Native Region.c loadedAlternate/regionPresentationID for the authored
// Shoal tides, Seafloor lava and Sky Pillar intact-floor layouts.
export function alternatePresentation(r,id,save,header,layout){
 const index=({0x2e18:168,0x2f18:169,0x2418:326,0x4f18:433,0x5018:434,0x5118:435,0x5218:436,0x5418:437,0x5518:438})[id];
 if(!index||!header||!RAM(r,save,52)||save&3||r.half(save+4)!==id||r.half(save+0x32)!==index||layout!==r.word(0x08481dd4+(index-1)*4)||r.word(MAP+4)!==r.word(header+4))return id;
 return id===0x2e18?0x3218:id===0x2f18?0x3318:id+65536
}
function actualGraphic(r,save,g){
 if(g<240||g>255||save&3||!RAM(r,save,0x13dc))return g;
 const value=r.half(save+0x139c+2*(0x10+g-240));return value<239?value:g;
}
function actor(r,save,index){
 const o=OBJECT+index*36,id=r.byte(o+8),slot=r.byte(o+4);
 if(!(r.byte(o)&1)||slot>=64||r.byte(o+1)&32)return null;
 const s=SPRITES+68*slot;
 if(r.byte(s+62)&4){if(!(r.byte(o+1)&64)||id===255)return null}
 if(id===255&&!(r.byte(o+2)&1))return null;
 const x=r.signedHalf(o+16)-7,z=r.signedHalf(o+18)-7,dx=x+7-r.signedHalf(o+20),dz=z+7-r.signedHalf(o+22);
 let t=1;
 if(Math.abs(dx)+Math.abs(dz)===1)t=(((r.signedHalf(s+32)-8)*dx+r.signedHalf(s+34)*dz)&15)/16;
 const action=r.byte(o+28),raw=r.byte(o+5);
 if(raw===87&&action>=4&&action<=7&&Math.abs(dx)+Math.abs(dz)===1){const moved=r.signedHalf(s+56);if(moved>=0&&moved<=16)t=moved/16}
 const px=x-dx*(1-t),pz=z-dz*(1-t),graphic=actualGraphic(r,save,raw);
 if(action>=12&&action<=15){const frame=r.signedHalf(s+58);if(frame>=0&&frame<=32)t=frame/32}
 if([63,91,102,107].includes(graphic)&&((action>=66&&action<=69)||(action>=112&&action<=123))){const frame=r.signedHalf(s+58);if(frame>=0&&frame<=16)t=frame/16}
 return {id,index,mapId:(r.byte(o+9)<<8)|r.byte(o+10),x,z,px,pz,facing:r.byte(o+24)&15,action,progress:t,graphic};
}
// BerryPlant.c: read only the live berry callback, animation and watering task.
function berryMotion(r,mapId,plot){
 const m={stage:plot.stage,sparkle:0,pour:0,dx:0,dz:0};
 if(plot.stage<1||plot.stage>5)return m;
 const sprite=(o,i)=>{const slot=r.byte(o+4);if(slot>=64)return 0;const p=SPRITES+68*slot;return (r.byte(p+62)&1)&&r.half(p+46)===i?p:0};
 let tree=0,player=0,hero=0;
 for(let i=0;i<16;i++){const o=OBJECT+36*i;if(!(r.byte(o)&1))continue;const id=r.byte(o+8);
  if(id===255){hero=o;player=sprite(o,i)}
  else if(id===plot.id&&r.byte(o+9)===(mapId>>>8)&&r.byte(o+10)===(mapId&255)&&r.byte(o+6)===12&&r.half(o+16)===plot.x+7&&r.half(o+18)===plot.z+7)tree=sprite(o,i);
 }
 if(!tree||r.word(tree+28)!==0x0808fe2d)return m;
 const anim=r.byte(tree+42),phase=r.half(tree+48),tick=r.half(tree+50);
 if(anim>=5)return m;if([1,3,4].includes(phase))m.stage=anim+1;
 if([3,4].includes(phase)&&tick>=1&&tick<=64)m.sparkle=(phase-3)*64+tick;
 if(!player||m.sparkle||plot.stage===5||!plot.watered||r.half(0x020375f2)!==plot.id)return m;
 const dx=plot.x+7-r.half(hero+16),dz=plot.z+7-r.half(hero+18),face=r.byte(hero+24)&15;
 if(face<1||face>4||dx!==Number(face===4)-Number(face===3)||dz!==Number(face===1)-Number(face===2))return m;
 for(let i=0;i<16;i++){const t=0x03005e00+40*i;if(!r.byte(t+4)||r.word(t)!==0x080faf65)continue;const cycle=r.half(t+10),left=r.half(player+52);if(cycle<=10&&left<16){m.pour=cycle*16+16-left;m.dx=dx;m.dz=dz}break}
 return m;
}
// Ferry.swift serves / Region.c ferryPassenger: a hidden real rider is
// accepted only while locked, paired with the live launch event.
export const ferryServes=id=>id===0x0b00||((id&255)===0&&(id>>>8)>=19&&(id>>>8)<=24);
export function ferryPassenger(r,id,actors){
 if(!ferryServes(id)||!r.byte(0x03000f2c))return null;
 let graphic=-1,boat=false;
 for(let i=0;i<16;i++){
  const o=OBJECT+i*36;if(!(r.byte(o)&1)||r.byte(o+4)>=64)continue;
  const local=r.byte(o+8),g=r.byte(o+5),hidden=!!(r.byte(o+1)&32);
  if(local===255&&hidden&&(g===0||g===89))graphic=g;
  if([1,4,7].includes(local)&&!hidden&&g===88)boat=true;
 }
 const launch=actors.find(a=>a.graphic===88&&!a.distant);
 return boat&&graphic>=0&&launch?{...launch,id:255,graphic}:null;
}
// Native Region.c fieldCall and fieldObstacleRead: verify the shared
// summon task rather than treating unvalidated party-index args as species.
function fieldStrengthCall(r){
 for(let i=0;i<16;i++){const t=0x03005e00+i*40;if(r.byte(t+4)!==1)continue;
  const fn=r.word(t);if(fn===0x0813552d)return {phase:1,species:0};
  if(fn===0x08135579||fn===0x0813561d){const species=r.half(0x02038c08);if(!species||species>411||species>251&&species<277||species!==r.half(0x0203ccee))return null;return {phase:1,species}}
 }
 return null
}
// Native Region.c fieldObstacleRead: exact Cut/Rock Smash/Strength script and target.
export function readFieldBreak(r,id){
 if(!r||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb||!r.byte(0x03000f2c)||!Number.isInteger(id)||id<0)return null;
 const pc=r.word(0x03000e48),pair={0x082906ff:[82,1],0x0829071a:[82,2],0x082907ea:[86,1],0x08290805:[86,2],0x082908f7:[87,1]}[pc];
 if(!pair)return null;const [graphic,phase]=pair,call=graphic===87?fieldStrengthCall(r):null;if(graphic===87&&!call)return null;
 let avatar=0;for(let i=0;i<16;i++){const o=OBJECT+36*i;if((r.byte(o)&1)&&r.byte(o+8)===255){avatar=o;break}}
 if(!avatar||r.byte(avatar+28)!==57)return null;
 const face=r.byte(avatar+24)&15;if(face<1||face>4)return null;
 const x=r.half(avatar+16)+Number(face===4)-Number(face===3),z=r.half(avatar+18)+Number(face===1)-Number(face===2);
 for(let i=0;i<16;i++){
  const o=OBJECT+36*i;if(!(r.byte(o)&1)||r.byte(o+5)!==graphic||r.half(o+16)!==x||r.half(o+18)!==z)continue;
  const local=r.byte(o+8),move=r.byte(o+28);if(!local||local>64||phase===2&&move!==(graphic===82?91:90)&&move!==255)return null;
  if(graphic===87)return move===255?{graphic,phase,id:local,x:x-7,z:z-7,species:call.species}:null;
  let species=r.half(0x02038c08);if(species!==r.half(0x0203ccee)||species>411||species>251&&species<277)species=0;
  return {graphic,phase,id:local,x:x-7,z:z-7,species};
 }
 return null
}
export function observeEmerald(r,digest){
 if(!r||digest!==EMERALD_SHA1||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb)return null;
 const callback=r.word(0x030022c4),destinationGroup=r.byte(0x020322e4),destinationNumber=r.byte(0x020322e5),base={frame:r.frame,callback,phase:'classic',destination:destinationGroup<34?destinationGroup|(destinationNumber<<8):-1};
 const diveTransition=readDiveTransition(r);if(diveTransition)base.diveTransition=diveTransition;
 // Cable transit calls do not run the ordinary field callback. Validate the
 // loaded station against its authentic header before sampling the native task.
 const script=r.word(0x03000e48);
 if(script===0x0822ab65||script===0x0822ac99){
  const at=r.word(0x03005d8c);
  if(!(at&3)&&RAM(r,at,6)){const source=r.half(at+4),header=mapHeader(r,source),layout=r.word(MAP);
   if(header&&ROM(r,layout,24)&&layout===r.word(header)){const cable=readFieldCable(r,source);if(cable)base.cable=cable}
  }
 }
 if(cableLoading(r)){base.cableLoad=true;base.springLoad=true;base.iceGymLoad=true;}
 if(callback!==PLAY)return base;
 const save=r.word(0x03005d8c);if(save&3||!RAM(r,save,0x34))return base;
 const id=r.half(save+4),header=mapHeader(r,id),layout=r.word(MAP);
 const sceneId=alternatePresentation(r,id,save,header,layout);
 const labAlternate=id===0x0401&&layout===0x08480dac,route111Alternate=id===0x1a00&&layout===0x08470bd8;
 if(!header||!ROM(r,layout,24)||(!labAlternate&&r.word(MAP+4)!==r.word(header+4))||(!labAlternate&&!route111Alternate&&sceneId===id&&r.word(header)!==layout))return base;
 const dojo=dojoRequired(r,id)?readDojoLight(r,id):null;if(dojoRequired(r,id)&&!dojo)return base;
 const width=r.word(layout),height=r.word(layout+4),grid=(width+15)*(height+14);
 if(!width||!height||width>1024||height>1024||grid>10240||!RAM(r,0x02032318,grid*2))return base;
 const spring=springFloor(id)?readFieldSpring(r,id):null,springTrainers=springFloor(id)?readSpringTrainers(r,id):null;
 const airGates=id===AIR_GATE_MAP?readAirGates(r,id):null;if(id===AIR_GATE_MAP&&!airGates)return base;
 const locked=!!r.byte(0x03000f2c),mirage=readMirage(r,id,locked),mirageFloor=readMirageFloor(r,id,locked),iceGym=readIceGym(r,id,locked);if((id===ICE_GYM||id===ICE_PILLAR)&&!iceGym)return base;
 const playerIndex=r.byte(0x02037594);
 if(playerIndex>=16)return base;
 const actors=[];for(let i=0;i<16;i++){const a=actor(r,save,i);if(a&&a.id!==255)actors.push(a);}
 const avatar=actor(r,save,playerIndex),passenger=!avatar?ferryPassenger(r,id,actors):null,player=avatar??passenger??mirageFloorPlayer(mirageFloor,id,playerIndex)??iceGymPlayer(iceGym,id,playerIndex)??mirage?.anchor??(spring?{id:255,index:playerIndex,mapId:id,x:spring.x,z:spring.z,px:spring.x,pz:spring.z,facing:spring.face,graphic:spring.graphic,action:255,progress:1}:null);
 if(!player||player.id!==255||player.px< -7||player.pz< -7||player.px>width+7||player.pz>height+7)return base;
 const tiles=new Uint16Array(width*height);
 for(let z=0;z<height;z++)for(let x=0;x<width;x++)tiles[z*width+x]=r.half(0x02032318+2*((z+7)*(width+15)+x+7));
 // Original regionProps save templates, hide flags and berry growth records.
 const props=[],events=r.word(MAP+4),count=r.byte(events);
 if(ROM(r,events,4)&&count<=64&&RAM(r,save,0x1390))for(let i=0;i<count;i++){
   const object=save+0xc70+24*i,graphic=r.byte(object+1),id=r.byte(object),flag=r.half(object+20);
   if(![59,60,82,86].includes(graphic)||!id||id>64||flag>=0x900||(flag&&(r.byte(save+0x1270+(flag>>>3))&(1<<(flag%8)))))continue;
   const x=r.signedHalf(object+4),z=r.signedHalf(object+6);if(x<0||x>=width||z<0||z>=height)continue;
   const prop={id,graphic,x,z};
   if(graphic===60){const slot=r.half(object+14);if(slot>=128||!RAM(r,save,0x1a9c))continue;const tree=save+0x169c+slot*8;prop.berry=r.byte(tree);prop.stage=r.byte(tree+1)&127;prop.yieldCount=r.byte(tree+4);if(prop.stage>5||prop.berry>43)continue;prop.watered=prop.stage>=1&&prop.stage<=4&&!!(r.byte(tree+5)&(1<<(3+prop.stage)));prop.motion=berryMotion(r,r.half(save+4),prop);}
   props.push(prop);
 }
 return {...base,phase:'field',id:sceneId,liveId:id,group:id&255,number:id>>>8,layout,width,height,tiles,player:sceneId===id?player:{...player,mapId:sceneId},actors:sceneId===id?actors:actors.map(a=>a.mapId===id?{...a,mapId:sceneId}:a),props,shoalDeposits:readShoalDeposits(r,id),dojo,spring,springTrainers,mirage,mirageFloor,iceGym,airGates,scope:readFieldScope(r,actors,locked),surf:readSurfSignal(r,id),falls:readWaterfallSpans(r,id,layout,width,height),mirageTower:id===0x1a00&&!route111Alternate&&(tiles[58*width+19]&0x3ff)===0x3e4&&Math.abs(player.x-19)<13&&Math.abs(player.z-58)<15,awakening:readAwakening(r,id),obstacle:readFieldBreak(r,id),ash:readAshField(r,id),ferryAboard:!!passenger,locked:!!r.byte(0x03000f2c),camera:[r.signedHalf(save),r.signedHalf(save+2)]};
}
