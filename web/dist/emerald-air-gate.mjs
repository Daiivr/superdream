// Direct translation of Superdream AirGate.c, AirGate.h, and AirGate.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// BPEE alone commits collision, orientation and input. This module reads it.
import * as T from './vendor/three/three.module.min.js';
export const AIR_GATE_MAP=0x010c;
export const AIR_MOUNTS=[
 [5.5,6.5,0,1],[8.5,14.5,0,2],[2.5,18.5,0,1],[1.5,5.5,1,1],
 [8.5,11.5,1,0],[5.5,22.5,1,0],[11.5,21.5,1,0],[5.5,2.5,2,2]
];
export const WHEELS=[[2,1,1,0],[1,1,1,0],[2,2,0,0]],radius=w=>w===1?1:2;
export function validAirGates(s){return Array.isArray(s)&&s.length===8&&s.every(x=>Number.isInteger(x.orientation)&&x.orientation>=0&&x.orientation<=3&&Number.isInteger(x.remaining)&&Math.abs(x.remaining)<=16)}
export function readAirGates(r,id){
 if(id!==AIR_GATE_MAP||r.word(0x080000ac)!==0x45455042||r.byte(0x080000bc)!==0||r.word(0x030022c4)!==0x08085e5d)return null;
 const save=r.word(0x03005d8c);if(save&3||save<0x02000000||save>0x02040000-(0x139c+8)||r.half(save+4)!==AIR_GATE_MAP||r.half(save+0x32)!==100||r.word(0x02037318)!==0x0842ae44||r.word(0x0203731c)!==0x08530d80)return null;
 const rotors=Array.from({length:8},(_,i)=>({orientation:r.byte(save+0x139c+i),remaining:0}));if(!validAirGates(rotors))return null;
 for(let s=0x02020630;s<0x02020630+64*68;s+=68){
  if(r.word(s+28)!==0x080fbae5||!(r.byte(s+62)&1)||r.word(s+16)!==0x08591f78||!(r.byte(s+1)&1))continue;
  const index=r.half(s+46);if(index>=8)continue;const state=0x03000b70+12*((r.half(s+2)>>9)&31),anim=r.byte(state);if(anim<4||anim>=20)continue;
  const source=anim&3,direction=anim&4?-1:1;if(((source+direction+4)&3)!==rotors[index].orientation)continue;
  const command=r.byte(state+1),delay=r.byte(state+2);if(command>1||delay>=(anim<12?16:8))continue;
  const left=command?delay*(anim<12?1:2):16,angle=(direction*left*4-rotors[index].orientation*64)&255;
  if(r.byte(state+9)===angle)rotors[index].remaining=direction*left;
 }
 return rotors;
}
export function airGateLean(rotors){const r=rotors?.find(x=>x.remaining!==0);if(!r)return 0;const t=1-Math.abs(r.remaining)/16;return .105*Math.sin(Math.PI*t)*(1.35-t)}
export function atAirOpening(rotors){return validAirGates(rotors)&&rotors.every((r,i)=>r.orientation===AIR_MOUNTS[i][3]&&r.remaining===0)}
export class AirGateCamera{
 constructor(){this.reset()}
 reset(){this.zoom=1;this.pan=[0,0]}
 gesture(drag,scale){if(!(scale>0)||!Number.isFinite(scale)||!drag?.every(Number.isFinite))return;this.zoom=Math.max(.72,Math.min(1.4,this.zoom*scale));this.pan=this.pan.map((p,i)=>Math.max(-.19,Math.min(.19,p-drag[i])))}
 shot(hero,aspect){if(!(aspect>0)||!Number.isFinite(aspect))return null;let total=0,ax=0,az=0;
  for(const [x,z,w] of AIR_MOUNTS){const dx=x-hero[0],dz=z-hero[1],reach=radius(w)+2.5,t=Math.max(0,1-(dx*dx+dz*dz)/(reach*reach)),weight=t*t;ax+=dx*weight;az+=dz*weight;total+=weight}
  const near=Math.min(1,total),pitch=.96+.17*near,sine=Math.sin(pitch),cosine=Math.cos(pitch),halfHeight=Math.max(4.12,2.78/aspect)*(1+.065*near)/this.zoom,r=11.9,
   focus=[hero[0]+ax/(1.4+total)+this.pan[0]*aspect*2*halfHeight,.66,hero[1]+az/(1.4+total)-.54+.29*near+this.pan[1]/sine*2*halfHeight],
   eye=[focus[0],focus[1]+r*sine,focus[2]+r*cosine],f=r/halfHeight;
  return {focus,eye,projection:new T.Matrix4().set(f/aspect,0,0,0,0,f,0,0,0,0,-1.004,-.2,0,0,-1,0)}
 }
}
const turn=(a,p=[0,0])=>{const c=Math.cos(a),s=Math.sin(a);return new T.Matrix4().set(c,0,-s,p[0],0,1,0,0,s,0,c,p[1],0,0,0,1)};
export const AIR_AXLE=.206,AIR_THROW=.059,airRodLength=span=>span-.47;
export function airGateJoints(wheel,rotor){
 const steps=16*rotor.orientation-rotor.remaining,angle=steps*Math.PI/32,spin=turn(angle),phase=(steps%16)*Math.PI/8,pin=[Math.cos(phase)*AIR_THROW,Math.sin(phase)*AIR_THROW],crank=[AIR_AXLE+pin[0],pin[1]],out=[new T.Matrix4(),spin];
 for(let i=0;i<4;i++)if(WHEELS[wheel][i]>0){const arm=spin.clone().multiply(turn((i-1)*Math.PI/2)),rod=airRodLength(WHEELS[wheel][i]),dx=Math.sqrt(rod*rod-pin[1]*pin[1]);out.push(arm,arm.clone().multiply(turn(phase,[AIR_AXLE,0])),arm.clone().multiply(turn(Math.atan2(-pin[1],dx),crank)),arm.clone().multiply(turn(0,[crank[0]+dx,0])))}
 return out;
}
const ink=0x142339,petrol=0x12485b,jade=0x188685,sea=0x3cc7bc,mint=0xb1efd2,pearl=0xfff5ce,gold=0xffcf65,brass=0xd18a40,bronze=0x965334,honey=0xeba957,coral=0xff7553,red=0xcc4045;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=V(0,1,0),scale=(v,s)=>v.clone().multiplyScalar(s),add=(a,b,s=1)=>a.clone().addScaledVector(b,s),channel=(color,b)=>{const v=((color>>b)&255)/255,linear=v<=.04045?v/12.92:((v+.055)/1.055)**2.4;return (Math.round(160*Math.sqrt(linear))/160)**2};
class Builder{
 constructor(wheel){this.pos=[];this.norm=[];this.rgb=[];this.boneIDs=[];this.ix=[];this.bone=0;this.pedestal();this.bone=1;this.drum();for(const span of WHEELS[wheel])if(span>0){this.bone++;this.vane(span);this.linkage(span)}}
 vertex(p,n,color){this.pos.push(...p.toArray().map(x=>Math.round(x*768)/768));const q=V(...n.toArray().map(x=>Math.round(128+127*x)-128)).normalize();this.norm.push(...q.toArray());this.rgb.push(channel(color,16),channel(color,8),channel(color,0));this.boneIDs.push(this.bone)}
 face(p,color){const n=p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize(),start=this.pos.length/3;for(const v of p)this.vertex(v,n,color);for(let i=2;i<p.length;i++)this.ix.push(start,start+i-1,start+i)}
 lathe(x,z,count,rings){const circle=Array.from({length:count},(_,i)=>V(Math.cos(i*2*Math.PI/count),0,Math.sin(i*2*Math.PI/count))),origin=V(x,0,z),[bottom,lo,color]=rings[0];this.face(circle.map(d=>add(add(origin,d,bottom),up,lo)),color);
  for(let j=1;j<rings.length;j++){const [r,y]=rings[j-1],[s,h,pigment]=rings[j],start=this.pos.length/3;
   for(let i=0;i<count;i++){const ray=circle[i],normal=add(scale(ray,h-y),up,r-s).normalize();this.vertex(add(add(origin,ray,r),up,y),normal,pigment);this.vertex(add(add(origin,ray,s),up,h),normal,pigment);const a=start+2*i,b=start+2*((i+1)%count);this.ix.push(a,a+1,b+1,b+1,b,a)}}
  const [top,hi,cap]=rings.at(-1);this.face(circle.slice().reverse().map(d=>add(add(origin,d,top),up,hi)),cap)}
 rail(from,to,low,high,half,bevel,side,upper){const b=Math.min(bevel,half*.8,(high-low)*.4),section=x=>[V(x,low+b,-half),V(x,low,-half+b),V(x,low,half-b),V(x,low+b,half),V(x,high-b,half),V(x,high,half-b),V(x,high,-half+b),V(x,high-b,-half)],a=section(from),e=section(to);this.face(a,side);this.face(e.slice().reverse(),side);for(let i=0;i<8;i++){const j=(i+1)%8;this.face([a[i],e[i],e[j],a[j]],i>=4&&i<=6?upper:side)}}
 pedestal(){this.lathe(0,0,32,[[.321,-.023,ink],[.321,.033,petrol],[.3,.053,brass],[.283,.056,gold],[.231,.058,petrol],[.208,.065,ink],[.195,.105,bronze],[.195,.139,brass],[.184,.15,gold],[.135,.15,ink],[.135,.296,petrol]]);for(let i=0;i<8;i++){const a=i*Math.PI/4;this.lathe(.258*Math.cos(a),.258*Math.sin(a),6,[[.022,.054,ink],[.022,.067,brass],[.014,.075,pearl]])}}
 drum(){this.lathe(0,0,32,[[.155,.18,ink],[.18,.203,brass],[.18,.236,gold],[.169,.245,ink],[.169,.576,petrol],[.192,.602,bronze],[.192,.645,brass],[.224,.668,gold],[.224,.74,petrol],[.236,.752,ink],[.236,.777,brass],[.224,.79,gold],[.166,.79,petrol],[.127,.795,ink]]);for(let i=0;i<12;i++){const a=i*Math.PI/6,d=V(Math.cos(a),0,Math.sin(a)),t=V(-d.z,0,d.x),p=scale(d,.174);this.face([add(add(p,t,-.019),up,.279),add(add(p,t,.019),up,.279),add(p,up,.538)].reverse(),i%3===0?brass:jade)}
  this.lathe(0,0,20,[[.122,.79,ink],[.125,.838,bronze],[.124,.871,brass],[.11,.888,gold],[.094,.888,pearl],[.088,.896,petrol],[.076,.918,jade],[.052,.934,sea],[.023,.94,mint]]);this.face([V(-.034,.939,.013),V(.034,.939,.013),V(0,.951,-.087)],pearl)}
 vane(span){const end=span-.1;this.rail(.132,end,.268,.346,.043,.011,bronze,brass);this.rail(.13,end,.581,.746,.103,.023,ink,petrol);this.rail(.177,end,.621,.716,.106,.012,jade,sea);this.rail(.226,end,.745,.766,.091,.008,bronze,gold);this.rail(.226,end,.765,.773,.068,.003,petrol,ink);
  const n=span*3,pitch=(end-.174)/n;for(let j=0;j<n;j++){const a=.17+pitch*j,b=a+pitch;for(const sign of [-1,1]){const z=sign*.054,p=V(a,.599,z),q=V(b+.015,.599,z),r=V(b-.048,.41,z),tip=V(a-.007,.329,z),ridge=V(a+.018,.49,z*1.36),edge=V(a-.035,.424,z),panel=(points,t)=>this.face(sign<0?points:points.reverse(),t);panel([p,q,ridge],j%2===0?jade:petrol);panel([q,r,ridge],j%2===0?sea:jade);panel([ridge,r,tip],mint);panel([ridge,tip,edge],pearl);panel([edge,p,ridge],petrol);const h=sign*.109;panel([V(a+.032,.702,h),V(a+.104,.702,h),V(a+.048,.636,h)],gold)}}
  this.lathe(end,0,16,[[.057,.247,ink],[.078,.268,brass],[.078,.349,honey],[.062,.365,bronze],[.062,.566,petrol],[.087,.582,gold],[.1,.602,bronze],[.1,.747,brass],[.093,.781,gold],[.079,.792,pearl],[.071,.794,ink],[.055,.819,red],[.034,.832,coral]]);const bearing=AIR_AXLE+AIR_THROW+airRodLength(span);this.rail(bearing-.15,bearing+.088,.771,.784,.061,.006,petrol,jade)}
 linkage(span){const reach=airRodLength(span);this.bone++;this.lathe(0,0,16,[[.076,.775,ink],[.08,.8,bronze],[.074,.817,honey],[.06,.818,petrol]]);this.lathe(AIR_THROW,0,10,[[.024,.81,bronze],[.024,.85,brass]]);this.bone++;this.rail(0,reach,.828,.859,.031,.009,bronze,gold);this.rail(.052,reach-.052,.857,.864,.015,.002,bronze,pearl);for(const x of [0,reach])this.lathe(x,0,12,[[.038,.827,bronze],[.047,.852,brass],[.04,.868,gold],[.026,.871,ink],[.017,.881,mint]]);this.bone++;this.rail(-.044,.05,.785,.826,.076,.009,red,coral);this.lathe(0,0,10,[[.026,.821,brass],[.026,.842,gold]])}
}
export function airGateMesh(wheel){const b=new Builder(wheel),position=Float32Array.from(b.pos),normal=Float32Array.from(b.norm),g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(position.slice(),3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(normal.slice(),3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',new T.BufferAttribute(Float32Array.from(b.rgb),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(position.length/3*2),2));g.setAttribute('tree',new T.BufferAttribute(new Float32Array(position.length/3),1));g.setIndex(new T.BufferAttribute(Uint32Array.from(b.ix),1));g.boundingSphere=new T.Sphere(V(0,.48,0),radius(wheel)+.6);g.userData.airSource={position,normal,bones:Uint8Array.from(b.boneIDs),wheel};return g}
export function updateAirGateMesh(g,rotor){const src=g.userData.airSource,steps=16*rotor.orientation-rotor.remaining;if(g.userData.steps===steps)return false;g.userData.steps=steps;const joints=airGateJoints(src.wheel,rotor),p=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<src.bones.length;i++){const e=joints[src.bones[i]].elements,j=i*3,x=src.position[j],y=src.position[j+1],z=src.position[j+2],nx=src.normal[j],ny=src.normal[j+1],nz=src.normal[j+2];p[j]=e[0]*x+e[4]*y+e[8]*z+e[12];p[j+1]=e[1]*x+e[5]*y+e[9]*z+e[13];p[j+2]=e[2]*x+e[6]*y+e[10]*z+e[14];n[j]=e[0]*nx+e[4]*ny+e[8]*nz;n[j+1]=e[1]*nx+e[5]*ny+e[9]*nz;n[j+2]=e[2]*nx+e[6]*ny+e[10]*nz}g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;return true}
