// Translation of Superdream Region.c fieldAwakeningFrame (Magma and Seafloor).
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
export function readAwakening(r,map){
 if(!r||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb||!r.byte(0x03000f2c)||![0x5b18,0x2418,0x5518].includes(map))return -1;
 if(map===0x5518)return summitAction(r);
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

// Region.c summitAction: native virtual camera, sprite, shake and text waits.
export function summitAction(r){
 const pc=r.word(0x03000e48);let cursor=r.word(0x02039d98),camera=false;
 switch(pc){
 case 0x0823972c:return 1040-r.half(0x020375c8);case 0x0823972d:return 1041;
 case 0x082397b4:cursor=r.word(0x02039d94);camera=true;break;
 case 0x082397c1:case 0x08239808:break;case 0x082397c2:return 345;
 case 0x082397df:case 0x082397fd:{const start=pc===0x082397df?347:374,period=pc===0x082397df?3:5;for(let i=0;i<16;i++){const task=0x03005e00+40*i;if(!r.byte(task+4)||r.word(task)!==0x081395bd)continue;const left=r.half(task+12),sub=r.half(task+10);if(left>0&&left<=8&&sub<=period)return start+(8-left)*period+sub-1}return start+period*8-1}
 case 0x082397e0:return 371;case 0x082397fe:return 414;case 0x08271330:case 0x08271331:return r.word(0x03000e4c)===0x08239813?538:-1;case 0x08239817:return 647-r.half(0x020375c8);case 0x08239826:camera=true;break;default:return -1}
 for(let i=0;i<16;i++){const obj=0x02037350+36*i;if(!(r.byte(obj)&1)||r.byte(obj+8)!==(camera?127:1))continue;const slot=r.byte(obj+4);if(slot>=64)return -1;const sprite=0x02020630+68*slot,left=r.half(sprite+52),moved=r.half(sprite+54);
 if(camera){const step=(cursor-(pc===0x082397b4?0x08239859:0x0823985d))>>>0;if(step>2||moved<1||moved>31)return -1;return (pc===0x082397b4?0:648)+31*step+moved-1}
 if(pc===0x082397c1){const step=(cursor-0x0823983b)>>>0;if(step>15||left>15)return -1;return 110+16*step-(step>=1?8:0)-left}
 const step=(cursor-0x0823984c)>>>0,holds=[471,487,495,511,519];if(step<5&&left<=15)return holds[step]-left;if(step>11)return -1;const speed=r.half(sprite+56);if(speed<1||speed>4)return -1;return (step===5?519:523+2*(step-6))+speed
 }return -1
}
// Native Awakening.swift and FieldLegend.swift pack-rig branch, Groudon.
import * as T from './vendor/three/three.module.min.js';
import {InkGeometry} from './emerald-rescue-ink.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=V(0,1,0),pi=Math.PI,sin=Math.sin,cos=Math.cos;
const ramp=(t,a,b)=>{const q=Math.min(1,Math.max(0,(t-a)/(b-a)));return q*q*(3-2*q)};
const bell=(t,a,b,c)=>ramp(t,a,b)*(1-ramp(t,b,c));
const basin=V(16,0,17),trainer=V(16,0,21),hero=V(15,0,21);
export function groudonSignal(t,quiet=false,sea=false){
 const basin=sea?V(17,0,38):V(16,0,17),trainer=basin.clone().add(V(sea?-1:0,0,4)),side=sea?-1:1;
 const r=(a,b)=>ramp(t,a,b),p=(a,b,c)=>bell(t,a,b,c),envelope=p(0,63,106)+p(106,157,199),opening=p(136,156,184),cry=r(438,467)*(1-r(504,578)),launch=p(595,645,703),orbital=r(1,49)*(1-r(114,179)),stride=r(254,288)+r(333,367),accent=opening+p(275,286,308)+p(354,365,387)+p(446,465,499)+p(639,654,679),raise=r(0,63),arc=r(72,143),orb=trainer.clone().add(V(side*(.32-.26*arc),1.11+.89*raise,-.31)).lerp(basin.clone().add(V(0,sea?1.22:1.81,1.36)),arc).addScaledVector(up,.3*sin(pi*arc)),recoil=(sea?.84:.55)*r(561,612),flight=r(628,661),origin=basin.clone().add(V(0,0,stride-recoil-(3.43-recoil)*flight*flight)),crest=origin.clone().add(V(0,(sea?.72+.58*cry:1.59+.62*cry),sea?1.29:1.03));
 const flare=orbital*(.88+.39*envelope),outburst=.8*opening+.63*cry+.82*launch+.31*accent;
 const settle=sea?1-r(656,696):1,head=sea&&t<136?crest.clone().lerp(orb,.5*(1-r(98,136))):crest;return {r,p,envelope,opening,cry,launch,orbital,stride,accent,orb,origin,crest,flare,fronts:[[...orb,flare],[...head,outburst*(quiet?.44:1)*settle],[r(0,51)*(1-r(667,730))*settle,r(137,281)*(1-r(646,676)),launch,cry]]}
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
 return transformPalette(joints,groudonPose(t,clock,awake));
}
function transformPalette(joints,p){const result=[];
 for(const j of joints){const [x,y,z]=p.angles[j.name]||[0,0,0],q=new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),pivot=V(...j.pivot),m=new T.Matrix4().makeRotationFromQuaternion(q),translation=pivot.clone().sub(pivot.clone().applyQuaternion(q));if(j.parent<0)translation.add(V(...p.offset));m.setPosition(translation);result.push(j.parent<0?m:result[j.parent].clone().multiply(m))}
 return result
}
// FieldLegend.swift original mounted-pack Kyogre branch (27 authored joints).
export function kyogrePose(t,clock=t,awake=false){
 const r=(a,b)=>ramp(t,a,b),p=(a,b,c)=>bell(t,a,b,c),stand=r(140,213),inhale=p(389,430,462),roar=r(438,465)*(1-r(504,564)),dive=awake?0:r(625,656),breath=sin(clock*.047),fin=(.11+.23*stand)*breath+.42*roar;
 return {angles:{Head:[-.2*roar,0,0],Jaw:[.65*roar,0,0],LArm:[0,0,fin],RArm:[0,0,-fin],LWing:[0,0,.2*breath],RWing:[0,0,-.2*breath],Tail:[.25*breath,.14*sin(clock*.041),0],Fluke:[.18*breath,0,0]},offset:[0,0,0],scale:1.12,tilt:.12*inhale-.22*roar+.56*dive,lift:-.39+.41*stand+.09*breath+.61*roar-2.52*dive*dive,eye:t<155?[0,.5]:t<163?[0,.25]:roar>.3?[.5,0]:[0,0]}
}
export function kyogrePalette(joints,t,clock=t,awake=false){if(joints?.length!==27||joints[0].name!=='Root'||joints.some((j,i)=>j.parent<-1||j.parent>=i)||joints[7].name!=='LArm'||joints[17].name!=='RArm')return null;return transformPalette(joints,kyogrePose(t,clock,awake))}
// Live object IDs 7/1 correspond to Swift 1007/1001. The pack actor
// remains one continuous slot during the native object swap.
export function groudonStage(s,actors,catalog){
 const sea=(s.id&65535)===0x2418,dex=sea?404:405,graphic=sea?197:198,shut=sea?205:206,basin=sea?V(17,0,38):V(16,0,17);if(![0x5b18,0x2418].includes(s.id&65535)||!catalog.entries['dex/'+dex+'/scene.bin']||!catalog.entries['dex/'+dex+'/scene.json'])return actors;
 const active=s.awakening>=0,t=s.awakening,old=actors.find(a=>a.id===7&&a.graphic===shut),fresh=actors.find(a=>a.id===1&&a.graphic===graphic);
 if(!active&&!old&&!fresh)return actors;
 const signal=active?groudonSignal(t,false,sea):null,seam=active?signal.r(137,184):0;
 let result=actors.filter(a=>!(a.id===7&&a.graphic===shut)&&!(a.id===1&&a.graphic===graphic));
 if(active){result=result.map(a=>a.id===(sea?2:6)?{...a,tilt:-.093*signal.orbital+.048*signal.cry,lift:.024*sin(pi*signal.orbital)}:a.id===255?{...a,tilt:-.064*signal.cry,lift:.023*signal.accent}:a);if(t>=656)return result}
 const awake=!active&&!!fresh,age=active?t:awake?1000:0,clock=active?t:0,base=active?(seam>0?fresh||old:old||fresh):fresh||old,origin=active&&seam>0?signal.origin:base?V(base.px,0,base.pz):basin,
 yaw=active&&seam>0&&t>140?(sea?-1:1)*(pi*signal.r(592,645)-.07*sin(pi*signal.stride)):0,pose=(sea?kyogrePose:groudonPose)(age,clock,awake);
 return [...result,{...base,id:1,mapId:s.id,graphic,asset:'dex/'+dex,px:origin.x,pz:origin.z,scale:pose.scale,lift:pose.lift,tilt:pose.tilt??0,yaw,legend:true,legendSpecies:dex,legendTime:age,legendClock:clock,legendAwake:awake,eye:pose.eye}]
}
export function groudonCamera(camera,aspect,t,quiet=false,sea=false){
 const basin=sea?V(17,0,38):V(16,0,17),trainer=basin.clone().add(V(sea?-1:0,0,4)),hero=basin.clone().add(V(sea?0:-1,0,4));
 if(t<0||aspect<=0)return false;const {r,p,cry,launch,accent,origin}=groudonSignal(t,quiet,sea),blend=r(0,78)*(1-r(661,731))*(quiet?.44:1);if(blend<=0)return false;
 const clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),e=clip.elements,axis=V(-e[3],-e[7],-e[11]),lens=Math.hypot(e[1],e[5],e[9]),distance=new T.Vector4(14, .96,20.36,1).set(hero.x,.96,hero.z-.64,1).applyMatrix4(clip).w,base=camera.position.clone().addScaledVector(axis,-distance),push=r(69,164),stand=r(151,236),close=p(330,436,532),advance=r(217,351),exit=r(571,663),lead=trainer.clone().add(hero).multiplyScalar(.5).add(V(0,1.1,-.79)),height=(sea?1.08:1.53)+.38*cry-.32*exit,root=basin.clone().add(V(0,height,.64+(origin.z-basin.z)*(1-exit))),target=lead.lerp(root,push),tremor=quiet?0:.02*(accent+.68*cry+.86*launch),aim=base.lerp(target,blend).addScaledVector(V(sin(t*1.74),cos(t*2.37),0),tremor),pitch=.59-.088*push-.117*stand-.126*close+.31*exit+(sea?.14:0),pan=(sea?-1:1)*blend*(.46-1.14*r(42,262)+1.37*r(252,509)-.94*exit),tilt=Math.asin(axis.y)+(pitch-Math.asin(axis.y))*blend,bank=r(259,363)*(1-r(615,672)),span=6.82+.64*push-1.41*advance-.54*close+2.47*exit+(sea?.91:0)-1.88*bank,radius=distance+(span-distance)*blend,zoom=lens+((2.56-.25*advance-.61*bank)*Math.min(1,Math.sqrt(aspect/.86))-lens)*blend;
 const z=V(sin(pan)*cos(tilt),sin(tilt),cos(pan)*cos(tilt));camera.position.copy(aim).addScaledVector(z,radius);camera.lookAt(aim);camera.projectionMatrix.set(zoom/aspect,0,0,0,0,zoom,0,0,0,0,-1.002,-.1,0,0,-1,0);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld(true);return true
}
export function groudonInk(t,eye,quiet=false,sea=false){
 const basin=sea?V(17,0,38):V(16,0,17);
 const g=new InkGeometry();if(t<0||quiet)return g;const s=groudonSignal(t,false,sea),{orbital,envelope,orb,flare}=s,orbDye=sea?V(1,.078,.028):V(.048,.29,1),bodyDye=sea?V(.04,.74,1):V(1,.24,.028),settle=sea?1-s.r(656,696):1,spray=sea?1-s.r(656,675):1;
 if(orbital>0)for(let j=0;j<3;j++){const radius=(.39+j*.14+.19*envelope)*orbital,phase=t*(.065+j*.024)+j*2.61,a=V(cos(phase*.42),0,sin(phase*.42)),b=up.clone().multiplyScalar(cos(j+.45)).addScaledVector(a.clone().cross(up),sin(j+.45)),points=[],widths=[];for(let i=0;i<=38;i++){const u=i/38,q=phase+4.7*u,dir=a.clone().multiplyScalar(cos(q)).addScaledVector(b,sin(q));points.push(orb.clone().addScaledVector(dir,radius));widths.push(dir.multiplyScalar(.009+u*.024))}g.strip(points,widths,[...orbDye,flare],1)}
 for(const [begin,source,energy] of [[145,basin,1.4],[277,basin.clone().add(V(.41,0,1)),.62],[357,basin.clone().add(V(-.42,0,2)),.67],[453,basin.clone().add(V(0,0,2)),1.36],[632,basin,1.72]]){const age=(t-begin)/78;if(age<=0||age>=1||settle===0)continue;const radius=(.54+2.7*age*(2-age))*energy,edge=4*age*(1-age);for(let j=0;j<7;j++){const angle=j*.8976+begin*.31,points=[],widths=[];for(let i=0;i<=15;i++){const u=i/15,a=angle+.92*u,radial=V(cos(a),0,sin(a)),curl=sin(6.28*u+t*.057+angle)*edge,q=radius+.07*curl,h=.19+.36*edge*edge*spray+.12*curl*spray;points.push(source.clone().addScaledVector(radial,q).addScaledVector(up,h));widths.push(up.clone().addScaledVector(radial,.62).multiplyScalar(.035+.11*edge*(1-u)))}g.strip(points,widths,[...bodyDye,1.36*edge*(1-age)*settle],1)}
 if(spray<=0)continue;for(let n=0;n<67;n++){const phase=n*2.39996+begin,dt=age*(1.18+.42*cos(phase))-.16*(1+sin(n*4.55));if(dt<=0||dt>=1)continue;const dir=V(sin(phase),0,cos(phase)),r=.49+dt*energy*(2+.69*sin(n*1.73)),speed=energy*(3.9+2.8*cos(n*5.79)),lift=dt*(1-dt)*speed,p=source.clone().addScaledVector(dir,r).addScaledVector(up,.18+lift),bend=dir.clone().multiplyScalar(.05).addScaledVector(up,(1-2*dt)*speed*.025),view=eye.clone().sub(p).normalize(),width=(.012+.007*cos(phase))*Math.min(1,4*(1-dt)),w=view.cross(bend).normalize().multiplyScalar(width),cold=bodyDye.clone().multiplyScalar(.19),hot=bodyDye.clone().multiplyScalar(.56).addScalar(.39);g.quad(p.clone().sub(bend),p.clone().sub(w),p.clone().add(bend),p.clone().add(w),[...cold,.8*spray],[...hot,.94*spray])}}
 return g
}
// Awakening.pressure and Meadow/Post.metal radial displacement. Screen UV
// is bottom-up in WebGL, so the projected center's y is not inverted.
export function groudonPressure(t,camera,quiet=false,sea=false){
 const basin=sea?V(17,0,38):V(16,0,17);
 if(t<0||quiet)return [0,0,0,0];const {origin,crest}=groudonSignal(t,false,sea),clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 for(const [tick,center,strength] of [[153,crest,.41],[286,origin,.24],[365,origin,.26],[461,crest,.73],[491,crest,.38],[649,basin,.58]]){const age=(t-tick)/29;if(age<0||age>1)continue;const q=new T.Vector4(...center,1).applyMatrix4(clip);if(q.w<=0)return [0,0,0,0];return [.5+.5*q.x/q.w,.5+.5*q.y/q.w,.021+.7*age*(2-age),strength*(1-age)*(1-age)]}return [0,0,0,0]
}
export const PRESSURE_VERTEX='in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position,1.);}';
export const PRESSURE_FRAGMENT='precision highp float;uniform sampler2D picture;uniform vec4 wave;uniform float aspect;in vec2 uv;out vec4 fragColor;void main(){vec2 offset=uv-wave.xy;float r=length(offset*vec2(aspect,1.));float band=(r-wave.z)/max(.006,.19*wave.z);float displacement=.062*wave.w*band*exp2(-band*band);vec2 st=uv+offset*(displacement/max(.001,r));vec3 c=texture(picture,st).rgb;fragColor=vec4(mix(1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,12.92*c,lessThanEqual(c,vec3(.0031308))),1.);}';
export class AwakeningPressure{
 constructor(renderer){this.renderer=renderer;this.target=new T.WebGLRenderTarget(2,2);this.scene=new T.Scene();this.camera=new T.Camera();this.mat=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,vertexShader:PRESSURE_VERTEX,fragmentShader:PRESSURE_FRAGMENT,uniforms:{picture:{value:this.target.texture},wave:{value:new T.Vector4()},aspect:{value:1}}});this.mesh=new T.Mesh(new T.PlaneGeometry(2,2),this.mat);this.mesh.frustumCulled=false;this.scene.add(this.mesh)}
 draw(scene,camera,t,quiet=false,id=0x5b18){const wave=awakeningPressure(t,camera,quiet,id),r=this.renderer;if(!wave[3]){r.render(scene,camera);return}const size=r.getDrawingBufferSize(new T.Vector2());this.target.setSize(size.x,size.y);this.mat.uniforms.wave.value.set(...wave);this.mat.uniforms.aspect.value=size.x/size.y;r.setRenderTarget(this.target);r.clear();r.render(scene,camera);r.setRenderTarget(null);r.render(this.scene,this.camera)}
 dispose(){this.target.dispose();this.mat.dispose();this.mesh.geometry.dispose()}
}

