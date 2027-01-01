// Browser adaptation of native UIKit EncounterHUD.swift / BattleStagePlate.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Native brush geometry, sizes, color hierarchy and command captions; system
// font substitution and browser layout replace UIKit, without changing the ROM.
import {rescueOptions} from './emerald-rescue.mjs';
let signature='',page='',healthHistory=new Map();
export function resetRescueHud(root){signature='';page='';healthHistory.clear();root.hidden=true;root.replaceChildren()}
function node(tag,cls,text){const el=document.createElement(tag);el.className=cls;if(text!=null)el.textContent=text;return el}
const ns='http://www.w3.org/2000/svg';
function shape(plate=false){
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('class','rescue-brush');svg.setAttribute('viewBox',plate?'0 0 140 41':'0 0 1 1');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
 const path=document.createElementNS(ns,'path');let d=plate?'M9 3.5 C42 1.4 98 .2 139 .5 L134.5 12.3 L137 13.53 C134 22.55 132 32.8 128 36.5 C92.4 37.6 42 38.4 1 39.5 L5 29.52 L2.4 28.29 Z':'M.035 .23 C.25 .12 .68 .057 .955 .058 Q.963 .084 .915 .22 L.94 .19 C.91 .36 .91 .72 .86 .80 Q.5 .84 .04 .94 L.08 .78 L.047 .82 L.10 .26 Z';
 if(!plate)for(let i=0;i<12;i++){let x=i%6*.14,y=(i<6?.18:.974)-.16*x,len=.17+.09*Math.abs(Math.sin(i*5.2));d+=` M${x} ${y} Q${x+.13} ${y-.036} ${Math.min(.99,x+len)} ${y-.047} L${x+.055} ${y+.009} Z`}
 else for(const [x,y,len,drop] of [[.02,1.2,.27,1.6],[.60,41.4,.31,-1.1],[.05,42.1,.20,-.8]])d+=` M${140*x} ${y} Q${140*(x+len*.5)} ${y-drop*.2-.9} ${140*(x+len)} ${y-drop} L${140*(x+len*.3)} ${y+1.1} Z`;
 path.setAttribute('d',d);svg.append(path);return svg;
}
function health(mon,side){
 const card=node('div','rescue-health '+side);card.setAttribute('aria-label',mon.name+' level '+mon.level+', '+mon.hp+' of '+mon.maxHP+' HP');card.append(shape(true));
 const row=node('div','rescue-health-row');row.append(node('strong','',mon.name.toUpperCase()),node('span','','Lv. '+mon.level));card.append(row);
 const score=node('div','rescue-score'),track=node('div','rescue-hp-track'),trace=node('div','rescue-hp-lag'),fill=node('div','rescue-hp-fill'),ratio=Math.min(1,Math.max(0,mon.hp/mon.maxHP)),old=healthHistory.get(side);
 trace.style.width=(Math.max(ratio,old?.id===mon.id?old.ratio:ratio)*100)+'%';fill.style.width=(ratio*100)+'%';fill.dataset.health=ratio<.24?'low':ratio<.5?'mid':'high';track.append(trace,fill);score.append(track,node('span','rescue-hp-text',mon.hp+'/'+mon.maxHP));card.append(score);
 if(old?.id===mon.id&&old.ratio>ratio)requestAnimationFrame(()=>trace.style.width=(ratio*100)+'%');
 healthHistory.set(side,{id:mon.id,ratio});return card;
}
function anchor(root,positions){
 if(!positions)return;for(const key of ['ally','foe']){const card=root.querySelector('.rescue-health.'+key),spot=positions[key];if(card&&spot){card.style.left=spot.x+'%';card.style.top=spot.y+'%';card.classList.add('attached')}}
}
function command(o,s,onChoice){
 const label=o.label.toLowerCase(),b=node('button','rescue-option');b.type='button';b.setAttribute('aria-pressed',String(o.target===s.cursor));b.dataset.hot=String(['fight','yes','pound','scratch','tackle'].includes(label));b.dataset.main=String(label==='fight');b.dataset.secondary=String(['bag','pokémon','run'].includes(label));b.dataset.plain=String(label==='continue');b.setAttribute('aria-label',o.label+(o.detail?' '+o.detail:''));
 if(b.dataset.secondary!=='true'&&b.dataset.plain!=='true')b.append(shape());
 b.append(node('strong','',label==='continue'?'CONTINUE  ›':o.label.toUpperCase()));
 if(s.mode===5){const mon=s.ally.moves[o.target];if(mon)b.append(node('small','',mon.pp+' PP'))}
 b.addEventListener('click',()=>onChoice(o.target));return b
}
export function drawRescueHud(root,s,onChoice,onClassic=null,positions=null){
 const beat=s.performance?.beat,release=s.performance?.releaseFrame,shot=!!beat&&s.mode===3,sending=s.mode===3&&release<149&&release>0,hide=!!s.departing||shot||sending;
 const options=rescueOptions(s),next=[s.mode,hide,shot?beat.move:'',sending].join(':'),key=JSON.stringify([next,s.cursor,s.starter,s.caption,s.ally?.hp,s.foe?.hp,s.ally?.moves,options]);root.hidden=false;
 if(key===signature){anchor(root,positions);for(const key of ["ally","foe"]){const card=root.querySelector(".rescue-health."+key);if(card)card.dataset.away=String(shot&&!beat.status&&(key==="ally"?beat.side>0:beat.side<0)&&beat.age>100&&(beat.contact===null||beat.contact<30))}const banner=root.querySelector('.rescue-banner');if(banner&&shot)banner.style.opacity=String(1-Math.min(1,Math.max(0,(beat.age-85)/27)));return}
 const entering=page!==next;page=next;signature=key;root.replaceChildren();root.dataset.mode=s.mode;
 if(s.mode>=3&&!(release<149)){const top=node('div','rescue-top');for(const [mon,key] of [[s.ally,'ally'],[s.foe,'foe']]){const card=health(mon,key);card.dataset.away=String(shot&&!beat.status&&(key==='ally'?beat.side>0:beat.side<0)&&beat.age>100&&(beat.contact===null||beat.contact<30));top.append(card)}root.append(top)}
 if(hide){if(shot||sending){const banner=node('div','rescue-banner');banner.append(shape(),node('small',beat?.side<0?'enemy':'ally',sending?'GO!':(beat.side>0?s.ally.name:s.foe.name).toUpperCase()),node('strong','',sending?s.ally.name.toUpperCase():beat.move.toUpperCase()));if(shot)banner.style.opacity=String(1-Math.min(1,Math.max(0,(beat.age-85)/27)));root.append(banner)}anchor(root,positions);return}
 const panel=node('div','rescue-command');panel.dataset.enter=String(entering);
 const title=s.mode===1?'Choose a partner':s.mode===2?'Choose '+s.selected.name.charAt(0)+s.selected.name.slice(1).toLowerCase()+'?':s.mode===4?'What will '+s.ally.name+' do?':s.mode===5?'Choose a move':s.caption.length<4?'A wild Zigzagoon':s.caption;
 const topbar=node('div','rescue-command-title');
 if(onClassic){const classic=node('button','rescue-icon','GBA');classic.setAttribute('aria-label','Original GBA view');classic.onclick=onClassic;topbar.append(classic)}else topbar.append(node('span',''));
 topbar.append(node('div','rescue-prompt',title));if(s.mode===5){const back=node('button','rescue-icon','↶');back.setAttribute('aria-label','Back');back.onclick=()=>onChoice(-2);topbar.append(back)}else topbar.append(node('span',''));
 panel.append(topbar);const buttons=node('div','rescue-options');
 for(const o of options)buttons.append(command(o,s,onChoice));panel.append(buttons);root.append(panel);anchor(root,positions)
}
