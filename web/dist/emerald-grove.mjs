// Literal native Grove.swift packet layout and drawing budgets. Native
// compressed packets are decoded and hash-verified by the graphics installer.
// Copyright 2026 Anshu Chimala/contributors; PolyForm Noncommercial 1.0.0.
import {checkedAsset} from './emerald-assets.mjs';
const range=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
export function nativeGroveName(id){return id===0x900?'town':(id&255)+'.'+(id>>8)}
export function requiresOriginalField(catalog,id){const a=catalog?.areas?.[id],key='grove/'+nativeGroveName(id)+'.raw.bin';return !!a&&(!!a.nativeWithoutGrove||!!a.underwater||Object.hasOwn(catalog.derived||{},key)||Object.hasOwn(catalog.entries||{},key))}
export function grovePacket(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<16)throw Error('Truncated Grove packet');
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=Number(d.getBigUint64(0,true));
 if(!range(n,1,min(bytes.length-8,2*1024*1024)))throw Error('Invalid Grove header length');
 const head=JSON.parse(new TextDecoder().decode(bytes.subarray(8,8+n)));
 if(!range(head.bytes,1,64*1024*1024)||head.bytes!==bytes.length-8-n||!head.table)throw Error('Invalid Grove payload length');
 const raw=bytes.subarray(8+n),view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
 function span(name,stride,expected=null){
  const s=head.table[name];if(!Array.isArray(s)||s.length!==2||!range(s[0],0,raw.length)||s[0]%4||!range(s[1],0,Math.floor((raw.length-s[0])/stride))||expected!==null&&s[1]!==expected)throw Error('Invalid Grove span '+name);return{offset:s[0],count:s[1],bytes:raw.subarray(s[0],s[0]+s[1]*stride)};
 }
 function indices(name,expected,vertices){const s=span(name,2,expected),i=new Uint16Array(s.count);for(let k=0;k<s.count;k++){i[k]=view.getUint16(s.offset+2*k,true);if(i[k]>=vertices)throw Error('Invalid Grove index '+name)}return i}
 return{head,raw,view,span,indices};
}
const min=Math.min,max=Math.max,clamp=(x,a=0,b=1)=>min(b,max(a,x)),smooth=(a,b,p)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t)};
function half(bits){const s=(bits&32768)?-1:1,e=(bits>>>10)&31,m=bits&1023;if(e===31)return m?NaN:s*Infinity;if(!e)return s*2**-14*m/1024;return s*2**(e-15)*(1+m/1024)}
export function decodeGrovePlants(bytes){
 const p=grovePacket(bytes),h=p.head;if(!range(h.blades,7,9362)||!Array.isArray(h.kinds)||!range(h.kinds.length,1,32))throw Error('Invalid native Plants header');const corners=h.blades*7;
 const blades=Array.from({length:4},(_,i)=>{const s=p.span('tv'+i,48,corners),a=new Float32Array(corners*12);for(let k=0;k<a.length;k++)a[k]=p.view.getFloat32(s.offset+4*k,true);if(a.some(x=>!Number.isFinite(x)))throw Error('Invalid Blade values');return a});
 const bladeIndices=[5,3,1].map((t,i)=>p.indices('ti'+i,h.blades*t*3,corners));
 const kinds=h.kinds.map((k,i)=>{if(!range(k.base,0,65535)||!range(k.strokes,1,9362)||k.base+k.strokes*7>65536||!Array.isArray(k.solid)||k.solid.length!==3||k.solid.some(x=>!range(x,0,2e6)||x%3)||!Array.isArray(k.clusters)||k.clusters.length>7||k.clusters.some(x=>!Array.isArray(x)||x.length<4||x.some(n=>!Number.isFinite(n))))throw Error('Invalid native plant kind');
  const n=k.base+k.strokes*7,s=p.span('lv'+i,16,n),center=new Float32Array(n*3),out=new Float32Array(n*3),normal=new Float32Array(n*3),detail=new Float32Array(n*4),view=p.view;
  for(let j=0;j<n;j++){const o=s.offset+16*j;for(let a=0;a<3;a++){center[j*3+a]=view.getInt16(o+2*a,true)/6000;out[j*3+a]=view.getInt8(o+6+a)/360;normal[j*3+a]=view.getInt8(o+9+a)/127}detail[j*4]=view.getUint8(o+12)/255;detail[j*4+1]=view.getUint8(o+13);detail[j*4+2]=view.getUint8(o+14)/255;detail[j*4+3]=(view.getUint8(o+15)-128)/400}
  const indices=[5,4,2].map((t,n)=>p.indices('li'+i+['a','b','c'][n],k.solid[n]+k.strokes*t*3,k.base+k.strokes*7));return{...k,center,out,normal,detail,indices,vertices:n}});
 return{blades,bladeIndices,strokes:h.blades,kinds};
}
export function decodeGroveMap(bytes,plants){
 const p=grovePacket(bytes),h=p.head;if(!range(h.w,1,4096)||!range(h.h,1,4096)||![h.x0,h.z0].every(Number.isFinite)||!Array.isArray(h.place)||h.place.length>65536||!Array.isArray(h.cells))throw Error('Invalid Grove map header');
 const land=p.span('land',2,2*h.w*h.h),push=p.span('push',2,28*h.place.length),tufts=p.span('tufts',24),fields=[0,1,2].map(i=>p.span('field'+i,1,4*h.w*h.h).bytes);
 const list=(v,name)=>{if(!Array.isArray(v)||v.some(x=>!range(x,0,8192)))throw Error('Invalid Grove '+name);return new Set(v)};
 const cells=h.cells.map(r=>{if(r.length!==7||!range(r[0],0,3)||!range(r[3],0,tufts.count)||!range(r[4],1,tufts.count-r[3])||r.some(x=>!Number.isFinite(x)))throw Error('Invalid Grove cell');return{kind:r[0],x:r[1],z:r[2],first:r[3],count:r[4],low:r[5],high:r[6]}});
 const trees=h.place.map((r,i)=>{if(r.length!==7||!range(r[0],0,plants.kinds.length-1)||!range(r[1],0,4)||r[5]<=0||r.some(x=>!Number.isFinite(x)))throw Error('Invalid native tree');const pushData=Array.from({length:7},(_,c)=>Array.from({length:4},(_,a)=>half(p.view.getUint16(push.offset+2*(28*i+4*c+a),true))));if(pushData.flat().some(x=>!Number.isFinite(x)))throw Error('Invalid native tree cluster push');return{kind:r[0],palette:r[0]<5?r[1]:5,at:r.slice(2,6),give:r[6],push:pushData}});
 const data={at:new Float32Array(tufts.count*4),form:new Float32Array(tufts.count*4),tone:new Float32Array(tufts.count*4),more:new Float32Array(tufts.count*4),hang:new Float32Array(tufts.count*2)};
 for(let i=0;i<tufts.count;i++){const o=tufts.offset+24*i,v=p.view,u=n=>v.getUint8(o+n);data.at.set([v.getUint16(o,true)/256+h.x0,v.getUint16(o+2,true)/512-64,v.getUint16(o+4,true)/256+h.z0,v.getUint16(o+6,true)/16384],4*i);data.form.set([u(8)/255*.6,u(9)/255*6.2832,u(10)/255,u(11)/255*.6],4*i);data.tone.set([(u(12)-128)/127,u(13)/255,u(14)/255,(u(15)-128)/127],4*i);data.more.set([(u(16)-128)/63,(u(17)-128)/63,u(18)/255,u(19)/255],4*i);data.hang.set([(u(20)-128)/42,(u(21)-128)/42],2*i)}
 return{cells,trees,fields,land:land.bytes,tufts:data,ground:list(h.ground,'ground'),gone:list(h.gone,'gone'),leafy:list(h.leafy,'leafy'),stones:list(h.stones||[],'stones'),soil:h.soil??true,rect:[h.x0,h.z0,h.w/8,h.h/8],w:h.w,h:h.h};
}
export function grassDetail(q,share=1){return share*(1+(.55-1)*smooth(13,24,q)+(.24-.55)*smooth(24,38,q))}
export function crownDetail(q,share=1){return clamp(share*(1+(.62-1)*smooth(8,15,q)+(.20-.62)*smooth(16,27,q)+(.07-.20)*smooth(27,42,q)),.03,1)}
export function grassDraw(cell,eye,strokes,share=1,casting=false,castShare=1){const near=max(0,Math.hypot(eye[0]-cell.x,eye[1],eye[2]-cell.z)-3.2),level=casting?2:near<13?0:near<25?1:2,count=casting?max(3,Math.round(7*castShare)):max(1,min(strokes,Math.ceil(strokes*grassDetail(near,share))));return{level,count,indexCount:count*[5,3,1][level]*3,near}}
export function crownDraw(tree,eye,player,share=1,casting=false){const p=tree.at,q=Math.hypot(eye[0]-p[0],eye[1]-1,eye[2]-p[2]),level=casting?2:(q<12?0:q<23?1:2)+(Math.hypot(p[0]-player[0],p[2]-player[1])<12?3:0);return{level,keep:crownDetail(q,share)}}
export function groveBudget(share,triangles,most){if(!triangles)return share;const fit=clamp(share*most/triangles,.15,1);return fit<share||fit>share*1.04?share+(fit-share)*(fit<share?.25:.04):share}
export function replacesGrass(c,vertices,indices){
 if(c.material!==6||c.count<1)return false;const v=new DataView(vertices.buffer,vertices.byteOffset,vertices.byteLength),iv=new DataView(indices.buffer,indices.byteOffset,indices.byteLength),n=min(c.count,60);let green=0;
 for(let i=0;i<n;i++){const point=iv.getUint32(4*i*Math.floor(c.count/n),true);if(point>=vertices.length/20)return false;const at=point*20+14;if(v.getUint8(at+1)>1.02*v.getUint8(at)&&v.getUint8(at+1)>1.3*v.getUint8(at+2))green++}
 return green*2>n
}
export async function loadGrove(source,catalog,id,plants=null){const name=nativeGroveName(id),key='grove/'+name+'.raw.bin';if(!catalog.entries[key])return null;const decoded=plants??decodeGrovePlants(await checkedAsset(source,catalog,'grove/plants.raw.bin'));return{plants:decoded,map:decodeGroveMap(await checkedAsset(source,catalog,key),decoded)}}
// Renderer.swift TownAssets.filtered: replace only triangles with tagged
// leaf/hedge vertices while retaining original wood and structural triangles.
export function nativeWoodIndices(c,vertices,indices,hedges){
 if(c.actor!==0||c.count%3||c.count>2000000)return indices;
 const v=new DataView(vertices.buffer,vertices.byteOffset,vertices.byteLength),ix=new DataView(indices.buffer,indices.byteOffset,indices.byteLength),kept=[];
 for(let first=0;first<c.count;first+=3){let hidden=true,tree=false,tri=[];for(let i=first;i<first+3;i++){const index=ix.getUint32(i*4,true);if(index>=vertices.length/20)return indices;tri.push(index);const o=index*20,marker=v.getUint8(o+17),hedge=hedges&&v.getUint8(o+15)>2*v.getUint8(o+14);hidden=hidden&&(marker===1||hedge);tree=tree||marker!==0}if(hidden)continue;if(tree)return indices;kept.push(...tri)}
 if(kept.length===c.count)return indices;const out=new Uint8Array(kept.length*4),d=new DataView(out.buffer);kept.forEach((i,j)=>d.setUint32(j*4,i,true));return out
}
