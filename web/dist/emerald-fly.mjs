// Direct translation of the read-only FlyMap.c and FlyMap.swift session.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
import {regionChart} from './emerald-dex-viewer.mjs';
import {readBattlePartyMon} from './emerald-battle-reader.mjs';
export const FLIGHT=Object.freeze({closed:0,picking:1,accept:2,cancel:3,return:4,lift:5,cross:6,land:7});
const CB=0x030022c4,FIELD=0x08085e5d,MAP=0x081248d5,DATA=0x0203a148,SPR=0x02020630,TASK=0x03005e00,REC=0x085a147c,WARP=0x020322e4;
const ram=(p,n)=>!(p&3)&&p>=0x02000000&&p<=0x02040000-n;
function task(r,fn){for(let p=TASK;p<TASK+16*40;p+=40)if(r.byte(p+4)===1&&r.word(p)===fn)return p;return 0}
function mapObject(r){if(r.word(CB)!==MAP)return 0;const p=r.word(DATA);return ram(p,0xa74)&&r.word(DATA-4)===p+8&&r.word(p+36)===SPR&&r.word(p+40)===SPR+68&&r.word(SPR+28)===0x08124089&&r.word(SPR+68+28)===0x081244ed?p:0}
// BagText.h accepts nonempty space-padded native labels (unmarked ocean cells).
// menuText's JS helper trims them to null, so recognize only a valid terminated
// whitespace sequence. Never treat an unknown byte as an empty label.
function flyLabel(r,p,text){const label=text(r,p,17);if(label!=null)return label;for(let i=0;i<17;i++){const b=r.byte(p+i);if(b===255)return '';if(![0,0xfe,0x77].includes(b))return null}return null}
function readCarrier(r,s){const slot=r.byte(0x0203cec4+13),count=r.byte(0x020244e9),save=r.word(0x03005d90);if(count>6||slot>=count||!ram(save,12)||r.byte(save+8)>1)return;const m=readBattlePartyMon(r,0x020244ec+slot*100);if(!m||!m.id||m.id>411)return;
 if(s.phase===FLIGHT.lift){const arg=r.half(0x02038c08);if(s.stage===1&&arg!==slot||s.stage===2&&(arg!==m.id||r.half(0x0203ccee)!==m.id))return}
 const value=(m.personality^m.trainerID)>>>0;s.carrier=m.id;s.girl=!!r.byte(save+8);s.shiny=((value>>>16)^(value&65535))<8;
}
export function readFly(r,text){if(!r||r.word(0x080000ac)!==0x45455042||r.byte(0x080000bc))return null;const cb=r.word(CB),s={section:-1,tick:r.word(0x030022e0),phase:FLIGHT.closed,stage:0,descent:0,destinations:0,carrier:0,homeX:0,homeY:0};
 if(cb===MAP){const p=mapObject(r);if(!p)return null;const fn=r.word(p),move=r.word(p+32);if(![0x08124d15,0x08124d65,0x08124e0d].includes(fn)||![0x081230c5,0x08123191].includes(move))return null;
 Object.assign(s,{phase:fn!==0x08124e0d?FLIGHT.picking:r.byte(p+0xa72)?FLIGHT.accept:FLIGHT.cancel,section:r.half(p+8),kind:r.byte(p+10),part:r.byte(p+11),moving:move===0x08123191,ready:fn===0x08124d65&&!(r.byte(0x02037fdb)&128),x:r.half(SPR+32),y:r.half(SPR+34),homeX:r.half(SPR+100),homeY:r.half(SPR+102),label:flyLabel(r,p+12,text)});
 if(s.section>213||s.kind>4||s.x<12||s.x>228||s.y<20||s.y>132||s.homeX>240||s.homeY>160||s.label==null)return null;
 for(let i=2;i<20;i++){const obj=SPR+68*i;if(!(r.byte(obj+62)&1)||r.word(obj+28)!==0x08124cbd)continue;const id=r.half(obj+46);if(id<16)s.destinations|=1<<id;else if(id===58)s.destinations|=1<<16}
 if(s.phase!==FLIGHT.cancel)readCarrier(r,s);return s
 }
 if([0x080860c9,0x080860f5].includes(cb))s.phase=FLIGHT.return;
 else if([0x08085fcd,0x08137201,0x08085ffd].includes(cb))s.phase=FLIGHT.cross;
 else if(cb===FIELD&&task(r,0x080b6a25)){const p=task(r,0x080b91d5);s.phase=FLIGHT.lift;s.stage=p?r.half(p+8):0}
 else if(cb===FIELD&&task(r,0x080b6b0d)){const p=task(r,0x080b97d5);s.phase=FLIGHT.land;s.stage=p?r.half(p+8):0;if(s.stage===1)s.descent=18+r.half(p+12);if(s.stage===2)s.descent=18-r.half(p+12)}
 else return null;
 if(!r.byte(WARP)&&r.byte(WARP+1)<16)s.section=(r.byte(WARP+1)+7)%16;
 if(s.phase===FLIGHT.lift||s.phase===FLIGHT.land){readCarrier(r,s);const block=r.word(0x03005d8c);if(block>=0x02000000&&block<0x0203e000)for(let i=0;i<16;i++){const flag=0x86f+i;if(r.byte(block+0x1270+(flag>>3))&(1<<(flag%8)))s.destinations|=1<<i}const rec=REC+8*r.byte(0x0203732c);s.homeX=12+8*r.byte(rec);s.homeY=20+8*r.byte(rec+1)}
 return s
}
export function flightPortrait(r,icon){if(!icon||r.word(CB)!==FIELD||!task(r,0x080b6a25))return null;for(let p=SPR;p<SPR+64*68;p+=68)if((r.byte(p+62)&5)===1&&r.word(p+28)===0x080b8d05){const img=icon(r,p,3);return img?.width===64&&img.pixels?.length===16384&&img.pixels.some(x=>x!==0)?img:null}return null}
const isTransit=p=>p.phase!==FLIGHT.picking&&p.phase!==FLIGHT.cancel;
const point=(x,y)=>[(x-12)/8,(y-20)/8],center=p=>[p.x+(p.width-1)/2,p.y+(p.height-1)/2];
export const canFly=p=>p?.phase===FLIGHT.picking&&p.ready&&!p.moving&&(p.areaKind===2||p.areaKind===4);
export const flyProgress=p=>p.phase===FLIGHT.land||p.phase===FLIGHT.cross?1:p.phase!==FLIGHT.lift?0:(t=>t*t*(3-2*t))(Math.min(1,Math.max(0,(p.age-125)/92)));
export class FlyClock{
 constructor(){this.reset()}
 reset(){this.page=null;this.chart=null;this.crew=null;this.target=null;this.command=0;this.timeout=0;this.age=0;this.tick=null;this.held=0;this.callerChecked=false;this.flightFrame=0;this.portrait=null}
 observe(r,text,icon=null){const s=readFly(r,text),old=this.page;if(!s){this.reset();return null}if(this.tick===s.tick&&old?.phase===s.phase)return old;const elapsed=(s.tick-(this.tick??s.tick))>>>0;this.tick=s.tick;
 if(s.phase===FLIGHT.return||s.phase===FLIGHT.cross){const allowed=s.phase===FLIGHT.return?[FLIGHT.accept,FLIGHT.return]:[FLIGHT.lift,FLIGHT.cross];if(!old||!allowed.includes(old.phase)||this.held>=32){this.reset();return null}this.held++}else this.held=0;
 if(!this.chart){if(!mapObject(r)&&!(r.word(CB)===FIELD&&(task(r,0x080b6a25)||task(r,0x080b6b0d)))){this.reset();return null}this.chart=regionChart(r,text);if(!this.chart){this.reset();return null}}
 this.age=old?.phase===s.phase?Math.min(this.age+1,2048):0;if(s.phase===FLIGHT.lift||s.phase===FLIGHT.land){const ticks=s.phase===FLIGHT.lift?[0,20,46,128,146,162,170,180,194]:[0,23,41,59,60,86,113];if(s.stage<ticks.length)this.age=Math.max(this.age,ticks[s.stage])}
 if(s.phase===FLIGHT.picking||s.phase===FLIGHT.cancel)this.callerChecked=false;if(!this.callerChecked&&s.phase!==FLIGHT.return&&s.phase!==FLIGHT.cross){this.crew=s.carrier?{species:s.carrier,girl:s.girl,shiny:s.shiny}:null;this.callerChecked=s.phase===FLIGHT.lift&&s.stage===2}
 const step=elapsed>=1&&elapsed<=32?elapsed:1;if(s.phase===FLIGHT.lift)this.flightFrame=old?.phase===FLIGHT.lift?Math.min(221,Math.max(this.age,this.flightFrame+step)):this.age;else if(s.phase===FLIGHT.cross||s.phase===FLIGHT.land)this.flightFrame=!old?233+this.age:Math.min(512,this.flightFrame+step);else this.flightFrame=0;
 if(s.phase===FLIGHT.lift&&s.stage===2&&!this.portrait)this.portrait=flightPortrait(r,icon);
 let p={kind:'fly',frame:r.frame,tick:s.tick,prompt:text(r,0x085e8cb4,32)||'FLY',phase:s.phase,stage:0,age:this.age,section:s.section,areaKind:s.kind,part:s.part,mask:s.destinations,name:s.label?.trimEnd()||'',cursor:point(s.x,s.y),home:point(s.homeX,s.homeY),moving:s.moving,ready:s.ready,chart:this.chart,crew:this.crew,flightFrame:this.flightFrame,portrait:this.portrait,descent:s.descent,neutral:!r.half(0x030022ec)};
 if([FLIGHT.picking,FLIGHT.accept,FLIGHT.cancel].includes(s.phase)){if(s.phase===FLIGHT.picking)p.age=0;if(!s.moving&&this.target&&p.cursor.every((v,i)=>v===this.target[i]))this.target=null;if(s.phase!==FLIGHT.picking){this.target=null;this.command=0}}
 else{const prev=old&&isTransit(old)?old:null,id=prev?.section??s.section,dest=this.chart.pins.find(x=>x.id===id),cursor=prev?.cursor??(dest?center(dest):null);if(!cursor){this.reset();return null}Object.assign(p,{section:id,areaKind:prev?.areaKind??2,part:prev?.part??0,stage:s.stage,mask:prev?.mask??s.destinations,name:prev?.name??dest?.name??'',cursor,home:prev?.home??point(s.homeX,s.homeY),moving:false,ready:false})}
 return this.page=p
 }
 move(x,y){if(this.page?.phase!==FLIGHT.picking||!this.page.ready||!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=28||y<0||y>=15)return false;this.target=[x,y];this.command=0;this.timeout=180;return true}
 confirm(){if(!canFly(this.page)||this.target)return false;this.command=1;this.timeout=8;return true}
 cancel(){if(this.page?.phase!==FLIGHT.picking)return false;this.target=null;this.command=2;this.timeout=36;return true}
 input(pad=0){const p=this.page;if(p?.phase!==FLIGHT.picking||!this.command&&!this.target)return pad;if(pad||this.timeout<=0){this.target=null;this.command=0;return pad}this.timeout--;if(!p.ready||p.moving)return pad;if(this.target){const dx=this.target[0]-Math.trunc(p.cursor[0]),dy=this.target[1]-Math.trunc(p.cursor[1]);if(!dx&&!dy)this.target=null;return (dx?dx<0?32:16:0)|(dy?dy<0?64:128:0)}const k=this.command;this.command=0;return k}
}
