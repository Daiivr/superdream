// Superdream Waterfall.c, Waterfall.h and Waterfall.swift — ambient scenery.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Cartridge owns traversable water and HM actions. No surf, climbing or task
// state is fabricated; this port reads exact spans and translates the curtain.
import * as T from './vendor/three/three.module.min.js';
import {InkGeometry} from './emerald-rescue-ink.mjs';
const probes={7424:[10,11],8704:[18,26],2048:[20,62],24:[11,12,21,26],11544:[8,12,26,10],3354:[22,17],3610:[44,65]},zero=()=>[0,0,0,0];
export function readWaterfallSpans(r,id,layout,w,h){
 const p=probes[id];if(!p||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb||r.word(0x030022c4)!==0x08085e5d||r.word(0x080000ac)!==0x45455042||r.byte(0x080000bc)||r.word(0x03005dc0)!==w+15||r.word(0x03005dc4)!==h+14||r.word(0x03005dc8)!==0x02032318)return null;
 const traits=[];for(let i=0;i<2;i++){const set=r.word(layout+16+i*4);if(set<0x08000000||set>0x08ffffec)return null;const t=r.word(set+16);if(t<0x08000000||t>0x08fffc00)return null;traits.push(t)}
 const behavior=(x,z)=>{if(x<0||z<0||x>=w||z>=h)return -1;const cell=r.half(0x02032318+2*((z+7)*(w+15)+x+7));if((cell&0xfc00)!==0x1000)return -1;const k=cell&1023;return r.byte(traits[k>>>9]+2*(k&511))};
 const span=(x,z)=>{if(behavior(x,z)!==0x13)return zero();let a=x,b=x,top=z-1,bottom=z+1;while(behavior(x,top)===0x13)top--;while(behavior(x,bottom)===0x13)bottom++;while(behavior(a-1,z)===0x13)a--;while(behavior(b+1,z)===0x13)b++;if(bottom-top>9||b-a>=20)return zero();for(let i=a;i<=b;i++){if(behavior(i,top)!==0x15||behavior(i,bottom)!==0x15)return zero();for(let k=top+1;k<bottom;k++)if(behavior(i,k)!==0x13)return zero()}return [(a+b)*.5,(b-a+1)*.5,top,bottom]};
 const first=span(p[0],p[1]),second=p.length===4?span(p[2],p[3]):zero();return first[1]||second[1]?[first,second]:null
}
const {sin,cos,min,max,abs,floor,PI}=Math;
export function waterfallEase(x){return x<=0?0:x>=1?1:x*x*(3-2*x)}
export function waterfallHeight(x,z,b){const [mid,radius,top,bottom]=b;if(radius<=0||z>=bottom||z<=top-8)return 0;const side=abs(x-mid)-radius;if(side>=7)return 0;const width=1-waterfallEase((side-.8)/6.2),basin=waterfallEase((z-top+8)/5.5),run=bottom-top,t=(z-top)/run,fall=waterfallEase((t-.07)/.84),sill=waterfallEase((t+.1)*5)*(1-waterfallEase((t-.1)*6));return width*basin*((1.03+.273*run)*(1-fall)+.097*sill)}
export const waterfallLevel=(s,x,z)=>(s?.falls||[]).reduce((sum,b)=>sum+waterfallHeight(x,z,b),0);
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=(x,y,z,w)=>[x,y,z,w],add=(a,b,k=1)=>a.clone().addScaledVector(b,k),scale=(a,k)=>a.clone().multiplyScalar(k),cycle=q=>q-floor(q);
export function waterfallCurtain(s,quiet=false){
 const g=new InkGeometry();if(!s?.falls||quiet)return g;const clock=s.frame,water=(x,z,h)=>V(x,waterfallLevel(s,x,z)+h,z),hero=s.player;
 const mist=(p,r,a,age)=>{const dx=V(r,0,0),dy=scale(V(0,.68,-.66),r),f=(x,y)=>g.vertex(add(add(p,dx,x),dy,y),C(.64,.92,1,a),[x,y,11,age]),q=f(-1,-1),b=f(1,-1),c=f(1,1),d=f(-1,1);g.vertices.push(q,b,c,q,c,d)};
 const drop=(p,vel,size,opacity)=>{const u=add(vel,V(.0001,.0001,0)).normalize(),w=scale(u.clone().cross(V(0,.69,.72)),size),tip=scale(u,size*(1.16+min(1.8,vel.length()*17)));g.quad(add(p,w,-1),add(p,tip),add(p,w),add(p,tip,-1),C(1,1,.94,opacity),C(.31,.82,1,opacity*.64))};
 for(const b of s.falls){const [mid,radius,top,bottom]=b;if(radius<=0||abs(hero.px-mid)>=radius+16||hero.pz<=top-16||hero.pz>=bottom+21)continue;const span=bottom-top;
  for(let i=0;i<floor(radius*14);i++){
   const seed=i*2.39996+mid,x=mid-radius+(i+.5)/7,u=cycle(clock/(42+4*span+5*cos(seed))+seed),width=(.033+.019*cos(seed*3.4))*sin(PI*u),edge=waterfallEase((abs(x-mid)-radius+.63)/.6),alpha=(.46+.19*sin(seed))*sin(PI*u);let left=V(),right=V();
   for(let j=0;j<=5;j++){const f=j/5,a=max(0,u-(1-f)*(.087+.043*sin(seed))),r=a*(.39+.61*a),z=top+.28+r*(span-.51),drift=sin(4.2*r+seed)*.079+.026*sin(13*r+seed),roll=.142+.029*cos(17*r+seed)+.68*edge*sin(PI*r),p=water(x+drift,z,roll),w=V(width*sin(PI*f),.006,0);if(j>0)g.quad(left,add(p,w,-1),add(p,w),right,C(.28,.83,1,alpha*.52),C(.94,1,1,alpha));left=add(p,w,-1);right=add(p,w)}
   const age=cycle(clock/(29+7*cos(seed))+seed*.69),qx=x+.16*sin(seed)*age,qz=bottom-.5+age*(.61+.32*cos(seed)),h=.126+.5*age+.17*sin(seed+3*age);if(i%2===0)mist(water(qx,qz,h),.28+.56*age,.31*sin(PI*age),seed+age);
   const k=cycle(clock/(16+4*sin(3*seed))+seed*2.15),arc=1.63+.63*sin(seed);drop(water(x+k*.2*sin(seed),bottom-.56+k*.69,.121+arc*k*(1-k)),V(.017*sin(seed),(1-2*k)*arc*.059,.042),.039+.016*cos(seed),sin(PI*k));
   const w=cycle(clock/(28+5*cos(seed))+seed),r=.14+.45*w,sweep=seed+1.16*w,rootz=bottom-.37+.53*w;
   for(let j=0;j<4;j++){const a=sweep+j*.31,ex=x+cos(a)*r,ez=rootz+sin(a)*.63*r;if(abs(ex-mid)>radius-.07)continue;const q=water(ex,ez,.121+.067*(1-w)),along=scale(V(-sin(a),.013,cos(a)*.63),r*.15),across=scale(V(cos(a),.49,sin(a)),.031+.018*sin(a+seed)),fade=sin(w*PI)*(j===0||j===3?.42:.85);g.quad(add(q,along,-1),add(q,across),add(q,along),add(q,across,-1),C(.94,1,1,fade),C(.34,.93,1,.26*fade))}
  }
 }
 return g
}
// Native Waterfall.h GLSL translation. The same fold is applied in shadow
// and visible passes, with inverse-transpose gradient normals.
export const FALL_HEIGHT_GLSL=`
float fallEase(float x){return clamp(x,0.,1.)*clamp(x,0.,1.)*(3.-2.*clamp(x,0.,1.));}
float fallHeight(vec2 p,vec4 b){float x=p.x,z=p.y,mid=b.x,radius=b.y,top=b.z,bottom=b.w;if(radius<=0.||z>=bottom||z<=top-8.)return 0.;float side=abs(x-mid)-radius;if(side>=7.)return 0.;float width=1.-fallEase((side-.8)/6.2),basin=fallEase((z-top+8.)/5.5),run=bottom-top,t=(z-top)/run,fall=fallEase((t-.07)/.84),sill=fallEase((t+.1)*5.)*(1.-fallEase((t-.1)*6.));return width*basin*((1.03+.273*run)*(1.-fall)+.097*sill);}
`;
export const FALL_LIGHT_GLSL=`
vec3 fallLight(vec3 c,vec3 p,vec3 n,vec4 bank,vec4 flow,bool actor,float sun){
 float x=p.x-bank.x,z=p.z-bank.z,span=bank.w-bank.z,side=bank.y-abs(x);if(bank.y<=0.||side< -2.8||z< -1.2||z>span+1.7)return c;
 float y=p.y-fallHeight(p.xz,bank),t=clamp(z/span,0.,1.),toe=z-span+.33,splash=exp2(-2.4*toe*toe),envelope=smoothstep(-2.8,0.,side)*smoothstep(-1.2,.1,z)*(1.-smoothstep(span,span+1.7,z)),time=flow.z;vec3 ice=vec3(.66,.963,1.);
 if(actor){float rim=clamp(.58-dot(n,vec3(0,.66,.72)),0.,1.);return c+ice*envelope*(.036+.19*splash+.12*flow.w)*rim*clamp(1.28-y,0.,1.);}
 float sheet=smoothstep(-.08,.16,side)*(1.-smoothstep(.15,.38,abs(y))),seam=sin(12.*x+4.6*z)+.52*cos(21.*x-9.*z+2.*time),stone=envelope*(1.-sheet)*(1.-smoothstep(.37,1.86,y)),damp=stone*(1.-smoothstep(.15,.92,y)),layer=9.*p.y+1.67*sin(x*2.4+.62*z)+.42*sin(8.*z+x),crack=smoothstep(.76,.97,cos(layer)),wet=exp2(-14.*abs(cos(layer+.65)-.98));
 c*=1.-stone*(.09+.24*crack)-damp*vec3(.34,.18,.071);c+=stone*(.076+.17*wet)*vec3(.29,.65,.78);c+=damp*ice*(.045+.34*exp2(-96.*abs(y-.12-.044*seam)));if(sheet<=0.)return c;
 float s=sqrt(max(.01,.22+z))-.95*time,u=x*(1.04-.08*t)+.038*sin(2.8*z+x*5.3-2.*time),flutes=sin(12.4*u+sin(5.7*u)+.48*cos(4.*s))+.55*cos(31.*u-3.*s),threadLine=exp2(-19.*flutes*flutes),crest=exp2(-9.4*(z-.43)*(z-.43)),wave=sin(13.*s+9.*u)+.58*cos(25.*s-17.*u)+.32*seam,lace=smoothstep(.51,1.54,wave)*(.19+.8*threadLine);
 vec2 d=p.xz-flow.xy;float bow=flow.w*exp2(-19.*dot(d,d)),wake=flow.w*exp2(-8.*d.y*d.y-52.*(abs(d.x)-.52)*(abs(d.x)-.52)),jet=1.-smoothstep(-.61,.21,toe),fizz=cos(19.*u+6.*toe+sin(time*3.+toe*8.))+sin(13.*toe-6.*time+2.7*cos(5.*x-time)),boil=smoothstep(.62,1.16,fizz)*exp2(-3.3*toe*toe),foam=clamp(jet*(.37*threadLine+lace)+.49*crest+splash*(.4+.18*wave)+.43*boil+.52*wake,0.,1.);
 vec3 water=c*(.91+jet*(.095*flutes-.12))+jet*vec3(.01,.103,.164);water=mix(water,ice,foam*.78)*(.82+.18*sun);water+=vec3(.6,.91,.94)*lace*crest;return mix(c,water*(1.-.41*bow),sheet*envelope);
}
`;
