// Original Superdream Emerald PartySummary.c and PartySummary.swift ports.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Read only the cartridge's published display copy. No changes to RAM.
const SCREEN=0x0203cf1c,TASK=0x03005e00,PLAYER=0x020244ec;
const page=0x081c0511,detail=0x081c0f45,swapping=0x081c12e5;
const turn=new Set([0x081c0b8d,0x081c0c69,0x081c0705,0x081c0485,0x081c0cc5,0x081c0d45]);
export const SUMMARY_TABS=['Info','Skills','Moves','Contest'];
export const CONTEST_TYPES=['COOL','BEAUTY','CUTE','SMART','TOUGH'];
const ROM=(p,n)=>p>=0x08000000&&p<=0x09000000-n;
const speciesValid=id=>id>0&&id<=411&&!(id>251&&id<277);
export function observeSummary(r,text,iconPixels){
 const cb=r.word(0x030022c4);
 if(cb!==0x081bfab5)return null;
 const p=r.word(SCREEN),fn=r.word(TASK);
 // Ordinary player Party only. Box, egg, rental, battle and link variants remain Classic.
 if(p<0x02000000||p>0x0203be00||(p&3)||r.word(p)!==PLAYER||r.word(p+4)!==0x081b3895||r.byte(p+0x40bc)!==0||!r.byte(TASK+4))return null;
 if(turn.has(fn))return{kind:'summary',transition:true,ready:false,neutral:false,frame:r.frame};
 if(![page,detail,swapping].includes(fn))return null;
 const tab=r.byte(p+0x40c0),slot=r.byte(p+0x40be),count=r.byte(p+0x40bf)+1,first=r.byte(p+0x40c6),cursor=fn===swapping?r.byte(p+0x40c7):first,origin=fn===swapping?first:-1;
 if(slot>=count||count>6||count!==r.byte(PLAYER-3)||tab>3||(tab<2&&fn!==page)||r.half(p+0x70)!==r.half(p+0x72)||fn!==page&&cursor>4||fn===swapping&&first>3)return null;
 const id=r.half(p+0x70);if(!speciesValid(id)||r.byte(p+0x1e)!==2)return null;
 const species=0x083203cc+28*id,nature=r.word(p+0x7c)%25,ability=r.byte(species+22+(r.byte(p+0x77)&1)),item=r.half(p+0x9e),location=r.byte(p+0x79),threshold=r.byte(species+16),level=r.byte(p+0x75),growth=r.byte(species+19),exp=r.word(p+0x80);
 if(!level||level>100||!ability||ability>77||growth>5||item>=377||location>=212||r.byte(species+6)>17||r.byte(species+7)>17)return null;
 const next=level===100?exp:r.word(0x0831f72c+4*(101*growth+level+1)),hp=r.half(p+0x90),maxHP=r.half(p+0x92);if(next<exp||next>1640000||!maxHP||hp>maxHP)return null;
 const label=(a,n)=>ROM(a,n)?text(r,a,n):null,profile={
  species:id,level,hp,maxHP,dex:r.half(0x0831d94c+2*(id-1)),metLevel:r.byte(p+0x7a),trainerID:r.half(p+0xb8),
  gender:threshold===255?0:threshold===254||r.byte(p+0x7c)<threshold?2:1,
  attack:r.half(p+0x94),defense:r.half(p+0x96),specialAttack:r.half(p+0x98),specialDefense:r.half(p+0x9a),speed:r.half(p+0x9c),
  experience:exp,toNext:next-exp,status:r.word(p+0x5c),name:text(r,p+0x14,10,{trainer:true}),trainer:text(r,p+0xa6,7,{trainer:true}),
  speciesName:label(0x083185c8+11*id,32),type1:label(0x0831ae38+7*r.byte(species+6),16),type2:label(0x0831ae38+7*r.byte(species+7),16),
  nature:label(r.word(0x0861cb50+4*nature),24),place:label(r.word(0x085a147c+8*location+4),64),
  ability:label(0x0831b6db+13*ability,32),effect:label(r.word(0x0831bad4+4*ability),160),item:item?label(0x085839a0+44*item,48):''
 };
 if(!['name','trainer','speciesName','type1','type2','nature','place','ability','effect'].every(k=>profile[k])||item&&!profile.item)return null;
 const moves=[];for(let i=0;i<4;i++){const id=r.half(p+0x84+2*i);if(!id)break;if(id>354)return null;const data=0x0831c898+12*id,contest=0x0858c2b4+8*id,effect=r.byte(contest),type=r.byte(data+2),base=r.byte(data+4),boosts=(r.byte(p+0x78)>>(2*i))&3;
  if(type>17||effect>47)return null;const move={id,index:i,pp:r.byte(p+0x8c+i),maxPP:base+Math.floor(base*boosts/5),accuracy:r.byte(data+3),power:r.byte(data+1),category:r.byte(contest+1)&7,appeal:Math.floor(r.byte(0x0858cdcc+4*effect+1)/10),jam:Math.floor(r.byte(0x0858cdcc+4*effect+2)/10),name:label(0x0831977c+13*id,32),type:label(0x0831ae38+7*type,16),description:label(r.word(0x0861c524+4*(id-1)),192),effect:label(r.word(0x08587c50+4*effect),192)};
  if(move.category>=5||move.pp>move.maxPP||!move.name||!move.type||!move.description||!move.effect)return null;moves.push(move);
 }
 if(!moves.length)return null;
 const index=r.byte(p+0x40d3),sprite=0x02020630+68*index,portrait=index<64&&(r.byte(sprite+62)&5)===1?iconPixels(r,sprite,3):null;
 return{kind:'summary',frame:r.frame,tab,slot,count,cursor:fn===page?-1:cursor,origin,profile,moves,portrait,ready:!(r.byte(0x02037fdb)&128),neutral:!r.half(0x030022ec),actions:[]}
}
export function summaryKey(s,t){
 if(!s.ready||!s.neutral||s.transition)return 0;
 const i=t.index,detail=s.cursor>=0,swapping=s.origin>=0;
 switch(t.type){
 case 'back':return 2;
 case 'tab':if(!Number.isInteger(i)||i<0||i>3)return 0;return detail?2:i===s.tab?0:i>s.tab?16:32;
 case 'member':if(!Number.isInteger(i)||i<0||i>=s.count)return 0;return detail?2:i===s.slot?0:i>s.slot?128:64;
 case 'inspect':if(swapping||s.tab<2||i<0||i>=s.moves.length)return 0;return !detail?1:i===s.cursor?0:i>s.cursor?128:64;
 case 'startSwap':return detail&&!swapping&&s.cursor<s.moves.length&&s.moves.length>1?1:0;
 case 'place':return swapping&&i>=0&&i<s.moves.length?i===s.cursor?1:i>s.cursor?128:64:0;
 default:return 0
 }
}
export function summaryDone(s,t){
 return t.type==='tab'&&s.cursor<0&&s.tab===t.index||t.type==='member'&&s.cursor<0&&s.slot===t.index||t.type==='inspect'&&s.cursor===t.index&&s.origin<0
}
