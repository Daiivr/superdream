// Sootopolis and Sky Pillar portions of original IceGym.c/.swift. Native cartridge owns ice,
// steps, the fall script and the actual landing clock.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
import * as T from './vendor/three/three.module.min.js';
import {InkGeometry} from './emerald-rescue-ink.mjs';
import {mirageFloorPose,mirageFloorPlayer,mirageFloorOpacity} from './emerald-mirage-floor.mjs';
export const ICE_GYM=15,ICE_BELOW=0x10f,ICE_PILLAR=0x5218,ICE_PILLAR_BELOW=0x5118;
export const iceGymPose=mirageFloorPose,iceGymPlayer=mirageFloorPlayer,iceGymOpacity=mirageFloorOpacity;
const {min,max,sin,cos,PI}=Math,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),add=(a,b,k=1)=>a.clone().addScaledVector(b,k),mul=(a,k)=>a.clone().multiplyScalar(k),sub=(a,b)=>a.clone().sub(b),ease=(a,b,v)=>{const t=min(1,max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
export function readIceCells(tiles,width=17,height=26){
 if(width!==17||height!==26||tiles?.length!==width*height)return null;
 const cells=[];let ice=0;for(let z=4;z<=19;z++)for(let x=3;x<=13;x++){const t=tiles[z*width+x]&1023;let kind;
 switch(t){case 0x20d:case 0x215:kind=0;break;case 0x20e:kind=1;break;case 0x206:kind=2;break;case 0x20f:case 0x207:if(x!==8||![4,5,10,11,15,16].includes(z))return null;kind=t===0x207?4:3;break;default:continue}
 if(kind<=2)ice++;cells.push({x,z,kind});if(cells.length>96)return null}
 return cells.length===70&&ice===64?cells:null
}
export function readPillarCells(tiles,width=14,height=14){
 if(width!==14||height!==14||tiles?.length!==196)return null;const cells=[];
 for(let z=0;z<14;z++)for(let x=0;x<14;x++){const t=tiles[z*14+x]&1023;if(t!==0x236&&t!==0x237)continue;if(cells.length>=96)return null;cells.push({x,z,kind:t===0x236?5:6})}return cells
}
export function readIceGym(r,id,locked){
 if(r?.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb||![ICE_GYM,ICE_BELOW,ICE_PILLAR,ICE_PILLAR_BELOW].includes(id))return null;
 const gym=id===ICE_GYM||id===ICE_BELOW,width=gym?17:14,height=gym?26:14;
 const save=r.word(0x03005d8c),layout=r.word(0x02037318);if(r.word(0x080000ac)!==0x45455042||r.byte(0x080000bc)||(save&3)||save<0x02000000||save>0x02040000-52||r.word(layout)!==width||r.word(layout+4)!==height)return null;
 const x=r.half(save),z=r.half(save+2);if(x>=width||z>=height)return null;const s={tick:r.word(0x030022e0),map:id,x,z,face:0,graphic:0,phase:0,progress:0,fade:0,cells:[]};let sprite=0;
 for(let i=0;i<16;i++){const o=0x02037350+36*i;if(!(r.byte(o)&1)||r.byte(o+8)!==255||!(r.byte(o+2)&1))continue;const slot=r.byte(o+4);if(slot>=64||r.byte(o+9)!==(id>>8)||r.byte(o+10)!==(id&255)||r.half(o+16)!==x+7||r.half(o+18)!==z+7)return null;sprite=0x02020630+68*slot;if(!(r.byte(sprite+62)&1)||r.half(sprite+46)!==i)return null;s.graphic=r.byte(o+5);s.face=r.byte(o+24)&15;break}if(!sprite)return null;
 const task=fn=>{for(let i=0;i<16;i++){const p=0x03005e00+40*i;if(r.byte(p+4)===1&&r.word(p)===fn)return p+8}return 0},tile=(a,b)=>r.half(0x02032318+2*((b+7)*(width+15)+a+7))&1023,transfer=to=>r.half(0x020322e4)===to&&r.byte(0x020322e6)===255&&r.half(0x020322e8)===x&&r.half(0x020322ea)===z;
 if(id===ICE_BELOW||id===ICE_PILLAR_BELOW){const p=task(0x080b6b95);if(!locked||!transfer(id)||!p)return null;const n=r.half(p);if(n<=2){s.phase=6;s.fade=(r.half(0x02037fd8)>>6)&31}else if(n===3){const h=-r.signedHalf(sprite+38);if(h<0||h>88)return null;s.phase=7;s.progress=88-h}else if(n===4)s.phase=8;else if(n===5||n===6){s.progress=r.half(p+4);if(s.progress>12)return null;s.phase=8}else return null;
 }else{
  if(locked){const pc=r.word(0x03000e48),t=r.half(0x020375c8),end=gym&&x===8?({17:0x08224ef5,12:0x08224f09,6:0x08224f1d}[z]):0;
   if(end&&t<=40&&(pc===end||pc===end+11)){s.phase=1;s.progress=40-t}
   else if((gym?[0x206,0x20e]:[0x237,0x236]).includes(tile(x,z)))switch(pc-(gym?0x08224f2a:0x082a8338)){case 0:s.phase=2;break;case 3:if(t<=20){s.phase=3;s.progress=20-t}break;case 13:s.phase=4;break;case 19:if(t<=60){s.phase=4;s.progress=63-t}break;case 22:case 23:if(transfer(gym?ICE_BELOW:ICE_PILLAR_BELOW)&&task(0x080afa0d)){s.phase=5;s.fade=(r.half(0x02037fd8)>>6)&31}break}
  }
  s.cells=(gym?readIceCells:readPillarCells)(Array.from({length:width*height},(_,i)=>tile(i%width,Math.floor(i/width))),width,height);if(!s.cells)return null
 }
 return s.fade<=16?s:null
}
export function iceGymCamera(s,player,aspect,quiet=false){
 if(s?.map!==ICE_GYM||!Number.isFinite(aspect)||aspect<=0)return null;const [x,z]=player,last=1-ease(9,12,z),middle=1-ease(14,17,z),puzzle=ease(3,6,z)*(1-ease(20,24,z)),plunge=quiet?0:s.phase===5?1:s.phase===4?ease(5,60,s.progress):0,span=3.65+(.92*middle+2.18*last)*puzzle,half=max(4.15,span/aspect),distance=max(12.8,2.08*half)*(1-.33*plunge),pitch=.86+.21*puzzle+.33*plunge,focus=mul(V(x+(8-x)*puzzle,.42,z-.35),1-plunge).addScaledVector(V(x,0,z),plunge),eye=add(focus,V(0,sin(pitch),cos(pitch)),distance),lens=max(12.8,2.08*half)/half;
 return {eye:eye.toArray(),focus:focus.toArray(),projection:new T.Matrix4().set(lens/aspect,0,0,0,0,lens,0,0,0,0,-1.004,-.2,0,0,-1,0)}
}
// Original AirGate.Vertex quantization, native IceGym.Mesh glass, fracture,
// stair and chute surfaces; no replacement tiles or inferred collision.
const quant=p=>Math.round(p*768)/768,channel=v=>{v/=255;let lin=v<=.04045?v/12.92:((v+.055)/1.055)**2.4;return (Math.round(160*Math.sqrt(lin))/160)**2};
export function iceGymGeometry(cells,state={phase:0,progress:0,z:0}){
 const p=[],n=[],c=[],uv=[],tree=[],indices=[],pearl=0xf2ffff,deep=0x17416c;
 function tile(cell,kind,lift=0){const {x,z}=cell,seed=(x*3+z*5+x*z)%4;
  function face(points,color){const normal=sub(points[1],points[0]).cross(sub(points[2],points[0])).normalize();if(normal.lengthSq()===0)return;const first=p.length/3;for(const q of points){p.push(quant(q.x)+x,quant(q.y)-.012+lift,quant(q.z)+z);for(const v of normal.toArray())n.push((Math.round(128+127*v)-128)/127);c.push(channel(color>>16&255),channel(color>>8&255),channel(color&255));uv.push(0,0);tree.push(0)}for(let i=2;i<points.length;i++)indices.push(first,first+i-1,first+i)}
  const rectangle=(x,z,x1,z1,y,col)=>face([V(x,y,z),V(x,y,z1),V(x1,y,z1),V(x1,y,z)],col),slash=(a,b,w,col)=>{const d=V(0,1,0).cross(sub(b,a)).normalize().multiplyScalar(w);face([a,sub(b,d),add(b,d)],col)};
  if(kind===0){const r=.473;rectangle(-.5,-.5,.5,.5,-.042,0x326994);const corners=[V(-r,0,-r),V(-r,0,r),V(r,0,r),V(r,0,-r)];for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4],edge=V(0,-.037,0);face([a,add(mul(a,1.049),edge),add(mul(b,1.049),edge),b],[0x7ecddc,0x468fb6,0x90e0ef,pearl][i])}const shift=seed*.035,a=V(-r,0,shift),b=V(shift,0,-r),c=V(-shift,0,r),d=V(r,0,-shift);face([corners[0],a,b],0x83d5e0);face([b,a,corners[1],c,d,corners[3]],[0xa5e9ef,0xa6e4ea,0x9be3ef,0xa8e6ed][seed]);face([c,corners[2],d],0x78c8e0);slash(V(-.45,.003,.33),V(.32,.003,-.45),.066,0xd8f9f7);slash(V(-.17,.004,.31),V(.40,.004,-.28),.015,pearl);slash(V(-.43,.004,-.19),V(-.18,.004,-.44),.012,0xa1ecf3);for(let i=0;i<3;i++){const x=.27+.058*i,z=.24+.081*((seed+i*2)%3),u=i===0?.028:.015;face([V(x-u,.003,z),V(x,.003,z+u),V(x+u,.003,z),V(x,.003,z-u)],0xc3f7ff)}
  }else if(kind===1||kind===2||kind===5||kind===6){const rock=kind>=5,hole=kind===2||kind===6,level=rock?.057:0,base=rock?.033:-.105,colors=rock?[0x857d8c,0x6e687c,0x8e8798,0x746c82,0x8a8094]:[0x448fbf,0x66b9cf,0x499dcb,0x52aec3,0x86d8e6];rectangle(-.5,-.5,.5,.5,base,hole?0x07162e:rock?0x322e45:deep);const center=V(-.093+.061*seed,level,.064-.05*((seed*3)%4)),rim=[],corners=[V(-1,0,-1),V(-1,0,1),V(1,0,1),V(1,0,-1)];for(let j=0;j<4;j++){const a=add(mul(corners[j],.495),V(0,level,0)),edge=mul(sub(corners[(j+1)%4],corners[j]),.495),off=((j*5+seed)%4)*.045;rim.push(a,add(a,edge,.23+off),add(a,edge,.74-off))}for(let i=0;i<rim.length;i++){const a=rim[i],b=rim[(i+1)%rim.length],d=sub(b,a),l=add(a,d,.045),r=add(b,d,-.045),inset=hole?.64+.09*((i+seed)%4):.07,u=add(center,sub(l,center),inset),v=add(center,sub(r,center),inset),down=V(0,base-level,0),dark=rock?0x373349:0x275486,tint=rock?0xb6abbb:pearl,lip=V(0,.003,0);face([u,l,r,v],colors[(seed+i*3)%colors.length]);face([u,v,add(v,down),add(u,down)],dark);face([l,u,add(u,down),add(l,down)],dark);slash(add(l,lip),add(mul(add(u,v),.5),lip),hole?.016:.011,tint);if(!hole){slash(add(add(l,sub(r,l),.51),lip),add(mul(add(u,l),.5),lip),.013,dark);slash(add(u,lip),add(add(l,d,.16),lip),.013,tint)}}
  }else if(kind===3){rectangle(-.5,-.5,.5,.5,-.081,deep);for(let i=0;i<8;i++){const x=i*.125-.5;rectangle(x,-.5,x+.116,.5,-.076,[0x2775a8,0x409fcc,0x5ebfdb][i%3])}}
  else if(kind===4){rectangle(-.49,-.5,.49,.5,-.035,0x233863);for(let i=0;i<4;i++){const z=i*.25-.5;rectangle(-.407,z,.407,z+.218,-.006,0xb6c7db);rectangle(-.407,z,.407,z+.037,0,pearl);rectangle(-.407,z+.17,.407,z+.218,0,0x7ba2bf)}for(const x of [-.452,.452]){rectangle(x-.041,-.5,x+.041,.5,0,0xaf803d);rectangle(x-.027,-.5,x+.027,.5,.007,0xeec782);rectangle(x-.013,-.5,x+.013,.5,.01,0xffedba)}}
 }
 for(const cell of cells)tile(cell,cell.kind);
 if(state.phase===1){const treads=cells.filter(cell=>cell.kind===3&&[1,2].includes(state.z-cell.z)).reverse();for(let i=0;i<treads.length;i++)tile(treads[i],4,-.143*(1-ease(6,31,state.progress-9*i)))}
 const g=new T.BufferGeometry();for(const [name,a,len] of [['position',p,3],['normal',n,3],['color',c,3],['uv',uv,2],['tree',tree,1]])g.setAttribute(name,new T.Float32BufferAttribute(a,len));g.setIndex(indices);return g
}
export class IceGymMotion{
 constructor(){this.reset()}
 reset(){this.state=null;this.lastSheet=null;this.strike=null}
 sample(s){if(!s){this.reset();return}const prev=this.state;if(prev&&prev.tick===s.tick&&prev.map===s.map)return;if(!prev||s.map!==prev.map||((s.tick-prev.tick)>>>0)>1)this.strike=null;else if(prev.phase===0&&s.phase===0&&s.map===ICE_GYM&&this.lastSheet?.[0]===s.x&&this.lastSheet?.[1]===s.z&&s.cells.some(c=>c.x===s.x&&c.z===s.z&&c.kind===1))this.strike={x:s.x,z:s.z,tick:s.tick};this.state=s;this.lastSheet=s.cells.some(c=>c.x===s.x&&c.z===s.z&&c.kind===0)?[s.x,s.z]:null;if(this.strike&&((s.tick-this.strike.tick)>>>0)>24)this.strike=null}
 draw(quiet=false){const g=new InkGeometry(),s=this.state;if(!s||quiet)return g;const frost=[.55,.93,1,.83],now=(s.tick%4096)*2*PI/4096,at=V(s.x,.074,s.z);
 const spray=(p,t,size,tint=frost,dust=false)=>{if(t<=0||t>=1)return;for(let j=0;j<12;j++){const seed=j*2.39996,dir=V(cos(seed),0,sin(seed)),tangent=dir.clone().cross(V(0,1,0)),out=(.12+(.7+.21*sin(seed*7))*t)*size,height=(2.4+1.6*cos(seed*6))*size*t*(1-t),mid=add(add(p,dir,out),V(0,height,0)),f=size*(.05+.025*cos(seed))*(1-t),axis=mul(add(dir,V(0,1.72-2.11*t,0)),f),wide=mul(tangent,(.53+.23*sin(t*11+seed))*f);g.strip([sub(mid,axis),mid,add(mid,axis)],[V(),wide,V()],tint,1);if(!dust)g.strip([sub(mid,axis),mid,add(mid,axis)],[V(),mul(wide,-.51),V()],[1,1,1,.85],1)}};
 if(this.strike)spray(V(this.strike.x,.05,this.strike.z),((s.tick-this.strike.tick)>>>0)/24,.62);if([3,4,8].includes(s.phase)){const rock=s.map!==ICE_GYM&&s.map!==ICE_BELOW;spray(at,s.phase===8?s.progress/12:s.phase===3?s.progress/44:(s.progress+21)/44,1.21,rock?[1,.79,.5,.75]:frost,rock)}
 for(const {x,z,kind} of s.cells){if(kind===0){const a=max(0,sin(now*21+x*1.91+z*4.29)-.96)*22;if(a>0){const p=V(x+.29,.023,z-.29),u=V(.086*a,0,0),v=V(0,.04*a,-.116*a),tint=[.94,1,1,a];g.strip([sub(p,u),p,add(p,u)],[V(),mul(v,.2),V()],tint,1);g.strip([sub(p,v),p,add(p,v)],[V(),mul(u,.26),V()],tint,1)}}if(kind===3)for(let i=0;i<4;i++){const offset=now*23+.24*z+.38*i,u=offset-Math.floor(offset),p=V(x-.36+.24*i,-.045,z+.68*(u-.5));g.strip([sub(p,V(0,0,.14)),p,add(p,V(0,0,.14))],[V(),V(.035,0,0),V()],frost,1)}}
 if(s.phase===1)for(let i=0;i<2;i++){const t=ease(4,30,s.progress-9*i),p=sub(at,V(0,0,i+t+.48)),u=V(.47,0,0);g.strip([sub(p,u),p,add(p,u)],[V(),V(0,0,.139),V()],[1,.76,.34,sin(t*PI)*.9],1);spray(p,t,.72)}
 return g}
}

// IceGym.sample: hold the fully covered source scene only while a genuine
// RegionLoad is in progress (at most sixteen emulated frames).
export class IceLoadHold{
 constructor(){this.reset()}
 reset(){this.source=null;this.frame=null;this.count=0;this.active=false}
 observe(s){
  if(!s){this.reset();return false}
  if(s.phase==='field'){
   const ice=s.iceGym;if(ice?.phase===5&&ice.fade===16&&[ICE_GYM,ICE_PILLAR].includes(ice.map)){this.source=ice.map;this.frame=s.frame;this.count=0;this.active=false}else this.reset();
   return false
  }
  if(!this.source||!s.iceGymLoad||s.destination!==(this.source===ICE_GYM?ICE_BELOW:ICE_PILLAR_BELOW)||!Number.isInteger(s.frame)||s.frame<this.frame||s.frame-this.frame>1){this.reset();return false}
  if(s.frame!==this.frame){this.count++;this.frame=s.frame}
  if(this.count>16){this.reset();return false}
  return this.active=true
 }
}
