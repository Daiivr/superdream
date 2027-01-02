// Direct translation of Region.c fieldObstacleRead (Cut/Rock Smash/Strength branches)
// and FieldBreak.swift. Copyright 2026 Anshu Chimala and contributors;
// PolyForm Noncommercial 1.0.0. No input, RAM writes, collision or inventory.
import * as T from './vendor/three/three.module.min.js';
import {InkGeometry} from './emerald-rescue-ink.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=(x=0,z=0)=>new T.Vector2(x,z),C=(x,y,z,w=1)=>[x,y,z,w],
 {sin,cos,atan2,abs,min,max,PI}=Math,mul=(v,k)=>v.clone().multiplyScalar(k),add=(a,b,k=1)=>a.clone().addScaledVector(b,k),color=(c,k)=>c.map(v=>v*k),
 ramp=t=>{const u=max(0,min(t,1));return u*u*(3-2*u)},up=V(0,1,0);
export const FIELD_PARTNER=9500;
export class FieldBreak{
 constructor(){this.reset()}
 reset(){this.id=0;this.cut=false;this.strength=false;this.start=Q();this.target=Q();this.side=Q();this.point=Q();this.deck=Q();this.time=0;this.crush=-1;this.recall=0;this.summon=0;this.called=false;this.frame=null;this.map=null;this.pose=null;this.prop=null;this.guest=null}
 get active(){return this.id!==0}
 get hit(){return this.crush>=0}
 sample(s,actors){
  const signal=s?.obstacle,player=actors.find(a=>a.id===255);
  if(!signal||![1,2].includes(signal.phase)||![82,86,87].includes(signal.graphic)||!player){if(this.active)this.reset();return actors}
  const target=Q(signal.x,signal.z);
  if(this.map!==s.id||this.frame!==null&&(s.frame<this.frame||s.frame-this.frame>120)||this.id!==signal.id||!target.equals(this.target)){
   this.reset();this.cut=signal.graphic===82;this.strength=signal.graphic===87;this.id=signal.id;this.start=Q(player.px,player.pz);this.target=target;
   const d=target.clone().sub(this.start);if(d.lengthSq()<=.1){this.reset();return actors}
   this.side=Q(d.y,-d.x).normalize();if(signal.phase===2)this.time=110;else if(signal.species>0)this.time=26;
  }
  if(this.frame!==s.frame||this.map!==s.id){
   if(signal.phase===2){this.crush++;this.time=110+this.crush}
   const forward=Q(-this.side.y,this.side.x),yaw=atan2(forward.x,forward.y),hand=this.side.y<-.5?-1:1;
   this.deck=add(add(this.start,this.side,.62*hand),forward,.47);
   if(this.strength){
    // FieldBreak.callPartner: activation never removes or moves the boulder.
    const rise=ramp((this.time-26)/13),brace=ramp((this.time-47)/18),cast=ramp((this.time-65)/7),recover=ramp((this.time-80)/17);
    this.recall=ramp((this.time-96)/17);this.summon=rise*(1-this.recall);
    const coil=brace-cast,drive=cast-recover;this.point=add(this.deck,forward,.22*drive-.09*coil);
    this.guest=null;if(signal.species>0&&this.summon>.001){this.guest={id:FIELD_PARTNER,mapId:s.id,graphic:signal.species,asset:'dex/'+signal.species,px:this.point.x,pz:this.point.y,facing:player.facing,action:0,progress:1,scale:.69*this.summon,flash:.82*(1-this.summon)+.08*drive,yaw:yaw-hand*.81,lift:.2*sin(PI*rise)+.085*sin(PI*cast),tilt:.22*coil+.17*drive,fieldBreak:true};this.called=true}
    const cue=4*ramp(this.time/27)+2*rise+2*cast+3*this.recall;
    this.pose={...player,graphic:[93,89].includes(player.graphic)?93:3,weight:1,phase:cue*2*PI/12,yaw:yaw+hand*.44*this.summon,px:player.px-forward.x*.12*this.summon,pz:player.pz-forward.y*.12*this.summon,lift:0,tilt:0,fieldBreak:true};
    this.time++;this.frame=s.frame;this.map=s.id;
   }else{
   const jump=ramp((this.time-84)/25),rebound=ramp((this.crush-3)/23),recover=ramp((this.crush-21)/28),reach=jump*(1-rebound);
   const plant=add(this.deck.clone().lerp(this.target,reach),forward,-.24*reach);this.point=plant;
   const mount=ramp((this.time-26)/12);this.recall=ramp((this.crush-29)/16);this.summon=mount*(1-this.recall);
   const lift=.22*mount*(1-mount)*4+sin(PI*jump)*.48+sin(PI*rebound)*.29;
   this.guest=null;if(signal.species>0&&this.summon>.001){this.guest={id:FIELD_PARTNER,mapId:s.id,graphic:signal.species,asset:'dex/'+signal.species,px:plant.x,pz:plant.y,facing:player.facing,action:0,progress:1,scale:.69*this.summon,flash:.82*(1-this.summon),yaw:yaw-hand*.76*(1-reach),tilt:.24*sin(PI*ramp((this.time-62)/28))+.43*sin(PI*jump)-.21*sin(PI*rebound),lift:lift+.022*abs(sin(this.time*.14)),fieldBreak:true};this.called=true}
   const cue=4*ramp(this.time/27)+2*ramp((this.time-27)/28)+2*ramp((this.time-78)/30)+3*recover;
   this.pose={...player,graphic:player.graphic===93||player.graphic===89?93:3,weight:1,phase:cue*2*PI/12,yaw:yaw+hand*.4*sin(PI*ramp((this.time-6)/91)),px:player.px-forward.x*.13*this.summon,pz:player.pz-forward.y*.13*this.summon,lift:0,tilt:0,fieldBreak:true};
   const fall=this.hit?ramp(this.crush/(this.cut?18:8)):0,at=add(this.target,forward,fall*(this.cut?.43:.09));
   this.prop={px:at.x,pz:at.y,scale:1-fall,yaw:this.hit?yaw:0,tilt:fall*(this.cut?1.23:.23),lift:sin(PI*fall)*(this.cut?.12:.06),fieldBreak:true};
   this.time++;this.frame=s.frame;this.map=s.id;
   }
  }
  const out=actors.flatMap(a=>a.id===255?[this.pose]:a.id===signal.id&&a.mapId===s.id&&a.asset===(this.cut?'props/sapling':'props/smash')?this.prop.scale<.01?[]:[{...a,...this.prop}]:[a]);
  if(this.guest)out.push(this.guest);return out
 }
 draw(quiet=false){
  const g=new InkGeometry();if(!this.active||quiet)return g;
  const forward=V(-this.side.y,0,this.side.x),across=V(this.side.x,0,this.side.y),hand=add(add(V(this.start.x,1.16,this.start.y),across,.23),forward,.41),center=V(this.target.x,this.cut?.51:.38,this.target.y),partner=V(this.point.x,.48,this.point.y),hue=this.cut?C(.078,.93,.54):C(1,.59,.085),white=C(1,.97,.81);
  const flight=ramp((this.time-16)/15);
  if(this.time>16&&this.time<45||this.recall>0&&this.recall<1){
   const u=this.recall>0?1-this.recall:flight,aim=this.recall>0?partner:V(this.deck.x,.47,this.deck.y),ball=add(hand.clone().lerp(aim,u),up,sin(u*PI)*.36),size=.059+.035*sin(u*PI),right=V(size,0,0),vertical=V(0,size,-size),power=this.recall>0?sin(this.recall*PI):min(ramp((this.time-16)/4),1-ramp((this.time-31)/14)),light=C(.99,.33,.14,power);
   g.strip([add(ball,right,-4),add(ball,right)],[mul(vertical,2),mul(vertical,2)],light,2);
   g.quad(add(ball,right,-1),add(ball,vertical),add(ball,right),add(ball,vertical,-1),color(white,power),light);
   if(this.recall>0)g.strip([aim,ball,hand],[V(),mul(right,2),V()],light,1)
  }
  if(this.called&&this.summon>0){const flare=sin(PI*this.summon),axis=V(.22,0,0);if(flare>.002)g.strip([add(partner,axis,-4),add(partner,axis)],[mul(up,.64),mul(up,.64)],C(.17,.79,.97,flare),2)}
  if(this.strength){if(this.called){const floor=V(center.x,.058,center.z);
   for(let i=0;i<18;i++){const t=(this.time-69-(i%4)*1.75)/(15+(i%6)*2);if(t<=0||t>=1)continue;const a=i*2.39996,dir=V(cos(a),0,sin(a)),h=4*t*(1-t)*(.09+(i%3)*.105),tip=add(add(floor,dir,.39+t*.5),up,h),width=V(-dir.z,0,dir.x).multiplyScalar(.05*(1-t));g.quad(add(tip,width),add(tip,up,.038),add(tip,width,-1),add(tip,dir,-.08),C(.87,.46,.11,1-t),C(0,0,0,0))}
  }return g}
  if(this.cut&&this.time>94&&this.crush<14){
   const progress=ramp((this.time-94)/19),decay=1-ramp(this.crush/14),axis=add(across,V(.54,0,0)).normalize(),points=[],widths=[];
   for(let i=0;i<=19;i++){const s=i/19,u=progress*(1-s*.86),arc=add(add(mul(axis,(u-.5)*1.86),up,.62-u*.91),forward,-sin(u*PI)*.41);points.push(add(center,arc));widths.push(mul(up,sin(s*PI)*.19))}
   g.strip(points,widths,C(.21,.94,.66,decay),1)
  }
  if(this.crush<0)return g;
  const wave=ramp(this.crush/24),ground=V(center.x,.066,center.z);
  if(wave<1){const span=.24+1.12*wave;let last=V(0,0,1);for(let i=1;i<=32;i++){const angle=i*PI/16,next=V(sin(angle),0,cos(angle)),r=.11*(1-wave),t=C(hue[0],hue[1],hue[2],.62*(1-wave)),a=add(ground,last,span),b=add(ground,next,span);g.quad(a,b,add(b,next,-r),add(a,last,-r),t,C(0,0,0,0));last=next}}
  const flare=1-ramp(this.crush/12);if(flare>0){const scale=V(.34,0,0);g.strip([add(center,scale,-4),add(center,scale)],[mul(up,.79),mul(up,.79)],color(hue,flare),2)}
  for(let i=0;i<(this.cut?39:34);i++){
   const seed=i*2.39996,u=sin(seed*4.1)*.5+.5,v=cos(seed*5.73)*.5+.5,shot=V(sin(seed),0,cos(seed)),life=this.crush/(this.cut?38+19*u:23+20*u);if(life>=1)continue;
   const leaf=this.cut&&i%4!==0,launch=min(1,life*1.47),bounce=max(0,(life-.68)/.32),arc=4*launch*(1-launch)*(.31+.97*u),height=(1-launch)*(leaf?.86:.37)+arc+.57*bounce*(1-bounce),drift=mul(shot,(.29+v*1.44)*(.18+.82*life)),p=add(add(ground,drift),up,height),axis=up.clone().cross(shot),turn=seed+life*(8.17+12*v),size=(.034+v*.087)*(1-ramp((life-.71)/.29)),r=mul(axis,size),l=mul(add(mul(up,sin(turn)),shot,cos(turn)),size),edge=add(p,add(mul(up,cos(turn)),shot,-sin(turn)),size*.56),tint=leaf?C(.09+v*.41,.37+u*.54,.056):C(.42+v*.53,.14+u*.24,.091),end=add(p,l,leaf?1.8:1.07),side=add(p,r,leaf?.57:1),other=add(p,r,leaf?-.57:-.81);
   g.quad(add(p,l,-1),side,edge,other,tint,color(tint,.83));g.quad(other,edge,side,end,tint,color(tint,1.12));
   if(life<.21)g.strip([p,add(p,shot,.32*(1-life*4))],[mul(up,.051),mul(r,.41)],color(hue,1-life*4.2),2)
  }
  return g
 }
}
