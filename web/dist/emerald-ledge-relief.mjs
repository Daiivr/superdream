// Literal translation of Superdream LedgeRelief.swift and its native pose-ground rule.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// This is presentation only: the cartridge still owns movement and collision.
export function ledgeRelief(data,width,height){
 if(data==null)return null;
 const {rate,tiles,heights}=data;
 if(!Number.isInteger(rate)||rate<1||rate>32||!Array.isArray(tiles)||tiles.length>width*height||typeof heights!=='string'||heights.length>12*1024*1024||tiles.some(t=>!Number.isInteger(t)||t<0||t>=width*height))throw Error('Invalid native ledge relief');
 const bytes=Uint8Array.from(atob(heights),v=>v.charCodeAt(0)),n=rate+1,index=new Map();
 if(bytes.length!==tiles.length*n*n)throw Error('Invalid native ledge heights');
 for(let k=0;k<tiles.length;k++){if(index.has(tiles[k]))throw Error('Duplicate ledge relief tile');index.set(tiles[k],k)}
 return {rate,n,index,bytes};
}
export function reliefHeight(relief,x,z,width){
 if(!relief||!Number.isFinite(x)||!Number.isFinite(z))return 0;
 const tx=Math.round(x),tz=Math.round(z),k=relief.index.get(tx+tz*width);
 if(tx<0||tx>=width||tz<0||k===undefined)return 0;
 const {rate,n,bytes}=relief,u=(x-tx+.5)*rate,v=(z-tz+.5)*rate,i=Math.min(rate-1,Math.max(0,Math.trunc(u))),j=Math.min(rate-1,Math.max(0,Math.trunc(v))),a=u-i,b=v-j;
 const at=(i,j)=>bytes[k*n*n+j*n+i]/255;
 return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;
}
export function regionGround(placements,x,z){
 for(const {map,offset} of placements){const qx=x-offset.x,qz=z-offset.z;
  if(map.ledge&&qx>-.5&&qz>-.5&&qx<map.width-.5&&qz<map.height-.5)return reliefHeight(map.ledge,qx,qz,map.width)
 }
 return 0;
}
export function actorGround(actor,ground){
 const {px:x,pz:z,action,progress,facing}=actor;
 const a=progress;
 if(!(action>=12&&action<=15&&Number.isFinite(a)&&a>=0&&a<1))return ground(x,z);
 // EmeraldProfile.swift stores the two-tile leap direction in Pose.leap.
 const way=facing===2?[0,-1]:facing===3?[-1,0]:facing===4?[1,0]:[0,1];
 const from=ground(x-way[0]*2*a,z-way[1]*2*a),to=ground(x+way[0]*2*(1-a),z+way[1]*2*(1-a));
 return from+(to-from)*a;
}
