// Direct GLSL translation of the plant vertex/paint paths and per-plant LOD
// from Grove.metal, Grove.swift and GroveLook.h. Uses real native plant packets.
// Copyright 2026 Anshu Chimala/contributors; PolyForm Noncommercial 1.0.0.
// Wind.texel spring motion and cloud lattice shared with native field lighting.
// Animated motes and Horizon remain separate passes.
import * as T from './vendor/three/three.module.min.js';
import {windSampleGLSL} from './emerald-wind.mjs';
import {GROVE_LOOK as L} from './emerald-grove-look.mjs';
import {grassDraw,crownDraw,crownDetail,groveBudget} from './emerald-grove.mjs';
const f=n=>Number.isInteger(n)?n.toFixed(1):String(n),v3=a=>'vec3('+a.map(f).join(',')+')',palette=a=>Array.isArray(a[0])?a.map(v3).join(','):v3(a);
const common=`
${windSampleGLSL}
uniform float horizonVeil,screenHeight;uniform vec2 hero,offset;uniform vec3 viewEye;uniform float detailShare,time;uniform mat4 sunMatrix;uniform sampler2DShadow shadow;
const vec3 key=vec3(.8300,.5124,.2203);
bool veiled(vec2 pixel){if(horizonVeil==0.)return false;float grain=fract(52.9829189*fract(dot(floor(vec2(pixel.x,screenHeight-pixel.y)),vec2(.06711056,.00583715))));return (grain<abs(horizonVeil))==(horizonVeil>0.);}
float sat(float a){return clamp(a,0.,1.);}
float noiseValue(vec2 p){vec2 i=floor(p),u=p-i;u=u*u*(3.-2.*u);vec4 h=fract(sin(vec4(dot(i,vec2(12.7,31.1)),dot(i+vec2(1,0),vec2(12.7,31.1)),dot(i+vec2(0,1),vec2(12.7,31.1)),dot(i+1.,vec2(12.7,31.1))))*4375.5);return mix(mix(h.x,h.y,u.x),mix(h.z,h.w,u.x),u.y);}
float rimNoise(vec2 p){vec2 i=floor(p),u=p-i;u=u*u*(3.-2.*u);vec4 h=fract(sin(vec4(0,1,57,58)+i.x+57.*i.y)*43758.55);return mix(mix(h.x,h.y,u.x),mix(h.z,h.w,u.x),u.y);}
float crownLuck(vec3 c){return .16+.74*smoothstep(.15,.85,noiseValue(vec2(c.x,c.z-c.y*.62)*2.6));}
float crownOpen(vec3 c){float open=1.-smoothstep(5.,10.5,distance(viewEye,c)),reach=(viewEye.z-hero.y)/(viewEye.y-1.);open=max(open,1.-smoothstep(1.05,2.7,length(vec2(c.x-hero.x,c.z-hero.y-(c.y-1.)*reach))));return open*smoothstep(.3,.8,c.y);}
#ifndef CAST
float sunAt(vec3 p,float wide,float bias){vec3 q=(sunMatrix*vec4(p,1.)).xyz;vec2 st=q.xy*.5+.5;float z=q.z*.5+.5-bias;vec2 o=vec2(.00062,.00030)*wide,r=vec2(-o.y,o.x);return .2*(texture(shadow,vec3(st,z))+texture(shadow,vec3(st+o,z))+texture(shadow,vec3(st-o,z))+texture(shadow,vec3(st+r,z))+texture(shadow,vec3(st-r,z)));}
#endif
vec3 ramp(float t,vec3 a,vec3 b,vec3 c,vec3 d,vec3 e,vec3 g){float x=sat(t)*5.;vec3 o=mix(a,b,sat(x));o=mix(o,c,sat(x-1.));o=mix(o,d,sat(x-2.));o=mix(o,e,sat(x-3.));return mix(o,g,sat(x-4.));}
vec3 grassTone(float t){return ramp(t,${palette(L.LOOK_GRASS)});}
vec3 tallTone(float t){return ramp(t,${palette(L.LOOK_TALL)});}
vec3 climate(vec3 c,float k){return c*mix(${v3(L.LOOK_COOL[0])},${v3(L.LOOK_WARM[0])},smoothstep(.25,.75,k));}
vec3 shaded(vec3 c,float s,float under,float foot){float k=max(under*(1.-s)*.85,foot*mix(1.,.80,s));return c*mix(vec3(1),vec3(.42,.56,.70),k);}
float broad(float L,float s){return ${f(L.LOOK_BROAD0)}+${f(L.LOOK_BROAD1)}*L+s*(${f(L.LOOK_BROAD2)}+${f(L.LOOK_BROAD3)}*L);}
float keep(float q){return detailShare*mix(mix(1.,.55,smoothstep(13.,24.,q)),.24,smoothstep(24.,38.,q));}
float groveFlecks(vec2 w,vec2 lean){vec2 q=w*3.6+lean*2.6+.25*vec2(noiseValue(w*.6+time*.35),noiseValue(w*.6-time*.31));return smoothstep(.56,.80,.62*noiseValue(q)+.38*noiseValue(q*1.9+4.))*smoothstep(.30,.62,noiseValue(w*.8+20.));}
float crownKeep(float q){return clamp(detailShare*mix(mix(mix(1.,.62,smoothstep(8.,15.,q)),.20,smoothstep(16.,27.,q)),.07,smoothstep(27.,42.,q)),.03,1.);}
`;
const grassVertex=`
${common}
attribute vec4 bladeA,bladeB,bladeC,tuftAt,form,tone,more;attribute vec2 hang;varying vec3 ink;
vec3 tuftPoint(vec4 a,vec4 b,vec4 c,vec4 g,Lean w, out vec3 dome,out float rel){
 float t=a.z,H=g.w*b.x,R=form.x,cy=cos(form.y),sy=sin(form.y);vec2 root=vec2(a.x*cy-a.y*sy,a.x*sy+a.y*cy),outward=vec2(c.x*cy-c.y*sy,c.x*sy+c.y*cy);
 float id=b.w*37.+tone.w*91.;
 float reach=smoothstep(.12,.62,g.w),give=mix(.55,1.25,reach),blow=length(w.low);
 vec2 lean=vec2(.80,-.42)*form.w*.80+mix(w.low,w.late,reach)*give*(.78+.44*fract(id*3.7))+(1.-.85*airSky.y)*t*(.05+.34*blow)*vec2(noiseValue(vec2(id,time*3.1))-.5,noiseValue(vec2(id+40.,time*2.7))-.5);
 vec2 go=outward*b.z+lean;float bend=t*t;
 vec3 p=vec3(g.x+root.x*R+go.x*H*bend,g.y+H*(t-.22*bend*dot(go,go)),g.z+root.y*R+go.y*H*bend);
 p.xz+=hang*H*(.55*t+.10*bend);p.y-=length(hang)*H*(.95*bend-.10*t);
 vec2 u=p.xz-hero;float r=length(u),near=1.-smoothstep(.16,.62,r),up=p.y-g.y;
 p.xz+=u/max(r,.08)*near*min(.34,up*.95);p.y=g.y+up*(1.-.62*near);dome=normalize(vec3(root.x*1.3+outward.x*.30,.55,root.y*1.3+outward.y*.30));rel=sat(t*b.x);return p;
}
void main(){
 vec4 a=bladeA,b=bladeB,c=bladeC,g=tuftAt;g.xz+=offset;vec3 dome;float rel;Lean lean=windAt(g.xz);
 #ifdef CAST
 vec3 p=tuftPoint(a,b,c,g,lean,dome,rel);float w=b.y*form.x*(1.-smoothstep(.45,1.,a.z))*2.6;p+=normalize(cross(key,vec3(0,1,0)))*a.w*w;gl_Position=sunMatrix*vec4(p,1.);ink=vec3(0.);return;
 #else
 float low=g.w<.105?.62:1.,full=keep(distance(viewEye,g.xyz))*low,stay=full>.995?1.:sat((full-c.w)*7.);if(stay==0.){gl_Position=vec4(2,2,2,1);ink=vec3(0);return;}
 b.x*=mix(.3,1.,stay);b.y*=stay*pow(full/low,-.5);
 vec3 p=tuftPoint(a,b,c,g,lean,dome,rel);vec4 next=a;next.z=min(1.,a.z+.12);if(a.z>.88)next.z=a.z-.12;
 vec3 d;float r2;vec3 q=tuftPoint(next,b,c,g,lean,d,r2),along=normalize(a.z>.88?p-q:q-p),side=normalize(cross(along,normalize(viewEye-p)));
 float T0=a.z,w=b.y*form.x*mix(.70,1.,smoothstep(0.,.35,T0))*mix(.36,1.,smoothstep(.10,.42,g.w))*(1.-smoothstep(.45,1.,T0));vec3 at=p+side*a.w*w;
 gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
 float A=${f(L.LOOK_ACCENT)},tall=form.z,over=sunAt(vec3(p.x,g.y+g.w*1.25+.16,p.z),3.,.0012),own=sunAt(p+key*(.05+.14*rel),2.4,.0012),s=over*mix(1.,own,.55*A),L0=sat(tone.z+dot(more.xy,clamp(p.xz-g.xz,-.4,.4))),face=smoothstep(-.20,.85,dot(dome,key)),up=smoothstep(0.,.75,rel),body=smoothstep(.05,.32,g.w),t=broad(L0,s);
 over=max(over,.8*(more.w>0.?more.w*groveFlecks(g.xz,lean.crown):0.));s=over*mix(1.,own,.55*A)*windCloud(g.xz);t=broad(L0,s);
 t+=A*((.40*(up-.62))*mix(.45,1.,body)+.26*(face-.5)*s+.26*tone.x+.12*tone.w);
 t+=A*.42*s*smoothstep(.60,1.05,rel)*smoothstep(.35,1.,T0)*smoothstep(.30,.80,L0)*body+c.z*(.6+2.*A);
 t+=.06*(up-.5);t=mix(t,.46+.80*(t-.52),tall);t-=.12*sat(lean.trod);float turned=smoothstep(.26,.80,dot(mix(lean.low,lean.late,smoothstep(.12,.62,g.w)),windWay))*(1.-sat(lean.trod*2.))*mix(.45,1.,body);t+=turned*(${f(L.LOOK_BAND0)}+${f(L.LOOK_BAND1)}*up*smoothstep(.2,.9,T0))*(.40+.60*s);vec3 col=climate(mix(grassTone(t),tallTone(t),tall),tone.y*(1.-.7*tall));col=mix(col,vec3(dot(col,vec3(.25,.65,.10)))*vec3(1.05,1.12,.46),${f(L.LOOK_PALE)}*turned*up);ink=shaded(col,over,more.w,more.z);
 #endif
}
`;
const plain=`uniform float horizonVeil,screenHeight;varying vec3 ink;out vec4 fragColor;#define gl_FragColor fragColor
void main(){gl_FragColor=vec4(ink,1.);
#ifndef CAST
if(horizonVeil!=0.){float grain=fract(52.9829189*fract(dot(floor(vec2(gl_FragCoord.x,screenHeight-gl_FragCoord.y)),vec2(.06711056,.00583715))));if((grain<abs(horizonVeil))==(horizonVeil>0.))discard;}
#include <colorspace_fragment>
#endif
}`.replace(';#define',';\n#define');
const leafVertex=`
${common}
attribute vec3 leafCenter,leafOut,leafNormal;attribute vec4 leafDetail;attribute float treeId;
uniform sampler2D roots;uniform vec4 hearts[7];uniform float baseVertices,strokes,openCrowns,castShare;
varying vec3 rest,norm;
varying float ao,kind,thin,sun,tone,own,open;
flat varying float paintIndex;
void main(){
 int id=int(treeId+.5),row=int(leafDetail.y)&7,m=min(int(leafDetail.y)>>3,6);
 vec4 r=texelFetch(roots,ivec2(0,id),0),push=texelFetch(roots,ivec2(m+1,id),0),style=texelFetch(roots,ivec2(8,id),0);r.xz+=offset;
 float size=r.w;vec3 center=r.xyz+leafCenter*size,o=leafOut;
 float t=row==0?-1.:row<3?0.:row==3?.34:row==4?.72:1.;
 if(row==0)center+=push.xyz*leafDetail.z;else{vec3 heart=r.xyz+hearts[m].xyz*size;center=heart+push.xyz+(center-heart)*push.w;o*=mix(.7,1.,push.w)*step(.01,push.w);}
 if(row>1){float rank=(float((gl_VertexID-int(baseVertices))/7)+.5)/strokes,q=distance(viewEye,vec3(r.x,1,r.z));
 #ifdef CAST
 float full=.05*castShare;
 #else
 float full=crownKeep(q);
 #endif
 float stay=full>.995?1.:sat((full-rank)*9./max(full,.12));
 #ifndef CAST
 if(openCrowns>0.)stay*=smoothstep(-.02,.12,crownLuck(center)-crownOpen(center));
 #endif
 o*=stay*clamp(pow(full,-.5),1.,
 #ifdef CAST
 3.2
 #else
 3.4
 #endif
 )*.92;}
 vec3 p=center+o*size;
 // Original Grove.metal sway: fast low springs, slow crowns and flutter.
 Lean w=windAt(p.xz);vec2 low=w.low,crown=w.crown;float up=smoothstep(.45,1.7,p.y),h=smoothstep(.1,4.2,p.y),still=1.-.85*airSky.y;bool wood=t<-.5;
 vec2 lean=wood?crown*.46*h*h:mix(low*.16*smoothstep(.05,.8,p.y),crown*.46*h,up);float g=length(mix(low,crown,.5*up));
 lean*=.70+.60*noiseValue(p.xz*.75+p.y*.6);lean+=still*(wood?.3:1.)*(.015+.07*g)*h*(vec2(noiseValue(p.xz*.5+time*.45),noiseValue(p.xz*.5+9.-time*.41))-.5);lean*=style.y;
 vec3 world=p+vec3(lean.x,-.30*length(lean)*h,lean.y);
 if(!wood){float id=fract(sin(dot(leafNormal,vec3(127.1,311.7,74.7)))*4375.5)*97.;world+=still*t*(.012+.11*g*g+.025*g)*(vec3(noiseValue(vec2(id,time*4.3)),noiseValue(vec2(id+31.,time*4.9)),noiseValue(vec2(id+63.,time*3.9)))-.5)*1.6;}
 #ifdef CAST
 gl_Position=sunMatrix*vec4(world,1.);
 #else
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 rest=p;norm=normalize(leafNormal);ao=leafDetail.x;kind=row==1?-.25:t;tone=leafDetail.w;thin=t<-.5?0.:leafDetail.z;own=fract(sin(dot(floor(r.xz-offset+.5),vec2(12.99,78.23)))*437.5);open=openCrowns>0.?crownOpen(p):0.;paintIndex=style.x;sun=sunAt(world+norm*.12+key*.10,4.,.0014)*windCloud(world.xz);
 #endif
}
`;
const leafFragment=`
${common}
varying vec3 rest,norm;varying float ao,kind,thin,sun,tone,own,open;flat varying float paintIndex;
out vec4 fragColor;
#define gl_FragColor fragColor
const vec3 leaves[30]=vec3[30](${palette(L.LOOK_LEAVES)}),bushes[6]=vec3[6](${palette(L.LOOK_BUSH)});
vec3 leafTone(float t,int k){float x=clamp(t,0.,.999)*5.;int i=int(x);return k>4?mix(bushes[i],bushes[i+1],x-float(i)):mix(leaves[k*6+i],leaves[k*6+i+1],x-float(i));}
vec3 stroke(vec2 k){return fract(sin(vec3(dot(k,vec2(12.7,31.1)),dot(k,vec2(26.9,18.3)),dot(k,vec2(41.3,7.7))))*4375.5);}
vec2 dab(vec2 p){vec2 q=vec2(p.x*.80-p.y*.60,(p.x*.60+p.y*.80)*1.7),c=floor(q);float best=9.,next=9.,own0=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 k=c+vec2(float(x),float(y));vec3 h=stroke(k);vec2 u=k+.15+.7*h.xy-q;float d=abs(u.x)*1.15+dot(u,u)*.8;if(d<best){next=best;best=d;own0=h.z;}else next=min(next,d);}return vec2(own0,next-best);}
void main(){
#ifdef CAST
gl_FragColor=vec4(0.);return;
#else
if(veiled(gl_FragCoord.xy))discard;
if(kind>-.5&&kind<-.2&&open>.05+.20*crownLuck(rest)+.10*(rimNoise((rest.xz+rest.y*vec2(.7,.4))*7.)-.5))discard;
if(kind<-.5&&open>.18+.22*rimNoise(rest.xz*3.+rest.y)&&rest.y>1.35+.3*own)discard;
vec3 n=normalize(norm);float face=smoothstep(-.10,1.06,dot(n,key))*1.12,lit=face*mix(.10,1.,smoothstep(.2,.8,sun));vec3 color;
if(kind<-.5)color=mix(${palette(L.LOOK_BARK)},sat(.12+.85*lit)*ao);
else{float A=${f(L.LOOK_ACCENT)},t=.10+.24*ao*(.60+.40*n.y)+.50*lit*mix(.30,1.,ao);t+=(.40+.9*A)*tone+A*.13*(kind-.45)*mix(.5,1.,sun)*step(.001,kind);t+=thin*(.03+.10*sun)*ao*smoothstep(-.5,.4,dot(n,key));if(kind<-.2){vec2 d=dab(vec2(rest.x,rest.y*.70-rest.z*.72)*6.2);t+=.26*(d.x-.42)*(.45+.55*ao);}color=leafTone(min(t+.08*(own-.55),.96),int(paintIndex));}
gl_FragColor=vec4(color,1.);
#include <colorspace_fragment>
#endif
}`;
function makeMat(vertexShader,fragmentShader,u,cast=false){return new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,vertexShader,fragmentShader,uniforms:u,defines:cast?{CAST:1}:{}})}
const attribute=(a,n)=>new T.InstancedBufferAttribute(a,n),baseAttribute=(a,n)=>new T.BufferAttribute(a,n);
function geom(n,index){const g=new T.InstancedBufferGeometry();g.setAttribute('position',baseAttribute(new Float32Array(n*3),3));g.setIndex(baseAttribute(index,1));return g}
export class GroveScene{
 constructor(plants,map,lighting){
  this.plants=plants;this.map=map;this.root=new T.Group();this.root.visible=false;this.grass=[];this.trees=[];this.share=1;this.castShare=1;
  this.uniforms={horizonVeil:{value:0},screenHeight:lighting.screenHeight,airAt:lighting.airAt,airSky:lighting.airSky,cloudBase:lighting.cloudBase,cloudGrid:lighting.cloudGrid,windLow:lighting.windLow,windCrown:lighting.windCrown,windTrod:lighting.windTrod,hero:lighting.hero,offset:{value:new T.Vector2()},viewEye:{value:new T.Vector3()},detailShare:{value:1},time:lighting.clock,sunMatrix:lighting.sunMatrix,shadow:lighting.shadow};
  const mat=makeMat(grassVertex,plain,this.uniforms),shadow=makeMat(grassVertex,plain,this.uniforms,true);this.materials=[mat,shadow];
  const packs=plants.blades.map(a=>{const b=[new Float32Array(a.length/3),new Float32Array(a.length/3),new Float32Array(a.length/3)];for(let i=0;i<a.length/12;i++)for(let j=0;j<3;j++)b[j].set(a.subarray(i*12+j*4,i*12+j*4+4),i*4);return b.map(x=>baseAttribute(x,4))});
  for(const cell of map.cells){const g=geom(0,plants.bladeIndices[0]);g.setAttribute('position',baseAttribute(new Float32Array(plants.strokes*7*3),3));for(let j=0;j<3;j++)g.setAttribute(['bladeA','bladeB','bladeC'][j],packs[cell.kind][j]);for(const [key,size]of [['at',4],['form',4],['tone',4],['more',4],['hang',2]])g.setAttribute(key==='at'?'tuftAt':key,attribute(map.tufts[key].subarray(cell.first*size,(cell.first+cell.count)*size),size));g.instanceCount=cell.count;
   const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.visible=false;this.root.add(mesh);this.grass.push({cell,mesh,mat,shadow,indices:plants.bladeIndices.map(x=>baseAttribute(x,1))});}
  const rows=new Float32Array(9*4*max(1,map.trees.length));map.trees.forEach((t,i)=>{rows.set(t.at,i*36);t.push.forEach((p,j)=>rows.set(p,i*36+4*(j+1)));rows.set([t.palette,t.give,0,0],i*36+32)});
  this.rootTexture=new T.DataTexture(rows,9,max(1,map.trees.length),T.RGBAFormat,T.FloatType);this.rootTexture.needsUpdate=true;
  for(let k=0;k<plants.kinds.length;k++){
   const p=plants.kinds[k],hearts=Array.from({length:7},(_,i)=>new T.Vector4(...(p.clusters[i]||[0,0,0,0]))),uniforms={...this.uniforms,roots:{value:this.rootTexture},hearts:{value:hearts},baseVertices:{value:p.base},strokes:{value:p.strokes},castShare:{value:1}};
   for(let level=0;level<6;level++){
    const u={...uniforms,openCrowns:{value:level>2?1:0}},m=makeMat(leafVertex,leafFragment,u),sm=makeMat(leafVertex,leafFragment,u,true);this.materials.push(m,sm);
    const n=level%3,g=geom(p.vertices,p.indices[n]);for(const [name,data,dim]of [['leafCenter',p.center,3],['leafOut',p.out,3],['leafNormal',p.normal,3],['leafDetail',p.detail,4]])g.setAttribute(name,baseAttribute(data,dim));
    const slots=new Float32Array(map.trees.length);g.setAttribute('treeId',attribute(slots,1));g.instanceCount=0;const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.visible=false;this.root.add(mesh);this.trees.push({mesh,kind:k,level,mat:m,shadow:sm,slots})}
  }
 }
 update(camera,hero,offset,planes,casting=false,clipZ=[-Infinity,Infinity]){
  const eye=camera.position.toArray(),localEye=[eye[0]-offset[0],eye[1],eye[2]-offset[1]],localHero=[hero[0]-offset[0],hero[1]-offset[1]];this.uniforms.offset.value.set(...offset);this.uniforms.viewEye.value.set(...eye);this.uniforms.detailShare.value=this.share;
  const out=(x,lo,hi,z,r)=>planes.some(p=>p.normal.x*(x+offset[0])+p.normal.z*(z+offset[1])+p.constant+(Math.abs(p.normal.x)+Math.abs(p.normal.z))*r+max(p.normal.y*lo,p.normal.y*hi)<0);
  let count=0;
  for(const g of this.grass){const c=g.cell,visible=!out(c.x,c.low,c.high,c.z,2.7)&&(!casting||Math.hypot(c.x-localHero[0],c.z-localHero[1])<=13);g.mesh.visible=visible;if(!visible)continue;const d=grassDraw(c,localEye,this.plants.strokes,this.share,casting,this.castShare);g.mesh.material=casting?g.shadow:g.mat;g.mesh.geometry.setIndex(g.indices[d.level]);g.mesh.geometry.setDrawRange(0,d.indexCount);count+=d.indexCount/3*c.count;}
  const groups=Array.from({length:this.plants.kinds.length*6},()=>({ids:[],keep:0}));
  this.map.trees.forEach((t,id)=>{const [x,y,z,w]=t.at;if(z+offset[1]<clipZ[0]||z+offset[1]>clipZ[1]||out(x,y,y+5.2*w,z,3.4*w))return;const d=crownDraw(t,localEye,localHero,this.share,casting),g=groups[t.kind*6+d.level];g.ids.push(id);g.keep=max(g.keep,d.keep)});
  this.trees.forEach((t,i)=>{const g=groups[i],p=this.plants.kinds[t.kind],n=t.level%3,leaves=min(p.strokes,Math.ceil(p.strokes*(casting?.05*this.castShare:g.keep))),indexCount=p.solid[n]+leaves*[5,4,2][n]*3;t.mesh.visible=g.ids.length>0;if(!t.mesh.visible)return;t.slots.set(g.ids);t.mesh.geometry.attributes.treeId.needsUpdate=true;t.mesh.geometry.instanceCount=g.ids.length;t.mesh.geometry.setDrawRange(0,indexCount);t.mesh.material=casting?t.shadow:t.mat;t.mesh.material.uniforms.castShare.value=this.castShare;count+=indexCount/3*g.ids.length});
  return count
 }
 dispose(){this.root.traverse(o=>o.geometry?.dispose());for(const m of this.materials)m.dispose();this.rootTexture.dispose();}
}
const max=Math.max,min=Math.min;
// Grove.metal's ground paint. The original three uneffected RGBA8 field
// planes hold terrain class, cover, light, pigment, and tree-foot masks.
// Procedural fallback for pigment table is the same native value/stroke hash.
const soilVertex=`varying vec3 world,norm;void main(){world=(modelMatrix*vec4(position,1.)).xyz;norm=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`;
const soilFragment=`
${common}
varying vec3 world,norm;uniform sampler2D field0,field1,field2;uniform vec4 rect;uniform float cut;uniform vec4 contacts[4];uniform vec4 seam;uniform vec2 seamExtent;uniform float seamWeight,seamCommon,seamDecor;out vec4 fragColor;
#define gl_FragColor fragColor
float ss(float a,float b,float t){float q=sat((t-a)/(b-a));return q*q*(3.-2.*q);}
vec3 roadTone(float t){return ramp(t,vec3(.120,.082,.065),vec3(.205,.128,.066),vec3(.355,.212,.084),vec3(.590,.328,.092),vec3(.810,.425,.104),vec3(.890,.560,.190));}
vec3 stones(vec2 c,bool gravel){return gravel?vec3(noiseValue(c*5.3+1.5),noiseValue(c*2.9+6.5),noiseValue(c*4.1+8.5)):vec3(noiseValue(c*7.3+.5),noiseValue(c*3.1+9.5),noiseValue(c*5.7+2.5));}
vec3 stroke(vec2 k){return fract(sin(vec3(dot(k,vec2(12.7,31.1)),dot(k,vec2(26.9,18.3)),dot(k,vec2(41.3,7.7))))*4375.5);}
float flecks(vec2 w,vec2 lean){vec2 q=w*3.6+lean*2.6+.25*vec2(noiseValue(w*.6+time*.35),noiseValue(w*.6-time*.31));return smoothstep(.56,.80,.62*noiseValue(q)+.38*noiseValue(q*1.9+4.))*smoothstep(.30,.62,noiseValue(w*.8+20.));}
void main(){
 if(veiled(gl_FragCoord.xy))discard;
 if(seamDecor>0.&&(world.y>.065||norm.y<.55))discard;
 if(cut>0.&&world.z<offset.y-.5-1.5*fwidth(world.z))discard;
 vec2 sampleAt=world.xz;float seamSoft=0.;if(seamCommon>0.){float a=seam.x<.5?sampleAt.x:sampleAt.y,d=abs(a-seam.y);seamSoft=1.-smoothstep(.35,1.65,d);if(seam.x<.5)sampleAt.x=mix(sampleAt.x,seam.y,seamSoft);else sampleAt.y=mix(sampleAt.y,seam.y,seamSoft);}
 vec2 uv=(sampleAt-offset-rect.xy)/rect.zw;vec4 q4=texture(field0,uv),q5=texture(field1,uv);if(seamDecor>0.)q4.x=min(q4.x,.27);float foot=texture(field2,uv).x,road=q4.x*2.-1.,cover=q5.x,tall=q4.z,dry=q4.w,underTree=q4.y;
 vec3 n=normalize(norm);if(seamSoft>0.&&n.y>.72)n=normalize(mix(n,vec3(0,1,0),seamSoft));vec2 w=world.xz;float fleck=underTree>0.?underTree*flecks(w,windAt(w).crown):0.,shade=windCloud(w),d=road,grass;
 if(d>.24)grass=1.;else if(d<-.45)grass=0.;else{d=road+.16*(noiseValue(w*2.6)-.5)+.10*(noiseValue(w*vec2(9,6)+7.)-.5);grass=smoothstep(-.03,.05,d+.10*(noiseValue(w*vec2(17,12))-.5));}
 float s=0.;if(grass<1.||underTree>0.||foot>0.||n.y<.80){vec3 lift=world+n*.02;if(seamSoft>0.&&n.y>.72)lift.y=mix(lift.y,.032,seamSoft);s=max((sunAt(lift,4.,.0006)+sunAt(lift+vec3(.05,0,.04),9.,.0009)+sunAt(lift-vec3(.05,0,.04),9.,.0009))/3.,${f(L.LOOK_FLECK)}*fleck)*shade;}
 float slope=mix(.97,sat(dot(n,key)*1.9),.40),edge=fwidth(w.x)*2.6,fe=fwidth(w.x)*2.3;vec3 green=vec3(0),earth=vec3(0);
 if(grass>0.){float s2=max(sunAt(vec3(world.x,world.y+.55,world.z),3.,.0012),${f(L.LOOK_FLECK)}*fleck)*shade,L0=dry;
 vec2 crosswind=vec2(w.x*.86-w.y*.51,w.x*.51+w.y*.86);float t=broad(L0,s2)-.10-.10*${f(L.LOOK_ACCENT)}+.05*(noiseValue(vec2(crosswind.x*4.,crosswind.y*17.))-.5);green=climate(mix(grassTone(t),tallTone(t),tall),cover);}
 if(grass<1.){
 float worn=ss(-.16,-.62,road+.22*(noiseValue(w*vec2(.9,1.2)+3.)-.5));float r=.37+.47*s*slope+.07*worn+.09*(noiseValue(w*vec2(.8,1.3)+3.)-.5)+.05*(noiseValue(w*vec2(2.6,4.1)+17.)-.5)*(1.-.5*worn);
 vec2 a1=vec2(w.x*.93+w.y*.36,w.y*.93-w.x*.36);float sweep=noiseValue(a1*vec2(1.1,3.4)+31.)+.20*(noiseValue(w*vec2(8,4))-.5);r+=.045*smoothstep(.56,.66,sweep)-.045*ss(.36,.27,sweep);r-=.07*smoothstep(-.17,-.02,d);
 vec2 gc=floor(w*7.),gi=fract(w*7.)-.5;vec3 gravel=stones(gc,true);float ga=gravel.x,gb=gravel.y;gi-=.3*vec2(ga-.5,gb-.5);
 float grain=step(.78-.16*(1.-worn),gravel.z)*step(d,-.05)*ss(.02,-.04,length(gi*vec2(1,1.4))-.06-.12*gb);r+=grain*(.10*(gi.x-gi.y)*6.*s-.05*(1.-ga));
 vec2 cell=floor(w*2.6),in2=fract(w*2.6)-.5;vec3 cobble=stones(cell,false);float a=cobble.x,e=cobble.y;in2-=.25*vec2(a-.5,e-.5);float stone=length(in2*vec2(1,1.35+.5*e))-.07-.12*a,has=step(.70,cobble.z)*step(d,-.16),body=has*ss(edge,-edge,stone),under=has*ss(.07,-.02,length((in2+vec2(.05,.02))*vec2(1,1.35+.5*e))-.07-.12*a);
 float inside=ss(-.10,-.30,d),patchy=noiseValue(w*vec2(1.5,2.1)+53.)+.16*(noiseValue(w*vec2(6,8)+5.)-.5);r+=inside*(.050*smoothstep(.55,.62,patchy)-.050*ss(.40,.34,patchy));
 vec2 fw=w*vec2(1.9,2.7);fw.x+=.5*mod(abs(floor(fw.y)),2.);vec2 fc=floor(fw);vec3 fh=stroke(fc);vec2 fi=fract(fw)-.5-.20*(fh.xy-.5);float laid=inside*step(.30,fh.y)*smoothstep(.44,.50,noiseValue(w*vec2(.55,.75)+71.)+.12*(fh.z-.5)),level=0.;
 if(laid>0.){float fr=.20+.17*fh.z,turn=6.28*fh.x,ang=atan(fi.y,fi.x),slab=length(fi)-fr*(1.+.13*sin(3.*ang+turn)+.07*sin(5.*ang-turn));r-=laid*.085*ss(.055,0.,abs(slab-.012))*sat(.45+1.6*(fi.x+fi.y));level=laid*ss(fe,-fe,slab);r+=level*(.070+.070*(fh.x-.5)+.05*(fi.x-fi.y)*s);}
 earth=mix(roadTone(r-.10*under)*mix(vec3(1),vec3(.96,.99,1.10),level),roadTone(r+.05+.10*(in2.x-in2.y)*s)*vec3(.93,.97,1.06),body);earth*=q5.yzw*(255./128.);
 }
 vec3 c=shaded(mix(earth,green,grass),s,underTree,foot);float bare=ss(.80,.62,n.y),lit=sat(dot(n,key)*1.3)*s;if(bare>0.)c=mix(c,roadTone(.22+.42*lit+.10*(noiseValue(vec2(w.x*3.1+w.y*2.,world.y*9.))-.5)+.10*n.y),bare);
 float hide=0.;for(int i=0;i<4;i++){vec2 e=w-contacts[i].xy;hide=max(hide,contacts[i].w*exp(-dot(e,e)*contacts[i].z));}c*=1.-.75*hide*vec3(1,.93,.80);float alpha=1.;if(seamWeight>0.){float along=seam.x<.5?world.x:world.z,crossAt=seam.x<.5?world.z:world.x,inside=(along-seam.y)*seam.z;if(inside<-.15||inside>seam.w||crossAt<seamExtent.x||crossAt>seamExtent.y)discard;alpha=seamWeight*(1.-smoothstep(seamCommon>0.?.65:0.,seam.w,max(0.,inside)));if(alpha<.001)discard;}gl_FragColor=vec4(c,alpha);
 #include <colorspace_fragment>
}
`;
export function groveSoilMaterial(grove,lighting,cut=false,edge=false){
 const map=grove.map,fields=map.fields.map(bytes=>{const t=new T.DataTexture(bytes,map.w,map.h,T.RGBAFormat);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t});
 const uniforms={...grove.uniforms,contacts:lighting.contacts,rect:{value:new T.Vector4(...map.rect)},cut:{value:cut?1:0},seam:{value:new T.Vector4()},seamExtent:{value:new T.Vector2()},seamWeight:{value:0},seamCommon:{value:0},seamDecor:{value:0}};
 fields.forEach((t,i)=>uniforms['field'+i]={value:t});
 const mat=makeMat(soilVertex,soilFragment,uniforms);if(edge){mat.transparent=true;mat.depthWrite=false;mat.polygonOffset=true;mat.polygonOffsetFactor=-1;mat.polygonOffsetUnits=-1;}mat.userData.groveFields=fields;return mat
}
