import {DIVE_BEND_GLSL,DIVE_FIELD_GLSL} from './emerald-dive-light.mjs';
import {AWAKENING_LIGHT_GLSL} from './emerald-awakening-light.mjs';
import {SCOPE_GLSL} from './emerald-field-scope.mjs';
import {SPRING_LEG_GLSL} from './emerald-spring.mjs';
import {CABLE_LIGHT_GLSL} from './emerald-cable.mjs';
import {FALL_HEIGHT_GLSL,FALL_LIGHT_GLSL} from './emerald-waterfall.mjs';
import {DOJO_ATTENUATE_GLSL} from './emerald-dojo-light.mjs';
// Direct GLSL translation of common field material paths, daylight and grade:
// ios/Packages/Emerald/Sources/Field.metal and Renderer.swift,
// ios/Rendering/Meadow/{Meadow.h,Meadow.metal,NatureSurface.metal}.
// Original Superdream copyright 2026 Anshu Chimala/contributors.
// PolyForm Noncommercial 1.0.0. Specialized Grove, Wind, water, post and battle passes remain separate.
import * as T from './vendor/three/three.module.min.js';
import {windCloudGLSL} from './emerald-wind.mjs';
import {NATIVE_WATER_GLSL,SURF_HEIGHT_GLSL} from './emerald-map-water.mjs';
import {GROVE_LOOK} from './emerald-grove-look.mjs';
const palette=a=>a.map(v=>'vec3('+v.map(n=>Number.isInteger(n)?n.toFixed(1):n).join(',')+')').join(',');

// MeadowFrame uses four V4.zero contact slots. Three.Vector4() defaults w to 1,
// making an unused zero-radius contact cover the entire map.
export function nativeContacts(){return Array.from({length:4},()=>new T.Vector4(0,0,0,0))}
export function resetNativeContacts(contacts,actors){for(const v of contacts)v.set(0,0,0,0);for(let i=0;i<Math.min(3,actors.length);i++){const a=actors[i];if(a.captureShadow){contacts[i].set(a.x,a.z,...a.captureShadow);continue}const r=(a.id===288?.57:a.id===400?.47:.35)*a.scale;if(r>0)contacts[i].set(a.x,a.z,1/(r*r),.71/(1+4*Math.max(0,a.lift||0)))}return contacts}

