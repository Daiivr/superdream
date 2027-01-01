// TrainerCardHUD.swift / PrintedArt.swift / SavePrompt.swift.
// Source-derived print geometry and brush panels. PolyForm Noncommercial 1.0.0.
import {checkedAsset} from './emerald-assets.mjs';
const N='http://www.w3.org/2000/svg',ns=(t,a={})=>{let e=document.createElementNS(N,t);for(let [k,v] of Object.entries(a))e.setAttribute(k,String(v));return e};
const el=(t,c='',v)=>{let e=document.createElement(t);if(c)e.className=c;if(v!==undefined)e.textContent=v;return e};
const ivory='#fff6d6',navy='#091f32',brass='#ffd477',sea='#076d6b',alloys=['#48e6ba','#83a9a0','#f5a766','#e1e9ff','#ffdb55'],enamels=['#007966','#396464','#90502f','#5a7087','#bd7e1f'];
const gyms=['Stone','Knuckle','Dynamo','Heat','Balance','Feather','Mind','Rain'];
const format=(h,m)=>h+':'+String(m).padStart(2,'0');
const count=n=>n.toString(2).replaceAll('0','').length;
let paperCache=new WeakMap();
export function cardArt(source,catalog,card){
 if(!source||!catalog||!card)return{};let cache=paperCache.get(source);if(!cache){cache={};paperCache.set(source,cache)}
 const names=['paper/crest.png','paper/card-'+(card.female?'b':'a')+'.png',...gyms.flatMap((_,i)=>card.badges&(1<<i)?['paper/badge-'+(i+1)+'.png']:[])];
 for(const name of names){if(name in cache||!catalog.entries[name])continue;cache[name]=null;
 checkedAsset(source,catalog,name).then(bytes=>{if(paperCache.get(source)===cache)cache[name]=URL.createObjectURL(new Blob([bytes],{type:'image/png'}))}).catch(()=>{cache[name]=''})}
 return Object.fromEntries(names.filter(n=>typeof cache[n]==='string'&&cache[n]).map(n=>[n,cache[n]]))
}
export function releaseCardArt(source){const cache=source&&paperCache.get(source);if(cache){for(const url of Object.values(cache))if(url)URL.revokeObjectURL(url);paperCache.delete(source)}}
function svgCard(c,back,colon,art){
 const root=ns('svg',{viewBox:'0 0 640 416',role:'img','aria-label':back?c.name+' trainer records':c.name+' Trainer Card, ID '+String(c.trainerID).padStart(5,'0')+', '+count(c.badges)+' of eight badges'}),defs=ns('defs');root.append(defs);
 const grad=(id,inks,x1=0,y1=0,x2=1,y2=1)=>{const g=ns('linearGradient',{id,x1,y1,x2,y2});inks.forEach((ink,i)=>g.append(ns('stop',{offset:i/(inks.length-1),'stop-color':ink})));defs.append(g);return'url(#'+id+')'};
 const metal=grad('cardMetal',['#fff9d5','#bf8443','#ffffe0',brass,'#805039','#ffed98',ivory]),enamel=grad('cardEnamel',[enamels[c.stars],alloys[c.stars],navy,alloys[c.stars],enamels[c.stars]]),sky=grad('cardSky',back?['#17335c','#96709c','#f39d80','#ffde8e']:['#006784','#09b7b8','#7bf5cd','#ffeba0'],0,0,0,1),water=grad('cardWater',back?['#fba269','#914e70','#384274',navy]:['#a3eecc','#068f95',navy],0,0,0,1),paper=grad('cardPaper',['#fff8de','#fffbee','#d2f2d7']),dark=grad('cardDark',['#086260','#103246',navy]),ribbon=grad('cardRibbon',['#bc1636','#f53c36','#c90f39']),rail=grad('cardRail',['#124754','#123548',navy]);
 const clip=ns('clipPath',{id:'cardWindow'});clip.append(ns('rect',{x:10,y:10,width:620,height:396,rx:22}));defs.append(clip);
 const g=ns('g',{'clip-path':'url(#cardWindow)'});root.append(ns('rect',{width:640,height:416,rx:31,fill:metal}),ns('rect',{x:3,y:3,width:634,height:410,rx:28,fill:enamel,stroke:navy,'stroke-width':2}),g);
 const path=(d,fill,stroke='none',w=1,opacity=1)=>g.append(ns('path',{d,fill,stroke,'stroke-width':w,opacity,'stroke-linejoin':'round'}));
 const circ=(x,y,r,fill,stroke='none',w=1,opacity=1)=>g.append(ns('circle',{cx:x,cy:y,r,fill,stroke,'stroke-width':w,opacity}));
 const type=(s,x,y,sz,fill=navy,anchor='start',weight=700,italic=false,maxWidth=0)=>{let t=ns('text',{x,y,fill,'font-size':sz,'font-weight':weight,'font-style':italic?'italic':'normal','text-anchor':anchor,'dominant-baseline':'middle'});t.textContent=s;if(maxWidth){const ctx=document.createElement('canvas').getContext('2d');ctx.font=(italic?'italic ':'')+weight+' '+sz+'px "Avenir Next Condensed", "Arial Narrow", system-ui';if(ctx.measureText(String(s)).width>maxWidth){t.setAttribute('textLength',maxWidth);t.setAttribute('lengthAdjust','spacingAndGlyphs')}}g.append(t)};
 const pic=(name,x,y,w,h)=>{if(art?.[name])g.append(ns('image',{href:art[name],x,y,width:w,height:h}));};
 g.append(ns('rect',{width:640,height:416,fill:sky}));
 const sx=back?470:507,sy=back?203:151;for(let i=0;i<26;i++){let a=i*Math.PI/13;path('M'+sx+' '+sy+' L'+(sx+340*Math.cos(a))+' '+(sy+340*Math.sin(a))+' L'+(sx+340*Math.cos(a+.082))+' '+(sy+340*Math.sin(a+.082))+' Z',ivory,'none',1,.082)}
 for(const r of [68,74,94,130,134,162])circ(sx,sy,r,'none',ivory,1,.41);circ(sx,sy,55,'#fff6b6');
 for(const [x,y] of [[377,138],[525,68],[535,171]])path('M'+x+' '+y+' l57 -8 Q'+(x+64)+' '+(y-17)+' '+(x+74)+' '+(y-13)+' Q'+(x+87)+' '+(y-40)+' '+(x+106)+' '+(y-27)+' Q'+(x+118)+' '+(y-34)+' '+(x+126)+' '+(y-16)+' l24 -4 12 14 32 4 Z',ivory,'none',1,.8);
 path('M240 237 L344 150 379 177 396 171 422 200 437 196 471 222 537 187 553 199 628 132 650 222 640 270 240 270Z',back?'#87517a':'#239392');
 path('M239 261 L395 201 418 216 431 211 487 243 575 211 640 184 640 282Z',back?'#543965':'#126975');
 path('M230 243 H641 V420 H230Z',water);
 for(let i=0;i<80;i++){let x=i*83%268+375,y=i*37%173+244,l=i*43%52+4;path('M'+x+' '+y+' l'+l+' -2 l'+(-l*.6)+' 3Z',ivory,'none',1,.44)}
 if(back){path('M532 229 L550 151 578 151 595 229Z',navy);path('M537 224 L553 152 575 152 588 224Z','#fff6bc');path('M550 152 H578 V166 H550Z M545 188 H583 V203 H545Z','#ae2442');path('M540 150 H588 L579 158 H549Z M544 128 L564 113 584 128 H578 V152 H550 V128Z',navy);path('M564 115V103','none',navy,3);circ(564,138,7,brass);path('M562 139 L339 95 357 137Z',ivory,'none',1,.34);path('M471 270 L505 252 521 228 549 211 577 220 595 206 612 204 640 172 V282Z',navy);
 for(let i=0;i<3;i++){let y=340+i*25;path('M305 '+y+' Q462 '+(y-81)+' 474 '+(y+51)+' T648 '+(y-54)+' V420 H305Z',['#164565','#0a394d',navy][i]);}
 path('M0 0 H439 L398 176 417 160 369 420 H0Z',dark,brass,7);
 }else{path('M0 0 H416 L336 119 357 102 304 319 H0Z',paper,brass,8);for(let i=0;i<38;i++){let d=i*6;path('M0 '+(157+d)+' C155 '+(-8+d)+' 213 '+(398+d)+' 410 '+(7+d),'none',sea,.8,.105)}pic('paper/card-'+(c.female?'b':'a')+'.png',304,0,336,336)}
 const banner=back?421:342;path('M0 26 Q115 16 '+banner+' 19 L'+(banner-18)+' 49 '+(banner-10)+' 47 '+(banner-31)+' 72 Q124 69 0 81Z',ribbon);path('M6 78 L'+(banner-23)+' 67 '+(banner-44)+' 74Z',brass);pic('paper/crest.png',30,30,40,40);type(back?c.name+c.suffix:c.title,80,48,back?Math.min(32,300/((c.name+c.suffix).length*.58)):34,'#fffbe9','start',900,true,banner-110);
 if(back){const debut=c.debutHours||c.debutMinutes||c.debutSeconds,records=[debut?format(c.debutHours,c.debutMinutes)+':'+String(c.debutSeconds).padStart(2,'0'):'—',c.wins||c.losses?'W '+c.wins+' L '+c.losses:'—',c.trades||'—',c.blocks||'—',c.contests||'—',c.points?c.points+' BP':'—'];c.categories.forEach((label,i)=>{const y=111+50*i;type(label,35,y,Math.min(23,380/(label.length*.55)),ivory);type(records[i],370-i*6,y,23,brass,'end');path('M35 '+(y+25)+' H'+(383-i*6),'none',ivory,1.3,.27)});type('HOENN',511,355,43,ivory,'middle',900,true);type('ID  '+String(c.trainerID).padStart(5,'0'),511,386,19,brass,'middle')}
 else{type(c.name,39,111,Math.min(56,280/(c.name.length*.58)),navy,'start',900,true);type('ID No.',41,154,22,sea);type(String(c.trainerID).padStart(5,'0'),130,154,24);type('★'.repeat(c.stars),309,154,24,'#de970f','end');const rows=[['Money','₽ '+c.money],...(c.hasDex?[['Pokédex',c.caught]]:[]),['Time',String(c.hours)+(colon?':':' ')+String(c.minutes).padStart(2,'0')]];rows.forEach(([k,v],i)=>{let step=132/rows.length,y=173+step*(i+.5);path('M40 '+(y-step/2)+' H303','none',sea,1.2,.34);type(k,44,y,27,'#204456');type(v,300,y,28,navy,'end',800)});
 path('M0 309 H640 V416 H0Z',rail);path('M0 310 H640','none',brass,4);type('BADGES',65,344,24,ivory,'middle',900,true);type(count(c.badges)+' / 8',65,375,25,brass,'middle');for(let i=0;i<8;i++){let x=145+63.5*i,earned=c.badges&(1<<i);circ(x,361,29,navy);circ(x,359,28,earned?brass:'#407278');circ(x,359,25.8,'#113647');if(earned&&art?.['paper/badge-'+(i+1)+'.png'])pic('paper/badge-'+(i+1)+'.png',x-24,335,48,48);else{for(let k=0;k<12;k++){let a=k*Math.PI/6,rad=k%3?20:17;path('M'+(x+21*Math.sin(a))+' '+(359+21*Math.cos(a))+' L'+(x+rad*Math.sin(a))+' '+(359+rad*Math.cos(a)),'none','#6ba4a7',1.4,.62)}type(earned?'✓':String(i+1),x,359,24,earned?brass:'#82aaa9','middle',900,true)}}}
 root.append(ns('rect',{x:10,y:10,width:620,height:396,rx:22,fill:'none',stroke:ivory,'stroke-width':1.6}));return root
}
export function drawTrainerCard(root,s,choose,button){
 root.classList.add('trainer-card-menu');const panel=el('div','trainer-card-panel'),mount=el('button','trainer-card-plate');mount.type='button';mount.disabled=!s.ready;mount.setAttribute('aria-label','Flip trainer card');mount.onclick=()=>choose({type:'flip'});mount.append(svgCard(s.card,s.back,s.colon,s.art));panel.append(mount);
 const controls=el('div','record-buttons');controls.append(button('Flip','return',false,()=>choose({type:'flip'}),!s.ready),button('Close','return',false,()=>choose({type:'back'}),!s.ready));panel.append(controls);root.append(panel);poseTrainerCard(root,s)
}
export function poseTrainerCard(root,s){
 const mount=root.querySelector('.trainer-card-plate');if(!mount)return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches,h=reduced?0:s.fold/77,t=h*h*(3-2*h),entry=reduced?0:(1-s.light/31)**2,wave=Math.sin(s.frame%360/360*Math.PI*2);
 mount.style.transform='perspective(1000px) translateY('+((s.closing?24:32)*entry-13*t)+'px) scale('+(1-.12*t-.08*entry)+') rotateX('+((s.back?-1:1)*t*90-entry*12)+'deg) rotateY('+((reduced?0:.036*wave*(1-t))-.08*entry)*180/Math.PI+'deg)';mount.style.opacity=String(.62+.38*s.light/31)
}
export function drawSavePrompt(root,s,choose,button){
 root.classList.add('save-prompt-menu');
 const r=s.record,panel=el('div','field-save-layout'),plate=el('div','save-record'),heading=el('div','save-record-heading');heading.append(el('strong','',r.title),el('span','',r.location));plate.append(heading);
 const results=el('div','save-record-fields');let f=[[r.player,r.name],[r.badgeLabel,r.badges],...(r.owned>=0?[[r.dex,r.owned]]:[]),[r.time,format(r.hours,r.minutes)]];
 for(const [k,v] of f){let item=el('div','save-record-value');item.append(el('small','',k),el('strong','',v));results.append(item)}plate.append(results);panel.append(plate);
 const lower=el('div','save-record-lower');
 if(s.prompt!=='closing'&&(s.message||s.prompt==='writing')){let speech=el('button','save-speech');speech.type='button';speech.disabled=!s.waiting;speech.dataset.caution=['warning','overwrite','error'].includes(s.prompt);speech.onclick=()=>choose({type:'advance'});let text=el('span','save-speech-text');const full=s.message||'';text.append(el('span','save-speech-visible',full.slice(0,s.revealed)),el('span','save-speech-unrevealed',full.slice(s.revealed)));speech.append(text);
 if(s.prompt==='writing'||s.prompt==='saved'||s.waiting||speech.dataset.caution==='true')speech.append(el('span','save-mark',s.prompt==='writing'?'↻':s.prompt==='saved'?'✓':s.waiting?'▼':'!'));speech.dataset.mode=s.prompt;lower.append(speech)}
 const buttons=el('div','record-buttons save-buttons');if(s.choice>=0)for(let i=0;i<2;i++)buttons.append(button(r.choices[i],i===0?'save':'return',s.choice===i,()=>choose({type:'answer',index:i}),!s.ready));lower.append(buttons);panel.append(lower);root.append(panel)
}