// Native LegendTrack catmull-rom and arc-length sampler used by FieldLegend.pillar.
export class LegendTrack{
 constructor(points,steps=9){this.at=[];this.run=[0];for(let i=0;i<points.length-1;i++){const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];for(let k=0;k<steps;k++){const u=k/steps,x=b.clone().multiplyScalar(2).addScaledVector(c.clone().sub(a),u),y=a.clone().multiplyScalar(2).addScaledVector(b,-5).addScaledVector(c,4).sub(d).multiplyScalar(u*u),z=b.clone().multiplyScalar(3).sub(a).addScaledVector(c,-3).add(d).multiplyScalar(u*u*u);this.at.push(x.add(y).add(z).multiplyScalar(.5))}}this.at.push(points.at(-1).clone());for(let i=1;i<this.at.length;i++)this.run.push(this.run.at(-1)+this.at[i].distanceTo(this.at[i-1]));this.length=this.run.at(-1)}
 point(s){const a=this.at,n=a.length;if(s<=0)return a[0].clone().addScaledVector(a[0].clone().sub(a[1]).normalize(),-s);if(s>=this.length)return a[n-1].clone().addScaledVector(a[n-1].clone().sub(a[n-2]).normalize(),s-this.length);let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(this.run[m]<=s)lo=m;else hi=m}return a[lo].clone().lerp(a[hi],(s-this.run[lo])/Math.max(1e-5,this.run[hi]-this.run[lo]))}
}
export function summitSignal(t,quiet=false){const r=(a,b)=>ramp(t,a,b),p=(a,b,c)=>bell(t,a,b,c),challenge=t>=1000,challengeCry=p(1000,1017,1040),roof=V(14,0,challenge?6:7),waking=r(98,140),raise=r(176,269),roar=challenge?challengeCry:p(311,350,395)+.68*p(359,390,414),charge=p(456,496,518),release=r(494,531),flight=r(507,537),storm=p(478,514,538),windPower=.35*p(143,225,291)+roar+storm,framing=challenge?.34*challengeCry:r(0,96)*(1-r(648,740)),power=quiet?windPower*.26:windPower,high=roof.clone().addScaledVector(up,challenge?1.46:.68+.63*raise+1.24*release);return {r,p,challenge,challengeCry,roof,waking,raise,roar,charge,release,flight,storm,windPower,framing,power,high,fronts:[[...roof,challenge?challengeCry:framing*(1-r(524,538))],[...high,power],[framing,raise,storm,roar]]}}
export function rayquazaPose(t,clock=t,awake=false){const s=summitSignal(t),{r,p,roar}=s,look=r(128,181),stand=r(176,269),coil=awake?0:p(456,496,518),launch=awake?0:r(494,531),flight=awake?0:r(507,537),breath=.033*sin(clock*.042),curl=.44+.44*look+1.46*stand+.36*roar-.54*coil,y=curl+2.68*launch+8.8*flight*flight,x=.15+.16*sin(clock*.026)*look,z=.65-.15*stand-.75*launch,points=[V(x,y+breath,z),V(x+.06,y+.03-.15*roar-.53*launch,z-.47+.35*launch),V(.26,y*.81+.09,-.41),V(.73,y*.54+.13,-.61),V(1.04,y*.26+.18,.15),V(1.31,.33+.22*stand,.95),V(.26,.26,1.47),V(-.97,.25,1.17),V(-1.45,.24,.27),V(-1.2,.22,-.8),V(-.14,.2,-1.38),V(1.41,.27,-.93),V(1.58,.19,.36)];return {scale:1.12,lift:0,yaw:-.12*p(130,195,257)+.17*roar+1.72*launch,points,launch,roar,eye:t<116?[0,.5]:t<124?[0,.25]:roar>.3?[.5,0]:[0,0]}}
export function rayquazaPalette(joints,t,clock=t,awake=false){
 if(joints?.length!==36||joints[0].name!=='Root'||joints[7].name!=='Head'||joints[18].name!=='Coil18'||joints.some((j,i)=>j.parent<-1||j.parent>=i))return null;
 const chain=[7,6,5,4,3,2,1,0,...Array.from({length:11},(_,i)=>i+8)],p=rayquazaPose(t,clock,awake),track=new LegendTrack(p.points),nodes=[p.points[0].clone().divideScalar(p.scale)];let arc=0;
 for(let i=1;i<chain.length;i++){const step=V(...joints[chain[i]].pivot).distanceTo(V(...joints[chain[i-1]].pivot));arc+=step*p.scale;const delta=track.point(arc).divideScalar(p.scale).sub(nodes[i-1]);if(delta.lengthSq()<=1e-7)return null;nodes.push(nodes[i-1].clone().addScaledVector(delta.normalize(),step))}
 const frame=(axis,back)=>{const z=axis.clone().normalize(),x=back.clone().cross(z).normalize(),y=z.clone().cross(x);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))},bones=joints.map(()=>new T.Matrix4());
 for(let i=0;i<chain.length;i++){const index=chain[i],a=Math.max(0,i-1),b=Math.min(chain.length-1,i+1),tangent=nodes[a].clone().sub(nodes[b]),facing=up.clone().sub(V(0,0,p.launch*.44));if(tangent.lengthSq()<=1e-7)return null;const front=frame(tangent,facing.clone().cross(tangent).lengthSq()>1e-7?facing:V(0,0,-1)),bind=frame(V(...joints[chain[a]].pivot).sub(V(...joints[chain[b]].pivot)),up),turn=i===0?front:front.multiply(bind.invert()),m=new T.Matrix4().makeRotationFromQuaternion(turn);m.setPosition(nodes[i].clone().sub(V(...joints[index].pivot).applyQuaternion(turn)));bones[index]=m}
 for(let i=19;i<joints.length;i++){const j=joints[i];if(j.parent<0)continue;bones[i]=bones[j.parent].clone();if(j.name==='Jaw'){const q=new T.Quaternion().setFromAxisAngle(V(1,0,0),.72*p.roar),hinge=new T.Matrix4().makeRotationFromQuaternion(q),pivot=V(...j.pivot);hinge.setPosition(pivot.clone().sub(pivot.applyQuaternion(q)));bones[i].multiply(hinge)}}return bones
}
export function rayquazaStage(s,actors,catalog){
 if((s.id&65535)!==0x5518||!catalog.entries['dex/406/scene.json']||!catalog.entries['dex/406/scene.bin'])return actors;
 const old=actors.find(a=>a.id===1&&a.graphic===207),fresh=actors.find(a=>a.id===2&&a.graphic===41),active=s.awakening>=0,t=s.awakening;
 if(!active&&!old&&!fresh)return actors;
 const sig=active?summitSignal(t):null;let result=actors.filter(a=>!(a.id===1&&a.graphic===207)&&!(a.id===2&&a.graphic===41)&&!(active&&a.id===127));
 if(active){result=result.map(a=>a.id===255?{...a,tilt:sig.challenge?-.11*sig.challengeCry:-.21*sig.release*(1-sig.r(648,740))+.107*sig.roar,lift:sig.challenge?0:.043*sig.windPower}:a);if(!sig.challenge&&t>=538)return result}
 const awake=!!fresh&&(t<0||t>=1000),age=active?t:awake?1000:0,base=awake?fresh:old,roof=active?sig.roof:base?V(base.px,0,base.pz):V(14,0,awake?6:7),pose=rayquazaPose(age,active?t:0,awake);
 return [...result,{...base,id:awake?2:1,mapId:s.id,graphic:awake?41:207,asset:'dex/406',px:roof.x,pz:roof.z,scale:pose.scale,lift:pose.lift,tilt:0,yaw:pose.yaw,legend:true,legendSpecies:406,legendTime:age,legendClock:active?t:0,legendAwake:awake,eye:pose.eye}]
}
export function summitCamera(camera,aspect,t,quiet=false){
 if(t<0||aspect<=0)return false;const {r,p,roof,raise,windPower,framing}=summitSignal(t),blend=framing*(quiet?.49:1);if(blend<=0)return false;
 const clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),e=clip.elements,axis=V(-e[3],-e[7],-e[11]),lens=Math.hypot(e[1],e[5],e[9]),distance=new T.Vector4(14,.96,8.36,1).applyMatrix4(clip).w,base=camera.position.clone().addScaledVector(axis,-distance),height=.61+.98*raise+2.15*p(491,524,538),hold=r(524,538),target=roof.clone().add(V(0,height,.65+.58*hold)),impulse=quiet?0:windPower*.019,tremor=V(sin(1.54*t),cos(1.29*t),0).multiplyScalar(impulse),pitch=.45-.246*raise+.26*hold,start=Math.asin(Math.max(-1,Math.min(1,axis.y))),tilt=start+(pitch-start)*blend,pan=blend*(-.65+1.39*r(80,359)-.92*r(428,538)),span=5.53-.91*p(93,172,271)-.37*r(456,522),radius=distance+(span-distance)*blend,zoom=lens+((2.38-.88*r(448,520))*Math.min(1,aspect/.83)-lens)*blend,aim=base.clone().addScaledVector(target.sub(base).add(tremor),blend);
 const z=V(sin(pan)*cos(tilt),sin(tilt),cos(pan)*cos(tilt));camera.position.copy(aim).addScaledVector(z,radius);camera.lookAt(aim);camera.projectionMatrix.set(zoom/aspect,0,0,0,0,zoom,0,0,0,0,-1.002,-.1,0,0,-1,0);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld(true);return true
}
export function summitInk(t,eye,quiet=false){const g=new InkGeometry();if(t<0||quiet)return g;const {roof,power,storm,roar}=summitSignal(t);if(power<=0)return g;const right=up.clone().cross(eye.clone().sub(roof)).normalize();for(let j=0;j<68;j++){const u=j*.4132+t*(.023+.009*sin(j*2.1)),age=u-Math.floor(u),a=j*2.3999+age*(.64+.33*sin(j)),distance=1.11+.63*sin(j*2.31)+age*1.32,height=.073+(.42+.28*cos(j))*sin(age*pi)+storm*age*2.37,position=roof.clone().add(V(cos(a)*distance,height,sin(a)*distance)),w=right.clone().multiplyScalar(.008+.011*power),v=V(-sin(a),.234+storm,cos(a)).multiplyScalar(.06+.14*power),hue=j%3===0?[1,.72,.20]:[.4,1,.71];g.strip([position.clone().sub(v),position,position.clone().add(v)],[w,w.clone().multiplyScalar(.85),w.clone().multiplyScalar(.55)],[...hue,1.45*power*sin(age*pi)],2)}
 for(let j=0;j<8;j++){const f=.319*j+t*.0164,age=f-Math.floor(f),phase=j*3.637+t*(.051+.011*cos(j)),fade=sin(age*pi)*power,hue=j%4===0?[1,.64,.08]:[.13,1,.64],points=[],widths=[];for(let i=0;i<=27;i++){const u=i/27,theta=phase+u*(2.83+.42*sin(j)),radius=.89+1.08*age+.31*sin(j+u*2.01),rise=.15+.42*age+(2.84*storm+.62*roar)*u*u,ray=V(cos(theta),0,sin(theta));points.push(roof.clone().addScaledVector(ray,radius).addScaledVector(up,rise+.11*sin(j+theta)));widths.push(ray.multiplyScalar(.64).addScaledVector(up,.81).multiplyScalar(.021+.053*u*power))}g.strip(points,widths,[...hue,fade],1)}return g}
