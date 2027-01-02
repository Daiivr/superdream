import {drawNavConditionHUD,resetNavConditionHUD} from './emerald-nav-condition-hud.mjs';
import {drawNavMapHUD,resetNavMapHUD} from './emerald-nav-map-hud.mjs';
import {drawNavHUD,resetNavHUD,drawNavIncomingHUD,resetNavIncomingHUD} from './emerald-nav-hud.mjs';
import {drawSellHUD,resetSellHUD} from './emerald-sell-hud.mjs';
import {drawMarketHUD,resetMarketHUD} from './emerald-market-hud.mjs';
import {drawDialogueHUD,clearDialogueHUD} from './emerald-dialogue-hud.mjs';
import {drawNativeMenuHUD,resetNativeMenuHUD,drawBagPromptHUD} from './emerald-native-menu-hud.mjs';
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
export function resetFieldMenuHud(root){root.onpointerup=root.onpointercancel=null;root.removeAttribute('aria-hidden');resetNavIncomingHUD(root);resetNavConditionHUD(root);resetNavMapHUD(root);resetNavHUD(root);resetSellHUD(root);resetMarketHUD(root);resetViewerHUD(root);resetDexHUD(root);resetSearchHUD(root);resetNativeMenuHUD(root);clearDialogueHUD(root);signature='';previousKind=null;root.hidden=true;root.replaceChildren();root.className='field-menu-hud'}
export function drawFieldMenuHud(root,s,onChoice,assetSource=null,catalog=null){
 if(!s)return resetFieldMenuHud(root);if(s.kind==='nav-incoming'){if(previousKind!=='nav-incoming'){resetFieldMenuHud(root);previousKind='nav-incoming'}drawNavIncomingHUD(root,s,onChoice);return}if(previousKind==='nav-incoming')resetNavIncomingHUD(root);if(s.kind==='nav-condition'){if(previousKind!=='nav-condition'){resetFieldMenuHud(root);previousKind='nav-condition'}drawNavConditionHUD(root,s,onChoice,assetSource,catalog);return}if(previousKind==='nav-condition')resetNavConditionHUD(root);if(s.kind==='nav-map'){if(previousKind!=='nav-map'){resetFieldMenuHud(root);previousKind='nav-map'}drawNavMapHUD(root,s,onChoice);return}if(previousKind==='nav-map')resetNavMapHUD(root);if(s.kind==='nav-main'){if(previousKind!=='nav-main'){resetFieldMenuHud(root);previousKind='nav-main'}drawNavHUD(root,s,onChoice);return}if(previousKind==='nav-main')resetNavHUD(root);if(s.kind==='sell'){if(previousKind!=='sell'){resetFieldMenuHud(root);previousKind='sell'}drawSellHUD(root,s,onChoice,icon);return}if(previousKind==='sell')resetSellHUD(root);if(s.kind==='market'){if(previousKind!=='market'){resetFieldMenuHud(root);previousKind='market'}drawMarketHUD(root,s,onChoice,icon);return}if(previousKind==='market')resetMarketHUD(root);if(s.kind==='dialogue'){if(previousKind!=='dialogue'){resetFieldMenuHud(root);previousKind='dialogue'}drawDialogueHUD(root,s,onChoice);return}if(previousKind==='dialogue')clearDialogueHUD(root);if(s.kind==='dex-viewer'){if(previousKind!=='dex-viewer'){resetFieldMenuHud(root);previousKind='dex-viewer'}root.hidden=false;drawViewerHUD(root,s,onChoice,assetSource,catalog);return}if(previousKind==='dex-viewer')resetViewerHUD(root);if(s.kind==='dex-search'){if(previousKind!=='dex-search'){resetFieldMenuHud(root);previousKind='dex-search'}root.hidden=false;drawSearchHUD(root,s,onChoice,icon,assetSource,catalog);return}if(previousKind==='dex-search')resetSearchHUD(root);if(s.kind==='dex'){if(previousKind!=='dex'){resetFieldMenuHud(root);previousKind='dex'}root.hidden=false;drawDexHUD(root,s,onChoice,row,icon,assetSource,catalog);return}if(previousKind==='dex')resetDexHUD(root);if(['start','bag','party','summary','bag-prompt'].includes(s.kind)){if(previousKind!==s.kind){resetFieldMenuHud(root);previousKind=s.kind}root.hidden=false;if(s.kind==='bag-prompt')drawBagPromptHUD(root,s,onChoice,icon,assetSource,catalog);else drawNativeMenuHUD(root,s,onChoice,icon,assetSource,catalog);return}if(['start','bag','party','summary','bag-prompt'].includes(previousKind))resetNativeMenuHUD(root);
 const key=JSON.stringify([s.kind,s.cursor,s.selected,s.rows,s.members?.map(m=>[m.species,m.name,m.hp,m.maxHP,m.level,m.condition,m.heldName,!!m.icon]),s.pocket,s.first,s.actions,s.detail,!!s.icon,s.ready,s.tab,s.slot,s.origin,s.profile,s.moves,s.prompt,s.choice,s.quantity,s.stock,s.message,s.waiting,s.revealed,s.card,s.back,s.art,s.record,s.members?.map(m=>m.targetHP),root.clientWidth,root.clientHeight]);
 root.hidden=false;if(key===signature){if(s.kind==='trainer-card')poseTrainerCard(root,s);return;}const oldBody=root.querySelector('.summary-body'),oldScroll=oldBody?.scrollTop||0,oldTab=oldBody?.dataset.tab;signature=key;const first=previousKind!==s.kind;previousKind=s.kind;root.className='field-menu-hud';root.replaceChildren();
 if(s.kind==='trainer-card')drawTrainerCard(root,s,onChoice,row);else if(s.kind==='save-prompt')drawSavePrompt(root,s,onChoice,row);root.dataset.enter=String(first)
}
