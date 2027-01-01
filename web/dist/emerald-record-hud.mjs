// TrainerCardHUD.swift / PrintedArt.swift / SavePrompt.swift.
// Source-derived print geometry and brush panels. PolyForm Noncommercial 1.0.0.
import {nativeStartRow,glyph} from './emerald-dex-search-hud.mjs';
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
// SavePrompt.swift: SaveLayout and SaveInk, drawn at native logical points.
const rect=(x,y,w,h)=>({x,y,w,h}),min=Math.min,max=Math.max;
const put=(e,q)=>Object.assign(e.style,{left:q.x+'px',top:q.y+'px',width:q.w+'px',height:q.h+'px'});
export function saveFrames(W,H){
 const w=min(538,W-12),h=H-8,x=(W-w)/2,top=4,row=min(63,max(44,h*.195)),card=min(144,max(76,(h-row-10)*.53)),lines=min(130,h-card-row-10,max(88,w*.27,h*.23)),gap=h-card-lines-row-4,pad=min(21,gap*.14),bottom=top+h-pad,bw=min(164,(w-8)/2);
 return{record:rect(x,top+pad,w,card),speech:rect(x,bottom-row-4-lines,w,lines),choices:[rect(x+w-2*bw-6,bottom-row,bw,row),rect(x+w-bw,bottom-row,bw,row)]}
}
let saveSerial=0;const cream='#fff8e6',gold='#ffcf49';
function makeSaveInk(w,h,record,caution){
 const p=ns('svg',{viewBox:`0 0 ${w} ${h}`,class:'native-save-ink','aria-hidden':'true'}),defs=ns('defs'),edge=min(18,w*.045),path=`M${edge} 9 Q${.4*w} 3 ${w-2} 2 L${w-9} ${h*.34} ${w-5} ${h*.3} ${w-edge-1} ${h-9} Q${w*.36} ${h-10} 3 ${h-4} L9 ${h*.62} 5 ${h*.68} Z`,id=++saveSerial;
 p.append(defs);
 const stroke=(x,y,l,rise,depth,color,opacity=1)=>p.append(ns('path',{d:`M${x} ${y} Q${x+l*.41} ${y-rise*.7-depth} ${x+l} ${y-rise} L${x+l*.17} ${y+depth*.46-rise*.2} Z`,fill:color,opacity}));
 const wash=(d,from,to)=>{const g=ns('linearGradient',{id:'save-wash-'+(++saveSerial),x1:0,y1:0,x2:'.5',y2:1});g.append(ns('stop',{offset:0,'stop-color':from}),ns('stop',{offset:1,'stop-color':to}));defs.append(g);p.append(ns('path',{d,fill:'url(#'+g.id+')'}))};
 wash(path,caution?'#692335':record?'#10565b':'#103843','#081122');
 if(record){const clip=ns('clipPath',{id:'save-clip-'+id});clip.append(ns('path',{d:path}));defs.append(clip);const clipGroup=ns('g',{'clip-path':'url(#save-clip-'+id+')'}),g=ns('g',{transform:`translate(${w*.83} ${h*.56}) rotate(${-.34*180/Math.PI})`,stroke:'#8effda','stroke-opacity':.09,'stroke-width':h*.103,fill:'none'}),R=h*.68;
 for(const a of [0,Math.PI]){g.append(ns('path',{d:`M${Math.cos(a)*R*.34} 0 L${Math.cos(a)*R} 0 M${Math.cos(a+.16)*R} ${Math.sin(a+.16)*R} A${R} ${R} 0 0 1 ${Math.cos(a+Math.PI-.16)*R} ${Math.sin(a+Math.PI-.16)*R}`}))}g.append(ns('circle',{cx:0,cy:0,r:R*.25}));clipGroup.append(g);p.append(clipGroup)}
 const accent=caution?'#ff513c':gold;for(let i=0;i<4;i++)stroke(3+i*11,h-4-i*1.3,w-30-1.3*i*11,5,3.2,'#081122');stroke(1,h-2,w*.72,6,2.4,accent);stroke(w*.32,h-4,w*.61,4,1,accent,.76);stroke(w*.48,6,w*.52,5,2,record?'#61e4cb':accent,.86);if(caution){stroke(8,h-12,13,h-45,4,accent);stroke(9,h-15,13,h-45,2,gold)}
 return{p,stroke,wash}
}
function saveText(p,txt,x,y,w,size,color,face='heavy',center=true){
 const text=String(txt),font=face==='heavy'?'900 italic':'700',family=face==='body'?'Avenir Next,system-ui':'Avenir Next Condensed,Arial Narrow,system-ui',ctx=document.createElement('canvas').getContext('2d');ctx.font=font+' '+size+'px '+family;
 const t=ns('text',{x:center?x+w/2:x,y,fill:color,'font-family':family,'font-size':size,'font-weight':face==='heavy'?900:700,'font-style':face==='heavy'?'italic':'normal','text-anchor':center?'middle':'start','dominant-baseline':'middle'});t.textContent=text;if(center&&ctx.measureText(text).width>w){t.setAttribute('textLength',max(1,w));t.setAttribute('lengthAdjust','spacingAndGlyphs')}p.append(t)
}
function saveRecordArt(w,h,record){
 const {p,stroke,wash}=makeSaveInk(w,h,true,false),tab=min(w*.27,112),cut=h*.435;
 wash(`M10 6 L${tab+9} 1 ${tab+1} ${cut*.5} ${tab+4} ${cut*.43} ${tab-6} ${cut-1} 2 ${cut+4} Z`,'#f33532','#c70c31');
 stroke(0,cut+6,tab,6,3.6,gold);stroke(tab+6,cut+1,w-tab-27,4,1.5,cream,.4);
 const size=min(32,cut*.66);saveText(p,record.title,14,cut*.55,tab-26,size,cream);saveText(p,record.location,tab+12,cut*.54,w-tab-35,size*.94,cream);
 const items=[[record.player,record.name],[record.badgeLabel,record.badges],...(record.owned>=0?[[record.dex,record.owned]]:[]),[record.time,format(record.hours,record.minutes)]],first=(w-42)*(items.length===4?.34:.42),cell=(w-42-first)/(items.length-1);
 items.forEach(([key,value],i)=>{const x=i===0?21:21+first+(i-1)*cell,width=i===0?first:cell;if(i!==0)stroke(x-3,h-16,6,h*.31,1.3,cream,.29);saveText(p,key,x+4,h*.594,width-8,min(16,h*.14),gold,'label');saveText(p,value,x+4,h*.792,width-8,min(28,h*.24),cream)});return p
}
export function saveTypeset(message,w,h,measure){
 const lines=message.split('\n'),width=max(1,w-min(30,w*.078)-49),height=max(1,h-23),target=22,longest=max(0,...lines.map(t=>measure(t,target))),fit=min(target,target*width/max(1,longest),height/(1.3*lines.length));
 if(fit<17){const text=lines.join(' ');for(let count=2;count<=4;count++){const size=min(target,height/(1.3*count));if(size<=fit)break;let offset=0,rows=[];while(offset<text.length&&rows.length<count){let end=offset+1;while(end<=text.length&&measure(text.slice(offset,end),size)<=width)end++;end=min(text.length,end-1);if(end<=offset)break;if(end<text.length){let space=text.lastIndexOf(' ',end-1);if(space>=offset)end=space+1}rows.push(text.slice(offset,end));offset=end}if(offset===text.length)return{lines:rows,size}}}
 return{lines:lines.map((r,i)=>r+(i===lines.length-1?'':' ')),size:fit}
}
function saveSpeechArt(w,h,s){
 const caution=['warning','overwrite','error'].includes(s.prompt),{p}=makeSaveInk(w,h,false,caution),ctx=document.createElement('canvas').getContext('2d'),{lines,size}=saveTypeset(s.message,w,h,(text,n)=>{ctx.font='700 '+n+'px Avenir Next, system-ui';return ctx.measureText(text).width});let left=s.revealed;
 for(let i=0;i<lines.length&&left>0;i++){const row=lines[i],t=row.slice(0,left);left-=row.length;const y=h*.49+size*1.3*(i-(lines.length-1)*.5);saveText(p,t,min(30,w*.078),y,w,size,i===0&&(s.prompt==='writing'||caution&&row.endsWith('!'))?gold:cream,'body',false)}return p
}
export function drawSavePrompt(root,s,choose){
 root.classList.add('native-save-prompt');
 const f=saveFrames(root.clientWidth,root.clientHeight),plate=el('div','native-save-plate');put(plate,f.record);plate.append(saveRecordArt(f.record.w,f.record.h,s.record));plate.setAttribute('role','img');plate.setAttribute('aria-label',[s.record.title,s.record.location,s.record.name].join('. '));root.append(plate);
 if(s.prompt!=='closing'&&(s.message||s.prompt==='writing')){const speech=el('button','native-save-speech');speech.type='button';speech.disabled=!s.waiting;speech.setAttribute('aria-label',s.message);speech.onclick=()=>choose({type:'advance'});put(speech,f.speech);speech.append(saveSpeechArt(f.speech.w,f.speech.h,s));let mark=s.prompt==='writing'?'again':s.prompt==='saved'?'check':s.waiting?'down':['warning','overwrite','error'].includes(s.prompt)?'warning':null;if(mark){let icon=mark==='warning'?el('span','native-save-warning','⚠'):glyph(mark);icon.classList.add('native-save-mark');icon.dataset.mode=s.prompt;icon.dataset.waiting=String(s.waiting);icon.style.color=s.prompt==='saved'?'#74f1bc':gold;speech.append(icon)}root.append(speech)}
 if(s.choice>=0)for(let i=0;i<2;i++){const b=nativeStartRow(s.record.choices[i],()=>choose({type:'answer',index:i}),{icon:i===0?'check':'x',selected:s.choice===i,disabled:!s.ready});root.append(b);b.layout(f.choices[i])}
}

