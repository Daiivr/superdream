// Original Superdream Encounter.swift, MoveCamera.swift and MoveCameraFinish.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Ordinary verified trainer meadow encounters. Other arenas and loss
// presentation remain cartridge video until their native branches are ported.
import {smooth} from './emerald-rescue-motion.mjs';
const pi=Math.PI,clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),lerp=(a,b,t)=>a+(b-a)*t;
export function supportsRivalMeadow(f){
 return !!(f?.trainer&&f.flags===12&&f.origin===0x1200&&f.opponent?.id===535&&f.opponent.portrait===72&&f.opponent.partySize===1);
}
// MoveCameraFinish.swift portrait -> installed field appearance. Keep the
// verified early trainer presentations separate; never substitute a costume.
export const TRAINER_SPEAKERS=Object.freeze({53:35,72:89,73:36});
export function supportsTrainerMeadow(f){
 return !!(supportsRivalMeadow(f)||f?.trainer&&f.flags===12&&f.origin===0x1100&&((f.opponent?.id===318&&f.opponent.portrait===53&&f.opponent.partySize===1)||(f.opponent?.id===615&&f.opponent.portrait===73&&f.opponent.partySize===2))&&![2,3,4,5,6,7,8].includes(f.terrain));
}
export function trainerFoeBall(starter,age){
 if(age===null||age<0||age>42)return null;const u=Math.min(1,age/32),open=smooth(age,27,34);
 return{id:401+(starter+1)%3,x:11.04+2.68*(1-u),z:14.22-.84*(1-u),y:.73+(1-u)*(.58+2.4*u),scale:.79*smooth(age,0,5)*(1-smooth(age,34,42)),tilt:-u*2*pi,flash:open,open,yaw:-u*2*pi}
}
export function trainerIntroLens(entrance,releaseFrame,aspect){
 const drift=smooth(entrance,0,224),travel=smooth(entrance,218,334)*(1-smooth(releaseFrame,0,63)),center=mix([7.29,1.19,15.56],[11.16,.82,14.18],travel);center[1]-=.22*Math.sin(pi*travel);
 return {center,values:[.51-.47*travel-.18*(1-drift),.1+.18*travel,0,Math.max(1.13,.94/aspect)+.67*Math.sin(pi*travel)+.28*travel]}
}
export function trainerAirborne(age){if(age==null||age<0)return 0;return smooth(age,0,31)*(1-smooth(age,51,76))}
export class TrainerFinishClock{
 constructor(){this.reset()}
 reset(){this.state=null}
 sample(f){
  if(!supportsTrainerMeadow(f)||f.outcome!==1){this.reset();return null}
  let s=this.state;if(!s||s.trainer!==f.opponent.id||((f.frame-s.frame)>>>0)>1)s={frame:f.frame,trainer:f.opponent.id,age:0,entrance:null,payment:null,bow:null};
  const dt=(f.frame-s.frame)>>>0;s.frame=f.frame;s.age+=dt;for(const k of ['entrance','payment','bow'])if(s[k]!=null)s[k]+=dt;
  const foe=f.battlers[1],line=f.printerOwner===1?foe.stringID:f.battlers[0].stringID;
  if(foe.command===8&&s.entrance==null)s.entrance=0;
  if(line===12||line===30){if(s.entrance==null){s.entrance=60;s.age=Math.max(s.age,146)}if(line===12&&s.bow==null)s.bow=0;if(line===30&&s.payment==null)s.payment=0}
  this.state=s;return {...s,won:true,speaker:TRAINER_SPEAKERS[f.opponent.portrait]??null}
 }
}
export function trainerFinishAlly(s,p,speaker=true){
 const face=smooth(s.age,4,45),answer=speaker?smooth(s.entrance??0,0,45):0,turn=face*(1-answer)+.46*smooth(s.payment??0,10,75),spring=Math.sin(pi*smooth(s.age,13,39)),crouch=Math.sin(pi*smooth(s.age,0,15))+.7*Math.sin(pi*smooth(s.age,37,52));
 return {...p,yaw:p.yaw-1.38*turn-.22*spring,tilt:p.tilt+.12*crouch-.12*spring,y:p.y+.28*spring,pitch:(p.pitch||0)+.1*crouch}
}
export function trainerFinishSpeaker(s){
 if(s.entrance==null)return null;const t=s.entrance,walk=smooth(t,-8,56),stride=Math.sin(pi*walk),acknowledge=Math.sin(pi*smooth(s.bow??0,0,61)),breath=Math.sin(t*.053);
 return {x:10.99+3.88*(1-walk),z:14.31-1.41*(1-walk),y:0,scale:1.04,tilt:.052*acknowledge+.007*breath,yaw:-1.22+.52*smooth(t,25,60)+.013*breath,phase:walk*18.2,weight:Math.min(1,stride*2.7)}
}
export function trainerFinishLens(s,aspect,lens,speaker=true){
 const wide=smooth(aspect,.85,1.28),pull=smooth(s.age,0,52),move=speaker?smooth(s.entrance??0,3,61):0,dolly=smooth(s.entrance??0,61,310)*move,pair=smooth(s.payment??0,4,94),group=smooth(aspect,1.46,1.82),winner=[8.96,.8+.14*wide,15.78],speech=[10.99,1.03+.14*wide+.17*dolly,14.31],aim=mix(mix(winner,speech,move),[9.94-.52*group,.88+.21*wide,15.08],pair),arc=Math.sin(pi*move),azimuth=.31-.74*move-.13*dolly+.42*pair,pitch=.21-.10*move+.12*arc+.21*pair;
 let height=Math.max(1.14+.22*wide+move*(.17-.27*dolly),.95/aspect)+.46*arc;height=lerp(height,Math.max(1.57+.21*group,1.75/aspect),pair);
 const [theta,slope,roll,size]=lens.values;return {...lens,center:mix(lens.center,aim,pull),values:[lerp(theta,azimuth,pull),lerp(slope,pitch,pull),roll*(1-pull),lerp(size,height,pull)]}
}
