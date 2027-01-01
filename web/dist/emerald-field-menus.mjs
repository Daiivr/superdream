// Ported from the original Superdream Emerald Start.c, StartMenu.swift,
// Bag.c, BagText.h, BagIcon.h, BagMenu.swift, Party.c, PartyName.h,
// PartyRoster.h and PartyMenu.swift. Copyright 2026 Anshu Chimala and
// contributors; PolyForm Noncommercial 1.0.0. No game memory writes.
import {EMERALD_SHA1} from './emerald-observer.mjs';
export const START_ACTIONS=['Pokédex','Pokémon','Bag','PokéNav','Trainer','Save','Option','Exit'];
export const POCKETS=['Items','Poké Balls','TMs & HMs','Berries','Key Items'];
const bagActions=['Use','Toss','Register','Give','Cancel','Use','Check','Walk','Deselect','Check Tag'];
const RAM=(p,n=1)=>Number.isInteger(p)&&p>=0x02000000&&p<=0x02040000-n;
const ROM=(p,n=1)=>p>=0x08000000&&p<=0x09000000-n;
const TASK=0x03005e00,CALLBACK=0x030022c4,BAG=0x0203ce54,POCKET=0x02039dd8,ITEM=0x085839a0,PARTY=0x0203cec4;
const chars={0:' ',0xfe:' ',0x77:' ',0x1b:'é',0x2d:'&',0x2e:'+',0x35:'=',0x36:';',0x53:'PK',0x54:'MN',0x5b:'%',0x5c:'(',0x5d:')',0xab:'!',0xac:'?',0xad:'.',0xae:'-',0xb0:'…',0xb1:'“',0xb2:'”',0xb3:'‘',0xb4:'’',0xb5:'♂',0xb6:'♀',0xb8:',',0xba:'/',0xf0:':'};
export function menuText(r,p,max,{trainer=false}={}){
 if(!r.valid(p,max))return null;let out='';
 for(let i=0;i<max;i++){const b=r.byte(p+i);if(b===255)return out.trim()||null;
  if(b>=187&&b<=212)out+=String.fromCharCode(65+b-187);else if(b>=213&&b<=238)out+=String.fromCharCode(97+b-213);else if(b>=161&&b<=170)out+=String.fromCharCode(48+b-161);
  else if(Object.hasOwn(chars,b))out+=chars[b];else if(b===0xf9&&i+1<max&&r.byte(p+i+1)===8){out+='№';i++}else if(b===0xfc&&i+2<max&&r.byte(p+i+1)===0x11){out+=' ';i+=2}
  else if(b===0x55&&i+4<max&&[1,2,3,4].every(j=>r.byte(p+i+j)===0x55+j)){out+='POKéBLOCK';i+=4}else return null;
 }return trainer?out.trim()||null:null
}
export function observeStart(r){
 if(r.word(CALLBACK)!==0x08085e5d||!r.byte(0x03000f2c))return null;
 let task=0;
 for(let i=0;i<16;i++){const p=TASK+i*40;if(!r.byte(p+4))continue;const fn=r.word(p);
  if(fn===0x080af661&&r.word(0x0600f828)===0xe2140000&&r.word(0x0600f838)===0xe216e215){task=fn;break}
  if(fn===0x0809f9b5||fn===0x0809fa35){task=fn===0x0809fa35&&!r.byte(p+8)?0x0809f9b5:fn;break}
 }
 if(task!==0x0809fa35&&task!==0x080af661)return null;
 const count=r.byte(0x0203760f),cursor=r.byte(0x0203760e);
 if(count<5||count>8||cursor>=count||r.byte(0x0203cd92)!==cursor||r.byte(0x0203cd94)!==count-1)return null;
 const rows=Array.from({length:count},(_,i)=>r.byte(0x02037610+i));
 // Specialized routes and link play remain Classic.
 if(rows.some((v,i)=>v>7||(i&&v<=rows[i-1]))||rows.at(-1)!==7)return null;
 const namePtr=r.word(0x03005d90),trainer=RAM(namePtr,7)?menuText(r,namePtr,7,{trainer:true}):null;
 const cb=r.word(0x03005df4);if(!trainer||![0x0809fac5,0x0809fbb5,0x0809fbf1,0x0809fc25,0x0809fc8d,0x0809fd21,0x0809fd65].includes(cb))return null;
 return{kind:'start',frame:r.frame,cursor,rows:rows.map(id=>({id,name:id===4?trainer:START_ACTIONS[id]})),ready:task===0x0809fa35&&cb===0x0809fac5,neutral:!r.half(0x030022ec)}
}
// Native live OBJ tile readback (not downloaded artwork).
export function iconPixels(r,sprite,size=2){
 if(sprite<0x02020630||sprite>0x02020630+68*63||r.half(sprite+2)>>>14!==size)return null;
 const attrs=r.half(sprite+4),across=1<<size,tile=attrs&1023,width=across*8;
 if(tile+across*across>1024)return null;
 const palette=new Uint32Array(16);for(let i=1;i<16;i++){const p=r.half(0x02037914+32*(attrs>>>12)+i*2);palette[i]=(0xff000000|Math.floor((p&31)*255/31)|Math.floor(((p>>>5)&31)*255/31)<<8|Math.floor(((p>>>10)&31)*255/31)<<16)>>>0}
 const pixels=new Uint8Array(width*width*4);for(let block=0;block<across*across;block++)for(let y=0;y<8;y++){let bits=r.word(0x06010000+32*(tile+block)+y*4),dest=(Math.floor(block/across)*8+y)*width+(block%across)*8;for(let x=0;x<8;x++){const p=palette[(bits>>>(x*4))&15],i=(dest+x)*4;pixels[i]=p&255;pixels[i+1]=(p>>>8)&255;pixels[i+2]=(p>>>16)&255;pixels[i+3]=p>>>24}}
 return{width,pixels}
}
function bagSlot(r,pocket,index){
 const slot=POCKET+pocket*8,base=r.word(slot),limit=r.byte(slot+4),id=r.half(base+4*index),player=r.word(0x03005d90);
 if(index<0||index>=limit||!RAM(base,4*limit)||id<1||id>=377||r.half(ITEM+id*44+14)!==id||r.byte(ITEM+id*44+26)!==pocket+1||!RAM(player,0xae))return null;
 let quantity=r.half(base+4*index+2)^r.half(player+0xac);
 if(quantity<=0||quantity>(pocket===3?999:99))return null;
 let name=menuText(r,ITEM+44*id,14);
 if(pocket===2){if(id<289||id>346)return null;const move=r.half(0x08615b94+(id-289)*2);if(move<1||move>354)return null;const title=menuText(r,0x0831977c+move*13,13);if(!title)return null;name=(id>=339?'HM'+String(id-338).padStart(2,'0'):'№'+String(id-288).padStart(2,'0'))+' '+title;if(id>=339)quantity=0}
 if(pocket===3&&name)name='№'+String(id-132).padStart(2,'0')+' '+name;
 if(pocket===4)quantity=0;
 return name?{id,name,quantity}:null
}
export function observeBag(r){
 if(r.word(CALLBACK)!==0x081aad5d||r.word(BAG+4)!==0x08086195||r.byte(BAG+8)!==0||!r.byte(TASK+4))return null;
 const pocket=r.byte(BAG+9),fn=r.word(TASK),p=r.word(BAG);
 if(pocket>=5||!RAM(p,0x829))return null;
 if(fn===0x081ac10d)return {kind:"bag",transition:true,frame:r.frame,pocket,ready:false,neutral:false,actions:[]};
 if(![0x081abd29,0x081acc79,0x081acc05].includes(fn))return null;
 const id=r.half(TASK+8);if(id>=16)return fn===0x081abd29?{kind:"bag",transition:true,frame:r.frame,pocket,ready:false,neutral:false,actions:[]}:null;
 const list=TASK+id*40;if(!r.byte(list+4)||r.word(list)!==0x081ae459)return fn===0x081abd29?{kind:"bag",transition:true,frame:r.frame,pocket,ready:false,neutral:false,actions:[]}:null;
 const d=list+8,count=r.half(d+12),visible=r.half(d+14),first=r.half(d+24),local=r.half(d+26),cursor=first+local,limit=r.byte(POCKET+pocket*8+4);
 if(count<1||count>limit+1||count>65||visible<1||visible>8||first+visible>count||local>=visible)return null;
 const rows=[];for(let i=first;i<first+visible;i++){const row=i===count-1?{id:0,name:'CLOSE BAG',quantity:0}:bagSlot(r,pocket,i);if(!row)return null;rows.push({...row,index:i})}
 let actions=[],selected=-1;
 if(fn!==0x081abd29){const n=r.byte(p+0x828),options=r.word(p+0x820);selected=r.byte(0x0203cd92);const valid=fn===0x081acc05?(n===1||n===2):(n===4||n===6),dynamic=(pocket===0||pocket===4)&&n===4&&options===p+0x824;if(!valid||selected>=n||cursor===count-1||(!dynamic&&!ROM(options,n)))return null;
  actions=Array.from({length:n},(_,i)=>r.byte(options+i));if(actions.some(v=>v>9&&v!==14)||actions[selected]===14)return null;
 }
 let detail='Return to the field.',icon=null;
 if(cursor!==count-1){const item=rows[local].id,ptr=r.word(ITEM+item*44+20);detail=ROM(ptr,128)?menuText(r,ptr,128)||'':'';for(let i=0;i<2;i++){const spriteID=r.byte(p+0x806+i),sprite=0x02020630+68*spriteID;if(spriteID<64&&(r.byte(sprite+62)&5)===1){icon=iconPixels(r,sprite);break}}}
 return{kind:'bag',frame:r.frame,pocket,first,count,visible,cursor,rows,actions:actions.map((id,index)=>({id,index,name:id===14?'':bagActions[id]})),selected,detail,icon,ready:!(r.byte(0x02037fdb)&128),neutral:!r.half(0x030022ec)}
}
const growth=[0,0,0,0,0,0,1,1,2,3,2,3,1,1,2,3,2,3,1,1,2,3,2,3];
export function partyRecord(r,mon){
 if(!RAM(mon,100))return null;const kind=r.byte(mon+19)&7;if(kind===6)return{species:412,name:'EGG',egg:true};
 if(kind!==2||r.byte(mon+18)!==2)return null;
 const personality=r.word(mon),mask=personality^r.word(mon+4),slot=3*growth[personality%24];let sum=0,record=0;
 for(let i=0;i<12;i++){const value=(r.word(mon+32+4*i)^mask)>>>0;sum+=(value&65535)+(value>>>16);if(i===slot)record=value}
 const species=record&65535,item=record>>>16;if((sum&65535)!==r.half(mon+28)||item>=377||species<1||species>411||species>251&&species<277)return null;
 const name=menuText(r,mon+8,10,{trainer:true}),level=r.byte(mon+84),hp=r.half(mon+86),maxHP=r.half(mon+88),status=r.word(mon+80);
 if(!name||level<1||level>100||!maxHP||hp>maxHP)return null;
 const heldName=item?menuText(r,ITEM+item*44,14):null;
 return{species,name,level,hp,maxHP,item,heldName,condition:!hp?'FNT':status&7?'SLP':status&0x88?'PSN':status&16?'BRN':status&32?'FRZ':status&64?'PAR':'',held:!!item}
}
export function observeParty(r){
 if(r.word(CALLBACK)!==0x081b01b1||!r.byte(TASK+4)||r.word(PARTY+4)!==0x08086195||r.byte(PARTY+12)||r.word(0x03005df4)!==0x0809fbf1||r.byte(PARTY+15))return null;
 const p=r.word(PARTY),fn=r.word(TASK);if(!RAM(p,24)||![0x081b1371,0x081b36fd].includes(r.word(p))||![0x081b1371,0x081b3731].includes(fn))return null;
 const count=r.byte(0x020244e9),selected=r.byte(PARTY+13);if(count<1||count>6||selected>=count&&selected!==7)return null;
 const members=[],list=r.word(0x0203cedc);
 for(let i=0;i<count;i++){const member=partyRecord(r,0x020244ec+i*100);if(!member||!RAM(list,16*6))return null;const id=r.byte(list+16*i+9),sprite=0x02020630+68*id;if(id>=64||!(r.byte(sprite+62)&1))return null;members.push({...member,index:i,icon:iconPixels(r,sprite)})}
 let actions=[],cursor=selected;
 if(fn===0x081b3731){const n=r.byte(p+23);cursor=r.byte(0x0203cd92);if(selected>=count||n<2||n>8||cursor>=n||r.byte(0x0203cd94)!==n-1)return null;
  for(let i=0;i<n;i++){const id=r.byte(p+15+i),ptr=r.word(0x08615c08+8*id);if(!(id<=10||id>=19&&id<=32)||!ROM(ptr,24))return null;const name=menuText(r,ptr,24);if(!name)return null;actions.push({id,index:i,name})}
 }
 return{kind:'party',frame:r.frame,count,cursor,selected,members,actions,ready:!(r.byte(0x02037fdb)&128),neutral:!r.half(0x030022ec)}
}
export function observeFieldMenu(r,digest){
 if(!r||digest!==EMERALD_SHA1||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb)return null;
 return observeStart(r)||observeBag(r)||observeParty(r)
}
export function menuKey(s,target){
 if(!s?.ready||!s.neutral||s.transition)return 0;if(target.type==='back')return 2;
 if(target.type==='pocket'&&s.kind==='bag'&&!s.actions.length){const delta=(target.index+5-s.pocket)%5;return delta===0?0:delta<=2?16:32}
 const goal=target.index;if(!Number.isInteger(goal)||goal<0)return 0;
 if(target.type==='action'&&s.actions?.length){if(goal>=s.actions.length||s.actions[goal].id===14)return 0;const cursor=s.kind==='bag'?s.selected:s.cursor;if(goal===cursor)return 1;
  if(s.kind==='party'||s.actions.length<=2)return goal<cursor?64:128;
  const seen=new Set([cursor]),queue=[[cursor,0]];while(queue.length){const [i,key]=queue.shift();if(i===goal)return key;for(const [j,n] of [[i-2,64],[i+2,128],[i^1,i%2?32:16]])if(j>=0&&j<s.actions.length&&s.actions[j].id!==14&&!seen.has(j)){seen.add(j);queue.push([j,key||n])}}return 0
 }
 if(target.type==='row'&&!s.actions?.length){const max=s.kind==='start'?s.rows.length-1:s.kind==='bag'?s.count-1:s.count-1;if(goal>max)return 0;
  if(s.kind==='party'&&s.cursor===7)return 64;
  return goal===s.cursor?(target.focus?0:1):goal<s.cursor?64:128
 }
 return 0
}
export class MenuChoice{
 constructor(){this.clear()}
 clear(){this.target=null;this.cooldown=0;this.last=null}
 request(s,target,tick){if(!s?.ready)return;this.target={...target,kind:s.kind,actions:!!s.actions?.length,expires:tick+180};this.last=null;this.cooldown=0}
 step(s,tick,manual=0){if(manual){this.clear();return manual}const target=this.target;if(!s||!target||target.kind!==s.kind||target.actions!==!!s.actions?.length||tick>=target.expires){this.clear();return 0}
  if(this.cooldown){this.cooldown--;return 0}
  if(s.transition)return 0;
  if(target.type==='pocket'&&s.pocket===target.index||target.focus&&s.cursor===target.index){this.clear();return 0}
  const key=menuKey(s,target);if(!key)return 0;
  const sig=[s.cursor,s.selected,s.pocket].join(':');if(this.last?.sig===sig&&tick-this.last.tick<7)return 0;
  this.last={sig,tick};this.cooldown=2;if(key===1||key===2)this.target=null;return key
 }
}