// TrainerCardHUD.swift / PrintedArt.swift CardPress. Direct translation of
// the native die paths and vector print, fixed 640×416 coordinates, and
// exact source print-layer placement. Only the platform fonts differ.
let cardSerial=0;
export function cardFrames(W,H){
 const w=W-18,h=H-8,scale=max(0,min(1,w/640,(h-48)/416)),pw=640*scale,ph=416*scale,y=H/2-ph/2-24,button=min(126,w*.46),gap=min(13,w*.03);
 return{scale,plate:rect(W/2-pw/2,y,pw,ph),flip:rect(W/2-gap-button,y+ph+4,button,44),close:rect(W/2+gap,y+ph+4,button,44)}
}
export function cardMotion(s,reduced=false){
 const t=s.frame%360/360,wave=Math.sin(t*2*Math.PI),h=reduced?0:s.fold/77,turn=h*h*(3-2*h),dim=1-s.light/31,entry=reduced?0:dim*dim,sweep=s.back?1-h:h;
 return{pitch:(s.back?-1:1)*turn*Math.PI/2-entry*.21,yaw:(reduced?0:.036*wave*(1-turn))-.08*entry,lift:(s.closing?24:32)*entry-13*turn,zoom:1-.12*turn-.08*entry,edge:max(0,(turn-.86)/.14),edgeLight:s.frame%16/16,glint:-280+1210*(s.turning?sweep:min(1,t*2.4)),shimmer:reduced?0:s.turning?.38*Math.sin(Math.PI*h):.13,spark:reduced?0:Math.pow(max(0,Math.cos(4*Math.PI*t)),28)}
}
function svgCard(c,back,art){
 const root=ns('svg',{viewBox:'0 0 640 416',role:'img','aria-label':back?c.name+' trainer records':c.name+' Trainer Card, ID '+String(c.trainerID).padStart(5,'0')+', '+count(c.badges)+' of eight badges'}),defs=ns('defs'),id='trainer-ink-'+(++cardSerial);root.append(defs);let target=root,seq=0;
 const add=e=>{target.append(e);return e},path=(x,y,...segments)=>'M'+x+' '+y+' '+segments.map(s=>(s.length===2?'L':s.length===4?'Q':'C')+s.join(' ')).join(' '),shape=d=>ns('path',{d}),box=(x,y,w,h,rx=0)=>ns('rect',{x,y,width:w,height:h,rx}),disc=(x,y,r)=>ns('circle',{cx:x,cy:y,r}),ink=(e,fill,alpha=1)=>{e.setAttribute('fill',fill);e.setAttribute('opacity',alpha);return add(e)},line=(e,color,w,alpha=1)=>{for(const[k,v]of Object.entries({fill:'none',stroke:color,'stroke-width':w,opacity:alpha,'stroke-linecap':'round','stroke-linejoin':'round'}))e.setAttribute(k,v);return add(e)},wash=(e,colors,x,y,dx,dy)=>{const gid=id+'-paint-'+(++seq),g=ns('linearGradient',{id:gid,gradientUnits:'userSpaceOnUse',x1:x,y1:y,x2:x+dx,y2:y+dy});colors.forEach((v,i)=>g.append(ns('stop',{offset:i/(colors.length-1),'stop-color':v})));defs.append(g);return ink(e,'url(#'+gid+')')};
 const fill=(d,c,a=1)=>ink(shape(d),c,a),stroke=(d,c,w,a=1)=>line(shape(d),c,w,a),clip=(e,fn)=>{const cid=id+'-clip-'+(++seq),cp=ns('clipPath',{id:cid});cp.append(e);defs.append(cp);group({'clip-path':'url(#'+cid+')'},fn)},group=(attrs,fn)=>{const prev=target;target=add(ns('g',attrs));fn();target=prev};
 const fonts={display:'Avenir Next Condensed,Arial Narrow,system-ui',label:'Avenir Next Condensed,Arial Narrow,system-ui',number:'Avenir Next,system-ui',serial:'Menlo,ui-monospace,monospace'};
 const type=(text,font,size,color,x,y,width=640,align=0,spacing=0)=>{text=String(text);const family=fonts[font],weight=font==='display'?900:font==='label'?600:700,italic=font==='display',ctx=document.createElement('canvas').getContext('2d');ctx.font=(italic?'italic ':'')+weight+' '+size+'px '+family;const natural=ctx.measureText(text).width+max(0,text.length-1)*spacing,fit=min(natural,width),t=ns('text',{x,y,fill:color,'font-family':family,'font-size':size,'font-weight':weight,'font-style':italic?'italic':'normal','text-anchor':align===1?'end':align===.5?'middle':'start','dominant-baseline':'middle','letter-spacing':spacing});t.textContent=text;if(natural>width){t.setAttribute('textLength',max(1,width));t.setAttribute('lengthAdjust','spacingAndGlyphs')}add(t);return fit};
 const pic=(name,x,y,w,h)=>{if(art?.[name])add(ns('image',{href:art[name],x,y,width:w,height:h}))};
 const alloy=alloys[c.stars],enamel=enamels[c.stars];
 wash(box(0,0,640,416,31),['#fff9d5','#bf8443','#ffffe0',brass,'#805039','#ffed98',ivory],135,-80,370,540);wash(box(3,3,634,410,28),[enamel,alloy,enamel,navy,alloy,enamel],0,10,575,450);line(box(3,3,634,410,28),navy,2);
 function coast(){
  wash(box(0,0,640,416),back?['#17335c','#96709c','#f39d80','#ffde8e']:['#006784','#09b7b8','#7bf5cd','#ffeba0'],490,0,60,244);
  const sx=back?470:507,sy=back?203:151;for(let i=0;i<26;i++){const a=i*Math.PI/13;fill(path(sx,sy,[sx+340*Math.cos(a),sy+340*Math.sin(a)],[sx+340*Math.cos(a+.082),sy+340*Math.sin(a+.082)]),ivory,.082)}for(const r of [68,74,94,130,134,162])line(disc(sx,sy,r),ivory,1,.41);ink(disc(sx,sy,55),'#fff6b6');
  for(const [x,y]of [[377,138],[525,68],[535,171]])group({transform:`translate(${x} ${y})`},()=>{fill(path(0,0,[57,-8],[64,-17,74,-13],[87,-40,106,-27],[118,-34,126,-16],[150,-20,162,-6],[194,-2]),ivory,.8);fill(path(29,6,[152,2],[86,9]),ivory,.64)});
  fill(path(240,237,[344,150],[379,177],[396,171],[422,200],[437,196],[471,222],[537,187],[553,199],[628,132],[650,222],[640,270],[240,270]),back?'#87517a':'#239392');fill(path(239,261,[395,201],[418,216],[431,211],[487,243],[575,211],[640,184],[640,282]),back?'#543965':'#126975');
  wash(shape(path(230,243,[641,243],[641,420],[230,420])),back?['#fba269','#914e70','#384274',navy]:['#a3eecc','#068f95',navy],460,241,0,168);
  for(let i=0;i<80;i++){const x=i*83%268+375,y=i*37%173+244,l=i*43%52+4;fill(path(x,y,[x+l,y-2],[x+l*.4,y+1]),ivory,.44)}
  if(!back)return;
  for(let i=0;i<25;i++){const y=i*5+244,x=471+18*Math.sin(y),w=30-i;fill(path(x-w,y,[x+w,y-1],[x+w/3,y+2]),brass,.84)}
  fill(path(562,139,[339,95],[357,137]),ivory,.34);fill(path(532,229,[550,151],[578,151],[595,229]),navy);
  wash(shape(path(537,224,[553,152],[575,152],[588,224])),['#fff6bc','#f9a765','#85455e','#482f54'],548,164,31,2);
  for(const y of [157,188]){const d=(y-152)/5;fill(path(553-d,y,[575+d,y],[578+d,y+15],[549-d,y+15]),'#ae2442',.94);fill(path(559,y+18,[563,y+18],[563,y+26],[559,y+26]),navy)}
  fill(path(540,150,[588,150],[579,158],[549,158]),navy);fill(path(544,128,[564,113],[584,128],[578,128],[578,152],[550,152],[550,128]),navy);stroke(path(564,115,[564,103]),navy,3);fill(path(554,130,[574,130],[574,146],[554,146]),brass);ink(disc(564,138,7),'#ffffe8');stroke(path(542,150,[542,142],[586,142],[586,150]),navy,2);
  fill(path(471,270,[505,252],[521,228],[549,211],[577,220],[595,206],[612,204],[640,172],[640,282]),navy);fill(path(483,266,[507,253],[523,230],[549,214],[532,237],[536,246],[548,236],[532,257]),'#bc5960');
  for(let i=0;i<11;i++){const x=584+5*i,y=206-i*2-i*19%15;fill(path(x,y,[x+8,y+30],[x-9,y+30]),navy)}
  for(const [x,y,s]of [[464,83,1],[499,96,.64],[438,103,.5]])fill(path(x,y,[x-10*s,y-12*s,x-23*s,y-6*s],[x-13*s,y-6*s,x,y+7*s],[x+4*s,y-3*s,x+21*s,y-15*s],[x+10*s,y-15*s,x,y]),ivory);
  for(let i=0;i<3;i++){const y=340+i*25,d=path(305,y,[462,y-81,474,y+51,648,y-54]);fill(d+' L648 420 L305 420',['#164565','#0a394d',navy][i]);stroke(d,brass,2,.68)}
 }
 function banner(title,w){
  fill(path(0,39,[w+6,21],[w-39,78],[0,87]),navy,.72);wash(shape(path(0,26,[115,16,w,19],[w-18,49],[w-10,47],[w-31,72],[124,69,0,81])),['#bc1636','#f53c36','#c90f39'],0,72,w,-48);fill(path(6,78,[w-23,67],[w-44,74]),brass);fill(path(80,25,[w+14,15],[w-44,21]),'#ff7960');group({transform:'translate(50 50) rotate('+(-.38*180/Math.PI)+')'},()=>pic('paper/crest.png',-20,-20,40,40));type(title,'display',39,'#7e1025',81,51,w-124,0,.7);type(title,'display',39,'#fffbe9',80,48,w-124,0,.7)
 }
 function symbol(i,x,y,color){group({transform:`translate(${x} ${y})`},()=>{
  const p=d=>stroke(d,color,2.8),circle=(x,y,r)=>line(disc(x,y,r),color,2.8),round=(x,y,w,h,r)=>line(box(x,y,w,h,r),color,2.8);
  switch(i){
   case 0:round(-13,-8,26,19,3);p(path(-12,-6,[-11,-11],[6,-14],[8,-9]));p(path(13,-3,[4,-3],[1,1],[4,5],[13,5]));break;
   case 1:round(-11,-13,22,26,3);circle(0,-4,4.5);p(path(-5,7,[4,7]));break;
   case 2:circle(0,0,12);p(path(0,-7,[0,0],[6,3]));break;
   case 3:p(path(-8,-12,[8,-12],[7,-1,5,5,0,5],[-5,5,-7,-1,-8,-12]));p(path(-9,-9,[-15,-9],[-13,0,-6,0]));p(path(9,-9,[15,-9],[13,0,6,0]));p(path(0,5,[0,12]));p(path(-6,12,[6,12]));break;
   case 4:for(const sign of [1,-1])group({transform:`scale(${sign} 1)`},()=>{p(path(-10,11,[9,-8],[10,-12],[5,-11],[-10,4]));p(path(-12,2,[-3,11]))});break;
   case 5:for(const theta of [0,180])group({transform:`rotate(${theta})`},()=>p(path(-12,-4,[11,-4],[4,-11])));break;
   case 6:p(path(0,-13,[12,-6],[12,7],[0,14],[-12,7],[-12,-6],[0,-13]));p(path(-11,-6,[0,1],[11,-6]));p(path(0,1,[0,12]));break;
   case 7:circle(0,-4,8);p(path(-5,3,[-10,13],[0,9],[10,13],[5,3]));ink(disc(0,-4,3),color);break;
   default:circle(0,0,13);fill(path(0,-10,[7,0],[0,10],[-7,0]),color)
  }
 })}
 function badges(){
  wash(shape(path(0,309,[640,309],[640,416],[0,416])),['#124754','#123548',navy],135,283,160,165);stroke(path(0,310,[640,310]),brass,4);stroke(path(0,316,[640,316]),alloy,1);stroke(path(0,400,[640,400]),alloy,1,.52);type('BADGES','display',24,ivory,65,344,640,.5,.6);type(count(c.badges)+' / 8','number',25,brass,65,375,640,.5);
  for(let i=0;i<8;i++)group({transform:`translate(${145+63.5*i} 359)`},()=>{const earned=!!(c.badges&(1<<i));ink(disc(0,2,29),navy,.68);wash(disc(0,0,28),earned?[ivory,brass,'#8f541b','#feb236',ivory]:['#061826','#407278','#82b4ab'],earned?-15:0,earned?-22:-27,earned?26:0,earned?44:55);wash(disc(0,0,25.8),['#041020','#113647'],0,-24,0,41);if(earned){line(disc(0,0,23),brass,1,.52);pic('paper/badge-'+(i+1)+'.png',-24,-24,48,48)}else{for(let k=0;k<12;k++)group({transform:`rotate(${30*(k+1)})`},()=>stroke(path(0,21,[0,k%3===0?17:20]),'#6ba4a7',1.4,.62));type(String(i+1),'display',24,'#82aaa9',0,0,640,.5)}})
 }
 function front(){
  const paper=path(0,0,[416,0],[336,119],[357,102],[304,319],[0,319]);stroke(paper,navy,16,.5);stroke(paper,brass,8);wash(shape(paper),['#fff8de','#fffbee','#d2f2d7'],70,14,199,285);clip(shape(paper),()=>{for(let i=0;i<38;i++){const d=i*6;stroke(path(0,157+d,[155,-8+d,213,398-d,410,7+d]),sea,.8,.105)}});
  pic('paper/card-'+(c.female?'b':'a')+'.png',304,0,336,336);banner(c.title,342);type(c.name,'display',56,navy,39,111,280);type('ID No.','label',24,sea,41,154,67,0,1.3);type(String(c.trainerID).padStart(5,'0'),'serial',25,navy,114,154,640,0,1.8);
  for(let i=0;i<c.stars;i++){const x=309-26*i,p=Array.from({length:10},(_,n)=>{const a=n*Math.PI/5,r=n%2===0?13:6.3;return[x+r*Math.sin(a),154-r*Math.cos(a)]}),d=path(...p[0],...p.slice(1))+' Z';stroke(d,'#98501a',3);wash(shape(d),['#ffffad','#ffb31b','#ff7519'],x,144,0,20)}
  const rows=c.hasDex?[0,1,2]:[0,2];rows.forEach((row,i)=>{const step=132/rows.length,y=173+step*(i+.5);stroke(path(40,y-step/2,[303,y-step/2]),sea,1.2,.34);symbol(row,54,y,sea);type(['Money','Pokédex','Time'][row],'label',28,'#204456',80,y);
   if(row===0){const w=type(c.money,'number',32,navy,300,y,103,1),x=278-w;stroke(path(x,y+10,[x,y-10],[x+7,y-10],[x+15,y-10,x+15,y+2,x+7,y+2],[x,y+2]),navy,3.7);for(const bar of [y-5.5,y-2])stroke(path(x-4,bar,[x+17,bar]),navy,1.9)}
   if(row===1)type(c.caught,'number',32,navy,300,y,640,1);
   if(row===2){type(c.hours,'number',32,navy,248,y,640,1);type(String(c.minutes).padStart(2,'0'),'number',32,navy,300,y,640,1)}
  });badges()
 }
 function reverse(){
  const plate=path(0,0,[439,0],[398,176],[417,160],[369,420],[0,420]);stroke(plate,navy,17,.52);stroke(plate,brass,7);wash(shape(plate),['#086260','#103246',navy],0,14,329,380);clip(shape(plate),()=>{for(let i=0;i<26;i++){const d=i*5;stroke(path(-4,282+d,[161,501-d,279,120+d,423,246+d]),alloy,.9,.105)}});
  banner(c.name+c.suffix,421);const debut=c.debutHours||c.debutMinutes||c.debutSeconds,records=[debut?format(c.debutHours,c.debutMinutes)+':'+String(c.debutSeconds).padStart(2,'0'):null,c.wins||c.losses?'W '+c.wins+'   L '+c.losses:null,c.trades||null,c.blocks||null,c.contests||null,c.points?c.points+' BP':null];
  records.forEach((v,i)=>{const y=111+i*50,end=383-i*6;stroke(path(39,y+25,[end,y+25]),ivory,1.3,.27);symbol(i+3,54,y,v===null?'#86b9b1':brass);let room=end-108;if(v!==null)room-=type(v,'number',26,brass,end,y,146,1);else{stroke(path(end-19,y,[end-3,y]),'#87afaf',3);room-=19}type(c.categories[i],'label',26,v===null?'#d4e6df':ivory,82,y,room)});
  type('HOENN','display',43,ivory,511,355,640,.5,3);type('ID  '+String(c.trainerID).padStart(5,'0'),'serial',19,brass,511,386,640,.5,2)
 }
 clip(box(10,10,620,396,22),()=>{coast();back?reverse():front()});line(box(10,10,620,396,22),navy,4);line(box(10,10,620,396,22),ivory,1.6);line(box(6,6,628,404,25),ivory,.9,.62);
 // Native overlay composition: separate blinking colon, foil and sparkle.
 const overlay=add(ns('g',{class:'card-overlay'})),prev=target;target=overlay;
 if(!back){const blink=add(ns('g',{class:'card-blink',transform:`translate(256 ${c.hasDex?283:272})`}));blink.append(ns('circle',{cx:0,cy:-5,r:2.8,fill:navy}),ns('circle',{cx:0,cy:5,r:2.8,fill:navy}))}
 const gid=id+'-foil',grad=ns('linearGradient',{id:gid,x1:0,y1:'.5',x2:1,y2:'.5'});['transparent','#9affdc',ivory,'transparent','#c2dfff','transparent'].forEach((v,i)=>grad.append(ns('stop',{offset:[0,.39,.53,.55,.62,1][i],'stop-color':v})));defs.append(grad);clip(box(0,0,640,416,31),()=>add(ns('g',{class:'card-foil'})).append(ns('rect',{x:-122.5,y:-385,width:245,height:770,fill:'url(#'+gid+')',transform:`rotate(${.39*180/Math.PI})`})));
 const starIndex=c.badges?31-Math.clz32(c.badges):0,sx=back?564:c.badges?145+63.5*starIndex-13:390,sy=back?138:c.badges?344:208,star=add(ns('g',{class:'card-spark-anchor',transform:`translate(${sx} ${sy})`}));star.append(ns('path',{class:'card-spark',d:path(0,-18,[2,-2],[14,0],[2,2],[0,18],[-2,2],[-14,0],[-2,-2]),fill:'#fffee6'}));target=prev;return root
}
export function drawTrainerCard(root,s,choose){
 root.classList.add('native-trainer-card');const edge=el('div','native-card-edge'),light=el('div','native-card-edge-light'),mount=el('button','native-card-mount');edge.append(light);mount.type='button';mount.disabled=!s.ready;mount.onclick=()=>choose({type:'flip'});mount.setAttribute('aria-label',s.back?'Trainer card back':'Trainer card front');mount.append(svgCard(s.card,s.back,s.art));root.append(edge,mount);
 for(const [label,type] of [['FLIP','flip'],['CLOSE','back']]){let b=el('button','native-card-key'),a=(type==='flip')!==s.back,key=a?'A':'B';b.disabled=!s.ready;b.setAttribute('aria-label',label+' trainer card, '+key);b.append(el('span','native-card-key-disc',key),el('strong','',label));b.dataset.key=key;b.onclick=()=>choose({type});root.append(b)}
 poseTrainerCard(root,s)
}
export function poseTrainerCard(root,s){
 const mount=root.querySelector('.native-card-mount');if(!mount)return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches,f=cardFrames(root.clientWidth,root.clientHeight),m=cardMotion(s,reduced),scale=f.scale*m.zoom,center={x:f.plate.x+f.plate.w/2,y:f.plate.y+f.plate.h/2+f.scale*m.lift},light=.62+.38*s.light/31,rim=f.plate.w*m.zoom/(1-416/(2*1640)),edge=root.querySelector('.native-card-edge');put(mount,rect(center.x-320,center.y-208,640,416));mount.style.transform=`perspective(1640px) scale(${scale}) rotateX(${m.pitch}rad) rotateY(${m.yaw}rad)`;mount.style.opacity=String(m.edge===1?0:light);put(edge,rect(center.x-rim/2,center.y-3.5*scale,rim,7*scale));edge.style.opacity=String(m.edge);const edgeLight=edge.firstElementChild;put(edgeLight,rect(rim*(m.edgeLight*1.4-.4),0,rim*.4,7*scale));const keys=root.querySelectorAll('.native-card-key');keys.forEach((b,i)=>{put(b,i===0?f.flip:f.close);b.style.opacity=String(s.ready?1:light*.48)});
 const blink=mount.querySelector('.card-blink');if(blink)blink.setAttribute('visibility',s.colon&&!s.back?'visible':'hidden');const foil=mount.querySelector('.card-foil');if(foil){foil.setAttribute('transform',`translate(${m.glint} 208)`);foil.setAttribute('opacity',m.shimmer)}const spark=mount.querySelector('.card-spark');if(spark){spark.setAttribute('transform',`scale(${m.spark})`);spark.setAttribute('opacity',m.spark)}
}
