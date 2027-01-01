// Port of the initial rescue timing and root poses from Superdream:
// Encounter.swift, BattleBeat.swift, MoveSlash.swift, BattleStage.swift.
// Copyright 2026 Anshu Chimala and contributors. PolyForm Noncommercial 1.0.0.
// A visual timeline only: the cartridge decides moves, misses, damage and fainting.
import {STARTERS} from './emerald-rescue.mjs';
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const envelope=(x,a,b,c,d)=>smooth(x,a,b)*(1-smooth(x,c,d)),pi=Math.PI;
const contactMoves=new Set(['scratch','pound','tackle']),statusMoves=new Set(['growl','leer','howl','stringshot']);
export function announcement(s){
 if(s?.mode!==3)return null;
 const m=/^(.*?) used ([A-Z ]+)!?$/i.exec(s.caption?.trim()||'');if(!m)return null;
 const move=m[2].trim().toLowerCase(),side=/^(wild|foe)\s/i.test(m[1])?-1:1;
 if(!contactMoves.has(move)&&!statusMoves.has(move))return null;
 const actor=side>0?s.ally:s.foe;
 // Require the real combatant's ROM move list, not an inferred move from HP.
 if(!actor?.moves?.some(x=>x.name.toLowerCase()===move))return null;
 return {move,side,status:statusMoves.has(move)};
}
export class RescuePerformance{
 constructor(){this.reset()}
 reset(){this.frame=null;this.previous=null;this.beat=null;this.recovery=null;this.caption='';this.releaseFrame=0;this.entrance=0;this.departure=0;this.confirmed=null;this.hit=null}
 // Latch only the exact native transition callbacks, only after confirmation.
 // No fake battle is entered; an unexpected callback restores Classic.
 observe(s,frame){
  if(!s&&this.departure>0&&this.confirmed&&Number.isFinite(frame))s={phase:'rescue-transition',frame};
  if(!s){this.reset();return null}
  const f=Number.isFinite(s.frame)?s.frame:frame;
  if(this.frame!==null&&(f<this.frame||f-this.frame>210))this.reset();
  const dt=this.frame===null?0:Math.max(0,f-this.frame);this.frame=f;
  if(s.phase==='rescue-transition'){
   if(!this.confirmed||this.departure+dt>=210){this.reset();return null}
   this.departure+=Math.max(1,dt);return{...this.confirmed,frame:f,departing:true,departure:this.departure,ready:false,cursor:-1,caption:''};
  }
  if(s.phase!=='rescue'){this.reset();return s}
  if(s.mode<3){
   this.confirmed=s.mode===2?s:null;this.departure=0;this.previous=null;this.beat=null;this.recovery=null;this.releaseFrame=0;this.entrance=0;this.caption='';return s
  }
  const prior=this.previous,same=prior&&prior.ally.id===s.ally.id&&prior.foe.id===s.foe.id;
  if(!same){
   this.beat=null;this.recovery=null;this.hit=null;this.caption='';
   this.releaseFrame=s.mode>=4||s.ally.hp<s.ally.maxHP||s.foe.hp<s.foe.maxHP||(!this.confirmed&&!/^Wild .*appeared/i.test(s.caption)&&!/^Go!/i.test(s.caption))?149:0;
  }
  this.confirmed=null;this.departure=0;this.entrance+=Math.max(dt,1);
  if(this.beat){if(!(this.recovery&&this.beat.age===0))this.beat.age+=dt;if(this.beat.age>=(this.beat.status?211:264)||s.mode>=4)this.beat=null}
  if(this.recovery){this.recovery.contact+=dt;if(this.recovery.contact-((this.recovery.move==='tackle'&&this.recovery.side<0)?5:this.recovery.move==='pound'?4:0)>=(this.recovery.knockout?90:38))this.recovery=null}
  if(this.hit){this.hit.age+=dt;if(this.hit.age>90)this.hit=null}
  // A contact is released only on a decrease in the ROM's actual combatant HP.
  if(same){const struck=s.foe.hp<prior.foe.hp?1:s.ally.hp<prior.ally.hp?-1:0;
   if(struck){const target=struck>0?s.foe:s.ally;
    if(this.beat&&!this.beat.status&&this.beat.side===struck){
     this.recovery={...this.beat,contact:0,knockout:target.hp===0};this.beat=null;
    }else if(!this.recovery||this.recovery.side!==struck){this.hit={side:struck,age:0,knockout:target.hp===0}}
   }
  }
  if(s.caption!==this.caption){const announced=announcement(s);
   if(announced)this.beat={...announced,age:0,contact:null,knockout:false};
   // Never re-trigger identical buffered text on repeated RAM samples.
   this.caption=s.caption;
  }
  if(s.mode>=4||s.ally.hp<s.ally.maxHP||s.foe.hp<s.foe.maxHP)this.releaseFrame=149;
  if(/^Go!/i.test(s.caption)||this.releaseFrame>0)this.releaseFrame=Math.min(149,this.releaseFrame+Math.max(dt,1));
  this.previous=s;
  return{...s,performance:{beat:this.recovery?{...this.recovery}:this.beat?{...this.beat}:null,hit:this.hit?{...this.hit}:null,entrance:this.entrance,releaseFrame:this.releaseFrame,release:smooth(Math.max(0,this.releaseFrame-40),52,79)}};
 }
}
const moveForward=(p,actor,d)=>{p.x+=.8*actor*d;p.z-=.6*actor*d};
const moveNear=(p,actor,side,d)=>{p.x+=.6*actor*side*d;p.z+=.8*actor*side*d};
// The source's neutral marks, with authored lane spread.
export function neutralPose(side){const shift=(2.05-1.3)*side;return{x:10-side*1.04-.8*shift,z:15+side*.78+.6*shift,y:0,yaw:side===1?2.215:-.927,tilt:0,scale:1,flash:0}}
export function battlePose(side,beat,hit,release=1){
 const p=neutralPose(side),action={coil:0,drive:0,air:0,back:0,voice:0,shock:0,land:0,ready:0,rake:0};
 if(side===1&&release<1){p.scale=release*(2-release);p.flash=1-release;p.y=.62*Math.sin(release*pi)}
 if(beat?.missed){const age=beat.scriptAge??beat.age,dodge=smooth(age,49,85)*(1-smooth(age,96,138)),lateral=beat.side;
  if(side!==beat.side){p.x+=.6*lateral*.52*dodge;p.z+=.8*lateral*.52*dodge;p.y+=.12*Math.sin(pi*smooth(age,48,95));p.yaw+=.46*dodge;p.tilt-=.13*dodge;return{pose:p,action}}
  const raw=battlePose(side,{...beat,missed:false},hit,release),resolve=smooth(age,97,144),weight=1-resolve,base={...p};p.x=base.x+(raw.pose.x-base.x)*weight;p.z=base.z+(raw.pose.z-base.z)*weight;p.yaw=base.yaw+Math.atan2(Math.sin(raw.pose.yaw-base.yaw),Math.cos(raw.pose.yaw-base.yaw))*weight;p.tilt=raw.pose.tilt*weight;p.y=raw.pose.y*weight;p.flash=raw.pose.flash*weight;if(!beat.status){p.x-=.6*lateral*.19*dodge;p.z-=.8*lateral*.19*dodge;p.y+=.14*Math.sin(pi*resolve)}for(const k of Object.keys(action))action[k]=raw.action[k]*weight;return{pose:p,action}
 }
 if(!beat){if(hit&&hit.side!==side){const k=1-smooth(hit.age,6,32);p.tilt=-.11*k;p.y+=.035*k;if(hit.knockout){p.scale*=1-smooth(hit.age,50,78);p.y+=.54*smooth(hit.age,33,78)}}return{pose:p,action}}
 const a=beat.age,h=beat.contact===null?-1:beat.contact-(beat.move==='tackle'&&beat.side<0?5:beat.move==='pound'?4:0),own=side===beat.side;
 const land=Math.sin(pi*smooth(h,23,36)),finish=smooth(h,7,30),smash=smooth(beat.contact??0,0,5);
 if(beat.status){
  if(beat.move==='howl'){
   // MoveTechnique.swift: one inhale and one lift, with planted feet.
   if(own){const breath=envelope(a,10,40,48,72),call=envelope(a,52,86,144,197);p.tilt=.13*breath-.19*call;action.coil=.13*breath;action.voice=.85*call}
   return {pose:p,action};
  }
  if(beat.move==='stringShot'){
   // MoveTechnique.swift: followed by its actual native tension envelope.
   const force=envelope(a,48,80,193,259),pressure=envelope(a,108,162,252,336);
   if(own){p.tilt=(.14+.033*Math.sin(a*.117))*force;moveForward(p,side,.16*force);action.voice=.55*force}
   else {const resist=Math.sin(a*.14)*pressure;p.tilt=.13*pressure+.04*resist;moveForward(p,side,.16*pressure);action.coil=.18*pressure;p.yaw+=.11*resist}
   return {pose:p,action};
  }
  const charge=envelope(a,32,99,104,128),force=envelope(a,66,94,157,208);
  let pressure=beat.move==='leer'?envelope(a,110,127,146,190):[0,1,2].reduce((sum,i)=>{let x=clamp((a-59-i*24)/88)*3.1-(2.6-(beat.side<0?.72:.39)-force*.17);return sum+envelope(x,-.24,.10,.10,.96)*(1-i*.13)},0);
  if(own){p.tilt=.27*charge-force*(beat.move==='growl'?.26:-.11)+force*Math.sin(a*.19)*.06;moveForward(p,side,.17*force);action.voice=force;action.coil=charge}
  else{p.tilt=-pressure*.32;moveForward(p,side,-.29*pressure);action.shock=pressure}
  return{pose:p,action}
 }
 if(beat.move==='scratch'){
  // MoveSlash: early HP arrival spends a few ticks closing the native strike.
  const approach=1-smooth(a,217,262),loaded=smooth(a,94,171)*approach,extra=10*(1-loaded),tick=h-extra*(1-smooth(h,5+extra,33)),strike=smooth(h,0,extra+3);
  if(own){const back=clamp((tick-8)/19),hop=4*back*(1-back),stay=1-smooth(tick,8,28),wind=approach*(1-strike),tuck=envelope(a,18,76,92,113),leap=clamp((a-101)/67),air=4*leap*(1-leap),settle=smooth(a,167,212),chamber=smooth(a,129,174)*(1-.66*settle),kick=chamber*wind+strike*(1-smooth(tick,3,10)),rake=envelope(tick,1,8,9,19);
   moveForward(p,side,((1.23*leap-.14*tuck)*wind+1.43*strike)*stay);moveNear(p,side,beat.side,(.08*tuck+.21*air+.11*leap)*wind+(side>0?.14:.025)*kick-.12*rake);
   p.y+=(.45*air+.48*leap-.44*settle+.021*tuck)*wind+.34*strike*(1-smooth(tick,3,8))+.27*hop;p.yaw+=side*((.55*tuck-.84*air)*wind-.31*kick+.42*rake);p.tilt=(.23*tuck-.14*air)*wind-.39*kick+.19*rake-.11*hop;
   Object.assign(action,{coil:tuck*wind,drive:kick,air:air*wind,back:hop,rake,land,ready:chamber});
  }else{const t=tick-2,flight=clamp(t/11),arc=4*flight*(1-flight),step=smooth(t,14,29),skid=flight*(2-flight)-step,shock=envelope(t,0,2,3,9),catchFoot=envelope(t,9,15,16,24);
   moveForward(p,side,-.32*skid);moveNear(p,side,beat.side,-.12*skid);p.y+=.105*arc+.34*step*(1-step)+.034*catchFoot+(tick<36?.049*land:0);p.tilt=-.13*arc+.095*catchFoot;p.yaw+=beat.side*(-.24*skid+.09*catchFoot);p.flash=.32*shock;action.shock=shock;action.land=land;
   if(beat.knockout){p.flash+=smooth(tick,32,61);p.y+=.54*smooth(tick,33,78);p.scale*=1-smooth(tick,50,78)}
  }
 }else if(own){
  const ready=envelope(a,23,89,105,141),stay=1-finish,strike=smooth(h,0,5)*stay,rebound=Math.sin(pi*finish),travel=smooth(a,99,176)*stay,air=Math.sin(pi*smooth(a,114,177))*stay,surge=smooth(a,140,181)*stay;
  let reach=.79*travel+.77*surge-.24*ready+.13*strike;p.y+=.27*rebound;
  if(beat.move==='pound'){const takeoff=clamp((a-107)/65),spring=4*takeoff*(1-takeoff),back=4*clamp((h-8)/19)*(1-clamp((h-8)/19)),load=envelope(a,24,79,92,112);reach=(1.08*takeoff*stay+.28*smash*stay)-.047*load;p.y=.54*spring*stay*(1-smash)+.225*back;p.yaw+=-.32*spring*stay+.14*smash*stay;p.tilt=.16*spring*stay-.12*back;}
  else if(beat.side<0){const gallop=envelope(a,83,102,183,209)*(1-smash),gait=(a-92)*2*pi/39,bank=Math.sin((a-91)*.072)*gallop,bound=(1-Math.cos(gait))*.5;p.x+=.6*bank*.20;p.z+=.8*bank*.20;p.yaw+=.37*Math.cos((a-91)*.072)*gallop;p.y=.135*bound*gallop+.055*strike+.16*rebound;reach=(1.04*smooth(a,88,197)+.45*smash)*stay-.065*ready+.04*strike;}
  else{p.y+=.47*air+.12*strike;p.tilt=ready*.26-air*.18+strike*.22}
  moveForward(p,side,reach);Object.assign(action,{coil:ready,drive:strike,air,back:rebound,land,ready:travel});
 }else if(h>=0){
  const recoil=clamp((h-2)/14),kick=1-(1-recoil)**2,settle=smooth(h,18,35),arc=4*recoil*(1-recoil);
  moveForward(p,side,-(side>0?.43:.51)*(kick-settle));p.y+=(side>0?.16:.24)*arc+Math.sin(pi*settle)*.105;p.tilt=-.26*arc+.16*Math.sin(pi*settle);p.flash=.36*(1-smooth(h,3,10));action.shock=arc;action.land=land;
  if(beat.knockout){p.flash+=smooth(h,32,61);p.y+=smooth(h,33,78)*.57;p.scale*=1-smooth(h,50,78)}
 }
 return{pose:p,action}
}
export function departurePose(p,age){const absorb=smooth(age,6,31);return{...p,z:p.z+(16.33-p.z)*absorb,scale:p.scale*(1-absorb),y:p.y+.27*Math.sin(pi*absorb),flash:Math.sin(pi*absorb)}}

