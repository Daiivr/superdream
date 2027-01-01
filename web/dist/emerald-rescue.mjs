// Ported from Superdream Emerald.c, BattleReader.c and Encounter.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Read-only recognition of the exact initial BPEE rescue. All battle outcomes,
// menus, party choices and damage remain entirely owned by the real cartridge.
import {EMERALD_SHA1} from './emerald-observer.mjs';
export const STARTERS=[277,280,283],FOE=288;
const transitCallbacks=new Set([0x080b1159,0x080b11a9,0x08036761,0x08036fad]);
const PICKER=0x081341e1,BATTLE=0x08038421,READY=0x0813425d;
const selectionTasks=new Set([READY,0x08134641,0x08134669,0x08134341,0x08134391,0x081344ad,0x081341fd]);
const glyphs={0:' ',0x1b:'É',0x2d:'&',0x2e:'+',0x35:'=',0x36:';',0x51:'¿',0x52:'¡',0x53:'PK',0x54:'MN',0x5b:'%',0x5c:'(',0x5d:')',0xab:'!',0xac:'?',0xad:'.',0xae:'-',0xaf:'·',0xb0:'…',0xb1:'“',0xb2:'”',0xb3:'‘',0xb4:'’',0xb5:'♂',0xb6:'♀',0xb8:',',0xb9:'×',0xba:'/',0xf0:':',0xfe:'\n'};
export function gbaLabel(r,address,length){let out='';for(let i=0;i<length;i++){const c=r.byte(address+i);if(c===255)break;
 if(c>=0xbb&&c<=0xd4)out+=String.fromCharCode(65+c-0xbb);
 else if(c>=0xd5&&c<=0xee)out+=String.fromCharCode(97+c-0xd5);
 else if(c>=0xa1&&c<=0xaa)out+=String.fromCharCode(48+c-0xa1);
 else if(Object.hasOwn(glyphs,c))out+=glyphs[c];else return '';
 }return out.trim()}
