// CableRide.swift, Region.c fieldCableRead and Field.metal skywayLight.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// The skyway is a render-only region; it never becomes a cartridge destination,
// collision grid or input mode. The game supplies the live transit counter.
export const CABLE_SKYWAY=254,CABLE_CABIN=9700,CABLE_OPPOSITE=9701,CABLE_PANELS=[9702,9703,9704,9705];
export const cableStation=id=>id===19||id===0x113;
const {sin,cos,PI,abs,min,max,floor,sqrt}=Math;
const ramp=f=>{const t=min(1,max(0,f));return t*t*(3-2*t)};
const pose=(id,px,pz,rest={})=>({id,graphic:-1,px,pz,yaw:0,lift:0,scale:1,tilt:0,phase:0,weight:0,progress:1,action:255,deck:true,...rest});
// Only call with the region verified against its loaded ROM map header.
export function readFieldCable(r,layoutId){
 if(!r||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb||!cableStation(layoutId))return null;
 const pc=r.word(0x03000e48),source=pc===0x0822ab65?19:pc===0x0822ac99?0x113:-1;
 if(source!==layoutId)return null;
 const cb=r.word(0x030022c4);let tick=-1;
 if(cb===0x08085e5d||cb===0x0814fcc9){if(!r.byte(0x03000f2c))return null}
 else if(cb===0x0815023d||cb===0x08150259){tick=r.half(0x02002de6);if(tick>617)return null}
 else return null;
 for(let i=0;i<16;i++){
  const o=0x02037350+i*36;
  if(!(r.byte(o)&1)||r.byte(o+8)!==255)continue;
  const graphic=r.byte(o+5);return graphic===0||graphic===89?{source,graphic,tick,phase:tick<0?1:2}:null
 }
 return null
}
export const cableHeight=x=>{const span=x/16-floor(x/16);return 5.3+.225*x-1.2*span*(1-span)};
export function cableProjection(aspect){
 if(!(aspect>0&&Number.isFinite(aspect)))throw Error('Invalid cable view aspect');
 const t=2.52*min(1,sqrt(aspect/.84));
 // Metal depth 0..1 -> WebGL -1..1, preserving original x/y.
 return [t/aspect,0,0,0,0,t,0,0,0,0,-1.002,-.16,0,0,-1,0]
}
function place(body,opening,returning=false){
 const base=returning?CABLE_OPPOSITE:CABLE_CABIN;
 const car={...body,id:base,asset:'props/gondola'};
 const doors=[0,1].map(side=>{
  const travel=(side===0?-1:1)*(.264+opening*.52);
  return {...body,id:CABLE_PANELS[(returning?2:0)+side],px:body.px+cos(body.yaw)*travel,pz:body.pz-sin(body.yaw)*travel,asset:'props/gondola-door'}
 });
 return [car,...doors]
}
export function cablePlatform(actors,mapId){
 if(!cableStation(mapId))return actors;
 // Native local actor 2 becomes pose id 1002 in EmeraldProfile.swift.
 const car=actors.find(a=>a.id===2&&a.graphic===114&&(a.mapId??mapId)===mapId);
 if(!car)return actors;
 const out=actors.filter(a=>a!==car).map(a=>a.id===255&&abs(a.px-car.px)<.35?{...a,lift:(a.lift||0)+.088*ramp((1.44-abs(a.pz-car.pz))*2)}:a);
 return [...out,...place(pose(CABLE_CABIN,car.px,car.pz,{mapId}),1)]
}
export function cableTransit(ride){
 if(!ride||ride.phase!==2||!cableStation(ride.source)||![0,89].includes(ride.graphic)||!Number.isInteger(ride.tick)||ride.tick<0||ride.tick>617)return null;
 const tick=ride.tick,t=tick/617,q=min(t,1-t),distance=q<.2?q*q*3.125:(q-.1)*1.25,along=t<.5?distance:1-distance,outbound=ride.source===19,sign=outbound?1:-1,x=5+38*(outbound?along:1-along),sec=tick/59.7275;
 const sway=.018*sin(2.91*sec)+.009*sin(sec*5.1);
 const body=pose(CABLE_CABIN,x,20-3.24*sway,{mapId:CABLE_SKYWAY,lift:cableHeight(x),tilt:sway});
 const other=pose(CABLE_OPPOSITE,48-x,16.35,{mapId:CABLE_SKYWAY,lift:cableHeight(48-x)});
 const glance=ramp((t-.24)*6)-ramp((t-.54)*5),facing=sign*(.42-1.18*glance+.19*sin(sec*1.28));
 const hero=pose(255,body.px,body.pz+.30,{mapId:CABLE_SKYWAY,graphic:ride.graphic,scale:.9,lift:body.lift+.088-.3*sway,tilt:sway,yaw:facing});
 const opening=sin(PI*t),radius=5.20+opening*4.08;let arc=-.58*sign*cos(PI*t);
 if(outbound)arc+=.032*(ramp((x-5.5)/4.5)-ramp((x-10)/10));
 const focus=[x+.35*sign*opening,body.lift+1.41,20],offset=[radius*sin(arc),1.85+1.48*opening,radius*cos(arc)];
 return {tick,actors:[...place(body,0),...place(other,0,true),hero],shot:{focus,offset,time:sec},opacity:ramp(tick/22)*ramp((617-tick)/23)}
}
export class CableRide {
 constructor(){this.reset()}
 reset(){this.tick=-1;this.opacity=1;this.shot=null;this.boarding=0;this.exitFrames=0;this.cached=null;this.lastFrame=null;this.lastMap=null}
 sample(ride,current,actors,frame,loading=false){
  // Rendering can sample several times per emulator tick. Native boarding
  // increments exactly once, not each culling or draw pass.
  if(frame===this.lastFrame&&current===this.lastMap)return this.cached;
  if(this.lastFrame!==null&&(frame<this.lastFrame||frame-this.lastFrame>120))this.reset();
  let result=null;
  if(ride?.phase===1&&ride.source===current){
   this.boarding++;const hero=actors.find(a=>a.id===255),body=actors.find(a=>a.id===CABLE_CABIN);
   if(this.boarding<=40&&hero&&body){
    const age=this.boarding,step=ramp(age/15),next={...hero,px:body.px,pz:body.pz+1-step*.79,yaw:PI*(1-ramp((age-12)/14)),weight:sin(step*PI),phase:4.44*step,lift:.088,deck:true};
    this.opacity=1-ramp((age-12)/21);result={tick:-1,opacity:this.opacity,shot:null,actors:[...actors.filter(a=>a.id!==255&&a.id!==CABLE_CABIN&&!CABLE_PANELS.slice(0,2).includes(a.id)),...place(body,1-ramp((age-14)/14)),next]}
   }
  }else if(ride?.phase===2){
   result=cableTransit(ride);
   if(result){this.boarding=0;this.tick=ride.tick;this.exitFrames=0;this.shot=result.shot;this.opacity=result.opacity}
  }else if(current===CABLE_SKYWAY&&loading&&this.tick===617&&this.exitFrames<20){
   this.exitFrames++;result=this.cached
  }
  if(!result&&(this.tick>=0||this.boarding>0))this.reset();
  this.cached=result;this.lastFrame=frame;this.lastMap=current;return result
 }
}

