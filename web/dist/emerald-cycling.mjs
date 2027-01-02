// Direct translation of Superdream Cycling.swift and FieldFooting.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Cartridge action, graphic, position and phase remain authoritative.
const {PI,sin,cos,atan2,hypot,abs,min,max}=Math;
export const cyclingGraphic=g=>[1,63,90,91,101,102,106,107].includes(g);
export const acroGraphic=g=>[63,91,102,107].includes(g);
const angle=f=>f===2?PI:f===3?-PI/2:f===4?PI/2:0;
const between=(n,a,b)=>n>=a&&n<=b;
export class CyclingPose{
 constructor(){this.reset()}
 reset(){this.costume=null;this.mount=0;this.crank=0;this.previous=null;this.wheelie=0;this.yaw=0;this.graphic=null;this.frame=null;this.map=null;this.cached=null}
 step(a,frame,mapId,scale=.84,allowGap=false){
  if(!a||!Number.isFinite(frame)||![a.px,a.pz,a.progress].every(Number.isFinite)){this.reset();return a}
  if(this.map!==mapId||this.frame!==null&&(frame<this.frame||!allowGap&&frame-this.frame>120))this.reset();
  if(this.frame===frame&&this.map===mapId&&this.graphic===a.graphic)return this.cached;
  const previousGraphic=this.graphic;
  if(this.frame===null)this.yaw=angle(a.facing);
  this.graphic=a.graphic;this.frame=frame;this.map=mapId;
  const active=cyclingGraphic(a.graphic),p=[a.px,a.pz];
  if(active){if(this.costume===null)this.mount=previousGraphic===null?1:0;this.costume=a.graphic}
  if(this.costume===null){this.previous=null;this.yaw=angle(a.facing);return this.cached=a}
  if(!active&&(this.mount<=0||![0,89].includes(a.graphic))){
   this.costume=null;this.mount=0;this.crank=0;this.previous=null;this.wheelie=0;this.yaw=angle(a.facing);return this.cached=a;
  }
  const bike=this.costume,acro=acroGraphic(bike),dist=this.previous?hypot(p[0]-this.previous[0],p[1]-this.previous[1]):0;
  this.previous=p;const rolling=dist>.001&&dist<.55,coast=this.crank>.5?this.crank-1:this.crank;
  if(active)this.mount=min(1,this.mount+(rolling?.176:.079));else if(abs(coast)<.02)this.mount=max(0,this.mount-.095);
  const sideHop=acro&&between(a.action,66,69),trick=acro&&(between(a.action,100,107)||between(a.action,112,135)),hop=acro&&between(a.action,112,123),vault=between(a.action,12,15)&&a.progress<1;
  const jump=hop||sideHop||vault,air=jump?max(0,4*a.progress*(1-a.progress)):0,turn=angle(a.facing)-this.yaw;
  this.yaw+=atan2(sin(turn),cos(turn))*(sideHop?.18:.38);
  this.wheelie+=((trick?1:0)-this.wheelie)*.22;
  const rear=acro?.3776:.4164,radius=acro?.2416:.2696;
  const tilt=(-.61+.073*air)*this.wheelie+(vault?.19*air*(2*a.progress-1):0),pivot=(1-cos(tilt))*radius-sin(tilt)*rear;
  const lift=air*(vault?.79:.39)+scale*max(0,pivot),shift=-rear*(1-cos(tilt))-sin(tilt)*radius;
  if(active&&rolling&&!jump&&this.mount===1)this.crank=(this.crank+dist/(4*PI*radius*scale))%1;
  else if(!active){const next=coast*.51;this.crank=next<0?next+1:next}
  const arc=this.mount<1?5*this.mount:5+12*this.crank;
  return this.cached={...a,graphic:bike,px:p[0]+sin(this.yaw)*scale*shift,pz:p[1]+cos(this.yaw)*scale*shift,phase:2*PI*arc/18,weight:1,lift,tilt,yaw:this.yaw,cycling:true,scale};
 }
}
// One independent clock per live field actor. Map changes and checkpoint seeks
// reset the mount animation exactly as the upstream Pose initializer does.
export class FieldCycling{
 constructor(){this.reset()}
 reset(){this.map=null;this.poses=new Map();this.frame=null;this.cached=null;this.suspended=false}
 suspend(){this.suspended=true}
 get active(){return [...this.poses.values()].some(p=>p.costume!==null)}
 sample(s,actors){
  const old=this.poses.get('player'),hero=actors.find(a=>a.id===255),last=old?.cached;
  const resumed=this.suspended&&this.map===s.id&&this.frame!==null&&s.frame>this.frame&&last&&hero&&
    cyclingGraphic(old.graphic)!==cyclingGraphic(hero.graphic)&&hypot(hero.px-last.x,hero.pz-last.z)<.55;
  if(this.map!==s.id||this.frame!==null&&(s.frame<this.frame||!resumed&&s.frame-this.frame>120)){this.poses.clear();this.cached=null}
  if(this.frame!==s.frame||this.map!==s.id)this.suspended=false;this.map=s.id;
  const keep=new Set();
  const out=actors.map(a=>{
   if(a.asset||a.deck)return a;
   const key=a.id===255?'player':String(a.mapId??s.id)+':'+a.id;keep.add(key);
   let pose=this.poses.get(key);
   if(!pose){pose=new CyclingPose();this.poses.set(key,pose)}
   return pose.step(a,s.frame,s.id,a.scale??.84,!!resumed&&a.id===255)
  });
  for(const key of this.poses.keys())if(!keep.has(key))this.poses.delete(key);
  this.frame=s.frame;this.cached=out;return out
 }
}
// Original Renderer.swift cycles between the packed non-rest frames. Bake the
// same two-frame interpolation to independent dynamic attributes for mounted
// models: these large 19-pose, three-part costumes exceed reliable WebGL
// morph-texture handling on some browser GPUs. No mesh is regenerated.
export function samplePackedCycleFrames(frames,phase,target){
 const n=frames.length;if(![12,18].includes(n)||frames.some(f=>f.length!==target.length)||!Number.isFinite(phase))throw Error('Invalid original packed cycle frames');
 const cycle=phase/(2*PI),sample=(cycle-Math.floor(cycle))*n,k=Math.floor(sample)%n,t=sample-Math.floor(sample),a=frames[k],b=frames[(k+1)%n];
 for(let i=0;i<target.length;i++)target[i]=a[i]+(b[i]-a[i])*t;
 return target
}

export function sampleCyclingFrames(frames,phase,target){if(frames.length!==18)throw Error('Invalid original cycling frames');return samplePackedCycleFrames(frames,phase,target)}
