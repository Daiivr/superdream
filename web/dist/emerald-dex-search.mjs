// Literal browser translation of Superdream DexSearch.c and DexSearch.swift.
// Copyright 2026 Anshu Chimala/contributors; PolyForm Noncommercial 1.0.0.
// The cartridge owns the query/results, never filter a copy of its save.
const TASK=0x03005e00,VIEW=0x02039b4c,CB=0x030022c4,HINTS=0x0856ed30,PARAM=0x0856efc8,NAMES=0x083185c8,HOENN=0x0831d94c,NATIONAL=0x0831dc82,ENTRIES=0x0856b5b0,PRINTS=0x0856e694;
const ram=(p,n)=>p>=0x02000000&&p<=0x02040000-n&&!(p&3);
const child=r=>{const id=r.half(TASK+8);return id>0&&id<16?TASK+id*40:0};
const unlocked=r=>{const a=r.word(0x03005d8c),b=r.word(0x03005d90);return ram(a,0x142a)&&ram(b,0x1b)&&r.byte(b+0x1a)===0xda&&r.half(a+0x139c+2*0x46)===0x302&&!!(r.byte(a+0x1270+Math.floor(0x896/8))&64)};
const text=(r,read,p,n)=>p>=0x08000000&&p<=0x09000000-n?read(r,p,n):null;
const listing=s=>['results','shortcuts','entry'].includes(s.mode);
const form=s=>['tabs','fields'].includes(s.mode);
export const enabledField=(s,i)=>form(s)&&s.tab!==2&&Number.isInteger(i)&&i>=0&&i<=6&&(s.tab===0||i>=4)&&(i!==5||s.canSwitch);
function readForm(r,p,s,read){
 const t=child(r);if(!t)return false;if(!r.byte(t+4)){if(r.word(t)!==0x080c1d71)return false;s.mode='leaving';return true}
 const fn=r.word(t),data=t+8;let help=0;s.tab=r.half(data);s.field=r.half(data+2);if(s.tab>2||s.field>6)return false;s.canSwitch=unlocked(r);
 for(let i=0;i<6;i++){const desc=PARAM+8*i,line=r.half(data+2*r.byte(desc+4)),top=r.half(data+2*r.byte(desc+5)),count=r.byte(desc+6);if(line>=6||line+top>=count||top&&top+6>count)return false;s.values[i]=line+top}
 switch(fn){
 case 0x080c12e1:s.values[4]=r.half(p+0x618);s.values[5]=r.half(p+0x614);if(s.values[4]>5||s.values[5]>1)return false;
 case 0x080c1571:case 0x080c15b1:s.mode='tabs';help=r.word(HINTS+8*s.tab);break;
 case 0x080c16cd:case 0x080c170d:case 0x080c1b65:case 0x080c1bcd:
  if(s.tab===2||s.tab===1&&s.field<4||s.field===5&&!s.canSwitch)return false;s.mode=[0x080c1b65,0x080c1bcd].includes(fn)?'options':'fields';help=r.word(HINTS+24+12*s.field);
  if(s.mode==='options'){if(s.field===6)return false;const table=r.word(PARAM+8*s.field),detail=r.word(table+8*s.values[s.field]);if(r.byte(detail)!==255)help=detail}break;
 case 0x080c19a5:case 0x080c1a4d:s.mode='searching';help=0x085e875b;break;
 case 0x080c1ab9:s.count=r.half(p+0x60c);if(s.count>(s.values[5]?386:202))return false;s.mode=s.count?'complete':'empty';help=s.count?0x085e8773:0x085e8785;break;
 case 0x080c1d39:case 0x080c1d71:s.mode='leaving';return true;
 default:return false}
 if(s.values[5]&&!s.canSwitch)return false;
 s.ready=[0x080c15b1,0x080c170d,0x080c1bcd,0x080c1ab9].includes(fn);
 s.help=text(r,read,help,96);return !!s.help
}
function choices(r,s,read){let result=[];for(let f=0;f<(s.canSwitch?6:5);f++){const desc=PARAM+8*f,table=r.word(desc),n=r.byte(desc+6);if(n<1||n>18)return null;const rows=[];for(let i=0;i<n;i++){const label=text(r,read,r.word(table+8*i+4),24);if(!label)return null;rows.push(label)}if(s.values[f]>=n)return null;result.push(rows)}return result}
function rows(r,p,s,read){const ids=new Uint16Array(387);for(let i=1;i<=411;i++){if(i>251&&i<277)continue;const n=r.half(NATIONAL+2*(i-1));if(!n||n>386||ids[n])return null;ids[n]=i}
 const result=[];for(let i=0;i<s.count;i++){const n=r.half(p+4*i),flags=r.byte(p+4*i+2)&3;if(!n||n>386||!ids[n]||!(flags&1))return null;const id=ids[n];ids[n]=0;const number=s.national?n:r.half(HOENN+2*(id-1)),name=text(r,read,NAMES+id*11,11);if(number<1||number>(s.national?386:202)||!name)return null;result.push({index:i,number,species:id,caught:flags===3,name})}return result}
