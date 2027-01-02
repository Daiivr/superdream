// Direct translation of Superdream Circuit.swift and PropCatalog's dynamo switches.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// The actual cartridge grid is authoritative: no synthetic switch toggles.
import * as T from './vendor/three/three.module.min.js';
import {InkGeometry} from './emerald-rescue-ink.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=(x,y,z,a=1)=>[x,y,z,a],mul=(v,k)=>v.clone().multiplyScalar(k),add=(a,b,k=1)=>a.clone().addScaledVector(b,k),{sin,cos,PI}=Math;
class Pulse{
 constructor(on){this.on=on;this.age=64;this.strength=on?1:0}
 step(on){if(on!==this.on){this.on=on;this.age=0}else this.age=Math.min(this.age+1,64);this.strength+=((on?1:0)-this.strength)*(on?.37:.57)}
}
const cell=(x,z)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&x<10&&z>=0&&z<21;
const pointOK=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
export function validCircuit(spec){return !!spec&&Array.isArray(spec.beams)&&spec.beams.length===7&&Array.isArray(spec.switches)&&spec.switches.length===4&&spec.beams.every(b=>cell(b.x,b.z)&&Number.isInteger(b.on)&&b.on>=0&&b.on<=1023&&['red','green'].includes(b.bank)&&pointOK(b.from)&&pointOK(b.to)&&V(b.from.x,b.from.y,b.from.z).distanceTo(V(b.to.x,b.to.y,b.to.z))>.01)&&spec.switches.every(b=>cell(b.x,b.z)&&Number.isFinite(b.y)&&Number.isInteger(b.pressed)&&b.pressed>=0&&b.pressed<=1023)}
export class Circuit{
 constructor(){this.reset()}
 reset(){this.layout=null;this.clock=0;this.spans=[];this.keys=[];this.frame=null}
 sample(spec,s){
  if(s?.id!==10||s.width!==10||s.height!==21||s.tiles?.length!==210||!validCircuit(spec)){this.reset();return false}
  const tile=(x,z)=>s.tiles[x+z*10]&0x3ff;
  if(this.layout!==spec||this.frame===null||s.frame<this.frame||s.frame-this.frame>120){this.reset();this.layout=spec;this.spans=spec.beams.map(b=>new Pulse(tile(b.x,b.z)===b.on));this.keys=spec.switches.map(b=>new Pulse(tile(b.x,b.z)===b.pressed))}
  if(this.frame===s.frame)return true;
  const steps=this.frame===null?1:Math.max(1,s.frame-this.frame);
  for(let step=0;step<steps;step++){spec.beams.forEach((b,i)=>this.spans[i].step(tile(b.x,b.z)===b.on));spec.switches.forEach((b,i)=>this.keys[i].step(tile(b.x,b.z)===b.pressed));this.clock++}
  this.frame=s.frame;return true
 }
 get gates(){return this.spans.map(p=>p.on)}
 buttons(){return this.layout?.switches.map((b,i)=>({id:9300+i,mapId:10,graphic:-1,asset:'props/dynamo-key',x:b.x,z:b.z,px:b.x,pz:b.z,facing:1,action:0,progress:1,yaw:0,lift:-.018*this.keys[i].strength,scale:1}))||[]}
 draw(quiet=false){
  const g=new InkGeometry();if(!this.layout)return g;
  const tick=quiet?0:this.clock,up=V(0,1,0);
  for(const [i,b] of this.layout.beams.entries()){
   const p=this.spans[i],energy=quiet?(p.on?1:0):p.strength,flare=quiet?0:Math.max(0,1-p.age/15);if(energy<.01&&flare===0)continue;
   const red=b.bank==='red',hue=red?C(1,.082,.028):C(.042,.99,.68),hot=red?C(1,.78,.5):C(.72,1,1);
   const a=V(b.from.x,b.from.y,b.from.z),end=V(b.to.x,b.to.y,b.to.z),dir=end.clone().sub(a).normalize(),side=up.clone().cross(dir),width=Math.abs(dir.x)>.5?up:side,seed=i*13.87,phase=tick*.083+seed,shimmer=.9+.1*sin(phase);
   if(energy>.01){
    const start=V(a.x,.026,a.z),finish=V(end.x,.026,end.z),glow=C(...hue.slice(0,3),.21*energy);
    for(const sign of [-1,1]){const edge=mul(side,.38*sign);g.quad(start,finish,add(finish,edge),add(start,edge),glow,C(0,0,0,0))}
    const stroke=[];
    for(let j=0;j<=14;j++){const t=j/14,u=seed+j*41.77,edge=Math.min(1,Math.min(t,1-t)*6),wave=sin(u+tick*.19)*.096+cos(phase+u*1.2)*.041,bend=add(mul(side,sin(u*8.4+tick*.17)*.105),up,wave);stroke.push(add(a.clone().lerp(end,t),bend,edge))}
    const thickness=energy*(.128+.044*flare),radiance=C(...hue.slice(0,3),energy*(.82+flare)*shimmer);g.strip(stroke,stroke.map(()=>mul(width,thickness)),radiance,1);
    const glowCore=C(...hue.slice(0,3),.85*energy),core=C(...hot.slice(0,3),energy);
    for(let j=1;j<stroke.length;j++){const p=stroke[j-1],q=stroke[j],r=mul(width,thickness*.25),h=mul(r,.42);g.quad(add(p,r,-1),add(p,r),add(q,r),add(q,r,-1),glowCore,glowCore);g.quad(add(p,h,-1),add(p,h),add(q,h),add(q,h,-1),core,core)}
    for(const j of [3,8]){const root=stroke[j],fork=mul(width,j===3?.21:-.18),mid=add(add(root,fork),dir,.18),cap=stroke[j+4],joint=add(add(mid,dir,.14),width,-.082*sin(phase));g.strip([root,mid,joint,cap],[V(),mul(width,.065),mul(width,.039),V()],radiance.map(x=>x*.64),1)}
   }
   for(const p of [a,end]){const y=mul(up,.074+.07*flare),x=V(y.y,0,0),halo=C(...hue.slice(0,3),energy*.79+flare*.7);g.strip([add(p,x,-2.5),add(p,x,.72)],[mul(y,2),mul(y,2)],halo,2);if(flare>0)for(let j=0;j<5;j++){const angle=seed+j*2.39,t=1-flare,ray=V(cos(angle),sin(angle)+.75,sin(angle*4.1)),tip=add(add(p,ray,t*.62),up,-t*t*.74),half=mul(width,.026*flare);g.quad(add(tip,half,-1),add(tip,half),add(add(tip,ray,.092),half),add(add(tip,ray,.092),half,-1),halo,hot.map(x=>x*flare))}}
  }
  for(const [i,s] of this.layout.switches.entries()){const k=this.keys[i];if(!k.on&&k.strength<.002)continue;const phase=quiet?0:Math.max(0,1-k.age/21),center=V(s.x,s.y+.024,s.z);for(const pulse of [false,true]){if(pulse&&phase===0)continue;const radius=pulse?.41+.43*(1-phase):.378,thickness=pulse?.042*phase:.025,color=C(1,.72,.16,(pulse?phase*.65:.82)*k.strength);let last=V(0,0,1);for(let j=1;j<=28;j++){const angle=j*PI/14,n=V(sin(angle),0,cos(angle));g.quad(add(center,last,radius),add(center,last,radius+thickness),add(center,n,radius+thickness),add(center,n,radius),color,color);last=n}}}
  return g
 }
}
