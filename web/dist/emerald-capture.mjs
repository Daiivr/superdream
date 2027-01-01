// Direct translation of the ordinary wild Capture.sample state gate.
// Superdream Capture.swift copyright 2026 Anshu Chimala and contributors,
// PolyForm Noncommercial 1.0.0. Not enabled in the renderer until live QA.
import {smooth} from './emerald-rescue-motion.mjs';
export class NativeCaptureClock {
 constructor(){this.reset()}
 reset(){this.state=null}
 sample(f){
  const old=this.state;this.state=null;
  if(!f||f.count!==2||f.trainer||f.flags!==4||f.battlers[1].absent)return true;
  const player=f.battlers[0],m=f.battlers[1].mon,pc=f.script,same=old&&old.target===m.personality&&((f.frame-old.frame)>>>0)<=1;
  const make=(phase)=>({phase,frame:f.frame,origin:f.frame,target:m.personality,kind:f.item,returning:!!f.captureReturn,code:phase==='caught'?4:-1});
  const ready=pc===0x082dbd79&&f.opcode===0xef;
  if(ready&&[16,-1].includes(player.command)){
   const next=make('ready');if(same&&old.phase==='ready')next.origin=old.origin;this.state=next;return true
  }
  if(player.command===13){
   const code=player.argument;
   if(!same||!(f.executing&1)||f.attacker!==0||f.target!==1||f.menu!==0||f.outcome!==0||!Number.isInteger(code)||code<0||code>4||pc!==(code===4?0x082dbd84:0x082dbdd4))return false;
   const next={...old,frame:f.frame};
   if(old.phase==='ready'){if(f.frame!==((old.frame+1)>>>0))return false;next.origin=f.frame;next.phase='ball';next.code=code}
   else if(old.phase!=='ball'||old.code!==code)return false;
   this.state=next;return true
  }
  const success=pc>=0x082dbd84&&pc<=0x082dbdc9;
  if(success||f.outcome===7){const next=make('caught');if(same&&old.phase==='caught')next.origin=old.origin;this.state=next}
  else if(same&&[0x082dbdd4,0x082dbdd9].includes(pc)&&['ball','escape'].includes(old.phase)){
   const next={...old,phase:'escape',frame:f.frame};if(captureTime(next).breakAge<54)this.state=next
  }
  return true
 }
}
export function captureTime(s){
 const elapsed=(s.frame-s.origin)>>>0,t=s.phase==='ready'?-26:s.phase==='caught'?448+Math.min(120,elapsed):elapsed,code=s.code;
 const breakAge=code>=0&&code<=3?t-(206+59*code):-100,lockAge=code===4?t-352:-1;
 const i=Math.floor((t-205)/59),age=t-205-59*i,shake=i<0||i>=Math.min(3,code)?0:(i===1?-1:1)*(smooth(age,0,8)-1.77*smooth(age,9,22)+.77*smooth(age,22,28));
 return{elapsed,t,breakAge,lockAge,shake,pull:smooth(t,48,78),swing:s.returning||s.phase==='caught'?null:s.phase==='ready'?28*smooth(elapsed,0,26):28+t}
}
// Capture.swift / Encounter.pitch, dry native meadow only. Coordinates are
// authored-space; the active stage must place them once into the live lane.
const pi=Math.PI,clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),mark=[11.04,0,14.22],patch=[10.91,14.46],radius=.115*1.13,rootBias=.012,rest=[patch[0],radius+.003-rootBias,patch[1]],contacts=[107,133,155,174];
export function capturePitch(grip,swing,tick){
 if(!Array.isArray(grip)||grip.length<7)return null;
 const base=[6.86,16.42],angle=1.32,waiting=.42*(1+Math.sin(tick*.046))*(1-smooth(swing,0,12)),phase=waiting+Math.min(12,swing<18?swing/6:swing<30?3+(swing-18)/4:6+(swing-30)/4),drive=smooth(swing,14,32)*(1-smooth(swing,36,58));
 const i=Math.min(5,Math.floor(phase)),local=mix(grip[i],grip[i+1],Math.min(1,phase-i)),hip=.13*drive*smooth(local[1],.13,1.34),hand=[base[0]+local[0]*Math.cos(angle)+(local[2]+hip)*Math.sin(angle),local[1],base[1]+(local[2]+hip)*Math.cos(angle)-local[0]*Math.sin(angle)];
 return {hand,phase,trainer:{x:base[0],z:base[1],yaw:angle,pitch:drive,scale:1}}
}
export function captureCenter(age,height,hand=null){
 const apex=Math.max(.97,height+.17),hit=add(mark,[-.21,height+.025,.22]),launch=hand?2:3;
 if(age<38){const u=clamp((age-launch)/(38-launch));return add(mix(hand??[7.34,1.38,16.33],hit,u),[.13,.82,.24],4*u*(1-u))}
 if(age<90)return add(mix(hit,[rest[0],apex,rest[2]],smooth(age,38,55)),[-.12,.13,.08],Math.sin(pi*smooth(age,38,50)));
 const halfG=(apex-rest[1])/(17*17),elapsed=Math.min(age-90,17);let y=apex-halfG*elapsed*elapsed;
 for(let i=1;i<contacts.length;i++){const a=contacts[i-1],b=contacts[i];if(age>=a&&age<=b)y=rest[1]+halfG*(age-a)*(b-age)}
 return [rest[0],y,rest[2]]
}
export function captureBall(s,height,grip,tick){
 if(s.returning)return null;
 const {t,breakAge:e,lockAge,shake:rock,swing}=captureTime(s),pitch=swing==null?null:capturePitch(grip,swing,tick),free=swing==null?null:swing<=30?pitch:capturePitch(grip,30,tick),hand=free?.hand,launch=hand?2:3;
 if(!pitch&&t<=2||e>=15)return null;
 const spin=clamp((t-launch)/(38-launch)),lid=smooth(t,38,47)*(1-smooth(t,79,88)),shut=Math.sin(pi*smooth(t,82,94)),toss=smooth(e,0,15),yaw=-.83+.39*smooth(t,85,174)-.17*rock,tilt=rock*.78;
 let position=captureCenter(t,height,hand),angle=-2*pi*(1-spin)+.35*lid-.085*shut+tilt;
 position=add(position,[Math.sin(yaw),0,Math.cos(yaw)],radius*tilt);position=add(position,[.29,.09,-.21],toss);position[1]+=.38*Math.sin(pi*toss);
 if(t>=90&&t<174)angle+=.46*Math.sin((t-90)*.22)*(1-smooth(t,90,174));
 const pop=smooth(e,0,5),sparkle=Math.sin(pi*smooth(lockAge,36,53));let scale=1.13*(hand?(.7+.3*smooth(t,2,14)):smooth(t,2,7))*(1-smooth(e,6,15));
 let open=lid+pop,flash=.38*lid+.65*shut+.24*sparkle+.81*pop,rotation=yaw+2.7*toss;
 if(pitch&&swing<=30){position=pitch.hand; if(t<=2){scale=.79;open=0;flash=0;angle=0;rotation=-.83}}
 return {trainer:pitch?.trainer,phase:pitch?.phase,hand,ball:{x:position[0],y:position[1],z:position[2],scale,tilt:angle-1.7*toss,flash,open,kind:s.kind,yaw:rotation}}
}
export function captureFoe(s,p,height,hand=null){
 if(s.returning)return {...p};const {t,breakAge:e,pull}=captureTime(s);if(t>=78&&e<=0)return null;
 const out={...p};
 if(e>0){const grow=smooth(e,0,18),air=Math.max(0,1-(e-14)**2/196),land=Math.sin(pi*smooth(e,25,39)),settle=1-smooth(e,18,49);
  out.x+=(rest[0]-mark[0])*(1-grow)+.8*.19*air;out.z+=(rest[2]-mark[2])*(1-grow)-.6*.19*air;out.scale*=grow;out.y+=rest[1]*(1-grow)+.37*air;out.tilt+=.28*land-.24*air;out.yaw+=.47*settle-.63*air;out.flash=1-smooth(e,7,22);
 }else{const flinch=Math.sin(pi*smooth(t,37,55)),watch=smooth(t,12,36)*(1-smooth(t,38,56)),high=captureCenter(t,height,hand);
  out.x+=.8*.117*flinch+(high[0]-out.x)*pull+.6*.1*Math.sin(pi*pull);out.z-=.6*.117*flinch-(high[2]-out.z)*pull-.8*.1*Math.sin(pi*pull);
  out.y+=.068*flinch+(high[1]-.035)*pull;out.scale*=1-pull;out.tilt-=.15*watch+.22*flinch;out.yaw+=.13*watch+1.12*pull;out.flash=.48*flinch+smooth(t,46,62);
 }
 return out
}

