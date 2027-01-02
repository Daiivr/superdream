// Adapted from Superdream's Mesh.h (MIT) and Emerald Renderer.swift (PolyForm Noncommercial).
// Copyright 2026 Anshu Chimala and contributors.
// Native packed vertex ABI from MetalCore/Mesh.h and Emerald Renderer.swift.
// Scene metadata/geometry remain external copyrighted artwork. Only the decoder is included.
// The same 20-byte vertex units, square-root color encoding and UInt32 indices are used.
export function validateChunk(c,bytes){
 const int=x=>Number.isSafeInteger(x)&&x>=0;
 if(!c||![c.start,c.count,c.vertex,c.stride,c.poses,c.tex,c.material,c.actor].every(int)||
   c.stride<20||c.stride%20||!c.count||c.count%3||!c.poses||c.poses>64||c.tex>64||
   c.vertex%4||c.start%4||c.vertex+c.stride*c.poses>c.start||c.start+c.count*4>bytes||
   ![c.left,c.right,c.near,c.far,c.top].every(Number.isFinite)||c.left>c.right||c.near>c.far)
   throw Error('Invalid native mesh span');
 return c;
}
export function decodeNativeChunk(c,vertices,indexBytes,{step=1,animate=false,crop=null}={}){
 validateChunk(c,Math.max(c.start+c.count*4,c.vertex+c.stride*c.poses));
 if(vertices.byteLength!==c.stride*(animate?c.poses:1)||indexBytes.byteLength!==c.count*4)throw Error('Wrong mesh bytes');
 const n=c.stride/20,d=new DataView(vertices.buffer,vertices.byteOffset,vertices.byteLength),iv=new DataView(indexBytes.buffer,indexBytes.byteOffset,indexBytes.byteLength);
 let seen=new Int32Array(n);seen.fill(-1);
 const source=[],indices=[];
 for(let i=0;i<c.count;i+=3*Math.max(1,step)){
  const ids=[iv.getUint32(i*4,true),iv.getUint32((i+1)*4,true),iv.getUint32((i+2)*4,true)];
  if(ids.some(u=>u>=n))throw Error('Index outside native vertex span');
  if(crop){const x0=d.getInt16(ids[0]*20,true)/768,x1=d.getInt16(ids[1]*20,true)/768,x2=d.getInt16(ids[2]*20,true)/768,z0=d.getInt16(ids[0]*20+4,true)/768,z1=d.getInt16(ids[1]*20+4,true)/768,z2=d.getInt16(ids[2]*20+4,true)/768;
   if(Math.max(x0,x1,x2)<crop.left||Math.min(x0,x1,x2)>crop.right||Math.max(z0,z1,z2)<crop.near||Math.min(z0,z1,z2)>crop.far)continue}
  for(let u of ids){let k=seen[u];if(k<0){k=source.length;source.push(u);seen[u]=k}indices.push(k)}
 }
 const p=new Float32Array(source.length*3),no=new Float32Array(p.length),color=new Float32Array(p.length),uv=new Float32Array(source.length*2),tree=new Float32Array(source.length);
 const readPosition=(arr,k,base)=>{arr[k*3]=d.getInt16(base,true)/768;arr[k*3+1]=d.getInt16(base+2,true)/768;arr[k*3+2]=d.getInt16(base+4,true)/768};
 const readNormal=(arr,k,base)=>{let x=d.getUint8(base+10)-128,y=d.getUint8(base+11)-128,z=d.getUint8(base+12)-128,norm=Math.hypot(x,y,z)||1;arr[k*3]=x/norm;arr[k*3+1]=y/norm;arr[k*3+2]=z/norm};
 for(let k=0;k<source.length;k++){
  const at=source[k]*20;readPosition(p,k,at);readNormal(no,k,at);
  uv[k*2]=d.getInt16(at+6,true)/1024;uv[k*2+1]=d.getInt16(at+8,true)/1024;
  tree[k]=d.getUint8(at+17);for(let j=0;j<3;j++)color[k*3+j]=(d.getUint8(at+14+j)/160)**2;
 }
 const ashBlade=c.ashTag===1130?new Float32Array(source.length*2):null;if(ashBlade)for(let k=0;k<source.length;k++){const id=source[k],root=(id-id%575)*20,x=Math.round(d.getInt16(root,true)/768)+2,z=Math.round(d.getInt16(root+4,true)/768)+2;ashBlade[2*k]=Math.max(0,Math.min(24,x+5*z));ashBlade[2*k+1]=id%5;}
 const poses=[],poseNormals=[];if(animate)for(let pose=1;pose<c.poses;pose++){const arr=new Float32Array(p.length),normal=new Float32Array(p.length);for(let k=0;k<source.length;k++){const base=pose*c.stride+source[k]*20;readPosition(arr,k,base);readNormal(normal,k,base)}poses.push(arr);poseNormals.push(normal);}
 return {positions:p,normals:no,colors:color,uv,tree,indices:new Uint32Array(indices),poses,poseNormals,sourceIndices:new Uint32Array(source),ashBlade};
}

// Renderer.swift uses adjacent packed native frames; use the identical linear
// sample on CPU for the rescue trainer, avoiding large GPU morph textures.
export function sampleNativePose(frames,phase,target){
 if(!frames.length||!Number.isFinite(phase)||frames.some(f=>f.length!==target.length))throw Error('Invalid native animation sample');
 const sample=Math.min(frames.length-1,Math.max(0,phase)),i=Math.floor(sample),j=Math.min(frames.length-1,i+1),t=sample-i,a=frames[i],b=frames[j];
 for(let k=0;k<target.length;k++)target[k]=a[k]+(b[k]-a[k])*t;
 return target
}
