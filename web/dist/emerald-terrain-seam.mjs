// Browser-only boundary integration: retain the two original authored
// material fields, blending their existing samples instead of building
// replacement geometry, changing tile data, or choosing new colors.
// Map positions are the original Region.links, in native tile units.
export function terrainSeam(a,b,{band=3}={}){
 const ax=a.x,az=a.z,bx=b.x,bz=b.z,aw=a.width,ah=a.height,bw=b.width,bh=b.height;
 let axis,border,side,start,end;
 if(bx===ax+aw||ax===bx+bw){axis=0;side=bx===ax+aw?-1:1;border=(side<0?bx:ax)-.5;start=Math.max(az,bz)-.5;end=Math.min(az+ah,bz+bh)-.5}
 else if(bz===az+ah||az===bz+bh){axis=1;side=bz===az+ah?-1:1;border=(side<0?bz:az)-.5;start=Math.max(ax,bx)-.5;end=Math.min(ax+aw,bx+bw)-.5}
 else return null;
 return end>start?{axis,border,side,start,end,band}:null
}
export function terrainSeamTouches(c,offset,s){
 const a=(s.axis===0?c.left+offset.x:c.near+offset.z),b=(s.axis===0?c.right+offset.x:c.far+offset.z),lo=Math.min(s.border,s.border+s.side*s.band),hi=Math.max(s.border,s.border+s.side*s.band),p=s.axis===0?c.near+offset.z:c.left+offset.x,q=s.axis===0?c.far+offset.z:c.right+offset.x;
 return b>=lo&&a<=hi&&q>=s.start&&p<=s.end
}
