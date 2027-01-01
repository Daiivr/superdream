// Original Superdream Market.c/Market.h native read-only stock and printer gates.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
const shop=0x02039f60,pockets=0x02039dd8,products=0x085839a0,icons=0x08614410,
 menu=0x0203cd90,tasks=0x03005e00,script=0x03000e48,string4=0x02021fc4,printer=0x020201b0,printNext=0x0300117c,
 field=0x08085e5d,buy=0x080dfd65,loading=0x080dfd95,counter=0x080dfb89,leaving=0x080dfca5,returning=0x080dfcf9,
 browse=0x080e0ac9,chooseAmount=0x080e0d89,receipt=0x080e100d,messaging=0x08121f3d,yesNo=0x08121fdd,closeList=0x080e11b1,
 askAmount=0x080e0ca5,askConfirm=0x080e0ead,deduct=0x080e0f89,resumeList=0x080e10a1,resumeCounter=0x080dfd45;
const rom=(p,n)=>p>=0x08000000&&p<=0x09000000-n,ram=(p,n)=>!(p&3)&&p>=0x02000000&&p<=0x02040000-n;
const task=(r,fn)=>{for(let p=tasks;p<tasks+16*40;p+=40)if(r.byte(p+4)===1&&r.word(p)===fn)return p;return 0};
const glyph={0:' ',0x77:' ',0xfe:' ',0x1b:'é',0x2d:'&',0x2e:'+',0x5b:'%',0x5c:'(',0x5d:')',0xab:'!',0xac:'?',0xad:'.',0xae:'-',0xb4:'’',0xb7:'₽',0xb8:',',0xba:'/'};
export function marketText(r,start,length,prefix=false,capacity=256){
 let out='';
 for(let i=0;i<length;i++){
  const b=r.byte(start+i);
  if(b===255)return out.length&&(!prefix||i+1===length)?out:null;
  if(b===0xfb&&prefix){if(i+1<length)out='';continue}
  if(b===0xfc&&i+1<length&&r.byte(start+i+1)===9){i++;continue}
  const c=b>=187&&b<=212?String.fromCharCode(65+b-187):b>=213&&b<=238?String.fromCharCode(97+b-213):b>=161&&b<=170?String.fromCharCode(48+b-161):b===0xfe&&prefix?'\n':glyph[b];
  if(c==null)return null;out+=c;if(new TextEncoder().encode(out).length>=capacity)return null;
 }
 return prefix?out:null
}
function unpack(r,p,n){
 if(!rom(p,4+n*2)||(p&3)||r.word(p)!==(n<<8|16))return null;
 p+=4;const out=new Uint8Array(n);let at=0;
 while(at<n){const flags=r.byte(p++);for(let bit=128;bit&&at<n;bit>>=1){
  if(!(flags&bit)){out[at++]=r.byte(p++);continue}
  const hi=r.byte(p++),distance=((hi&15)<<8)+r.byte(p++)+1,count=(hi>>4)+3;
  if(distance>at||count>n-at)return null;for(let j=0;j<count;j++,at++)out[at]=out[at-distance];
 }}
 return out
}
export function marketProduct(r,id){
 if(id<0||id>=377)return null;
 if(!id){const detail=marketText(r,0x085e93e0,32),name=marketText(r,0x085e8cf7,16);return detail&&name?{id,name,detail,icon:null}:null}
 const item=products+44*id,desc=r.word(item+20);
 if(r.half(item+14)!==id||!rom(desc,128))return null;
 const name=marketText(r,item,14,false,48),detail=marketText(r,desc,128);if(!name||!detail)return null;
 const a=r.word(icons+id*8),b=r.word(icons+id*8+4);
 if(!rom(a,580)||!rom(b,68)||(a&3)||(b&3)||r.word(a)!==(288<<8|16)||r.word(b)!==(32<<8|16))return null;
 const tiles=unpack(r,a,288),palette=unpack(r,b,32);if(!tiles||!palette)return null;
 const colors=Array.from({length:16},(_,i)=>{const p=palette[2*i]|palette[2*i+1]<<8;return i?[Math.floor((p&31)*255/31),Math.floor((p>>5&31)*255/31),Math.floor((p>>10&31)*255/31),255]:[0,0,0,0]});
 const pixels=new Uint8Array(24*24*4);for(let y=0;y<24;y++)for(let x=0;x<24;x++){const tile=Math.floor(y/8)*3+Math.floor(x/8),pair=tiles[tile*32+(y%8)*4+Math.floor(x%8/2)];pixels.set(colors[pair>>(x%2*4)&15],4*(y*24+x))}
 return{id,name,detail,icon:{width:24,pixels}}
}
function stockScript(r,pc){
 const stock=r.word(shop+8),count=r.byte(shop+12);
 return rom(pc-5,6)&&r.byte(pc-5)===0x86&&r.word(shop)===0x08098f3d&&r.word(shop+4)===0x08589a10&&!r.byte(shop+15)&&count>0&&count<32&&rom(stock,2*(count+1))&&!(stock&1)&&!r.half(stock+count*2)&&[0,1,2,3].every(i=>r.byte(pc-4+i)===(stock>>>(i*8)&255))
}
function printed(r,window,s){
 const p=printer+window*36,end=r.word(p),active=r.byte(p+27),step=r.byte(p+28);
 if(r.byte(p+4)!==window||r.byte(p+5)!==1||end<string4||end>string4+128||active>1||step>2||!active&&(end===string4||r.byte(end-1)!==255))return false;
 s.waiting=step===1||step===2;
 s.message=active&&step===0&&end>string4&&r.byte(end-1)===0xfb?'':marketText(r,string4,end-string4,true);
 return s.message!=null
}
function clerk(r,pc,s){
 const greeting=rom(pc-6,6)&&[0x67,0x21,0x2a,0x27,8,0x66].every((v,i)=>r.byte(pc-6+i)===v);
 const farewell=[0x08271330,0x08271331].includes(pc)&&r.byte(0x03000e40)===1&&stockScript(r,r.word(script+4)-8);
 if(greeting||farewell){if(r.byte(printer+27)&&!task(r,0x08098155))return false;s.mode='speech';if(!printed(r,0,s))return false;if(farewell&&pc===0x08271331)s.waiting=true;return true}
 if(!stockScript(r,pc))return false;
 if(task(r,leaving)||task(r,returning)){s.mode='handoff';s.ready=false;return true}
 if(task(r,counter)){s.mode='counter';s.cursor=r.byte(menu+2);if(s.cursor>2||r.byte(menu+4)!==2||r.byte(printer+27))return false}
 else if(task(r,messaging)&&r.word(printNext)===resumeCounter&&!r.byte(0x0203a140))s.mode='speech';
 else if(r.word(0x0600f804)===0xe215e215&&r.word(0x0600fb80)===0xf203f201&&!r.byte(printer+27)){s.mode='handoff';s.ready=false;return true}
 else return false;
 return printed(r,0,s)
}
function readStock(r,list,s,mask){
 const stock=r.word(shop+8),count=r.byte(shop+12)+1;let rows=0,names=0;
 if(list){rows=r.word(list);names=r.word(shop+24);const visible=r.half(list+14),first=r.half(list+24),row=r.half(list+26);
 if(count!==r.half(list+12)||!visible||visible>8||first+visible>count||row>=visible||!ram(rows,8*count)||rows!==r.word(shop+20)||!ram(names,16*count)||r.word(list+4)!==0x080e003d||r.word(list+8)!==0x080e0115)return false;s.cursor=first+row}
 const index=new Map(),items=[];let machines=false;
 for(let i=0;i<count;i++){const id=r.half(stock+2*i),item=products+44*id,price=r.half(item+16),pocket=r.byte(item+26);
 if(list&&(r.word(rows+i*8)!==names+i*16||r.word(rows+i*8+4)!==(id||0xfffffffe)))return false;
 if(id>=377||index.has(id)||!id&&i!==count-1||id&&(!price||r.half(item+14)!==id||pocket<1||pocket>3))return false;
 if(id&&pocket===3)machines=true;index.set(id,i);items.push({id,price,owned:0})}
 for(let pocket=0;pocket<(machines?3:2);pocket++){const p=pockets+pocket*8,base=r.word(p),size=r.byte(p+4);
 if(size!==[30,16,64][pocket]||!ram(base,size*4))return false;
 for(let i=0;i<size;i++){const id=r.half(base+4*i);if(!id)continue;if(id>=377)return false;if(!index.has(id))continue;const units=r.half(base+4*i+2)^(mask&65535);if(!units||units>99||r.byte(products+id*44+26)!==pocket+1)return false;items[index.get(id)].owned+=units}}
 s.count=count;s.rows=items;return true
}
function buying(r,s,mask){
 let data=r.word(shop+16);if(!ram(data,0x2010))return false;const list=task(r,0x081ae459);if(!list||!readStock(r,list+8,s,mask))return false;
 data+=0x2000;let t=0;
 for(let p=tasks;p<tasks+16*40;p+=40){if(r.byte(p+4)!==1||p===list||r.word(p)===0x081af505)continue;if(t||r.half(p+22)!==(list-tasks)/40)return false;t=p}
 if(!t)return false;const fn=r.word(t),after=r.word(printNext);
 if(fn===closeList){s.mode='handoff';s.ready=false;return true}if(fn===browse){s.mode='browse';return true}
 const selected=s.rows[s.cursor];if(!selected.id||r.half(t+18)!==selected.id)return false;
 if(fn===messaging){if(r.byte(0x0203a140)!==5||![askAmount,askConfirm,deduct,resumeList].includes(after))return false;
 if(!r.byte(printer+5*36+27)&&after===askAmount){s.mode='handoff';s.ready=false;return true}
 s.mode='printing';if(!printed(r,5,s))return false;if(after===askAmount||after===resumeList)return true}
 else if(fn===chooseAmount){s.mode='quantity';const n=marketText(r,products+44*selected.id,14,false,48),detail=marketText(r,0x085e93ef+2,64);if(!n||!detail)return false;s.message=n+detail}
 else if(fn===yesNo&&r.word(0x0203a138)===0x080e0edd&&r.word(0x0203a13c)===resumeList&&r.byte(menu+4)===1){s.mode='confirm';s.choice=r.byte(menu+2);if(s.choice>1||!printed(r,5,s))return false}
 else if(fn===receipt){s.mode='receipt';s.waiting=true;s.message=marketText(r,0x085e94c5,64);if(!s.message)return false}
 else return false;
 s.quantity=r.half(t+10);s.limit=r.byte(data+10);s.total=r.word(data);
 return s.quantity>0&&s.quantity<=s.limit&&s.limit<=99&&s.total===selected.price*s.quantity
}
export function observeMarket(r,advanced=r?.advanced){
 if(!r||r.crc32!==0x1f1c08fb||!r.byte(0x03000f2c))return null;
 const cb=r.word(0x030022c4),reload=cb===0x080860c9||cb===0x080860f5;
 if(![field,buy,loading].includes(cb)&&!reload||![0x08427150,0x08448f98,0x084490d8,0x08449218].includes(r.word(0x02037318)))return null;
 const save=r.word(0x03005d8c),player=r.word(0x03005d90);if(!ram(save,0x494)||!ram(player,0xb0))return null;
 const mask=r.word(player+0xac),money=(r.word(save+0x490)^mask)>>>0;if(money>999999)return null;
 const s={kind:'market',mode:'handoff',frame:r.frame,money,choice:-1,ready:!(r.byte(0x02037fdb)&128),neutral:!r.half(0x030022ec),message:'',cursor:0,count:0,rows:[],quantity:0,limit:0,total:0,waiting:false,returnStep:0},pc=r.word(script);
 if(cb===field)return clerk(r,pc,s)?s:null;
 if(!stockScript(r,pc))return null;
 if(reload){const stage=r.byte(0x030026f8),after=r.word(0x03005dac);if(!advanced||stage>3||cb===0x080860c9&&(stage||!task(r,0x081ae459))||(stage<3?after!==0x080dfce1:after||!task(r,returning)))return null;s.mode='browse';s.ready=false;s.returnStep=cb===0x080860c9?1:2+stage;if(!readStock(r,0,s,mask))return null}
 else if(cb===loading){s.ready=false;return s}
 else if(!buying(r,s,mask))return null;
 return s
}
export function marketKey(s,t){
 if(!s?.ready||!s.neutral||s.mode==='handoff')return 0;
 if(['speech','printing','receipt'].includes(s.mode))return t.type==='continue'?1:0;
 if(t.type==='back')return 2;
 if(t.type==='adjust'&&s.mode==='quantity')return ({'-10':32,'10':16,'-1':128,'1':64})[t.delta]||0;
 if(t.type==='review'&&s.mode==='quantity')return 1;
 const cap=s.mode==='counter'?3:s.mode==='confirm'?2:s.mode==='browse'?s.rows.length:0,goal=t.index;
 if(t.type!=='row'||!Number.isInteger(goal)||goal<0||goal>=cap)return 0;
 const pos=s.mode==='confirm'?s.choice:s.cursor;return pos===goal?1:goal<pos?64:128
}