export function metalFieldProjection(aspect,scale){
 const t=1/(.38*scale);
 // Metal NDC z=0..1; WebGL NDC z=-1..1. Only depth row changes.
 return new T.Matrix4().set(t/aspect,0,0,0,0,t,0,0,0,0,-1.0008,-.2,0,0,-1,0)
}
export function nativeSunProjection(x,z,regional,focus=null){
 const center=focus?new T.Vector3(...focus):regional?new T.Vector3(Math.round(x),0,Math.round(z)-2):new T.Vector3(10,0,9);
 const eye=center.clone().add(new T.Vector3(32.4,20,8.6)),camera=new T.Camera();
 camera.position.copy(eye);camera.lookAt(center);camera.updateMatrixWorld(true);
 camera.projectionMatrix.set(regional?2/38:2/43,0,0,regional?0:-9/43,0,regional?2/33:1/17,0,0,0,0,regional?-2/72:-2/60,-1,0,0,0,1);
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 return {camera,matrix:new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),span:regional?[1/38,1/33]:[1/43,1/34]}
}
const vertex=`
#include <common>
#include <morphtarget_pars_vertex>
varying vec3 vWorld;varying vec3 vNormal;varying vec3 vPigment;varying vec2 vUV;varying float vTree;
attribute float tree;uniform float actor,regionDraw,flightLid;uniform vec4 falls[2];uniform vec2 springAction,hero;
${SURF_HEIGHT_GLSL}
uniform vec4 diveWater;uniform vec2 diveFlow;
${DIVE_BEND_GLSL}
${SPRING_LEG_GLSL}
${FALL_HEIGHT_GLSL}
#ifdef NATIVE_ASH
attribute vec2 ashBlade;uniform vec4 ashCoat;uniform vec2 ashAction;
#endif
#define grovePose NATIVE_GROVE_POSE
#define kind NATIVE_KIND
void main(){
 #include <beginnormal_vertex>
 #include <morphnormal_vertex>
 #include <begin_vertex>
 #include <morphtarget_vertex>
 if(actor!=0.)transformed=springLegs(transformed,springAction);
 if(kind==12.&&flightLid>0.&&color.r>4.*color.g){float a=-1.42*flightLid;mat2 hinge=mat2(cos(a),sin(a),-sin(a),cos(a));transformed.yz=hinge*(transformed.yz+vec2(0,.11))-vec2(0,.11);objectNormal.yz=hinge*objectNormal.yz;}
 if(actor==0.&&regionDraw!=1.&&grovePose>=1.&&tree==1.)transformed=vec3(0,-900,0);if(actor==0.&&regionDraw!=1.&&grovePose==2.&&kind==5.&&color.g>4.*color.r)transformed=vec3(0,-900,0);
 vWorld=(modelMatrix*vec4(transformed,1.)).xyz;
 vNormal=normalize(mat3(modelMatrix)*objectNormal);
 vPigment=color;vUV=uv;vTree=tree;
#ifdef NATIVE_ASH
 float row=ashBlade.y,flex=row<2.?0.:row<4.?.36:1.;float wave=sin(dot(vWorld.xz,vec2(1.8,.71))+17.*ashCoat.z),flutter=sin(dot(vWorld.xz,vec2(4.5,-2.3))+39.*ashCoat.z);vWorld.xz+=vec2(.061*wave+.017*flutter,-.023*wave)*flex*ashCoat.w;
 uint bits=uint(ashCoat.x)|(uint(ashCoat.y)<<15u);if((bits&(1u<<uint(ashBlade.x)))!=0u){float t=ashBlade.x==ashAction.x?ashAction.y:1.;float release=smoothstep(0.,1.,t*1.55-.52*(1.-flex));vec3 rgb=sqrt(max(color,vec3(0.)))*160.;vec3 leaf=row<2.?vec3(16.,44.,32.):row<4.?vec3(36.,87.,46.):vec3(92.,130.,55.);leaf*=.69+.39*rgb.g/(row<4.?84.:140.);vec3 shade=floor(mix(rgb,leaf,release))/160.;vPigment=shade*shade;vWorld.y*=1.-flex*(.085*release+.24*sin(3.14159265*t));}
#endif
 if(actor==0.&&regionDraw==1.)for(int i=0;i<2;i++){float h=fallHeight(vWorld.xz,falls[i]);if(h>0.){vec2 grad=vec2(fallHeight(vWorld.xz+vec2(.025,0.),falls[i]),fallHeight(vWorld.xz+vec2(0.,.025),falls[i]));vNormal.xz-=(grad-h)*(40.*vNormal.y);vWorld.y+=h;}}
 if(surfEnabled>0.&&actor==0.&&regionDraw==1.&&kind==0.&&abs(vWorld.y)<.14&&color.b>color.r&&color.g>color.r&&all(lessThan(abs(vWorld.xz-hero),vec2(4.))))vWorld.y+=surfHeight(vWorld.xz);
 if(diveWater.w>0.&&actor==0.&&regionDraw==1.&&vWorld.y>.025&&vWorld.y<3.4&&color.g>color.b&&color.b>color.r)vWorld.xz+=diveBend(vWorld+vec3(diveWater.x,0,diveWater.y),vWorld.xz-hero,diveFlow,diveWater.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`;
