// Direct translation of NavPages.c owner/menu/member/ranking/roster/portrait
// and NavPages.swift input, condition pages. Original Superdream copyright
// 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
const ram=(r,p,n)=>!(p&3)&&p>=0x02000000&&p<=0x02040000-n&&r.valid(p,n);
const flag=(r,p,id)=>id<0x900&&!!(r.byte(p+0x1270+(id>>>3))&(1<<(id%8)));
export const categories=['Cool','Beauty','Cute','Smart','Tough'];
const headings=['Party Pokémon','Search','Cancel',...categories,'Cancel'];
const orders=['GAEM','GAME','GEAM','GEMA','GMAE','GMEA','AGEM','AGME','AEGM','AEMG','AMGE','AMEG','EGAM','EGMA','EAGM','EAMG','EMGA','EMAG','MGAE','MGEA','MAGE','MAEG','MEGA','MEAG'];
function owner(r){
 if(r.word(0x030022c4)!==0x081c7401||r.word(0x080000ac)!==0x45455042||r.byte(0x080000bc))return null;
 const root=r.word(0x0203cf40),save=r.word(0x03005d8c);if(!ram(r,root,92)||!ram(r,save,0x31b0)||!flag(r,save,0x862))return null;
 let task=0x03005e00;for(;task<0x03006080;task+=40)if(r.byte(task+4)===1&&r.word(task)===0x081c742d)break;if(task===0x03006080)return null;
 const phase=r.half(task+8),id=r.word(root+4),handler=r.word(root);if(phase<2||phase>4||id>14||handler!==r.word(0x0861f3f0+28*id))return null;
 let data,fn,mode;
 if(handler===0x081c941d){data=r.word(root+20);if(!ram(r,data,16))return null;const menu=r.half(data);fn=r.word(data+12);
 if(menu===3&&[0x081c963d,0x081c9799,0x081c97bd].includes(fn))mode='condition';else if(menu===4&&[0x081c96fd,0x081c97a5,0x081c97bd].includes(fn))mode='categories';else return null}
 else if(handler===0x081cd071){data=r.word(root+60);if(!ram(r,data,0x678c)||!ram(r,r.word(root+64),0x1830))return null;fn=r.word(data+0x6304);if(![0x081cd08d,0x081cd111,0x081cd19d].includes(fn)||![7,9].includes(id))return null;mode=id===7?'party':'stats'}
 else if(handler===0x081cab25){data=r.word(root+36);if(!ram(r,data,28)||id!==11||(fn=r.word(data+24))!==0x081cacb9)return null;mode='check'}
 else if(handler===0x081cefdd){data=r.word(root+44);if(!ram(r,data,36))return null;fn=r.word(data);if(![0x081cf011,0x081cf031,0x081cf0b1,0x081cf0b9].includes(fn)||![8,10].includes(id))return null;mode='ranking'}
 else return null;return {root,save,phase,id,data,fn,mode}
}
function name(r,p,length,text){if(p<0x02000000||p>0x02040000-length||!r.valid(p,length))return null;const valid=b=>b===0||b===0x1b||b>=187&&b<=238||b>=161&&b<=170||[0xab,0xac,0xad,0xae,0xb0,0xb4,0xb5,0xb6,0xb8,0xba].includes(b);for(let i=0;i<length;i++){const b=r.byte(p+i);if(b===255)break;if(!valid(b))return null}return text(r,p,length,{trainer:true})}
function label(r,p,text){return p>=0x08000000&&p<0x08ffffa0?text(r,p,96):null}
export function readNavMember(r,slot,text){
 const box=r.byte(slot),index=r.byte(slot+1);let p,place;
 if(box===14){if(index>=6||index>=r.byte(0x020244e9))return null;p=0x020244ec+100*index;place='In party'}
 else {const pc=r.word(0x03005d94);if(box>=14||index>=30||!ram(r,pc,0x83d0))return null;place=name(r,pc+0x8344+box*9,8,text);if(!place)return null;p=pc+4+80*(box*30+index)}
 if((r.byte(p+19)&7)!==2)return null;const nickname=name(r,p+8,10,text);if(!nickname)return null;
 const pid=r.word(p),mask=pid^r.word(p+4),order=orders[pid%24],data=Array.from({length:12},(_,i)=>(r.word(p+32+4*i)^mask)>>>0);
 if((data.reduce((a,v)=>a+(v>>>16)+(v&65535),0)&65535)!==r.half(p+28))return null;
 const g=3*order.indexOf('G'),e=3*order.indexOf('E'),species=data[g]&65535;if(!species||species>411||species>251&&species<277)return null;
 const info=0x083203cc+28*species,ratio=r.byte(info+16),gender=ratio===255?0:ratio===254||(pid&255)<ratio?2:1;let level;
 if(box===14)level=r.byte(p+84);else{const curve=r.byte(info+19);if(curve>5)return null;level=1;while(level<100&&data[g+1]>=r.word(0x0831f72c+4*(curve*101+level+1)))level++}
 if(level<1||level>100)return null;
 // EV block bytes 6 through 11 (five contest values and sheen).
 const values=Array.from({length:6},(_,i)=>(data[e+((i+6)>>>2)]>>>(8*((i+6)&3)))&255);
 return {name:nickname,place,species,rank:r.half(slot+2),level,gender,traits:values.slice(0,5),sheen:values[5],marks:r.byte(p+27)&15}
}
function portrait(r,icon){for(let p=0x02020630;p<0x02020630+64*68;p+=68){if((r.byte(p+62)&5)===1&&r.half(p+2)>>>14===3&&r.word(p+28)===0x081ced11){const art=icon(r,p,3);if(art)return art}}return null}
export function observeNavCondition(r,text,icon){
 const o=owner(r);if(!o)return null;let s={kind:'nav-condition',frame:r.frame,mode:o.mode,prompt:o.mode,ready:o.phase===3,neutral:!r.half(0x030022ec),closing:false,rows:[],first:0,cursor:0,count:0,member:0,category:0,marks:0,traits:[],sheen:0};
 if(o.mode==='condition'||o.mode==='categories'){
  const type=r.half(o.data);s.count=type===3?3:6;s.cursor=r.half(o.data+2);if(s.cursor>=s.count)return null;s.closing=![0x081c963d,0x081c96fd].includes(o.fn);s.ready&&=!s.closing;
  for(let i=0;i<s.count;i++){const id=r.byte(0x0861fc59+type*6+i);if(id<5||id>13)return null;const n=headings[id-5];s.rows.push({name:n});if(i===s.cursor){s.caption=label(r,r.word(0x086202d4+4*id),text);if(!s.caption)return null}}
  s.title=type===3?'Condition':'Condition search';return s
 }
 if(o.phase===4||o.fn===0x081cf011)return {...s,mode:'opening',ready:false};
 if(o.mode==='check')return readContactProfile(r,o,s,text,icon);
 const team=r.word(o.root+88);if(!ram(r,team,4))return null;s.count=r.half(team);if(!s.count||s.count>426||!ram(r,team,4+4*s.count))return null;
 if(o.id>=8&&o.id<=10){s.category=r.half(o.root+10);if(s.category>4)return null}
 if(o.mode==='ranking'){
 const list=r.word(o.root+84);if(!ram(r,list,0x89c)||r.word(o.data+32)!==team||r.half(list+0x88a)!==s.count||r.word(list+0x898)!==team+4)return null;s.first=r.half(list+0x888);s.cursor=s.first+r.half(list+0x88e);s.closing=o.fn!==0x081cf031;s.ready&&=!s.closing;
 if(s.first>r.half(list+0x88c)||s.cursor>=s.count||s.cursor-s.first>=8)return null;
 for(let i=0;i<Math.min(8,s.count-s.first);i++){const m=readNavMember(r,team+4+4*(s.first+i),text);if(!m)return null;s.rows.push(m)}s.title=categories[s.category]+'  /  Ranking';s.caption=(s.cursor+1)+'  /  '+s.count;return s
 }
 s.member=r.half(team+2);if(s.member>=s.count)return null;const party=o.id===7;if(r.byte(o.data+0x6300)!==Number(!party)||party&&(s.count<2||s.count>7))return null;s.closing=o.fn===0x081cd19d;s.ready&&=!s.closing;s.cursor=s.member;s.first=party?0:s.member;
 for(let i=0;i<(party?s.count:1);i++){const index=s.first+i;if(party&&index===s.count-1){s.rows.push({name:'Cancel',species:0});continue}const m=readNavMember(r,team+4+4*index,text);if(!m)return null;s.rows.push(m)}
 s.person=s.rows[party?s.member:0];s.title=s.person.name;s.caption=s.person.species?s.person.place+'   /   Lv. '+s.person.level+['','  ♂','  ♀'][s.person.gender]+(party?'':'   /   '+categories[s.category]+' № '+s.person.rank):'Return to Condition';if(s.person.species){s.traits=s.person.traits;s.sheen=s.person.sheen;s.marks=s.person.marks;s.portrait=portrait(r,icon)}
 if(o.fn===0x081cd111){const mark=r.word(0x0203a124);if(party||!ram(r,mark,12)||mark!==r.word(o.root+64)+0x1824)return null;s.mode=s.prompt='marks';s.cursor=r.byte(mark+5);s.marks=0;for(let i=0;i<4;i++){const on=r.byte(mark+6+i);if(on>1)return null;s.marks|=on<<i}if(s.cursor>5)return null;s.title='Markings';s.caption=s.person.name}
 return s
}
export function navConditionKey(s,t){if(!s?.ready||!s.neutral||s.closing||s.mode==='opening')return 0;if(t.type==='key')return [1,2,16,32,64,128].includes(t.key)?t.key:0;if(t.type!=='row'||!['condition','categories','ranking','marks'].includes(s.mode)||!Number.isInteger(t.index)||t.index<(s.mode==='marks'?0:s.first)||t.index>=(s.mode==='marks'?6:s.first+s.rows.length))return 0;return t.index===s.cursor?1:t.index<s.cursor?64:128}

