// Native first-rescue lighting from Renderer.swift (meadowLight, TownAssets),
// Field.metal: shade/castShadow, Meadow.metal: softSun, ground, actor,
// litSurface, grade and farAir. No replacement pigments or art.
// Copyright 2026 Anshu Chimala/contributors; PolyForm Noncommercial 1.0.0.
import * as T from './vendor/three/three.module.min.js';
import {nativeContacts,resetNativeContacts} from './emerald-field-shading.mjs';
import {RescueOptics} from './emerald-rescue-optics.mjs';
import {pairedContacts} from './emerald-paired-battle.mjs';
import {checkedAsset} from './emerald-assets.mjs';
export function rescueSunProjection(){const center=new T.Vector3(10,0,15),camera=new T.Camera();camera.position.copy(center).add(new T.Vector3(9,19,-10));camera.lookAt(center);camera.updateMatrixWorld(true);camera.projectionMatrix.set(2/17,0,0,0,0,2/14,0,0,0,0,-2/40,-1,0,0,0,1);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();return{camera,matrix:new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),span:[1/17,1/14]}}
export async function rescueProbes(source,catalog){let bytes;try{bytes=await checkedAsset(source,catalog,'rescue/meadow.bin')}catch{bytes=new Uint8Array(80*80*16*4).fill(127)}if(bytes.length!==80*80*16*4)throw Error('Invalid native rescue light-volume dimensions');const t=new T.Data3DTexture(bytes,80,80,16);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t}
// Keep every triangle, including distant terrain. Group original indices by
// spatial cell and retain shared vertex attributes; frustum culling replaces
// the old fixed scissors/triangle subsampling and does not alter authored art.
export function rescueGroundBatches(c,vertices,indexBytes,cell=6){
 const n=c.stride/20;if(vertices.byteLength!==c.stride||indexBytes.byteLength!==c.count*4||c.count%3)throw Error('Invalid rescue ground span');
 const d=new DataView(vertices.buffer,vertices.byteOffset,vertices.byteLength),ix=new DataView(indexBytes.buffer,indexBytes.byteOffset,indexBytes.byteLength),p=new Float32Array(n*3),norm=new Float32Array(n*3),color=new Float32Array(n*3),uv=new Float32Array(n*2),trees=new Float32Array(n);
 for(let i=0;i<n;i++){const o=i*20;for(let k=0;k<3;k++){p[i*3+k]=d.getInt16(o+k*2,true)/768;norm[i*3+k]=d.getUint8(o+10+k)-128;color[i*3+k]=(d.getUint8(o+14+k)/160)**2}const l=Math.hypot(norm[i*3],norm[i*3+1],norm[i*3+2])||1;for(let k=0;k<3;k++)norm[i*3+k]/=l;uv[i*2]=d.getInt16(o+6,true)/1024;uv[i*2+1]=d.getInt16(o+8,true)/1024;trees[i]=d.getUint8(o+17)}
 const shared={position:new T.BufferAttribute(p,3),normal:new T.BufferAttribute(norm,3),color:new T.BufferAttribute(color,3),uv:new T.BufferAttribute(uv,2),tree:new T.BufferAttribute(trees,1)},groups=new Map();
 for(let i=0;i<c.count;i+=3){const a=ix.getUint32(i*4,true),b=ix.getUint32((i+1)*4,true),q=ix.getUint32((i+2)*4,true);if(a>=n||b>=n||q>=n)throw Error('Native rescue index outside vertex span');const x=Math.floor((p[3*a]+p[3*b]+p[3*q])/(3*cell)),z=Math.floor((p[3*a+2]+p[3*b+2]+p[3*q+2])/(3*cell)),k=x+':'+z;let g=groups.get(k);if(!g){g={idx:[],lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]};groups.set(k,g)}g.idx.push(a,b,q);for(const v of [a,b,q])for(let j=0;j<3;j++){g.lo[j]=Math.min(g.lo[j],p[v*3+j]);g.hi[j]=Math.max(g.hi[j],p[v*3+j])}}
 return Array.from(groups.values(),c=>{const g=new T.BufferGeometry();for(const [key,attr]of Object.entries(shared))g.setAttribute(key,attr);g.setIndex(new T.BufferAttribute(Uint32Array.from(c.idx),1));g.boundingBox=new T.Box3(new T.Vector3(...c.lo),new T.Vector3(...c.hi));g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());return g})
}
const vertex=`
#include <common>
#include <skinning_pars_vertex>
uniform vec2 eyeUV;uniform float kind,actor,action,casting,clock;uniform vec4 impactSource,impactImpulse,pressureDirection,pressureFronts[3],tracks[8];attribute float tree;
void gust(inout vec3 p,bool enabled){vec2 push=vec2(0);float flatten=0.;if(enabled){for(int i=0;i<8;i++){vec4 t=tracks[i];vec2 diff=p.xz-t.xy;float r=length(diff),force=t.z*(1.-smoothstep(.04,max(.05,t.w),r));push+=diff/max(.02,r)*max(0.,force-flatten);flatten=max(force,flatten);}if(pressureDirection.w>0.)for(int i=0;i<3;i++){vec2 diff=p.xz-pressureFronts[i].xz;float x=dot(diff,pressureDirection.xz);vec2 side=diff-x*pressureDirection.xz;float phase=x+.32*dot(side,side),g=pressureFronts[i].w*exp2(-10.*phase*phase-dot(side,side));push+=g*(1.85*pressureDirection.xz+side);flatten=max(flatten,.78*g);}}p.xz+=p.y*push;p.y*=1.-.84*flatten;}
void kick(inout vec3 p){vec2 outward=p.xz-impactSource.xz;float r=length(outward),t=impactSource.w-1.-7.*r,k=smoothstep(0.,3.,t)*exp2(-max(t,0.)*.18),bend=k*(1.-smoothstep(.38,1.67,r))*impactImpulse.w;p.xz+=outward/max(.06,r)*p.y*bend*1.34;p.y*=1.-.58*bend;}
varying vec3 world,norm,pigment;varying vec2 tex;varying float marker;
void main(){
 #include <beginnormal_vertex>
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 if(actor==410.){float stride=smoothstep(.07,.19,abs(transformed.x))*(1.-smoothstep(.2,.81,transformed.y));transformed.z+=stride*sign(transformed.x)*(.09+.11*action);transformed.y-=smoothstep(.04,.78,transformed.y)*.045*action;transformed.z+=smoothstep(.13,1.34,transformed.y)*.13*action;}
 if(kind==12.&&action>0.&&color.r>4.*color.g){float a=-1.42*action;mat2 hinge=mat2(cos(a),sin(a),-sin(a),cos(a));transformed.yz=hinge*(transformed.yz+vec2(0,.11))-vec2(0,.11);objectNormal.yz=hinge*objectNormal.yz;}
 world=(modelMatrix*vec4(transformed,1.)).xyz;
 if(actor==0.&&casting==0.){bool grass=kind==10.&&world.y>.001&&world.z>12.6;if(grass)gust(world,abs(world.x-10.)<3.8&&abs(world.z-15.)<2.8);if((grass||kind==1.)&&impactSource.w>0.&&world.y>.001)kick(world);if(kind==2.)world.x+=smoothstep(.16,2.,world.y)*.041*sin(clock*1.45+world.x*.97+world.z*.71);}
 norm=normalize(mat3(modelMatrix)*objectNormal);pigment=color;tex=uv+eyeUV;marker=tree;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const fragment=`