const fragment=`
${windCloudGLSL}
varying vec3 vWorld;varying vec3 vNormal;varying vec3 vPigment;varying vec2 vUV;varying float vTree;
uniform sampler2D paint,bake;uniform sampler2DShadow shadow;uniform mat4 sunMatrix;
uniform vec4 scopeReveal;uniform float scopeScale;
${SCOPE_GLSL}
uniform vec2 sunSpan,hero,regionOffset;uniform float shadowResolution,hasTexture,actor,regionDraw,regional,clock,horizonVeil,screenHeight,fieldFlash,skyway,skywayTime;
#define grovePose NATIVE_GROVE_POSE
#define kind NATIVE_KIND
uniform vec4 contacts[4],falls[2],fallFlow;uniform bool shadowPass;
${FALL_HEIGHT_GLSL}
${FALL_LIGHT_GLSL}
uniform vec4 diveWater;
${DIVE_FIELD_GLSL}
uniform vec2 legendEye;uniform float legendActor,awakeningTime,awakeningTheater;uniform vec4 awakeningOrb,awakeningHead,awakeningPulse;
out vec4 fragColor;
#define gl_FragColor fragColor
float sat(float x){return clamp(x,0.,1.);}
${AWAKENING_LIGHT_GLSL}
vec3 grade(vec3 c){return min(c,vec3(.68))+.32*(1.-exp(-max(c-.68,0.)/.32));}
float rimNoise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(0,1,57,58)+i.x+57.*i.y)*43758.55);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
bool canopyGap(vec3 p,vec3 eye){vec2 q=p.xz+p.y*vec2(.7,.4);float radius=1.02+.62*rimNoise(q*4.3)+.24*rimNoise(q*13.+5.);float reach=(eye.z-hero.y)/(eye.y-1.);return length(vec2(p.x-hero.x,p.z-hero.y-(p.y-1.)*reach))<radius;}
float sunlight(vec3 p,bool person){
 vec3 lift=person?normalize(vec3(1.62,1.,.43))*.5:vec3(0,.017,0);
 vec3 sc=(sunMatrix*vec4(p+lift,1.)).xyz;vec2 st=sc.xy*.5+.5;float z=sc.z*.5+.5-.00048;
 if(any(lessThan(st,vec2(0)))||any(greaterThan(st,vec2(1))))return 1.;
 float texel=1./shadowResolution;vec2 o=clamp(sunSpan*.017,vec2(texel),vec2(2.*texel));
 vec2 dx=vec2(o.x,0),dy=vec2(0,o.y);
 float s=4.*texture(shadow,vec3(st,z));
 s+=2.*(texture(shadow,vec3(st+dx,z))+texture(shadow,vec3(st-dx,z))+texture(shadow,vec3(st+dy,z))+texture(shadow,vec3(st-dy,z)));
 s+=texture(shadow,vec3(st+o,z))+texture(shadow,vec3(st-o,z))+texture(shadow,vec3(st+dx-dy,z))+texture(shadow,vec3(st-dx+dy,z));
 return s/16.;
}
float standing(vec2 p){float o=0.;for(int i=0;i<4;i++){vec2 d=p-contacts[i].xy;o=max(o,contacts[i].w*exp(-dot(d,d)*contacts[i].z));}return o;}
vec3 ground(vec3 c,vec3 p,vec3 n,vec3 light,float fade,float sun,float skyLight){
 vec2 delta=p.xz-hero;delta-=vec2(-1.62,-.43)*clamp(dot(delta,vec2(-1.62,-.43))/2.8093,0.,1.6);
 float foot=regional>0.?0.:1.-smoothstep(.009,.056,dot(delta,delta));
 float visibility=mix(light.x,min(light.x,sun),mix(.42,.93,fade))*(1.-.79*foot);
 float sunlight=.83*smoothstep(.381,.606,visibility)+.17*visibility;
 vec3 cool=c*(vec3(.30,.41,.50)+vec3(.12,.045,.01)*light.x)+c*c*vec3(.05,.04,.02);
 vec3 gold=c*vec3(1.113,1.031,.778)+vec3(.04,.03,.012);
 if(kind==10.){sunlight=sun;cool=c*vec3(.19,.45,.69)*skyLight+vec3(.005,.017,.039);gold=c*vec3(1.39,1.14,.69)*(.78+.31*sat(n.y))+cool*.27;}
 c=mix(cool*(.675+.36*light.y),gold,sunlight);return c*(1.-standing(p.xz)*vec3(1,.92,.73));
}
vec3 litSurface(vec3 c,vec3 p,vec3 n,float sun,bool person){
 float l=dot(n,normalize(vec3(1.62,1,.43)));
 float lit=smoothstep(.04,.16,l*sun),top=smoothstep(.56,.99,l),rim=smoothstep(.64,.81,1.-abs(dot(n,normalize(cameraPosition-p))));
 vec3 fill=c*vec3(.50,.55,.68)+vec3(.006,.008,.016);
 float skin=person?sat((c.r-c.b*1.15)*2.2)*sat(c.g*5.-.6):0.;
 fill=mix(fill,c*vec3(.78,.60,.54)+vec3(.010,.008,.012),skin);
 vec3 bright=c*mix(vec3(1.17,.95,.75),vec3(1.56,1.28,.98),top),shaded=mix(fill,bright,lit);
 if(kind==2.||kind==5.)shaded=mix(shaded,c,.39);else shaded+=rim*lit*vec3(.25,.145,.074);
 return shaded;
}

float reverseSmooth(float a,float b,float p){float t=sat((p-a)/(b-a));return t*t*(3.-2.*t);}
const vec3 nativeLeafRamp[6]=vec3[6](${palette(GROVE_LOOK.LOOK_LEAF)});
const vec3 nativeGrassRamp[6]=vec3[6](${palette(GROVE_LOOK.LOOK_GRASS)});
vec3 leafPaint(vec3 raw,vec3 lit,vec3 n,float sun,bool leaf){
 float green=leaf?smoothstep(.80,1.05,raw.g/max(raw.r,.004)):smoothstep(1.04,1.30,raw.g/max(max(raw.r,raw.b),.004));
 float t=-.05+sqrt(sat(dot(raw,vec3(.25,.65,.10))))+sun*(.10+.20*smoothstep(-.1,1.,dot(n,vec3(.83,.512,.22))))-(leaf?0.:.14);
 float q=clamp(t,0.,.84)*5.;int i=int(q);return mix(lit,mix(nativeLeafRamp[i],nativeLeafRamp[i+1],q-float(i)),leaf?green:green*.6);
}
bool looseRock(vec3 c){return all(lessThan(abs(c-vec3(.186,.232,.197)),vec3(.006)))||all(lessThan(abs(c-vec3(.256,.276,.214)),vec3(.006)))||all(lessThan(abs(c-vec3(.170,.226,.181)),vec3(.006)));}
vec3 rockHash(vec2 u,out float gap){vec2 at=floor(u);vec3 own=vec3(0);float best=9.,next=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 e=at+vec2(float(x),float(y));vec3 h=fract(sin(vec3(dot(e,vec2(12.7,31.1)),dot(e,vec2(26.9,18.3)),dot(e,vec2(41.3,7.7))))*4375.5);float r=distance(e+.15+.7*h.xy,u);if(r<best){next=best;best=r;own=h;}else next=min(next,r);}gap=next-best;return own;}
vec3 rockShade(vec3 c,vec3 p,vec3 n,float sun){float gap;vec3 own=rockHash(vec2(p.x+p.y*.45,p.z-p.y*.62)*vec2(2.9,3.7),gap);vec3 m=normalize(n+1.35*(own-.5));float lit=smoothstep(.04,.16,dot(n,vec3(.83,.512,.22))*sun),w=fwidth(p.x)*2.+.002,sky=sat(.14+.74*dot(m,vec3(-.38,.86,.34)));vec3 form=mix(vec3(.30,.37,.33),vec3(1.22,1.20,1.08),sky)*(1.+.30*(own.z-.5))*(1.-.13*reverseSmooth(.04+w,.04-w,gap));form*=mix(vec3(1),vec3(.80,1.06,.55),.75*smoothstep(.45,.75,own.y)*smoothstep(.25,.80,n.y));return c*mix(form,vec3(1.+.16*(own.x-.5)),lit);}
vec3 rockPaint(vec3 p,vec3 n,float sun){vec2 q=vec2(p.x+p.y*.45,p.z-p.y*.62);float gap,unused;vec3 a=rockHash(q*vec2(2.7,3.3),gap),b=rockHash(q*vec2(9,15),unused),m=normalize(n+.62*(a-.5));float lit=sat(dot(m,vec3(.83,.512,.22)))*sun,moss=n.y+.30*(b.x-.5)+.22*(a.z-.5),w=fwidth(p.x)*1.5+.002;vec3 stone=mix(vec3(.105,.10,.135),vec3(.56,.48,.38),sat(.14+.80*lit+.12*m.y+.06*(a.x-.5)));stone*=1.-.30*reverseSmooth(.035+w,.035-w,gap);float t=clamp(.10+.12*n.y+.38*sat(dot(n,vec3(.83,.512,.22)))*sun+.26*(b.y-.5),0.,.99)*5.;int i=int(t);return mix(stone*(1.-.4*smoothstep(.50,.62,moss)),mix(nativeGrassRamp[i],nativeGrassRamp[i+1],t-float(i)),step(.62,moss));}

/* NATIVE_WATER_FUNCTIONS */

${CABLE_LIGHT_GLSL}
${DOJO_ATTENUATE_GLSL}
void main(){
 vec3 p=vWorld,n=normalize(vNormal);vec4 texelColor=hasTexture>0.?texture(paint,vUV+legendEye):vec4(1.);
 if(shadowPass){if(actor==0.&&regionDraw==2.&&p.z<regionOffset.y-.5)discard;if(kind==2.&&texelColor.a<.45)discard;gl_FragColor=vec4(0.);return;}
 if((kind==2.||kind==8.)&&texelColor.a<.45)discard;
 if(actor==0.&&regionDraw==1.&&horizonVeil!=0.){float grain=fract(52.9829189*fract(dot(floor(vec2(gl_FragCoord.x,screenHeight-gl_FragCoord.y)),vec2(.06711056,.00583715))));if((grain<abs(horizonVeil))==(horizonVeil>0.))discard;}
 if(kind==2.)texelColor.rgb=min(texelColor.rgb/max(texelColor.a,.2),vec3(1.));
 if(actor==0.&&regionDraw==2.&&p.z<regionOffset.y-.5-1.5*fwidth(p.z))discard;
 if(actor==0.&&(regionDraw!=1.?vTree>.5:(kind==2.||kind==5.))){if(p.y>(regionDraw==1.?.5:1.2)&&canopyGap(p,cameraPosition))discard;if(distance(cameraPosition,p)<3.4)discard;}
 /* NATIVE_WATER_BRANCH */
 vec3 c=vPigment*texelColor.rgb,raw=c;bool person=kind==8.;
 float sun=sunlight(p,person);if(diveWater.w>0.)sun=actor!=0.?.52+.48*sun:diveShade(shadow,p,n,sunMatrix);sun*=windCloud(p.xz);float skyLight=1.36;
 vec2 town=(p.xz+.5)/20.;if(actor==0.&&regionDraw==2.)town-=regionOffset/20.;
 vec3 light=(regional>0.||actor==0.&&regionDraw==1.)?vec3(.86,.91,0):texture(bake,town).rgb;
 float fade=smoothstep(0.,.19,length(max(abs(town-.5)-.5,0.)));light=mix(light,vec3(.87,.81,.01),fade);
 if(kind==10.||kind==1.||kind==6.||kind==7.){
  if(actor==0.&&regionDraw==2.){float bank=1.-smoothstep(-.32,2.6,p.z-regionOffset.y);light=mix(light,vec3(.91,.91,0),bank);fade=mix(fade,1.,bank);}
  if(actor==0.&&regionDraw==1.){float brush=sin(p.x*9.+p.z*5.)*cos(p.z*13.-p.x*4.);c*=1.+.032*brush;light=vec3(.91,.91,0);fade=1.;}
  c=ground(c,p,n,light,fade,sun,skyLight);
 }else if(kind==12.){
  vec3 view=normalize(cameraPosition-p),key=normalize(vec3(9,19,-10));float highlight=pow(sat(dot(n,normalize(view+key))),54.),fres=pow(1.-sat(dot(n,view)),3.);
  c=c*(.32*skyLight+1.1*sun*smoothstep(-.3,.45,dot(n,key)))+highlight*sun*1.6;c+=vec3(.19,.31,.45)*fres*skyLight;c+=vec3(.28,.43,.58)*fres;
 }else{
  if(kind==3.){float grain=dot(texelColor.rgb,vec3(.32,.55,.13));if(vUV.x<.5&&vUV.y>.5){vec3 clay=vPigment.b>1.4?vec3(.068,.28,.38):vec3(.77,.135,.071);c=clay*(.693+.29*vPigment.g)*(.68+.66*grain);}else if(vUV.y>.5)c=mix(vec3(.113,.049,.058),vec3(.41,.161,.084),smoothstep(.033,.43,vPigment.g))*(.738+1.4*grain);else if(vUV.x<.5)c=vec3(1,.873,.64)*vPigment*(.71+.42*grain);else c=mix(vec3(.44,.316,.284),texelColor.rgb,.55)*vPigment;}
  if(kind==4.){vec2 tile=fract(vUV*2.);if(vUV.x<.5){vec2 q=(vec2(vUV.x*2.,vUV.y)-vec2(.5,.704))*vec2(1,1.85);float diamond=abs(q.x)+abs(q.y);c=mix(mix(vec3(.033,.136,.157),vec3(.112,.383,.352),vUV.y),c,.34);if(diamond<.293)c=vec3(.58,.33,.114);if(diamond<.242)c=vec3(1,.85,.45);}else if(vUV.y>.5){vec2 edge=min(tile,1.-tile);vec3 glass=mix(vec3(.44,.78,.84),vec3(.061,.175,.242),tile.y);if(min(edge.x,edge.y)<.08)glass=vec3(.275,.131,.071);else if(abs(tile.x-.5)<.023||abs(tile.y-.58)<.019)glass=vec3(.87,.675,.436);c=mix(glass,c,.25);}}
  if(kind==5.)c=vPigment*.72;c=legendActor>0.?fieldLegend(c,n,cameraPosition-p,sun,awakeningTime>=0.?awakeningTheater:-1.,awakeningHead.w):litSurface(c,p,n,sun,person);
  if(kind==11.)c=mix(c*(.84+.24*n.y+.13*n.x)+vec3(.045,.063,.008)*smoothstep(.5,.8,n.y),vec3(.42,.69,.79),.04+.29*smoothstep(4.,12.,15.-p.z));
 }
 if(kind==8.&&actor>255.&&actor<400.)c=mix(c,vec3(1.,.84,.58),fieldFlash*.68);
 float away=distance(p.xz,hero),wash=.20*smoothstep(24.,46.,away)+.32*smoothstep(52.,120.,away);if(skyway>0.)c=skywayLight(c,vPigment,p,n,sun,kind,cameraPosition,skywayTime);else if(diveWater.w>0.)c=diveLight(c,p,n,cameraPosition,hero,diveWater,sun,actor!=0.);else c=mix(c,vec3(.40,.66,.95),wash);for(int i=0;i<2;i++)if(falls[i].y>0.)c=fallLight(c,p,n,falls[i],fallFlow,actor!=0.,sun);if(awakeningTime>=0.)c=awakeningLight(c,p,n,cameraPosition,vec4(awakeningTime,awakeningTheater,-29.,0.),awakeningOrb,awakeningHead,awakeningPulse,vec4(0.,0.,legendActor>0.?-29.:0.,0.),actor!=0.);c=grade(c);c=dojoAttenuate(c,p,n);if(actor==0.&&regionDraw!=1.&&grovePose==2.)c=leafPaint(raw,c,n,sun,kind==2.||kind==5.);if(actor==0.&&regionDraw!=1.&&(grovePose==3.||grovePose==2.&&kind==5.&&raw.b>.25*raw.r))c=rockPaint(p,n,sun);if(actor==0.&&kind==0.&&(regionDraw!=1.?grovePose==1.:grovePose==4.)&&looseRock(vPigment))c=rockShade(c,p,n,sun);if(kind==8.&&actor!=0.)c=fieldScopeSweep(c,p,scopeReveal,scopeScale);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}
`;
export function fieldMaterial(c,paint,uniforms,bake,grovePose=0){
 const coast=[44,45,46,48,49].includes(c.material)&&c.actor===0;
 const seaBranch=`if(actor==0.){vec3 c=kind>=48.?mapWater(kind==49.,p,n,vPigment,vUV,vTree/255.,mapWake(p.xz),cameraPosition,clock,waterHome,windCloud(p.xz),paint):coastSurface(kind,p,n,vPigment,vUV,vTree,cameraPosition,clock,paint);for(int i=0;i<2;i++)if(falls[i].y>0.)c=fallLight(c,p,n,falls[i],fallFlow,false,1.);c=grade(c);float away=distance(p.xz,hero);if(kind>=48.)c=mix(c,vec3(.40,.66,.95),.20*smoothstep(24.,46.,away)+.32*smoothstep(52.,120.,away));c=dojoAttenuate(c,p,n);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 return;}`;
 const shader=fragment.replace('/* NATIVE_WATER_FUNCTIONS */',coast?'uniform vec2 waterHome;\n'+NATIVE_WATER_GLSL:'').replace('/* NATIVE_WATER_BRANCH */',coast?seaBranch:'');
 const mat=new T.ShaderMaterial({glslVersion:T.GLSL3,vertexColors:true,side:T.DoubleSide,defines:{NATIVE_GROVE_POSE:grovePose.toFixed(1),NATIVE_KIND:c.material.toFixed(1),...(c.ashTag===1130?{NATIVE_ASH:1}:{})},vertexShader:vertex,fragmentShader:shader,
 uniforms:{diveWater:{value:new T.Vector4()},diveFlow:{value:new T.Vector2()},legendEye:{value:new T.Vector2()},legendActor:{value:0},awakeningTime:{value:-1},awakeningTheater:{value:0},awakeningOrb:{value:new T.Vector4()},awakeningHead:{value:new T.Vector4()},awakeningPulse:{value:new T.Vector4()},surfEnabled:{value:0},surfContact:{value:new T.Vector4()},surfRing:{value:new T.Vector4()},surfCourse:{value:new T.Vector3()},skyway:{value:0},skywayTime:{value:0},dojoLamp:{value:new T.Vector4()},falls:{value:[new T.Vector4(),new T.Vector4()]},fallFlow:{value:new T.Vector4()},...uniforms,paint:{value:paint||bake},bake:{value:bake},kind:{value:c.material},hasTexture:{value:paint?1:0},actor:{value:c.actor||0},grovePose:{value:0},regionDraw:{value:c.region?1:0},regionOffset:{value:new T.Vector2()},waterHome:{value:new T.Vector2()},horizonVeil:{value:0},shadowPass:{value:false},springAction:{value:new T.Vector2()},fieldFlash:{value:0},flightLid:{value:0},scopeReveal:{value:new T.Vector4(0,0,0,0)},scopeScale:{value:1},ashCoat:{value:new T.Vector4()},ashAction:{value:new T.Vector2(25,1)}}});
 mat.userData.nativeKind=c.material;mat.userData.nativeActor=c.actor||0;return mat
}
export function fieldShadowMaterial(mat){
 const fragment=`varying vec3 vWorld;varying vec2 vUV;uniform sampler2D paint;uniform float hasTexture,actor,regionDraw;
#define kind NATIVE_KIND
uniform vec2 regionOffset;out vec4 fragColor;void main(){if(actor==0.&&regionDraw==2.&&vWorld.z<regionOffset.y-.5)discard;if(kind==2.&&hasTexture>0.&&texture(paint,vUV).a<.45)discard;fragColor=vec4(0.);}`;
 const keys=['diveWater','diveFlow','surfEnabled','surfContact','surfRing','hero','paint','hasTexture','kind','actor','grovePose','regionDraw','regionOffset','ashCoat','ashAction','falls','springAction','flightLid'];return new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,vertexColors:true,defines:mat.defines,vertexShader:vertex,fragmentShader:fragment,uniforms:Object.fromEntries(keys.map(k=>[k,mat.uniforms[k]]))});
}
// Exact native walking phase indices (Renderer.swift): rest first,
// blend into nearest cyclic pose until the walk reaches full weight.
export function nativeWalkWeights(weights,phase,weight){
 weights.fill(0);const n=weights.length;if(!n)return weights;const q=phase/(2*Math.PI),index=(q-Math.floor(q))*n,k=Math.floor(index)%n;
 if(weight<.97)weights[Math.round(index)%n]=weight;
 else{const a=index-Math.floor(index);weights[k]=1-a;weights[(k+1)%n]+=a}
 return weights
}