// NavPages.c profile and navPagesPortrait: the ordinary list cursor is
// parked while CHECK scrolls; read the profile cursor at list+0x888.
function readContactProfile(r,o,s,text,icon){
 const list=r.word(o.root+84),count=r.half(o.data+10);if(!count||count>99||!ram(r,o.data,28+4*count)||!ram(r,list,0x89c)||r.half(list+0x88a)!==count||r.word(list+0x898)!==o.data+28)return null;s.count=count;
 if(o.phase===2)return {...s,mode:'opening',ready:false,transition:true};const index=r.half(list+0x888);if(index>=count)return null;
 const row=o.data+28+index*4,id=r.half(row+2),area=r.byte(row+1);let role=0,name=0,words=0,rematch=id;
 if(r.byte(row)===1){if(id>=21)return null;const p=r.word(0x086252a8+4*id);if(p<0x08624d7c||p>=0x086252a8)return null;if([2,3,7].includes(id)){role=r.word(p+4);name=r.word(p+8);const variant=id===7?Number(flag(r,o.save,0x4f6)):id;words=0x08625390+variant*24}else if([5,2].includes(r.byte(p))){role=r.word(p+8);if(r.byte(p)===5)name=r.word(p+12);rematch=r.half(p+4)}else return null}else if(r.byte(row))return null;
 if(!words){if(rematch>=78)return null;const trainer=r.half(0x085500a4+16*rematch);if(!trainer||trainer>=855)return null;const p=0x08310030+40*trainer;if(!name)name=p+4;if(!role){const cls=r.byte(p+1);if(cls>65)return null;role=0x0830fcd4+13*cls}words=0x08622028+16*rematch}
 if(area>0xd5)return null;const place=label(r,area===0xd5?0x085ec00f:r.word(0x085a1480+area*8),text),job=label(r,role,text),title=label(r,name,text),strategy=label(r,r.word(words),text),partners=label(r,r.word(words+4),text),line1=label(r,r.word(words+8),text),line2=label(r,r.word(words+12),text);
 if(!place||!job||!title||!strategy||!partners||!line1||!line2)return null;const headings=[0x085ebea8,0x085ebeb1,0x085ebec3].map(p=>label(r,p,text));if(headings.some(t=>!t))return null;s.title=title;s.caption=job+'  /  '+place;s.cursor=index;s.profile=[{title:headings[0],text:strategy},{title:headings[1],text:partners},{title:headings[2],text:line1+' '+line2}];
 if(o.phase===3){const check=r.word(o.root+40);if(ram(r,check,36)){const p=r.word(check+32);if(p>=0x02020630&&p<0x02020630+64*68&&(p-0x02020630)%68===0&&(r.byte(p+62)&5)===1&&r.half(p+2)>>>14===3)s.portrait=icon(r,p,3)}}return s
}
