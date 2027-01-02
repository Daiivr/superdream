// Direct translation of Region.c fieldScopeRemaining, FieldFooting.swift,
// and Field.metal's Kecleon reveal sweep. The actual sprite visibility
// pulses and the script delay are owned by the cartridge.
export function readFieldScope(r,actors,locked){
 if(r.crc32!==0x1f1c08fb||r.word(0x030022c4)!==0x08085e5d||!locked||r.word(0x03000e44)!==0x08099d95)return null;
 const pc=r.word(0x03000e48);if((pc!==0x081f56dd&&pc!==0x081e2661)||r.byte(pc-3)!==0x28)return null;
 const length=r.byte(pc-2)|(r.byte(pc-1)<<8),left=r.half(0x020375c8);if(!left||left>length)return null;
 const result={};for(const a of actors)if(a.graphic===204&&!a.distant)result[a.id]=left/length;
 return Object.keys(result).length?result:null;
}
export function scopeTilt(left){return .11*Math.sin(Math.PI*left)*left}
export const SCOPE_GLSL=`
vec3 fieldScopeSweep(vec3 c,vec3 p,vec4 reveal,float actorScale){
 if(reveal.w<=0.||reveal.w>1.||actorScale<=0.)return c;
 float t=1.-reveal.w;
 vec2 offset=p.xz-reveal.xy;
 float height=(p.y-reveal.z)/actorScale;
 float belt=.35+.034*sin(dot(offset,vec2(22.,14.)));
 float edge=abs(height-belt)-.76*t;
 float gleam=(1.-smoothstep(0.,.085,abs(edge)))*(1.-t);
 return mix(c,vec3(.66,1.,.88),.54*gleam);
}
`;
