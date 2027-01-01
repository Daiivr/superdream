// Native UIKit StartHUD.swift, BagHUD.swift and PartyHUD.swift visual
// adaptation. Original Superdream copyright 2026 Anshu Chimala/contributors,
// PolyForm Noncommercial 1.0.0. Browser equivalents for UIKit fonts/icons.
import {POCKETS} from './emerald-field-menus.mjs';
let signature='',previousKind=null;
const ns='http://www.w3.org/2000/svg',svg=(tag)=>document.createElementNS(ns,tag);
const el=(tag,cls,txt)=>{const n=document.createElement(tag);n.className=cls;if(txt!=null)n.textContent=txt;return n};
const startGlyphs=['book','paw','bag','compass','card','save','slider','return'];
const glyphPaths={book:'M4 3h13v17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2m1 2v10m0 3h10',paw:'M7 11c2-3 5-3 7 0l4 4c2 3 0 5-3 4l-4-1-4 1c-3 1-5-1-3-4z M5 9a2.2 3 0 1 1 0-6 2.2 3 0 0 1 0 6 M10 7a2 3 0 1 1 0-6 2 3 0 0 1 0 6 M15 7a2 3 0 1 1 0-6 2 3 0 0 1 0 6 M19 10a2 3 0 1 1 0-6 2 3 0 0 1 0 6',bag:'M7 4V2h8v2M6 5h10l3 5v10H3V10zM7 12h8v5H7z',compass:'M11 2a9 9 0 1 1 0 18 9 9 0 0 1 0-18m-3 12 3-8 4 8-4-2z',card:'M2 4h18v14H2zM5 14v-1c2-3 5-3 7 0v1m-4-5a2 2 0 1 0 0-4 2 2 0 0 0 0 4m6 1h4m-4 4h4',save:'M3 11v8h16v-8M11 2v12m-4-4 4 4 4-4',slider:'M3 5h16M3 11h16M3 17h16M7 2v6m8 0v6m-6 0v6',return:'M8 5 2 10l6 5m-6-5h11a6 6 0 0 1 6 6',ball:'M11 2a9 9 0 1 1 0 18 9 9 0 0 1 0-18M2 11h6m6 0h6m-6 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',disc:'M11 2a9 9 0 1 1 0 18 9 9 0 0 1 0-18m0 6a3 3 0 1 1 0 6 3 3 0 0 1 0-6',berry:'M11 7c-5-5-10 0-8 6 2 7 12 7 16 0 3-6-3-11-8-6m1-1C13 1 18 1 20 3c-3 2-5 4-8 3',key:'M8 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10m4 9 8 8m-4-4 3-3m-5 1 3-3'};
function glyph(name){const wrap=el('span','field-glyph');if(!glyphPaths[name])return wrap;const s=svg('svg');s.setAttribute('viewBox','0 0 22 22');s.setAttribute('aria-hidden','true');const p=svg('path');p.setAttribute('d',glyphPaths[name]);p.setAttribute('fill',name==='paw'?'currentColor':'none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.8');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');s.append(p);wrap.append(s);return wrap}
let gradients=0;

function brush(selected,bag=false){
 const s=svg('svg');s.setAttribute('viewBox','0 0 226 61');s.setAttribute('preserveAspectRatio','none');s.setAttribute('class','field-menu-brush');s.setAttribute('aria-hidden','true');
 const path=svg('path');path.setAttribute('d',bag?'M12 6 Q131 0 225 1 L215 56 L3 60 L8 39.65 L5 40.87 Z':'M13 7 Q94.92 1 223 2 L217 20.74 L220 18.91 L211 54 Q99.44 55 2 58 L7 41.48 L4 42.7 Z');const defs=svg('defs'),gradient=svg('linearGradient'),gid='field-brush-'+(++gradients);gradient.setAttribute('id',gid);gradient.setAttribute('x1','0');gradient.setAttribute('y1','0');gradient.setAttribute('x2','.69');gradient.setAttribute('y2','1');for(const [offset,color] of [['0',selected?(bag?'#e01433':'#ff402e'):'#0e1e2c'],['1',selected?(bag?'#e01433':'#d70b2e'):'#070e19']]){const stop=svg('stop');stop.setAttribute('offset',offset);stop.setAttribute('stop-color',color);gradient.append(stop)}defs.append(gradient);s.append(defs);path.setAttribute('fill','url(#'+gid+')');s.append(path);
 for(let i=0;i<(bag?0:4);i++){const p=svg('path'),y=i*.8;p.setAttribute('d',`M${1+i*12} ${61-y} Q103.96 ${56-y} ${226-18-i*9} ${55-y} L36 ${59-y} Z`);p.setAttribute('fill',selected&&i===0?'#ffcf4b':selected?'#d70b2e':'#070e19');s.append(p)}return s
}
function row(name,symbol,selected,onClick,disabled=false){
 const b=el('button','field-menu-row');b.type='button';b.disabled=disabled;b.setAttribute('aria-pressed',String(selected));b.append(brush(selected),glyph(symbol),el('strong','',name.toUpperCase()),el('span','field-selected',selected?'›':''));b.onclick=onClick;return b
}
function icon(icon){
 if(!icon?.pixels)return el('div','menu-item-icon');
 const c=el('canvas','menu-item-icon');c.width=c.height=icon.width;
 const ctx=c.getContext('2d');ctx.putImageData(new ImageData(new Uint8ClampedArray(icon.pixels),icon.width,icon.width),0,0);return c
}
function close(onChoice){let b=el('button','field-menu-close','×');b.setAttribute('aria-label','Close');b.onclick=()=>onChoice({type:'back'});return b}
function start(root,s,onChoice){
 root.classList.add('start-menu');const grid=el('div','field-start-grid'),cols=root.clientHeight-24<s.rows.length*47&&root.clientWidth>=244?2:1,rows=Math.ceil(s.rows.length/cols);
 grid.style.setProperty('--rows',rows);grid.style.setProperty('--cols',cols);grid.style.setProperty('--height',Math.min(61,Math.max(20,(root.clientHeight-24)/rows))+'px');
 for(let i=0;i<s.rows.length;i++){const r=s.rows[i];grid.append(row(r.name,startGlyphs[r.id],i===s.cursor,()=>onChoice({type:'row',index:i}),!s.ready))}
 root.append(grid)
}
function bag(root,s,onChoice){
 root.classList.add('inventory-menu');const panel=el('div','field-inventory'),header=el('div','field-menu-header');header.append(el('h2','',POCKETS[s.pocket].toUpperCase()));
 const tabs=el('div','field-pocket-tabs'),marks=['bag','ball','disc','berry','key'];
 for(let i=0;i<5;i++){let b=el('button','field-tab');b.append(glyph(marks[i]));b.setAttribute('aria-label',POCKETS[i]);b.setAttribute('aria-pressed',String(s.pocket===i));b.disabled=!s.ready||!!s.actions.length;b.onclick=()=>onChoice({type:'pocket',index:i});tabs.append(b)}
 header.append(tabs,close(onChoice));panel.append(header);
 const list=el('div','field-bag-list');
 if(s.first>0){let b=el('button','field-scroll-row','▲ More');b.onclick=()=>onChoice({type:'row',index:s.first-1,focus:true});list.append(b)}
 for(const r of s.rows){let b=el('button','field-bag-row');b.setAttribute('aria-pressed',String(r.index===s.cursor));b.disabled=!s.ready||!!s.actions.length;if(r.index===s.cursor)b.append(brush(true,true));b.append(el('strong','',r.name),el('span','field-stock',r.quantity?'× '+r.quantity:''));b.onclick=()=>onChoice({type:'row',index:r.index});list.append(b)}
 if(s.first+s.visible<s.count){let b=el('button','field-scroll-row','▼ More');b.onclick=()=>onChoice({type:'row',index:s.first+s.visible,focus:true});list.append(b)}
 panel.append(list);const foot=el('div','field-menu-detail');foot.append(icon(s.icon),el('p','',s.detail));panel.append(foot);root.append(panel);
 if(s.actions.length){const shade=el('div','field-action-veil'),sheet=el('div','field-action-sheet');sheet.append(el('h3','',s.rows[s.cursor-s.first]?.name||''));
 for(const r of s.actions.filter(a=>a.name))sheet.append(row(r.name,({Use:'save',Toss:'return',Register:'card',Give:'bag',Cancel:'return',Check:'compass'})[r.name]||'slider',r.index===s.selected,()=>onChoice({type:'action',index:r.index}),!s.ready));shade.append(sheet);root.append(shade)}
}
function party(root,s,onChoice){
 root.classList.add('party-menu');const panel=el('div','field-party-panel'),head=el('div','field-menu-header');head.append(el('h2','','POKÉMON'),el('span','field-party-count',s.count+'/6'),close(onChoice));panel.append(head);const grid=el('div','field-party-grid');grid.dataset.count=s.count;
 for(const m of s.members){const b=el('button','field-party-card');b.disabled=!s.ready||!!s.actions.length;b.setAttribute('aria-pressed',String(m.index===s.selected));b.setAttribute('aria-label',m.egg?'Egg':m.name+' level '+m.level+' '+m.hp+' of '+m.maxHP+' HP');b.append(icon(m.icon));
  const data=el('div','field-party-data');data.append(el('strong','',m.name));if(!m.egg){data.append(el('span','field-party-level',m.condition||'Lv '+m.level));let bar=el('div','field-party-hp'),fill=el('span','');const f=m.hp/m.maxHP;fill.style.width=Math.min(1,f)*100+'%';fill.style.background=f<.21?'#e52d36':f<=.5?'#ffcf4b':'#64f8b9';bar.append(fill);data.append(bar,el('small','',m.hp+' / '+m.maxHP));if(m.heldName)data.append(el('span','field-held','▣ '+m.heldName))}b.append(data);b.onclick=()=>onChoice({type:'row',index:m.index});grid.append(b)}
 panel.append(grid);root.append(panel);
 if(s.actions.length){const shade=el('div','field-action-veil'),sheet=el('div','field-action-sheet');sheet.append(el('h3','',s.members[s.selected]?.name||''));
 for(const a of s.actions)sheet.append(row(a.name,({SUMMARY:'card',ITEM:'bag',CANCEL:'return',SWITCH:'compass'})[a.name.toUpperCase()]||'slider',a.index===s.cursor,()=>onChoice({type:'action',index:a.index}),!s.ready));shade.append(sheet);root.append(shade)}
}
export function resetFieldMenuHud(root){signature='';previousKind=null;root.hidden=true;root.replaceChildren();root.className='field-menu-hud'}
export function drawFieldMenuHud(root,s,onChoice){
 if(!s)return resetFieldMenuHud(root);
 const key=JSON.stringify([s.kind,s.cursor,s.selected,s.rows,s.members?.map(m=>[m.species,m.name,m.hp,m.maxHP,m.level,m.condition,m.heldName,!!m.icon]),s.pocket,s.first,s.actions,s.detail,!!s.icon,s.ready,root.clientWidth,root.clientHeight]);
 root.hidden=false;if(key===signature)return;signature=key;const first=previousKind!==s.kind;previousKind=s.kind;root.className='field-menu-hud';root.replaceChildren();
 if(s.kind==='start')start(root,s,onChoice);else if(s.kind==='bag')bag(root,s,onChoice);else if(s.kind==='party')party(root,s,onChoice);root.dataset.enter=String(first)
}
