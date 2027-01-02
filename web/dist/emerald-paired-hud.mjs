// Original PairedBattleHUD, PairedTile, PairedLayout and StageBoard
// translated from UIKit. Copyright 2026 Anshu Chimala/contributors;
// PolyForm Noncommercial 1.0.0. Native system symbols use text equivalents.
import {pairedButton,pairedPlateScale} from './emerald-paired-battle.mjs';
import {RescueBoard} from './emerald-rescue-board.mjs';
import {health as stagePlate} from './emerald-rescue-hud.mjs';
const ns='http://www.w3.org/2000/svg',hues=[0xd8cdc0,0xff865e,0xa6caff,0xdba0ff,0xeab974,0xefd281,0xd1ed73,0xb29eff,0xc1d7e5,0xe0e4e8,0xff9051,0x77ceff,0x83ed97,0xffdd58,0xff98bd,0x95f6ff,0xa799ff,0xcab1a1];
const color=n=>'#'+n.toString(16).padStart(6,'0'),node=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;return e},place=(e,r)=>Object.assign(e.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});
const symbols={'burst.fill':'✳','backpack.fill':'▣','arrow.triangle.2.circlepath':'⟳','figure.run':'›','shield.fill':'◆','scope':'⊙','checkmark':'✓','xmark':'×'};
const capital=s=>s.toLowerCase().replace(/(^|[ -])\p{L}/gu,m=>m.toUpperCase());
const state=new WeakMap();
export function resetPairedHUD(root){state.delete(root);if(root.classList.contains('paired-hud')){root.classList.remove('paired-hud');root.hidden=true;root.replaceChildren()}}
function tile(item,selected,r,click){
 const b=node('button','paired-tile');b.type='button';b.setAttribute('aria-pressed',String(selected));b.setAttribute('aria-label',item.title+(item.detail?' '+item.detail:''));place(b,r);
 const accent=color(hues[item.type]??(item.symbol==='shield.fill'?0x83f7d0:0xffcf73));b.style.setProperty('--accent',accent);const {w,h}=r,svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.setAttribute('aria-hidden','true');const brush=document.createElementNS(ns,'path');brush.setAttribute('d',`M7 3 Q${w*.67} 0 ${w-1} 1 L${w-6} ${h*.72} L${w-3} ${h*.66} L${w-9} ${h-3} Q${w*.22} ${h} 1 ${h-1} L6 ${h*.27} L3 ${h*.31} Z`);brush.setAttribute('fill',selected?'#263750':'#091827');brush.setAttribute('fill-opacity','.94');brush.setAttribute('stroke',selected?'#ffcf60':accent);brush.setAttribute('stroke-opacity',selected?'.99':'.35');brush.setAttribute('stroke-width',selected?'1.9':'.8');svg.append(brush);
 if(selected){const mark=document.createElementNS(ns,'path');mark.setAttribute('d',`M7 ${h/2-7} L14 ${h/2} L6 ${h/2+7} Z`);mark.setAttribute('fill','#ffcf60');svg.append(mark)}b.append(svg);
 const text=node('div','paired-tile-copy'),icon=item.symbol&&w>=121?node('span','paired-tile-symbol',symbols[item.symbol]??'•'):null;if(icon)text.append(icon);const lines=node('div','paired-tile-lines');lines.append(node('strong','',item.title));if(item.detail)lines.append(node('small','',item.detail));text.append(lines);b.append(text);b.onclick=()=>click(item.index);return b;
}
export function drawPairedHUD(root,clock,result,onChoice,onClassic){
 if(!clock.page||!result)return false;let st=state.get(root);if(!st){st={board:new RescueBoard(),signature:'',frame:-1};state.set(root,st);root.replaceChildren()}root.classList.add('paired-hud');root.hidden=false;
 const {layout,cards,w,h}=result,p=clock.state,f=p.battle,page=clock.page,key=JSON.stringify([clock.generation,page.cursor,page.title,page.detail,w,h,f.battlers.map(b=>[b.mon.id,b.mon.hp,b.mon.level,b.mon.status,b.mon.marks]),cards.map(c=>c.id)]);
 if(key!==st.signature){st.signature=key;root.replaceChildren();const generation=clock.generation,send=goal=>{if(clock.generation===generation)onChoice(goal)};
 const shade=node('div','paired-wash'),r={x:layout.tray.x-10,y:layout.heading.y-60,w:layout.tray.w+20,h:layout.tray.h+115};if(layout.wide&&!layout.split){r.x=0;r.w=w}if(r.y+r.h>h-60)r.h=Math.max(r.h,h-r.y);place(shade,r);root.append(shade);
 const ringSVG=document.createElementNS(ns,'svg');ringSVG.classList.add('paired-rings');ringSVG.setAttribute('viewBox',`0 0 ${w} ${h}`);root.append(ringSVG);
 for(const c of cards){const b=f.battlers[c.id],m=b.mon,own=b.side===0,card=stagePlate({id:m.id,name:own&&m.nickname!==m.name?m.nickname:capital(m.name),hp:b.shownHP<0?m.hp:b.shownHP,maxHP:m.maxHP,level:m.level,status:m.status,gender:m.marks?.gender??0,experience:own?m.marks?.progress??0:null},'pair-card-'+c.id,f.frame);card.classList.add('attached','native-board','paired-card');card.dataset.id=c.id;card.dataset.selected=String(!!(clock.focus&(1<<c.id)));if(p.selectable&(1<<c.id)){card.style.pointerEvents='auto';card.setAttribute('role','button');card.tabIndex=0;card.onclick=()=>send(c.id);card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();send(c.id)}}}root.append(card)}
 const title=node('div','paired-heading',page.title);place(title,page.detail?{...layout.heading,h:25}:layout.heading);root.append(title);if(page.detail){const detail=node('div','paired-detail',page.detail);place(detail,{x:layout.heading.x,y:layout.heading.y+24,w:layout.heading.w,h:19});root.append(detail)}
 const original=node('button','paired-icon','▣');place(original,layout.original);original.setAttribute('aria-label','Original screen');original.onclick=onClassic;root.append(original);
 if(page.canBack){const back=node('button','paired-icon','↶');place(back,layout.back);back.setAttribute('aria-label','Back');back.onclick=()=>send('back');root.append(back)}
 page.options.forEach((item,i)=>root.append(tile(item,item.index===page.cursor,pairedButton(layout,i,page.options.length),send)));
 }
 // Original four-plate StageBoard and target rings, updated on every frame.
 const scale=pairedPlateScale(layout),area=Object.fromEntries(Object.entries(layout.field).map(([k,v])=>[k,v/scale]));
 const items=cards.map(c=>{const q=c.perch,box=r=>({x:r.x*w/scale,y:r.y*h/scale,w:r.w*w/scale,h:r.h*h/scale});return{key:c.id,w:140,h:41,crown:{x:q.crown.x*w/scale,y:q.crown.y*h/scale},face:box(q.face),body:box(q.body),visible:true}});
 const places=st.board.settle(items,area,{quiet:true,calm:false,frames:Math.max(1,f.frame-st.frame),pixelRatio:devicePixelRatio||1});st.frame=f.frame;
 if(places)cards.forEach((c,i)=>{const card=root.querySelector('[data-id="'+c.id+'"]'),pos=places[i];if(!card)return;card.style.left=pos.x*scale+'px';card.style.top=pos.y*scale+'px';card.style.transform='translate(-50%,-50%) scale('+scale+')';card.style.opacity=String(pos.alpha);const name=card.querySelector('.rescue-health-row strong');if(name&&!name.dataset.fitted){const range=document.createRange();range.selectNodeContents(name);const actual=range.getBoundingClientRect().width/scale,available=name.parentElement.clientWidth-Array.from(name.parentElement.children).slice(1).reduce((n,x)=>n+x.getBoundingClientRect().width/scale,0)-6;if(available>0){if(actual>available)name.style.fontSize=Math.max(10.8,18*(available-4)/actual)+'px';name.style.letterSpacing='-.35px';name.style.maxWidth=available+'px';name.dataset.fitted='true'}}card.querySelector('[data-plate-tail]')?.setAttribute('d',pos.tail)});
 const rings=root.querySelector('.paired-rings');rings.replaceChildren();for(const c of cards){if(!(clock.focus&(1<<c.id)))continue;const el=document.createElementNS(ns,'ellipse'),tint=color(p.selectedTarget===c.id?0xffd65b:c.id%2===0?0x8cffda:0xff8d76);for(const [k,v] of Object.entries({cx:c.center.x,cy:c.center.y,rx:c.radius,ry:c.radius*.38,fill:tint,'fill-opacity':.09,stroke:tint,'stroke-width':2.4,'stroke-dasharray':'14 5','stroke-linecap':'round'}))el.setAttribute(k,v);rings.append(el)}
 return true;
}
