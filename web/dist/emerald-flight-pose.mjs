// Direct translation of RideSkeleton.swift, FlightPose.swift and FlightLens
// (FlightStage.swift). Copyright 2026 Anshu Chimala and contributors;
// PolyForm Noncommercial 1.0.0. Only the source's recognized rigs can fly.
import * as T from './vendor/three/three.module.min.js';
const {sin,cos,atan2,PI,max,min}=Math,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=(a,axis)=>new T.Quaternion().setFromAxisAngle(axis,a),up=V(0,1,0),nose=V(0,0,1),right=V(1,0,0),smooth=(t,a,b)=>{const u=max(0,min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
const act=(q,v)=>v.clone().applyQuaternion(q),place=(p,q,s=1)=>new T.Matrix4().compose(p,q,V(s,s,s)),frame=v=>{const z=v.clone().normalize(),x=up.clone().cross(z).normalize(),y=z.clone().cross(x);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))};
export function rideSkeleton(id,j){if(!Array.isArray(j)||!j.length||j.length>64||!j.every((x,i)=>Number.isInteger(x.parent)&&x.parent>=-1&&x.parent<i&&Array.isArray(x.pivot)&&x.pivot.length===3&&x.pivot.every(Number.isFinite)&&Math.hypot(...x.pivot)<10))return null;
 const n=j.map(x=>x.name);
 if(id===406&&n.length===56&&n[0]==='Spine0'&&n[36]==='Head'&&n[55]==='RBarbel')return 'dragon';
 if(id===406&&n.length===36&&n[0]==='Root'&&n[7]==='Head'&&n[18]==='Coil18'){const chain=[7,6,5,4,3,2,1,0,...Array.from({length:11},(_,i)=>i+8)];for(let k=1;k<chain.length;k++){const a=V(...j[chain[k-1]].pivot),b=V(...j[chain[min(18,k+1)]].pivot);if(up.clone().cross(a.clone().sub(b)).length()<=.01||a.distanceTo(V(...j[chain[k]].pivot))<=.01)return null}return 'coil'}
 if(id===309&&n[0]==='Wingull'&&n.length===27&&n[21]==='RShoulder')return 'gull';
 if(id===305&&n[0]==='Keel'&&n.length===45&&n[29]==='RHumerus')return 'swallow';
 if(id===310&&n[0]==='Pelipper'&&n.length===26&&n[16]==='R_Shoulder')return 'pelican';
 if((id===305&&n.length===19||id===309&&n.length===17||id===310&&n.length===18)&&n[0]==='Root'&&n.includes('LWing')&&n.includes('RWing'))return 'bird';
 return null
}
export function flightPath(page,t){const start=V(page.home[0]*32,0,page.home[1]*32),end=V(page.cursor[0]*32,0,page.cursor[1]*32),distance=start.distanceTo(end),axis=distance>.1?end.clone().sub(start).normalize():nose,side=up.clone().cross(axis),bow=46+32*max(0,1-distance/190),radius=bow/2+distance*distance/(8*bow),angle=4*atan2(2*bow,distance),path=f=>{const u=f/259,phase=angle*(u-.068*sin(2*PI*u)-.5),along=distance/2+radius*sin(phase),across=bow-radius*(1-cos(phase));return start.clone().addScaledVector(axis,along).addScaledVector(side,across)};
 const mid=path(43),clear=path(82),tangent=path(t+1).sub(path(t-1)).normalize(),heading=atan2(tangent.x,tangent.z),rise=smooth(t,50,145),dive=smooth(t,184,267),lift=rise-dive,surge=smooth(t,44,82)-smooth(t,87,146),beat=t*.173+sin(t*.041)*.44,bank=-.34*sin(t*.036-.65)+.12*sin(t*.073),roll=bank*(.45+lift*.65),pitch=-.39*surge+.31*sin(dive*PI)+.034*sin(beat),rot=Q(heading,up).multiply(Q(pitch,right)).multiply(Q(roll,nose));
 return {path,heading,inlet:[mid.x,mid.z,clear.x,clear.z],lift,surge,dive,beat,roll,rot}
}
export function animateFlight(bind,j,t,beat,surge,dive,swimming=false){
 let seat=V(),saddle=new T.Quaternion(),scale,height,size=1,palette=j.map(()=>new T.Matrix4());
 if(bind==='dragon')return null; // 56-joint original dress is not yet ported; native chart fallback is safer.
 if(bind==='coil'){scale=1.62;height=1.04;const chain=[7,6,5,4,3,2,1,0,...Array.from({length:11},(_,i)=>i+8)],nodes=[V()],contact=3;let arc=0;for(let i=1;i<chain.length;i++){const step=V(...j[chain[i]].pivot).distanceTo(V(...j[chain[i-1]].pivot));arc+=step;const a=2.02*arc-.097*t,wave=.11+.67*smooth(arc,.8,3.4),air=swimming?0:smooth(t,54,84),drop=swimming?-.09*(1-smooth(arc,.2,1.55))+.12*wave*cos(a*.79):wave*(.29+.43*air)*cos(a*.83)-.014-.041*air;nodes.push(nodes[i-1].clone().addScaledVector(V(wave*sin(a),drop,-1).normalize(),step))}
  const facing=i=>frame(nodes[max(0,i-1)].clone().sub(nodes[min(i+1,chain.length-1)]));saddle=facing(contact);seat=nodes[contact].clone().add(act(saddle,up.clone().multiplyScalar(.174)));
  chain.forEach((k,i)=>{const prev=V(...j[chain[max(0,i-1)]].pivot),next=V(...j[chain[min(i+1,chain.length-1)]].pivot),q=i===0?facing(i):facing(i).multiply(frame(prev.sub(next)).invert());palette[k]=place(nodes[i].clone().sub(act(q,V(...j[k].pivot))),q)});
  for(let k=19;k<j.length;k++)if(j[k].parent>=0)palette[k]=palette[j[k].parent].clone()
 }else{let roots,segments;switch(bind){case 'gull':roots=[11,21];segments=4;seat=V(0,.317,-.044);scale=2.36;height=1.23;break;case 'swallow':roots=[13,29];segments=4;seat=V(0,.53,-.135);scale=2.06;height=1.45;break;case 'pelican':roots=[7,16];segments=3;seat=V(0,1.39,-.30);scale=1.43;height=2.18;break;case 'bird':roots=j.flatMap((x,i)=>['LWing','RWing'].includes(x.name)?[i]:[]);segments=2;seat=V(0,j.length===17?.58:j.length===18?.83:.63,-.30);scale=1.79;height=1.46;break;default:return null}
  size=.94;const amplitude=.49+.19*surge-.23*smooth(t,130,162)+.32*dive;for(let i=0;i<j.length;i++){let q=new T.Quaternion();for(const root of roots)if(i>=root&&i<root+segments){const sign=j[root].pivot[0]>0?1:-1,flap=k=>{const lag=k*(segments===2?.84:.43),lift=.12+amplitude*sin(beat-lag)-lag*.11;return Q(sign*lift,nose).multiply(Q(.17*cos(beat-lag),right))};q=i===root?flap(0):flap(i-root-1).invert().multiply(flap(i-root))}
   if(['LLeg','RLeg','L_Heel','R_Heel','LShank','RShank'].includes(j[i].name))q=Q(.85-.5*dive,right);
   if(['Tail','Rump','Pygostyle'].includes(j[i].name))q=Q(.17*cos(beat)+.22*dive,right);
   const p=V(...j[i].pivot),local=place(p.clone().sub(act(q,p)),q);palette[i]=j[i].parent<0?local:palette[j[i].parent].clone().multiply(local)
  }
 }
 return {seat,saddle,scale,height,size,palette}
}
export function flightPose(bind,j,page,t){const path=flightPath(page,t),{rot,lift,surge,dive,beat}=path,rig=animateFlight(bind,j,t,beat,surge,dive);if(!rig)return null;const altitude=rig.height+57*lift+5.4*dive+3.6*sin(.066*t)*lift,center=path.path(t).addScaledVector(up,altitude-.115*cos(beat));return {...path,center,bones:rig.palette,mount:place(center.clone().sub(act(rot,rig.seat.clone().multiplyScalar(rig.scale))),rot,rig.scale),rider:place(center,rot.clone().multiply(rig.saddle),rig.size)}}
export function flightLens(pose,page,t,aspect,dragon=false,flightRise=0,flightZoom=1){const high=smooth(t,59,141)-smooth(t,189,259),sweep=smooth(t,-20,225),bearing=pose.heading+.78+2.40*sweep+1.24*smooth(t,158,249),elevation=.13+.42*high+.72*smooth(t,176,256)+flightRise,ray=V(sin(bearing)*cos(elevation),sin(elevation),cos(bearing)*cos(elevation)),wide=smooth(t,13,77)-smooth(t,124,202),cruise=smooth(t,36,112),lead=dragon?1.04-3.36*wide-.34*cruise:0,track=V(sin(pose.heading),0,cos(pose.heading)),descent=smooth(t,203,268),focus=pose.center.clone().add(V(0,.16-high*.28,0)).addScaledVector(track,lead+7.4*descent),zoom=dragon?6.55+5.1*wide+1.38*cruise:5.6+1.26*wide+high*.68,radius=(zoom+13.9*descent)*max(1,min(1.74,1.26/aspect))/flightZoom,camera=focus.clone().addScaledVector(ray,radius),f=ray.clone().negate(),x=act(Q(pose.roll*.23,f),f.clone().cross(up).normalize()),y=x.clone().cross(f),h=.418+high*.067,w=aspect*h,view=new T.Matrix4().set(x.x,x.y,x.z,-x.dot(camera),y.x,y.y,y.z,-y.dot(camera),f.x,f.y,f.z,-f.dot(camera),0,0,0,1);
 // Metal clip depth [0,1] is remapped to OpenGL [-1,1]. The forward basis remains unchanged.
 const depth=1000/(1000-.085),clip=new T.Matrix4().set(1/w,0,0,0,0,1/h,0,0,0,0,2*depth-1,-2*.085*depth,0,0,1,0).multiply(view);
 const az=atan2(pose.inlet[0]-32*page.home[0],pose.inlet[1]-32*page.home[1])+4.34,sun=V(sin(az),.245,cos(az)).normalize(),vec=(v,w=0)=>[v.x,v.y,v.z,w];
 return {clip,eye:vec(camera,t),forward:vec(f),right:vec(x.multiplyScalar(w)),up:vec(y.multiplyScalar(h)),sun:vec(sun),seat:vec(pose.center,high),course:[sin(pose.heading),cos(pose.heading),pose.roll,dragon?1:0],route:[...page.home,...page.cursor].map(v=>v*32),inlet:pose.inlet}
}
