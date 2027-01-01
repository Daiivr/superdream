// Port of Superdream Emerald DexViewer.c, DexViewer.swift, DexSize.c and
// FlyMap.c regionChart. Copyright 2026 Anshu Chimala / contributors.
// PolyForm Noncommercial 1.0.0. User cartridge is read-only.
const TASK=0x03005e00,VIEW=0x02039b4c,CURRENT=0x02039b54,CB=0x030022c4,GRID=0x085a096c,RECORD=0x085a147c;
const heap=(p,n)=>!(p&3)&&p>=0x02000000&&p<=0x02040000-n;
const validID=i=>i>=1&&i<=251||i>=277&&i<=411;
export function regionChart(r,menuText){
 const sections=Array.from(r.copy(GRID,420)||[]);if(sections.length!==420)return null;const pins=[];
 for(let i=0;i<17;i++){const id=i===16?58:i,p=RECORD+8*id,x=r.byte(p),y=r.byte(p+1),width=r.byte(p+2),height=r.byte(p+3),text=r.word(p+4);
 if(!width||!height||x+width>28||y+height>15||text<0x08000000||text>0x08ffffe0||sections[y*28+x]!==id)return null;const name=menuText(r,text,32);if(!name)return null;pins.push({id,x,y,width,height,name})}
 return{sections,pins}
}
function area(r,p,result,s){
 let map=0;
 for(let t=TASK+40;t<TASK+16*40;t+=40)if(r.byte(t+4)===1&&[0x0813d42d,0x0813d5a1].includes(r.word(t))){if(map)return false;map=t}
 if(!map){s.leaving=result===1||result===2;return s.leaving}
 const m=r.word(0x0203ab7c),phase=r.half(map+8);if(result||!heap(m,0x15bc)||r.word(m+0x6e8)!==p+0x64e||r.half(m+14)!==s.species)return false;
 if(r.word(map)===0x0813d42d)return phase<=11;if(phase>3)return false;
 const cells=[];for(let i=0;i<420;i++){const tile=(Math.floor(i/28)+2)*32+i%28+1;if(r.half(m+0x116+tile*2)===0xa010)cells.push(i)}
 const count=r.half(m+0x112);if(count>32)return false;const points=[];
 for(let i=0;i<count;i++){const id=r.half(m+0x620+2*i);if(id>=213)return false;const q=RECORD+8*id,x=r.byte(q),y=r.byte(q+1),w=r.byte(q+2),h=r.byte(q+3);if(!w||!h||x+w>28||y+h>15)return false;points.push([x+(w-1)/2,y+(h-1)/2])}
 Object.assign(s,{cells,points,loaded:true,leaving:phase>=2,ready:phase===1});return true
}
function scope(r,s){
 const q=r.word(0x0203ab90);if(!heap(q,28))return false;const next=r.byte(q+16);if(next>9)return false;
 let samples=[0,0];if(next>=2){const pair=q+(next-2)*2;samples=[r.byte(pair),r.byte(pair+1)].map(n=>n>127?n-256:n)}
 Object.assign(s,{samples,sounding:next>=2,loaded:true,ready:true,replay:!r.byte(q+26)&&!r.byte(q+27)&&!!(r.word(0x03007424)>>>31)});return true
}
function measure(r,slot,entry,x){
 if(slot>=64)return null;const sprite=0x02020630+68*slot,scale=r.half(entry),offset=r.signedHalf(entry+2);
 if(!scale||!(r.byte(sprite+62)&1)||r.half(sprite+32)!==x||r.half(sprite+34)!==56||r.signedHalf(sprite+38)!==offset)return null;
 const tile=r.half(sprite+4)&1023;if(tile>960)return null;let top=64,bottom=0;
 for(let y=0;y<64;y++){const row=0x06010000+tile*32+Math.floor(y/8)*256+y%8*4;for(let col=0;col<8;col++)if(r.word(row+32*col)){top=Math.min(top,y);bottom=y+1;break}}
 return bottom>top?{scale,offset,top,bottom}:null
}
function figures(r,t,n){
 const save=r.word(0x03005d90);if(!heap(save,0x20)||r.byte(save+8)>1)return null;
 const entry=0x0856b5b0+32*n,subject=measure(r,r.half(t+16),entry+22,88),trainer=measure(r,r.half(t+18),entry+26,152);
 return subject&&trainer?{subject,trainer,inches:Math.floor((Math.floor(r.half(entry+12)*10000/254)+5)/10),personality:n===201?r.word(save+0x1c):0,female:!!r.byte(save+8)}:null
}
export function observeDexViewer(r,menuText){
 if(r.word(CB)!==0x080bb775||r.byte(TASK+4)!==1)return null;
 const parent=r.word(TASK),id=r.half(TASK+8),p=r.word(VIEW);if(![0x080bbc75,0x080bc361].includes(parent)||!id||id>=16||!heap(p,0x664))return null;
 const t=TASK+40*id,fn=r.word(t);if(r.byte(t+4)!==1)return null;const tab=r.byte(p+0x64d),result=r.byte(p+0x64e);if(tab>2||result>3)return null;
 let s={kind:'dex-viewer',frame:r.frame,mode:'area',ready:false,loaded:false,leaving:false,replay:false,sounding:false,samples:[0,0],cells:[],points:[]};
 switch(fn){
 case 0x080befd1:if(result!==tab+1)return null;s.mode=['area','cry','size'][tab];break;
 case 0x080bf0ad:if(result!==1&&result!==2)return null;break;
 case 0x080bf1b5:if(tab!==0)return null;break;
 case 0x080bf1ed:if(result!==1&&result!==2)return null;s.leaving=true;break;
 case 0x080bf251:if(result!==2)return null;s.mode='cry';break;
 case 0x080bf5cd:if(tab!==1||result)return null;s.mode='cry';break;
 case 0x080bf791:if(!result||tab!==1)return null;s.mode='cry';s.leaving=true;break;
 case 0x080bf82d:{const stage=r.byte(0x030026f8);if(stage>9||result!==3||tab!==2&&!(tab===1&&!stage))return null;s.mode='size';s.loaded=stage>=8;break}
 case 0x080bfbb1:if(tab!==2||result)return null;s.mode='size';s.loaded=s.ready=true;break;
 case 0x080bfc79:if(tab!==2||result!==1&&result!==2)return null;s.mode='size';s.loaded=s.leaving=true;break;
 default:return null
 }
 const cursor=r.half(p+0x60e),count=r.half(p+0x60c),row=p+4*cursor,mode=r.half(p+0x612);
 if(mode>1||cursor>=count||count>(mode?386:202)||r.word(CURRENT)!==row||!(r.byte(row+2)&1))return null;
 const n=r.half(row);if(!n||n>386)return null;let species=0;for(let i=1;i<=411;i++)if(validID(i)&&r.half(0x0831dc82+2*(i-1))===n){species=i;break}
 if(!species)return null;const name=menuText(r,0x083185c8+species*11,11);if(!name)return null;
 Object.assign(s,{species,name,national:n,caught:!!(r.byte(row+2)&2),prompt:s.mode,dim:r.half(0x02037fd8)>>6&31,neutral:!r.half(0x030022ec)&&!(r.byte(0x02037fdb)&128)});
 if(s.mode==='size'){if(!s.caught)return null;if(s.loaded){s.comparison=figures(r,t,n);if(!s.comparison)return null}}
 if(fn===0x080bf1b5&&!area(r,p,result,s))return null;
 if(fn===0x080bf5cd&&!scope(r,s))return null;
 if(s.mode==='area'){s.chart=regionChart(r,menuText);if(!s.chart)return null}
 if(!s.neutral||s.leaving)s.ready=false;return s
}
// Sampling clock mirrors DexViewer.sample: exactly two native cry scope
// samples per consecutive frame, discard discontinuities or changed species.
export class DexViewerClock{
 constructor(){this.reset()}
 reset(){this.last=null;this.trace=[]}
 observe(next){if(next?.kind!=='dex-viewer'||next.mode!=='cry'){this.reset();return next}
  const old=this.last;if(!old||old.species!==next.species)this.trace=[];
  if(!old||old.species!==next.species||next.frame!==old.frame){if(old&&old.species===next.species&&((old.frame+1)>>>0)!==next.frame)this.trace=[];if(next.loaded){this.trace.push(...(next.sounding?next.samples:[0,0]));if(this.trace.length>128)this.trace.splice(0,this.trace.length-128)}}
  this.last=next;return{...next,trace:[...this.trace]}
 }
}
export function viewerKey(s,t){
 if(!s.ready||!s.neutral||s.leaving)return 0;
 if(t.type==='back')return 2;if(t.type==='other')return s.mode==='area'?16:32;if(t.type==='size'&&s.mode==='cry'&&s.caught)return 16;if(t.type==='replay'&&s.mode==='cry'&&s.replay)return 1;return 0
}
export function figureSpan(f){return [f.top,f.bottom].map(row=>56+f.offset+(row-32)*256/f.scale)}
