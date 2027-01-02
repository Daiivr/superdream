// Canvas ports of native FlyChart.swift (survey fallback), DexViewer.swift
// scope plate and DexSize.swift size print. PolyForm Noncommercial 1.0.0.
import {figureSpan} from './emerald-dex-viewer.mjs';
import {checkedAsset} from './emerald-assets.mjs';
const sea='#7ff5d4',sun='#ffd251',paper='#fff9e6',ink='#060e1a';
const rgba=(hex,a=1)=>'rgba('+((hex>>16)&255)+','+((hex>>8)&255)+','+(hex&255)+','+a+')';
const line=(c,p,color,w,a=1)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.strokeStyle=rgba(color,a);c.lineWidth=w;c.stroke()};
const oval=(c,x,y,w,h,color,a=1)=>{c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=rgba(color,a);c.fill()};
const poly=(c,p,color,a=1)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=rgba(color,a);c.fill()};
function rand(seed=575){return()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return(seed>>>8)/16777216}}
const seaID=id=>id>=20&&id<=24||id>=39&&id<=49;
function compass(c,x,y){c.save();c.translate(x,y);for(let i=0;i<8;i++){let d=i===0?1.4:i%2===0?1.2:.79;poly(c,[0,0,-.19,-.19,0,-d],0xfce8a7,.8);poly(c,[0,0,.19,-.19,0,-d],0x7ec6c5,.8);c.rotate(Math.PI/4)}for(let r of [.87,.96]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle=rgba(0xfff3c1,.48);c.lineWidth=.04;c.stroke()}oval(c,0,0,.15,.15,0xfff1b9);c.restore()}
export function roadSegments(g,pins){const roads=[],shipping=[];const broad=i=>g[i]>=39&&g[i]<=43;function edge(a,b){const x=a%28,y=Math.floor(a/28);if(g[a]>=50||g[b]>=50)return;const over=seaID(g[a])||seaID(g[b]);if(broad(a)||broad(b)){if(b-a===1){if(y>0&&g[a-28]<50&&g[b-28]<50){let end=b;while(end%28<27&&broad(end)&&broad(end+1))end++;if(!broad(a)||!broad(b)||g[end-28]<50)return}}else{if(b<392&&g[b+28]>=50&&broad(b))return;if(!pins.some(pin=>pin.x===x&&pin.y>=1&&pin.y<15&&broad((pin.y-1)*28+x)))return}}(over?shipping:roads).push([x,y,b%28,Math.floor(b/28)])}
 for(let i=0;i<420;i++){if(i%28<27)edge(i,i+1);if(i<392)edge(i,i+28)}return{roads,shipping}}
