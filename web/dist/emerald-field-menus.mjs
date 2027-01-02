import {observeMatchIncoming} from './emerald-match-call.mjs';
import {observeNavCondition,navConditionKey} from './emerald-nav-condition.mjs';
import {observeNavMap,navMapKey} from './emerald-nav-map.mjs';
import {observeNavMain,navMainKey} from './emerald-nav.mjs';
import {SellChoice} from './emerald-sell.mjs';
import {MarketChoice} from './emerald-market.mjs';
import {observeDialogue,dialogueKey} from './emerald-dialogue.mjs';
import {observeDexSearch,SearchChoice,searchKey} from './emerald-dex-search.mjs';
import {observeDexViewer,viewerKey} from './emerald-dex-viewer.mjs';
import {observeDex,dexKey,dexIntent,unpack} from './emerald-dex.mjs';
// Ported from the original Superdream Emerald Start.c, StartMenu.swift,
// Bag.c, BagText.h, BagIcon.h, BagMenu.swift, Party.c, PartyName.h,
// PartyRoster.h and PartyMenu.swift. Copyright 2026 Anshu Chimala and
// contributors; PolyForm Noncommercial 1.0.0. No game memory writes.
import {observeSummary,summaryKey,summaryDone} from './emerald-summary.mjs';
import {observeTrainerCard,observeSavePrompt,recordMenuKey} from './emerald-record-menus.mjs';
import {EMERALD_SHA1} from './emerald-observer.mjs';
export const START_ACTIONS=['Pokédex','Pokémon','Bag','PokéNav','Trainer','Save','Option','Exit'];
export const POCKETS=['Items','Poké Balls','TMs & HMs','Berries','Key Items'];
const bagActions=['Use','Toss','Register','Give','Cancel','Use','Check','Walk','Deselect','Check Tag'];
const RAM=(p,n=1)=>Number.isInteger(p)&&p>=0x02000000&&p<=0x02040000-n;
const ROM=(p,n=1)=>p>=0x08000000&&p<=0x09000000-n;
const TASK=0x03005e00,CALLBACK=0x030022c4,BAG=0x0203ce54,POCKET=0x02039dd8,ITEM=0x085839a0,PARTY=0x0203cec4;
const chars={0:' ',0xfe:' ',0x77:' ',0x1b:'é',0x2d:'&',0x2e:'+',0x35:'=',0x36:';',0x53:'PK',0x54:'MN',0x5b:'%',0x5c:'(',0x5d:')',0xab:'!',0xac:'?',0xad:'.',0xae:'-',0xb0:'…',0xb1:'“',0xb2:'”',0xb3:'‘',0xb4:'’',0xb5:'♂',0xb6:'♀',0xb8:',',0xba:'/',0xf0:':'};
export function menuText(r,p,max,{trainer=false,stop=255}={}){
 if(!r.valid(p,max))return null;let out='';
 for(let i=0;i<max;i++){const b=r.byte(p+i);if(b===stop)return out.trim()||null;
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
function marketItemIcon(r,item){
 if(!item||item>=377||r.half(ITEM+44*item+14)!==item)return null;const pixelsPtr=r.word(0x08614410+8*item),palPtr=r.word(0x08614414+8*item);
 if(r.word(pixelsPtr)!==(288<<8|0x10)||r.word(palPtr)!==(32<<8|0x10))return null;
 const tiles=unpack(r,pixelsPtr,288),pal=unpack(r,palPtr,32);if(!tiles||!pal)return null;
 const colors=Array.from({length:16},(_,i)=>{let p=pal[i*2]|pal[i*2+1]<<8;return [Math.floor((p&31)*255/31),Math.floor((p>>5&31)*255/31),Math.floor((p>>10&31)*255/31),i?255:0]});
 const pixels=new Uint8Array(24*24*4);for(let y=0;y<24;y++)for(let x=0;x<24;x++){const tile=Math.floor(y/8)*3+Math.floor(x/8),pair=tiles[tile*32+(y%8)*4+Math.floor((x%8)/2)];pixels.set(colors[(pair>>(x%2*4))&15],4*(y*24+x))}return{width:24,pixels};
}
function livePartyIconID(r,sprite){const sheet=r.word(sprite+12);if(!sheet)return 0;for(let i=1;i<440;i++)if(r.word(0x0857bca8+4*i)===sheet)return i;return 0}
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
 for(let i=0;i<count;i++){const member=partyRecord(r,0x020244ec+i*100);if(!member||!RAM(list,16*6))return null;const id=r.byte(list+16*i+9),sprite=0x02020630+68*id;if(id>=64||!(r.byte(sprite+62)&1))return null;const iconID=livePartyIconID(r,sprite);if(!iconID||!!member.egg!==(iconID===412))return null;members.push({...member,index:i,iconID,icon:iconPixels(r,sprite),heldArt:marketItemIcon(r,member.item)})}
 let actions=[],cursor=selected;
 if(fn===0x081b3731){const n=r.byte(p+23);cursor=r.byte(0x0203cd92);if(selected>=count||n<2||n>8||cursor>=n||r.byte(0x0203cd94)!==n-1)return null;
  for(let i=0;i<n;i++){const id=r.byte(p+15+i),ptr=r.word(0x08615c08+8*id);if(!(id<=10||id>=19&&id<=32)||!ROM(ptr,24))return null;const name=menuText(r,ptr,24);if(!name)return null;actions.push({id,index:i,name})}
 }
 return{kind:'party',frame:r.frame,count,cursor,selected,members,actions,rosterPrompt:menuText(r,0x02021fc4,96)||'',ready:!(r.byte(0x02037fdb)&128),neutral:!r.half(0x030022ec)}
}
// Ordinary field Bag item prompts, native Bag.c print cursor and recipient
// rules. Other game routes retain the Classic cartridge display.
function printedMessage(r,start=0x02021fc4){
 const printer=0x020201b0+36*6,end=r.word(printer),active=r.byte(printer+27),step=r.byte(printer+28);
 if(r.byte(printer+4)!==6||r.byte(printer+5)!==1||active>1||step>6||end<start||end>start+256)return null;
 let out='',line=0;
 for(let p=start;p<end;){let ch=r.byte(p++);if(ch===255){if(active||p!==end)return null;break}
  if(ch===0xfc){if(p===end)return null;const code=r.byte(p++);if(code===9)continue;if(code!==8||p===end)return null;p++;continue}
  if(ch===0xfb||ch===0xfa){if(p===end&&[2,3,4].includes(step))continue;if(ch===0xfb){line=0;out='';continue}if(!line)return null;out=out.slice(line);ch=0xfe}
  if(ch>=187&&ch<=212)out+=String.fromCharCode(65+ch-187);else if(ch>=213&&ch<=238)out+=String.fromCharCode(97+ch-213);else if(ch>=161&&ch<=170)out+=String.fromCharCode(48+ch-161);else if(Object.hasOwn(chars,ch))out+=chars[ch];else return null;
  if(ch===0xfe)line=out.length;
 }
 return{message:out,waiting:step>=1&&step<=3,ready:!!active&&(step===0||step>=1&&step<=3)}
}
export function observeBagPrompt(r){
 const cb=r.word(CALLBACK),fn=r.word(TASK),pocket=r.byte(BAG+9),item=r.half(BAG+40),entry=ITEM+44*item;
 if(r.word(BAG+4)!==0x08086195||r.byte(BAG+8)!==0||pocket>=5||item<1||item>=377||r.half(entry+14)!==item||r.byte(entry+26)!==pocket+1||!r.byte(TASK+4))return null;
 const name=menuText(r,entry,14);if(!name)return null;
 const base={kind:'bag-prompt',frame:r.frame,pocket,item,name,icon:marketItemIcon(r,item),ready:!(r.byte(0x02037fdb)&128),neutral:!r.half(0x030022ec),actions:[],members:[],cursor:-1,choice:-1,quantity:0,stock:0,message:''},window=r.word(0x02020004+12*6);
 if(cb===0x081b01b1){
  // Native field medicine/give route, not the generic party screen.
  const mode=r.byte(PARTY+15),giving=mode===5,medicine=r.word(entry+28)===0x080fdea1;
  if(r.word(PARTY+4)!==0x081b6255||r.byte(PARTY+12)!==0||(!giving&&(mode!==3||!medicine))||(giving&&(pocket===4||r.half(PARTY+16)!==item)))return null;
  const ptr=r.word(PARTY),count=r.byte(0x020244e9),cursor=r.byte(PARTY+13),list=r.word(PARTY+24);
  if(!RAM(ptr,24)||r.word(ptr)!==0x081b1371||window!==0x1c0f0102||count<1||count>6||(cursor>=count&&!(cursor===7&&fn===0x081b1371))||!RAM(list,16*6))return null;
  const members=[];for(let i=0;i<count;i++){const m=partyRecord(r,0x020244ec+100*i),id=r.byte(list+16*i+9),sprite=0x02020630+68*id;if(!m||id>=64||!(r.byte(sprite+62)&1))return null;const iconID=livePartyIconID(r,sprite);if(!iconID||!!m.egg!==(iconID===412))return null;members.push({...m,index:i,iconID,icon:iconPixels(r,sprite)})}
  Object.assign(base,{members,cursor,giving});
  if([0x081b1371,0x081b82d5].includes(fn)){
   const pos=BAG+12+2*pocket,index=r.half(pos)+r.half(pos+10),row=bagSlot(r,pocket,index);if(row?.id!==item)return null;
  }
  if(fn===0x081b1371){const message=menuText(r,0x02021fc4,48);return message?{...base,prompt:'target',message}:null}
  if(giving&&fn===0x081b82d5){const choice=r.byte(0x0203cd92),print=printedMessage(r);if(choice<2&&r.byte(0x0203cd94)===1&&r.byte(0x0203cd95)===8&&print?.message&&!r.byte(0x020201b0+36*6+27))return{...base,prompt:'swap-confirm',choice,message:print.message};return null}
  if(!giving&&[0x081b1e61,0x081b672d].includes(fn)){
   const hp=r.half(TASK+8),target=r.half(TASK+10);if(r.word(TASK+36)!==0x081b672d||hp>target||target>members[cursor]?.maxHP)return null;
   members[cursor]={...members[cursor],hp,targetHP:target};return{...base,prompt:'restore',ready:false}
  }
  if((giving&&[0x081b8105,0x081b82a1].includes(fn))||(!giving&&fn===0x081b6795)){
   const end=r.word(0x020201b0+36*6),start=fn===0x081b6795&&end>=0x085e96f6&&end<=0x085e96f6+28?0x085e96f6:0x02021fc4,print=printedMessage(r,start);
   return print?{...base,prompt:'message',message:print.message,waiting:print.waiting,ready:base.ready&&print.ready}:null
  }
  return null
 }
 if(cb!==0x081aad5d)return null;
 if(fn===0x08121f3d&&r.half(TASK+28)===6&&r.word(0x0300117c)===0x081abbbd&&window===0x1b0f0201&&r.byte(0x0203a140)===6){
  const print=printedMessage(r);return print?{...base,prompt:'message',message:print.message,waiting:print.waiting,ready:base.ready&&print.ready}:null;
 }
 if(![0x081ad045,0x08121fdd,0x081ad151].includes(fn)||pocket===2||pocket===4)return null;
 if(fn===0x08121fdd&&(r.word(0x0203a138)!==0x081ad0cd||r.word(0x0203a13c)!==0x081ad011))return null;
 const cursor=r.half(TASK+10),stock=r.half(TASK+12),quantity=r.half(TASK+24),listId=r.half(TASK+8),list=TASK+40*listId;
 if(quantity<1||quantity>stock||stock>(pocket===3?999:99)||listId>=16||!r.byte(list+4)||r.word(list)!==0x081ae459)return null;
 const d=list+8;if(cursor!==r.half(d+24)+r.half(d+26)||cursor+1>=r.half(d+12)||bagSlot(r,pocket,cursor)?.id!==item)return null;
 Object.assign(base,{cursor,stock,quantity});
 if(fn===0x081ad045){const prefix=menuText(r,0x085e8ee0,24,{stop:0xfd}),suffix=menuText(r,0x085e8ef4,5);return window===0x05111801&&stock>=2&&prefix&&suffix?{...base,prompt:'amount',message:prefix+' '+name+suffix}:null}
 const message=menuText(r,0x02021fc4,96);if(!message)return null;
 if(fn===0x08121fdd){const choice=r.byte(0x0203cd92);return window===0x050f1801&&r.byte(0x0203cd94)===1&&r.byte(0x0203cd95)===6&&choice<2?{...base,prompt:'toss-confirm',choice,message}:null}
 return{...base,prompt:'toss-result',waiting:true,message}
}
function promptKey(s,t){
 if(!s.ready||!s.neutral)return 0;
 if(t.type==='back'&&['target','amount','toss-confirm','swap-confirm'].includes(s.prompt))return 2;
 if(t.type==='member'&&s.prompt==='target'&&t.index>=0&&t.index<s.members.length)return t.index===s.cursor?0:s.cursor===7?64:t.index<s.cursor?64:128;
 if(t.type==='apply'&&s.prompt==='target')return t.index===s.cursor&&s.cursor<s.members.length?1:0;
 if(t.type==='answer'&&['toss-confirm','swap-confirm'].includes(s.prompt)&&[0,1].includes(t.index))return t.index===s.choice?1:t.index<s.choice?64:128;
 if(t.type==='adjust'&&s.prompt==='amount')return ({'-10':32,'10':16,'1':64,'-1':128})[t.delta]||0;
 if(t.type==='review'&&s.prompt==='amount'||t.type==='advance'&&['message','toss-result'].includes(s.prompt))return 1;
 return 0
}
export function observeFieldMenu(r,digest){
 if(!r||digest!==EMERALD_SHA1||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb)return null;
 return observeMatchIncoming(r,menuText)||observeNavMain(r,menuText)||observeNavMap(r,menuText)||observeNavCondition(r,menuText,iconPixels)||observeDexViewer(r,menuText)||observeDexSearch(r,menuText,iconPixels)||observeDex(r)||observeSavePrompt(r,menuText)||observeTrainerCard(r,menuText)||observeStart(r)||observeSummary(r,menuText,iconPixels)||observeBagPrompt(r)||observeBag(r)||observeParty(r)||observeDialogue(r)
}
export function menuKey(s,target){
 if(s?.kind==='nav-incoming')return s.ready&&s.neutral&&!s.closing&&target.type==='continue'?1:0;if(s?.kind==='nav-main')return navMainKey(s,target);if(s?.kind==='nav-map')return navMapKey(s,target);if(s?.kind==='nav-condition')return navConditionKey(s,target);if(s?.kind==='dialogue')return dialogueKey(s,target);if(!s?.ready||!s.neutral||s.transition)return 0;if(s.kind==='dex-search')return searchKey(s,target).key;if(s.kind==='dex-viewer')return viewerKey(s,target);if(s.kind==='dex')return dexKey(s,target);if(s.kind==='trainer-card'||s.kind==='save-prompt')return recordMenuKey(s,target);if(s.kind==='summary')return summaryKey(s,target);if(s.kind==='bag-prompt')return promptKey(s,target);if(target.type==='back')return 2;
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
 constructor(){this.manualDown=false;this.search=new SearchChoice();this.market=new MarketChoice();this.sell=new SellChoice();this.clear()}
 clear(){this.target=null;this.cooldown=0;this.last=null;this.dialogueHeld=false;this.dialogueTapped=false;this.callHeld=false;this.callTapped=false;this.callIdentity=null;this.search?.clear();this.market?.clear();this.sell?.clear()}
 request(s,target,tick){if(s?.kind==='sell'){this.sell.request(s,target);return}if(s?.kind==='market'){this.market.request(s,target);return}if(s?.kind==='dialogue'&&target.type==='hold'){this.dialogueHeld=!!target.down&&s.choice<0;if(this.dialogueHeld)this.dialogueTapped=true;return}if((s?.kind==='nav-incoming'||s?.kind==='nav-main'&&s.mode==='outgoing')&&target.type==='call-hold'){if(s.closing){this.callHeld=this.callTapped=false;return}this.callIdentity=s.kind+':'+s.mode+':'+s.name;this.callHeld=!!target.down;if(this.callHeld)this.callTapped=true;return}if(!s?.ready)return;if(s.kind==='dex-search'){this.search.request(s,target);return}if(s.kind==='dex')target=dexIntent(s,target);if(s.kind==='nav-map'&&target.type==='locate')target={type:'cell',x:s.playerX,y:s.playerY};this.target={...target,kind:s.kind,dialogueMenu:s.kind==='dialogue'?s.menu:null,dialogueText:s.kind==='dialogue'?s.text:null,dialogueCount:s.kind==='dialogue'?s.count:null,prompt:s.prompt,message:s.kind==='save-prompt'?s.message:undefined,waiting:s.kind==='save-prompt'?s.waiting:undefined,actions:!!s.actions?.length,expires:tick+(s.kind==='dex'?480:s.kind==='nav-main'?90:s.kind==='nav-map'?480:180),navRows:s.kind==='nav-main'?s.rows.map(r=>r.id).join(','):null,navMode:s.kind==='nav-main'?s.mode:null,navEnlarged:s.kind==='nav-map'?s.enlarged:null};this.last=null;this.cooldown=0}
 step(s,tick,manual=0){if(s?.kind==='sell')return this.sell.step(s,manual);this.sell.clear();if(s?.kind==='market')return this.market.step(s,manual);this.market.clear();if(s?.kind==='dialogue'&&s.blank){this.clear();return manual}if(s?.kind==='dialogue'&&s.choice<0&&!s.blank&&!manual&&(this.dialogueHeld||this.dialogueTapped)){this.dialogueTapped=false;return 1}if(s?.kind!=='dialogue'||s.choice>=0||manual){this.dialogueHeld=false;this.dialogueTapped=false}if(s?.kind==='dex-search')return this.search.step(s,manual);this.search.clear();const accept=s?.record?.leftIsA?513:1,down=!!(manual&accept),fresh=down&&!this.manualDown&&!(manual&~accept);this.manualDown=down;if(manual){this.clear();return s?.kind==='save-prompt'&&(!fresh||!s.ready)?manual&~accept:manual}const calling=s?.kind==='nav-incoming'||s?.kind==='nav-main'&&s.mode==='outgoing';if(!calling||s.closing||this.callIdentity!==s.kind+':'+s.mode+':'+s.name){this.callHeld=this.callTapped=false;this.callIdentity=null}else if(this.callHeld||this.callTapped){if(s.ready){this.callTapped=false;return 1}return 0}const target=this.target;if(!s||!target||target.kind!==s.kind||s.kind==='dialogue'&&(target.dialogueMenu!==s.menu||target.dialogueText!==s.text||target.dialogueCount!==s.count)||target.prompt!==s.prompt||s.kind==='save-prompt'&&(target.message!==s.message||target.waiting!==s.waiting)||target.actions!==!!s.actions?.length||tick>=target.expires){this.clear();return 0}
  if(this.cooldown){this.cooldown--;return 0}
  if(s.transition)return 0;if(s.kind==='nav-condition'&&(s.closing||s.mode==='opening')){this.clear();return 0}if(s.kind==='nav-map'&&(s.closing||s.mode!=='map'||target.navEnlarged!==s.enlarged||target.type==='cell'&&s.x===target.x&&s.y===target.y)){this.clear();return 0}if(s.kind==='nav-main'&&(s.closing||target.navMode!==s.mode||target.navRows!==s.rows.map(r=>r.id).join(','))){this.clear();return 0}if(s.kind==='dex'&&target.type==='row'&&(target.order!==s.order||target.national!==s.national||s.detail)){this.clear();return 0}if(s.kind==='dex'&&target.type==='row'&&target.jump==null&&s.menu<0&&s.cursor===target.index&&!s.rows[target.index]?.species){this.clear();return 0}
  if(s.kind==='summary'&&summaryDone(s,target)||s.kind==='bag-prompt'&&target.type==='member'&&s.cursor===target.index){this.clear();return 0}
  if(target.type==='pocket'&&s.pocket===target.index||target.focus&&s.cursor===target.index){this.clear();return 0}
  const key=menuKey(s,target);if(!key)return 0;
  const sig=[s.cursor,s.selected,s.pocket,s.tab,s.slot,s.origin,s.choice,s.quantity,s.prompt,s.menu,s.x,s.y,s.enlarged].join(':');if(this.last?.sig===sig&&tick-this.last.tick<7)return 0;
  this.last={sig,tick};this.cooldown=2;if(s.kind==='nav-condition'&&target.type==='key'||s.kind==='dex-viewer')this.target=null;else if(s.kind==='dex'){if(target.type==='row'&&target.jump!=null&&key===1)target.jump=null;else if(['back','previous','next','menu'].includes(target.type)||key===1)this.target=null}else if(s.kind==='summary'){if(target.type==='back'||target.type==='startSwap'||target.type==='place'&&key===1)this.target=null}else if(key===1||key===2||s.kind==='bag-prompt'&&target.type==='adjust')this.target=null;return key
 }
}
