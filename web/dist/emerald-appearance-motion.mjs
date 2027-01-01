// Direct translation of AppearanceMotion in Superdream RescueRig.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Only the currently supported single-battle moves are enabled by the caller.
import * as T from './vendor/three/three.module.min.js';
import {smooth} from './emerald-rescue-motion.mjs';
import {rescueRigBeat} from './emerald-torchic-rig.mjs';
const sin=Math.sin,cos=Math.cos,pi=Math.PI,env=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
export function appearanceLink(j,joints){
 const key=j.name.toLowerCase().replace(/[^a-z]/g,''),side=j.pivot[0]<0?-1:1,order=Number(j.name.match(/\d/)?.[0]??0),crab=joints.some(q=>q.name==='Sway'),parent=joints[j.parent];
 let kind='fixed';
 if(key==='ore')kind='compass';
 else if(['sway','roll','shell'].includes(key))kind='shell';
 else if(key==='cap')kind='cap';
 else if(key.endsWith('fist'))kind='glove';
 else if(key.endsWith('claw'))kind='claw';
 else if(key.endsWith('finger'))kind='finger';
 else if(key.endsWith('hip')&&crab)kind='crabLeg';
 else if(j.name==='LFan'&&parent?.name==='LEar'||j.name==='RFan'&&parent?.name==='REar')kind='earTip';
 else if(key.includes('wing')||key.endsWith('fan'))kind='wing';
 else if(key.includes('tail')||key==='tip'||key==='brush')kind='tail';
 else if(key.includes('ear')||key.includes('hackle'))kind='ear';
 else if(['crown','plume','gill','fringe','crest','leaf'].some(k=>key.includes(k)))kind='fin';
 else if(key.endsWith('head')||key==='face')kind='head';
 else if(key.endsWith('neck'))kind='neck';
 else if(key==='jaw'||key.includes('mouth'))kind='jaw';
 else if(['chest','ribs','tuck','thorax'].includes(key)||key.startsWith('spine'))kind='torso';
 else if(key.endsWith('forearm')||key.endsWith('elbow'))kind='elbow';
 else if(key.endsWith('arm')||key.endsWith('fore'))kind='arm';
 else if(['wrist','hand','grip'].some(k=>key.endsWith(k)))kind='grasp';
 else if(['hip','rear','thigh'].some(k=>key.endsWith(k)))kind='hip';
 else if(['knee','leg','calf'].some(k=>key.endsWith(k)))kind='knee';
 else if(key.includes('foot')||key.endsWith('toe')||key.endsWith('paw'))kind='foot';
 else if(['fold','back','loin','rump','breast'].includes(key))kind='segment';
 return {kind,side,order}
}
function signal(tick,side,raw){
 const beat=rescueRigBeat(raw),age=beat?.performanceAge??0,t=beat?.impact??-1,attacking=beat?.side===side,ranged=beat?.ranged===true,stay=1-(beat?.resolve??0);
 return {time:(tick%36000)/60,load:attacking?env(age,24,90,94,145)*stay:0,run:attacking&&!ranged?(beat?.gallop??0):0,
 drive:attacking&&!ranged?smooth(age,94,167)*stay:0,phase:beat?.gait??0,impact:attacking?0:env(t,0,3,6,20),recoil:attacking?0:env(t,7,16,18,35),
 bracing:attacking?0:smooth(age,67,118)*stay*(1-smooth(t,0,6)),rigid:0,cast:attacking&&ranged?smooth(age,42,99)*stay:0,spin:attacking&&ranged?smooth(age,20,151):0}
}
export function articulateAppearance(segment,p){
 const s=segment.side,t=p.time,breath=sin(t*3.5),glance=sin(t*1.7),pace=sin(p.phase+s*1.57)*p.run,counter=.5*(1-cos(p.phase+s*1.57))*p.run;
 let x=0,y=0,z=0,dx=0,dy=0,dz=0;
 switch(segment.kind){
 case 'torso':x=.039*breath+.32*p.load-.15*p.impact+.12*p.recoil;y=(.08*glance-.21*p.load+.23*p.drive)*(1-p.rigid);z=.04*cos(1.28*t)+.10*p.run*sin(p.phase);dy=-.022*p.bracing-.043*p.load+.014*breath;break;
 case 'neck':x=-.12*p.load-.13*p.cast;y=.08*glance;z=.04*breath;break;
 case 'head':x=-.05*breath+.18*p.drive-.27*p.impact+.11*p.bracing;y=.10*sin(2.24*t)-.18*p.drive+.11*p.load;z=.12*glance+.14*p.impact;break;
 case 'jaw':x=.04*(1+breath)+.33*p.cast+.17*p.impact;break;
 case 'tail':{const lag=segment.order*.54;x=.11*sin(3.63*t-lag)+.22*p.drive-.18*p.recoil;y=.21*sin(2.38*t-lag)-.20*p.load+.17*pace;break}
 case 'ear':case 'fin':case 'earTip':{
 const flick=time=>Math.max(0,sin(time*2.14+s)*7-6);
 if(segment.kind==='earTip'){x=-.21*p.drive;y=-s*.11*p.load;z=s*.12*(flick(t-4/60)-flick(t))}
 else{x=.082*sin(5.44*t-.61*segment.order+s*.74)-.23*p.impact-.28*p.drive;z=s*(.18*flick(t)+.09*p.cast)}break}
 case 'wing':x=-.21*p.drive;y=-s*.11*p.load;z=s*(.23+.36*p.cast)*sin(t*12.1+.12*s);break;
 case 'arm':x=.06*sin(3.6*t+s)-.74*pace+p.load*(s>0?-.42:.68)-p.drive*(s>0?.81:-.39)-.35*p.cast;y=-s*(.24*p.drive+.17*p.bracing);z=s*(.11*p.cast-.24*p.impact);break;
 case 'elbow':x=.51*counter;y=-s*(.17+.54*p.load);z=.04*breath;break;
 case 'grasp':x=.077*breath+.12*p.drive-.10*p.cast;break;
 case 'hip':x=.77*pace-.23*p.load;break;
 case 'knee':x=.26*p.load-.65*counter;break;
 case 'foot':x=-.37*pace+.39*counter;dy=.07*counter;dz=.08*pace;break;
 case 'crabLeg':{const stride=p.phase+pi*segment.order+s*1.57;y=-s*.52*sin(stride)*p.run;z=s*.21*Math.max(0,cos(stride))*p.run;break}
 case 'claw':y=-s*(.21+.38*p.drive-.22*p.load);x=.09*breath-.28*p.bracing-.52*p.rigid;break;
 case 'finger':x=.15+.17*sin(2.9*t+s)-.34*p.drive;break;
 case 'shell':x=.046*breath+.19*p.load;y=.16*glance;z=-.11*p.impact;dy=.01*breath-.028*p.rigid-.018*p.load;break;
 case 'compass':y=.22*sin(1.18*t)+2*pi*p.spin;break;
 case 'cap':y=-.13*glance;dy=.012+.012*sin(t*3.56)+.036*p.cast;break;
 case 'glove':{const lag=sin(3.4*t+.9*s);x=-.11*lag;y=-.21*s*p.cast;z=s*(.13*breath+.39*p.load);dy=.061*lag+.16*p.cast-.09*p.impact;dz=(s>0?.34:-.17)*p.drive-.16*p.load;break}
 case 'segment':{const crawl=sin(t*4.2-.74*segment.order);dy=.009*crawl*(1+.64*p.run);x=.041*crawl-.06*p.impact;y=.061*glance;break}
 }
 return {angles:[x,y,z],shift:[dx,dy,dz]}
}
export function appearancePalette(joints,{tick,side,beat}){
 const pulse=signal(tick,side,beat),palette=[];
 for(const joint of joints){
  const {angles,shift}=articulateAppearance(appearanceLink(joint,joints),pulse),rotation=new T.Quaternion().setFromEuler(new T.Euler(...angles,'YXZ')),p=new T.Vector3(...joint.pivot);
  const local=new T.Matrix4().makeRotationFromQuaternion(rotation).setPosition(p.clone().sub(p.applyQuaternion(rotation)).add(new T.Vector3(...shift)));
  palette.push(joint.parent<0?local:palette[joint.parent].clone().multiply(local))
 }
 return palette
}
// SpeciesAppearance.Tiles.eyes and Encounter.expression (current move scope).
export function appearanceEyes(id,tick,side,raw){
 const b=rescueRigBeat(raw);let cell=0;
 if(b){const attacking=b.side===side;if(attacking){if(b.performanceAge>=20&&b.impact<14&&b.resolve<.88)cell=1}
  else if(b.impact>=0&&(b.impact<10||b.knockout))cell=4;
  else if(b.impact>=0&&b.impact<19||b.pressure>.55)cell=2;
 }else {const blink=(tick+id*13)%(160+id%53);cell=blink<2||blink===6?2:blink<6?4:0}
 return [cell%2/2,Math.floor(cell/2)/4]
}