// Exact MarketHUD.arrange/layoutSubviews CGRect equations. Available layout
// is supplied by the caller; coordinates are relative to the HUD frame.
export function marketLayout(available,mode,backHidden=false,count=1){
 const width=Math.max(0,available.width-16),w=Math.min(600,width),x=available.x+8+(width-w)/2,top=available.y+3,bottom=available.y+available.height-3,room=bottom-top-48;
 const rect=(x,y,width,height)=>({x,y,width,height});
 const right=backHidden?x+w-18:x+w-48,walletWidth=Math.min(130,w*.38);
 const bandHeight=Math.min(84,Math.max(56,room*.24)),bandY=bottom-bandHeight;
 const o={space:rect(x,top,w,bottom-top),sign:rect(x,top,w,46),store:rect(x+14,top+11,23,23),back:rect(x+w-48,top,46,44),wallet:rect(right-walletWidth,top,walletWidth,44),name:rect(x+44,top,Math.max(1,right-walletWidth-x-46),44),band:rect(x,bandY,w,bandHeight)};
 if(['speech','counter'].includes(mode)){const h=Math.min(60,(room-bandHeight)/3),w2=Math.min(194,w*.57);o.actions=Array.from({length:3},(_,i)=>rect(x+w-w2,bandY-(3-i)*h,w2,h))}
 else if(mode==='browse'){
  o.headings=[rect(x+15,top+48,w-155,22),rect(x+w-151,top+48,60,22),rect(x+w-88,top+48,72,22)];
  o.scroll=rect(x,top+71,w,Math.max(1,bandY-top-73));o.rowHeight=Math.min(62,Math.max(44,o.scroll.height/Math.max(1,count)));
 }else{
  const buttonHeight=Math.min(60,Math.max(44,room*.22)),gap=Math.min(14,Math.max(2,(room-buttonHeight-bandHeight-66)/5)),height=Math.min(123,room-bandHeight-buttonHeight-2*gap),y=top+48+(room-height-bandHeight-buttonHeight)/2-gap;
  o.ticket=rect(x,y,w,height);o.band.y=y+height+gap;const controlsY=o.band.y+bandHeight+gap,meter=w>=358?Math.min(96,w*.19):0,step=Math.min(78,Math.max(46,(w-124-meter)/4));
  o.adjustments=Array.from({length:4},(_,i)=>rect(x+step*i+(i>=2?meter:0),controlsY+(buttonHeight-44)/2,step-2,44));
  o.amount=rect(x+step*2,controlsY,meter,buttonHeight);o.review=rect(x+step*4+meter,controlsY,w-step*4-meter,buttonHeight);
  o.answers=[0,1].map(i=>rect(x+i*w/2,controlsY,w/2,buttonHeight));
 }
 return o
}

