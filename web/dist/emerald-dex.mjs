// Original Superdream Emerald IndexBook.c and IndexBook.swift.
// Copyright 2026 Anshu Chimala/contributors; PolyForm Noncommercial 1.0.0.
// Exact BPEE revision, local read-only state. Undiscovered records are never disclosed.
const TASK=0x03005e00,VIEW=0x02039b4c,CB=0x030022c4,HOENN=0x0831d94c,NATIONAL=0x0831dc82,NAMES=0x083185c8,ENTRIES=0x0856b5b0,PRINTS=0x0856e694,FRONTS=0x0830a18c,PALETTES=0x08303678;
const validID=id=>id>=1&&id<=251||id>=277&&id<=411;
const ram=(p,n)=>!(p&3)&&p>=0x02000000&&p<=0x02040000-n;
const rom=(r,p,n)=>p>=0x08000000&&r.valid(p,n);
const glyphs={0:' ',0x1b:'é',0x5c:'(',0x5d:')',0xad:'.',0xae:'-',0xb4:'’',0xb5:'♂',0xb6:'♀',0xb8:',',0xfe:' '};
function decode(r,a,n){
 if(!rom(r,a,n))return null;let s='';
 for(let i=0;i<n;i++){const b=r.byte(a+i);if(b===255)return s||null;if(b===0xfe&&s.endsWith('-'))continue;let c=b>=0xbb&&b<=0xd4?String.fromCharCode(65+b-0xbb):b>=0xd5&&b<=0xee?String.fromCharCode(97+b-0xd5):b>=0xa1&&b<=0xaa?String.fromCharCode(48+b-0xa1):glyphs[b];if(c===undefined)return null;s+=c}return null
}
const fn=r=>r.word(TASK),active=(r,p)=>!!r.byte(p+4);
function surveyState(r,leaving=false){
 const a=r.word(0x03005d8c),b=r.word(0x03005d90);if(!ram(a,0x3b55)||!ram(b,0x8d))return null;
 let marks=[];for(let i=0;i<49;i++){let seen=r.byte(b+0x5c+i),caught=r.byte(b+0x28+i);if(seen!==r.byte(a+0x988+i)||seen!==r.byte(a+0x3b24+i)||(caught&~seen))return null;for(let bit=0;bit<8&&i*8+bit<386;bit++)marks.push((seen>>bit&1)+(caught>>bit&1))}
 if(r.byte(b+0x1a)!==0xda){let n=[];for(let i=0;i<202;i++){const j=r.half(0x0831dfb8+2*i);if(j<1||j>386)return null;n.push(marks[j-1])}marks=n}
 return{kind:'dex',mode:'survey',frame:r.frame,ready:false,neutral:false,leaving,marks,national:marks.length===386,seen:marks.filter(x=>x>0).length,caught:marks.filter(x=>x===2).length,count:0}
}
function snapshot(r){
 if(r.word(CB)!==0x080bb775||!active(r,TASK))return null;const p=r.word(VIEW),f=fn(r);
 if(!ram(p,0x664))return null;
 if(f===0x080bb78d&&r.byte(0x030026f8)<=3)return surveyState(r);
 const mode=r.half(p+0x612),count=r.half(p+0x60c),cursor=r.half(p+0x60e),seen=r.half(p+0x61a),caught=r.half(p+0x61c),order=r.half(p+0x616);
 if(mode>1||order>5||count>(mode?386:202)||cursor>=count||seen>386||caught>seen)return null;
 const neutral=!r.half(0x030022ec)&&!(r.byte(0x02037fdb)&128);
 let s={kind:'dex',mode:'list',frame:r.frame,p,count,cursor,seen,caught,order,national:mode===1,menu:-1,ready:false,neutral,leaving:false,detail:false,tab:-1};
 switch(f){
 case 0x080bb78d:case 0x080bba29:break;
 case 0x080bb7d5:s.ready=neutral&&!r.half(p+0x652);break;
 case 0x080bba79:s.menu=r.byte(p+0x650);if(s.menu>3)return null;s.ready=neutral&&r.half(p+0x652)===80;break;
 case 0x080bbbf5:s.detail=true;break;
 case 0x080bbc75:{const id=r.half(TASK+8);if(!id||id>=16)return null;const child=TASK+id*40;if(!active(r,child))break;const sub=r.word(child);
 // Area, Cry, Size and search use separate original viewers. Until ported,
 // show the actual cartridge display, never pretend the entry overlay owns them.
 if(![0x080bea25,0x080bedf5,0x080bf039,0x080bf071].includes(sub)||r.byte(p+0x64d)>3)return null;
 s.detail=true;s.ready=neutral&&sub===0x080bedf5;break}
 case 0x080bbde9:s.leaving=true;break;
 default:return null
 }
 if(s.detail){s.mode='detail';s.tab=r.byte(p+0x64d);if(s.tab>3)return null}
 return s
}
function rows(r,s){
 const ids=new Uint16Array(387);for(let id=1;id<=411;id++){if(!validID(id))continue;const n=r.half(NATIONAL+2*(id-1));if(n<1||n>386||ids[n])return null;ids[n]=id}
 const first=s.national?r.half(s.p):1;if(s.national&&!s.order&&(!(r.byte(s.p+2)&1)||!(r.byte(s.p+4*(s.count-1)+2)&1)))return null;
 const result=[];for(let i=0;i<s.count;i++){const n=r.half(s.p+4*i),flags=r.byte(s.p+4*i+2)&3;if(n<1||n>386||flags===2)return null;const id=ids[n],number=s.national?n:r.half(HOENN+2*(id-1));if(number<1||number>(s.national?386:202)||(!s.order&&number!==i+first))return null;
 const name=flags&1?decode(r,NAMES+id*11,11):'';if(flags&1&&!name)return null;result.push({index:i,number,species:flags&1?id:0,name,caught:flags===3})}
 return result
}
export function unpack(r,p,length){
 if(!rom(r,p,4)||(p&3)||r.byte(p)!==0x10||r.word(p)>>>8<length)return null;p+=4;
 const out=new Uint8Array(length);let i=0;
 while(i<length){if(!rom(r,p,1))return null;const bits=r.byte(p++);for(let mask=128;mask&&i<length;mask>>=1){if(!rom(r,p,1))return null;const b=r.byte(p++);if(bits&mask){if(!rom(r,p,1))return null;const back=1+(b&15)*256+r.byte(p++);if(back>i)return null;for(let j=0;j<(b>>4)+3&&i<length;j++,i++)out[i]=out[i-back]}else out[i++]=b}}
 return out
}
const cache=new Map();
export function clearDexPortraits(){cache.clear()}
function portrait(r,id){
 if(cache.has(id))return cache.get(id);const data=unpack(r,r.word(FRONTS+id*8),2048),colors=unpack(r,r.word(PALETTES+id*8),32);if(!data||!colors)return null;
 const palette=[];for(let i=0;i<16;i++){const rgb=colors[2*i]+256*colors[2*i+1];palette.push([Math.floor((rgb&31)*255/31),Math.floor((rgb>>5&31)*255/31),Math.floor((rgb>>10&31)*255/31),i?255:0])}
 const pixels=new Uint8Array(4096*4);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const ix=(Math.floor(y/8)*8+Math.floor(x/8))*32+(y%8)*4+Math.floor(x%8/2);pixels.set(palette[data[ix]>>(4*(x&1))&15],(y*64+x)*4)}
 const out={width:64,pixels};cache.set(id,out);return out
}
function entry(r,row){
 if(!row.species)return null;const ptr=r.word(PRINTS+4*row.species);if(!rom(r,ptr,32))return null;const footprint=Array.from(r.copy(ptr,32));if(!row.caught)return{footprint,unknownCategory:(decode(r,0x085e86b8,32)||"UNKNOWN").toUpperCase()};
 const a=ENTRIES+32*r.half(NATIONAL+2*(row.species-1)),category=decode(r,a,12),text=decode(r,r.word(a+16),192);
 if(!category||!text)return null;return{footprint,category,text,inches:Math.floor((Math.floor(r.half(a+12)*10000/254)+5)/10),tenthsLb:Math.floor((Math.floor(r.half(a+14)*100000/4536)+5)/10)}
}
export function observeDex(r){
 const cb=r.word(CB);
 if(cb!==0x080bb775){
  if(![0x080bb535,0x08086195,0x080860f5].includes(cb)||r.word(0x03005df4)!==0x0809fbb5||r.byte(0x030026f8)>3)return null;
  if(cb===0x08086195&&fn(r)!==0x080bbde9)return null;
  if(cb===0x080860f5&&![0x080af6a5,0x0809fa01].includes(r.word(0x03005db0))){if(r.word(0x03005db0)||!Array.from({length:16},(_,i)=>TASK+i*40).some(p=>active(r,p)&&r.word(p)===0x080af661))return null}
  return surveyState(r,cb!==0x080bb535)
 }
 const s=snapshot(r);if(!s||s.mode==='survey')return s;const list=rows(r,s);if(!list||s.detail&&!list[s.cursor].species)return null;
 s.rows=list;s.region=s.national?'NATIONAL':'HOENN';s.heading=s.region+(s.order?' · '+['','A–Z','HEAVIEST','LIGHTEST','TALLEST','SMALLEST'][s.order]:'');
 s.portraits={};for(const row of list)if(row.species){const pic=portrait(r,row.species);if(pic)s.portraits[row.species]=pic}
 if(s.detail){s.entry=entry(r,list[s.cursor]);if(!s.entry)return null}
 delete s.p;return s
}
export function dexKey(s,t){
 if(!s.ready||!s.neutral||s.leaving)return 0;
 if(t.type==='back')return 2;if(t.type==='menu'&&!s.detail&&s.menu<0)return 8;
 if(t.type==='previous'&&s.detail)return s.rows.slice(0,s.cursor).some(x=>x.species)?64:0;
 if(t.type==='next'&&s.detail)return s.rows.slice(s.cursor+1).some(x=>x.species)?128:0;
 if(t.type==='viewer'&&s.detail&&[0,1,2,3].includes(t.index)&&(t.index!==2||s.rows[s.cursor].caught))return s.tab===t.index?1:s.tab<t.index?16:32;
 if(t.type==='shortcut'&&s.menu>=0&&t.index>=0&&t.index<=3)return s.menu===t.index?1:s.menu<t.index?128:64;
 if(t.type==='row'&&!s.detail&&t.index>=0&&t.index<s.count){if(t.jump!==null&&t.jump!==undefined){if(s.menu<0)return 8;return s.menu===t.jump?1:s.menu<t.jump?128:64}
  if(s.menu>=0)return 0;const d=t.index-s.cursor;if(!d)return s.rows[t.index].species?1:0;return Math.abs(d)>=4||t.index===0||t.index===s.count-1?d<0?32:16:d<0?64:128}
 return 0
}
export function dexIntent(s,t){
 if(t.type!=='row'||s.detail||!s.rows?.[t.index])return t;
 const end=s.count-1-t.index,faster=Math.min(t.index,end)+35<=Math.abs(s.cursor-t.index);
 return{...t,jump:faster?(t.index<=end?1:2):s.menu>=0?0:null,order:s.order,national:s.national}
}
