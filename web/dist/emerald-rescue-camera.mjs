// Native initial-rescue camera: Renderer.swift Frame.compose / point,
// MoveCamera.swift BattleLens.follow and initial move framing, BattleStage.swift
// compose, offset, fit and perch. Copyright 2026 Anshu Chimala/contributors;
// PolyForm Noncommercial 1.0.0. Uses the currently ported rescue root poses;
// posed-body/rig refinement and additional move cameras remain separate.
import * as T from './vendor/three/three.module.min.js';
import {captureCompose,captureThrowWide} from './emerald-capture.mjs';
import {battlePose,stagedBattlePose,neutralPose,smooth,clamp,nativeApproach} from './emerald-rescue-motion.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),mix=(a,b,t)=>a+(b-a)*t,PI=Math.PI,LENS=2.58,MARK=1.3,AXIS=[.8,-.6],lane=(x,z)=>(x-10)*AXIS[0]+(z-15)*AXIS[1];
export function measureRescueBody(parts){const pts=[],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const p of parts){const a=p.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3){const q=[a[i],a[i+1],a[i+2]];pts.push(q);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],q[j]);hi[j]=Math.max(hi[j],q[j])}}}
 const long=Math.max(.01,hi[2]-lo[2]),half=Math.max(.2,.35*hi[0]),slices=Array(10).fill(null);let top=null;
 for(const p of pts){if(Math.abs(p[0])>=half)continue;const i=Math.min(9,Math.floor((p[2]-lo[2])/long*10));if(p[1]>(slices[i]?.[1]??-1))slices[i]=p;if(p[2]>-.05*long&&p[1]>(top?.[1]??-1))top=p}
 top=top?.slice()||[0,hi[1],0];top[0]*=.5;return{front:hi[2],back:-lo[2],half:hi[0],height:top[1],top,ridge:slices.filter(Boolean),fullHeight:hi[1]}
}
const defaultForm={front:.6,back:.6,half:.5,height:1.2,top:[0,1.2,.2],ridge:[]};
export function rescueHome(front,entrance=149){return Math.min(.75+Math.min(1.5,Math.max(0,front-.75)*.85),Math.max(0,entrance*.028))}
export function authoredRoot(side,beat,hit,release){const p=battlePose(side,beat,hit,release).pose;return{...p,x:p.x+.8*side*.75,z:p.z-.6*side*.75}}
export function rescueStageLens(beat,hit,release,forms,entrance=149,edge=null){const fronts=forms.map(f=>f.front),home=[-rescueHome(fronts[0],entrance),rescueHome(fronts[1],entrance)],raw=[authoredRoot(1,beat,hit,release),authoredRoot(-1,beat,hit,release)],actual=[stagedBattlePose(1,beat,hit,release,fronts,entrance,edge).pose,stagedBattlePose(-1,beat,hit,release,fronts,entrance,edge).pose],root=raw.map(p=>lane(p.x,p.z)),shift=actual.map((p,i)=>lane(p.x,p.z)-root[i]),side=beat?.side||1,surface=beat?[Math.min(1,Math.max(-.15,(edge?.reach??fronts[side>0?0:1])-.6)),Math.min(1.9,Math.max(-.35,(edge?.surface??fronts[side>0?1:0])-.58))]:[0,0];return{raw,actual,root,shift,home,side,surface,forms,busy:!!beat}}
// BattleStage.update for the rescue: preserve home/shift across display ticks,
// and step back toward home when a menu cuts an animation short.
export class RescueLaneTimeline {
 constructor(){this.reset()}
 reset(){this.tick=-1;this.home=[0,0];this.shift=[0,0];this.side=1;this.live=false;this.key=null}
 update(tick,beat,hit,release,forms,entrance,edge,general=false){
  const snap=rescueStageLens(beat,hit,release,forms,entrance,edge),rest=forms.map((f,i)=>(i?1:-1)*(.75+Math.min(1.5,Math.max(0,f.front-.75)*.85))),fresh=!this.live||tick<this.tick;
  if(fresh){this.reset();this.tick=tick;
   // A saved/replayed mid-battle frame initializes at its observed entrance.
   // A live first entrance starts at the authored marks just like native.
   if(general){this.home=rest.slice();this.shift=snap.shift.slice()}else if(entrance>12){this.home=snap.home.slice();this.shift=snap.shift.slice()}}
  const dt=Math.max(0,tick-this.tick),ease=.028*Math.min(12,dt);
  this.home=this.home.map((v,i)=>general?v+(rest[i]-v)*.08:v+clamp(rest[i]-v,-ease,ease));const root=snap.root,goal=this.home.slice();let hop=0,surface=[0,0];
  if(beat){this.side=beat.side;const plan=nativeApproach(beat.move),i=this.side>0?0:1,j=1-i;
   surface=[clamp((edge?.reach??forms[i].front)-.6,-.15,1),clamp((edge?.surface??forms[j].front)-.58,-.35,1.9)];
   if(!beat.status){
    const key=[beat.side,beat.move].join('/');if(this.key!==key){this.key=key;this.gap=edge?.gap??plan.gap}
    if(beat.contact!==null&&beat.contact<=4&&Math.abs(root[1]-root[0]-this.gap)<.7)this.gap=root[1]-root[0];
    const u=clamp((beat.age-plan.go[0])/(plan.go[1]-plan.go[0])),run=.45*u+.55*u*u*(3-2*u),blow=beat.contact===null?0:smooth(beat.contact,0,4),quit=beat.contact===null?smooth(beat.age,232,262):smooth(beat.contact,plan.back[0],plan.back[1]),close=beat.collapse?0:beat.missed?.8*smooth(beat.age,52,99)*(1-smooth(beat.age,106,143)):(.88*run+(1-.88*run)*blow)*(1-quit);
    const room=clamp((edge?edge.reach+edge.surface:forms[0].front+forms[1].front)-.10-this.gap,-1.9,2.6),landing=this.home[j]-this.side*room;goal[i]+=(landing-this.home[i])*close;hop=beat.collapse||beat.missed?0:plan.leap*4*u*(1-u)*(beat.contact===null?1:0)
   }
  }else this.key=null;
  if(dt>=12)this.shift=goal;else this.shift=this.shift.map((v,i)=>v+clamp(goal[i]-v,-.17*dt,.17*dt));
  this.tick=tick;this.live=true;return{...snap,shift:this.shift.slice(),home:this.home.slice(),side:this.side,surface,actual:snap.raw.map((p,i)=>({...p,x:p.x+.8*this.shift[i],z:p.z-.6*this.shift[i],y:p.y+(i===(this.side>0?0:1)?hop:0)}))}
 }
}
export function placeRescuePose(p,stage){if(!stage)return p;const d=battleLaneOffset(lane(p.x,p.z),stage);return{...p,x:p.x+.8*d,z:p.z-.6*d}}
export function battleLaneOffset(s,{root,shift,home,side,surface}){const q=s*side,a=side>0?root[0]:-root[1],b=side>0?root[1]:-root[0],from=side>0?shift[0]:-shift[1],to=side>0?shift[1]:-shift[0],rest=side>0?home[0]:-home[1],trail=a-.62,x=[Math.min(-MARK,trail-.7),trail,a+.12,a+.46,a+.76,b-.76,b-.42,b-.08],gap=Math.max(.24,b-a);
 if(gap<1.62){const k=gap/1.62,left=(a+b-gap)*.5,right=left+gap;x[2]=left+.12*k;x[3]=left+.42*k;x[4]=left+.70*k;x[5]=right-.70*k;x[6]=right-.40*k;x[7]=right-.08*k;x[1]=Math.min(x[1],x[2]-.1);x[0]=Math.min(x[0],x[1]-.5)}
 let y=[rest,from,from,from+surface[0],from+surface[0],to-surface[1],to-surface[1],to],whole=x[7]-x[2];y[7]=Math.max(y[7],y[2]-.78*whole);const keep=Math.min(.30,.9*(whole+y[7]-y[2])/whole)-1;for(let i=3;i<=6;i++)y[i]=Math.max(y[i],y[i-1]+keep*(x[i]-x[i-1]));for(let i=6;i>=3;i--)y[i]=Math.min(y[i],y[i+1]-keep*(x[i+1]-x[i]));y[0]=Math.min(y[0],y[1]+.72*(x[1]-x[0]));const j=q<=x[1]?0:q<=x[3]?2:q<=x[4]?3:q<=x[5]?4:q<=x[6]?5:6,u=clamp((q-x[j])/Math.max(.001,x[j+1]-x[j]));return side*mix(y[j],y[j+1],.6*u+.4*u*u*(3-2*u))}