function caption(r){let out='';for(let i=0;i<110;i++){let c=r.byte(0x02022e2c+i);if(c===255||c===251)break;if(c===252){i+=2;continue}if(c>=187&&c<=212)c=c-187+65;else if(c>=213&&c<=238)c=c-213+97;else if(c>=161&&c<=170)c=c-161+48;else{const p={0:32,254:32,250:32,171:33,172:63,173:46,180:39,184:44,174:45};if(!Object.hasOwn(p,c))continue;c=p[c]}out+=String.fromCharCode(c)}return out.trim()}
const speciesName=(r,id)=>id>=1&&id<=411&&!(id>251&&id<277)?gbaLabel(r,0x083185c8+11*id,11):'';
function move(r,id,pp,ups){if(id<1||id>354)return null;const name=gbaLabel(r,0x0831977c+13*id,13),base=r.byte(0x0831c898+12*id+4),maxPP=base+Math.floor(base*(ups&3)/5);if(!name||!maxPP||pp>maxPP)return null;return{id,name,pp,maxPP}}
function combatant(r,a){
 const id=r.half(a),level=r.byte(a+42),hp=r.half(a+40),maxHP=r.half(a+44),name=speciesName(r,id);
 if(!name||level<1||level>100||maxHP<1||maxHP>714||hp>maxHP)return null;
 // BattleMon offsets from the exact upstream rescue combatant and BattleReader.
 const moves=[];for(let i=0;i<4;i++){const moveID=r.half(a+12+2*i),pp=r.byte(a+36+i),ups=(r.byte(a+59)>>(2*i))&3;if(!moveID){if(pp!==0)return null;continue}const item=move(r,moveID,pp,ups);if(!item)return null;moves.push(item)}
 if(!moves.length)return null;return{id,name,level,hp,maxHP,moves}
}
export function observeRescue(r,digest){
 if(!r||digest!==EMERALD_SHA1||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb)return null;
 const cb=r.word(0x030022c4),task=r.word(0x03005e00),starter=r.byte(0x03005e08);
 if(cb===PICKER&&starter<3&&(selectionTasks.has(task)||task===0x08134401)){
  const mode=task===0x08134401?2:1,choices=STARTERS.map(id=>({id,name:speciesName(r,id)}));
  if(choices.some(a=>!a.name))return null;
  const cursor=mode===1?starter:r.byte(0x0203cd92);if(cursor<0||cursor>=(mode===1?3:2))return null;
  return{phase:'rescue',mode,frame:r.frame,starter,cursor,ready:task===READY,choices,selected:choices[starter],caption:''};
 }
 if(transitCallbacks.has(cb))return {phase:"rescue-transition",frame:r.frame};
 if(cb!==BATTLE||r.word(0x02022fec)!==0x14||r.half(0x020240dc)!==FOE||!STARTERS.includes(r.half(0x02024084)))return null;
 const ally=combatant(r,0x02024084),foe=combatant(r,0x020240dc);if(!ally||!foe)return null;
 const ctrl=r.word(0x03005d60),mode=ctrl===0x08057589?4:ctrl===0x08057bfd?5:3;
 const cursor=mode===4?r.byte(0x020244ac):mode===5?r.byte(0x020244b0):-1;if(mode===4&&cursor>3||mode===5&&cursor>=ally.moves.length)return null;
 return {phase:'rescue',mode,frame:r.frame,starter:STARTERS.indexOf(ally.id),cursor,ready:true,ally,foe,caption:caption(r)};
}
export function rescueOptions(s){
 if(s?.departing)return [];
 switch(s?.mode){
 case 1:return s.choices.map(x=>({label:x.name,target:s.choices.indexOf(x)}));
 case 2:return [{label:'Yes',target:0},{label:'No',target:1}];
 case 4:return ['Fight','Bag','Pokémon','Run'].map((label,target)=>({label,target}));
 case 5:return s.ally.moves.map((x,target)=>({label:x.name,detail:x.pp+' / '+x.maxPP+' PP',target}));
 case 3:return s.general&&s.choices?[{label:'Yes',target:0},{label:'No',target:1}]:[{label:'Continue',target:-1}];
 default:return[];
 }
}
// Send a directional/A/B key mask only when the actual ROM cursor requires it.
export function choiceKey(s,target){
 if(!s||s.phase!=='rescue'||s.departing)return 0;
 if(target===-2)return 2;
 if(s.mode===1&&!s.ready)return 0;
 if(target===-1)return s.mode===3?1:0;
 const max=s.mode===1?2:s.mode===2||s.general&&s.choices?1:s.mode===4?3:s.mode===5?s.ally.moves.length-1:-1;
 if(!Number.isInteger(target)||target<0||target>max||!Number.isInteger(s.cursor)||s.cursor<0||s.cursor>max)return 0;
 if(target===s.cursor)return 1;
 if(s.mode===2||s.general&&s.choices)return target>s.cursor?128:64;
 if(s.general&&s.mode===5&&s.ally.moves.length===3&&s.cursor===1&&target===2)return 32;
 if([4,5].includes(s.mode)&&Math.floor(target/2)!==Math.floor(s.cursor/2))return target>s.cursor?128:64;
 return target>s.cursor?16:32;
}
// Native cursor-directed intent: no direct memory writes. Enforce a neutral
// sample between taps and wait for cursor/phase changes before repeating.
export class RescueChoice{
 constructor(){this.clear()}
 clear(){this.intent=null;this.cooldown=0;this.sent=null}
 request(state,target,tick){if(!state||state.phase!=='rescue'||state.departing)return;this.intent={mode:state.mode,target,expires:tick+(state.mode===1?90:32)};this.sent=null;this.cooldown=0}
 step(state,tick,manual=0){
  if(manual){this.clear();return manual}
  if(!this.intent||!state||state.departing||state.mode!==this.intent.mode||tick>=this.intent.expires){this.clear();return 0}
  if(this.cooldown){this.cooldown--;return 0}
  if(state.general&&[4,5].includes(state.mode)&&state.neutral===false)return 0;
  if(state.mode===1&&!state.ready&&this.sent?.key===1){this.clear();return 0}
  const key=choiceKey(state,this.intent.target);if(!key)return 0;
  if(this.sent&&this.sent.cursor===state.cursor&&tick-this.sent.tick<6)return 0;
  this.cooldown=2;this.sent={cursor:state.cursor,tick,key};
  if((key===1&&state.mode!==1)||key===2)this.intent=null;
  return key;
 }
}
