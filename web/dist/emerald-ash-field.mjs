// AshField.swift and AshField.h, direct browser translation.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
import * as T from './vendor/three/three.module.min.js';
import {InkGeometry} from './emerald-rescue-ink.mjs';
import {ASH_MAP,ASH_COVERED,ASH_GREEN} from './emerald-ash-reader.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=(x=0,z=0)=>new T.Vector2(x,z),C=(x,y,z,w=1)=>[x,y,z,w],
 {sin,cos,min,max,abs,PI,floor}=Math,mul=(v,k)=>v.clone().multiplyScalar(k),add=(a,b,k=1)=>a.clone().addScaledVector(b,k),
 elapsed=(a,b)=>(a-b)>>>0;
export class AshField {
 constructor(){this.reset()}
 reset(){this.active=false;this.state=null;this.wind=0;this.entry=null;this.lifts=[]}
 sample(s){
  const next=s?.id===ASH_MAP?s.ash:null;if(!next){if(this.active)this.reset();return}
  const previous=this.state,dt=previous?elapsed(next.tick,previous.tick):0,strength=next.weather===7?1:0;this.state=next;
  if(this.active&&dt===0)return;if(!this.active||dt>3){this.active=true;this.entry=null;this.lifts=[];this.wind=strength;return}
  this.wind+=(strength-this.wind)*.065*dt;this.lifts=this.lifts.filter(l=>elapsed(next.tick,l.departure?.tick??l.tick)<28);
  const point=Q(next.x,next.z),old=Q(previous.x,previous.z),stride=Q(next.dx,next.dz);
  if(!point.equals(old)){this.entry=null;if(!point.clone().sub(old).equals(stride)){this.lifts=[];return}const lift=this.lifts.at(-1);if(lift&&lift.point.equals(old)&&!lift.departure&&previous.tile===ASH_GREEN)lift.departure={tick:next.tick,direction:stride};if(next.tile===ASH_COVERED)this.entry={tick:next.tick,count:previous.count,sack:previous.sack,direction:stride};return}
  const entry=this.entry;if(!entry)return;if((!stride.lengthSq()&&!next.shedding)||elapsed(next.tick,entry.tick)>8){this.entry=null;return}
  if(next.tile===ASH_COVERED)return;this.entry=null;if(previous.tile!==ASH_COVERED||!next.shedding)return;
  this.lifts.push({point,direction:entry.direction,tick:next.tick,collected:entry.sack&&next.sack&&next.count===entry.count+1})
 }
 get angle(){return (this.state?.tick??0)%4096*2*PI/4096}
 // Native pack flags are conditional cave walls or an authored grass patch.
 visible(tag,live){return tag<1131||tag>1134||((live&&this.active?this.state.cave:0)===(tag<=1132?1:2))===(tag%2===0)}
 coat(x,z,live,quiet=false){
  if(!live||!this.active||x<0||x>=100||z<0||z>=20)return {coat:[0,0,0,0],action:[25,1]};
  const bits=this.state.green[floor(z/5)*20+floor(x/5)],coat=[bits&32767,bits>>>15,this.angle,quiet?0:this.wind];let action=[25,1];
  const pulse=this.lifts.at(-1);if(!quiet&&pulse){const d=pulse.point.clone().sub(Q(x,z)),age=elapsed(this.state.tick,pulse.tick);if(age<7&&abs(d.x)<=2&&abs(d.y)<=2)action=[d.x+2+(d.y+2)*5,age/7]}
  return {coat,action}
 }
 draw(hero,quiet=false){const g=new InkGeometry();if(!this.active||quiet)return g;if(this.wind>.01)this.breeze(g,hero);for(const l of this.lifts){const age=elapsed(this.state.tick,l.tick);if(age<23)this.brush(g,l,age,hero);if(l.departure)this.plume(g,l.point,l.departure.direction,elapsed(this.state.tick,l.departure.tick))}return g}
 breeze(g,hero){
  const cell=min(16,max(2,floor(hero.x/6)));
  for(let band=max(2,cell-2);band<=min(16,cell+2);band++)for(let j=0;j<6;j++){
   const seed=(band*7+j)*2.39996,phase=(this.state.tick%4096)*(14+j)/4096+1.63*seed,t=phase-floor(phase),x=band*6+7*(1-t)+1.13*sin(3*seed),z=1.8+j*2.38+sin(seed)+.88*t,d=hero.distanceTo(Q(x,z));if(d>=8||x<=14||x>=94)continue;
   const a=min(1,min(8-d,x-14,94-x)*.5)*sin(PI*t)*this.wind,h=.51+1.32*(1+sin(2*seed))+.16*sin(4*PI*t),gust=V(x,h,z),along=V(1,0,-.14),up=V(0,1,-.42),point=u=>add(add(gust,along,u),up,.091*sin(4*u+seed+8*t));
   if(j%2===0){const line=[],widths=[];for(let i=0;i<=6;i++){line.push(point(i*.23));widths.push(mul(up,.038*sin(i*PI/6)))}g.strip(line,widths,C(.8,.86,1,.29*a),1)}
   for(let k=0;k<3;k++){const s=seed+k*2.1,p=add(point(k*.35),up,.084*sin(s+12*t)),w=mul(along,.037+.013*cos(s)),v=mul(up,.008+.016*abs(sin(s+13*t)));g.quad(add(p,w,-1),add(p,v,-1),add(p,w),add(p,v),C(.47,.43,.58,a),C(1,.96,.81,a))}
  }
 }
 brush(g,l,age,hero){const base=V(l.point.x,.32,l.point.y),forward=V(l.direction.x,0,l.direction.y),side=V(forward.z,0,-forward.x);
  for(let i=0;i<16;i++){const t=(age-i%5)/(14+i%6);if(t<=0||t>=1)continue;const seed=i*2.39996+base.x*1.7+base.z,radial=V(cos(seed),0,sin(seed)),collected=l.collected&&i%3===0,start=add(base,radial,.17+.09*cos(2*seed));let p=add(start,add(mul(radial,.48),forward,-.21),t),arch=4*t*(1-t);p.y+=(.27+.16*sin(seed*3))*arch-.22*t*t;
   if(collected){const target=add(add(V(hero.x,.77,hero.y),side,.23),forward,-.17),pull=t*t*(3-2*t),curl=add(mul(side,.25+.12*sin(seed)),forward,-.22);p=add(start.clone().lerp(target,pull),add(curl,V(0,.6,0)),arch)}
   const alpha=min(1,5*t,4*(1-t)),spin=seed+t*7,edge=mul(V(cos(spin),sin(spin),-.48*sin(spin)),collected?.086:.059),fold=mul(V(-edge.y,edge.x,-.48*edge.x),.43),tint=collected?C(1,.51,.083,alpha):C(.51,.47,.67,alpha);
   g.quad(add(p,edge,-1),add(p,fold,-1),add(p,edge),add(p,fold),tint,C(1,.97,.85,alpha));if(collected)g.strip([add(p,edge,-1),p,add(p,edge)],[V(),mul(fold,2),V()],C(1,.74,.26,alpha*.63),1)
  }
 }
 plume(g,point,direction,age){const origin=V(point.x,.29,point.y),back=V(-direction.x,0,-direction.y),up=V(0,1,-.51);
  for(let i=0;i<7;i++){const t=(age-i%4)/(20+i%6);if(t<=0||t>=1)continue;const seed=i*2.4+origin.x+origin.z,drift=mul(V(cos(seed),0,sin(seed)),.13+.31*t),center=add(add(add(origin,drift),back,.37*t),V(.4*t*t,0,0),-1),p=add(center,up,.12+(.61+.19*cos(seed))*t*(2-t)),radius=.105+.32*t,u=V(radius,0,0),v=mul(up,radius*.68),opacity=.67*sin(PI*t)*(1-t*t),grain=(x,y)=>g.vertex(add(add(p,u,x),v,y),y>0?C(1,.93,.8,opacity):C(.47,.43,.61,opacity),[x,y,11,seed+2.1*t]);
   const a=grain(-1,-1),b=grain(1,-1),c=grain(1,1),d=grain(-1,1);g.vertices.push(a,b,c,c,d,a);g.strip([add(p,u,-1),add(p,v),add(p,u)],[V(),mul(v,.43),V()],C(1,.94,.83,opacity*.53),1)
  }
 }
}