export function summitPressure(t,camera,quiet=false){if(t<0||quiet)return [0,0,0,0];const {power,windPower,high,roar,storm}=summitSignal(t),q=new T.Vector4(...high,1).applyMatrix4(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));return q.w>1&&roar+storm>0?[.5+.5*q.x/q.w,.5+.5*q.y/q.w,.1+.41*(1-windPower),power*.36]:[0,0,0,0]}
export const legendPalette=(j,t,clock=t,awake=false,species=405)=>(species===406?rayquazaPalette:species===404?kyogrePalette:groudonPalette)(j,t,clock,awake);
export const awakeningStage=(s,a,c)=>((s.id&65535)===0x5518?rayquazaStage:groudonStage)(s,a,c);
export const awakeningCamera=(camera,aspect,t,quiet=false,id=0x5b18)=>(id===0x5518?summitCamera(camera,aspect,t,quiet):groudonCamera(camera,aspect,t,quiet,id===0x2418));
export const awakeningSignal=(t,quiet=false,id=0x5b18)=>id===0x5518?summitSignal(t,quiet):groudonSignal(t,quiet,id===0x2418);
export const awakeningInk=(t,eye,quiet=false,id=0x5b18)=>id===0x5518?summitInk(t,eye,quiet):groudonInk(t,eye,quiet,id===0x2418);
export const awakeningPressure=(t,camera,quiet=false,id=0x5b18)=>id===0x5518?summitPressure(t,camera,quiet):groudonPressure(t,camera,quiet,id===0x2418);
