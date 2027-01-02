// Direct translation of Superdream CurrentRide.c / CurrentRide.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// The cartridge owns collision, motion and route transfers; no writes.
import * as T from './vendor/three/three.module.min.js';
import {InkGeometry} from './emerald-rescue-ink.mjs';
const dx=[0,0,0,-1,1],dz=[0,1,-1,0,0],ocean=id=>[0x2f00,0x3000,0x3100,0x2118,0x2218].includes(id),water=cell=>(cell&0xfc00)===0x1000;
function direction(r,layout,cell){if(!water(cell))return 0;const set=r.word(layout+16+(cell&512?4:0));if(set<0x08000000||set>0x08ffffec)return 0;const traits=r.word(set+16);if(traits<0x08000000||traits>0x08fffc00)return 0;const b=r.byte(traits+2*(cell&511));return b>=0x50&&b<=0x53?[4,3,2,1][b-0x50]:0}
export function readCurrent(r,map){
 const avatar=0x02037590,layout=r.word(0x02037318);
 if(!ocean(map)||r.word(0x080000ac)!==0x45455042||r.byte(0x03000f2c)||(r.byte(avatar)&0x18)!==8||r.byte(avatar+2)!==2)return null;
 const index=r.byte(avatar+5);if(index>=16)return null;const o=0x02037350+36*index,graphic=r.byte(o+5),slot=r.byte(o+4),s=0x02020630+68*slot;
 if(!(r.byte(o)&1)||r.byte(o+1)&32||!(r.byte(o+2)&1)||r.byte(o+8)!==255||![2,92].includes(graphic)||slot>=64||(r.byte(s+62)&5)!==1)return null;
 const forced=!!(r.byte(avatar)&64),face=r.byte(o+28)-(forced?40:20);if(face<1||face>4||r.byte(o+24)>>4!==face)return null;
 const w=r.word(layout),h=r.word(layout+4),x=r.half(o+16)-7,z=r.half(o+18)-7;if(w<=0||h<=0||w>1024||h>1024||(w+15)*(h+14)>10240||x<0||x>=w||z<0||z>=h)return null;
 const frame=r.half(s+56),duration=forced?6:8;if(frame<1||frame>duration||r.half(s+52)!==face||r.half(s+54)!==(forced?2:1))return null;
 const before=Number(frame<duration);if(r.half(o+20)!==x+7-before*dx[face]||r.half(o+22)!==z+7-before*dz[face])return null;
 const at=0x02032318+2*((z+7)*(w+15)+x+7),cell=r.half(at);if(!water(cell))return null;
 if(forced&&direction(r,layout,r.half(at-2*(dx[face]+dz[face]*(w+15))))!==face)return null;
 let outgoing=direction(r,layout,cell);if(!forced&&!outgoing)return null;if(outgoing&&!water(r.half(at+2*(dx[outgoing]+dz[outgoing]*(w+15)))))outgoing=0;
 let incoming=r.byte(o+32);if(incoming<1||incoming>4)incoming=face;
 const footprint=Array.from({length:64},(_,i)=>water(r.half(at+2*((Math.floor(i/8)-4)*(w+15)+(i%8-4)))));
 return {map,x,z,incoming,face,outgoing,frame,duration,forced,footprint}
}
const {sin,cos,atan2,abs,min,max,PI}=Math,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=(x=0,z=0)=>new T.Vector2(x,z),angle=f=>f===2?PI:f===3?-PI/2:f===4?PI/2:0,add=(a,b,k=1)=>a.clone().addScaledVector(b,k),mul=(a,k)=>a.clone().multiplyScalar(k),clamp=(v,lo,hi)=>min(hi,max(lo,v));
const turn=(from,to)=>{if(!to)return 0;const a=angle(to)-angle(from);return a>PI?a-2*PI:a<-PI?a+2*PI:a},ease=t=>{const u=max(0,1-2.5*t);return t*(1-u*u)},shoulder=(a,t)=>{const u=.5*max(0,1-t/(abs(a)>2?4:3));return a*u*u*(3-2*u)};
export class CurrentRide{
 constructor(){this.reset()}reset(){this.center=null;this.forced=false;this.bank=0;this.pressure=0;this.yawRate=0;this.axis=Q();this.wash=new CurrentWash()}
 rebase(shift){if(this.center)this.center.add(Q(...shift));this.wash.rebase(Q(...shift))}
 steer(heading,target){const error=atan2(sin(target-heading),cos(target-heading)),rate=clamp(error,-.45,.45);this.yawRate+=clamp(rate-this.yawRate,-.21,.21);this.bank+=(this.yawRate*2.2-this.bank)*.48;return heading+this.yawRate}
 sample(state,hero,map,heading){if(state.phase===4){this.center=null;this.forced=false;this.pressure=0;this.bank=0;this.yawRate=0;this.wash.advance();return null}if(state.phase!==3||state.diveTick){this.reset();return null}
  const raw=Q(hero.px,hero.pz);if(this.center&&this.center.distanceTo(raw)>.55)this.reset();const step=state.current;
  if(!step||step.map!==map||step.x!==hero.x||step.z!==hero.z||step.face!==hero.facing){this.center=null;this.forced=false;this.wash.advance();this.pressure*=.74;if(this.pressure<.002){this.pressure=this.yawRate=this.bank=0;return null}return this.steer(heading,angle(hero.facing))}
  const t=step.frame/step.duration,entering=turn(step.incoming,step.face),leaving=turn(step.face,step.outgoing);this.axis=Q(dx[step.face],dz[step.face]);const end=Q(step.x,step.z),start=add(end,this.axis,-1);let progress=t;if(t<.5&&entering!==0)progress=ease(t);if(t>.5&&step.outgoing!==step.face)progress=1-ease(1-t);
  const point=add(start,this.axis,progress),target=angle(step.face)-shoulder(entering,step.frame)+shoulder(leaving,step.duration-step.frame),stride=point.distanceTo(this.center||raw),load=min(1,stride*6),drive=step.forced?.62+.38*load:.32*t*t;this.pressure+=(drive-this.pressure)*.33;this.forced=step.forced;this.center=point;this.wash.advance();this.wash.shore(step);return this.steer(heading,target)
 }
 fit(rider,body){if(this.pressure<=0)return;const forward=Q(sin(body.yaw),cos(body.yaw)),pitch=-.053*this.pressure+.036*abs(this.bank),dip=-.043*this.pressure-.031*abs(this.bank),seat=.64,reach=seat*sin(rider.tilt),height=seat*cos(rider.tilt),below=body.lift-rider.lift-height,fore=Q(body.px-rider.px,body.pz-rider.pz).dot(forward)-reach;rider.yaw+=.23*this.bank;rider.tilt+=.124*this.pressure+.094*abs(this.bank);rider.lift+=dip;const lean=Q(sin(rider.yaw),cos(rider.yaw)),saddle=add(Q(rider.px,rider.pz),lean,seat*sin(rider.tilt)),pos=add(saddle,forward,fore*cos(pitch)+below*sin(pitch));body.px=pos.x;body.pz=pos.y;body.lift=rider.lift+seat*cos(rider.tilt)+below*cos(pitch)-fore*sin(pitch);body.bankY=-(below*cos(body.tilt)+fore*sin(body.tilt))/body.scale;body.bankZ=-.24*this.bank;body.tilt+=pitch;if(this.center)this.wash.strike(body,this.axis,this.pressure,this.bank)}
 draw(quiet=false){const g=new InkGeometry();if(!quiet)this.wash.draw(g);return g}
}
export function bankPalette(joints,body){if(!body.bankZ)return joints;const pivot=V(0,body.bankY,0),m=new T.Matrix4().makeRotationZ(body.bankZ);m.setPosition(pivot.clone().sub(pivot.clone().applyMatrix4(m)));return joints.map(j=>m.clone().multiply(j))}
class CurrentWash{
 constructor(){this.beads=[];this.tick=0;this.origin=Q();this.footprint=[];this.bow=null;this.face=Q();this.beam=0;this.reach=0;this.bank=0;this.pressure=0}
 rebase(q){this.origin.add(q);for(const b of this.beads)b.source.add(q);if(this.bow)this.bow.add(q)}
 advance(){this.bow=null;for(const b of this.beads)b.age++;this.beads=this.beads.filter(b=>b.age<=b.life+7)}
 shore(s){this.origin=Q(s.x-4,s.z-4);this.footprint=s.footprint}
 wet(p){const x=Math.round(p.x)-this.origin.x,z=Math.round(p.y)-this.origin.y;return x>=0&&x<8&&z>=0&&z<8&&this.footprint[z*8+x]}
 force(side){return min(1.45,this.pressure*(.77-.79*side*this.bank)+.21*abs(this.bank))}
 strike(body,axis,pressure,bank){this.face=Q(sin(body.yaw),cos(body.yaw));const [offset,beam,reach]=body.graphic===183?[.45,.55,.57]:body.graphic===184?[.51,.47,.49]:[0,.81,.78];this.beam=beam;this.reach=reach;const root=add(Q(body.px,body.pz),this.face,offset);this.bow=root;this.bank=bank;this.pressure=pressure;this.tick=(this.tick+1)%65536;for(const side of [-1,1]){const strength=this.force(side);if(strength<=.22)continue;const cross=Q(this.face.y,-this.face.x).multiplyScalar(side),seed=this.tick*2.398+2.11*side,pulse=.5+.5*sin(seed),origin=add(add(root,cross,beam*(.76+.12*pulse)),this.face,reach*(.53+.15*cos(seed)));if(!this.wet(origin))continue;const velocity=add(mul(axis,.042+.018*pulse),cross,.019+.023*strength),life=7+3.3*strength+4*pulse,height=(.09+.25*pulse)*strength,size=.019+.014*(1+cos(seed*1.73));this.beads.push({source:origin,velocity,life,height,size,age:0})}}
 surface(p,lift=0){return V(p.x,.071+lift,p.y)}
 draw(g){if(this.bow)for(const side of [-1,1]){const k=this.force(side),lateral=Q(this.face.y,-this.face.x).multiplyScalar(side);let last=null;for(let i=0;i<=12;i++){const u=i/12,wave=sin(this.tick*.49-8.2*u+side),curl=max(0,sin(u*PI))*k,along=this.reach*(1-u*(.52+.94*u)),cross=.055+this.beam*sin(u*1.67)+.022*wave,rim=add(add(this.bow,this.face,along),lateral,cross),normal=add(mul(this.face,1-u),lateral,u),outer=add(rim,normal,.078*curl),inner=add(rim,normal,-.105*curl);if(!this.wet(outer)||!this.wet(inner)){last=null;continue}const crest=this.surface(rim,curl*(.104+.041*wave)),foot=this.surface(inner),tip=this.surface(outer,curl*.032),white=[.81,1,.99,min(.96,curl*(.83+.14*wave))];if(last){const [a,b,c,color]=last;g.quad(a,foot,crest,b,[.05,.62,.79,.48*curl],white);g.quad(b,c,tip,crest,color,white)}last=[foot,crest,tip,white]}}
 for(const b of this.beads){const t=min(1,b.age/b.life),p=add(b.source,b.velocity,b.life*t);if(!this.wet(p))continue;if(t<1){const y=4*t*(1-t)*b.height,tip=this.surface(p,y),r=b.size*(1-.42*t),tangent=V(b.velocity.x,(1-2*t)*4*b.height/b.life,b.velocity.y),side=tangent.clone().cross(V(0,.77,.64)),span=(side.lengthSq()<.00001?V(1,0,0):side.normalize()).multiplyScalar(r),tail=mul(tangent,1.6*r/max(.01,tangent.length()));g.quad(add(tip,span,-1),add(tip,tail),add(tip,span),add(tip,tail,-1),[.97,1,1,.91],[.33,.82,1,.53])}else{const q=(b.age-b.life)/7,span=V(.052+.084*q,0,0),depth=V(0,0,b.size*(1-q)),hit=this.surface(p),foam=[.7,.98,1,.57*(1-q)];g.quad(add(hit,span,-1),add(hit,depth),add(hit,span),add(hit,depth,-1),foam,foam)}}}
}