// Native Encounter.pitch and stageThrow: authored trainer morph frames and hand grips.
export function trainerThrow(grip,starter,elapsed,releaseFrame,departure=0,trainerOpening=false){
 const t=Math.max(0,releaseFrame-(trainerOpening?63:40)),waiting=.42*(1+Math.sin(elapsed*.046))*(1-smooth(t,0,12));
 const phase=waiting+Math.min(12,t<18?t/6:t<30?3+(t-18)/4:6+(t-30)/4),drive=envelope(t,14,32,36,58);
 const base={x:7.24,z:15.52,yaw:1.32,scale:1,pitch:drive},index=Math.min(5,Math.floor(phase)),u=clamp(phase-index);
 if(!Array.isArray(grip)||grip.length<7)return{trainer:base,phase};
 const local=grip[index].map((n,i)=>n+(grip[index+1][i]-n)*u),hip=.13*drive*smooth(local[1],.13,1.34),angle=base.yaw;
 const hand=[base.x+local[0]*Math.cos(angle)+(local[2]+hip)*Math.sin(angle),base.z+(local[2]+hip)*Math.cos(angle)-local[0]*Math.sin(angle)];
 const travel=clamp((t-30)/22),pickup=departure?smooth(departure,30,106):1,from=10+(starter-1)*1.61,height=local[1]-drive*.045*(1-travel)+(.78-local[1])*travel+4*travel*(1-travel)*.52;
 const pos=[hand[0]+(8.96-hand[0])*travel,hand[1]+(15.78-hand[1])*travel];
 const glow=Math.sin(pi*smooth(departure,4,32)),open=smooth(t,47,54)+.9*glow;
 const ball={open,flash:Math.max(glow,open),x:from+(pos[0]-from)*pickup,z:16.33+(pos[1]-16.33)*pickup,y:.19+(height-.19)*pickup+.72*Math.sin(pi*pickup),scale:(1.62-.83*pickup)*(1-smooth(t,54,61)),tilt:-.39*(1-pickup)+travel*6.28,yaw:pickup*6.42+travel*6.28};
 return{trainer:base,phase,ball:t<61?ball:null};
}

