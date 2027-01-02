// Translation of Superdream Region.c fieldAwakeningFrame (Magma and Seafloor).
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
export function readAwakening(r,map){
 if(!r||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb||!r.byte(0x03000f2c)||![0x5b18,0x2418].includes(map))return -1;
 const sea=map===0x2418,delta=(r.word(0x03000e48)-(sea?0x08234ea2:0x0823a5a3))>>>0;if(delta>94)return -1;
 const delay=r.half(0x020375c8);
 if(delta===3)return 156-delay;if(delta===13)return 223-delay;if(delta===67)return 660-delay;if(delta===94)return 731-delay;
 let blend=0,expand=0,shake=0;
 for(let i=0;i<16;i++){const t=0x03005e00+i*40;if(!r.byte(t+4))continue;switch(r.word(t)){case 0x080b0319:blend=t+8;break;case 0x080afecd:expand=t+8;break;case 0x081395bd:shake=t+8;break}}
 if(delta===0||delta===10){if(!blend||r.half(blend+2)!==Number(!sea))return -1;if(!expand)return delta===0?0:r.half(blend)===3?162:161;return r.half(expand+6)-Number(r.half(expand)!==1)}
 if(delta===23||delta===61){const start=sea?0x08235040:0x0823a672;let step=0;for(let i=0;i<16;i++){const cmd=(r.word(0x02039d8c+i*4)-start)>>>0;if(delta===23&&cmd>=1&&cmd<=10||delta===61&&(cmd===12||cmd===13)){step=cmd;break}}if(!step)return -1;
  for(let i=0;i<16;i++){const o=0x02037350+i*36;if(!(r.byte(o)&1)||r.byte(o+8)!==1||r.byte(o+5)!==(sea?197:198))continue;const slot=r.byte(o+4);if(slot>=64)return -1;const sprite=0x02020630+slot*68,status=r.half(sprite+50);if(!status)return(delta===23?414:654)+Number(r.byte(0x03000e41)===1);if(delta===61)return 650+(step-12)*2+Number(status===2);const begin=[0,224,240,256,287,303,319,335,366,382,398],sub=step===3||step===7?r.half(sprite+54)-1:15-r.half(sprite+52);return begin[step]+sub}
 }
 if(delta===27){if(!blend)return 609;if(r.half(blend)===5)return 608;const dim=r.half(0x04000052)&31,half=2*(12-dim)+Number(r.half(blend+10)===0);return 416+8*half+8-r.half(blend+8)}
 if(delta===51||delta===91){const start=delta===51?610:661;if(!shake)return start+39;return start+5*(8-r.half(shake+4))+r.half(shake+2)-1}
 return -1
}