function fit(aspect,both,laneAngle,orbit,center,theta,slope,size,stage){const tall=1-smooth(aspect,.7,1.15);if(!(stage.busy||tall<1)||both<=.01)return{center,theta,size};
 const {root,shift}=stage,forms=stage.forms.map(f=>({front:Math.min(2.2,f.front),back:Math.min(1.5,f.back),half:Math.min(.95,f.half),height:Math.min(2.6,f.height)})),near=1-smooth(Math.abs(root[1]+shift[1]-root[0]-shift[0]),1.9,3.3),hides=smooth(forms[0].half-forms[1].half,.25,.55),broad=.22*smooth(forms[0].half,.6,.95)*(1-near)+.70*hides,open=.36+.55*near+broad,points=[];
 for(let i=0;i<2;i++){const s=root[i]+shift[i],way=i===0?1:-1,form=forms[i],foot=[10+.8*s,15-.6*s];for(const [z,x]of [[form.front,0],[-form.back,0],[.1,form.half],[.1,-form.half]]){let p=[foot[0]+.8*z*way+.6*x,foot[1]-.6*z*way+.8*x];points.push(V(p[0],0,p[1]),V(p[0],z<0?form.height*.5:form.height,p[1]))}}
 let turn=theta,focus=center.clone(),half=size,lean=Math.atan2(Math.sin(theta-laneAngle),Math.cos(theta-laneAngle));if(stage.busy&&near+broad>0&&Math.abs(Math.sin(lean))<Math.sin(open))turn=theta+(lean<0?-1:1)*(Math.abs(lean)>PI/2?PI-open:open)-lean;
 const limit=.92,level=-.24;
 for(let i=0;i<7;i++){const back=V(Math.sin(turn),slope,Math.cos(turn)).multiplyScalar(half*LENS),len=back.length(),z=back.clone().normalize(),x=V(0,1,0).cross(z).normalize(),y=z.clone().cross(x),lo=[9,9],hi=[-9,-9];for(const p of points){let d=p.clone().sub(focus),w=LENS/Math.max(.5,len-d.dot(z)),q=[d.dot(x)*w/aspect,d.dot(y)*w];for(let k=0;k<2;k++){lo[k]=Math.min(lo[k],q[k]);hi[k]=Math.max(hi[k],q[k])}}
 if(tall<1){const room=.40+.16*(1-smooth(aspect,1.45,1.9));if(hi[1]>room)focus.addScaledVector(y,(hi[1]-room)*half*.8*(1-tall));if(hi[1]-lo[1]>1.35)half*=1+(Math.min(1.05,(hi[1]-lo[1])/1.35)-1)*(1-tall);if(!stage.busy)continue}
 const span=hi[0]-lo[0];if(span>2*limit){const off=turn-laneAngle;if(Math.abs(off)>open+.01&&Math.abs(off)<PI-open){const sine=Math.max(Math.sin(open),Math.abs(Math.sin(off))*Math.max(.8,2*limit/span)),next=Math.abs(off)>PI/2?PI-Math.asin(sine):Math.asin(sine),adjusted=laneAngle+(off<0?-next:next);if(orbit<1){turn+=(adjusted-turn)*orbit;half*=1+(1-orbit)*Math.min(.10,span/(2*limit)-1)}else turn=adjusted}else half*=Math.min(1.10,span/(2*limit))}
 const full=Math.max(span/(1.62*limit),(hi[1]-lo[1])/1.25);if(tall>0&&full<1&&half>size*.70)half*=1-(1-Math.max(.92,full))*tall;if(hi[1]-lo[1]>1.5)half*=Math.min(1.08,(hi[1]-lo[1])/1.5);const middle=(lo[0]+hi[0])*.5,slide=span>2*limit?middle:Math.max(0,hi[0]-limit)+Math.min(0,lo[0]+limit);focus.addScaledVector(x,slide*half*aspect).addScaledVector(y,((lo[1]+hi[1])*.5-level)*half*.8*tall)}
 return {center:center.clone().lerp(focus,both),theta:mix(theta,turn,both),size:mix(size,half,both)}
}
export function nativeRescueLens(mode,aspect,visual=null,departure=0,forms=[defaultForm,defaultForm],quiet=false){
 let center=V(10,.61,15),theta=-.17,slope=.46,roll=0,size=Math.max(1.34,1.93/aspect),ready=V(7.29,1.19,15.56),readySize=Math.max(1.13,.94/aspect);
 if(mode<3){const pan=smooth(departure,18,124),settle=smooth(departure,48,141);center=V(9.64,.76,15.08).lerp(ready,pan);center.y-=.26*Math.sin(PI*pan);size=mix(Math.max(1.77,3.18/aspect),readySize,settle);slope=.45-.35*pan;theta=.51*pan;return {center:center.toArray(),values:[theta,slope,roll,size]}}
 const vis=visual||{releaseFrame:149,release:1,entrance:149},beat=vis.beat,stage=vis.stage||rescueStageLens(beat,vis.hit,vis.release??1,forms,vis.entrance??149,vis.strike??null);
 if(vis.releaseFrame<149){const throwTime=Math.max(0,vis.releaseFrame-40),lead=smooth(vis.entrance??149,4,140)*(1-smooth(vis.releaseFrame,0,63)),follow=smooth(throwTime,23,54),settle=smooth(throwTime,43,85),aim=ready.clone().lerp(V(10.91,.59,14.43),lead).add(V(1.66*follow,.37*Math.sin(PI*follow)-.38*follow,0)),close=readySize+.05*lead+.49*Math.sin(PI*lead)+.27*Math.sin(PI*follow);center=aim.lerp(center,settle);size=mix(close,size,settle);slope=.10+.18*lead+.36*settle;theta=.51*(1-follow)-.62*lead-.17*settle}
 if(beat&&!quiet){const t=beat.age,hit=beat.contact===null?-1:beat.contact-(beat.move==='tackle'&&beat.side<0?5:beat.move==='pound'?4:0),leer=beat.move==='leer',resolve=beat.status?smooth(t,150,211):smooth(hit,7,37),push=smooth(t,5,leer?65:91)*(1-resolve),cross=beat.status?smooth(t,82,139):smooth(t,91,150),performer=stage.raw[beat.side>0?0:1],target=stage.raw[beat.side>0?1:0],attack=V(performer.x,(leer?1:beat.side>0?.68:.47)+performer.y*.66,performer.z),defend=V(target.x,.55+target.y*.7,target.z),weight=beat.status?.08+.43*cross:.40+.09*cross,width=leer?.86+1.27*cross:beat.status?1.31+.96*cross:1.86-.56*smooth(t,109,177),floor=leer?.82:1.08,pitch=.42+(beat.move==='pound'?.03:.012)*cross,angle=mix(beat.side>0?.45:-.04,.34,cross);center.lerp(attack.lerp(defend,weight),push);theta=mix(theta,angle,push);slope=mix(slope,pitch,push);size=mix(size,Math.max(floor,width/aspect),push);const punch=hit<0?0:Math.sin(PI*smooth(hit,0,17));if(vis.general){const strain=beat.strain??0;size*=1-.13*strain;theta+=beat.side*.085*strain;slope-=.030*strain}size*=1-.054*punch;if(!leer)roll+=beat.side*push*(.046-.084*cross)+beat.side*.023*punch;center.y+=.028*punch*Math.sin(hit*.72);if(beat.knockout){const fade=smooth(hit,21,53)*(1-smooth(hit,63,89));center.lerp(defend,fade);size=mix(size,Math.max(1.13,1.37/aspect),fade)}}
 if(vis.general&&!quiet){const wide=smooth(aspect,.81,1.23);center.y+=wide*.22;size+=wide*.22}
 if(vis.capture&&!quiet){const shot=captureCompose(vis.capture,aspect,vis.captureHeight??1.12,{center:center.toArray(),values:[theta,slope,roll,size]});center=V(...shot.center);[theta,slope,roll,size]=shot.values}
 const s=lane(center.x,center.z),slide=battleLaneOffset(s,stage);center.x+=.8*slide;center.z-=.6*slide;const authored=Math.max(.9,Math.abs(stage.root[1]-stage.root[0])),actual=Math.max(authored,Math.abs(stage.root[1]+stage.shift[1]-stage.root[0]-stage.shift[0])),ratio=actual/authored,both=beat?1:1-smooth(Math.abs(s),.75,1.45),wide=smooth(aspect,.8,1.7),laneAngle=Math.atan2(-.8,.6),off=theta-laneAngle,gain=.30+.45*wide,sine=Math.min(.985,Math.abs(Math.sin(off))*(1+(ratio-1)*gain)/ratio);let turned=Math.asin(sine);if(Math.abs(off)>PI/2)turned=PI-turned;const turn=(off<0?-turned:turned)-off,orbit=smooth(Math.abs(Math.cos(off)),0,.058);theta+=turn*(.35+.65*both)*orbit;slope+=Math.min(.3,.14*(ratio-1))*both*(1-.6*wide)+(stage.busy?.10*both*(1-wide):0);size*=1+Math.min(.42,(ratio-1)*(.20+.10*wide))*both;if(!vis.capture)({center,theta,size}=fit(aspect,both,laneAngle,orbit,center,theta,slope,size,stage));
 const lens={center:center.toArray(),values:[theta,slope,roll,size],stage};return vis.capture&&!quiet?captureThrowWide(vis.capture,aspect,vis.captureHeight??1.12,lens,v=>{const p=placeRescuePose({x:v[0],y:v[1],z:v[2]},stage);return[p.x,p.y,p.z]}):lens
}
export function followRescueLens(previous,next,tick,aspect){const dt=tick-previous.tick;if(dt<0||dt>10||Math.abs(aspect-previous.aspect)>=.24)return next;const response=1-Math.pow(.68,dt),delta=V(...next.center).sub(V(...previous.center)),center=V(...previous.center).addScaledVector(delta,Math.min(response,.15*dt/Math.max(.001,delta.length()))),limit=[.032,.024,.016,.061].map(x=>x*dt);return {...next,center:center.toArray(),values:next.values.map((x,i)=>previous.values[i]+clamp((x-previous.values[i])*response,-limit[i],limit[i]))}}
export function rescueCameraFromLens(lens,aspect){const [theta,slope,roll,size]=lens.values,center=V(...lens.center),eye=center.clone().addScaledVector(V(Math.sin(theta),slope,Math.cos(theta)),size*LENS),c=Math.cos(roll),s=Math.sin(roll),projection=new T.Matrix4().set(c*LENS/aspect,-s*LENS/aspect,0,0,s*LENS,c*LENS,0,0,0,0,-1.004,-.2,0,0,-1,0);return{center:center.toArray(),eye:eye.toArray(),projection,fov:2*Math.atan(1/LENS)*180/PI}}
