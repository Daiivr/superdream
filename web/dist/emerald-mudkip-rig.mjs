// Direct translation of the original MudkipRig.swift Stance and solve.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Root travel remains the responsibility of the existing battle stage.
import * as T from './vendor/three/three.module.min.js';
import {smooth} from './emerald-rescue-motion.mjs';
import {rescueRigBeat} from './emerald-torchic-rig.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),W=(x=0,y=0,z=0,w=0)=>new T.Vector4(x,y,z,w),
 sin=Math.sin,cos=Math.cos,pi=Math.PI,right=V(1,0,0),up=V(0,1,0),front=V(0,0,1),
 Q=(a,axis)=>new T.Quaternion().setFromAxisAngle(axis,a),turn=v=>Q(v.y,up).multiply(Q(v.x,right)).multiply(Q(v.z,front)),
 add=(a,x,y,z,w=1)=>a.addScaledVector(V(x,y,z),w),
 paw=(a,x,y,z,w,weight)=>a.addScaledVector(W(x,y,z,w),weight),
 env=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
function stance(time,quiet,hero){
 const breath=sin(3.75*time),lag=sin(3.75*time-.9),sway=sin(1.97*time),look=smooth(sin(1.34*time-.7),.57,.98)*quiet,pip=look*sin(12*time),glance=hero?.83:.29;
 return{shift:V(.008*sway-.018*look,-.008+.008*breath,.007*lag),
 hips:V(.024*lag,.046*sway,-.017*sway),chest:V(-.041*breath-.036*look,-.034*sway,.022*sway),
 head:V(-.097-.066*lag+.056*pip,.07-.1*sway+glance*look,-.065*sway-.24*look+.038*pip),
 jaw:-.32+.046*lag+.16*look+.06*pip,flare:.11*breath+.31*look,crest:V(-.062+.115*breath,.12*sway,.12*look+.05*lag),
 bend:.095*lag-.15*pip,tail:V(.27+.09*lag,.43*sin(4.87*time)-.14*look,.065*sway),
 wave:.34*sin(4.87*time-1.26)+.18*look,roll:0,travel:0,hands:[W(.015,.055,.053,.29).multiplyScalar(look),W()],feet:[W(),W()]};
}
function emerge(p,t,end){
 const air=1-smooth(t,-10,0),tuck=1-smooth(t,-23,-11),catchWeight=env(t,-6,1,1,end),rebound=smooth(t,0,end),flick=sin(pi*rebound);
 p.shift.y-=.053*catchWeight;p.hips.x+=.17*air;p.chest.x+=-.2*air+.062*catchWeight;add(p.head,-.23,.23,-.18,air);add(p.head,.48,-.34,.29,tuck);p.head.x+=.32*catchWeight-.18*flick;
 p.jaw+=.34*air-.11*catchWeight;p.flare+=.86*air-.7*tuck;p.crest.x+=-.51*tuck+.27*catchWeight;
 const trail=rebound*rebound*(1-rebound);p.bend+=.36*flick+.45*trail-.21*air;p.tail.x+=-.33*air+.38*catchWeight;p.tail.y+=.62*tuck;p.wave-=.5*air;
 for(let i=0;i<2;i++){const reach=i===0?1:.68;paw(p.hands[i],.049,.071,.119,-.53,air*reach);paw(p.hands[i],-.04,.043,-.16,1.08,tuck);paw(p.feet[i],.037,.071,-.091,.67,air)}
}
function strike(p,b,hero,target,weight){
 const t=b.performanceAge,hit=b.impact,finish=smooth(hit,7,30),staying=weight*(1-finish),ready=env(t,17,84,92,118)*staying,run=!hero&&b.move==='tackle',charge=smooth(t,94,134)*staying,cycle=b.gait,gait=run?b.gallop*weight:0,bound=(1-cos(cycle))*.5*gait,snap=smooth(b.contact??0,0,run?5:4);
 const leap=run?bound:env(t,107,137,149,176)*staying*(1-snap),drive=snap*staying,approach=charge*(1-snap),back=sin(pi*finish),land=b.landing,rake=b.move==='scratch'?approach:0,jolt=env(hit,0,4,5,13);
 add(p.shift,-.018,-.048,-.046,ready);p.shift.y-=.022*approach+.04*land;p.shift.z+=.034*drive;
 add(p.hips,-.068,.12,.06,ready);add(p.hips,-.14,-.11,-.11,leap);add(p.chest,.071,-.16,-.05,ready);add(p.chest,-.17,.13,.14,leap);add(p.chest,.13,-.21,-.16,drive);add(p.chest,-.21,.09,.1,back);
 add(p.head,.29,.1,-.14,ready);add(p.head,.37,-.11,.12,approach);add(p.head,-.23,.12,.11,leap);add(p.head,.39,-.19,-.25,drive);add(p.head,-.27,.22,.24,back);add(p.head,.25,-.09,-.11,land);add(p.head,-.28,-.28,.31,rake);
 p.jaw+=-.1*ready+.22*leap-.13*drive+.19*back;p.flare+=.72*ready-.94*charge+.88*jolt;p.crest.x+=.2*ready-.53*charge+.36*jolt+.25*back;p.bend+=-.28*leap+.44*env(hit,2,9,10,20)-.17*land;
 p.tail.x+=.47*ready-.12*leap+.35*drive+.3*land;p.tail.y+=-.56*ready+.48*charge-.69*back;p.wave+=.44*leap-.66*jolt+.29*land;
 if(run){p.hips.x+=.14*sin(cycle)*gait;p.head.x+=.115*sin(cycle-.48)*gait;p.chest.z+=.13*sin(cycle*.5)*gait;p.tail.y-=.43*sin(cycle*.5-.8)*gait}
 const lift=env(t,24,38,42,59),trail=env(t,48,65,68,83),pick=(run?.43:1)*staying;
 for(let i=0;i<2;i++){const s=i===0?1:-1,stride=run?-sin(cycle+s*.46)*gait:s*leap;
  paw(p.hands[i],.012,.044,-.039,.31,pick*(i===0?lift:trail));paw(p.feet[i],.017,.038,-.031,.28,pick*(i===0?trail:lift));
  paw(p.hands[i],.035,.072,.068,.19,leap);paw(p.hands[i],0,0,.086,-.65,stride);paw(p.feet[i],.032,.049,-.084,.7,leap);paw(p.feet[i],0,.009,-.035,.19,stride);
  if(run){p.hands[i].y+=.041*Math.abs(stride);p.feet[i].y+=.022*Math.abs(stride)}
  paw(p.hands[i],.044,.046,-.068,.55,drive);paw(p.hands[i],.034,.066,.071*s,.39,back);paw(p.feet[i],.024,.044,.059*s,-.34,back)
 }
 paw(p.hands[0],.057,.086,.075,-.62,rake*(1-.7*leap));
 if(b.move==='tackle'){const long=target===288,hold=hero?(long?.56:.33):.1,reach=long?-.43:.006;p.travel=reach*drive-hold*approach*smooth(t,114,166);if(long)p.travel+=.17*env(hit,3,8,9,17);if(run)p.travel-=.15*sin(pi*smooth(b.contact??0,0,5))}
}
function call(p,b,weight){
 const growl=b.move==='growl',inhale=env(b.age,12,49,51,73)*weight,release=b.move==='absorb'?0:smooth(b.impact,0,24),force=b.force*weight*(1-release);
 let bark=0,echo=0;
 if(growl){p.travel=-.17*force;for(let i=0;i<3;i++){const t=b.age-(59+24*i);bark+=env(t,-4,5,6,18)*weight;echo+=env(t,2,11,12,24)*weight}}
 add(p.shift,-.015,-.039,-.027,inhale);p.shift.z+=.023*force;p.chest.x+=.11*inhale-.052*force;add(p.head,.28,.32,-.14,inhale);add(p.head,-.12,.095,.08,force);p.head.x+=.095*echo-.20*bark;p.jaw+=-.12*inhale+.17*force+.23*bark-.081*echo;p.flare+=-.51*inhale+.43*force+.72*bark;
 add(p.crest,.19*inhale-.27*bark,.14*echo,-.12*force);p.bend+=.22*bark-.38*echo;p.tail.x+=.41*inhale+.29*bark;p.wave+=.41*echo-.15*inhale;paw(p.hands[0],.02,.063,.06,-.31,bark)
}
function defend(p,b,weight){
 const hit=b.impact,brace=b.ranged?b.pressure:smooth(b.performanceAge,77,152),duck=brace*weight*(1-smooth(hit,0,6)),shock=env(hit,0,4,6,16),fling=env(hit,2,8,9,18),catchWeight=env(hit,10,16,17,25),hop=b.knockout?0:env(hit,17,26,27,34),land=b.knockout?0:env(hit,27,32,32,37),shake=b.ranged?sin(b.age*.57)*duck:0;
 add(p.shift,-.01,-.035,-.023,duck);add(p.shift,.015,-.046,-.014,catchWeight);p.shift.y-=.029*land;p.chest.x+=.063*duck-.27*fling+.066*catchWeight;add(p.hips,-.19,.11,.12,fling);
 add(p.head,b.ranged?-.19:.21,.14,.18,duck);add(p.head,-.52,-.41,-.33,shock);add(p.head,.32,.2,.24,catchWeight);add(p.head,-.16,-.1,-.13,hop);add(p.head,.15,.03,.08,land);p.head.y+=.065*shake;p.jaw+=-.088*duck+.38*shock+.088*hop;p.flare+=-.74*duck-.9*fling+.23*shake;
 p.crest.x+=-.41*duck+.46*shock-.43*fling;p.bend+=.38*shock-.58*fling+.29*catchWeight;p.tail.x+=.21*duck-.068*fling+.35*catchWeight;p.tail.y+=.2*duck-.71*shock+.31*hop;p.wave+=.69*fling-.36*catchWeight;
 for(let i=0;i<2;i++){const s=i===0?1:-1;paw(p.hands[i],.067,.083,.115,-.68,fling);paw(p.feet[i],.027,.07,-.055*s,.45,fling);paw(p.hands[i],.022,.046,-.068*s,.38,hop);paw(p.feet[i],.024,.038,.05*s,-.18,hop)}
 if(b.knockout){const slack=smooth(hit,11,24);p.roll=1.48*smooth(hit,14,33)-.12*env(hit,33,38,39,46);p.head.lerp(V(.29,.25,-.27),slack);p.jaw+=(-.41-p.jaw)*slack;p.crest.lerp(V(-.67,-.15,-.34),slack);p.bend+=(-.39-p.bend)*slack;p.tail.lerp(V(.16,.08,-.1),slack);p.wave*=1-slack;p.flare-=.84*slack;paw(p.hands[0],0,.06,.06,.63,slack);paw(p.feet[0],0,.037,-.066,.68,slack)}
}
function solve(j,p,near,time,tilt){
 const mirror=V(1,near,near),result=[],socket=i=>V(...j[i].pivot).applyMatrix4(result[j[i].parent]);
 function place(q){const i=result.length,center=i===0?V(...j[0].pivot).add(p.shift.clone().multiply(V(near,1,1))):socket(i);result.push(new T.Matrix4().makeRotationFromQuaternion(q).setPosition(center.sub(V(...j[i].pivot).applyQuaternion(q))))}
 const hips=turn(p.hips.clone().multiply(mirror)),chest=turn(p.chest.clone().multiply(mirror)),head=turn(p.head.clone().multiply(mirror));place(hips);place(chest);place(head);
 const jaw=head.clone().multiply(turn(V(Math.min(.06,Math.max(-.46,p.jaw)),0,0)));place(jaw);place(jaw.clone().multiply(turn(V(-.11*(p.jaw+.35)+.025*sin(time*7.5),0,0))));
 const crest=head.clone().multiply(turn(p.crest.clone().multiply(mirror))),sail=crest.clone().multiply(turn(V(p.bend,0,-.43*p.crest.z*near)));place(crest);place(sail);place(sail.clone().multiply(turn(V(.47*p.bend,.086*sin(time*3.75-1.3)*near,0))));
 const tail=turn(p.tail.clone().multiply(mirror)),fan=tail.clone().multiply(turn(V(.07*sin(time*3.75-1.1),p.wave,-.24*p.wave).multiply(mirror)));place(tail);place(fan);place(fan.clone().multiply(turn(V(.025,.45*p.wave,.16*p.wave).multiply(mirror))));
 function leg(goal,side,fore){const i=result.length,a=socket(i),u=V(...j[i+1].pivot).sub(V(...j[i].pivot)),v=V(...j[i+2].pivot).sub(V(...j[i+1].pivot)),reach=V(...j[i+2].pivot).add(V(side*goal.x,goal.y,goal.z)).sub(a),axis=reach.clone().normalize(),pole=V(.32*side,0,fore?-1:1),bend=pole.clone().addScaledVector(axis,-axis.dot(pole)).normalize(),d=Math.min(reach.length(),u.length()+v.length()-.0002),along=(d*d+u.lengthSq()-v.lengthSq())/(2*d),upper=axis.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,u.lengthSq()-along*along)));
  place(new T.Quaternion().setFromUnitVectors(u.normalize(),upper.clone().normalize()));place(new T.Quaternion().setFromUnitVectors(v.normalize(),axis.clone().multiplyScalar(d).sub(upper).normalize()));place(turn(V(goal.w,0,0)))}
 for(const s of [-1,1]){const i=s===near?0:1,ripple=sin(time*7.5+1.4*s),spread=p.flare+.12*ripple,gill=head.clone().multiply(turn(V(0,s*(.14-.46*spread),s*.1*spread)));
  place(gill);place(gill.clone().multiply(turn(V(.13*ripple,-.19*s*spread,.34*s*spread))));place(gill.clone().multiply(turn(V(0,-.25*s*spread,.11*ripple))));place(gill.clone().multiply(turn(V(-.14*ripple,-.13*s*spread,-.32*s*spread))));leg(p.hands[i],s,true);leg(p.feet[i],s,false)}
 const down=smooth(p.roll,.66,1.43),fall=Q(-.28*down,right).multiply(Q(near*p.roll,front)),level=Q(-tilt,right),base=new T.Matrix4().makeRotationFromQuaternion(level.clone().multiply(fall)),support=.0005+.18*sin(p.roll)+.026*down;base.setPosition(V(0,support,p.travel).applyQuaternion(level));return result.map(m=>base.clone().multiply(m))
}
export function mudkipPalette(joints,{tick,inBattle=false,ally=0,beat:raw,pose:root={},sending=false,throwTime=0,foeThrow=null,foeSpecies=288}){
 if(joints.length!==31||joints[5].name!=='Crest'||joints[21].name!=='LGill')return joints.map(()=>new T.Matrix4());
 const hero=inBattle&&ally===283,actor=hero?1:-1,time=tick/60,b=inBattle?rescueRigBeat(raw):null;let weight=1,busy=0;
 if(b){const end=b.status?b.statusDuration:264;weight=b.missed?1-b.resolve:1-smooth(b.age,end-47,end-1);busy=weight*smooth(b.age,0,27)*(1-smooth(b.impact,19,37));if(b.knockout&&b.side!==actor)busy=Math.max(busy,smooth(b.impact,0,9))}
 else if(hero&&sending)busy=1-smooth(throwTime,76,86);else if(inBattle&&!hero&&foeThrow!==null)busy=1-smooth(foeThrow,54,70);
 const p=stance(time,1-busy,hero);
 if(b){if(b.side!==actor)defend(p,b,weight);else if(b.ranged)call(p,b,weight);else strike(p,b,hero,hero?foeSpecies:ally,weight)}
 else if(hero&&sending)emerge(p,throwTime-79,7);else if(inBattle&&!hero&&foeThrow!==null&&foeThrow>=32)emerge(p,foeThrow-57,13);
 return solve(joints,p,-actor,time,b?(root.tilt||0):0)
}
