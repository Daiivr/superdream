// Direct translation of NavPages.c owner/map/landmarks/navPagesAtlas and
// NavPages.swift NavProjection/NavPages map goal. Read-only cartridge.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
const ram=(r,p,n)=>!(p&3)&&p>=0x02000000&&p<=0x02040000-n&&r.valid(p,n);
const flag=(r,save,id)=>id<0x900&&!!(r.byte(save+0x1270+(id>>>3))&(1<<(id%8)));
const cell=(x,y)=>x>=0&&x<28&&y>=0&&y<15;
const signed8=b=>(b<<24)>>24,center=(x,y)=>[12+8*x,20+8*y];
function owner(r){
 if(r.word(0x030022c4)!==0x081c7401||r.word(0x080000ac)!==0x45455042||r.byte(0x080000bc))return null;
 const root=r.word(0x0203cf40),save=r.word(0x03005d8c);if(!ram(r,root,92)||!ram(r,save,0x31b0)||!flag(r,save,0x862))return null;
 let task=0x03005e00;for(;task<0x03006080;task+=40)if(r.byte(task+4)===1&&r.word(task)===0x081c742d)break;if(task===0x03006080)return null;
 const phase=r.half(task+8),id=r.word(root+4),handler=r.word(root);if(phase<2||phase>4||id!==6||handler!==0x081cc555||handler!==r.word(0x0861f3f0+28*id))return null;
 const data=r.word(root+28),atlas=r.word(root+32),p=r.word(root+80);
 if(!ram(r,data,20)||!ram(r,atlas,0x1948)||!ram(r,p,0x884)||p!==r.word(0x0203a144))return null;
 const callback=r.word(data+16);if(![0x081cc569,0x081cc5dd].includes(callback))return null;return{root,save,phase,id,data,callback,atlas,p}
}
function landmarks(r,o,s,text,part){
 if(s.areaType===2){
  for(let i=0;i<22;i++){const desc=0x08623118+8*i;if(r.half(desc)!==s.section||r.half(desc+2)!==part)continue;
   const p=o.atlas+0x818+200*i;for(let j=0;j<100;j++){const tile=r.half(p+2*j);if(tile<0x3001||tile>0x301e)return false;s.streets.push(tile&255)}break}
 }else if(s.areaType===1||s.areaType===4){
  for(let i=0;i<46;i++){const desc=0x085b91b8+8*i;if(r.byte(desc)!==s.section||r.byte(desc+1)!==part)continue;
   const list=r.word(desc+4);if(list<0x085b8000||list>=0x085b91b8)return false;
   const names=[];for(let j=0;j<8;j++){const entry=r.word(list+4*j);if(!entry)break;if(entry<0x085b8000||entry>=0x085b91b8)return false;
    const gate=r.half(entry+4);if(gate!==0xffff&&!flag(r,o.save,gate))continue;const p=r.word(entry),name=p>=0x08000000&&p<0x08ffffa0?text(r,p,96):null;if(!name||names.join(' • ').length+name.length+6>=256)return false;names.push(name)}
   s.detail=names.join(' • ');break}
 }return true
}
export function observeNavMap(r,text){
 const o=owner(r);if(!o)return null;let s={kind:'nav-map',frame:r.frame,ready:o.phase===3,neutral:!r.half(0x030022ec),closing:false,mode:'map',streets:[],title:'',detail:'',visited:0,prompt:'map'};
 if(o.phase===4)return {...s,mode:'opening',ready:false};
 const p=o.p,fn=r.word(p+24),scale=r.half(p+0x2c);if(![0x081230c5,0x08123191,0x08123255,0x08123335].includes(fn)||scale<128||scale>256||r.byte(p+0x78)>1)return null;
 s.closing=o.callback===0x081cc5dd;s.ready&&=!s.closing&&[0x081230c5,0x08123255].includes(fn);s.enlarged=!!r.byte(p+0x78);s.zoom=(256-scale)/128;s.section=r.half(p);s.areaType=r.byte(p+2);
 const cursor=p+(s.enlarged?0x64:0x54);s.x=r.half(cursor)-1;s.y=r.half(cursor+2)-2;s.playerX=r.half(p+0x74)-1;s.playerY=r.half(p+0x76)-2;
 if(!cell(s.x,s.y)||!cell(s.playerX,s.playerY)||s.areaType>4||s.section>0xd5||r.half(0x0400000c)!==0xa68a)return null;
 let [fx,fy]=center(s.x,s.y);if(fn===0x08123191){const remain=r.byte(p+0x7a);if(remain>4)return null;fx+=signed8(r.byte(p+0x7b))*(4-remain)*2;fy+=signed8(r.byte(p+0x7c))*(4-remain)*2}else if(fn===0x08123335){fx=56+r.signedHalf(p+0x5c);fy=72+r.signedHalf(p+0x5e)}
 if(fx<12||fx>228||fy<20||fy>132)return null;s.focus=[fx,fy];s.player=center(s.playerX,s.playerY);for(let i=0;i<16;i++)if(flag(r,o.save,0x86f+i))s.visited|=1<<i;
 if(s.areaType){const title=text(r,p+4,20);if(!title)return null;s.title=title.trimEnd();if(s.zoom&&!landmarks(r,o,s,text,r.byte(p+3)))return null}
 if(s.zoom&&s.detail)s.caption=s.detail;else if(s.enlarged&&s.streets.length){const sites=[[2,text(r,0x085ec791,96)],[3,'Gym'],[5,'Mart']];s.caption=sites.filter(([n,label])=>s.streets.includes(n)&&label).map(([n,label])=>n===2?label.toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase()):label).join('  •  ')}s.caption||=s.areaType===3?'Hoenn map   /   Unvisited':s.areaType===2?'Hoenn map   /   Visited':'Hoenn map';return s
}
export function navMapAtlas(r){
 const o=owner(r);if(!o||o.phase===4||r.half(0x0400000c)!==0xa68a)return null;
 const terrain=new Uint8Array(248*160);for(let y=0;y<160;y++)for(let x=0;x<248;x+=8){const tile=r.byte(0x06003000+Math.floor(y/8)*64+x/8),src=0x06008000+tile*64+y%8*8;for(let i=0;i<8;i++){let tone=r.byte(src+i);if(tone<113||tone>140)return null;terrain[y*248+x+i]=tone}}
 const sections=r.copy(0x085a096c,420);return sections?.length===420?{terrain,sections}:null
}
export class NavMapClock{
 constructor(){this.reset()}reset(){this.data=null}observe(s,r){if(s?.kind!=='nav-map'){this.reset();return s}if(s.mode==='opening'){this.reset();return s}if(!this.data)this.data=navMapAtlas(r);return this.data?{...s,atlas:this.data}:null}
}
export function navProjection(s,box){const t=s.zoom*s.zoom*(3-2*s.zoom),base=Math.min(box.w/256,(box.h-6)/148),scale=base*(1+t),x=124+(s.focus[0]-124)*t*.87,y=76+(s.focus[1]-76)*t*.87,origin=[box.x+box.w/2-x*scale,box.y+box.h/2-y*scale];return{scale,origin,point:([a,b])=>[origin[0]+a*scale,origin[1]+b*scale],cell:(a,b)=>{if(a<box.x||b<box.y||a>box.x+box.w||b>box.y+box.h||scale<=0)return null;const x=Math.floor((a-origin[0])/(scale*8))-1,y=Math.floor((b-origin[1])/(scale*8))-2;return cell(x,y)?[x,y]:null}}}
export function navMapKey(s,t){if(!s?.ready||!s.neutral||s.closing||s.mode!=='map')return 0;if(t.type==='back')return 2;if(t.type==='zoom')return 1;if(t.type==='locate')t={type:'cell',x:s.playerX,y:s.playerY};if(t.type!=='cell'||!Number.isInteger(t.x)||!Number.isInteger(t.y)||!cell(t.x,t.y))return 0;return (t.x===s.x?0:t.x>s.x?16:32)|(t.y===s.y?0:t.y>s.y?128:64)}
