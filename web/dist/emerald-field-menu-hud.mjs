import {drawSearchHUD,resetSearchHUD} from './emerald-dex-search-hud.mjs';
import {drawViewerHUD,resetViewerHUD} from './emerald-viewer-hud.mjs';
import {drawDexHUD,resetDexHUD} from './emerald-dex-hud.mjs';
import {drawTrainerCard,poseTrainerCard,drawSavePrompt} from './emerald-record-hud.mjs';
// Native UIKit StartHUD.swift, BagHUD.swift and PartyHUD.swift visual
// adaptation. Original Superdream copyright 2026 Anshu Chimala/contributors,
// PolyForm Noncommercial 1.0.0. Browser equivalents for UIKit fonts/icons.
import {SUMMARY_TABS,CONTEST_TYPES} from './emerald-summary.mjs';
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
// PartySummaryHUD.swift: native header, gold tab streak, profile data,
// six stat bars, move cards and original cartridge portrait.
function summary(root,s,onChoice){
 root.classList.add('summary-menu');const p=s.profile,panel=el('div','field-summary-panel'),head=el('div','field-summary-header');
 const portrait=icon(s.portrait);portrait.classList.add('summary-portrait');
 const identity=el('div','summary-identity');identity.append(el('h2','',p.name+(p.gender===2?' ♀':p.gender===1?' ♂':'')),el('p','','№'+String(p.dex).padStart(3,'0')+'  ·  Lv '+p.level+'  ·  '+p.hp+' / '+p.maxHP+' HP'));
 const arrows=el('div','summary-arrows');if(s.slot>0){const b=el('button','field-menu-close','‹');b.setAttribute('aria-label','Previous Pokémon');b.onclick=()=>onChoice({type:'member',index:s.slot-1});b.disabled=!s.ready;arrows.append(b)}if(s.slot+1<s.count){const b=el('button','field-menu-close','›');b.setAttribute('aria-label','Next Pokémon');b.onclick=()=>onChoice({type:'member',index:s.slot+1});b.disabled=!s.ready;arrows.append(b)}const back=close(onChoice);back.disabled=!s.ready;arrows.append(back);
 head.append(portrait,identity,arrows);panel.append(head);
 const tabs=el('div','summary-tabs');for(let i=0;i<4;i++){const b=el('button','summary-tab',SUMMARY_TABS[i].toUpperCase());b.setAttribute('aria-pressed',String(i===s.tab));b.disabled=!s.ready;b.onclick=()=>onChoice({type:'tab',index:i});tabs.append(b)}panel.append(tabs);
 const body=el('div','summary-body');body.dataset.tab=s.tab;let details=[],message='';
 if(s.tab===0){details=[['Species',p.speciesName],['Type',p.type1===p.type2?p.type1:p.type1+' / '+p.type2],['OT',p.trainer+'   '+String(p.trainerID).padStart(5,'0')],['Nature',p.nature],['Met at Lv '+p.metLevel,p.place],['Ability',p.ability]];message=p.effect}
 else if(s.tab===1){details=[['HP',p.hp+' / '+p.maxHP],['Attack',p.attack],['Defense',p.defense],['Sp. Atk',p.specialAttack],['Sp. Def',p.specialDefense],['Speed',p.speed],['Exp. Points',p.experience],['Next Lv.',p.toNext]];message='Item    '+(p.item||'NONE')}
 if(details.length){const grid=el('div','summary-stats');const stats=[p.maxHP,p.attack,p.defense,p.specialAttack,p.specialDefense,p.speed],maximum=Math.max(1,...stats);
 for(let i=0;i<details.length;i++){const [k,v]=details[i],r=el('div','summary-stat-row');r.append(el('span','summary-stat-key',k),el('strong','summary-stat-value',v));if(s.tab===1&&i<6){const bar=el('i','summary-stat-bar');bar.style.width='calc((100% - 20px)*'+(stats[i]/maximum)+')';r.append(bar)}grid.append(r)}body.append(grid)}
 if(s.tab>=2){const moves=el('div','summary-moves');for(const m of s.moves){const b=el('button','summary-move');b.setAttribute('aria-pressed',String(s.cursor===m.index));b.dataset.held=String(s.origin===m.index);b.disabled=!s.ready;b.append(el('strong','',m.name),el('span','summary-type',s.tab===3?CONTEST_TYPES[m.category]:m.type),el('span','summary-pp',m.pp+' / '+m.maxPP+' PP'));b.onclick=()=>onChoice({type:s.origin>=0?'place':'inspect',index:m.index});moves.append(b)}body.append(moves);
 if(s.origin>=0&&s.moves[s.origin])message='Switch '+s.moves[s.origin].name+' with which move?';
 else if(s.moves[s.cursor]){const m=s.moves[s.cursor];message=s.tab===2?'Power  '+(m.power<=1?'—':m.power)+'   ·   Accuracy  '+(m.accuracy===0?'—':m.accuracy)+'\n'+m.description:'Appeal  '+m.appeal+'   ·   Jam  '+m.jam+'\n'+m.effect}
 else if(s.cursor===4)message='CANCEL';
 }
 if(message){const foot=el('div','summary-info');foot.append(el('p','',message));if(s.tab>=2&&s.origin<0&&s.cursor>=0&&s.cursor<s.moves.length&&s.moves.length>1){const b=row('Switch','slider',false,()=>onChoice({type:'startSwap'}),!s.ready);foot.append(b)}body.append(foot)}
 panel.append(body);root.append(panel)
}
// BagPromptView: a separate, cartridge-owned prompt, with explicit Apply,
// Review or Yes/No buttons. No direct inventory changes on the web side.
function bagPrompt(root,s,onChoice){
 root.classList.add('bag-prompt-menu');const panel=el('div','field-bag-prompt'),head=el('div','bag-prompt-header');head.append(icon(s.icon),el('h2','',s.name));
 if(s.prompt==='amount')head.append(el('span','bag-prompt-units','×'+s.quantity+' / '+s.stock));panel.append(head);
 if(s.message)panel.append(el('p','bag-prompt-message',s.message));
 if(s.members.length){const team=el('div','bag-prompt-team');for(const m of s.members){if(s.prompt!=='target'&&m.index!==s.cursor)continue;const b=el('button','bag-prompt-card');b.setAttribute('aria-pressed',String(m.index===s.cursor));b.disabled=!s.ready||s.prompt!=='target';b.append(icon(m.icon));const meta=el('div','bag-prompt-member');meta.append(el('strong','',m.name));if(!m.egg){meta.append(el('small','',m.condition||'Lv '+m.level));const track=el('div','field-party-hp'),fill=el('span','');fill.style.width=m.hp/m.maxHP*100+'%';fill.style.background='#64f8b9';if(m.targetHP>m.hp){const pending=el('span','bag-heal-span');pending.style.width=m.targetHP/m.maxHP*100+'%';track.append(pending)}track.append(fill);meta.append(track,el('small','',m.hp+' / '+m.maxHP+' HP'))}b.append(meta);b.onclick=()=>onChoice({type:'member',index:m.index});team.append(b)}panel.append(team)}
 if(s.prompt==='amount'){const steps=el('div','bag-prompt-steps');for(const d of [-10,-1,1,10]){const b=el('button','',d>0?'+'+d:'−'+Math.abs(d));b.disabled=!s.ready;b.onclick=()=>onChoice({type:'adjust',delta:d});steps.append(b)}panel.append(steps)}
 const buttons=el('div','bag-prompt-buttons');
 if(s.prompt==='target'){buttons.append(row('Cancel','return',s.cursor===7,()=>onChoice({type:'back'}),!s.ready));if(s.cursor<s.members.length)buttons.append(row(s.giving?'Give':'Use','save',true,()=>onChoice({type:'apply',index:s.cursor}),!s.ready))}
 else if(s.prompt==='amount'){buttons.append(row('Cancel','return',false,()=>onChoice({type:'back'}),!s.ready),row('OK','save',true,()=>onChoice({type:'review'}),!s.ready))}
 else if(['toss-confirm','swap-confirm'].includes(s.prompt)){buttons.append(row('Yes','save',s.choice===0,()=>onChoice({type:'answer',index:0}),!s.ready),row('No','return',s.choice===1,()=>onChoice({type:'answer',index:1}),!s.ready))}
 else if(['message','toss-result'].includes(s.prompt)){const b=el('button','bag-prompt-continue',s.waiting?'Continue  ↓':'Speed up text  ›');b.disabled=!s.ready;b.onclick=()=>onChoice({type:'advance'});buttons.append(b)}
 panel.append(buttons);root.append(panel)
}
export function resetFieldMenuHud(root){resetViewerHUD(root);resetDexHUD(root);resetSearchHUD(root);signature='';previousKind=null;root.hidden=true;root.replaceChildren();root.className='field-menu-hud'}
export function drawFieldMenuHud(root,s,onChoice,assetSource=null,catalog=null){
 if(!s)return resetFieldMenuHud(root);if(s.kind==='dex-viewer'){if(previousKind!=='dex-viewer'){resetFieldMenuHud(root);previousKind='dex-viewer'}root.hidden=false;drawViewerHUD(root,s,onChoice,assetSource,catalog);return}if(previousKind==='dex-viewer')resetViewerHUD(root);if(s.kind==='dex-search'){if(previousKind!=='dex-search'){resetFieldMenuHud(root);previousKind='dex-search'}root.hidden=false;drawSearchHUD(root,s,onChoice,icon,assetSource,catalog);return}if(previousKind==='dex-search')resetSearchHUD(root);if(s.kind==='dex'){if(previousKind!=='dex'){resetFieldMenuHud(root);previousKind='dex'}root.hidden=false;drawDexHUD(root,s,onChoice,row,icon,assetSource,catalog);return}if(previousKind==='dex')resetDexHUD(root);
 const key=JSON.stringify([s.kind,s.cursor,s.selected,s.rows,s.members?.map(m=>[m.species,m.name,m.hp,m.maxHP,m.level,m.condition,m.heldName,!!m.icon]),s.pocket,s.first,s.actions,s.detail,!!s.icon,s.ready,s.tab,s.slot,s.origin,s.profile,s.moves,s.prompt,s.choice,s.quantity,s.stock,s.message,s.waiting,s.revealed,s.card,s.back,s.colon,s.art,s.record,s.members?.map(m=>m.targetHP),root.clientWidth,root.clientHeight]);
 root.hidden=false;if(key===signature){if(s.kind==='trainer-card')poseTrainerCard(root,s);return;}const oldBody=root.querySelector('.summary-body'),oldScroll=oldBody?.scrollTop||0,oldTab=oldBody?.dataset.tab;signature=key;const first=previousKind!==s.kind;previousKind=s.kind;root.className='field-menu-hud';root.replaceChildren();
 if(s.kind==='start')start(root,s,onChoice);else if(s.kind==='bag')bag(root,s,onChoice);else if(s.kind==='party')party(root,s,onChoice);else if(s.kind==='summary'){summary(root,s,onChoice);const body=root.querySelector('.summary-body');if(oldTab===String(s.tab))body.scrollTop=oldScroll;if(s.cursor>=0&&body.querySelector('.summary-info'))body.scrollTop=Math.max(body.scrollTop,body.scrollHeight-body.clientHeight)}else if(s.kind==='bag-prompt')bagPrompt(root,s,onChoice);else if(s.kind==='trainer-card')drawTrainerCard(root,s,onChoice,row);else if(s.kind==='save-prompt')drawSavePrompt(root,s,onChoice,row);root.dataset.enter=String(first)
}
