// Original IndexBook.swift (Superdream, PolyForm Noncommercial 1.0.0).
// Use verified artwork on demand; only already-seen species may request art.
import {checkedAsset} from './emerald-assets.mjs';
const el=(t,c='',v)=>{let n=document.createElement(t);if(c)n.className=c;if(v!=null)n.textContent=v;return n};
const btn=(label,cls,fn,disabled=false)=>{let b=el('button',cls,label);b.type='button';b.disabled=disabled;b.onclick=fn;return b};
let artwork=new WeakMap();
export function clearDexArt(source){const c=source&&artwork.get(source);if(c){for(const e of c.values())if(e.url)URL.revokeObjectURL(e.url);artwork.delete(source)}}
export function requestFace(source,catalog,id,preferRescue=false){
 if(!source||!catalog||!id)return Promise.resolve(null);let c=artwork.get(source);if(!c){c=new Map();artwork.set(source,c)}
 const cacheKey=(preferRescue?"party:":"dex:")+id;if(c.has(cacheKey)){let e=c.get(cacheKey);c.delete(cacheKey);c.set(cacheKey,e);return e.task}
 let paths=['dex/'+id+'/face.png','rescue/face'+id+'.png'];if(preferRescue)paths.reverse();paths=paths.filter(p=>catalog.entries[p]);if(!paths.length)return Promise.resolve(null);
 const e={url:null,task:null};c.set(cacheKey,e);
 e.task=(async()=>{for(const p of paths){try{const bytes=await checkedAsset(source,catalog,p);if(artwork.get(source)!==c||c.get(cacheKey)!==e)return null;e.url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));return e.url}catch{}}return null})()
 // Original NSCache limits to 40 decoded face portraits. Keep modest
 // additional pending entries to avoid cancelling visible loads.
 if(c.size>48)for(let [k,v] of c){if(k===cacheKey)continue;if(v.url){URL.revokeObjectURL(v.url);c.delete(k)}if(c.size<=40)break}
 return e.task
}
function sprite(s,row,source,catalog,icon,watch){
 const wrap=el('div','dex-portrait'),pic=s.portraits?.[row.species];
 if(pic)wrap.append(icon(pic));else wrap.append(el('span','dex-unknown',row.species||watch?'':'?'));
 if(row.species&&source&&catalog){const load=()=>requestFace(source,catalog,row.species).then(url=>{if(!url||!wrap.isConnected)return;const img=el('img','dex-face');img.alt='';img.src=url;wrap.replaceChildren(img)});if(watch)watch(wrap,load);else load()}
 return wrap
}
// Exact drawing recipes for the native IndexBook's DexLens and gouache stroke.
const ns='http://www.w3.org/2000/svg',svg=(tag,attrs={})=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e};
const ink='rgb(2.5% 5.5% 10.2%)',paper='rgb(100% 97.7% 90%)',sea='rgb(50% 96% 83%)',sun='rgb(100% 82% 32%)',poppy='rgb(85% 4.5% 18%)';
function nativeLens(known){
 const art=svg('svg',{viewBox:'0 0 200 200','aria-hidden':'true',class:'dex-lens-art'}),tint=known?sea:paper,alpha=known?1:.32,defs=svg('defs'),grad=svg('radialGradient',{id:'lens-light-'+(++lensSerial)});
 grad.append(svg('stop',{offset:'0','stop-color':tint,'stop-opacity':known?.43:.08*.32}),svg('stop',{offset:'1','stop-color':tint,'stop-opacity':'0'}));defs.append(grad);art.append(defs);
 art.append(svg('circle',{cx:100,cy:100,r:98.77,fill:'url(#'+grad.id+')'}));const g=svg('g',{transform:'translate(100 100) rotate(-13.178029)'});art.append(g);
 const r=83*.8;for(const side of [0,Math.PI]){const a=side+.09,b=side+Math.PI-.09;g.append(svg('path',{d:`M ${Math.cos(a)*r} ${Math.sin(a)*r} A ${r} ${r} 0 0 1 ${Math.cos(b)*r} ${Math.sin(b)*r}`,fill:'none',stroke:tint,'stroke-opacity':.12*alpha,'stroke-width':83*.24}))}
 for(let i=0;i<48;i++){const major=i%6===0;g.append(svg('rect',{x:-.75,y:83,width:1.5,height:83*(major?.13:.05),fill:major?sun:tint,'fill-opacity':major?.85:.44*alpha,transform:`rotate(${i*7.5})`}))}return art
}
let lensSerial=0;
const lens=(s,row,source,catalog,icon)=>{let n=el('div','dex-lens'),face=sprite(s,row,source,catalog,icon);n.append(nativeLens(!!row.species),face);if(row.species&&!s.portraits?.[row.species])face.append(el('span','dex-unknown','?'));return n};
function brushStroke(node,color=poppy){
 const art=svg('svg',{class:'dex-stroke','aria-hidden':'true',preserveAspectRatio:'none'}),background=svg('path',{fill:color}),edge=svg('path',{fill:sun});art.append(background,edge);node.prepend(art);
 const draw=(w,h)=>{if(w<=0||h<=0)return;art.setAttribute('viewBox',`0 0 ${w} ${h}`);background.setAttribute('d',`M9 5 Q${w*.66} 0 ${w-1} 1 L${w-9} ${h*.28} ${w-5} ${h*.26} ${w-14} ${h-5} ${w*.44} ${h-4} ${w*.6} ${h-3} 1 ${h-1} 5 ${h*.62} 2 ${h*.65} Z`);edge.setAttribute('d',`M${w*.09} ${h} Q${w*.77} ${h-6} ${w-10} ${h-4} L${w*.65} ${h-5} ${w-4} ${h-8} ${w-10} ${h-3} Z`)};
 // Native drawing runs in layoutSubviews. SVG follows the actual HTML frame.
 const ro=new ResizeObserver(()=>{if(!node.isConnected){ro.disconnect();return}draw(node.clientWidth,node.clientHeight)});ro.observe(node);requestAnimationFrame(()=>draw(node.clientWidth,node.clientHeight));return node
}
// Source DexPage.layoutSubviews: plate top follows measured localized paper height.
export function dexPageLayout(w,h,textHeight){
 const top=Math.max(130,Math.min(320,h-textHeight-8)),y=Math.max(0,(h-top-textHeight-8)/2),d=Math.min(w*.41,top),x=w*.425,available=w-x-12,mid=y+top/2,split=available*.43;
 return {top:{x:0,y,w,h:top},lens:{x:(x-d)/2,y:(top-d)/2,w:d,h:d},data:{x,y:0,w:available,h:top},status:{x:0,y:top/2-61,w:available-32,h:17},mark:{x:w-42-x,y:top/2-68,w:30,h:30},name:{x:-1,y:top/2-44,w:available,h:38},category:{x:0,y:top/2-5,w:available,h:19},height:{x:0,y:top/2+22,w:split-4,h:39},weight:{x:split,y:top/2+22,w:available-split,h:39},sheet:{x:0,y:y+top+3,w,h:textHeight},contentHeight:y+top+3+textHeight+5}
}
const put=(node,r)=>{Object.assign(node.style,{position:'absolute',left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'})};
function layoutDetail(body,top,data,sheet,locked){
 const observe=()=>{if(!body.isConnected)return;const w=body.clientWidth,h=body.clientHeight;if(w<=0||h<=0)return;
  const p=sheet.querySelector('.dex-paper-text');p.style.fontSize=h<330||w<360?'15px':'17px';p.style.display='block';p.style.width=Math.max(1,w-(locked?74:44))+'px';
  const layout=dexPageLayout(w,h,Math.ceil(p.getBoundingClientRect().height)+34);
  put(top,layout.top);put(top.querySelector('.dex-lens'),layout.lens);put(data,layout.data);put(data.querySelector('.dex-entry-status'),layout.status);put(data.querySelector('.dex-footprint'),layout.mark);put(data.querySelector('.dex-name'),layout.name);put(data.querySelector('.dex-category'),layout.category);
  const fields=data.querySelector('.dex-measures');fields.style.display='contents';put(fields.children[0],layout.height);put(fields.children[1],layout.weight);put(sheet,layout.sheet);body.querySelector('.dex-page-content').style.height=layout.contentHeight+'px';
 };const ro=new ResizeObserver(()=>{if(!body.isConnected){ro.disconnect();return}observe()});ro.observe(body);observe();
}
function masthead(heading,choose,disabled){const b=btn('','dex-title',choose,disabled);b.append(el('span','dex-title-region',heading),el('strong','dex-title-label','POKÉDEX'),el('span','dex-title-arrow','⌄'));return brushStroke(b)}
const number=n=>String(n).padStart(3,'0');
const STORE=new WeakMap();
export function resetDexHUD(root){const prior=STORE.get(root);prior?.observer?.disconnect();STORE.delete(root)}
function mark(root,s){
 root.classList.add('dex-menu');let head=el('div','dex-head'),heading=masthead(s.heading|| (s.national?'NATIONAL':'HOENN'),()=>{},true),totals=el('div','dex-survey-count',s.seen+' SEEN · '+s.caught+' CAUGHT');head.append(heading,totals);root.append(head);
 const grid=el('div','dex-survey-grid');grid.style.setProperty('--columns',s.national?24:18);s.marks.forEach((m,i)=>{let dot=el('i','dex-dot');dot.dataset.mark=m;dot.style.animationDelay=(i%(s.national?24:18)*.045)+'s';grid.append(dot)});root.append(grid)
}
export function drawDexHUD(root,s,choose,brush,icon,source,catalog){
 let prior=STORE.get(root);const fingerprint=JSON.stringify([s.mode,s.heading,s.rows,s.seen,s.caught]);let filter=prior?.fingerprint===fingerprint?prior.filter:'all';
 if(s.mode==='survey'){if(prior?.fingerprint===fingerprint&&root.querySelector('.dex-survey-grid'))return;resetDexHUD(root);root.replaceChildren();root.className='field-menu-hud';mark(root,s);STORE.set(root,{fingerprint,filter});return}
 if(prior?.fingerprint===fingerprint&&prior.mode==='list'&&s.mode==='list'&&prior.filter!=='all'&&prior.cursor!==s.cursor){const r=s.rows[s.cursor];if(prior.filter==='seen'&&!r.species||prior.filter==='caught'&&!r.caught)filter='all'}
 const focus=JSON.stringify([s.cursor,s.menu,s.ready,s.tab,s.detail,s.leaving]);
 if(prior?.fingerprint===fingerprint&&prior.focus===focus&&prior.filter===filter)return;
 const scroll=prior?.fingerprint===fingerprint?root.querySelector('.dex-list')?.scrollTop||0:0;
 prior?.observer?.disconnect();root.replaceChildren();root.className='field-menu-hud dex-menu';const st={fingerprint,mode:s.mode,filter,cursor:s.cursor,focus};STORE.set(root,st);
 const panel=el('div','dex-panel'),head=el('div','dex-head');panel.append(head);root.append(panel);
 const current=s.rows[s.cursor];
 if(s.detail){
  const back=btn('☰','dex-key',()=>choose({type:'back'}),!s.ready);back.setAttribute('aria-label','Return to list');
  const prev=btn('‹','dex-key',()=>choose({type:'previous'}),!s.ready||!s.rows.slice(0,s.cursor).some(r=>r.species));prev.setAttribute('aria-label','Previous seen Pokémon');
  const next=btn('›','dex-key',()=>choose({type:'next'}),!s.ready||!s.rows.slice(s.cursor+1).some(r=>r.species));next.setAttribute('aria-label','Next seen Pokémon');
  head.append(back,el('h2','dex-entry-no',s.region+'   № '+number(current.number)),prev,next);
  const tabs=el('div','dex-view-tabs');['AREA','CRY','SIZE','LIST'].forEach((name,i)=>{const b=btn(name,'dex-view-tab',()=>choose({type:'viewer',index:i}),!s.ready||i===2&&!current.caught);b.setAttribute('aria-pressed',String(i===s.tab));tabs.append(b)});panel.append(tabs);
  const body=el('div','dex-detail-body'),top=el('div','dex-entry-head'),data=el('div','dex-entry-data');
  top.append(lens(s,current,source,catalog,icon));const cap=el('div','dex-entry-status',current.caught?'✓  CAUGHT':'SEEN');cap.dataset.caught=String(current.caught);
  const mark=el('canvas','dex-footprint');mark.width=16;mark.height=16;const ctx=mark.getContext('2d');ctx.fillStyle='#fff9e6';for(let y=0;y<16;y++)for(let x=0;x<16;x++){const tile=Math.floor(y/8)*2+Math.floor(x/8);if(s.entry.footprint[tile*8+y%8]&(1<<(x%8)))ctx.fillRect(x,y,1,1)}data.append(mark);
  data.append(cap,el('h2','dex-name',current.name),el('div','dex-category',current.caught?s.entry.category+' POKÉMON':s.entry.unknownCategory||'UNKNOWN'));const measures=el('div','dex-measures');
  for(const [k,v] of [['HEIGHT',current.caught?Math.floor(s.entry.inches/12)+'′'+String(s.entry.inches%12).padStart(2,'0')+'″':'??′??″'],['WEIGHT',current.caught?(s.entry.tenthsLb/10).toFixed(1)+' lbs':'????.? lbs']]){const m=el('div','dex-measure');m.append(el('small','',k),el('strong','',v));measures.append(m)}
  data.append(measures);top.append(data);const sheet=el('div','dex-paper');sheet.append(el('span','dex-paper-text',current.caught?s.entry.text:'Catch this Pokémon to record its classification, height, weight and Pokédex entry.'));if(!current.caught){sheet.classList.add('dex-paper-locked');sheet.append(el('span','dex-paper-lock','▣'))}brushStroke(sheet,paper);const content=el('div','dex-page-content');content.append(top,sheet);body.append(content);panel.append(body);layoutDetail(body,top,data,sheet,!current.caught);return
 }
 const title=masthead(s.heading,()=>choose({type:'menu'}),!s.ready);title.setAttribute('aria-label',s.heading+' Pokédex menu');
 const counters=el('div','dex-counters');
 for(const [name,n,mark] of [['seen',s.seen,'◉'],['caught',s.caught,'✓']]){const b=btn('','dex-counter',()=>{st.filter=filter===name?'all':name;st.focus='';drawDexHUD(root,s,choose,brush,icon,source,catalog)},name==='caught'&&!s.rows.some(r=>r.caught));b.dataset.filter=name;b.setAttribute('aria-pressed',String(filter===name));b.append(el('strong','',mark+' '+n),el('small','',name.toUpperCase()));counters.append(b)}
 const close=btn('×','dex-key',()=>choose({type:'back'}),!s.ready);close.setAttribute('aria-label','Close Pokédex');head.append(title,counters,close);
 const body=el('div','dex-list-body'),spot=btn('','dex-spotlight',()=>choose({type:'row',index:s.cursor}),!s.ready||!current.species);spot.append(el('strong','dex-spot-number','№ '+number(current.number)),lens(s,current,source,catalog,icon),el('h2','dex-name',current.species?current.name:'UNSEEN'));if(current.species)spot.append(el('small','dex-action','View entry ›'));body.append(spot);
 const list=el('div','dex-list');list.setAttribute('aria-label','Pokédex list');const loaders=new WeakMap();let observer=null;
 if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{for(const item of entries)if(item.isIntersecting){loaders.get(item.target)?.();observer.unobserve(item.target)}},{root:list,rootMargin:'70px'});st.observer=observer}
 const watch=(node,load)=>{if(observer){loaders.set(node,load);observer.observe(node)}else load()};
 for(const row of s.rows){if(filter==='seen'&&!row.species||filter==='caught'&&!row.caught)continue;
  const active=row.index===s.cursor,b=btn('','dex-line',()=>choose({type:'row',index:row.index}),s.leaving);b.dataset.index=row.index;b.dataset.caught=String(row.caught);b.dataset.seen=String(!!row.species);b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-label',number(row.number)+' '+(row.species?row.name:'Unseen')+' '+(row.caught?'Caught':row.species?'Seen':''));if(active)brushStroke(b);b.append(el('span','dex-line-number',number(row.number)),sprite(s,row,source,catalog,icon,watch),el('strong','dex-line-name',row.species?row.name:'—  —  —  —'),el('span','dex-line-status',row.caught?'✓':row.species?'◉':''));list.append(b)
 }
 body.append(list);panel.append(body);list.scrollTop=scroll;
 const target=list.querySelector('[aria-pressed=true]');if(target&&(!prior||prior.cursor!==s.cursor||prior.filter!==filter)){const top=target.offsetTop-list.offsetTop;if(top<list.scrollTop||top+target.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=Math.max(0,top-list.clientHeight/2)}
 if(s.menu>=0){const shade=el('div','dex-shortcuts'),sheet=el('div','dex-shortcut-sheet');[['Back to list','return'],['List top','return'],['List bottom','return'],['Close Pokédex','return']].forEach(([name,symbol],i)=>sheet.append(brush(name,symbol,s.menu===i,()=>choose({type:'shortcut',index:i}),!s.ready)));shade.append(sheet);root.append(shade)}
}
