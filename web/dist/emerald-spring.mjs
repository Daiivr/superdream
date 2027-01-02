// Superdream SpringJet.swift, Region.c fieldSpringRead/fieldSpringTrainers,
// and Meadow/Post.metal. Original source copyright 2026 Anshu Chimala and
// contributors; PolyForm Noncommercial 1.0.0.
// BPEE's actual transfer tasks own every floor swap. These are read-only
// presentation functions, not a replacement gym, collision map or warp.
import * as T from './vendor/three/three.module.min.js';
import {InkGeometry} from './emerald-rescue-ink.mjs';
const {sin,cos,PI,min,max}=Math;
const object=0x02037350,task=0x03005e00,sprite=0x02020630;
const ram=(r,p,n)=>p>=0x02000000&&p<=0x02040000-n&&r.valid(p,n);
const rom=(r,p,n)=>p>=0x08000000&&p<=0x09000000-n&&r.valid(p,n);
export const springFloor=id=>id===0x104||id===0x204;
const native=(r,id)=>r?.gameCode==='BPEE'&&r.crc32===0x1f1c08fb&&springFloor(id)&&r.word(0x030022c4)===0x08085e5d;
const rising=k=>k===3||k===4,angle=f=>f===2?PI:f===3?-PI/2:f===4?PI/2:0;
export function readFieldSpring(r,id){
 if(!native(r,id)||!r.byte(0x03000f2c))return null;
 let kind=0,t=0;
 for(let i=0;i<16;i++){const p=task+40*i;if(!r.byte(p+4))continue;const fn=r.word(p);
  kind=id===0x104?(fn===0x080b7a8d?1:fn===0x080b7891?4:0):(fn===0x080b6b95?2:fn===0x080b75f1?3:0);
  if(kind){t=p;break}
 }
 if(!kind)return null;
 for(let i=0;i<16;i++){
  const a=object+36*i;if(!(r.byte(a)&1)||r.byte(a+8)!==255)continue;
  const slot=r.byte(a+4),step=r.half(t+8),count=r.half(t+12);if(slot>=64)return null;
  let leap=0;
  if(kind===4&&step===3){if(r.byte(a+28)!==69)return null;leap=r.half(sprite+68*slot+58);if(leap<1||leap>16)return null}
  return {kind,step,count,graphic:r.byte(a+5),x:r.half(a+16)-7,z:r.half(a+18)-7,face:r.byte(a+24)&15,leap}
 }
 return null
}
export function readSpringTrainers(r,id){
 const state={buried:0,challenger:0,height:0};if(!native(r,id))return state;
 const save=r.word(0x03005d8c),events=r.word(0x0203731c);
 if(rom(r,events,4)&&ram(r,save,0xc70+8*24))for(let i=0;i<min(8,r.byte(events));i++){const p=save+0xc70+24*i,n=r.byte(p);if(n<9&&r.byte(p+9)===63)state.buried|=1<<n}
 for(let i=0;i<16;i++){const a=object+36*i,n=r.byte(a+8),slot=r.byte(a+4);if(!(r.byte(a)&1)||!n||n>8||slot>=64)continue;state.buried&=~(1<<n);if(r.byte(a+6)!==63)continue;
  const action=r.byte(a+28);
  if((r.byte(a+3)&4)||(r.byte(a)&4)){if(action!==62)state.buried|=1<<n;else{state.challenger=n;state.height=-1}}
  else if(action>=70&&action<=73){state.challenger=n;state.height=-r.signedHalf(sprite+68*slot+38)}
 }
 return state
}
export function springFirstFrame(s){const k=s.kind,n=s.step,c=s.count;if(k===1)return ({2:17,3:30,4:49})[n]??0;
 if(k===2||k===4){if(n===1)return 1;if(n===2)return 20;if(k===4&&n===3)return 32+s.leap;if(k===2&&n===3)return 21;if(k===2&&n===4)return 35;if(k===2&&(n===5||n===6))return 35+c}
 if(k===3)return n===1?c-1:n===2?7:n===3?7+c:n===4?33:n===5?34:0;
 return 0
}
const ease=(age,a,b)=>{const t=min(1,max(0,(age-a)/(b-a)));return t*t*(3-2*t)};
export class SpringJet {
 constructor(){this.reset()}
 reset(){this.shot=0;this.age=0;this.clock=0;this.loader=0;this.challenger=0;this.origin=[0,0];this.heading=0;this.thrust=0;this.burst=0;this.shift=0;this.avatar=null;this.vapor=0;this.frame=null;this.stageFrame=null;this.cached=null}
 get active(){return this.shot!==0}get discharge(){return this.active||this.challenger!==0}get rising(){return rising(this.shot)}
 hold(loading,frame){if(!loading||!(this.shot===1||this.shot===3)||this.loader>=16||this.vapor!==1)return false;
  if(frame!==this.frame){this.loader++;this.clock++;this.frame=frame}return true}
 sample(id,locked,s,frame){
  if(this.frame===frame)return this.avatar;
  if(this.frame!==null&&(frame<this.frame||frame-this.frame>120))this.reset();
  if(!locked||!springFloor(id)||!s?.kind){if(this.active||this.challenger&&!springFloor(id))this.reset();this.frame=frame;return null}
  if(this.challenger)this.reset();
  const start=springFirstFrame(s);this.age=s.kind===this.shot?max(this.age+1,start):start;this.clock=this.active?this.clock+1:start;
  if(s.kind!==this.shot){this.heading=angle(s.face);this.origin=[s.x-(s.leap>0?1:0),s.z]}
  this.shot=s.kind;this.loader=0;this.frame=frame;
  this.avatar={id:255,mapId:id,x:s.x,z:s.z,px:this.origin[0]+s.leap/16,pz:this.origin[1],graphic:s.graphic,facing:s.face,action:255,progress:1};
  const e=(a,b)=>ease(this.age,a,b);
  if(this.shot===1){this.thrust=e(5,37);this.burst=e(13,42);this.vapor=e(33,69);this.shift=.57*e(17,47)*(1-e(48,70))}
  else if(this.shot===2){this.thrust=.27+.73*e(28,37);this.burst=(1-e(36,47))*(.44+.56*e(31,36));this.vapor=1-e(0,19);this.shift=-1.16*e(0,16)*(1-e(16,38))}
  else if(this.shot===3){this.thrust=e(5,27);this.burst=e(0,14);this.vapor=e(24,54);this.shift=-1.58*e(10,35)*(1-e(35,55))}
  else if(this.shot===4){this.thrust=1-e(20,46);this.burst=1-e(22,48);this.vapor=1-e(0,19);this.shift=-.31*e(8,30)*(1-e(32,48))}
  return this.avatar
 }
 stage(actors,position,trainers,frame){
  if(frame===this.stageFrame)return this.cached;
  let cast=actors.filter(a=>a.id===255||a.id<1||a.id>8||!((trainers?.buried||0)&1<<a.id));
  if(!this.active){const id=trainers?.challenger??0,t=cast.find(a=>a.id===id&&id>0);
   if(!t){if(this.challenger)this.reset()}else{
    this.age=this.challenger===id?this.age+1:0;this.challenger=id;if(trainers.height>=0)this.age=max(this.age,14);this.clock=this.age;
    this.origin=[t.px,t.pz];const e=(a,b)=>ease(this.age,a,b);this.burst=.85*e(0,10)*(1-e(16,30));this.thrust=.72*e(0,14);
    const lift=trainers.height<0?-1.85+1.94*e(1,14):trainers.height/16;
    cast=cast.map(a=>a===t?{...a,lift,tilt:-.18*sin(PI*e(0,27)),springTuck:max(0,lift),deck:true}:a)
   }
  }
  if(this.avatar){
   const e=(a,b)=>ease(this.age,a,b),hero={...this.avatar,px:position[0],pz:position[1],scale:.84,yaw:this.heading,lift:0,tilt:0,weight:0,phase:1.1+this.age*.076,deck:true,springPose:true};
   let tuck=0,bend=0,gait=0;
   if(this.shot===1){const drop=e(16,39);hero.lift=.16*sin(PI*e(4,20))-1.84*drop;hero.yaw+=3.42*e(2,35);hero.tilt=-.18*sin(PI*e(3,30));gait=e(0,20);tuck=e(5,22);bend=sin(PI*e(0,12))}
   else if(this.shot===2){const descent=min(1,this.age/35);hero.lift=3.72*(1-descent*descent);hero.yaw+=1.63*(1-e(0,36));hero.tilt=.22*sin(PI*e(32,47));gait=1-e(30,46);tuck=1-e(21,35);bend=sin(PI*e(32,45))}
   else if(this.shot===3){const rise=min(1,max(0,(this.age-9)/30));hero.lift=4.6*rise*rise;hero.yaw-=1.3*e(10,33);hero.tilt=.21*sin(PI*e(0,16))-.24*e(10,25);gait=e(3,24);tuck=e(7,19);bend=sin(PI*e(0,16))}
   else if(this.shot===4){const leap=e(32,48),release=e(3,30);hero.lift=-1.88*(1-release)+.56*release*(1-leap)+.42*sin(leap*PI);hero.yaw=PI*.5*e(18,37);hero.tilt=-.13*sin(PI*release)+.19*sin(PI*leap);gait=1-leap;tuck=1-e(30,47);bend=sin(PI*e(43,48))}
   hero.weight=gait;hero.springTuck=tuck;hero.springBend=bend;cast=[...cast.filter(a=>a.id!==255),hero]
  }
  this.stageFrame=frame;this.cached=cast;return cast
 }
 camera(position){return [position[0],position[1]+this.shift]}
 lens(quiet=false){return [this.vapor,quiet?0:this.clock/60,this.rising?1:-1,-1]}
 draw(quiet=false){
  const g=new InkGeometry();if(!this.discharge||this.burst<=0||quiet||this.vapor>=1)return g;
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),add=(a,b,k=1)=>a.clone().addScaledVector(b,k),foot=V(this.origin[0],.065,this.origin[1]),upright=V(0,.59,-.81),strength=(this.rising?.62:.47)*this.burst;
  for(let i=0;i<43;i++){const wind=this.clock*(.023+.003*sin(i*5.2)),t=(wind+i*.618)%1,a=i*2.037+1.17*t,radial=V(cos(a),0,sin(a)),speed=.89+.36*sin(6.7*i),height=speed*(.28+this.thrust*(this.rising?2.73:1.1)),cloud=add(foot,radial,.24+.87*t*t).add(V(0,t*height,0)),size=(.14+t*.47)*speed,dx=V(size,0,0),dy=upright.clone().multiplyScalar(size*(.91+.58*this.thrust)),opacity=strength*sin(PI*t)*(sin(a)>0?.29:.84),color=[1-.29*t,.86+.04*t,.65+.32*t,opacity],f=(u,v)=>g.vertex(add(add(cloud,dx,u),dy,v),color,[u,v,11,i+3*t]),l=f(-1,-1),r=f(1,-1),s=f(1,1),q=f(-1,1);g.vertices.push(l,r,s,s,q,l)}
  for(let i=0;i<27;i++){const u=(this.clock*.039+i*.753)%1,dir=V(cos(i*3.72),0,sin(i*3.72)),h=(.45+this.thrust*(this.rising?1.13:.43))*(1+.3*sin(i*6)),drop=add(foot,dir,.27+u*.91).add(V(0,h*4*u*(1-u),0)),edge=dir.clone().multiplyScalar(.91).add(V(0,h*(4-8*u),0)).multiplyScalar(.019),glint=[1,.97,.84,this.burst*sin(PI*u)],side=V(.017,0,0);g.quad(add(drop,edge,-1),add(drop,side),add(drop,edge),add(drop,side,-1),glint,glint)}
  return g
 }
}
// Meadow Post.metal lens vapour. The caller composites one full-screen pass
// after the actual scene, not another fake room or screen transition.
export const SPRING_LENS_GLSL=`
float springNoise(vec2 xy){vec2 uv=floor(xy);vec4 x=uv.x+vec4(0,1,0,1),y=uv.y+vec4(0,0,1,1),s=fract(x*.03773+y*.1171);s=fract((s*17.334+2.121)*s*(s+17.61));vec2 f=fract(xy);f=f*f*(3.-2.*f);vec2 row=mix(s.xz,s.yw,f.x),w=fwidth(xy);return mix(mix(row.x,row.y,f.y),.5,smoothstep(.3,.9,max(w.x,w.y)));}
vec4 springLens(vec2 uv,float aspect,vec4 jet){
 vec2 metric=vec2(aspect,1),p=(uv-vec2(.5,.58))*metric,flow=vec2(.08,jet.z*.67)*jet.y,eddy=vec2(springNoise(p*4.+flow*3.),springNoise(p*3.-flow*1.8)),q=p*5.+eddy+flow*4.3;
 float roll=springNoise(q),mist=springNoise(2.2*q-roll*.84-flow*2.),froth=springNoise(5.3*q+mist*1.4-flow*8.1),density=.57*roll+.32*mist+.11*froth,mask=length(p/metric)*.41+.36*density,alpha=smoothstep(.04,.49,jet.x*1.25-mask),curl=smoothstep(.38,.62,density),warm=clamp(uv.y+.17-.53*density,0.,1.);
 vec3 haze=mix(vec3(.35,.48,.6),vec3(.88,.61,.39),warm);haze+=(1.-curl)*vec3(.25,.225,.171);haze+=.08*(.5-froth)+.075*(1.-abs(curl*2.-1.));return vec4(haze,alpha);
}
`;
// Field.metal's authored human vault deformation, applied in bind space
// after packed walking-pose interpolation. Both visible and shadow passes
// must use identical values.
export const SPRING_LEG_GLSL=`
vec3 springLegs(vec3 p,vec2 action){float legs=1.-smoothstep(.08,.68,p.y),front=smoothstep(-.055,.055,p.x);p.z+=action.x*legs*mix(.13,-.24,front);p.y+=action.x*legs*mix(.15,.08,front);p.y*=1.-.085*action.y;return p;}
`;