// MarketMenu.sample retains only immutable cartridge products, and carries
// closing-list focus only through the exact successive return callbacks.
export class MarketClock {
 constructor(){this.products=new Map();this.reset()}
 reset(){this.page=null;this.frame=null}
 clear(){this.reset();this.products.clear()}
 observe(r){
  if(r?.frame!=null&&this.frame===r.frame)return this.page;
  const advanced=this.frame!=null&&((this.frame+1)>>>0)===r?.frame;
  this.frame=r?.frame;
  const s=observeMarket(r,advanced);if(!s){this.page=null;return null}
  const old=this.page;
  if(s.mode==='handoff'){
   if(!old||old.returnStep){this.page=null;return null}
   return this.page={...old,ready:false,neutral:false,frame:s.frame}
  }
  const rows=[];for(const item of s.rows){let p=this.products.get(item.id);if(!p){p=marketProduct(r,item.id);if(!p){this.page=null;return null}this.products.set(item.id,p)}rows.push({...p,...item})}
  if(s.returnStep){if(!old||old.mode!=='browse'||old.ready||old.money!==s.money||rows.length!==old.rows.length||rows.some((p,i)=>p.id!==old.rows[i].id||p.owned!==old.rows[i].owned||p.price!==old.rows[i].price)||(!old.returnStep?s.returnStep!==1:s.returnStep<old.returnStep)){this.page=null;return null}s.cursor=old.cursor}
  return this.page={...s,rows}
 }
}
export class MarketChoice{
 constructor(){this.clear()}
 clear(){this.target=null;this.mode=null;this.held=false;this.tapped=false;this.release=false;this.remaining=0}
 request(s,t){
  if(!s?.ready)return;
  if(t.type==='hold'){this.held=!!t.down&&['speech','printing','receipt'].includes(s.mode);if(this.held)this.tapped=true;this.mode=s.mode;return}
  if(t.type==='continue'&&['speech','printing','receipt'].includes(s.mode)){this.tapped=true;this.mode=s.mode;return}
  this.target=t;this.mode=s.mode;this.remaining=90;
 }
 step(s,manual){
  if(!s?.ready||manual){this.clear();return manual}
  if(this.mode&&this.mode!==s.mode){this.clear();return 0}
  if(this.release){this.release=false;return 0}
  if(['speech','printing','receipt'].includes(s.mode)&&(this.tapped||this.held)){this.tapped=false;this.release=!this.held;return 1}
  if(!this.target||this.remaining--<=0){this.clear();return 0}
  const key=marketKey(s,this.target);if(!key)return 0;
  this.release=true;if([1,2].includes(key)||this.target.type==='adjust')this.target=null;
  return key
 }
}
