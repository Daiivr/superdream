// Wind.swift, Wind.h and Wind.metal: native toroidal 160x160 wind
// map, three RGBA16F layers, spring integration and cached cloud lattice.
// Copyright 2026 Anshu Chimala/contributors; PolyForm Noncommercial 1.0.0.
import * as T from './vendor/three/three.module.min.js';
export const WIND_CELLS=160,WIND_CELL=.25;
export function windLattice(i,j,k){let h=(Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(k,83492791))>>>0;h=Math.imul(h^(h>>>15),0x2c1b3c6d)>>>0;h=Math.imul(h^(h>>>12),0x297a2d39)>>>0;return ((h^(h>>>15))>>>8)/16777216}
const mix=(a,b,t)=>a+(b-a)*t,ss=t=>t*t*(3-2*t);
export function windNoise(x,y,k){const i=Math.floor(x),j=Math.floor(y),u=ss(x-i),v=ss(y-j);return mix(mix(windLattice(i,j,k),windLattice(i+1,j,k),u),mix(windLattice(i,j+1,k),windLattice(i+1,j+1,k),u),v)}
export class WindWindow{
 constructor(){this.anchor=[0,0];this.base=[0,0];this.before=[0,0];this.place=null;this.bodies=Array.from({length:4},()=>[1e6,1e6]);this.last=-1}
 step(time,id,player,bodies,quiet,cloud){
  let fresh=this.last<0||time<this.last||time-this.last>1;const moved=this.before.map((x,i)=>x-player[i]),length=Math.hypot(...moved);
  if(this.place!==null&&this.place!==id){if(length>3)this.anchor=this.anchor.map((x,i)=>x+Math.sign(moved[i])*Math.round(Math.abs(moved[i])));this.bodies=this.bodies.map(b=>b.map((x,i)=>x-moved[i]))}else if(length>6)fresh=true;
  this.place=id;this.before=player.slice();const dt=fresh?0:time-this.last,steps=fresh?0:Math.max(1,Math.min(6,Math.ceil(dt*120)));this.last=time;
  const old=this.base;this.base=player.map((p,i)=>Math.floor((p+this.anchor[i]-(i===1?4:0))/WIND_CELL)-WIND_CELLS/2);
  const next=Array.from({length:4},(_,i)=>{if(!bodies[i])return [1e6,1e6,0,0];const b=bodies[i],d=b.map((x,j)=>x-this.bodies[i][j]),v=dt>0&&Math.hypot(...d)<1?d.map(x=>x/dt):[0,0];return [...b.map((x,j)=>x+this.anchor[j]),...v]});
  this.bodies=Array.from({length:4},(_,i)=>bodies[i]?.slice()||[1e6,1e6]);
  return {now:[time,steps?Math.min(dt,.05)/steps:0,steps,quiet?1:0],base:[...this.base,...old],cell:[WIND_CELL,0,fresh?1:0,0],body:next,airAt:[...this.anchor,1/(WIND_CELL*WIND_CELLS),1],airSky:[time,quiet?1:0,cloud,0]};
 }
}
const latticeGLSL=`
const vec2 windWay=vec2(.885,-.465);
float windLattice(ivec2 p,int k){uint h=uint(p.x)*73856093u^uint(p.y)*19349663u^uint(k)*83492791u;h^=h>>15;h*=0x2c1b3c6du;h^=h>>12;h*=0x297a2d39u;h^=h>>15;return float(h>>8)/16777216.;}
float windNoise(vec2 p,int k){vec2 c=floor(p),u=p-c;u=u*u*(3.-2.*u);ivec2 i=ivec2(c);return mix(mix(windLattice(i,k),windLattice(i+ivec2(1,0),k),u.x),mix(windLattice(i+ivec2(0,1),k),windLattice(i+1,k),u.x),u.y);}
`;
export const windCloudGLSL=`
${latticeGLSL}
uniform vec4 airAt,airSky,cloudBase;uniform sampler2D cloudGrid;
float cloudValue(vec2 p,int k){vec2 c=floor(p),o=c-(k==61?cloudBase.xy:cloudBase.zw);if(any(lessThan(o,vec2(0)))||any(greaterThanEqual(o,vec2(32))))return windNoise(p,k);vec4 v=texelFetch(cloudGrid,ivec2(o)+ivec2(0,(k-61)*32),0);vec2 u=p-c;u=u*u*(3.-2.*u);return mix(mix(v.x,v.y,u.x),mix(v.z,v.w,u.x),u.y);}
float windCloud(vec2 w){if(airAt.w<=0.)return 1.;vec2 q=w+airAt.xy-windWay*airSky.x*.55;float n=.68*cloudValue(q*.115,61)+.32*cloudValue(q*.29,62);return 1.-airSky.z*smoothstep(.42,.70,n);}
`;
export const windSampleGLSL=`
${windCloudGLSL}
uniform sampler2D windLow,windCrown,windTrod;
struct Lean{vec2 low,late,crown;float trod,gust;};
Lean windAt(vec2 w){if(airAt.w<=0.)return Lean(vec2(0),vec2(0),vec2(0),0.,0.);vec2 uv=(w+airAt.xy)*airAt.z;vec4 a=texture(windLow,uv)*airAt.w,b=texture(windCrown,uv)*airAt.w,c=texture(windTrod,uv)*airAt.w;return Lean(a.xy,a.xy-.09*a.zw,b.xy,c.x,c.z);}
`;
const fragment=`
${latticeGLSL}
uniform sampler2D prevA,prevB,prevD;uniform vec4 now,cell,body[4];uniform ivec4 base;
layout(location=0)out vec4 resultA;layout(location=1)out vec4 resultB;layout(location=2)out vec4 resultD;
vec2 gust(vec2 p,float t){float U=3.6,c=p.x*windWay.y-p.y*windWay.x,a=dot(p,windWay)+3.4*(windNoise(vec2(c*.21,t*.05+3.),91)-.5),s=a-U*t,k=floor(s/18.),g=0.;for(int i=-1;i<2;i++){float j=k+float(i);int n=int(j);float w=mix(3.,6.,windLattice(ivec2(n,1),92)),q=s-(j+.5+.5*(windLattice(ivec2(n,2),92)-.5))*18.;float e=q/((q>0.?.30:.80)*w);e=exp(-e*e);g=max(g,e*(.50+.60*windLattice(ivec2(n,3),92))*mix(.35,1.,smoothstep(.25,.60,windNoise(vec2(c*.17+float(n)*7.3,float(n)*3.1),93))));}g*=.62+.70*windNoise(vec2((a-U*.94*t)*.62,c*1.05),94);float calm=.05+.22*windNoise(vec2((a-1.3*t)*.33,c*.45+t*.13),95),side=windNoise(vec2((a-2.2*t)*.5,c*.6+t*.21),96)-.5;return vec2(min(1.,g+calm),side*(.22+.75*g));}
void main(){int n=160;ivec2 id=ivec2(gl_FragCoord.xy),c=base.xy+(((id-base.xy)%n)+n)%n;vec2 p=(vec2(c)+.5)*cell.x,g=gust(p,now.x),force=(windWay*g.x+vec2(-windWay.y,windWay.x)*g.y)*(1.-.85*now.w);vec4 a=texelFetch(prevA,id,0),b=texelFetch(prevB,id,0),d=texelFetch(prevD,id,0);if(cell.z>0.||any(lessThan(c,base.zw))||any(greaterThanEqual(c,base.zw+n))){a=b=vec4(force,0,0);d=vec4(0);}float h=now.y,w=6.283185307*1.25,k=6.283185307*.42;
for(int i=0;i<6;i++){if(i>=int(now.z))break;a.zw+=((force-a.xy)*w*w-a.zw*2.*.33*w)*h;a.xy+=a.zw*h;b.zw+=((force-b.xy)*k*k-b.zw*2.*.24*k)*h;b.xy+=b.zw*h;d.y+=(-d.x*46.-d.y*4.4)*h;d.x+=d.y*h;for(int m=0;m<4;m++){vec2 v=p-body[m].xy;float r=length(v);if(r>=.55)continue;float near=1.-smoothstep(.16,.55,r),speed=length(body[m].zw);vec2 to=(v/max(.1,r)*.75+body[m].zw*.22)*mix(.5,1.,min(1.,speed*.4));a.xy+=(to-a.xy)*near*min(1.,h*22.);a.zw*=1.-near;d.x=max(d.x,near);d.y*=1.-near;}}
d.z=g.x;resultA=a;resultB=b;resultD=d;}
`;
export class WindField{
 constructor(renderer){
  this.renderer=renderer;this.window=new WindWindow();this.turn=0;this.centres=null;
  const zero=new T.DataTexture(new Float32Array(4),1,1,T.RGBAFormat,T.FloatType);zero.needsUpdate=true;this.zero=zero;
  this.cloudData=new Float32Array(32*64*4);this.cloudGrid=new T.DataTexture(this.cloudData,32,64,T.RGBAFormat,T.FloatType);this.cloudGrid.needsUpdate=true;
  this.uniforms={airAt:{value:new T.Vector4(0,0,0,0)},airSky:{value:new T.Vector4(0,1,0,0)},cloudBase:{value:new T.Vector4()},cloudGrid:{value:this.cloudGrid},windLow:{value:zero},windCrown:{value:zero},windTrod:{value:zero}};
  this.available=!!renderer.getContext().getExtension('EXT_color_buffer_float');if(!this.available)return;
  this.targets=Array.from({length:2},()=>new T.WebGLRenderTarget(160,160,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,depthBuffer:false,stencilBuffer:false,count:3}));
  this.input={prevA:{value:zero},prevB:{value:zero},prevD:{value:zero},now:{value:new T.Vector4()},cell:{value:new T.Vector4()},base:{value:new T.Vector4()},body:{value:Array.from({length:4},()=>new T.Vector4())}};
  this.material=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:'precision highp float;in vec3 position;void main(){gl_Position=vec4(position,1.);}',fragmentShader:'precision highp float;precision highp int;\n'+fragment,uniforms:this.input,depthTest:false,depthWrite:false,blending:T.NoBlending});this.scene=new T.Scene();this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.material);this.quad.frustumCulled=false;this.scene.add(this.quad);this.camera=new T.Camera()
 }
 cloud(player){const u=this.uniforms,t=u.airSky.value.x,q=[player[0]+u.airAt.value.x-.885*t*.55,player[1]+u.airAt.value.y+.465*t*.55],centres=[Math.trunc(q[0]*.115),Math.trunc(q[1]*.115),Math.trunc(q[0]*.29),Math.trunc(q[1]*.29)];if(this.centres&&centres.every((x,i)=>Math.abs(x-this.centres[i])<=8))return;this.centres=centres;const b=centres.map(x=>x-16);u.cloudBase.value.set(...b);for(let k=0;k<2;k++)for(let y=0;y<32;y++)for(let x=0;x<32;x++){let i=b[k*2]+x,j=b[k*2+1]+y;this.cloudData.set([windLattice(i,j,61+k),windLattice(i+1,j,61+k),windLattice(i,j+1,61+k),windLattice(i+1,j+1,61+k)],((k*32+y)*32+x)*4)}this.cloudGrid.needsUpdate=true}
 step(time,id,player,bodies,quiet=false,cloud=.46){if(!this.available){this.uniforms.airSky.value.set(time,1,0,0);return false}if(this.window.last===time&&this.window.place===id&&this.window.before.every((x,i)=>x===player[i])&&this.uniforms.airSky.value.y===(quiet?1:0))return false;
  const u=this.window.step(time,id,player,bodies,quiet,cloud),i=this.input;for(const k of ['now','base','cell'])i[k].value.set(...u[k]);u.body.forEach((x,j)=>i.body.value[j].set(...x));this.uniforms.airAt.value.set(...u.airAt);this.uniforms.airSky.value.set(...u.airSky);this.cloud(player);
  const was=this.targets[this.turn],dest=this.targets[1-this.turn];i.prevA.value=was.textures[0];i.prevB.value=was.textures[1];i.prevD.value=was.textures[2];const renderer=this.renderer,old=renderer.getRenderTarget();renderer.setRenderTarget(dest);renderer.render(this.scene,this.camera);renderer.setRenderTarget(old);this.turn=1-this.turn;['windLow','windCrown','windTrod'].forEach((k,j)=>this.uniforms[k].value=dest.textures[j]);return true
 }
 indoor(){this.uniforms.airAt.value.w=0;this.uniforms.airSky.value.set(0,1,0,0);this.window.last=-1}
 dispose(){this.zero.dispose();this.cloudGrid.dispose();this.targets?.forEach(t=>t.dispose());this.quad?.geometry.dispose();this.material?.dispose()}
}
