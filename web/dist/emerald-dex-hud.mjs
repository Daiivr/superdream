// Original IndexBook.swift (Superdream, PolyForm Noncommercial 1.0.0).
// Use verified artwork on demand; only already-seen species may request art.
import {checkedAsset} from './emerald-assets.mjs';
const el=(t,c='',v)=>{let n=document.createElement(t);if(c)n.className=c;if(v!=null)n.textContent=v;return n};
const btn=(label,cls,fn,disabled=false)=>{let b=el('button',cls,label);b.type='button';b.disabled=disabled;b.onclick=fn;return b};
let artwork=new WeakMap();
export function clearDexArt(source){const c=source&&artwork.get(source);if(c){for(const e of c.values())if(e.url)URL.revokeObjectURL(e.url);artwork.delete(source)}}
function requestFace(source,catalog,id){
 if(!source||!catalog||!id)return Promise.resolve(null);let c=artwork.get(source);if(!c){c=new Map();artwork.set(source,c)}
 if(c.has(id)){let e=c.get(id);c.delete(id);c.set(id,e);return e.task}
 let paths=['dex/'+id+'/face.png','rescue/face'+id+'.png'].filter(p=>catalog.entries[p]);if(!paths.length)return Promise.resolve(null);
 const e={url:null,task:null};c.set(id,e);
 e.task=(async()=>{for(const p of paths){try{const bytes=await checkedAsset(source,catalog,p);if(artwork.get(source)!==c||c.get(id)!==e)return null;e.url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));return e.url}catch{}}return null})()
 // Original NSCache limits to 40 decoded face portraits. Keep modest
 // additional pending entries to avoid cancelling visible loads.
 if(c.size>48)for(let [k,v] of c){if(k===id)continue;if(v.url){URL.revokeObjectURL(v.url);c.delete(k)}if(c.size<=40)break}
 return e.task
}
function sprite(s,row,source,catalog,icon,watch){
 const wrap=el('div','dex-portrait'),pic=s.portraits?.[row.species];
 if(pic)wrap.append(icon(pic));else wrap.append(el('span','dex-unknown',row.species||watch?'':'?'));
 if(row.species&&source&&catalog){const load=()=>requestFace(source,catalog,row.species).then(url=>{if(!url||!wrap.isConnected)return;const img=el('img','dex-face');img.alt='';img.src=url;wrap.replaceChildren(img)});if(watch)watch(wrap,load);else load()}
 return wrap
}
const lens=(s,row,source,catalog,icon)=>{let n=el('div','dex-lens');n.append(sprite(s,row,source,catalog,icon));return n}
const number=n=>String(n).padStart(3,'0');
const STORE=new WeakMap();
export function resetDexHUD(root){const prior=STORE.get(root);prior?.observer?.disconnect();STORE.delete(root)}
function mark(root,s){
 root.classList.add('dex-menu');let head=el('div','dex-head'),heading=el('div','dex-title',s.national?'NATIONAL':'HOENN'),totals=el('div','dex-survey-count',s.seen+' SEEN · '+s.caught+' CAUGHT');head.append(heading,totals);root.append(head);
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
  const mark=el('canvas','dex-footprint');mark.width=16;mark.height=16;const ctx=mark.getContext('2d');ctx.fillStyle='#fff9e6';for(let y=0;y<16;y++)for(let x=0;x<16;x++){const tile=Math.floor(y/8)*2+Math.floor(x/8);if(s.entry.footprint[tile*8+y%8]&(1<<(x%8)))ctx.fillRect(x,y,1,1)}cap.append(mark);
  data.append(cap,el('h2','dex-name',current.name),el('div','dex-category',current.caught?s.entry.category+' POKÉMON':'UNKNOWN'));const measures=el('div','dex-measures');
  for(const [k,v] of [['HEIGHT',current.caught?Math.floor(s.entry.inches/12)+'′'+String(s.entry.inches%12).padStart(2,'0')+'″':'??′??″'],['WEIGHT',current.caught?(s.entry.tenthsLb/10).toFixed(1)+' lbs':'????.? lbs']]){const m=el('div','dex-measure');m.append(el('small','',k),el('strong','',v));measures.append(m)}
  data.append(measures);top.append(data);body.append(top,el('div','dex-paper',current.caught?s.entry.text:'Catch this Pokémon to record its classification, height, weight and Pokédex entry.'));panel.append(body);return
 }
 const title=btn(s.heading,'dex-title',()=>choose({type:'menu'}),!s.ready);title.setAttribute('aria-label',s.heading+' Pokédex menu');
 const counters=el('div','dex-counters');
 for(const [name,n,mark] of [['seen',s.seen,'◉'],['caught',s.caught,'✓']]){const b=btn('','dex-counter',()=>{st.filter=filter===name?'all':name;st.focus='';drawDexHUD(root,s,choose,brush,icon,source,catalog)},name==='caught'&&!s.rows.some(r=>r.caught));b.dataset.filter=name;b.setAttribute('aria-pressed',String(filter===name));b.append(el('strong','',mark+' '+n),el('small','',name.toUpperCase()));counters.append(b)}
 const close=btn('×','dex-key',()=>choose({type:'back'}),!s.ready);close.setAttribute('aria-label','Close Pokédex');head.append(title,counters,close);
 const body=el('div','dex-list-body'),spot=btn('','dex-spotlight',()=>choose({type:'row',index:s.cursor}),!s.ready||!current.species);spot.append(el('strong','dex-spot-number','№ '+number(current.number)),lens(s,current,source,catalog,icon),el('h2','dex-name',current.species?current.name:'UNSEEN'));if(current.species)spot.append(el('small','dex-action','View entry ›'));body.append(spot);
 const list=el('div','dex-list');list.setAttribute('aria-label','Pokédex list');const loaders=new WeakMap();let observer=null;
 if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{for(const item of entries)if(item.isIntersecting){loaders.get(item.target)?.();observer.unobserve(item.target)}},{root:list,rootMargin:'70px'});st.observer=observer}
 const watch=(node,load)=>{if(observer){loaders.set(node,load);observer.observe(node)}else load()};
 for(const row of s.rows){if(filter==='seen'&&!row.species||filter==='caught'&&!row.caught)continue;
  const active=row.index===s.cursor,b=btn('','dex-line',()=>choose({type:'row',index:row.index}),s.leaving);b.dataset.index=row.index;b.dataset.caught=String(row.caught);b.dataset.seen=String(!!row.species);b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-label',number(row.number)+' '+(row.species?row.name:'Unseen')+' '+(row.caught?'Caught':row.species?'Seen':''));b.append(el('span','dex-line-number',number(row.number)),sprite(s,row,source,catalog,icon,watch),el('strong','dex-line-name',row.species?row.name:'—  —  —  —'),el('span','dex-line-status',row.caught?'✓':row.species?'◉':''));list.append(b)
 }
 body.append(list);panel.append(body);list.scrollTop=scroll;
 const target=list.querySelector('[aria-pressed=true]');if(target&&(!prior||prior.cursor!==s.cursor||prior.filter!==filter)){const top=target.offsetTop-list.offsetTop;if(top<list.scrollTop||top+target.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=Math.max(0,top-list.clientHeight/2)}
 if(s.menu>=0){const shade=el('div','dex-shortcuts'),sheet=el('div','dex-shortcut-sheet');[['Back to list','return'],['List top','return'],['List bottom','return'],['Close Pokédex','return']].forEach(([name,symbol],i)=>sheet.append(brush(name,symbol,s.menu===i,()=>choose({type:'shortcut',index:i}),!s.ready)));shade.append(sheet);root.append(shade)}
}
