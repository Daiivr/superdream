// Literal browser translation of Superdream TorchicRig.swift and the initial
// Rescue BattleBeat/MoveTimeline cues. Copyright 2026 Anshu Chimala and
// contributors; PolyForm Noncommercial 1.0.0. Original skin/rig assets external.
import * as T from './vendor/three/three.module.min.js';
import {smooth,clamp} from './emerald-rescue-motion.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), right=V(1,0,0),up=V(0,1,0),front=V(0,0,1);
const Q=(angle,axis)=>new T.Quaternion().setFromAxisAngle(axis,angle);
const turn=v=>Q(v.y,up).multiply(Q(v.x,right)).multiply(Q(v.z,front));
const add=(a,x,y,z,w=1)=>a.addScaledVector(V(x,y,z),w),sin=Math.sin,cos=Math.cos;
const env=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
// The web observer already uses announcement age from the message buffer (not
// from its last printed glyph). Thus native performanceAge uses that raw age.
export function rescueRigBeat(raw){
 if(!raw)return null;
 const age=raw.age,performanceAge=age,impact=raw.contact==null?-1:raw.contact-(raw.move==='tackle'&&raw.side<0?5:raw.move==='pound'?4:0);
 const status=!!raw.status,missed=!!raw.missed,resolve=missed?smooth(age,97,144):status?smooth(age,raw.move==='stringShot'?299:raw.move==='howl'?174:150,raw.move==='stringShot'?360:raw.move==='howl'?235:211):smooth(impact,7,37);
 const smash=smooth(raw.contact??0,0,5),force=status?raw.move==='stringShot'?env(age,48,80,193,259):raw.move==='howl'?env(age,45,82,161,218):env(age,66,94,157,208):0;
 const pressure=(!status||raw.move==='howl')?0:raw.move==='stringShot'?env(age,108,162,252,336):raw.move==='leer'?env(age,110,127,146,190):[0,1,2].reduce((p,i)=>p+env(clamp((age-59-i*24)/88)*3.1-(2.6-(raw.side<0?.72:.39)-force*.17),-.24,.10,.10,.96)*(1-i*.13),0);
 return {...raw,age,performanceAge,impact,status,ranged:status,missed,resolve,smash,force,pressure,statusDuration:raw.move==='stringShot'?364:raw.move==='howl'?239:215,landing:sin(Math.PI*smooth(impact,23,36)),gait:(performanceAge-92)*(Math.PI*2/39),gallop:env(performanceAge,83,102,183,209)*(1-smash)};
}
const hold=b=>b.missed?1-b.resolve:b.status?1-smooth(b.age,b.statusDuration-23,b.statusDuration-1):b.ranged?1:1-smooth(b.age,213,263);
class Step{
 constructor(){this.free=0;this.delta=V();this.angles=V();this.curl=0;this.spread=0}
 reach(w,x,y,z,pitch,yaw,bend,fan=0){this.free+=w;add(this.delta,x,y,z,w);add(this.angles,pitch,yaw-.25,-.18*x,w);this.curl+=bend*w;this.spread+=fan*w}
}
function motion(tick,hero,b){
 const near=hero?-1:1,time=tick/60,breath=time*4.8,rock=sin(time*2.4),busy=b?smooth(b.age,0,27)*Math.min(hold(b),1-b.resolve):0;
 const faint=b?.knockout&&b.side!==(hero?1:-1)?smooth(b.impact,0,12):0,quiet=(1-busy)*(1-faint),t=tick%297;
 const reversal=smooth(t,75,85),look=smooth(t,29,40)-reversal*1.65+smooth(t,97,122)*.65,peep=env(t,77,84,84,94),skip=env(t,187,202,207,218)*quiet,nod=env(t,191,210,210,224)*quiet;
 const m={near,shift:V(.012*rock-near*.032*skip,-.016+.009*sin(breath),0),body:V(.06+.06*sin(breath-.5),.09*rock,-.049*rock),face:V(-.115+.052*sin(breath-1.13)+.19*nod,near*(.073+.35*look*quiet),.06*sin(time*3)-near*.22*look*quiet),crest:V(.091*sin(breath-1.82)+.18*quiet*peep-.25*nod,.068*sin(breath),.076*rock-near*.32*(reversal-smooth(t,78,88))*quiet),tail:V(.13+.18*sin(breath+.7),.35*sin(time*3.16),0),fan:.07*sin(breath-1.1),gape:.4*quiet*peep,lead:new Step(),trail:new Step(),fall:0};
 m.lead.reach(skip,.043,-.089,.083-.11*nod,.02,.28,.29);return m;
}
function emerge(m,t,duration){
 const {near:s}=m,fold=1-smooth(t,5,14),pop=env(t,6,15,17,duration),land=env(t,duration-6,duration,duration,duration+7);
 m.shift.y-=.059*land;add(m.body,.5,-s*.52,s*.21,fold);add(m.body,-.15,s*.18,-s*.16,pop);add(m.body,.26,0,0,land);
 add(m.face,.65,-s*.75,s*.3,fold);add(m.face,-.18,s*.21,-s*.2,pop);add(m.face,.28,0,0,land);
 m.crest.x+=-.64*fold+.2*pop-.37*land;m.crest.y+=.29*pop;m.fan+=.36*pop-.21*fold;m.gape+=pop;m.tail.x+=.33*fold-.48*pop;
 m.lead.reach(fold,.033,-.073,.05,.47,.18,.54);m.trail.reach(fold,.034,-.064,.025,.57,.21,.58);
 m.lead.reach(pop,.064,-.092,.098,-.48,.19,-.11,.15);m.trail.reach(pop,.052,-.127,-.071,.64,.34,.23);
}
function call(m,b,sustain){
 const t=b.age,cry=b.move==='growl',inhale=cry?env(t,15,48,49,65):0;
 let pulse=cry?[59,83,107].reduce((p,o)=>p+env(t,o-8,o+1,o+4,o+16),0):0;
 const voice=b.force*sustain;pulse*=sustain;const note=cry?.36*voice+.72*pulse:voice*.53,s=m.near;
 m.shift.y+=-.044*inhale+.012*note;m.shift.z+=.036*note-.021*inhale;m.body.x+=.21*inhale+.23*voice+.15*pulse;m.face.x+=.17*inhale-.08*note;m.face.y+=s*(.17*inhale-.14*voice);m.face.z+=s*(.13*note*sin(t*.13)-.16*inhale);m.gape+=note;m.fan+=.22*voice+.19*pulse-.16*inhale;add(m.crest,.31*inhale-.31*pulse,.29*note,s*.13*pulse);m.tail.x+=.43*inhale-.54*note;
}
function strike(m,b,w,shortReach){
 const scratch=b.move==='scratch',running=b.side<0&&b.move==='tackle',t=b.performanceAge,hit=b.impact;
 const coil=env(t,24,81,91,113)*w,spring=env(t,88,111,114,139)*w,ready=smooth(t,100,144)*w,drive=smooth(b.contact??0,0,running?5:4)*w,back=env(hit,8,17,20,29),land=b.landing,s=m.near;
 add(m.shift,-s*.034,-.057,-.042,coil);m.shift.y-=.054*land;add(m.body,.18,-s*.51,s*.19,coil);add(m.face,-.13,s*.18,-s*.18,coil);
 m.fan+=-.18*coil+.27*spring+.28*drive+.24*land;add(m.tail,.39,s*.54,0,coil);add(m.tail,-.62,-s*.64,0,ready);add(m.crest,.27*coil-.62*spring-.4*ready,.2*spring,0);m.crest.x+=.52*drive+.36*back-.42*land;m.gape+=.36*spring+.79*drive;
 if(scratch){
  const tuck=env(t,107,132,140,168)*w,extend=smooth(t,142,177)*w,rake=env(hit,0,3.6,6,14),high=extend*(1-smooth(hit,0,5)),slash=smooth(hit,0,5)*w;
  m.shift.z+=shortReach?-.15*extend+.088*rake:.12*extend+.34*rake;m.shift.y+=.064*rake;m.shift.x-=s*.047*rake;
  add(m.body,-.12,s*.44,s*.44,tuck);add(m.body,.11,-s*.64,s*.26,high);add(m.body,-.47,-s*.2,-s*.12,slash);m.body.x-=(shortReach?.13:.48)*rake;
  add(m.face,.26,.53,-s*.31,tuck);add(m.face,.29,s*.21,-s*.17,high);add(m.face,-.04,s*.11,s*.2,slash);m.crest.z-=s*.42*high;m.fan+=.26*tuck;
  m.lead.reach(tuck,.058,-.069,.024,.55,.47,.63);m.lead.reach(high,.077,.014,.137,-.69,.28,-.21,.19);m.lead.reach(slash,-.021,-.061,.15,.28,-.18,.37,.1);m.trail.reach(ready,.036,-.097,-.119,.95,.22,.38);
 }else{
  const run=running?b.gallop*w:0,stride=running?cos(b.gait*.5):0,swing=running?sin(b.gait*.5):0,leap=running?0:env(t,112,137,161,177)*w;
  if(running){m.shift.z+=.064*ready+.31*smooth(b.contact??0,3,5.4)*w;m.shift.y+=.083*drive}
  else if(shortReach){m.shift.z-=.19*ready-.046*drive;m.body.x-=.12*ready}else m.shift.z+=.064*ready+.175*drive;
  add(m.body,.26*ready+.15*drive,-s*.31*run*stride,s*.18*run*swing);add(m.face,.22*ready+.26*drive,s*.13*stride*run,s*.22*drive);
  const step=.117*swing;m.lead.reach(run,.029,-.12-.038*stride,step,-3*step,.27,.15);m.trail.reach(run,.029,-.12+.038*stride,-step,3*step,.27,.15);m.lead.reach(leap,.054,-.094,.102,-.31,.24,.04);m.trail.reach(leap,.041,-.107,-.11,.83,.29,.34);
 }
 add(m.body,-.26,s*.26,-s*.18,back);add(m.body,.28,0,0,land);m.face.x+=-.14*back+.19*land;m.lead.reach(back,.053,-.115,-.064,.52,.29,.33);m.trail.reach(back,.03,-.093,.11,-.33,.14,.09);
}
function react(m,b,w){
 const h=b.impact,brace=b.ranged?0:smooth(b.performanceAge,88,166)*w,pressure=b.pressure*w,shake=pressure*sin(b.age*.36),hurt=env(h,0,4,6,15),tossed=env(h,2,8,9,17),catchWeight=env(h,9,16,18,26),land=b.landing,s=m.near;
 m.shift.y-=.037*brace+.029*pressure+.062*catchWeight+.036*land;m.shift.z+=.027*brace-.056*hurt;add(m.body,.26,s*.27,-s*.12,brace);add(m.face,-.09,-s*.12,s*.13,brace);
 m.body.x-=.16*pressure+.35*hurt;m.body.z+=s*(.31*hurt+.07*shake);add(m.face,-.32,-s*.48,s*.34,tossed);m.face.x+=.084*shake+.32*catchWeight+.17*land;m.body.x+=.31*catchWeight+.16*land;m.fan+=.31*hurt+.21*pressure-.16*brace;m.crest.x+=-.42*pressure+.45*hurt-.73*tossed+.34*catchWeight;add(m.tail,-.48*hurt+.37*catchWeight,s*(.64*tossed+.2*shake),0);m.gape+=.86*hurt+.29*pressure;
 m.lead.reach(tossed,.063,-.062,.117,-.57,.37,.13,.16);m.trail.reach(tossed,.048,-.112,.045,.29,.44,.43);
 if(b.knockout){const limp=smooth(h,14,31);m.fall=smooth(h,17,34)-.064*env(h,34,37,37,43);
  m.shift.lerp(V(0,-.013,0),limp);m.body.lerp(V(.21,0,0),limp);m.face.lerp(V(.31,s*.29,-s*.08),limp);m.crest.lerp(V(-.68,-.11,s*.35),limp);m.tail.lerp(V(-.76,s*.08,0),limp);m.fan+=(-.23-m.fan)*limp;m.gape+=(.31-m.gape)*limp;
  m.lead.reach(limp,.021,-.11,.074,-.52,.27,.48);m.trail.reach(limp,-.026,-.115,.04,.08,-.48,.25,-.12);
 }
}
function leg(j,i,s,step,hip,lift,rot){
 const a=V(...j[i].pivot),b=V(...j[i+1].pivot),c=V(...j[i+2].pivot),thigh=b.clone().sub(a),shin=c.clone().sub(b),u=thigh.length(),v=shin.length(),w=Math.max(1,step.free),offset=hip.z-a.z;
 const planted=c.clone().add(V(s*.019,.001,offset*smooth(Math.abs(offset),.052,.132))).sub(hip);
 const target=planted.multiplyScalar(Math.max(0,1-step.free)).add(step.delta.clone().multiply(V(s,1,1)).divideScalar(w));
 const foot=turn(V(0,s*.25,0).add(step.angles.clone().multiply(V(1,s,s)).divideScalar(w)));
 const toe=V(0,-c.y,.188).applyQuaternion(foot).y-Math.max(0,step.curl)*.115,heel=V(0,-.054,-.114).applyQuaternion(foot).y;
 target.y=Math.max(target.y,.001-hip.y-lift-Math.min(toe,heel));const d=Math.min(u+v-.0001,Math.max(Math.abs(u-v)+.0001,target.length()));
 const axis=target.clone().normalize(),pole=right.clone().cross(axis).normalize(),along=(u*u+d*d-v*v)/(2*d),knee=axis.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-along*along)));
 rot[i]=new T.Quaternion().setFromUnitVectors(thigh.normalize(),knee.clone().normalize());rot[i+1]=new T.Quaternion().setFromUnitVectors(shin.normalize(),axis.clone().multiplyScalar(d).sub(knee).normalize());rot[i+2]=foot;
 for(let k=0;k<3;k++){const yaw=(k-1)*s,curl=step.curl*(k===1?1:.81);rot[i+3+k]=foot.clone().multiply(turn(V(curl,yaw*step.spread,-yaw*curl*.63)))}
}
export function torchicPalette(joints,{tick,hero,beat:raw,inBattle,starter,throwTime=-1,foeThrow=-1,foeSpecies,pose={}}){
 if(joints.length!==31||joints[5].name!=='Crest'||joints[19].name!=='RThigh'||joints[25].name!=='LThigh')return joints.map(()=>new T.Matrix4());
 const b=inBattle?rescueRigBeat(raw):null,m=motion(tick,hero,b);
 let lean=0,tilt=b?(pose.tilt||0):0,lift=b?(pose.y||0):0;
 if(b){const sustain=hold(b);lean=tilt*sustain;if(b.side===(hero?1:-1)&&!b.missed&&!b.ranged)tilt=lean;const w=sustain*(1-smooth(b.impact,7,18));
  if(b.side!==(hero?1:-1))react(m,b,w);else if(b.ranged)call(m,b,sustain);else strike(m,b,w,hero&&foeSpecies===288)
 }else if(inBattle){if(hero&&throwTime>=52&&throwTime<86)emerge(m,throwTime-52,27);else if(!hero&&foeThrow>=32&&foeThrow<=64)emerge(m,foeThrow-32,25)}
 else if(starter===1){const hop=Math.max(0,sin(tick*.065*.57+1))**3;m.crest.x-=.27*hop;m.fan+=.17*hop;m.trail.reach(hop,.033,-.108,-.069,.52,.26,.37)}
 const root=V(...joints[0].pivot).add(m.shift),q=Array.from({length:joints.length},()=>new T.Quaternion()),v=V(lean,0,0);
 q[0]=turn(m.body.clone().add(v).multiply(V(.54,.86,.56)));q[1]=turn(m.body.clone().add(v));q[2]=turn(m.face.clone().addScaledVector(v,.68));
 const open=Math.min(1,m.gape);q[3]=q[2].clone().multiply(Q(-.41*open,right));q[4]=q[2].clone().multiply(Q(.67*open,right));const t=tick/60,flutter=1-m.fall;
 q[5]=q[2].clone().multiply(turn(V(.76*m.crest.x,.21*m.near,.72*m.crest.z)));
 q[6]=q[5].clone().multiply(turn(V(.45*m.crest.x+.094*flutter*sin(4.8*t-2.7),0,.081*flutter*sin(3.1*t))));
 q[9]=q[0].clone().multiply(turn(m.tail.clone().multiplyScalar(.46)));q[10]=q[9].clone().multiply(turn(m.tail.clone().multiplyScalar(.34).addScaledVector(V(.075*sin(4.8*t),.12*sin(3.16*t-1),0),flutter)));
 for(let i=0;i<8;i++){const a=i*Math.PI/4,ripple=.073*flutter*sin(5.3*t-2*a)-.22*m.body.z*sin(a);q[11+i]=q[1].clone().multiply(Q(m.fan+ripple,V(-cos(a),0,sin(a))))}
 for(let i=0;i<2;i++){const s=i===0?-1:1,plume=m.crest.y+.084*flutter*sin(5.1*t-s);q[7+i]=q[5].clone().multiply(turn(V(.31*m.crest.x,.17*m.near,-s*plume)));const index=19+6*i,hip=root.clone().add(V(...joints[index].pivot).sub(V(...joints[0].pivot)).applyQuaternion(q[0]));leg(joints,index,s,s===m.near?m.lead:m.trail,hip,lift,q)}
 const roll=Q(m.near*1.23*m.fall,front),untilt=Q(-tilt,right),local=untilt.clone().multiply(roll),edge=.21*sin(m.fall*1.23)*(1-smooth(m.fall,0,.52)),pivot=root.clone().addScaledVector(up,edge).applyQuaternion(untilt),palette=[];
 for(let i=0;i<joints.length;i++){const joint=joints[i],rotation=local.clone().multiply(q[i]),p=V(...joint.pivot),socket=joint.parent<0?pivot.clone():p.clone().applyMatrix4(palette[joint.parent]);palette.push(new T.Matrix4().makeRotationFromQuaternion(rotation).setPosition(socket.sub(p.applyQuaternion(rotation))))}
 return palette;
}
// A source palette maps each bind-space point directly into posed model space.
// Convert to Three's parent-relative joints, preserving that exact matrix.
export function bindPalette(joints,bones,palette){
 const world=palette.map((m,i)=>m.clone().multiply(new T.Matrix4().makeTranslation(...joints[i].pivot)));
 for(let i=0;i<bones.length;i++){const p=joints[i].parent,m=p<0?world[i]:world[p].clone().invert().multiply(world[i]);m.decompose(bones[i].position,bones[i].quaternion,bones[i].scale)}
}
