// Sunseed Grove web renderer, derived from MIT-licensed Geometry.swift,
// Grove.swift and Package.swift, copyright 2026 Anshu Chimala and contributors.
// See licenses/sunseed-MIT.txt. Meshes, camera and wing hinges are browser ports;
// Meadow Metal shaders are not yet ported pixel-for-pixel.
import * as T from './vendor/three/three.module.min.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=2*Math.PI;
const Y=V(0,1,0),Z=V(0,0,1);
class Builder{
 constructor(){this.seed=0xe261n;this.p=[];this.n=[];this.c=[];this.i=[]}
 random(){this.seed=BigInt.asUintN(64,this.seed*6364136223846793005n+1n);return Number(this.seed>>40n)/16777216}
 vertex(p,n,hex,light=1){let k=this.p.length/3;this.p.push(p.x,p.y,p.z);n=n.clone().normalize();this.n.push(n.x,n.y,n.z);let c=new T.Color(hex).multiplyScalar(light);this.c.push(c.r,c.g,c.b);return k}
 quad(a,b,c,d){this.i.push(a,b,c,c,d,a)}
 oval(p,r,color,{yaw=0,bend=0,detail=8,pattern}={}){
   const q=new T.Quaternion().setFromAxisAngle(Y,yaw).multiply(new T.Quaternion().setFromAxisAngle(Z,bend));
   for(let i=0;i<=detail/2;i++){let pitch=Math.PI*(i*2/detail-.5);for(let j=0;j<detail;j++){
    let theta=j*TAU/detail,n=V(Math.cos(theta)*Math.cos(pitch),Math.sin(pitch),Math.sin(theta)*Math.cos(pitch)),k=this.vertex(n.clone().multiply(r).applyQuaternion(q).add(p),n.clone().divide(r).applyQuaternion(q),pattern?pattern(n):color,.92+.09*n.y);
    if(i>0){let next=j===detail-1?k+1-detail:k+1;this.quad(k-detail,k,next,next-detail)}
   }}
 }
 flower(base,scale,petals,heart){
   const pt=base.clone().add(V(0,.42*scale,0));
   this.oval(base.clone().add(V(0,.2*scale,0)),V(.018,.24,.018).multiplyScalar(scale),0x379365);
   for(let i=0;i<7;i++){let angle=i*TAU/7;this.oval(pt.clone().add(V(Math.cos(angle),0,Math.sin(angle)).multiplyScalar(.107*scale)),V(.118,.031,.063).multiplyScalar(scale),petals,{yaw:-angle,bend:.22,detail:8})}
   this.oval(pt.clone().add(V(0,.024*scale,0)),V(.086,.051,.086).multiplyScalar(scale),heart,{detail:12});
 }
 mesh(material){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeBoundingSphere();return new T.Mesh(g,material)}
}
function floor(mat){let b=new Builder(),width=64;for(let i=0;i<=width;i++)for(let j=0;j<=width;j++){
 let x=(j-width/2)*.5,z=(i-width/2)*.5,patch=Math.sin(z*1.7+x*2)*.6+Math.sin(x*.84-z*1.25)*.3+b.random()*.25;
 let k=b.vertex(V(x,-.01,z),Y,patch>.5?0x9cc957:patch<-.3?0x5a9e52:0x7cb851);if(i&&j)b.quad(k-width-2,k-1,k,k-width-1)
}let m=b.mesh(mat);m.receiveShadow=true;return m}
function grass(mat,quality){let b=new Builder();const patches=[[9500,15,-7,13],[1200,7,-11,4],[1600,7,6,5]];
 for(const [count,width,start,length] of patches)for(let i=0;i<Math.round(count*quality);i++){
  let x=(b.random()-.5)*width,z=b.random()*length+start,patch=Math.sin(z*1.7+x*2)*.6+Math.sin(x*.84-z*1.25)*.3;
  let tip=patch>.45?0xd9ed77:patch<-.35?0x89ce78:0xb7dc5b,height=.08+b.random()*.21;
  for(let k=0;k<4;k++){let a=b.random()*TAU,dir=V(Math.cos(a),0,Math.sin(a)),side=V(-dir.z,0,dir.x),root=V(x,0,z).addScaledVector(dir,.035),h=height*(.55+.5*b.random()),mid=root.clone().addScaledVector(dir,h*.28).add(V(0,h*.64,0)),n=V(-dir.x*.55,1,-dir.z*.55);
   let q=b.vertex(root.clone().addScaledVector(side,-.017),n,0x408655);b.vertex(root.clone().addScaledVector(side,.017),n,0x408655);
   b.vertex(mid.clone().addScaledVector(side,-.014),n,tip,.88);b.vertex(mid.clone().addScaledVector(side,.014),n,tip,.88);b.vertex(root.clone().addScaledVector(dir,h*.72).add(V(0,h,0)),n,tip);b.quad(q,q+1,q+3,q+2);b.i.push(q+2,q+3,q+4);
  }
 }let m=b.mesh(mat);m.receiveShadow=true;return m}
