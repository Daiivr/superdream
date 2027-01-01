// Original Superdream DexEntry.c, Opening.c, DexEntry.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
import {EMERALD_SHA1} from './emerald-observer.mjs';
import {menuText,iconPixels} from './emerald-field-menus.mjs';
import {gbaLabel} from './emerald-rescue.mjs';
import {readBattlePartyMon} from './emerald-battle-reader.mjs';
const task=0x03005e00,sprite=0x02020630,wild=0x02024744,foe=0x020240dc,win=0x02020004;
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>{const t=clamp(x);return t*t*(3-2*t)},ram=(p,n)=>p>=0x02000000&&p<=0x02040000-n&&!(p&3);
const windowMatches=(r,i,a,b)=>{const p=win+12*i;return r.word(p)===a&&r.word(p+4)===b&&ram(r.word(p+8),r.byte(p+3)*r.byte(p+4)*32)};
export function readRegistration(r,digest){
 if(!r||digest!==EMERALD_SHA1||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb||r.word(0x030022c4)!==0x08038421||r.word(0x02024214)!==0x082dbda4||r.word(0x02022fec)!==4)return null;
 const fn=r.word(task),phase=r.byte(0x02024332),step=r.half(task+8),screen=r.half(0x04000000),leaving=fn===0x080c012d,setup=fn===0x080bfe39&&step>=1&&step<=6&&(screen===0x40||step===1&&screen===0x1f40);
 if(phase<2||phase>5||r.word(0x03005d04)!==0x0803d819||r.byte(0x0202406c)!==2||r.byte(0x0202433a)||![0x080bfe39,0x080c0089,0x080c012d].includes(fn))return null;
 if(!setup&&(step!==6||!(r.byte(sprite+62)&1)||r.half(sprite+2)>>>14!==3||leaving&&r.word(sprite+28)!==0x080c01cd))return null;
 if(r.byte(task+4)){if(phase!==2||!setup&&screen!==0x1c40||!windowMatches(r,0,0x20000002,0x00010014)||!windowMatches(r,1,0x02081902,0x02810f02))return null}else if(!leaving||r.half(sprite+32)<92||r.half(sprite+32)>120)return null;
 const mon=readBattlePartyMon(r,wild),trainer=r.word(0x03005d90);if(!mon||!ram(trainer,0x60)||mon.personality!==r.word(foe+72)||mon.trainerID!==r.word(foe+84)||mon.level!==r.byte(foe+42)||!mon.hp||r.byte(wild+19)%8!==2)return null;
 const id=mon.id,n=r.half(0x0831dc82+2*(id-1));if(!(r.word(foe+80)&(1<<21))&&id!==r.half(foe)||n<1||n>386||r.half(task+10)!==n||r.word(task+32)!==mon.trainerID||r.word(task+36)!==mon.personality||!(r.byte(trainer+0x28+((n-1)>>3))&(1<<((n-1)%8))))return null;
 const national=r.byte(trainer+0x1a)===0xda,number=national?n:r.half(0x0831d94c+2*(id-1));if(number<1||number>(national?386:202))return null;
 const entry=0x0856b5b0+32*n,desc=r.word(entry+16),name=menuText(r,0x083185c8+11*id,11),category=menuText(r,entry,12),text=desc>=0x08000000&&r.valid(desc,192)?gbaLabel(r,desc,192):null;
 if(!name||!category||!text||text.split('\n').length!==4)return null;
 const info=0x083203cc+28*id,a=r.byte(info+6),b=r.byte(info+7),foot=r.word(0x0856e694+4*id);if(a>17||b>17||foot<0x08000000||!r.valid(foot,32))return null;
 const primary=menuText(r,0x0831ae38+7*a,7),secondary=b===a?'':menuText(r,0x0831ae38+7*b,7),heading=menuText(r,0x085e8735,32),suffix=menuText(r,0x085e86f3,8),ht=menuText(r,0x085e8755,3),wt=menuText(r,0x085e8758,3),pounds=menuText(r,0x085e8715,5);
 if(!primary||b!==a&&!secondary||!heading||!suffix||!ht||!wt||!pounds)return null;
 const stats=[[88,0x085ea361],[90,0x085ea33c],[92,0x085ea343],[96,0x085ea34b],[98,0x085ea353],[94,0x085ea35b]].map(([offset,label])=>({value:r.half(wild+offset),label:menuText(r,label,12)}));if(stats.some(x=>!x.label||x.value<1||x.value>714)||mon.hp>stats[0].value)return null;
 let opacity=1-clamp((r.half(0x02037fd8)>>>6&31)/16);if(fn===0x080bfe39)opacity=setup?.25+.25*clamp(step/6):.5+.5*opacity;if(leaving)opacity=1;
 let face=step===6?iconPixels(r,sprite,3):null;if(face&&!face.pixels.some((v,i)=>i%4===3&&v))face=null;
 return{kind:'registration',frame:r.frame,id,number,name,heading,category:category+' '+suffix,types:[primary,secondary].filter(Boolean).join(' / '),ht,wt,pounds,inches:Math.floor((Math.floor(r.half(entry+12)*10000/254)+5)/10),tenthsLb:Math.floor((Math.floor(r.half(entry+14)*100000/4536)+5)/10),lines:text.split('\n'),stats,hp:mon.hp,level:mon.level,personality:mon.personality,trainerID:mon.trainerID,footprint:Array.from(r.copy(foot,32)),face,ready:fn===0x080c0089&&!r.half(0x030022ec),leaving,opacity,exitProgress:leaving?clamp((r.half(sprite+32)-48)/72):0};
}
export class RegistrationClock{
 reset(){this.current=null;this.pending=0}
 constructor(){this.reset()}
 observe(s){if(!s){this.reset();return null}const p=this.current,same=p&&((s.frame-p.frame)>>>0)<=3&&p.id===s.id&&p.personality===s.personality&&p.trainerID===s.trainerID;this.current={...s,face:s.face??(same?p.face:null),start:same?p.start:(s.frame-(s.ready||s.leaving?36:0))>>>0};if(!s.ready)this.pending=0;return this.current}
 request(back=false){if(this.current?.ready&&!this.pending)this.pending=back?2:1}
 input(manual){const key=this.pending;this.pending=0;return manual||this.current?.ready&&key||0}
}
export function entryLayout(W,H){const w=Math.min(680,W-12,H*1.78),h=Math.min(720,H-8,w*1.4),x=(W-w)/2,y=(H-h)/2,mast=Math.min(w*.15,h*.133),band=Math.min(w*.19,h*.174),foot=Math.min(w*.35,h*.294),room=h-mast-band-foot,size=Math.min(w*.43,room),cx=x+w*.222,cy=y+mast+room/2,height=Math.min(room,w*.46);return{card:[x,y,w,h],banner:[x,y,w,mast],paper:[x,y+h-foot,w,foot],stats:[x,y+h-foot-band,w,band],portrait:[cx-size/2,cy-size/2,size,size],facts:[x+w*.453,cy-height/2,w*.515,height]}}
export function entryMotion(p,reduced=false){const t=(p.frame-p.start)>>>0,enter=reduced?1:ease((t+3)/21),leave=ease(p.exitProgress/.61),travel=reduced?0:ease(p.exitProgress),breath=reduced?0:Math.sin(t*Math.PI/81)*(1-travel),spring=reduced?0:Math.sin(Math.PI*ease((t-8)/23))*(1-travel),reveal=enter*(1-leave);return{reveal,slide:reduced?0:1-reveal,bars:reduced?1:ease(t/24)*(1-leave),travel,light:p.opacity,lift:.015*breath+.031*spring,turn:.022*breath-.22*(1-enter)+.035*spring,scale:.72+enter*.28+spring*.044-travel*.19,pulse:reduced?0:Math.sin(t*Math.PI/44)}}
