// Direct translation of Superdream DojoLight.c, DojoLight.swift and DojoLight.h.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Read-only BPEE revision 0 field darkness; no inference from trainer flags.
const DOJO=0x0303,CLEAR=200,MAP=0x02037318,RADIUS=0x0854fe64,HEADERS=0x08486118;
export const DOJO_INK=[.0014,.0026,.0078];
const validROM=(r,a,n)=>a>=0x08000000&&a<=0x09000000-n&&r.valid(a,n);
function darkHeader(r,id){
 const n=id>>>8;if((id&255)!==24||n>=108)return 0;
 const h=r.word(HEADERS+4*n);
 return !(h&3)&&validROM(r,h,28)&&r.byte(h+21)===1?h:0;
}
export const dojoRequired=(r,id)=>id===DOJO||!!darkHeader(r,id);
function clearField(r){
 if((r.half(0x04000000)&0x180)!==0x100||r.half(0x04000008)!==0x1f08)return false;
 for(let y=0;y<20;y++)for(let x=0;x<30;x+=2)if(r.word(0x0600f800+y*64+x*2)&0x03ff03ff)return false;
 return true;
}
function reveal(r,s){
 const pc=r.word(0x03000e48),status=r.byte(0x03000e38);
 if(s.map===DOJO){
  if(pc===0x08271455)return status===0;
  if(pc<0x081fc720||pc>0x081fc762||(pc-0x081fc720)%11)return false;
 }else if(pc!==0x082926fa)return false;
 if(r.byte(pc-2)!==0x9a)return false;
 const next=r.byte(pc-1);if(next>=s.level||s.map!==DOJO&&next!==1)return false;
 const end=r.half(RADIUS+next*2);if(end<=s.radiusPixels||end>CLEAR)return false;
 if(status===0){s.radiusPixels=end;return true}if(status!==1)return false;
 for(let i=0;i<16;i++){
  const t=0x03005e00+40*i;if(r.byte(t+4)!==1||r.word(t)!==0x080afe09)continue;
  const phase=r.half(t+8),cursor=r.half(t+14);
  if(r.half(t+10)!==120||r.half(t+12)!==80||r.half(t+16)!==end||r.half(t+18)!==1||r.half(t+20)!==Number(next===0))return false;
  if(phase===2&&!next&&cursor===end+1)s.radiusPixels=end;
  else{const radius=cursor-(phase===0?.5:0);if(phase>1||radius<s.radiusPixels||radius>end)return false;s.radiusPixels=radius}
  return true;
 }
 return false;
}
export function readDojoLight(r,id){
 if(!r||r.word(0x030022c4)!==0x08085e5d||r.word(0x080000ac)!==0x45455042||r.byte(0x080000bc))return null;
 const save=r.word(0x03005d8c);if(save&3||save<0x02000000||save>0x02040000-0x34||!r.valid(save,0x34)||r.half(save+4)!==id)return null;
 const layout=r.half(save+0x32);
 if(id===DOJO){if(layout!==65||r.word(MAP)!==0x08427620)return null}
 else{const h=darkHeader(r,id);if(!h||r.byte(MAP+21)!==1||layout!==r.half(h+18)||layout!==r.half(MAP+18)||r.word(MAP)!==r.word(h)||r.word(MAP+4)!==r.word(h+4))return null}
 const level=r.byte(save+0x30);if(level>7)return null;
 const radiusPixels=r.half(RADIUS+level*2);if(level?(radiusPixels<24||radiusPixels>72):radiusPixels!==CLEAR)return null;
 const s={map:id,level,radiusPixels,revealing:false};
 if(level&&r.byte(0x03000f2c)===1)s.revealing=reveal(r,s)&&clearField(r);
 return s;
}
export function dojoUniform(s,hero){
 if(!s||!hero||s.radiusPixels>=CLEAR)return [0,0,0,0];
 const t=Math.max(0,(s.radiusPixels-120)/(CLEAR-120));
 return [hero.px,hero.pz,s.radiusPixels/16,1-t*t*(3-2*t)];
}
export function dojoBackdrop(s){return s&&s.map!==DOJO&&s.radiusPixels<CLEAR?DOJO_INK:null}
export const DOJO_ATTENUATE_GLSL=`
uniform vec4 dojoLamp;
vec3 dojoAttenuate(vec3 c,vec3 p,vec3 n){
 if(dojoLamp.w<=0.)return c;
 vec2 toHero=dojoLamp.xy-p.xz;
 float r=length(toHero),edge=r-dojoLamp.z;
 vec3 ray=vec3(toHero.x,1.1-p.y,toHero.y);
 float facing=clamp(dot(n,ray)*inversesqrt(.24+dot(ray,ray)),0.,1.);
 float core=1.-smoothstep(.38,1.48,r);
 vec3 warm=c*vec3(1.,.966,.889)+vec3(.057,.026,.009)*facing*(.38+.62*core);
 float shoulder=smoothstep(-.78,.18,edge);
 vec3 pool=mix(warm,c*vec3(.31,.43,.64),shoulder);
 float cover=smoothstep(-.43,.43,edge);
 return mix(c,mix(pool,vec3(.0014,.0026,.0078),cover),dojoLamp.w);
}
`;
