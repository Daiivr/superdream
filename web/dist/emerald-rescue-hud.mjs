import {rescueOptions} from './emerald-rescue.mjs';
// The labels and selected cursor are the cartridge's current readback. This
// browser presentation is not a second game or independent battle state.
let signature='';
export function resetRescueHud(root){signature='';root.hidden=true;root.replaceChildren()}
function node(tag,cls,text){const el=document.createElement(tag);el.className=cls;if(text!=null)el.textContent=text;return el}
function health(mon,side){
 const card=node('div','rescue-health '+side),row=node('div','rescue-health-row');
 row.append(node('strong','',mon.name),node('span','','Lv. '+mon.level));card.append(row);
 const track=node('div','rescue-hp-track'),fill=node('div','rescue-hp-fill');const ratio=Math.min(1,Math.max(0,mon.hp/mon.maxHP));fill.style.width=(ratio*100)+'%';fill.dataset.health=ratio>.5?'high':ratio>.2?'mid':'low';track.append(fill);card.append(track,node('div','rescue-hp-text',mon.hp+' / '+mon.maxHP+' HP'));return card;
}
export function drawRescueHud(root,s,onChoice){
 const options=rescueOptions(s);const key=JSON.stringify([s.mode,s.cursor,s.starter,s.caption,s.ally?.hp,s.foe?.hp,s.ally?.moves,options]);root.hidden=false;if(key===signature)return;signature=key;root.replaceChildren();
 if(s.mode>=3){const top=node('div','rescue-top');top.append(health(s.ally,'ally'),health(s.foe,'foe'));root.append(top)}
 const panel=node('div','rescue-command');
 const title=s.mode===1?'Choose a partner':s.mode===2?'Choose '+s.selected.name+'?':s.mode===4?s.caption||'Choose an action':s.mode===5?'Choose a move':s.caption||'Battle in progress';
 panel.append(node('div','rescue-prompt',title));const buttons=node('div','rescue-options');
 for(const o of options){const b=node('button','rescue-option');b.type='button';b.setAttribute('aria-pressed',String(o.target===s.cursor));b.append(node('strong','',o.label));if(o.detail)b.append(node('small','',o.detail));b.addEventListener('click',()=>onChoice(o.target));buttons.append(b)}
 if(s.mode===5){const b=node('button','rescue-option rescue-back','Back');b.type='button';b.onclick=()=>onChoice(-2);buttons.append(b)}
 panel.append(buttons);root.append(panel)
}
