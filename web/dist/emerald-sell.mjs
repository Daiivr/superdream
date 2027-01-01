// Superdream SellMenu.c, SellMenu.h, BagIcon.h and SellMenu.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Read only the supported Emerald cartridge, never edit bag or money.
import {marketProduct} from './emerald-market.mjs';
const task=0x03005e00,bag=0x0203ce54,pockets=0x02039dd8,products=0x085839a0,menu=0x0203cd90,printer=0x020201b0,text=0x02021fc4,next=0x0300117c,
 choose=0x081abd29,flip=0x081ac10d,closing=0x081ab8f9,fade=0x081ab931,listTask=0x081ae459,printing=0x08121f3d,quantity=0x081ad795,yesNo=0x08121fdd,receipt=0x081ad9c1,refused=0x081abbbd,askQuantity=0x081ad731,askConfirm=0x081ad6e5,credit=0x081ad8c9;
const ram=(p,n)=>!(p&3)&&p>=0x02000000&&p<=0x02040000-n,rom=(p,n)=>p>=0x08000000&&p<=0x09000000-n;
const glyph={0:' ',0x1b:'é',0x2d:'&',0x2e:'+',0x5b:'%',0x5c:'(',0x5d:')',0x77:' ',0xab:'!',0xac:'?',0xad:'.',0xae:'-',0xb4:'’',0xb7:'₽',0xb8:',',0xba:'/',0xf0:':',0xfe:' '};
export function sellText(r,p,length,capacity=256,sale=null){
 let out='';
 for(let i=0;i<length;i++){
  const b=r.byte(p+i);if(b===255)return out.length?out:null;
  let s=b>=187&&b<=212?String.fromCharCode(65+b-187):b>=213&&b<=238?String.fromCharCode(97+b-213):b>=161&&b<=170?String.fromCharCode(48+b-161):b>=0x55&&b<=0x59?['PO','Ké','BL','OC','K'][b-0x55]:glyph[b];
  if(b===0xf9&&i+1<length&&r.byte(p+i+1)===8){s='№';i++}
  else if(b===0xfc&&i+1<length){const code=r.byte(p+ ++i);if(code===9)continue;if((code!==0x11&&code!==0x13)||++i>=length)return null;if(code===0x13)continue;s=' '}
  else if(b===0xfd&&i+1<length){const arg=r.byte(p+ ++i);if(p===0x085e91c0&&arg===2)s=sellText(r,0x085e916f,16,48);else if(!sale)return null;else if(arg===2)s=String(sale.total);else if(arg===3)s=sellText(r,products+44*sale.item.id,14,48);else return null}
  if(s==null)return null;out+=s;if(new TextEncoder().encode(out).length>=capacity)return null
 }
 return p===text?out:null
}
const selling=(r,advanced)=>!!r&&advanced&&r.crc32===0x1f1c08fb&&r.word(0x030022c4)===0x081aad5d&&r.word(bag+4)===0x080dfc49&&r.byte(bag+8)===3&&!!r.byte(0x03000f2c)&&r.byte(task+4)===1;
function labels(r){const pockets=[];for(let i=0;i<5;i++){const p=r.word(0x085e91fc+4*i),s=rom(p,32)?sellText(r,p,32,32):null;if(!s)return null;pockets.push(s)}const a=[0x085e93cb,0x085eae62,0x085eae66].map(p=>sellText(r,p,16,32));return a.every(Boolean)?{pockets,title:a[0],answers:a.slice(1)}:null}
function line(r,item,index){const id=item.id,ptr=products+44*id,names=r.word(bag+36);if(index< -1||index>=65||id<0||id>=377)return null;
 const name=index>=0?(ram(names,(index+1)*24)?sellText(r,names+index*24,24,72):null):id?sellText(r,ptr,14,72):null;
 const d=r.word(ptr+20),detail=id?(rom(d,128)?sellText(r,d,128):null):sellText(r,0x085e91c0,32);
 return name&&detail?{...item,name,detail}:null
}
export function sellPortrait(r,backpack){if(r.word(task)!==choose)return null;const info=r.word(bag);if(!ram(info,0x834))return null;
 for(let i=backpack?4:6;i<=(backpack?4:7);i++){const id=r.byte(info+0x800+i);if(id>=64)continue;const sprite=0x02020630+68*id,size=backpack?3:2;
 if((r.byte(sprite+62)&5)!==1||!backpack&&((r.half(sprite)&255)!==72||(r.half(sprite+2)&511)!==8)||r.half(sprite+2)>>>14!==size)continue;
 const attrs=r.half(sprite+4),across=1<<size,tile=attrs&1023,w=across*8;if(tile+across*across>1024)return null;
 const pal=Array.from({length:16},(_,i)=>{const p=r.half(0x02037914+32*(attrs>>>12)+i*2);return i?[Math.floor((p&31)*255/31),Math.floor((p>>5&31)*255/31),Math.floor((p>>10&31)*255/31),255]:[0,0,0,0]});
 const pixels=new Uint8Array(w*w*4);for(let block=0;block<across*across;block++)for(let y=0;y<8;y++){const bits=r.word(0x06010000+32*(tile+block)+y*4),dst=(Math.floor(block/across)*8+y)*w+block%across*8;for(let x=0;x<8;x++)pixels.set(pal[bits>>>(x*4)&15],4*(dst+x))}
 if(backpack)return{width:64,pixels};const crop=new Uint8Array(24*24*4);for(let y=0;y<24;y++)crop.set(pixels.subarray(y*128,y*128+96),y*96);return{width:24,pixels:crop}
 }return null
}
function stack(r,pocket,id,count){if(!id||id>=377||!count||count>(pocket===3?999:99))return null;
 const item=products+44*id;if(r.half(item+14)!==id||r.byte(item+26)!==pocket+1)return null;return{id,owned:count,price:Math.floor(r.half(item+16)/2)}
}
function browse(r,data,mask,s){const slot=pockets+s.pocket*8,base=r.word(slot),limit=[30,16,64,46,30][s.pocket],count=r.half(data+12),visible=r.half(data+14),first=r.half(data+24),cursor=r.half(data+26),list=r.word(data),names=r.word(bag+36);
 if(r.byte(slot+4)!==limit||!ram(base,limit*4)||!count||count>limit+1||visible!==Math.min(count,8)||first+visible>count||cursor>=visible||!ram(list,count*8)||list!==r.word(bag+32)||!ram(names,count*24)||r.word(data+4)!==0x081ab451||r.word(data+8)!==0x081ab521)return false;
 for(let i=0;i<count;i++){const close=i===count-1;if(r.word(list+i*8)!==names+i*24||r.word(list+i*8+4)!==(close?0xfffffffe:i))return false;const item=close?{id:0,owned:0,price:0}:stack(r,s.pocket,r.half(base+4*i),r.half(base+4*i+2)^(mask&65535));if(!item)return false;s.rows.push(item)}
 s.mode='browse';s.count=count;s.cursor=first+cursor;s.item=s.rows[s.cursor];return true
}
function transaction(r,fn,data,mask,s){
 const after=r.word(next),win=r.half(task+28),item=stack(r,s.pocket,r.half(bag+40),r.half(task+12));if(!item)return false;
 s.item=item;s.cursor=r.half(task+10);s.quantity=r.half(task+24);
 if(!item.price){if(fn!==printing||after!==refused)return false;s.quantity=0}else if(s.quantity<1||s.quantity>item.owned)return false;
 s.total=item.price*s.quantity;if(win!==6&&win!==7)return false;
 const pr=printer+win*36,end=r.word(pr),active=r.byte(pr+27),step=r.byte(pr+28);
 if(r.byte(pr+4)!==win||r.byte(pr+5)!==1||end<text||end>text+128||active>1||step>1)return false;
 if(fn===printing){if(after===refused?item.price!==0:![askQuantity,askConfirm,credit].includes(after))return false;
  if(!active){s.ready=false;return true}if(r.byte(0x0203a140)!==win)return false;s.mode='printing';s.waiting=step===1;s.message=sellText(r,text,end-text);return s.message!==null}
 if(active||!item.price)return false;
 if(fn===receipt&&after===credit){s.mode='receipt';s.waiting=true;s.message=sellText(r,0x085e9677,64,256,s);return !!s.message}
 const slot=pockets+8*s.pocket,base=r.word(slot);
 if(!data||s.cursor!==r.half(data+24)+r.half(data+26)||s.cursor+1>=r.half(data+12)||s.cursor>=r.byte(slot+4)||!ram(base,4*(s.cursor+1))||r.half(base+4*s.cursor)!==item.id||(r.half(base+4*s.cursor+2)^(mask&65535))!==item.owned)return false;
 if(fn===quantity&&after===askQuantity&&item.owned>1){s.mode='quantity';s.message=sellText(r,0x085e962f,64,256,s);return !!s.message}
 if(fn!==yesNo||after!==askConfirm||r.word(0x0203a138)!==0x081ad84d||r.word(0x0203a13c)!==0x081ad6fd||r.byte(menu+4)!==1)return false;
 s.choice=r.byte(menu+2);s.mode='confirm';s.message=sellText(r,text,end-text);
 const offer=sellText(r,0x085e9654,64,256,s);return s.choice<2&&end>text&&r.byte(end-1)===255&&s.message!=null&&offer!=null&&s.message===offer
}
export function observeSell(r,advanced=r?.advanced){
 if(!selling(r,advanced))return null;
 const save=r.word(0x03005d8c),player=r.word(0x03005d90),pocket=r.byte(bag+9),info=r.word(bag);if(pocket>=5||!ram(info,0x834)||!ram(save,0x494)||!ram(player,0xb0))return null;
 const mask=r.word(player+0xac),money=(r.word(save+0x490)^mask)>>>0;if(money>999999)return null;
 const s={kind:'sell',mode:'changing',frame:r.frame,pocket,money,count:0,cursor:0,choice:-1,quantity:0,total:0,item:null,rows:[],ready:false,waiting:false,neutral:false,message:''};
 const fn=r.word(task);if(fn===closing||fn===fade){s.mode='leaving';return s}if(fn===flip)return s;
 const id=r.half(task+8);if(!id||id>=16)return null;const list=task+40*id;if(r.word(list)!==listTask)return null;
 const data=r.byte(list+4)===1?list+8:0;if(!data&&fn===choose)return s;
 s.ready=!(r.byte(0x02037fdb)&128);s.neutral=!r.half(0x030022ec);
 if(fn===choose)return browse(r,data,mask,s)?s:null;
 if(![printing,quantity,yesNo,receipt].includes(fn))return null;
 return transaction(r,fn,data,mask,s)?s:null
}
const same=(a,b)=>a?.id===b?.id&&a?.owned===b?.owned&&a?.price===b?.price;
export class SellClock{
 constructor(){this.icons=new Map();this.labels=null;this.reset()}
 reset(){this.frame=null;this.page=null;this.backpack=null}
 clear(){this.reset();this.labels=null;this.icons.clear()}
 observe(r){
  if(r?.frame!=null&&this.frame===r.frame)return this.page;
  // Native gameReadFrame advanced indicates an actual core step. The
  // first observation of a new frame is advanced even if sampled sparsely.
  const advanced=this.frame!=null;this.frame=r?.frame;
  const s=observeSell(r,advanced);if(!s){this.page=null;this.backpack=null;return null}
  const old=this.page;
  if(s.mode==='changing'||s.mode==='leaving'){if(!old)return null;return this.page={...old,frame:s.frame,ready:false,neutral:false,transition:s.mode}}
  if(!this.labels)this.labels=labels(r);if(!this.labels){this.page=null;return null}
  const decorate=(item,i)=>{const l=line(r,item,i);if(!l)return null;if(item.id&&!this.icons.has(item.id)){const p=marketProduct(r,item.id);if(p?.icon)this.icons.set(item.id,p.icon)}return {...l,icon:this.icons.get(item.id)||null}};
  let rows=[],selected;
  if(s.mode==='browse'){
   rows=old?.pocket===s.pocket&&old.rows.length===s.rows.length&&old.rows.every((v,i)=>same(v,s.rows[i]))?old.rows:s.rows.map((v,i)=>decorate(v,i));
   if(rows.some(v=>!v)){this.page=null;return null}selected=rows[s.cursor];
   if(!this.backpack||old?.pocket!==s.pocket||s.ready&&!old?.ready)this.backpack=sellPortrait(r,true);
   if(selected.id&&!this.icons.has(selected.id)&&s.ready&&s.neutral){const icon=sellPortrait(r,false);if(icon){this.icons.set(selected.id,icon);selected={...selected,icon};rows=rows.map((v,i)=>i===s.cursor?selected:v)}}
  }else{selected=old&&old.mode!=='browse'&&same(old.selected,s.item)?old.selected:decorate(s.item,-1);if(!selected){this.page=null;return null}}
  return this.page={...s,...this.labels,rows,selected,portrait:selected.id?this.icons.get(selected.id)||null:this.backpack}
 }
}
export class SellChoice{
 constructor(){this.clear()}
 clear(){this.target=null;this.mode=null;this.held=false;this.tapped=false;this.release=false;this.remaining=0;this.waiting=false}
 request(s,t){if(!s?.ready)return;
  if(t.type==='hold'||t.type==='continue'){if(['printing','receipt'].includes(s.mode)){this.held=t.type==='hold'&&!!t.down;if(this.held||t.type==='continue')this.tapped=true;this.mode=s.mode;this.waiting=s.waiting}return}
  this.target=t;this.mode=s.mode;this.waiting=s.waiting;this.remaining=71
 }
 step(s,manual){
  if(!s||manual){this.clear();return manual}
  if(s.transition&&this.target?.type!=='pocket'){this.clear();return 0}
  if(this.mode&&(s.mode!==this.mode||s.waiting!==this.waiting)){this.clear();return 0}
  if(this.release||!s.ready){this.release=false;return 0}
  if(['printing','receipt'].includes(s.mode)&&(this.held||this.tapped)){if(s.waiting&&!s.neutral)return 0;this.tapped=false;if(s.waiting)this.held=false;this.release=!this.held;return 1}
  if(!s.neutral)return 0;const t=this.target;if(!t||this.remaining--<=0){this.clear();return 0}
  let key=0,finish=false;
  if(t.type==='pocket'&&s.mode==='browse'&&t.index>=0&&t.index<5){const d=(t.index+5-s.pocket)%5;key=d===0?0:d<=2?16:32;finish=!d}
  else if(t.type==='row'&&((s.mode==='browse'&&t.index>=0&&t.index<s.rows.length)||(s.mode==='confirm'&&t.index>=0&&t.index<2))){const cursor=s.mode==='confirm'?s.choice:s.cursor;key=t.index===cursor?1:t.index<cursor?64:128;finish=key===1}
  else if(t.type==='adjust'&&s.mode==='quantity'){key=({'-10':32,'10':16,'-1':128,'1':64})[t.delta]||0;finish=true}
  else if(t.type==='review'&&s.mode==='quantity'){key=1;finish=true}
  else if(t.type==='back'&&!['printing','receipt'].includes(s.mode)){key=2;finish=true}
  this.release=true;if(finish)this.target=null;return key
 }
}
export function sellLayout(a,empty=false,count=1){
 const rect=(x,y,width,height)=>({x,y,width,height}),w=Math.min(672,a.width-16),x=a.x+(a.width-w)/2,header=rect(x,a.y+3,w,44),body=rect(x,header.y+44,w,a.height-51),tw=Math.min(w,364),tabs=rect(x+(w-tw)/2,body.y,tw,44),y=tabs.y+48,room=body.y+body.height-y,sideBySide=w>=540&&room<340;
 let list,preview;if(sideBySide){list=rect(x,y,w*.6,room);preview=rect(x+w*.6+6,y,w*.4-6,room)}else if(empty){const h=Math.min(64,Math.max(44,room*.21));list=rect(x,body.y+body.height-h,w,h);preview=rect(x,y,w,room-h-3)}else{const foot=Math.max(58,Math.min(122,room*.27));list=rect(x,y,w,room-foot-3);preview=rect(x,body.y+body.height-foot,w,foot)}
 const height=Math.min(414,body.height),controls=Math.min(62,Math.max(44,height*.21)),line=Math.min(102,Math.max(56,height*.28)),gap=Math.max(2,Math.min(16,(height-controls-line-74)/3)),width=Math.min(w,516),left=x+(w-width)/2,ticket=rect(left,body.y+(body.height-height)/2,width,height-controls-line-gap*2),band=rect(left,ticket.y+ticket.height+gap,width,line),actions=rect(left,band.y+band.height+gap,width,controls),step=Math.max(44,Math.min(80,(width-116)/4));
 return{header,tabs,list,preview,ticket,band,actions,sideBySide,rowHeight:Math.min(68,Math.max(44,list.height/Math.max(1,count))),tab:Array.from({length:5},(_,i)=>rect(tabs.x+i*tw/5,tabs.y,tw/5,44)),adjust:Array.from({length:4},(_,i)=>rect(left+i*step,actions.y,step,controls)),review:rect(left+4*step,actions.y,width-4*step,controls),answers:[0,1].map(i=>rect(left+i*width/2,actions.y,width/2,controls))}
}
