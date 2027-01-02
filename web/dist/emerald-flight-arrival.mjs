// FlightArrival and Grip from FlightPose.swift (PolyForm Noncommercial 1.0.0).
// The cartridge's native FlyLand task is the only animation clock.
import * as T from './vendor/three/three.module.min.js';
import {animateFlight,rideSkeleton} from './emerald-flight-pose.mjs';
import {InkGeometry} from './emerald-rescue-ink.mjs';
const {min,max,cos,sin,PI}=Math,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=(x=0,z=0)=>new T.Vector2(x,z),smooth=(t,a,b)=>{let u=max(0,min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
export const FLIGHT_SHELL=9722,FLIGHT_MOUNT=9720;
export function arrivalSupported(p,catalog){const crew=p?.crew;if(!crew||p.phase!==7||![305,309,310,406].includes(crew.species)||!catalog?.entries)return false;const e=catalog.entries,keys=['dex/'+crew.species+(crew.shiny?'-shiny':''),'humans/'+(crew.girl?92:2),'humans/'+(crew.girl?93:3),'rescue'];return keys.every(k=>e[k+'/scene.json']&&e[k+'/scene.bin'])}
export function arrivalGrip(bytes,first,step,count){if(!Number.isInteger(first)||first<0||first>=bytes.length||step<20||step%20||count<2||count>64||count>(bytes.length-first)/step)return null;const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),vertex=o=>V(d.getInt16(o,true)/768,d.getInt16(o+2,true)/768,d.getInt16(o+4,true)/768),hand=[],jump=max(1,Math.floor(step/120000))*20;
 for(let o=first;o<first+step;o+=jump){const p=vertex(o);if(p.x<-.16&&p.x>-.36&&p.y>.46&&p.y<.70&&p.z>-.069)hand.push(o)}
 if(hand.length<4)return null;const center=i=>hand.reduce((v,o)=>v.add(vertex(o+step*i)),V()).divideScalar(hand.length),rest=center(0);let best=-Infinity,frame=0;
 for(let i=1;i<count;i++){const v=center(i),score=v.z-.51*Math.abs(v.y-.91);if(score>best){best=score;frame=i}}
 const raised=center(frame);return raised.z-rest.z>.10?{rest,raised,phase:2*PI*(frame-1)/(count-1)}:null;
}
export function arrivalPalette(joints,pose){const bind=rideSkeleton(pose.graphic,joints);if(!bind||bind==='dragon')return null;const t=pose.flightTime,rig=animateFlight(bind,joints,t,t*.173+sin(t*.041)*.44,.25,1);if(!rig)return null;const pivot=new T.Matrix4().makeTranslation(-rig.seat.x,-rig.seat.y,-rig.seat.z);return rig.palette.map(m=>pivot.clone().multiply(m))}
export class FlightArrival{
 constructor(){this.reset()}
 reset(){this.touchdown=null;this.zoom=0;this.clock=0;this.shell=null;this.carrier=null;this.hero=null}
 sample(p,actors,map,grip=null){
  const player=actors.find(a=>a.id===255);this.zoom=0;this.clock=0;this.shell=this.carrier=this.hero=null;if(!p||p.phase!==7||!player||!p.crew){this.touchdown=null;return actors}
  const t=p.stage===0?0:35-min(35,max(0,p.descent)),tick=p.tick??p.frame;
  if(p.stage>=3&&this.touchdown===null){const elapsed=p.stage===6?54:p.stage===5?27:p.stage===4?1:0;this.touchdown=(tick-elapsed)>>>0}
  const release=min(80,(tick-(this.touchdown??tick))>>>0);if(release>=55)return actors;
  const species=p.crew.species,glide=smooth(t,0,27),approach=1-glide,separate=smooth(t,11,35),jump=sin(PI*separate),hover=smooth(t,15,35),landing=smooth(release,0,12),reach=smooth(release,1,14)*(1-smooth(release,42,54)),returnToHand=smooth(release,14,34),target=Q(player.px,player.pz),arc=Q(-5.2*approach+1.84*hover+.22*landing,.76+.34*approach+.04*hover),heading=1.21+.28*glide-hover*.08-.34*landing,altitude=1.28+1.81*approach+.41*hover-.26*landing,turn=1.31*reach,hand=target.clone().addScaledVector(Q(.38,.32),reach),scale=player.scale??.84,height=scale*(.56+.35*reach);
  let hero={...player,scale,flightPose:true},carrier=null,shell=null;
  if(release<34){const pull=returnToHand*returnToHand,from=target.clone().add(arc).lerp(hand,pull),size=(species===406?1.04:1.13)*(1-returnToHand);if(size>.004)carrier={id:FLIGHT_MOUNT,mapId:map,graphic:species,asset:'dex/'+species+(p.crew.shiny?'-shiny':''),flightMount:true,flightPose:true,px:from.x,pz:from.y,flightTime:253+t+release,lift:altitude+(height-altitude)*pull+.22*sin(PI*pull),scale:size,tilt:.10*approach-.15*hover+.28*returnToHand,weight:1,flash:smooth(release,10,22),yaw:heading}}
  if(separate<1){const leaving=smooth(t,21,35),start=target.clone().add(arc).lerp(target,separate);Object.assign(hero,{px:start.x,pz:start.y,graphic:p.crew.girl?92:2,phase:(6-5*leaving)*PI/9,yaw:heading*(1-leaving),weight:1,lift:(altitude-scale*.61)*(1-separate)+.85*jump,tilt:.12*approach-.16*jump})}
  else{const spring=sin(PI*min(1,release/13));Object.assign(hero,{tilt:.12*spring,action:0,graphic:p.crew.girl?93:3,phase:5*PI/6,weight:.96*reach,yaw:turn,lift:0})}
  const present=smooth(release,1,7)*(1-smooth(release,45,53));
  if(present>.001){const lid=smooth(release,9,14)*(1-smooth(release,32,37)),snap=sin(PI*smooth(release,33,40));shell={id:FLIGHT_SHELL,mapId:map,graphic:-1,asset:'rescue',flightPose:true,flightShell:true,px:hand.x,pz:hand.y,lift:height+.025*snap,scale:1.12*present,tilt:-.22*lid+.10*snap,flash:.14*lid+.28*snap,lid,yaw:.74};if(grip){hero.phase=grip.phase;const v=grip.rest.clone().lerp(grip.raised,hero.weight).add(V(0,.024,.085)).multiplyScalar(scale),c=cos(hero.yaw),s=sin(hero.yaw),at=Q(hero.px+v.x*c+v.z*s,hero.pz+v.z*c-v.x*s);
   if(carrier){const pull=1-min(1,carrier.scale);carrier.px+=(at.x-shell.px)*pull*pull;carrier.pz+=(at.y-shell.pz)*pull*pull;carrier.lift+=(v.y-shell.lift)*pull*pull}shell.px=at.x;shell.pz=at.y;shell.lift=v.y}}
  this.clock=release;this.zoom=smooth(t,9,35)*(1-smooth(release,32,54));this.shell=shell;this.carrier=carrier;this.hero=hero;
  return [...actors.map(a=>a.id===255?hero:a),...(carrier?[carrier]:[]),...(shell?[shell]:[])];
 }
 frame(projection,view,aspect){if(this.zoom<=0||!this.hero)return;const p=this.hero,close=new T.Vector4(p.px+.84,(p.lift??0)+1.03,p.pz+.21,1).applyMatrix4(view).applyMatrix4(projection),scale=1+this.zoom*min(.85,max(.28,aspect*.61)),drift=-this.zoom*scale/max(.01,close.w);projection.premultiply(new T.Matrix4().set(scale,0,0,close.x*drift,0,scale,0,close.y*drift,0,0,1,0,0,0,0,1))}
 draw(ground=()=>0,quiet=false){const g=new InkGeometry(),shell=this.shell,carrier=this.carrier;if(!shell)return g;const to=V(shell.px,shell.lift+ground(shell.px,shell.pz),shell.pz),t=this.clock,power=quiet?.38:1;
 if(carrier&&t>10){const p=V(carrier.px,carrier.lift+ground(carrier.px,carrier.pz),carrier.pz),ray=smooth(t,10,14),shrink=smooth(t,14,34),point=to.clone().lerp(p,ray),d=point.clone().sub(to);if(d.lengthSq()>.0001){const dir=d.clone().normalize(),side=dir.clone().cross(V(0,0,1)).normalize(),w=side.multiplyScalar((.024+.047*ray)*(1-.57*shrink)),middle=to.clone().addScaledVector(d,.59),line=[to,middle,point];g.strip(line,[w.clone().multiplyScalar(.28),w.clone().multiplyScalar(2.1),w.clone().multiplyScalar(3.2)],[1,.021,.13,power],1);g.strip(line,[w.clone().multiplyScalar(.16),w.clone().multiplyScalar(.42),w.clone().multiplyScalar(.65)],[1,.87,.89,power],1);if(!quiet)g.spiral(point,dir,smooth(t,11,34),.73*(1-shrink)+.08,.43,[1,.065,.21,1.32],3)}}
 const seal=smooth(t,31,45);if(seal>0&&seal<1){const f=sin(PI*seal)*power;for(let i=0;i<8;i++){const a=i*PI/4+.37,r=V(cos(a),sin(a),.31),w=V(-sin(a),cos(a),0).multiplyScalar(.036*f),l=i%2===0?.37:.23,base=to.clone().add(V(0,.075,.088)).addScaledVector(r,.049+.15*seal);g.strip([base,base.clone().addScaledVector(r,l*.38),base.clone().addScaledVector(r,l)],[V(),w,V()],[1,.79,.29,f],1)}}return g;
 }
}
