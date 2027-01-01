// Source translation: Superdream RescueRig.swift, initial Treecko/Zigzagoon
// palettes. Copyright 2026 Anshu Chimala and contributors; PolyForm
// Noncommercial 1.0.0. Uses native joint names, pivots and two-link IK.
import * as T from './vendor/three/three.module.min.js';
import {smooth,clamp} from './emerald-rescue-motion.mjs';
import {rescueRigBeat} from './emerald-torchic-rig.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),sin=Math.sin,cos=Math.cos,pi=Math.PI;
export function treeckoLeg(down,forward){
 const thigh=Math.hypot(.121,.048),shin=Math.hypot(.131,.045),reach=Math.min(thigh+shin-.0001,Math.max(.06,Math.hypot(down,forward))),angle=Math.atan2(forward,down);
 const upper=angle+Math.acos((thigh*thigh+reach*reach-shin*shin)/(2*thigh*reach)),lower=angle-Math.acos((shin*shin+reach*reach-thigh*thigh)/(2*shin*reach)),hip=Math.atan2(.048,.121)-upper;
 return[hip,Math.atan2(-.045,.131)-lower-hip]
}
export function rescuePalette(joints,species,{tick,ally=0,beat:raw,cheer=0}){
 const hero=species===277,time=tick/60,b=rescueRigBeat(raw),attacks=(b?.side??0)===(species===ally?1:-1),age=b?.performanceAge??0,hit=b?.impact??-1,status=b?.ranged===true;
 const rest=b?.missed?1-b.resolve:1-smooth(hit,7,34),swing=attacks&&!status?rest:0,vocal=attacks?(b?.force??0)*rest:0,flinch=attacks?0:(1-smooth(hit,6,32))*(hit<0?0:1),landing=b?.landing??0;
 const guardWeight=attacks?0:1,brace=guardWeight*smooth(age,110,170)*(1-(b?.resolve??0))+landing*.64,breath=sin(time*3.9),listen=sin(time*1.9),angles={},offset=V(),set=(key,x,y,z)=>angles[key]=V(x,y,z);
 if(hero){
  const victory=species===ally?cheer:0,spring=sin(pi*smooth(victory,13,39)),raise=smooth(victory,10,26)*(1-smooth(victory,46,76)),crouch=sin(pi*smooth(victory,0,14))+.76*sin(pi*smooth(victory,36,52));
  const coil=swing*smooth(age,24,79)*(1-smooth(age,92,112)),takeoff=clamp((age-107)/65),air=4*takeoff*(1-takeoff)*swing,flight=swing*smooth(age,106,129)*(1-smooth(age,152,177))*(1-smooth(hit,0,5));
  const snap=b?.smash??0,wind=swing*smooth(age,85,143)*(1-snap),follow=swing*smooth(hit,0,6),drop=swing*snap,guardUp=attacks?vocal:brace*.42+flinch,catchWeight=sin(pi*smooth(hit,10,24))*(attacks?0:1);
  const sink=.098*coil+.032*brace+.054*follow+.061*catchWeight+.035*landing+.067*crouch;offset.y=-sink;
  const twist=-.59*coil-.48*wind+.28*drop+.34*follow-.23*raise,pitch=.14+.04*breath+.55*coil+.35*follow-.43*flinch+.21*air+.27*catchWeight-.17*raise;
  set('Chest',pitch,twist,.07*listen-.16*wind+.18*follow);set('Head',-pitch*.68+.095*breath+.18*vocal,-twist*.74+.095*listen,-.1*listen+flinch*.27);
  const sway=p=>p*(1.5-.5*p*p);set('Tail',.09+.11*breath+.35*coil+.14*flight+.31*follow,.20*sway(listen)-twist*.58+.39*sin(pi*smooth(victory,17,62)),0);set('Tip',.15*sin(time*3.9-.8)-.29*air+.26*landing,.16*sway(sin(time*1.9-.74))-.6*wind,0);
  for(const side of ['L','R']){const s=side==='L'?1:-1,lead=s<0,hop=attacks?sin(pi*clamp((hit-8)/19)):sin(pi*smooth(hit,15,35));
   const lift=(lead?.159:.089)*flight+(lead?.07:.035)*hop+(lead?.082:.137)*spring,step=(lead?.157:-.195)*flight+s*.105*hop-s*.095*spring,[hip,knee]=treeckoLeg(.252-sink-lift,.003+step+.047*coil);
   set(side+'Hip',hip,0,s*.055);set(side+'Knee',knee,0,0);set(side+'Foot',-hip-knee+.48*flight+.27*hop,.09*s,0);
   const ready=.36+.08*sin(time*3.9+s)+guardUp*.67,arm=lead?.41*coil-3.11*wind-1.04*drop+.88*follow:-1.14*coil+.73*wind+1.13*drop,roll=1.29-.31*wind-.35*flinch+.19*drop;
   set(side+'Arm',arm-ready+.24*raise,-s*.12+(lead?-.55:0)*raise,-s*roll+(lead?-2.01:.59)*raise);set(side+'Elbow',0,-s*(.56+.51*coil-.48*drop)+(lead?-.31:-.18)*raise,s*.15+(lead?-.31:-.08)*raise);set(side+'Hand',-.17*breath+.44*wind-.22*follow+.4*raise,.08*s,s*.12+(lead?.41:0)*raise)
  }
 }else{
  const crouch=swing*smooth(age,16,88)*(1-smooth(age,91,111)),run=swing*(b?.gallop??0),cycle=b?.gait??0,drive=swing*(b?.smash??0),call=attacks?vocal:0,tuck=.078*crouch+.045*brace+.036*landing+.038*drive;offset.y=-tuck;
  set('Hips',.18*cos(cycle)*run-.21*drive,0,0);set('Spine1',.045*breath+.15*crouch-.16*cos(cycle)*run,-.13*run*sin(cycle),.13*run*sin(cycle));set('Spine2',-.15*flinch-.13*call,0,0);set('Neck',-.08*breath+.2*crouch-.38*call,.12*listen,0);set('Head',.09*run+.16*drive-.27*flinch+.085*sin(cycle)*run,.08*sin(time*3),.11*listen+.18*flinch);set('Jaw',.42*call+.17*flinch+.055*run,0,0);
  const brush=lag=>smooth(sin((time-lag/60)*1.9),.5,1);set('Tail1',.13*breath+.37*crouch,.17*brush(8)+.18*run*sin(cycle-.7),0);set('Tail2',.17*listen-.24*run,.13*brush(16),0);
  for(const side of ['L','R']){const s=side==='L'?1:-1,stride=sin(cycle+s*.49)*run,fold=(1-cos(cycle+s*.49))*.39*run,twitch=Math.max(0,sin(time*3.1+s)*5-4);
   set(side+'Arm',-.86*stride-3.8*tuck-fold,0,0);set(side+'ForeArm',6.8*tuck+fold*1.6,0,0);set(side+'Hand',.55*stride-3*tuck+flinch*.5,0,0);set(side+'Thigh',.75*stride-3*tuck,0,0);set(side+'Foot',5.7*tuck+.51*fold,0,0);set(side+'Toe',-2.7*tuck-.41*stride,0,0);set(side+'Ear1',-.44*run-.32*flinch,0,s*(.31*twitch-.22*call));set(side+'Ear2',-.21*crouch,0,s*.18*twitch)
  }
 }
 // RescueRig.transforms uses local Y*X*Z about each original bind pivot.
 const result=[];for(const joint of joints){const v=angles[joint.name]||V(),rotation=new T.Quaternion().setFromEuler(new T.Euler(v.x,v.y,v.z,'YXZ')),p=V(...joint.pivot),translation=p.clone().sub(p.applyQuaternion(rotation));if(joint.parent<0)translation.add(offset);const m=new T.Matrix4().makeRotationFromQuaternion(rotation).setPosition(translation);result.push(joint.parent<0?m:result[joint.parent].clone().multiply(m))}
 return result;
}