function strokes(c,segments,color,w,a=1){c.beginPath();for(const p of segments){c.moveTo(p[0],p[1]);c.lineTo(p[2],p[3])}c.strokeStyle=rgba(color,a);c.lineWidth=w;c.stroke()}
function survey(c,sections,pins,random){
 const banks=[];for(let i=0;i<420;i++)if(sections[i]<50&&!seaID(sections[i]))banks.push([i%28,Math.floor(i/28),.84+random()*.55,.82+random()*.48]);for(const pin of pins)banks.push([pin.x+(pin.width-1)/2,pin.y+(pin.height-1)/2,pin.width/2+.66,pin.height/2+.58]);
 if(!banks.length)return;
 // Translate CGPath.normalized(): union the actual ellipses, then stroke
 // only arcs exposed on the union boundary. Root-finding at intersections
 // retains the smooth original coast rather than painting overlapping rings.
 const p=new Path2D(),coast=new Path2D(),tau=2*Math.PI;
 for(let i=0;i<banks.length;i++){
  const [x,y,w,h]=banks[i];p.moveTo(x+w,y);p.ellipse(x,y,w,h,0,0,tau);
  const neighbors=banks.filter((b,j)=>i!==j&&Math.abs(b[0]-x)<b[2]+w&&Math.abs(b[1]-y)<b[3]+h);
  const exposed=t=>{const px=x+w*Math.cos(t),py=y+h*Math.sin(t);return !neighbors.some(([cx,cy,rx,ry])=>((px-cx)/rx)**2+((py-cy)/ry)**2<1-1e-10)};
  const intervals=[],steps=256;let was=exposed(0),start=was?0:null;
  for(let j=1;j<=steps;j++){const t=tau*j/steps,next=exposed(t);if(next!==was){let a=t-tau/steps,b=t;for(let z=0;z<20;z++){const m=(a+b)/2;if(exposed(m)===was)a=m;else b=m}
   const cut=(a+b)/2;if(was){intervals.push([start,cut]);start=null}else start=cut;was=next}}
  if(was)intervals.push([start,tau]);for(const [a,b] of intervals){coast.moveTo(x+w*Math.cos(a),y+h*Math.sin(a));coast.ellipse(x,y,w,h,0,a,b)}
 }
 const strokeCoast=(w,col,a=1)=>{c.strokeStyle=rgba(col,a);c.lineWidth=w;c.stroke(coast)};
 for(let [w,col,a] of [[1.4,0x34c2c7,.17],[.92,0x7df4dd,.18],[.68,0xc0ffff,.48],[.59,0x47bfc0,1],[.33,0xeafad2,1],[.19,0xe9c582,1]])strokeCoast(w,col,a);
 const minX=Math.min(...banks.map(b=>b[0]-b[2])),maxX=Math.max(...banks.map(b=>b[0]+b[2])),minY=Math.min(...banks.map(b=>b[1]-b[3])),maxY=Math.max(...banks.map(b=>b[1]+b[3]));c.save();c.clip(p);
 const g=c.createLinearGradient(maxX,maxY,minX,minY);g.addColorStop(0,'#3e936e');g.addColorStop(1,'#7aba6e');c.fillStyle=g;c.fillRect(minX,minY,maxX-minX,maxY-minY);
 for(let i=0;i<Math.floor((maxX-minX)*(maxY-minY)*2);i++)oval(c,minX+random()*(maxX-minX),minY+random()*(maxY-minY),random()*1.4,random()*.96,random()>.4?0xe0df60:0x0d6b5d,.14);
 strokeCoast(.61,0xaed171,.35);strokeCoast(.19,0xe4d788,.72);c.restore()
}
const charts=new Map();
export function chartBase(chart,w,h,mask=0){
 const key=w+'x'+h+':'+mask+':'+chart.sections.join(',');if(charts.has(key))return charts.get(key);
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d'),unit=w/30,random=rand();c.scale(unit,unit);c.translate(1.5,1.5);c.lineCap='round';c.lineJoin='round';const g=c.createLinearGradient(20,14,11,0);g.addColorStop(0,'#114564');g.addColorStop(1,'#206584');c.fillStyle=g;c.fillRect(-1.5,-1.5,30,17);
 for(let n=-1;n<=28;n++)line(c,[n,-1.5,n,15.5],0xb4e8e1,.02,.14);for(let n=-1;n<=15;n++)line(c,[-1.5,n,28.5,n],0xb4e8e1,.02,.14);
 for(let i=0;i<260;i++){let x=random()*30-1.5,y=random()*17-1.5;line(c,[x,y,x+random()*.28+.06,y],0xb6f9f1,.046,.15+.3*random())}
 compass(c,25.8,.85);survey(c,chart.sections,chart.pins,random);
 const {roads,shipping}=roadSegments(chart.sections,chart.pins);for(let i=0;i<420;i++)if(chart.sections[i]>=39&&chart.sections[i]<=43)oval(c,i%28,Math.floor(i/28),.06,.06,0xaddaec,.62);
 strokes(c,roads,0x744521,.43,.65);strokes(c,roads,0xe79442,.32);strokes(c,roads,0xffe8a7,.154);strokes(c,shipping,0x154969,.37,.71);strokes(c,shipping,0x43bfd5,.23,.8);c.setLineDash([.14,.19]);strokes(c,shipping,0xe4fcfc,.1,.93);c.setLineDash([]);
 for(const [i,pin] of chart.pins.entries()){let open=!!(mask&(1<<i)),x=pin.x+(pin.width-1)/2,y=pin.y+(pin.height-1)/2,r=open?.41:.31,w=pin.width-1,h=pin.height-1;c.beginPath();c.roundRect(x-w/2-r,y-h/2-r,w+2*r,h+2*r,r);c.save();c.beginPath();c.roundRect(x-w/2-r,y-h/2-r+.14,w+2*r,h+2*r,r);c.strokeStyle=rgba(0x092942,.48);c.lineWidth=.24;c.stroke();c.restore();c.beginPath();c.roundRect(x-w/2-r,y-h/2-r,w+2*r,h+2*r,r);c.strokeStyle=rgba(0x102639);c.lineWidth=.22;c.stroke();c.fillStyle=open?'#cc2544':'#25415b';c.fill();c.strokeStyle=open?'#fff9d4':'#a3c6c3';c.lineWidth=.12;c.stroke();if(open){oval(c,x-.045,y-.04,.18,.18,0xffb05f);oval(c,x-.09,y-.10,.123,.123,0xfff9cd)}else line(c,[x-.1,y,x+.1,y],0xacc4c8,.078)}
 c.beginPath();c.roundRect(-1.38,-1.38,29.76,16.76,.65);c.strokeStyle=rgba(0xb2e0d6,.49);c.lineWidth=.044;c.stroke();
 if(charts.size>2)charts.delete(charts.keys().next().value);charts.set(key,canvas);return canvas
}
export function paintArea(ctx,w,h,s,reduced=false){
 ctx.clearRect(0,0,w,h);if(!s.chart)return;let width=Math.min(w,h*30/17),height=width*17/30,x=(w-width)/2,y=(h-height)/2;
 const W=Math.max(1,Math.round(width)),H=Math.max(1,Math.round(height));ctx.drawImage(chartBase(s.chart,W,H),x,y,width,height);ctx.save();ctx.translate(x,y);ctx.scale(width/30,width/30);ctx.translate(1.5,1.5);
 const pulse=reduced?.5:(1-Math.cos(s.frame%72*Math.PI/36))/2;
 ctx.fillStyle=rgba(0xffd251,.62+pulse*.3);ctx.strokeStyle=rgba(0x060e1a,.7);ctx.lineWidth=.065;
 for(const i of s.cells){ctx.fillRect(i%28-.5,Math.floor(i/28)-.5,1,1);ctx.strokeRect(i%28-.5,Math.floor(i/28)-.5,1,1)}
 for(let [px,py] of s.points){ctx.beginPath();ctx.arc(px,py,.62+pulse*.25,0,Math.PI*2);ctx.lineWidth=.14;ctx.strokeStyle=sun;ctx.stroke();ctx.beginPath();ctx.arc(px,py,.38,0,Math.PI*2);ctx.fillStyle=paper;ctx.fill();ctx.strokeStyle=ink;ctx.stroke()}
 ctx.restore()
}
export function paintCry(c,w,h,trace){
 c.clearRect(0,0,w,h);const inset=10,x=inset,y=inset,bw=w-2*inset,bh=h-2*inset;c.strokeStyle=rgba(0x7ff5d4,.14);c.lineWidth=1;c.beginPath();for(let i=0;i<=16;i++){let px=x+bw*i/16;c.moveTo(px,y);c.lineTo(px,y+bh)}for(let j=0;j<=8;j++){let py=y+bh*j/8;c.moveTo(x,py);c.lineTo(x+bw,py)}c.stroke();
 if(!trace?.length)return;c.beginPath();let px,py;trace.forEach((value,i)=>{px=x+bw-(trace.length-1-i)*bw/127;py=y+bh/2-value*bh/256;if(i)c.lineTo(px,py);else c.moveTo(px,py)});c.lineJoin='round';c.strokeStyle=rgba(0x7ff5d4,.16);c.lineWidth=7;c.stroke();c.strokeStyle=sea;c.lineWidth=2.2;c.stroke();c.fillStyle=sun;c.beginPath();c.arc(px,py,4,0,Math.PI*2);c.fill()
}
// Native projection: coordinates are packed little-endian int16 vertices,
// retain positive winding only; no face art is stretched into a body.
export function projectTriangles(scene,bytes,actor){
 if(!scene||!Array.isArray(scene.chunks)||!scene.chunks.length||scene.bytes!==bytes.byteLength)return null;
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),tri=[],bounds=[Infinity,Infinity,-Infinity,-Infinity];let total=0;
 for(const m of scene.chunks){if(![m.vertex,m.stride,m.start,m.count].every(Number.isSafeInteger)||m.actor!==actor||m.vertex<0||m.vertex>bytes.length||m.stride<=0||m.stride>bytes.length-m.vertex||m.stride%20||m.start<m.vertex+m.stride||m.start>bytes.length||m.count<=0||m.count%3||m.count>(bytes.length-m.start)/4)return null;total+=m.count;if(total>1500000)return null;
  const point=i=>{const index=d.getUint32(m.start+4*i,true);if(index>=m.stride/20)return null;const off=m.vertex+20*index;return[d.getInt16(off,true)*.22+d.getInt16(off+4,true)*.976,d.getInt16(off+2,true)]};
  for(let i=0;i<m.count;i+=3){const a=point(i),b=point(i+1),q=point(i+2);if(!a||!b||!q)return null;if((b[0]-a[0])*(q[1]-a[1])<=(b[1]-a[1])*(q[0]-a[0]))continue;for(const p of [a,b,q]){bounds[0]=Math.min(bounds[0],p[0]);bounds[1]=Math.min(bounds[1],p[1]);bounds[2]=Math.max(bounds[2],p[0]);bounds[3]=Math.max(bounds[3],p[1])}tri.push(...a,...b,...q)}
 }
 return tri.length&&bounds[2]>bounds[0]&&bounds[3]>bounds[1]?{tri,bounds}:null
}
export function modelKey(catalog,s){
 if(catalog.version!==1||catalog.unownForms!=='abcdefghijklmnopqrstuvwxyz!?'||catalog.nationalToInternal?.length!==387||catalog.internalToNational?.length!==440)return null;
 const n=catalog.internalToNational[s.species],species=catalog.nationalToInternal[n];if(n!==s.national||species!==s.species)return null;
 let form=n===386?'speed':'normal',key=String(species);if(n===201){const p=s.comparison.personality>>>0;form=catalog.unownForms[(((p>>>18)&192)|((p>>>12)&48)|((p>>>6)&12)|(p&3))%28];key+='-'+(form==='!'?'exclamation':form==='?'?'question':form)}
 const pack=catalog.packs?.[key],actor=species>=277&&species<400?species:256;if(!pack||pack.key!==key||pack.species!==species||pack.national!==n||pack.shiny!==false||pack.form!==form||pack.actor!==actor)return null;
 const rig=pack.source==='appearance-v4/'+species;if(rig&&!(pack.joints>=6&&pack.joints<=64))return null;if(!rig&&(n===201&&form!=='f'||n===386&&form!=='normal'&&pack.source!=='multiform/386-3.glb'||n!==386&&pack.source!=='regular/'+n+'.glb'))return null;
 if(rig&&n===201){const base=catalog.templates?.[String(species)]??catalog.packs?.[String(species)];if(!base||base.source!==pack.source||base.species!==species||base.national!==n||base.shiny||base.form!=='normal'||base.actor!==pack.actor||base.joints!==pack.joints||base.geometry!==pack.baseGeometry||pack.geometry===base.geometry)return null}
 return pack
}
const projectionCaches=new WeakMap();
export function clearViewerArt(source){if(source)projectionCaches.delete(source);charts.clear()}
export async function loadProjection(source,catalog,s){
 if(!source||!catalog||!s.loaded||!s.caught||!s.comparison)return null;
 let cache=projectionCaches.get(source);if(!cache){cache={manifest:null,models:new Map()};projectionCaches.set(source,cache)}
 try{
 const readJson=async f=>JSON.parse(new TextDecoder().decode(await checkedAsset(source,catalog,f)));const global=await(cache.manifest??=readJson('dex/manifest.json')),pack=modelKey(global,s);if(!pack)return null;
 if(cache.models.has(pack.key))return await cache.models.get(pack.key);
 const promise=(async()=>{const dir='dex/'+pack.key+'/',bin=dir+'scene.bin';if(catalog.entries[bin]?.sha256!==pack.geometry)return null;
 const [meta,scene,bytes]=await Promise.all([readJson(dir+'manifest.json'),readJson(dir+'scene.json'),checkedAsset(source,catalog,bin)]);
 for(const field of ['key','species','national','form','shiny','actor','heightDm','geometry','joints','source','baseGeometry'])if(meta[field]!==pack[field])return null;
 return projectTriangles(scene,bytes,pack.actor)})().catch(()=>null);cache.models.set(pack.key,promise);if(cache.models.size>8)cache.models.delete(cache.models.keys().next().value);return await promise
 }catch{return null}
}
export function paintSize(c,w,h,s,model){
 c.clearRect(0,0,w,h);const unit=Math.min(w/164,h/84);c.save();c.translate(w/2,h/2);c.scale(unit,unit);c.translate(-120,-56);
 for(let y=24;y<=88;y+=8)line(c,[44,y,196,y],0x7ff5d4,.45,y===88?.8:.18);
 if(!s.loaded||!s.comparison){c.restore();return}
 const subject=figureSpan(s.comparison.subject),trainer=figureSpan(s.comparison.trainer);
 for(const [x,span,tick] of [[48,subject,4],[192,trainer,-4]])line(c,[x+tick,span[0],x,span[0],x,span[1],x+tick,span[1]],0xfff9e6,.8,.8);
 if(model){const [x0,y0,x1,y1]=model.bounds,height=subject[1]-subject[0],width=Math.min(78,height*(x1-x0)/(y1-y0));c.save();c.translate(88-width/2,subject[1]);c.scale(width/(x1-x0),-height/(y1-y0));c.translate(-x0,-y0);c.beginPath();for(let i=0;i<model.tri.length;i+=6){c.moveTo(model.tri[i],model.tri[i+1]);c.lineTo(model.tri[i+2],model.tri[i+3]);c.lineTo(model.tri[i+4],model.tri[i+5]);c.closePath()}c.fillStyle=sea;c.fill();c.restore()}else{c.fillStyle=sea;c.fillRect(84,subject[0],8,subject[1]-subject[0])}
 const scale=(trainer[1]-trainer[0])/64;c.translate(152,trainer[0]);c.scale(scale,scale);
 oval(c,.5,6,6.5,6,0xffd251);
 for(const pts of [[-6,5,-7,9,-6,9,-5,13,1,13,4,7],[3,5,7,6,9,9,6,9,7,12,3,11],[-12,6,-5,3,3,3,6,7]])poly(c,pts,0xffd251);
 if(s.comparison.female)poly(c,[3,6,9,7,14,16,8,15,5,12,4,17,1,10],0xffd251);
 c.beginPath();c.roundRect(5,17,9,16,3);c.fillStyle=sun;c.fill();poly(c,[-3,11,3,11,4,13,7,13,6,16,9,19,7,31,9,36,7,37,9,46,7,47,9,57,10,58,10,64,-1,64,-1,62,4,59,2,48,1,48,0,43,-4,49,-5,49,-7,58,-6,59,-7,64,-17,64,-17,62,-12,59,-10,48,-12,47,-7,37,-8,36,-6,28,-7,22,-10,30,-9,35,-11,37,-14,31,-12,23,-13,22,-10,17,-4,14],0xffd251);c.restore()
}