uniform sampler2D paint;uniform highp sampler3D probes;uniform sampler2DShadow shadow;uniform mat4 sunMatrix;uniform vec2 sunSpan,hero;uniform float shadowResolution,hasTexture,actor,kind,lift,scale,flash;uniform vec4 contacts[4],impactSource,impactImpulse,impactTint,pressureDirection,pressureFronts[3];
varying vec3 world,norm,pigment;varying vec2 tex;varying float marker;
out vec4 fragColor;
#define gl_FragColor fragColor
float sat(float x){return clamp(x,0.,1.);}
float rimNoise(vec2 p){vec2 i=floor(p),u=p-i;u=u*u*(3.-2.*u);vec4 h=fract(sin(vec4(0,1,57,58)+i.x+57.*i.y)*43758.55);return mix(mix(h.x,h.y,u.x),mix(h.z,h.w,u.x),u.y);}
float standing(vec2 p){float o=0.;for(int i=0;i<4;i++){vec2 d=p-contacts[i].xy;o=max(o,contacts[i].w*exp(-dot(d,d)*contacts[i].z));}return o;}
float sunlight(vec3 p){vec3 q=(sunMatrix*vec4(p+vec3(0,.017,0),1.)).xyz;vec2 st=q.xy*.5+.5;if(any(lessThan(st,vec2(0)))||any(greaterThan(st,vec2(1))))return 1.;float z=q.z*.5+.5-.00048;float v=1./shadowResolution;vec2 o=clamp(sunSpan*.017,vec2(v),vec2(2.*v)),dx=vec2(o.x,0),dy=vec2(0,o.y);float s=4.*texture(shadow,vec3(st,z))+2.*(texture(shadow,vec3(st+dx,z))+texture(shadow,vec3(st-dx,z))+texture(shadow,vec3(st+dy,z))+texture(shadow,vec3(st-dy,z)))+texture(shadow,vec3(st+o,z))+texture(shadow,vec3(st-o,z))+texture(shadow,vec3(st+dx-dy,z))+texture(shadow,vec3(st-dx+dy,z));return s/16.;}
vec3 grade(vec3 c){return min(c,vec3(.68))+.32*(1.-exp(-max(c-.68,0.)/.32));}
vec3 meadowGround(vec3 c,vec3 p,vec3 n,float sun,vec4 gi,float skyLight){vec3 light=vec3(.86,.91,0);float fade=smoothstep(0.,.19,length(max(abs((p.xz+.5)/20.-.5)-.5,0.)));light=mix(light,vec3(.87,.81,.01),fade);float visibility=mix(light.x,min(light.x,sun),mix(.42,.93,fade)),day=.83*smoothstep(.381,.606,visibility)+.17*visibility;vec3 cool=c*(vec3(.30,.41,.50)+vec3(.12,.045,.01)*light.x)+c*c*vec3(.05,.04,.02),gold=c*vec3(1.113,1.031,.778)+vec3(.04,.03,.012);
 if(kind==10.){day=sun;cool=c*vec3(.19,.45,.69)*skyLight+vec3(.005,.017,.039)+gi.g*c*vec3(.12,.12,.03);gold=c*vec3(1.39,1.14,.69)*(.78+.31*sat(n.y))+cool*.27;}
 return mix(cool*(.675+.36*light.y),gold,day)*(1.-standing(p.xz)*vec3(1,.92,.73));}