function woodland(mat,quality){let b=new Builder();
 for(let i=0;i<Math.round(200*Math.min(1,quality*3));i++){let r=b.random()*.36+.09,x=b.random()*15-7.5,z=b.random()*18-9;if(Math.abs(x)<2.5&&Math.abs(z)<2.1)continue;
  b.oval(V(x,0,z),V(r,r*.65,r*.78),0x72867c,{bend:r-.19,detail:10,pattern:n=>n.y>.65?0x7caa5d:0x72867c});
  if(i%4===0){let p=V(x+r*.8,.23,z);b.oval(p,V(.061,.23,.065),0xffdfa4,{bend:.12});b.oval(p.clone().add(V(0,.14,0)),V(.18,.12,.18),0xe95331,{detail:12});
  for(let j=0;j<4;j++){let a=b.random()*TAU;b.oval(p.clone().add(V(Math.cos(a)*.1,.236,Math.sin(a)*.1)),V(.024,.012,.024),0xfff6d4)}}}
 for(let i=0;i<Math.round(206*Math.min(1,quality*3));i++){let x=b.random()*11-5.5,z=b.random()*16-7.5;if(Math.abs(x)<1.9&&Math.abs(z)<1.55&&b.random()<.8)continue;b.flower(V(x,0,z),.42+.5*b.random(),b.random()<.5?0xfffaf0:0xffad25,0xff901f)}
 const roots=[[-2.7,-3.1],[2.65,-2.8],[.4,-5.4],[-5,-1.3],[5,-1.7],[-3.7,4.7],[4.4,5.2],[-2.58,10.3],[2.6,10.5],[-2.9,-7.4],[2.9,-7.2]];
 for(let j=0;j<roots.length;j++){let root=V(roots[j][0],0,roots[j][1]);
  b.oval(root.clone().add(V(0,1.35,0)),V(.39,2,.43),0x835140,{bend:.08,detail:14});
  for(let i=0;i<9;i++){let a=i*TAU/9,dir=V(Math.cos(a),0,Math.sin(a));b.oval(root.clone().addScaledVector(dir,.43),V(.65,.17,.15),0x835140,{yaw:-a,bend:-.30});b.oval(root.clone().addScaledVector(dir,.36).add(V(0,2,0)),V(.87,.13,.14),0x764339,{yaw:-a,bend:.79})}
  let colors=j%3===0?[0xffc79c,0xff8e93,0xea6877]:[0xc7e665,0x8cc74f,0x4f9951];
  for(let i=0;i<Math.round(64*quality);i++){let a=b.random()*TAU,r=b.random()*1.53,c=root.clone().add(V(Math.cos(a)*r,3.4-r*.47+b.random()*.26,Math.sin(a)*r));
   b.oval(c,V(.72,.52,.7),colors[2],{detail:12});
   for(let k=0;k<20;k++){let theta=b.random()*TAU,p=c.clone().add(V(Math.cos(theta)*.62,b.random()*.63-.1,Math.sin(theta)*.63)),axis=V(Math.cos(theta),0,Math.sin(theta)),side=V(-axis.z,0,axis.x).multiplyScalar(.091),n=axis.clone().multiplyScalar(.7).add(Y),pigment=colors[Math.floor(b.random()*2.999)];
    let v=b.vertex(p.clone().sub(side),n,pigment);b.vertex(p.clone().addScaledVector(axis,.28).add(V(0,-.11,0)),n,pigment);b.vertex(p.clone().add(side),n,pigment);b.vertex(p.clone().addScaledVector(axis,-.16).add(V(0,.125,0)),n,pigment);b.quad(v,v+1,v+2,v+3)}
  }
 }let m=b.mesh(mat);m.castShadow=true;m.receiveShadow=true;return m}