// Direct GLSL translation of MeadowNoise.h and Field.metal skywayLight.
// The renderer must opt in only for the native render-only skyway.
export const CABLE_LIGHT_GLSL=`
float cableSoftNoise(vec2 xy){vec2 uv=floor(xy);vec4 x=uv.x+vec4(0,1,0,1),y=uv.y+vec4(0,0,1,1);vec4 salt=fract(x*.03773+y*.1171);salt=fract((salt*17.334+2.121)*salt*(salt+17.61));vec2 f=fract(xy);f=f*f*(3.-2.*f);vec2 row=mix(salt.xz,salt.yw,f.x);return mix(row.x,row.y,f.y);}
float cableStoneGrain(vec2 xy){vec2 w=fwidth(xy);return mix(cableSoftNoise(xy),.5,smoothstep(.3,.9,max(w.x,w.y)));}
vec3 skywayLight(vec3 c,vec3 pigment,vec3 p,vec3 n,float sun,float materialKind,vec3 eye,float t){
 vec3 ray=normalize(p-eye);float warm=smoothstep(-.54,.73,ray.x);vec3 haze=mix(vec3(.53,.72,.97),vec3(1.24,.819,.54),warm*.71);
 if(materialKind==7.){vec2 uv=ray.xz/(.24+max(ray.y,0.));uv.x+=.039*t;float bank=.65*cableStoneGrain(uv*vec2(.72,1.32))+.35*cableStoneGrain(uv*3.5);vec3 sky=mix(haze,vec3(.061,.276,.684),smoothstep(-.05,.52,ray.y));return mix(sky,vec3(1.12,.87,.74),smoothstep(.52,.69,bank)*smoothstep(0.,.25,ray.y));}
 if(materialKind==31.||materialKind==32.){float grain=cableStoneGrain(p.xz*3.8+p.y*2.9),lobe=clamp(.41+dot(n,vec3(.58,.48,.22)),0.,1.),dapple=cableStoneGrain(p.xz*.19+.029*t);vec3 sky=vec3(.29,.40,.64)*(.88+.17*n.y),amber=vec3(1.25,.95,.53)*lobe*(.38+.62*sun)*smoothstep(.07,.64,dapple);c=pigment*(sky+amber)*(.84+.34*grain);}
 else if(materialKind==33.){vec2 uv=vec2(p.x*2.1,p.z*11.)+t*vec2(.46,.53);float wave=cableStoneGrain(uv+3.72*cableStoneGrain(uv*.293));c=pigment*(.62+.55*wave)+smoothstep(.69,.84,wave)*vec3(.88,.68,.37);}
 else if(materialKind==34.)c=pigment*1.34;
 else if(materialKind==0.){float sheen=pow(clamp(dot(n,normalize(vec3(.76,.6,.34)-ray)),0.,1.),38.);c+=sun*vec3(.64,.39,.24)*sheen+.091*pigment;}
 float range=distance(eye,p),low=1.-smoothstep(.2,7.,p.y),depth=smoothstep(9.,48.,range),mist=clamp(.094*low+.65*depth+.12*smoothstep(15.,32.,range),0.,1.);c=mix(c,haze,mist);
 float rise=p.y-eye.y;if(rise<-.1&&eye.y>6.9&&p.y<6.9){vec2 uv=mix(eye.xz,p.xz,(6.9-eye.y)/rise)*vec2(.146,.33);uv.x+=.057*t;float curl=.64*cableStoneGrain(uv)+.24*cableStoneGrain(uv*3.)+.12*cableStoneGrain(uv*7.),steam=smoothstep(.42,.73,curl)*smoothstep(.1,2.6,6.9-p.y);c=mix(c,haze+vec3(.19,.14,.1),steam*.73*smoothstep(1.,4.,eye.y-6.9));}return c;
}
`;