// Capture.compose and MoveCamera's throw-wide insert, ordinary dry terrain.
// Called before lane composition; the separate throw insert follows the
// lane's placed stand and mark exactly once.
const glide=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*t*(t*(6*t-15)+10)};
const lerp=(a,b,t)=>a+(b-a)*t;
export function captureCompose(s,aspect,height,lens){
 const {elapsed,t,breakAge:e,lockAge}=captureTime(s),aim=s.phase==='ready'?smooth(elapsed,0,38):1,flight=smooth(t,2,42),rise=Math.sin(pi*flight),close=smooth(t,28,68),drop=smooth(t,82,113),low=smooth(t,110,190),pressure=smooth(t,150,200),hit=Math.sin(pi*smooth(t,37,51)),widen=smooth(e,-12,15),settle=smooth(lockAge,66,138),star=smooth(lockAge,22,47),base=Math.max(1.22,1.09*height),halfHeight=Math.max(base,1.45,2.01/aspect),near=Math.max(base,1.04/aspect),macro=Math.max(.48,.53/aspect)*(1-.20*pressure),framing=macro+Math.max(.24,.19/aspect)*star+.20*settle,apex=Math.max(.97,height+.17);
 let focus=mix([9.65,.94,15.25],add(mark,[-.05,.68*height,.12]),flight);focus[1]+=.58*rise+.14*close;
 focus=mix(focus,add(rest,[0,.24*apex,0]),drop);focus=mix(focus,add(rest,[0,.032+.135*star,0]),low);focus=mix(focus,add(mark,[0,.57*height+.12,0]),widen);
 const pan=aim*(1-smooth(e,18,52)),orbit=glide(t,45,77),angle=-.12+.24*flight-.53*orbit+.22*star,pitch=.32+.17*close-.23*low+.10*settle,zoom=lerp(lerp(lerp(halfHeight,near,close),framing,low),near,widen),[theta,slope,roll,size]=lens.values;
 return {...lens,center:mix(lens.center,focus,pan),values:[lerp(theta,angle,pan),lerp(slope,pitch,pan),roll+pan*(.056*rise-.026*hit),lerp(size,zoom*(1-.045*hit),pan)]}
}
export function captureThrowWide(s,aspect,height,lens,place){
 const {swing}=captureTime(s);if(swing==null||swing>=96)return lens;
 const follow=glide(swing,18,84),weight=glide(swing,0,22)*(1-glide(swing,64,96)),stand=place([6.86,0,16.42]),target=place(mark),goal=add(mix(stand,target,.24+.76*follow),[0,1.05+.48*height*follow,0]),wide=Math.max(1.88,3.05/aspect,.94*height),[theta,slope,roll,size]=lens.values;
 return {...lens,center:mix(lens.center,goal,weight),values:[lerp(theta,.16,weight),lerp(slope,.20,weight),roll*(1-weight),lerp(size,wide,weight)]}
}

// CaptureReturn.swift: use the live resting body and pose, no previous-ball tracking.
export function capturePortraitLens(pose,body,standingHeight,aspect){const h=Math.max(body.top.y,standingHeight??0);return{center:[pose.x,pose.y+.52*h,pose.z],values:[pose.yaw,.19,0,Math.max(.78*h,(body.half+.12)/aspect)+Math.max(body.front,body.back)/2.58]}}
