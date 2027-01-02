import {DiveColumn,DIVE_MAPS,divePose,diveStroke,diveArrive} from './emerald-dive.mjs';
import {readCurrent,CurrentRide,bankPalette} from './emerald-current.mjs';
// Direct translation of Region.c fieldSurfRead, SurfRide.swift and SurfWake.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Surface ride and original current reader; Dive and unsupported
// species deliberately remain Classic. No gameplay/input or cartridge writes.
import * as T from './vendor/three/three.module.min.js';
import {InkGeometry} from './emerald-rescue-ink.mjs';
import {readBattlePartyMon} from './emerald-battle-reader.mjs';
import {validateRig} from './emerald-skin.mjs';
const {sin,cos,atan2,hypot,abs,min,max,exp,sqrt,PI}=Math;
const ramp=f=>{const t=min(1,max(0,f));return t*t*(3-2*t)};
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),add=(a,b,n=1)=>a.clone().addScaledVector(b,n),mul=(a,n)=>a.clone().multiplyScalar(n),C=(r,g,b,a)=>[r,g,b,a],angle=f=>f===2?PI:f===3?-PI/2:f===4?PI/2:0;
export const SURF_MOUNT=9720;
export const surfingGraphic=g=>[2,92,111,112].includes(g);
const fitted=new Set([183,184,313]);
const validSpecies=n=>Number.isInteger(n)&&n>0&&n<=411&&!(n>251&&n<277);
export function selectSurfPartner(reported,party){
 const candidates=new Set(party.filter(m=>m?.moves?.some(v=>v.id===57)).map(m=>m.id));
 return candidates.has(reported)?reported:candidates.size===1?[...candidates][0]:0;
}
export function readSurfSignal(r,map){
 if(!r||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb||r.word(0x030022c4)!==0x08085e5d)return null;
 const flags=r.byte(0x02037590),swimming=!!(flags&8),diving=!!(flags&16)&&r.byte(0x02037318+23)===5,locked=!!r.byte(0x03000f2c);
 if(!swimming&&!diving&&!locked)return null;
 let phase=0,call=0,dive=false;
 if(locked)for(let i=0;i<16;i++){
  const p=0x03005e00+i*40;if(r.byte(p+4)!==1)continue;const fn=r.word(p);
  if(swimming&&fn===0x080b8d85)phase=1;
  if(!swimming&&fn===0x0808c815)phase=4;
  if(fn===0x080b750d&&r.half(p+8)===2)dive=true;
  if(fn===0x080b8555){const scroll=-r.signedHalf(p+18);if(scroll>=0&&scroll<=1248)call=1+Math.floor(scroll/16)}
 }
 if(!phase&&!swimming&&!diving)return null;
 for(let i=0;i<16;i++){
  const p=0x02037350+36*i;if(!(r.byte(p)&1)||r.byte(p+8)!==255)continue;
  const g=r.byte(p+5),slot=r.byte(p+4);if(slot>=64)return null;
  let partner=r.half(0x0203ccee);if(!validSpecies(partner))partner=0;
  let tick=0,jump=0;
  if(diving&&(g===111||g===112)){phase=5;tick=dive?(call||80):0}
  else if(phase===1&&[0,89,3,93].includes(g)){if(partner!==r.half(0x02038c08))partner=0}
  else{
   if(g!==2&&g!==92)return null;
   if(!phase){phase=3;tick=dive?(call||80):0}
   else {const a=r.byte(p+28),frame=r.half(0x02020630+68*slot+58);if(a<58||a>61||frame>32)return null;jump=frame/32;phase=phase===4?4:2}
  }
  const party=[];for(let j=0;j<6;j++){const m=readBattlePartyMon(r,0x020244ec+100*j);if(m)party.push(m)}
  const current=readCurrent(r,map),forced=[0x2f00,0x3000,0x3100,0x2118,0x2218].includes(map)&&!!(flags&64)&&!current;return {phase,partner,selected:selectSurfPartner(partner,party),jump,diveTick:tick,forced,...(current?{current}:{})};
 }
 return null
}
export function surfSupported(signal,hero,catalog){
 if(!signal||![1,2,3,4,5].includes(signal.phase)||(![3,5].includes(signal.phase)&&signal.diveTick)||signal.forced||!hero||signal.diveTick<0||signal.diveTick>110)return false;
 const g=[89,92,93,112].includes(hero.graphic),id=signal.phase===1?(g?93:3):signal.phase===5?(g?112:111):(g?92:2),species=signal.selected||313;
 // Restrict to exact source-fitted and animated mounts until generic contact
 // measurement or FlightPose palettes are translated and actually tested.
 return (fitted.has(species)||validSurfContact(species,catalog))&&['humans/'+id,'dex/'+species].every(k=>['scene.json','scene.bin'].every(n=>catalog.entries[k+'/'+n]));
}
function validSurfContact(id,catalog){const v=catalog?.surfContacts?.[id];return !!v&&v.source==='dex/'+id+'/scene.bin'&&[v.scale,v.submerged,v.seatAdjustment,v.height,v.top,v.span].every(Number.isFinite)&&v.top>0&&v.span>0&&v.scale>0&&v.submerged>=.03&&v.seatAdjustment<=0}
const contact=(id,catalog)=>id===183?[1.045,.307,0]:id===184?[1.08,.307,0]:id===313?[.535,.622,0]:validSurfContact(id,catalog)?[catalog.surfContacts[id].scale,catalog.surfContacts[id].submerged,catalog.surfContacts[id].seatAdjustment]:[.535,.622,0];
// SurfWake.swift: fixed world rings/history and native wet mask.
export class SurfWake{
 constructor(){this.history=[];this.rings=[];this.surface=0;this.contact=[0,0,0,0];this.course=[0,0];this.bend=0;this.last=null;this.load=200;this.callArc=null;this.cells=[];this.width=0}
 get compression(){return this.load>=34?0:.08*cos(this.load*.238)*exp(-.096*this.load)}
 shore(s){this.cells=s.tiles||[];this.width=s.width||0}
 wet(p){let x=Math.round(p.x),z=Math.round(p.z);return x<0||x>=this.width||z<0||z*this.width+x>=this.cells.length||(this.cells[z*this.width+x]>>>12)===1}
 rebase(shift){for(const q of [...this.history,...this.rings]){q.point[0]+=shift[0];q.point[1]+=shift[1]}if(this.last){this.last.point[0]+=shift[0];this.last.point[1]+=shift[1]}}
 advance(){this.contact=[0,0,0,0];this.course=[0,0];this.callArc=null;this.history=this.history.filter(q=>++q.age<=38);this.rings=this.rings.filter(q=>++q.age<=43);if(this.load<34)this.load++}
 splash(center,surface,landing){if(landing)this.load=0;this.surface=surface;this.rings.push({point:[...center],strength:landing?1:.72,age:0})}
 call(hand,center,age,amount){if(age>=14&&age<=42)this.callArc=[V(hand[0],1.13,hand[1]),V(center[0],.52,center[1]),min(1,max(0,(age-14)/14)),amount]}
 sample(center,forward,level,amount,power,clock){
  this.surface=level;this.contact=[...center,amount,level];this.course=forward.map(q=>q*power*amount);
  if(this.last){const step=hypot(center[0]-this.last.point[0],center[1]-this.last.point[1]),turn=atan2(forward[0]*this.last.forward[1]-forward[1]*this.last.forward[0],forward[0]*this.last.forward[0]+forward[1]*this.last.forward[1]);if(step>.012&&step<.5)this.bend+=(max(-.55,min(.55,turn/step))-this.bend)*.09}
  this.last={point:[...center],forward:[...forward]};
  const last=this.history.at(-1);
  if(power>.11&&amount>.97&&(!last||hypot(last.point[0]-center[0],last.point[1]-center[1])>.071))this.history.push({point:[...center],normal:[forward[1],-forward[0]],energy:power,clock,age:0});
  if(power<.06&&amount>.99&&Math.trunc(clock)%36===11)this.rings.push({point:[...center],strength:.28,age:0})
 }
 uniforms(){const r=this.rings.at(-1);return {enabled:this.contact[2]>.001||!!r,contact:this.contact,course:[...this.course,this.bend],ring:r?[...r.point,r.age,r.strength]:[0,0,0,0]}}
 draw(quiet=false){const ink=new InkGeometry();if(quiet)return ink;
  if(this.callArc){const [o,t,u,amount]=this.callArc,p=o.clone().lerp(t,u).add(V(0,.46*sin(PI*u),0)),l=C(.98,.56,.19,1-amount),dx=V(.079,0,0),dy=V(0,.057,-.052);ink.quad(add(p,dx,-1),add(p,dy),add(p,dx),add(p,dy,-1),l,C(1,.91,.62,1-amount));const strength=sin(PI*amount);if(strength>0)ink.strip([add(t,dx,-7),add(t,dx,7)],[mul(dy,7),mul(dy,7)],C(.36,.92,1,strength),2)}
  for(const q of this.rings){const age=q.age/44,strength=(1-age)*q.strength,radius=.22+1.56*(1-(1-age)**2)*sqrt(q.strength),point=V(q.point[0],this.surface+.055,q.point[1]);
   for(let i=0;i<32;i++){const a=i*PI/16,crest=sin(a*5+q.age*.31)+.41*cos(a*11+1.21),axis=V(cos(a),0,sin(a)),next=V(cos(a+.185),0,sin(a+.185)),rim=radius+.026*crest,p=add(point,axis,rim);if(!this.wet(p))continue;
    const white=C(.73,.98,1,strength*max(0,.65+.34*crest)),blue=C(.16,.69,.94,strength*.43),h=V(0,strength*.063,0);ink.quad(p,add(point,next,rim),add(add(point,next,rim-.073),h),add(add(p,axis,-.073),h),blue,white);
    if(q.strength<=.4)continue;const t=q.age/(14+i%9);if(t>=1)continue;const arc=q.strength*4*t*(1-t),tip=add(add(point,axis,.235+t*(.67+.3*cos(a*11))),V(0,arc*(.28+.155*crest),0)),delta=mul(V(-axis.z,0,axis.x),.042*(1-t)),up=V(0,(.076+.03*crest)*(1-t),0);ink.quad(add(tip,delta,-1),add(tip,up),add(tip,delta),add(tip,up,-1),white,blue)
   }
  }
  for(const side of [-1,1]){let prior=null;for(const q of this.history){const life=q.age/39,pulse=sin(.56*q.clock+side),fleck=sin(q.clock*2.14+side*4.07),intensity=q.energy*(1-life)**2,facing=V(-q.normal[1],0,q.normal[0]),normal=mul(V(q.normal[0],0,q.normal[1]),side),root=V(q.point[0],this.surface+.043,q.point[1]),width=.417+.027*q.age+.059*pulse+.022*fleck,lift=V(0,intensity*(.047+.023*pulse),0),edge=add(add(add(root,normal,width),facing,.18),lift);
   if(!this.wet(edge)){prior=null;continue}const mid=add(add(edge,normal,-(.032+.044*intensity+.025*fleck)),lift),base=add(add(mid,normal,-(.169+.25*life)),lift,-1.52),white=C(.73,.94,1,intensity*max(0,.62+.32*pulse+.22*fleck)),blue=C(.093,.76,.91,intensity*.48);
   if(prior){ink.quad(prior[0],prior[1],mid,edge,prior[3],white);ink.quad(prior[1],prior[2],base,mid,prior[4],blue)}prior=[edge,mid,base,white,blue];
   if(q.age<13){const u=q.age/13,tip=add(add(add(edge,facing,.24+.19*fleck),normal,u*.29),V(0,u*(1-u)*(1.48+.93*pulse),0)),v=V(.049*(1-u),0,0),up=mul(V(0,.061,-.042),1-u);ink.quad(add(tip,v,-1),add(tip,up),add(tip,v),add(tip,up,-1),white,white)}
   if(q.age<21&&fleck>0){const tangent=mul(facing,.057+fleck*.07),span=mul(normal,.032+.021*pulse),foam=add(add(edge,normal,.036+fleck*.095),facing,.044);ink.quad(add(foam,span,-1),add(foam,tangent,-1),add(foam,span),add(foam,tangent),white,blue)}
   if(q.age>6&&fleck>.05){const churn=add(root,normal,.161+.161*pulse+.203*fleck),along=mul(facing,.128+.084*pulse),dx=mul(normal,.034+.022*pulse);ink.quad(add(churn,along,-1),add(churn,dx),add(churn,along),add(churn,dx,-1),blue,white.map(v=>v*.72))}
  }}return ink
 }
}
// Surface poses literal SurfRide.sample subset, per observed cartridge frame.
export class SurfRide{
 constructor(){this.reset()}
 reset(){this.map=null;this.frame=null;this.previous=null;this.lastRide=null;this.cached=null;this.swimming=false;this.species=0;this.calling=0;this.time=0;this.heading=0;this.power=0;this.stroke=0;this.wake=new SurfWake();this.current=new CurrentRide();this.column=null;this.crossing=null;this.arrival=0;this.lastField=null;this.lastActors=null;this.held=null;this.holdDestination=null}
 get active(){return this.swimming||!!this.wake.history.length||!!this.wake.rings.length}
 draw(quiet=false){if(this.column)return this.column.draw(quiet);const g=this.wake.draw(quiet);g.vertices.push(...this.current.draw(quiet).vertices);return g}
 sample(s,actors,catalog,map){
  if(this.frame===s.frame&&this.map===s.id)return this.cached??actors;
  let hero=actors.find(a=>a.id===255),signal=s.surf;
  if(this.map!==s.id){const joining=this.crossing&&((this.lastRide?.phase===3&&signal?.phase===5)||(this.lastRide?.phase===5&&signal?.phase===3)),link=this.meta?.links?.find(l=>l.id===s.id);if(this.swimming&&link&&[3,5].includes(signal?.phase)&&this.previous){const shift=[-link.x,-link.z];this.wake.rebase(shift);this.current.rebase(shift);this.column?.rebase(shift);this.previous=this.previous.map((q,i)=>q+shift[i])}else this.reset();if(joining)this.arrival=35;this.map=s.id}
  if(this.frame!==null&&(s.frame<this.frame||s.frame-this.frame>120)){this.reset();this.map=s.id}
  this.meta=map;this.frame=s.frame;this.wake.advance();
  if(!surfSupported(signal,hero,catalog)){
   if(this.swimming){const wake=this.wake;this.reset();this.wake=wake;this.map=s.id;this.meta=map;this.frame=s.frame}return this.cached=actors
  }
  const {phase,jump:progress}=signal,deep=phase===5,partner=this.swimming&&this.species&&(phase!==1||!signal.partner||signal.partner===this.species)?this.species:signal.selected||313;
  this.species=partner;this.swimming=true;this.time++;
  const girl=[89,92,93,112].includes(hero.graphic),a=angle(hero.facing);if(!this.previous)this.heading=a;const course=this.current.sample(signal,hero,s.id,this.heading);this.heading=course===null?this.heading+atan2(sin(a-this.heading),cos(a-this.heading))*.35:course;
  const forward=[sin(this.heading),cos(this.heading)],target=[hero.x,hero.z],jumping=phase===2||phase===4,entered=phase===2,landing=phase===4,callingNow=phase===1;
  if(callingNow){if(signal.partner&&this.calling<26)this.calling=26;this.calling++}
  let center=this.current.center?.toArray()??[hero.px,hero.pz];if(callingNow||jumping)center=target.map((q,i)=>q+forward[i]*(callingNow?1:entered?0:-1));
  const step=this.previous?hypot(center[0]-this.previous[0],center[1]-this.previous[1]):0;if(step>1.75)this.wake=new SurfWake();
  const speed=step<.5&&(phase===3||deep)?min(1,8*step):0;this.power+=(speed-this.power)*.235;this.stroke+=deep?.039+.129*this.power:.064+.158*this.power;
  const motion=sin(this.stroke),buoyancy=.042*motion+.021*sin(this.time*.11+1.17),surface=s.id===0x1200?.075:.028,seat=jumping?(entered?progress:1-progress):1,flight=jumping?sin(progress*PI):0,load=entered?ramp((progress-.84)*6):0,bounce=phase===3?this.wake.compression:0,flotation=surface+buoyancy-.087*load-bounce;
  const amount=callingNow?ramp((this.calling-25)/13):landing?1-ramp((progress-.22)*1.58):1,turn=callingNow?2.61*(1-ramp((this.calling-56)/45)):0,marill=partner===183,azumarill=partner===184,[scale,submerged,seatAdjustment]=contact(partner,catalog),pitch=marill?.096:azumarill?.143:.009,offset=marill?.207:azumarill?.376:0,bodyYaw=this.heading+turn;
  const body={id:SURF_MOUNT,graphic:partner,asset:'dex/'+partner,deck:true,surfMount:true,mapId:s.id,px:center[0]-sin(bodyYaw)*offset,pz:center[1]-cos(bodyYaw)*offset,scale:scale*amount,lift:flotation-submerged*amount+(callingNow?.43*sin(PI*ramp((this.calling-25)/32)):0),tilt:pitch+.048*cos(this.stroke)+.029*this.power,yaw:bodyYaw,phase:this.stroke,weight:this.power,flash:1-amount};
  let trainer={...hero,deck:true,surfRider:true,action:0,weight:1,yaw:this.heading,scale:hero.scale??.84};
  if(callingNow){trainer.graphic=girl?93:3;const cue=4*ramp(this.calling/27)+2*ramp((this.calling-27)/24)+5*ramp((this.calling-73)/35);trainer.phase=cue*2*PI/12;trainer.yaw+=.25*sin(PI*ramp((this.calling-12)/87));const q=.128*sin(PI*ramp((this.calling-12)/89));trainer.px=target[0]-forward[0]*q;trainer.pz=target[1]-forward[1]*q;trainer.tilt=0;trainer.lift=0;this.wake.call([trainer.px,trainer.pz],[body.px,body.pz],this.calling,amount)}
  else{trainer.graphic=girl?92:2;let arc=seat<1?5*seat:5+12*(this.stroke%(2*PI))/(2*PI);trainer.phase=arc*2*PI/18;trainer.px=jumping?target[0]-forward[0]*(1-progress):center[0];trainer.pz=jumping?target[1]-forward[1]*(1-progress):center[1];trainer.tilt=seat*.026*cos(this.stroke)+.189*flight*(1-2*progress);trainer.lift=.79*flight+(flotation+(marill?-.072:-.085)-.027*motion)*seat+seatAdjustment*seat+(landing?.045*flight:0)}
  if(deep)divePose(trainer,body,this.time,this.stroke,this.power,girl);
  this.crossing=signal.diveTick>0?{rider:{...trainer},mount:{...body},ascending:deep,frame:0}:null;if(this.crossing)diveStroke(signal.diveTick,deep,trainer,body);else if(this.arrival>0){this.arrival--;diveArrive(deep,35-this.arrival,trainer,body);if(!deep&&this.arrival===26)this.wake.splash(center,surface,true)}
  this.current.fit(trainer,body);
  if(callingNow&&this.calling===54||phase===3&&this.lastRide?.phase===2||landing&&this.lastRide?.phase===3)this.wake.splash(center,surface,phase===3);
  this.wake.shore(s);if(deep){this.column??=new DiveColumn();this.column.sample(trainer,this.power,this.time,this.stroke,s)}else{this.column=null;this.wake.sample(center,forward,surface,amount,this.power,this.time)}this.previous=center;this.lastRide={...signal};
  this.lastField=s;this.lastActors=actors;this.held=null;this.holdDestination=null;this.cached=actors.map(q=>q.id===255?trainer:q);if(amount>.001)this.cached.push(body);return this.cached
 }
 // SurfRide.hold: continue the already-observed pair through the native
 // fade/loader without advancing cartridge state or creating a new actor.
 hold(s,catalog,map){
  if(!s?.diveTransition||!this.swimming||!this.lastField||!this.lastRide||!this.cached||this.lastField.id!==map.id)return null;
  if(s.frame<this.frame||s.frame-this.frame>120)return null;
  if(this.held?.frame===s.frame)return this.held;
  const from=this.lastField.id,dest=s.destination,deep=this.lastRide.phase===5;
  const admissible=id=>Number.isInteger(id)&&id!==from&&catalog.areas?.[id]&&(this.crossing?DIVE_MAPS.has(id)!==deep:deep&&DIVE_MAPS.has(id)&&map.links?.some(l=>l.id===id));
  if(admissible(dest))this.holdDestination=dest;
  if(!admissible(this.holdDestination))return null;
  const held={...this.lastField,frame:s.frame,locked:false,diveHold:true};
  if(!this.crossing){if(!deep)return null;const destination=this.holdDestination;this.sample(held,this.lastActors,catalog,map);this.holdDestination=destination;return this.held=held}
  const shot=this.crossing,steps=Math.max(1,s.frame-this.frame);if(shot.frame+steps>110)return null;
  let rider,mount;for(let i=0;i<steps;i++){
   shot.frame++;this.time++;rider={...shot.rider};mount={...shot.mount};diveStroke(80+shot.frame,shot.ascending,rider,mount);this.wake.advance();
   if(shot.ascending){this.column??=new DiveColumn();this.column.sample(rider,1,this.time,mount.phase,held)}else{const f=[sin(rider.yaw),cos(rider.yaw)];if(shot.frame===7||shot.frame===16)this.wake.splash([rider.px,rider.pz],.028,shot.frame===7);this.wake.sample([rider.px,rider.pz],f,.028,1-ramp(shot.frame/22),0,this.time)}
  }
  this.frame=s.frame;this.cached=this.cached.map(a=>a.id===255?rider:a.id===SURF_MOUNT?mount:a);return this.held=held
 }

}
// Source SurfRide.palette, supported fitted species; CurrentRide.banked is
// identity outside a forced current (which this subset explicitly guards).
export function surfPalette(joints,body){
 validateRig(joints);if(!fitted.has(body.graphic))return null;const t=body.phase,stroke=.29+.71*body.weight,mat=[];
 for(const bone of joints){let x=0,y=0,z=0;const n=bone.name,s=bone.pivot[0]>=0?1:-1;
  if(['LEar1','REar1'].includes(n)){x=-.28+.13*cos(t);y=.13*s;z=-s*(.84+.08*sin(t))}
  else if(/^[LR]Ear[234]$/.test(n)){const q=t-.36*Number(n.at(-1));x=-.10+.19*stroke*sin(q);z=.08*s*cos(q)}
  else if(['LFoot','RFoot'].includes(n))x=.72+.45*stroke*cos(t+s*1.37);
  else if(['LForeArm','RForeArm'].includes(n))y=-s*(.52+.49*stroke*sin(t-.75));
  else if(['Mask','head'].includes(n)){x=-.066*cos(t);y=.034*sin(t);z=.043*sin(t)}
  else if(['L_Ear','R_Ear','left_ear','right_ear'].includes(n)){x=.25+.108*cos(t-.6*s);y=-s*.09;z=-s*(.134+.093*sin(t))}
  else if(['L_Rim','R_Rim'].includes(n))x=.169*sin(t-PI/2);
  else if(['L_Paddle','R_Paddle','left_arm_01','right_arm_01'].includes(n)){y=-s*stroke*.53*sin(t);z=-s*(.94+.31*stroke*cos(t))}
  else if(['L_Paw','R_Paw','left_arm_02','right_arm_02'].includes(n))x=.46*sin(t-.48);
  else if(['L_Pad','R_Pad','left_foot','right_foot'].includes(n))x=.67+.36*stroke*cos(t+s*1.39);
  else if(['LArm','RArm'].includes(n)){if(body.graphic===184){x=.17*sin(t);y=-s*.74*stroke*sin(t);z=-s*(.71+.31*stroke*cos(t))}else{x=.11*sin(t);y=s*.18*stroke*sin(t);z=-s*(.198+.167*stroke*cos(t))}}
  else if(n==='Float')z=.35*sin(t*.91);
  else if(/^tail/i.test(n)&&/\d/.test(n)){const j=Number(n.replace(/\D/g,'')),q=t-j*.34;x=(j===1?.37:0)+.047*cos(q);y=.103*sin(q)*stroke}
  const m=new T.Matrix4().makeRotationY(y).multiply(new T.Matrix4().makeRotationX(x)).multiply(new T.Matrix4().makeRotationZ(z)),p=V(...bone.pivot),d=p.clone().sub(p.clone().applyMatrix4(m));m.setPosition(d);mat.push(bone.parent<0?m:mat[bone.parent].clone().multiply(m))
 }return bankPalette(mat,body)
}
export function applySurfSkin(basePos,baseNormal,skin,palette,pos,normal){
 for(let i=0;i<pos.length;i+=3){let x=0,y=0,z=0,nx=0,ny=0,nz=0;for(let j=0;j<4;j++){const q=i/3*4+j,w=skin.weights[q];if(!w)continue;const m=palette[skin.indices[q]].elements,a=basePos[i],b=basePos[i+1],c=basePos[i+2],u=baseNormal[i],v=baseNormal[i+1],k=baseNormal[i+2];x+=w*(m[0]*a+m[4]*b+m[8]*c+m[12]);y+=w*(m[1]*a+m[5]*b+m[9]*c+m[13]);z+=w*(m[2]*a+m[6]*b+m[10]*c+m[14]);nx+=w*(m[0]*u+m[4]*v+m[8]*k);ny+=w*(m[1]*u+m[5]*v+m[9]*k);nz+=w*(m[2]*u+m[6]*v+m[10]*k)}pos[i]=x;pos[i+1]=y;pos[i+2]=z;const length=hypot(nx,ny,nz)||1;normal[i]=nx/length;normal[i+1]=ny/length;normal[i+2]=nz/length}
}