// Native RegionReadPhase load callbacks; only the terminal 617 frame may
// bridge to authentic station arrival. No invented destination or input.
export function cableLoading(r) {
 const cb=r.word(0x030022c4);
 if([0x08085fcd,0x08137201,0x08085ffd].includes(cb))return true;
 return cb===0x081371d5&&r.byte(0x03005e04)===1&&[0x08137405,0x08137421,0x081374c5,0x0813750d,0x08137575,0x081375bd,0x081375d9,0x08137679,0x081376dd].includes(r.word(0x03005e00))
}
export function cableAssetsReady(catalog){
 const a=catalog?.areas?.[CABLE_SKYWAY],e=catalog?.entries;
 return !!(a?.renderOnly&&e&&[a.metadata,a.mesh,'props/gondola/scene.json','props/gondola/scene.bin','props/gondola-door/scene.json','props/gondola-door/scene.bin'].every(k=>Object.hasOwn(e,k)))
}
export class CableView{
 constructor(){this.reset()}
 reset(){this.station=null;this.transit=null;this.cached=null;this.frame=null;this.exit=0}
 observe(s,catalog){
  if(!s||!cableAssetsReady(catalog)){this.reset();return s}
  if(this.frame!==null&&(s.frame<this.frame||s.frame-this.frame>120))this.reset();
  if(this.frame===s.frame)return this.cached;
  let view=s;
  if(s.phase==='field'&&cableStation(s.id))this.station=s;
  if(s.cable?.phase===1&&this.station?.id===s.cable.source){
   if(s.phase!=='field')view={...this.station,frame:s.frame,cable:s.cable,locked:true};
   this.transit=null;this.exit=0;
  }else if(s.cable?.phase===2){
   const a=catalog.areas[CABLE_SKYWAY],flight=cableTransit(s.cable);
   if(flight){const hero=flight.actors.find(a=>a.id===255);view={...s,phase:'field',id:CABLE_SKYWAY,group:null,number:null,width:a.width,height:a.height,renderOnly:true,locked:true,player:{...hero,x:Math.round(hero.px),z:Math.round(hero.pz)},actors:flight.actors.filter(a=>a.id!==255),props:[],cableFlight:flight};
    this.transit=view;this.exit=0
   }
  }else if(s.cableLoad&&this.transit?.cable?.tick===617&&this.exit<20){
   this.exit++;view={...this.transit,frame:s.frame}
  }else{this.transit=null;this.exit=0;if(!cableStation(s.id))this.station=null}
  this.frame=s.frame;this.cached=view;return view
 }
}