vec3 meadowActor(vec3 c,vec3 p,vec3 n,float sun,vec4 gi,float skyLight){vec3 V=normalize(cameraPosition-p),L=normalize(vec3(9,19,-10));float d=dot(n,L),wrap=smoothstep(-.52,.78,d),sky=n.y*.5+.5;vec3 ambient=mix(vec3(.22,.24,.23),vec3(.50,.65,.94)*skyLight,sky)+gi.g*vec3(.39,.46,.13)*(1.-sky),key=vec3(1.38,1.10,.68)*sun*(.12+.88*wrap),diffuse=c*(ambient+key);float edge=pow(sat(1.-dot(n,V)),3.),rim=edge*smoothstep(-.31,.74,d)*(.46+.54*sun),sheen=pow(sat(dot(n,normalize(V+L))),22.)*sun,localY=max(0.,(p.y-lift)/max(.001,scale)),low=1.-smoothstep(.01,.38,localY);return diffuse*(1.-.34*low)+vec3(.035,.058,.017)*low+vec3(.44,.33,.15)*rim+vec3(.09,.074,.049)*sheen;}
vec3 meadowLit(vec3 unshaded,vec3 p,vec3 n,float sun,vec4 gi,float skyLight){vec3 L=normalize(vec3(9,19,-10));float l=dot(n,L),rim=smoothstep(.64,.81,1.-abs(dot(n,normalize(cameraPosition-p))));vec3 ambient=vec3(.37,.46,.66)*skyLight*(.73+.27*n.y)+vec3(.24,.32,.09)*gi.g*(.5-.5*n.y),key=vec3(1.56,1.24,.83)*sun*smoothstep(-.35,.75,l);return unshaded*(ambient+key)+vec3(.013,.017,.027)+vec3(.29,.21,.11)*rim*sun*sat(l+.41);}
// Original Meadow.metal camera-ray impactLight and pressureWave functions.
vec3 impactLight(vec3 base,vec3 p,vec3 n){float age=impactSource.w-1.;vec3 delta=impactSource.xyz-p,ray=normalize(cameraPosition-p);float along=dot(delta,ray);vec3 lateral=delta-ray*along;float d2=dot(lateral,lateral),radius2=dot(delta,delta);vec3 amber=impactTint.rgb;float flash=.86*exp2(-age*.39)*min(impactImpulse.w,1.25),light=.21+.79*sat(dot(n,delta*inversesqrt(.0001+radius2)));vec3 c=base+amber*(.21+base)*light*flash*(1.64/(.29+radius2*4.7));float u=sat(age/13.),radius=(.165+.68*u*(2.-u))*impactImpulse.w,r=sqrt(d2+.000001),shell=r-radius,fade=(1.-u)*(1.-u)*smoothstep(-.15,.03,along),facing=dot(lateral/r,impactImpulse.xyz),arc=smoothstep(.13,.91,abs(facing)),rim=exp2(-abs(shell)*84.)*.83+exp2(-abs(shell+.033)*21.)*.21;c+=vec3(1,.87,.49)*fade*rim*arc;float glow=flash*smoothstep(-.36,-.025,along);c+=glow*(amber*(.49*exp2(-d2*12.)+2.21*exp2(-d2*58.))+vec3(2.6,2.1,1.34)*exp2(-d2*112.));return c;}
vec3 pressureWave(vec3 c,vec3 p){for(int i=0;i<3;i++){vec3 d=p-pressureFronts[i].xyz;float axial=dot(d,pressureDirection.xyz),lateral=max(0.,dot(d,d)-axial*axial),band=axial+.32*lateral,energy=pressureFronts[i].w*exp2(-16.*band*band-1.7*lateral);c+=energy*(impactTint.w>0.?impactTint.rgb:vec3(.12,.42,.64));}return c;}
void main(){vec3 p=world,n=normalize(norm);vec4 sampleColor=hasTexture>0.?texture(paint,tex):vec4(1);
 // Native Field.metal cut for eye.w > 1, the rescue/battle authored set.
 // The foreground rock and branches must not cover a close camera angle.
 if(actor==0.&&kind==0.&&(p.z>16.1||(p.x>12.6&&p.z>11.9)))discard;
 if(actor==0.&&kind==0.&&abs(p.z-13.23)<.45&&p.y<.5&&abs(p.x-10.)<2.7)discard;
 if((kind==2.||kind==8.)&&sampleColor.a<.45)discard;
 if(kind==2.)sampleColor.rgb=min(sampleColor.rgb/max(sampleColor.a,.2),vec3(1));
 if(actor==0.&&marker>.5){vec2 q=p.xz+p.y*vec2(.7,.4);float radius=1.02+.62*rimNoise(q*4.3)+.24*rimNoise(q*13.+5.),reach=(cameraPosition.z-hero.y)/(cameraPosition.y-1.);if(p.y>1.2&&length(vec2(p.x-hero.x,p.z-hero.y-(p.y-1.)*reach))<radius)discard;if(distance(cameraPosition,p)<3.4)discard;}
 vec3 c=pigment*sampleColor.rgb;bool creature=kind==8.&&actor>255.&&actor<400.;vec4 gi=texture(probes,(p.xzy-vec3(4,9,0))/vec3(12,12,3.2));float sun=sunlight(p)*(.37+.63*gi.b),skyLight=(.22+gi.r*1.14)*(1.-.68*gi.a);
 if(kind==10.||kind==1.||kind==6.||kind==7.)c=meadowGround(c,p,n,sun,gi,skyLight);
 else if(kind==12.){vec3 view=normalize(cameraPosition-p),key=normalize(vec3(9,19,-10));float highlight=pow(sat(dot(n,normalize(view+key))),54.),fres=pow(1.-sat(dot(n,view)),3.);c=c*(.32*skyLight+1.1*sun*smoothstep(-.3,.45,dot(n,key)))+highlight*sun*1.6;c+=vec3(.12,.17,.05)*gi.g*(1.-n.y)*.45;c+=vec3(.19,.31,.45)*fres*skyLight;c+=vec3(.28,.43,.58)*fres;c+=flash*vec3(.42,.69,1.24);}
 else if(creature)c=meadowActor(c,p,n,sun,gi,skyLight);
 else{c=meadowLit(c,p,n,sun,gi,skyLight);if(kind==11.||kind==0.){c+=vec3(.015,.046,.061)*(.72+.28*n.y)+vec3(.12,.15,.018)*max(0.,n.y)*gi.b;}if(kind==11.)c=mix(c*(.84+.24*n.y+.13*n.x)+vec3(.045,.063,.008)*smoothstep(.5,.8,n.y),vec3(.42,.69,.79),.04+.29*smoothstep(4.,12.,15.-p.z));}
 if(creature&&(impactSource.w==0.||impactSource.w>28.))c=mix(c,vec3(1,.84,.58),flash*.68);if(impactSource.w>0.&&impactSource.w<15.)c=impactLight(c,p,n);if(pressureDirection.w>0.&&(kind==10.||creature))c=pressureWave(c,p);
 float away=distance(p.xz,cameraPosition.xz),wash=.20*smoothstep(24.,46.,away)+.32*smoothstep(52.,120.,away);c=grade(mix(c,vec3(.40,.66,.95),wash));gl_FragColor=vec4(c,creature?1.:0.);
 #include <colorspace_fragment>
}`;
const shadowFragment=`varying vec2 tex;uniform sampler2D paint;uniform float kind,hasTexture;out vec4 fragColor;void main(){if(kind==2.&&hasTexture>0.&&texture(paint,tex).a<.45)discard;fragColor=vec4(0.);}`;
export class RescueLighting{
 constructor(renderer,field){
  this.renderer=renderer;this.optics=new RescueOptics(renderer);this.sun=rescueSunProjection();const size=field.software?768:1600;
  const depthTarget=(compare)=>{const t=new T.WebGLRenderTarget(size,size,{depthBuffer:true,stencilBuffer:false});t.depthTexture=new T.DepthTexture(size,size,T.UnsignedShortType);t.depthTexture.compareFunction=compare?T.LessEqualCompare:null;t.depthTexture.minFilter=t.depthTexture.magFilter=compare?T.LinearFilter:T.NearestFilter;return t};this.target=depthTarget(true);this.still=depthTarget(false);this.stillReady=false;
  // Renderer.swift keepsStill: only rigid scenery casts in this fixed meadow.
  // Copy the cached native depth into the moving pass before actor depth.
  this.copyScene=new T.Scene();this.copyCamera=new T.Camera();this.copyMaterial=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:'precision highp float;in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position,1.);}',fragmentShader:'precision highp float;uniform highp sampler2D stillDepth;in vec2 uv;out vec4 color;void main(){gl_FragDepth=texture(stillDepth,uv).r;color=vec4(0.);}',uniforms:{stillDepth:{value:this.still.depthTexture}},depthTest:true,depthWrite:true,depthFunc:T.AlwaysDepth,blending:T.NoBlending});this.copyMesh=new T.Mesh(new T.PlaneGeometry(2,2),this.copyMaterial);this.copyMesh.frustumCulled=false;this.copyScene.add(this.copyMesh);
  this.uniforms={shadow:{value:this.target.depthTexture},shadowResolution:{value:size},sunMatrix:{value:this.sun.matrix},sunSpan:{value:new T.Vector2(...this.sun.span)},hero:{value:new T.Vector2(10,15)},contacts:{value:nativeContacts()},probes:{value:null},impactSource:{value:new T.Vector4(0,0,0,0)},impactImpulse:{value:new T.Vector4(0,0,0,0)},impactTint:{value:new T.Vector4(0,0,0,0)},pressureDirection:{value:new T.Vector4(0,0,0,0)},pressureFronts:{value:Array.from({length:3},()=>new T.Vector4(0,0,0,0))},tracks:{value:Array.from({length:8},()=>new T.Vector4())},clock:{value:0}}
 }
 async init(source,catalog){this.probes=await rescueProbes(source,catalog);this.uniforms.probes.value=this.probes;}
 material(c,paint){const uniforms={...this.uniforms,paint:{value:paint||null},hasTexture:{value:paint?1:0},actor:{value:c.actor},kind:{value:c.material},lift:{value:0},scale:{value:1},flash:{value:0},action:{value:0},casting:{value:0},eyeUV:{value:new T.Vector2()}};const params={glslVersion:T.GLSL3,vertexColors:true,side:T.DoubleSide,vertexShader:vertex,uniforms};return{material:new T.ShaderMaterial({...params,fragmentShader:fragment}),shadow:new T.ShaderMaterial({...params,uniforms:{...uniforms,casting:{value:1}},fragmentShader:shadowFragment})}}
 pose(mesh,pose){const u=mesh.material.uniforms;if(!u)return;u.lift.value=pose.y||0;u.scale.value=pose.scale??1;u.flash.value=pose.flash||0}
 impact(ink,beat,tick=0){const u=this.uniforms,l=ink.impact;u.impactSource.value.set(0,0,0,0);u.impactImpulse.value.set(0,0,0,0);u.impactTint.value.set(0,0,0,0);if(l){u.impactSource.value.set(l.point.x,l.point.y,l.point.z,l.age+1);u.impactImpulse.value.set(l.impulse.x,l.impulse.y,l.impulse.z,l.power);u.impactTint.value.set(...l.tint)}else if(beat?.move==='leer')u.impactTint.value.set(.85,.19,.035,1);else if(beat?.move==='stringShot')u.impactTint.value.set(.38,.73,1,1);u.pressureDirection.value.set(ink.direction?.x||0,ink.direction?.y||0,ink.direction?.z||0,ink.direction?1:0);u.clock.value=tick;for(let i=0;i<8;i++)u.tracks.value[i].set(...(ink.tracks?.[i]||[0,0,0,0]));for(let i=0;i<3;i++){const f=ink.fronts?.[i];u.pressureFronts.value[i].set(f?.point.x||0,f?.point.y||0,f?.point.z||0,f?.power||0)}}
 draw(scene,camera,actors,ink,quiet=false,paired=false){
  if(paired)for(const [i,c] of pairedContacts(actors).entries())this.uniforms.contacts.value[i].set(...c);else resetNativeContacts(this.uniforms.contacts.value,actors);const renderer=this.renderer,background=scene.background,clear=renderer.autoClear;scene.background=null;
  const pass=(still)=>{const swapped=[];scene.traverse(m=>{if(!m.isMesh||!m.userData.nativeShadow)return;swapped.push([m,m.material,m.visible]);if(m.userData.noCast||!!m.userData.staticShadow!==still)m.visible=false;else m.material=m.userData.nativeShadow});renderer.render(scene,this.sun.camera);for(const [m,mat,v]of swapped){m.material=mat;m.visible=v}};
  renderer.autoClear=false;if(!this.stillReady){renderer.setRenderTarget(this.still);renderer.clear();pass(true);this.stillReady=true}
  renderer.setRenderTarget(this.target);renderer.clear();renderer.render(this.copyScene,this.copyCamera);pass(false);renderer.setRenderTarget(null);renderer.autoClear=clear;scene.background=background;this.optics.draw(scene,camera,actors.filter(a=>a.id>=256&&a.id<400),ink,quiet)
 }

 dispose(){this.optics.dispose();this.target.dispose();this.still.dispose();this.copyMesh.geometry.dispose();this.copyMaterial.dispose();this.probes?.dispose()}
}