// BattleStage.approach and closing: derive run-up and return intervals by
// probing the authored root track, then close only the extra neutral lane.
const approachCache=new Map();
export function nativeApproach(move){
 if(approachCache.has(move))return approachCache.get(move);
 const travel=(age,contact)=>{const p=battlePose(1,{move,side:1,age,contact,status:false,knockout:false},null,1).pose,b=neutralPose(1);return .8*(p.x-b.x)-.6*(p.z-b.z)};
 const ready=travel(200,null),ages=Array.from({length:41},(_,i)=>40+i*4),first=ages.find(a=>travel(a,null)>ready*.12)??118,last=ages.find(a=>travel(a,null)>ready*.88)??184,middle=(first+last)/2,half=Math.max(31,(last-first)/2+7);
 const go=ready>.45?[Math.max(26,middle-half),Math.min(192,middle+half)]:[112,180],leap=ready>.45?0:.27,end=38;
 const peak=Math.max(...Array.from({length:11},(_,i)=>travel(200,i))),gap=2.6-peak;
 const leave=Array.from({length:end-6},(_,i)=>i+6).find(t=>travel(200,t)<peak*.93)??9,start=Math.min(Math.max(7,leave-1),end-18),settled=Array.from({length:end-start-4},(_,i)=>start+4+i).find(t=>travel(200,t)<peak*.14)??end,back=[start,Math.min(end-1,Math.max(settled,start+19))];
 const plan={go,back,leap,gap};approachCache.set(move,plan);return plan
}
export function stagedBattlePose(side,beat,hit,release,fronts=[.6,.6],entrance=149,edge=null){
 const result=battlePose(side,beat,hit,release),p=result.pose,home=fronts.map(front=>Math.min(.75+Math.min(1.5,Math.max(0,front-.75)*.85),Math.max(0,entrance*.028)));
 const ownIndex=side>0?0:1;moveForward(p,side,-(home[ownIndex]-.75));
 if(beat&&!beat.status&&beat.side===side){
  const plan=nativeApproach(beat.move),u=clamp((beat.age-plan.go[0])/(plan.go[1]-plan.go[0])),run=.45*u+.55*u*u*(3-2*u),blow=beat.contact===null?0:smooth(beat.contact,0,4),quit=beat.contact===null?smooth(beat.age,232,262):smooth(beat.contact,plan.back[0],plan.back[1]),close=(.88*run+(1-.88*run)*blow)*(1-quit);
  let gap=edge?.gap??plan.gap;
  if(beat.contact!==null&&beat.contact<=4){const a=battlePose(1,beat,null,1).pose,b=battlePose(-1,beat,null,1).pose,raw=.8*(b.x-a.x)-.6*(b.z-a.z)-1.5;if(Math.abs(raw-gap)<.7)gap=raw}
  const room=clamp((edge?edge.reach+edge.surface:fronts[0]+fronts[1])-.10-gap,-1.9,2.6);
  moveForward(p,side,(home[0]+home[1]-room)*close);p.y+=plan.leap*4*u*(1-u)*(beat.contact===null?1:0)
 }
 return result
}