function entry(r,p,s,row,read){const foot=r.word(PRINTS+4*row.species);if(foot<0x08000000||foot>0x08ffffe0||!r.valid(foot,32))return null;const footprint=Array.from(r.copy(foot,32));if(!row.caught)return{footprint};const a=ENTRIES+32*r.half(p+4*s.cursor),category=text(r,read,a,12),description=text(r,read,r.word(a+16),192);return category&&description?{footprint,category,text:description,inches:Math.floor((Math.floor(r.half(a+12)*10000/254)+5)/10),tenthsLb:Math.floor((Math.floor(r.half(a+14)*100000/4536)+5)/10)}:null}
function focusPortrait(r,p,s,row,icon){if(!s.ready||!row)return null;const detail=s.mode==='entry';for(let i=0;i<(detail?1:4);i++){const id=detail?r.half(child(r)+16):r.half(p+0x61e+2*i);if(id>=64)continue;const sp=0x02020630+68*id;if(!detail&&(r.half(sp+50)!==row.species||r.half(sp+38)))continue;if((r.byte(sp+62)&5)===1){const pixels=icon(r,sp,3);if(pixels)return pixels}}return null}
export function observeDexSearch(r,read,icon){
 if(r.word(CB)!==0x080bb775||!r.byte(TASK+4))return null;const fn=r.word(TASK),p=r.word(VIEW);if(fn!==0x080bbd1d&&(fn<0x080bbe71||fn>0x080bc47d)||!ram(p,0x664))return null;
 const s={kind:'dex-search',frame:r.frame,mode:'',tab:0,field:0,count:0,cursor:0,menu:-1,order:0,values:[0,0,0,0,0,0],national:false,canSwitch:false,ready:false,neutral:!r.half(0x030022ec)&&!(r.byte(0x02037fdb)&128),help:''};
 if(fn===0x080bbd1d){if(!readForm(r,p,s,read))return null}
 else{const mode=r.half(p+0x612);s.national=mode===1;s.order=r.half(p+0x616);s.count=r.half(p+0x60c);s.cursor=r.half(p+0x60e);if(mode>1||s.order>5||s.count>(mode?386:202)||s.cursor>=s.count||!(r.byte(p+4*s.cursor+2)&1))return null;s.mode='results';
 switch(fn){case 0x080bbe71:case 0x080bc0a9:break;case 0x080bbeb9:s.ready=!r.half(p+0x652);break;case 0x080bc0f9:s.mode='shortcuts';s.menu=r.byte(p+0x650);if(s.menu>4)return null;s.ready=r.half(p+0x652)===96;break;case 0x080bc2d5:s.mode='entry';break;case 0x080bc361:{const t=child(r);if(!t)return null;const sub=r.word(t);if(!r.byte(t+4)){if(sub!==0x080bf071)return null;break}s.tab=r.byte(p+0x64d);if(s.tab>3||![0x080bea25,0x080bedf5,0x080bf039,0x080bf071].includes(sub))return null;s.mode='entry';s.ready=sub===0x080bedf5;break}case 0x080bc3dd:case 0x080bc47d:s.mode='leaving';break;default:return null}}
 if(s.mode==='leaving')return {...s,transition:true};s.ready=s.ready&&s.neutral;s.choices=choices(r,s,read);if(!s.choices)return null;
 if(listing(s)){s.rows=rows(r,p,s,read);if(!s.rows)return null;const row=s.rows[s.cursor];s.portrait=focusPortrait(r,p,s,row,icon);if(s.mode==='entry'){s.entry=entry(r,p,s,row,read);if(!s.entry)return null}}
 return s
}
export const isSearchForm=form;
export const isSearchListing=listing;
export function searchIntent(s,target){
 if(!s?.ready)return false;const i=target.index;
 switch(target.type){case 'viewer':return s.mode==='entry'&&i>=0&&i<=3&&!(i===2&&!s.rows[s.cursor].caught);case 'tab':return form(s)&&i>=0&&i<=2;case 'field':return enabledField(s,i);case 'option':return s.mode==='options'&&i>=0&&i<s.choices[s.field].length;case 'acknowledge':return ['complete','empty'].includes(s.mode);case 'result':return s.mode==='results'&&i>=0&&i<s.rows.length;case 'shortcut':return s.mode==='shortcuts'&&i>=0&&i<=4;case 'searchAgain':case 'menu':return s.mode==='results';case 'previous':return s.mode==='entry'&&s.cursor>0;case 'next':return s.mode==='entry'&&s.cursor+1<s.count;case 'back':return form(s)||s.mode==='options'||listing(s);default:return false}
}
export function searchKey(s,t){
 const i=t.index,choose=(current,target)=>current===target?{key:1,finish:true}:{key:current<target?128:64,finish:false},tap=(key,finish=true)=>({key,finish});
 if(!s?.ready)return tap(0,false);
 switch(t.type){
 case 'tab':case 'viewer':if(s.mode==='fields')return tap(2,false);return s.tab!==i?tap(s.tab<i?16:32,false):tap(1);
 case 'field':if(s.mode==='tabs')return tap(1,false);if(s.field===2&&i===3)return tap(16,false);if(s.field===3&&i===2)return tap(32,false);return choose(s.field,i);
 case 'option':return choose(s.values[s.field],i);case 'shortcut':return choose(s.menu,i);
 case 'result':{const delta=i-s.cursor,fromEnd=s.count-1-i,jump=Math.min(i,fromEnd)+35<=Math.abs(delta);if(s.mode==='shortcuts'){const shortcut=jump?(i<=fromEnd?1:2):0;return s.menu!==shortcut?choose(s.menu,shortcut):tap(1,false)}if(jump)return tap(8,false);if(delta&&(Math.abs(delta)>=4||i===0||i===s.count-1))return tap(delta<0?32:16,false);return choose(s.cursor,i)}
 case 'acknowledge':return tap(1);case 'back':return tap(2);case 'searchAgain':return s.mode==='shortcuts'?tap(2,false):tap(4);case 'menu':return tap(8);case 'previous':return tap(64);case 'next':return tap(128);default:return tap(0)
 }
}
export class SearchChoice{
 constructor(){this.clear()}
 clear(){this.pending=null;this.remaining=0;this.pressing=0;this.held=0;this.mode=null}
 request(s,t){if(searchIntent(s,t)){this.pending={...t};this.remaining=listing(s)?900:180;this.mode=s.mode;this.pressing=0;return true}return false}
 step(s,manual=0){if(!s||s.kind!=='dex-search'||s.transition||manual){this.clear();return manual}if(this.mode!==s.mode){const p=this.pending,last=this.mode;this.pressing=0;if(p&&!(p.type==='tab'&&s.mode==='tabs'&&last==='fields'||p.type==='field'&&s.mode==='fields'&&last==='tabs'||p.type==='result'&&((s.mode==='shortcuts'&&last==='results')||(s.mode==='results'&&last==='shortcuts'))||p.type==='searchAgain'&&s.mode==='results'&&last==='shortcuts'))this.pending=null;this.mode=s.mode}
 if(!s.ready)this.pressing=0;if(this.pressing&&this.held<6){this.held++;return this.pressing}this.pressing=0;if(!this.pending||this.remaining--<=0){this.pending=null;return 0}
 const {key,finish}=searchKey(s,this.pending);if(!key)return 0;if(finish)this.pending=null;this.pressing=key;this.held=1;return key
 }
}
