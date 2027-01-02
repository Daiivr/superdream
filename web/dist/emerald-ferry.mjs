// Literal translation of Superdream Ferry.swift (small launch and wake).
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
import {ferryServes} from './emerald-observer.mjs';
const pi=Math.PI,{sin,cos,atan2,abs,min,max,hypot}=Math;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],length=a=>hypot(...a),mix=(a,b,k)=>add(a,mul(sub(b,a),k)),point=a=>[a.px,a.pz];
const ramp=f=>{const t=min(1,max(0,f));return t*t*(3-2*t)},angle=f=>f===2?pi:f===3?-pi/2:f===4?pi/2:0;
const wrap=t=>atan2(sin(t),cos(t));
export const FERRY_VESSEL=9100,FERRY_HELM=9101,FERRY_GULL=9102;
function pose(a,p,yaw,lift,scale,tilt){return {...a,px:p[0],pz:p[1],yaw,lift,scale,tilt,deck:true}}
export class FerryWake{
 constructor(){this.history=[];this.offset=[0,0]}
 rebase(d){this.offset=add(this.offset,d)}
 sample(center,forward,power,spray,clock){
  this.history=this.history.map(w=>({...w,age:w.age+1})).filter(w=>w.age<=51);
  const p=add(sub(center,this.offset),mul(forward,.54)),last=this.history.at(-1);
  if(power>.095&&(!last||length(sub(last.origin,p))>.05))this.history.push({origin:p,normal:[forward[1],-forward[0]],power,spray,seed:clock,age:0});
 }
 // Four native vertices and two colors per quad, in world coordinates.
 quads(){
  const out=[];if(this.history.length<=1)return out;
  const vadd=(a,b)=>a.map((x,i)=>x+b[i]),vsub=(a,b)=>a.map((x,i)=>x-b[i]),vscale=(a,k)=>a.map(x=>x*k);
  const quad=(a,b,c,d,f,g)=>out.push({vertices:[a,b,c,d],colors:[f,f,g,g]});
  for(const side of [-1,1]){
   let prev=null;
   for(const wave of this.history){
    const t=wave.age/52,vigor=wave.power*(1-t),origin=add(wave.origin,this.offset),sideway=mul(wave.normal,side),n=sin(wave.seed*.78+side);
    const span=.716+wave.age*(.021+wave.power*.017)+n*.044,p=add(origin,mul(sideway,span)),h=.054+vigor*(.054+.028*n);
    const rim=[p[0],h,p[1]],v=[sideway[0],0,sideway[1]],width=(.073+wave.power*.112)*(1-t*.53)*(1+n*.37);
    const line=vadd(vsub(rim,vscale(v,width)),[0,.028*vigor,0]),base=vsub(vsub(line,vscale(v,.33+.33*t)),[0,.036,0]),foam=[.82,.98,1,vigor*(.77+.22*n)],blue=[.112,.68,.84,.41*vigor];
    if(prev){quad(prev.rim,prev.line,line,rim,prev.foam,foam);quad(prev.line,prev.base,base,line,prev.blue,blue)}
    prev={rim,line,base,foam,blue};
    const tangent=[-wave.normal[1],0,wave.normal[0]],tip=vadd(rim,vscale(v,.096+.12*n));
    if(n>-.21)quad(vsub(rim,vscale(tangent,.15)),tip,vadd(tip,vscale(tangent,.14)),vadd(line,vscale(tangent,.12)),foam,blue);
    if(wave.age>3){
     const aft=vsub([origin[0],.058,origin[1]],vscale(tangent,2.06)),engine=vadd(aft,vscale(v,.09+.28*t+.094*sin(2.17*wave.seed))),run=vscale(tangent,.16+.069*n),spread=vscale(v,.18+.08*n);
     quad(vadd(engine,run),vadd(engine,spread),vsub(engine,run),vsub(engine,spread),blue,vscale(foam,.68));
    }
    const life=wave.age/(10+5*wave.power);
    if(life<1){
     const flight=life*(1-life),arc=.56+.81*wave.power+.24*n+.72*wave.spray,splash=vadd(vadd(rim,vscale(v,life*.64)),[0,flight*arc,0]),size=(.017+.032*vigor+.016*wave.spray)*(1-life),up=[0,size,0],dx=[size,0,size*.5];
     quad(vsub(splash,dx),vadd(splash,up),vadd(splash,dx),vsub(splash,up),foam,foam);
    }
   }
  }
  return out;
 }
}
export class Ferry{
 constructor(){this.reset()}
 reset(){this.previous=[0,0];this.map=-1;this.velocity=[0,0];this.center=[0,0];this.yaw=0;this.waterTime=0;this.travel=0;this.crew=false;this.riding=false;this.flight=0;this.wingPhase=0;this.launch=null;this.wake=new FerryWake();this.camera=null;this.lastFrame=null;this.cached=null}
 sample(state,map,actors){
  if(this.lastFrame===state.frame&&this.map===map.id&&this.cached)return this.cached;
  // A discontinuous save-state restore or replay seek is not a witnessed transfer.
  if(this.lastFrame!==null&&(state.frame<this.lastFrame||state.frame-this.lastFrame>120))this.reset();
  const boat=ferryServes(map.id)?actors.find(a=>a.graphic===88&&!a.distant):null,hero=actors.find(a=>a.id===255);
  if(!boat||!hero){if(this.map!==-1)this.reset();return actors}
  const aboard=!!state.ferryAboard,p=point(boat),isCove=map.id===0x1300,isPort=map.id===0x0b00,isBeach=map.id===0x1800,home=isCove?[12,54]:isBeach?[21,26]:[12,8],homeID=isCove?7:isBeach?1:4;
  const moored=(isPort||isCove||isBeach)&&length(sub(p,home))<.01,slip=isPort?.83*ramp((p[1]-5.75)/2.25)*ramp((20-p[0])/6):0,desired=sub(p,[0,slip]);
  const link=this.map!==map.id&&map.links?.find(l=>l.id===this.map);
  if(link&&length(sub(p,add(this.previous,[link.x,link.z])))<=3){const d=[link.x,link.z];this.previous=add(this.previous,d);this.center=add(this.center,d);if(this.camera)this.camera=add(this.camera,d);this.wake.rebase(d)}
  else if(this.map!==map.id||length(sub(p,this.previous))>3){this.reset();this.previous=p;this.center=desired;this.yaw=moored?(isPort?0:pi):angle(boat.facing)}
  this.map=map.id;this.lastFrame=state.frame;
  const delta=sub(p,this.previous);this.previous=p;const speed=length(delta);this.waterTime++;this.travel+=speed;this.velocity=mix(this.velocity,delta,.24);const wash=min(1,length(this.velocity)*4.2);
  if(aboard){const turn=wrap(angle(boat.facing)-this.yaw),step=.064+.063*wash;this.yaw+=min(step,max(-step,turn*.24))}
  const forward=[sin(this.yaw),cos(this.yaw)],right=[forward[1],-forward[0]];this.center=mix(this.center,desired,.44);
  const heave=sin(this.waterTime*.074+this.travel*.62)*.026+sin(this.waterTime*.12)*.013,pitch=-.036*wash+.018*sin(this.waterTime*.093+this.travel*.8);
  const cast=actors.filter(a=>a.graphic!==88&&a.id!==255),hull=pose({...boat,id:FERRY_VESSEL,asset:'props/launch'},this.center,this.yaw,heave,1,pitch);cast.push(hull);
  const onDeck=(x,z,g,size,id)=>pose({id,graphic:g,mapId:map.id,facing:boat.facing,action:255,progress:1},add(add(this.center,mul(right,x)),mul(forward,z)),this.yaw,.247+heave-pitch*z,size,pitch);
  const step=(foot,deck,k)=>pose(foot,mix(point(foot),point(deck),k),(foot.yaw??angle(foot.facing))+wrap(deck.yaw-(foot.yaw??angle(foot.facing)))*k,deck.lift*k+sin(pi*k)*.19,.84+(deck.scale-.84)*k,deck.tilt*k);
  if(!aboard)this.launch=null;else if(!this.riding&&this.crew)this.launch=0;
  const pilot=onDeck(.312,-.015,21,.76,FERRY_HELM),pilotKey=isCove?8:2;let embarking=0;
  const sailor=cast.find(a=>a.id===pilotKey&&a.graphic===21);
  if(sailor&&!aboard){const rampZ=isPort?sailor.pz-8:home[1]-1-sailor.pz;embarking=ramp(1-rampZ);this.crew=embarking>.98;cast[cast.indexOf(sailor)]=step(sailor,pilot,embarking)}
  else if(this.crew||aboard||(moored&&boat.id!==homeID)){this.crew=true;cast.push(pilot);embarking=1}
  const seat=onDeck(-.326,-.188,hero.graphic,.74,255);let amount=aboard?1:0;
  if(!aboard&&moored&&this.crew){amount=!isPort?ramp(hero.pz-home[1]+(boat.id===homeID?2:1)):ramp(9-hero.pz);amount*=ramp(1-abs(hero.px-home[0]))}
  const rider=aboard?seat:amount>0?step(hero,seat,amount):hero;cast.push(rider);
  if(aboard||this.riding||amount>0){const aim=add(this.center,mul(this.velocity,4.7)),target=mix(point(rider),aim,amount);this.camera=this.camera?mix(this.camera,target,.27):target}
  else if(this.camera&&length(sub(this.camera,point(rider)))>.02)this.camera=mix(this.camera,point(rider),.4);else this.camera=null;
  this.riding=aboard;
  let spray=0;this.wingPhase+=.23;
  if(embarking>0){
   this.flight+=(wash-this.flight)*.08;const bird=onDeck(-.19,1.02,211,.72,FERRY_GULL);bird.lift+=.48;
   const perch=bird.lift,flying=min(1,this.flight*2.5);
   let bp=sub(sub(point(bird),mul(right,flying*(1.77+sin(this.waterTime*.027)*.4))),mul(forward,flying*(1.2+cos(this.waterTime*.03)*.68)));
   bird.lift+=flying*(1.51+.27*sin(this.waterTime*.052));bird.weight=min(1,this.flight*4);
   if(this.launch!==null){
    let t=this.launch;if(t>0||wash>.6)t++;this.launch=t<54?t:null;
    if(isCove)spray=wash*ramp(t/6)*(1-ramp((t-6)/8));
    const beat=ramp((t-6)/5);if(t<=36)this.wingPhase=pi/2+max(0,t-11)/25*(2*pi+7*pi/6);
    const gather=ramp(t/6)*(1-beat),push=ramp((t-6)/12),trail=ramp((t-10)/26),dip=ramp((t-18)/18),rise=ramp((t-36)/18);
    const out=.19+1.43*push+.36*trail,along=1.02-3.48*trail,arc=add(sub(this.center,mul(right,out)),mul(forward,along)),crest=perch-.055*gather+.58*push,low=crest+(.315-crest)*dip;
    bp=mix(arc,bp,rise);bird.lift=low+(bird.lift-low)*rise;bird.yaw+=-.64*ramp(t/10)*(1-trail)+.13*sin(pi*rise);bird.tilt+=.22*gather-.28*beat*(1-push)+.24*sin(pi*dip)-.27*sin(pi*rise);bird.weight=beat;
   }
   [bird.px,bird.pz]=bp;bird.phase=this.wingPhase;bird.scale*=embarking;cast.push(bird);
  }
  this.wake.sample(this.center,forward,wash,spray,this.waterTime);this.cached=cast;return cast;
 }
}

// FieldFooting.swift: swimmers' walking meshes are deliberately sunk
// below the waterline, and Peeko's live flight uses its own flap phase.
export function nativeCoastalStride(graphic,stance,speed,scale,walkWeight){
 if([42,43,213].includes(graphic)){
  const phase=stance+.077+Math.min(.24,Math.max(0,speed)*1.8);
  return {phase,lift:-scale*(graphic===213?.72:.97)+.037*Math.sin(phase),tilt:.11+.035*Math.cos(phase),weight:walkWeight};
 }
 if(graphic===211){
  const moving=speed>.001&&speed<.5,weight=moving?Math.min(1,walkWeight+.16):walkWeight*.87,phase=stance+.26;
  return {phase,lift:(.24+.058*Math.sin(phase))*weight,tilt:0,weight};
 }
 return null;
}
