// Direct translation of BattleStage.swift Body, Pin, measure, observe,
// shape, measure(contact) and perch. Copyright 2026 Anshu Chimala and
// contributors; PolyForm Noncommercial 1.0.0. Reads only the mounted art.
import * as T from './vendor/three/three.module.min.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),toV=p=>V(...p);
const extrema=points=>{const lo=points[0].clone(),hi=lo.clone();for(const p of points){lo.min(p);hi.max(p)}return[lo,hi]};
const lowPin=(pins,axis)=>pins.reduce((a,b)=>!a||b.point.getComponent(axis)<a.point.getComponent(axis)?b:a,null);
const highPin=(pins,axis)=>pins.reduce((a,b)=>!a||b.point.getComponent(axis)>a.point.getComponent(axis)?b:a,null);
const nearest=(pins,aim)=>pins.reduce((a,b)=>!a||b.point.distanceToSquared(aim)<a.point.distanceToSquared(aim)?b:a,null);
// Source's high-level body measure identifies the eyes by dex manifest
// material/name, not the renderer's eye-texture number. In the original
// four verified dex manifests only Torchic and Mudkip have an 'eyes' label.
export const nativeMeasureEye=(actor,tex)=>(actor===280&&tex===4)||(actor===283&&tex===6);
export function readBodyPart(vertices,skin,eye=false){
 if(vertices.byteLength%20||skin.byteLength!==vertices.byteLength/20*8)throw Error('Invalid body pin range');
 const d=new DataView(vertices.buffer,vertices.byteOffset,vertices.byteLength),pins=[];
 for(let i=0;i<vertices.byteLength/20;i++){const at=i*20,row=i*8,point=V(d.getInt16(at,true)/768,d.getInt16(at+2,true)/768,d.getInt16(at+4,true)/768),joints=Array.from(skin.subarray(row,row+4)),bytes=Array.from(skin.subarray(row+4,row+8)),sum=bytes.reduce((a,b)=>a+b,0);if(sum!==255)throw Error('Invalid body weights');pins.push({point,joints,weights:bytes.map(x=>x/sum)})}
 return{pins,eye};
}
export function posePin(pin,palette){
 if(!pin||!palette)return null;const out=V();
 for(let i=0;i<4;i++){if(!pin.weights[i])continue;const m=palette[pin.joints[i]];if(!m)return null;out.addScaledVector(pin.point.clone().applyMatrix4(m),pin.weights[i])}
 return out;
}
export function measureBody(parts){
 const pins=parts.flatMap(p=>p.pins),eyePins=parts.filter(p=>p.eye).flatMap(p=>p.pins),points=pins.map(p=>p.point),eyes=eyePins.map(p=>p.point);
 if(!points.length)return null;const [lo,hi]=extrema(points),long=Math.max(.01,hi.z-lo.z),half=Math.max(.2,.35*hi.x),slices=Array(10).fill(null),cells=new Map();
 let top=null,tail=null,left=null,right=null;
 for(const p of points){if(Math.abs(p.x)>=half)continue;const i=Math.min(9,Math.floor((p.z-lo.z)/long*10));if(p.y>(slices[i]?.y??-1))slices[i]=p;if(p.z>-.05*long&&p.y>(top?.y??-1))top=p}
 for(const pin of pins){const p=pin.point;if(Math.abs(p.x)<half*1.4){const i=Math.min(11,Math.floor((p.z-lo.z)/long*12))*5+Math.min(4,Math.max(0,Math.floor((p.x/(half*1.4)+1)*2.5)));if(p.y>(cells.get(i)?.point.y??-1))cells.set(i,pin)}
  if(p.y>.12*hi.y&&p.z<(tail?.point.z??0))tail=pin;if(p.y>=.18*hi.y)continue;if(p.x>.055&&p.z>(left?.point.z??0))left=pin;else if(p.x<-.055&&p.z>(right?.point.z??0))right=pin}
 top=(top||V(0,hi.y,0)).clone();top.x*=.5;const cloud=[],step=Math.max(1,Math.floor(pins.length/420));for(let i=0;i<pins.length;i+=step)cloud.push(pins[i]);
 const body={front:hi.z,back:-lo.z,half:hi.x,top,ridge:slices.filter(Boolean),crest:[...cells.keys()].sort((a,b)=>a-b).map(k=>cells.get(k)),eyes:[],cloud,tail,forefeet:{left,right},leerEyes:null,lips:null,face:null,height:top.y,fullHeight:hi.y};
 if(eyes.length){const[a,b]=extrema(eyes);
  if(b.y-a.y<.5*hi.y&&b.z-a.z<.75*long){const center=a.clone().add(b).multiplyScalar(.5),iris=side=>nearest(eyePins,V(center.x+side*(b.x-a.x)*.33,center.y,b.z));body.leerEyes=[iris(-1),iris(1)]}
  if(b.x-a.x<1.6*hi.x&&b.y-a.y<.5*hi.y){body.face=[a.clone().sub(V(.05,.12,.05)),b.clone().add(V(.05,.06,.12))];for(let i=0;i<3;i++)body.eyes.push(lowPin(eyePins,i),highPin(eyePins,i));const y=Math.max(.2,(a.y+b.y)*.5),tip=Math.min(hi.z,b.z+.32*y),lip=(drop,inset)=>nearest(cloud,V(0,y-drop*y,tip-inset*y));body.lips=[lip(.13,.02),lip(.32,.14)];return body}
 }
 const z=Math.min(top.z,hi.z-.1),wide=Math.min(.3,hi.x*.5);body.face=[V(-wide,top.y*.6,z-.1),V(wide,top.y*.95,Math.min(hi.z,z+.45))];return body;
}
// Actual native observe is used for duel/fighter packs; opening rescue
// uses bind body at its resting mark. Preserve that distinction.
export class BodyPostures{
 constructor(){this.reset()}
 reset(){this.postures=new Map();this.tock=0}
 observe(slot,key,body,palette,{hold=false,size=1}={}){
  const oldEntry=this.postures.get(slot),old=oldEntry?.key===key?oldEntry.body:null;if(hold&&old)return old;
  const ridge=body.crest.map(p=>posePin(p,palette));if(!ridge.length||ridge.some(p=>!p||![p.x,p.y,p.z].every(Number.isFinite)))return old||body;
  const now={...body,ridge};const eyes=body.eyes.map(p=>posePin(p,palette)).filter(Boolean);
  if(eyes.length){const[lo,hi]=extrema(eyes);now.face=[lo.clone().sub(V(.05,.12,.05)),hi.clone().add(V(.05,.06,.12))];now.top=V((lo.x+hi.x)*.5,hi.y,(lo.z+hi.z)*.5)}
  else{const head=ridge.filter((_,i)=>body.crest[i].point.z>body.top.z-.35);now.top=head.length?head.reduce((a,b)=>b.y>a.y?b:a):body.top;const delta=now.top.clone().sub(body.top);now.face=body.face.map(p=>p.clone().add(delta))}
  if(old&&old.ridge.length===ridge.length){const ease=(a,b)=>a.clone().lerp(b,.05);now.ridge=old.ridge.map((p,i)=>ease(p,now.ridge[i]));now.top=ease(old.top,now.top);now.face=old.face.map((p,i)=>ease(p,now.face[i]))}
  if(!old||(slot%2===0)===(this.tock%2===0)){const lead=body.cloud.map(p=>posePin(p,palette)).filter(p=>p&&Math.abs(p.x)<.7).map(p=>p.z).sort((a,b)=>a-b);if(lead.length){const reach=lead[lead.length-1-Math.floor(lead.length/50)];now.front=old?old.front+(reach-old.front)*.06:reach}}
  else now.front=old.front;
  now.height=now.top.y;this.tock++;this.postures.set(slot,{key,body:now,size});return now;
 }
 resting(slot,key,body){const row=this.postures.get(slot);return row?.key===key?row.body:body}
}
export function bodyForm(body){return{front:Math.min(2.2,body.front),back:Math.min(1.5,body.back),half:Math.min(.95,body.half),height:Math.min(2.6,body.top.y),top:body.top.toArray(),ridge:body.ridge.map(p=>p.toArray())}}
export function bodyPerch(body,place,facing,project,size=1,reach=.17){
 const world=p=>V(place[0]+facing[0]*p.z*size+facing[1]*p.x*size,p.y*size+.012,place[1]+facing[1]*p.z*size-facing[0]*p.x*size);
 const top=project(world(body.top));if(!top)return null;const crown={...top};let whole=[top.x,top.y,top.x,top.y],face=[Infinity,Infinity,-Infinity,-Infinity];const extend=(b,p)=>{b[0]=Math.min(b[0],p.x);b[1]=Math.min(b[1],p.y);b[2]=Math.max(b[2],p.x);b[3]=Math.max(b[3],p.y)};
 for(const p of body.ridge){const v=project(world(p));if(!v)continue;extend(whole,v);const foot=project(world(V(p.x,.05,p.z)));if(foot)extend(whole,foot);if(Math.abs(v.x-crown.x)<reach)crown.y=Math.min(crown.y,v.y)}
 for(const x of body.face.map(p=>p.x))for(const y of body.face.map(p=>p.y))for(const z of body.face.map(p=>p.z)){const p=project(world(V(x,y,z)));if(!p)return null;extend(face,p)}
 const rect=b=>({x:b[0],y:b[1],w:b[2]-b[0],h:b[3]-b[1]});return{crown,face:rect(face),body:rect(whole)};
}
export function bodyShape(body,palette,pose={}){let pts=palette?body.cloud.map(p=>posePin(p,palette)).filter(Boolean):[];if(!pts.length)pts=body.cloud.map(p=>p.point);if(!pts.length)pts=[...body.ridge,V(0,body.top.y*.5,body.front)];const q=new T.Quaternion().setFromEuler(new T.Euler(pose.tilt||0,pose.yaw||0,0,'YXZ'));return pts.map(p=>p.clone().multiplyScalar(pose.scale??1).applyQuaternion(q).add(V(0,pose.y||0,0)))}
export function skinContact(striker,target,travel){const height=Math.max(.6,...target.map(p=>p.y)),lead=(pts,low,high)=>{const kept=pts.filter(p=>Math.abs(p.x)<.75&&p.y>low&&p.y<high).sort((a,b)=>b.z-a.z);return kept[Math.min(kept.length-1,Math.floor(kept.length/60))]};const tip=lead(striker,.08,height+.2);if(!tip)return null;const level=Math.min(tip.y,height-.25),skin=lead(target,level-.32,level+.32)||lead(target,.05,height);return{reach:tip.z,surface:skin?.z??.58,gap:2.6-travel}}
export function rearPoint(b,palette){return posePin(b.tail,palette)||b.tail?.point||b.ridge[0]||V(0,.39,-b.back)}
export function forefoot(b,palette,left){return posePin(b.forefeet[left?'left':'right'],palette)}
export function leerOrigin(b,palette,ally){return posePin(b.leerEyes?.[ally?0:1],palette)||V((b.face[0].x+b.face[1].x)*.5,(b.face[0].y+b.face[1].y)*.5,b.face[1].z)}
export function howlOrigin(b,palette){const a=posePin(b.lips?.[0],palette),z=posePin(b.lips?.[1],palette);return a&&z?a.add(z).multiplyScalar(.5):V((b.face[0].x+b.face[1].x)*.5,b.face[0].y,b.face[1].z)}