// Native Awakening.swift and FieldLegend.swift pack-rig branch, Groudon.
import * as T from './vendor/three/three.module.min.js';
import {InkGeometry} from './emerald-rescue-ink.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=V(0,1,0),pi=Math.PI,sin=Math.sin,cos=Math.cos;
const ramp=(t,a,b)=>{const q=Math.min(1,Math.max(0,(t-a)/(b-a)));return q*q*(3-2*q)};
const bell=(t,a,b,c)=>ramp(t,a,b)*(1-ramp(t,b,c));
const basin=V(16,0,17),trainer=V(16,0,21),hero=V(15,0,21);
export function groudonSignal(t,quiet=false){
 const r=(a,b)=>ramp(t,a,b),p=(a,b,c)=>bell(t,a,b,c),envelope=p(0,63,106)+p(106,157,199),opening=p(136,156,184),cry=r(438,467)*(1-r(504,578)),launch=p(595,645,703),orbital=r(1,49)*(1-r(114,179)),stride=r(254,288)+r(333,367),accent=opening+p(275,286,308)+p(354,365,387)+p(446,465,499)+p(639,654,679),raise=r(0,63),arc=r(72,143),orb=trainer.clone().add(V(.32-.26*arc,1.11+.89*raise,-.31)).lerp(basin.clone().add(V(0,1.81,1.36)),arc).addScaledVector(up,.3*sin(pi*arc)),recoil=.55*r(561,612),flight=r(628,661),origin=basin.clone().add(V(0,0,stride-recoil-(3.43-recoil)*flight*flight)),crest=origin.clone().add(V(0,1.59+.62*cry,1.03));
 const flare=orbital*(.88+.39*envelope),outburst=.8*opening+.63*cry+.82*launch+.31*accent;
 return {r,p,envelope,opening,cry,launch,orbital,stride,accent,orb,origin,crest,flare,fronts:[[...orb,flare],[...crest,outburst*(quiet?.44:1)],[r(0,51)*(1-r(667,730)),r(137,281)*(1-r(646,676)),launch,cry]]}
}
export function groudonPose(t,clock=t,awake=false){
 const r=(a,b)=>ramp(t,a,b),p=(a,b,c)=>bell(t,a,b,c),stand=r(140,213),inhale=p(389,430,462),wind=p(546,609,641),dive=awake?0:r(625,656),roar=r(438,465)*(1-r(504,564)),left=p(254,271,288),right=p(333,350,367),crouch=.81*(1-stand)+.51*wind+.20*inhale,lean=.29*(1-stand)+.23*inhale-.28*roar+.34*wind,twist=(right-left)*.32+.14*sin(clock*.035)*stand,jaw=.83*roar+.24*p(169,202,235),nod=.22*(1-stand)-.24*stand-.06*roar+.13*wind,look=(.16*sin(clock*.024)-.15*p(162,282,422))*stand,arm=.05+.9*roar-.15*inhale+.24*stand,spread=(.06+.36*roar+.12*stand)*.83,tail=-.17-.38*wind,sway=.28*sin(clock*.024)+(left-right)*.49;
 const angles={Chest:[lean*.68,twist*.6,0],Head:[nod-.3*jaw,look,0],Jaw:[jaw,0,0],Tail:[tail,sway,0]};
 for(const [i,side] of ['L','R'].entries()){const a=arm+.45*(i===0?right:left),step=i===0?left:right;angles[side+'Shoulder']=[-a*.52,0,i===0?spread:-spread];angles[side+'Elbow']=[-a*.27,0,0];angles[side+'Hip']=[-.55*step-.47*crouch,0,0];angles[side+'Hock']=[.67*step+.86*crouch,0,0]}
 const eye=t<155?[0,.5]:t<163?[0,.25]:roar>.3?[.5,0]:[0,0];
 return {angles,offset:[0,-.25*crouch,0],scale:.9,lift:-.36*(1-stand)-.16*wind+.12*p(609,625,637)-4.17*dive*dive,eye};
}
export function groudonPalette(joints,t,clock=t,awake=false){
 if(!joints?.length||joints.length!==19||joints[0].name!=='Root'||joints.some((j,i)=>j.parent<-1||j.parent>=i))return null;
 const p=groudonPose(t,clock,awake),result=[];
 for(const j of joints){const [x,y,z]=p.angles[j.name]||[0,0,0],q=new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),pivot=V(...j.pivot),m=new T.Matrix4().makeRotationFromQuaternion(q),translation=pivot.clone().sub(pivot.clone().applyQuaternion(q));if(j.parent<0)translation.add(V(...p.offset));m.setPosition(translation);result.push(j.parent<0?m:result[j.parent].clone().multiply(m))}
 return result
}
// Live object IDs 7/1 correspond to Swift 1007/1001. The pack actor
// remains one continuous slot during the native object swap.
export function groudonStage(s,actors,catalog){
 if(s.id!==0x5b18||!catalog.entries['dex/405/scene.bin']||!catalog.entries['dex/405/scene.json'])return actors;
 const active=s.awakening>=0,t=s.awakening,old=actors.find(a=>a.id===7&&a.graphic===206),fresh=actors.find(a=>a.id===1&&a.graphic===198);
 if(!active&&!old&&!fresh)return actors;
 const signal=active?groudonSignal(t):null,seam=active?signal.r(137,184):0;
 let result=actors.filter(a=>!(a.id===7&&a.graphic===206)&&!(a.id===1&&a.graphic===198));
 if(active){result=result.map(a=>a.id===6?{...a,tilt:-.093*signal.orbital+.048*signal.cry,lift:.024*sin(pi*signal.orbital)}:a.id===255?{...a,tilt:-.064*signal.cry,lift:.023*signal.accent}:a);if(t>=656)return result}
 const awake=!active&&!!fresh,age=active?t:awake?1000:0,clock=active?t:0,base=active?(seam>0?fresh||old:old||fresh):fresh||old,origin=active&&seam>0?signal.origin:base?V(base.px,0,base.pz):basin,
 yaw=active&&seam>0&&t>140?pi*signal.r(592,645)-.07*sin(pi*signal.stride):0,pose=groudonPose(age,clock,awake);
 return [...result,{...base,id:1,mapId:s.id,graphic:198,asset:'dex/405',px:origin.x,pz:origin.z,scale:pose.scale,lift:pose.lift,tilt:0,yaw,legend:true,legendTime:age,legendClock:clock,legendAwake:awake,eye:pose.eye}]
}
export function groudonCamera(camera,aspect,t,quiet=false){
 if(t<0||aspect<=0)return false;const {r,p,cry,launch,accent,origin}=groudonSignal(t,quiet),blend=r(0,78)*(1-r(661,731))*(quiet?.44:1);if(blend<=0)return false;
 const clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),e=clip.elements,axis=V(-e[3],-e[7],-e[11]),lens=Math.hypot(e[1],e[5],e[9]),distance=new T.Vector4(14, .96,20.36,1).set(hero.x,.96,hero.z-.64,1).applyMatrix4(clip).w,base=camera.position.clone().addScaledVector(axis,-distance),push=r(69,164),stand=r(151,236),close=p(330,436,532),advance=r(217,351),exit=r(571,663),lead=trainer.clone().add(hero).multiplyScalar(.5).add(V(0,1.1,-.79)),height=1.53+.38*cry-.32*exit,root=basin.clone().add(V(0,height,.64+(origin.z-basin.z)*(1-exit))),target=lead.lerp(root,push),tremor=quiet?0:.02*(accent+.68*cry+.86*launch),aim=base.lerp(target,blend).addScaledVector(V(sin(t*1.74),cos(t*2.37),0),tremor),pitch=.59-.088*push-.117*stand-.126*close+.31*exit,pan=blend*(.46-1.14*r(42,262)+1.37*r(252,509)-.94*exit),tilt=Math.asin(axis.y)+(pitch-Math.asin(axis.y))*blend,bank=r(259,363)*(1-r(615,672)),span=6.82+.64*push-1.41*advance-.54*close+2.47*exit-1.88*bank,radius=distance+(span-distance)*blend,zoom=lens+((2.56-.25*advance-.61*bank)*Math.min(1,Math.sqrt(aspect/.86))-lens)*blend;
 const z=V(sin(pan)*cos(tilt),sin(tilt),cos(pan)*cos(tilt));camera.position.copy(aim).addScaledVector(z,radius);camera.lookAt(aim);camera.projectionMatrix.set(zoom/aspect,0,0,0,0,zoom,0,0,0,0,-1.002,-.1,0,0,-1,0);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld(true);return true
}
export function groudonInk(t,eye,quiet=false){
 const g=new InkGeometry();if(t<0||quiet)return g;const s=groudonSignal(t),{orbital,envelope,orb,flare}=s,orbDye=V(.048,.29,1),bodyDye=V(1,.24,.028);
 if(orbital>0)for(let j=0;j<3;j++){const radius=(.39+j*.14+.19*envelope)*orbital,phase=t*(.065+j*.024)+j*2.61,a=V(cos(phase*.42),0,sin(phase*.42)),b=up.clone().multiplyScalar(cos(j+.45)).addScaledVector(a.clone().cross(up),sin(j+.45)),points=[],widths=[];for(let i=0;i<=38;i++){const u=i/38,q=phase+4.7*u,dir=a.clone().multiplyScalar(cos(q)).addScaledVector(b,sin(q));points.push(orb.clone().addScaledVector(dir,radius));widths.push(dir.multiplyScalar(.009+u*.024))}g.strip(points,widths,[...orbDye,flare],1)}
 for(const [begin,source,energy] of [[145,basin,1.4],[277,basin.clone().add(V(.41,0,1)),.62],[357,basin.clone().add(V(-.42,0,2)),.67],[453,basin.clone().add(V(0,0,2)),1.36],[632,basin,1.72]]){const age=(t-begin)/78;if(age<=0||age>=1)continue;const radius=(.54+2.7*age*(2-age))*energy,edge=4*age*(1-age);for(let j=0;j<7;j++){const angle=j*.8976+begin*.31,points=[],widths=[];for(let i=0;i<=15;i++){const u=i/15,a=angle+.92*u,radial=V(cos(a),0,sin(a)),curl=sin(6.28*u+t*.057+angle)*edge,q=radius+.07*curl,h=.19+.36*edge*edge+.12*curl;points.push(source.clone().addScaledVector(radial,q).addScaledVector(up,h));widths.push(up.clone().addScaledVector(radial,.62).multiplyScalar(.035+.11*edge*(1-u)))}g.strip(points,widths,[...bodyDye,1.36*edge*(1-age)],1)}
 for(let n=0;n<67;n++){const phase=n*2.39996+begin,dt=age*(1.18+.42*cos(phase))-.16*(1+sin(n*4.55));if(dt<=0||dt>=1)continue;const dir=V(sin(phase),0,cos(phase)),r=.49+dt*energy*(2+.69*sin(n*1.73)),speed=energy*(3.9+2.8*cos(n*5.79)),lift=dt*(1-dt)*speed,p=source.clone().addScaledVector(dir,r).addScaledVector(up,.18+lift),bend=dir.clone().multiplyScalar(.05).addScaledVector(up,(1-2*dt)*speed*.025),view=eye.clone().sub(p).normalize(),width=(.012+.007*cos(phase))*Math.min(1,4*(1-dt)),w=view.cross(bend).normalize().multiplyScalar(width),cold=bodyDye.clone().multiplyScalar(.19),hot=bodyDye.clone().multiplyScalar(.56).addScalar(.39);g.quad(p.clone().sub(bend),p.clone().sub(w),p.clone().add(bend),p.clone().add(w),[...cold,.8],[...hot,.94])}}
 return g
}
// Awakening.pressure and Meadow/Post.metal radial displacement. Screen UV
// is bottom-up in WebGL, so the projected center's y is not inverted.
export function groudonPressure(t,camera,quiet=false){
 if(t<0||quiet)return [0,0,0,0];const {origin,crest}=groudonSignal(t),clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 for(const [tick,center,strength] of [[153,crest,.41],[286,origin,.24],[365,origin,.26],[461,crest,.73],[491,crest,.38],[649,basin,.58]]){const age=(t-tick)/29;if(age<0||age>1)continue;const q=new T.Vector4(...center,1).applyMatrix4(clip);if(q.w<=0)return [0,0,0,0];return [.5+.5*q.x/q.w,.5+.5*q.y/q.w,.021+.7*age*(2-age),strength*(1-age)*(1-age)]}return [0,0,0,0]
}
export const PRESSURE_VERTEX='in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position,1.);}';
export const PRESSURE_FRAGMENT='precision highp float;uniform sampler2D picture;uniform vec4 wave;uniform float aspect;in vec2 uv;out vec4 fragColor;void main(){vec2 offset=uv-wave.xy;float r=length(offset*vec2(aspect,1.));float band=(r-wave.z)/max(.006,.19*wave.z);float displacement=.062*wave.w*band*exp2(-band*band);vec2 st=uv+offset*(displacement/max(.001,r));vec3 c=texture(picture,st).rgb;fragColor=vec4(mix(1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,12.92*c,lessThanEqual(c,vec3(.0031308))),1.);}';
export class AwakeningPressure{
 constructor(renderer){this.renderer=renderer;this.target=new T.WebGLRenderTarget(2,2);this.scene=new T.Scene();this.camera=new T.Camera();this.mat=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,vertexShader:PRESSURE_VERTEX,fragmentShader:PRESSURE_FRAGMENT,uniforms:{picture:{value:this.target.texture},wave:{value:new T.Vector4()},aspect:{value:1}}});this.mesh=new T.Mesh(new T.PlaneGeometry(2,2),this.mat);this.mesh.frustumCulled=false;this.scene.add(this.mesh)}
 draw(scene,camera,t,quiet=false){const wave=groudonPressure(t,camera,quiet),r=this.renderer;if(!wave[3]){r.render(scene,camera);return}const size=r.getDrawingBufferSize(new T.Vector2());this.target.setSize(size.x,size.y);this.mat.uniforms.wave.value.set(...wave);this.mat.uniforms.aspect.value=size.x/size.y;r.setRenderTarget(this.target);r.clear();r.render(scene,camera);r.setRenderTarget(null);r.render(this.scene,this.camera)}
 dispose(){this.target.dispose();this.mat.dispose();this.mesh.geometry.dispose()}
}