function pollinator(mat){const body=new Builder(),wings=[new Builder(),new Builder()],ink=0x302034;body.oval(V(0,0,-.10),V(.34,.32,.48),0xffbd32,{detail:36,pattern:n=>Math.cos(n.z*13-1.4)>.34?ink:0xffb32b});body.oval(V(0,.08,.21),V(.36,.32,.29),0xffc535,{detail:28});
 for(const side of [-1,1]){let eye=V(side*.152,.15,.468);body.oval(eye,V(.067,.11,.056),ink,{detail:16});body.oval(eye.clone().add(V(-.019,.042,.04)),V(.025,.025,.025),0xffffff,{detail:10});body.oval(eye.clone().add(V(side*.066,-.11,-.033)),V(.058,.029,.022),0xf36c46,{detail:10});body.oval(V(side*.16,.4,.2),V(.013,.148,.013),ink,{bend:-side*.48});body.oval(V(side*.226,.526,.2),V(.043,.043,.043),ink);
  const wb=wings[side<0?0:1],hinge=V(side*.17,.20,0);
  for(let k=0;k<2;k++){let point=V(side*(k===0?.46:.40),.27,k===0?-.11:-.32).sub(hinge),size=V(k===0?.32:.26,.041,k===0?.14:.11),yaw=side*(k===0?.18:.50);wb.oval(point,size,0x5b9ba9,{yaw,bend:side*.26,detail:20});wb.oval(point.clone().add(V(0,.012,0)),size.clone().multiplyScalar(.94),0xd7fbff,{yaw,bend:side*.26,detail:20})}
  for(let k=0;k<3;k++)body.oval(V(side*.17,-.235,k*.17-.24),V(.05,.11,.058),ink,{bend:side*.36,detail:10})
 }body.oval(V(0,.092,.495),V(.033,.019,.019),ink);
 const group=new T.Group();let m=body.mesh(mat);m.castShadow=true;group.add(m);
 const wm=wings.map((b,i)=>{let m=b.mesh(mat);m.position.set(i===0?-.17:.17,.2,0);m.castShadow=true;group.add(m);return m});return {group,wm}
}
export class GroveRenderer{
 constructor(canvas){
  this.canvas=canvas;
  this.renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});const gl=this.renderer.getContext(),debug=gl.getExtension("WEBGL_debug_renderer_info"),gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):"";this.software=/swiftshader|llvmpipe|software/i.test(gpu);this.renderer.setPixelRatio(this.software?.6:Math.min(devicePixelRatio||1,1.0));this.renderer.shadowMap.enabled=false;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=this.scene=new T.Scene();scene.background=new T.Color(0x86be83);scene.fog=new T.FogExp2(0x9bcf9d,.042);
  this.camera=new T.OrthographicCamera(-5,5,3,-3,.1,55);this.camera.position.set(0,7.65,8);this.camera.lookAt(0,.65,0);
  scene.add(new T.HemisphereLight(0xfff7d6,0x34533f,2.1));const sun=new T.DirectionalLight(0xffeed6,2.2);sun.position.set(7,14,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:40});sun.shadow.normalBias=.035;scene.add(sun);
  this.mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});this.normals=new T.MeshNormalMaterial({side:T.DoubleSide});
  const quality=this.software?.11:matchMedia('(pointer:coarse)').matches?.22:.32;scene.add(floor(this.mat),grass(this.mat,quality),woodland(this.mat,quality));
  this.bee=pollinator(this.mat);scene.add(this.bee.group);
  // Soft projected shadow, avoids remapping the whole static forest per frame on mobile.
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;const sh=shadowCanvas.getContext('2d'),grad=sh.createRadialGradient(32,32,2,32,32,31);grad.addColorStop(0,'rgba(23,46,24,.42)');grad.addColorStop(1,'rgba(23,46,24,0)');sh.fillStyle=grad;sh.fillRect(0,0,64,64);
  this.shadowTexture=new T.CanvasTexture(shadowCanvas);this.shadow=new T.Mesh(new T.PlaneGeometry(1.3,1.0),new T.MeshBasicMaterial({map:this.shadowTexture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));this.shadow.rotation.x=-Math.PI/2;scene.add(this.shadow);
const b=new Builder();b.flower(V(),1.8,0xff5ea8,0xffbb44);this.flower=b.mesh(this.mat);this.flower.castShadow=true;scene.add(this.flower);
  this.yaw=.55;this.last=null;this.pulse=0;this.visits=0;this.inspecting=false;this.start=performance.now();
 }
 setNormals(active){this.inspecting=active;this.scene.traverse(m=>{if(m.isMesh&&m!==this.shadow)m.material=active?this.normals:this.mat});this.shadow.visible=!active}
 pointerToTarget(clientX,clientY){let r=this.canvas.getBoundingClientRect(),w=Math.max(5.8,5.7*r.width/Math.max(1,r.height));const mouse=new T.Vector2(2*(clientX-r.left)/r.width-1,1-2*(clientY-r.top)/r.height),ray=new T.Raycaster();ray.setFromCamera(mouse,this.camera);const at=V();if(ray.ray.intersectPlane(new T.Plane(Y,0),at))return [at.x*24,at.z*24];return [(clientX-r.left-r.width/2)*w/r.width*24,(clientY-r.top-r.height/2)*1.5186*w/r.width*24]}
 draw(state,time=0){
  if(!state)return;const r=this.canvas.getBoundingClientRect(),w=Math.max(2,r.width),h=Math.max(2,r.height),aspect=w/h,width=Math.max(5.8,5.7*aspect);
  if(w!==this.w||h!==this.h){this.w=w;this.h=h;this.renderer.setSize(w,h,false);Object.assign(this.camera,{left:-width/2,right:width/2,top:width/(2*aspect),bottom:-width/(2*aspect)});this.camera.updateProjectionMatrix()}
  const dt=this.lastTime==null?0:Math.min(.05,time-this.lastTime);this.lastTime=time;
  if(this.last){if(this.last.flower[0]!==state.flower[0]||this.last.flower[1]!==state.flower[1]){this.visits++;this.pulse=1}
   let dx=state.bee[0]-this.last.bee[0],dy=state.bee[1]-this.last.bee[1],heading=dx||dy?Math.atan2(dx,dy):.55+.28*Math.sin(time*2);
   this.yaw+=Math.atan2(Math.sin(heading-this.yaw),Math.cos(heading-this.yaw))*.15;
  }this.last={bee:[...state.bee],flower:[...state.flower]};this.pulse=Math.max(0,this.pulse-dt*1.5);
  this.bee.group.position.set(state.bee[0]/24,.74+.085*Math.sin(time*5)+.22*this.pulse,state.bee[1]/24);
  this.shadow.position.set(state.bee[0]/24,.008,state.bee[1]/24);this.bee.group.rotation.set(0,this.yaw,.058*Math.sin(time*4));const wing=.34+Math.sin(time*34)*.75;this.bee.wm[0].rotation.z=-wing;this.bee.wm[1].rotation.z=wing;
  this.flower.position.set(state.flower[0]/24,0,state.flower[1]/24);this.flower.rotation.z=Math.sin(time*2.5)*.10;
  this.renderer.render(this.scene,this.camera);
 }
 dispose(){this.scene.traverse(o=>{if(o.geometry)o.geometry.dispose()});this.mat.dispose();this.normals.dispose();this.shadow.material.dispose();this.shadowTexture.dispose();this.renderer.dispose()}
}
