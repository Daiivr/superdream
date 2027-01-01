// Superdream Market.swift MarketHUD, MarketStockRow, MarketBand, MarketTicket
// and MartInk. Copyright 2026 Anshu Chimala and contributors; PolyForm
// Noncommercial 1.0.0. UIKit system fonts/symbols use web equivalents.
import {marketLayout} from './emerald-market.mjs';
import {nativeStartRow} from './emerald-dex-search-hud.mjs';
const ink={navy:'#060e1b',teal:'#0c4552',paper:'#fff9e6',mint:'#99edd9',gold:'#ffcf4d',red:'#d10928'};
const money=n=>'₽'+Number(n).toLocaleString('en-US'),ns='http://www.w3.org/2000/svg';
const e=(t,c,text)=>{const n=document.createElement(t);n.className=c;if(text!=null)n.textContent=text;return n};
const svg=(t,a)=>{const n=document.createElementNS(ns,t);for(const [k,v] of Object.entries(a||{}))n.setAttribute(k,String(v));return n};
const put=(n,r)=>{Object.assign(n.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'})};
const nativeRect=r=>({x:r.x,y:r.y,w:r.width,h:r.height});
let grad=0;
function swipe(w,h,focused=false){
 const s=svg('svg',{class:'market-art',viewBox:`0 0 ${w} ${h}`,preserveAspectRatio:'none','aria-hidden':true});
 const id='mart-ink-'+(++grad),defs=svg('defs'),g=svg('linearGradient',{id,x1:0,y1:0,x2:.5,y2:1,gradientUnits:'objectBoundingBox'});
 g.append(svg('stop',{offset:0,'stop-color':focused?'#ff4026':ink.teal}),svg('stop',{offset:1,'stop-color':focused?ink.red:ink.navy}));defs.append(g);s.append(defs);
 s.append(svg('path',{d:`M9 5 Q${w*.42} 0 ${w-1} 1 L${w-8} ${h*.4} ${w-5} ${h*.36} ${w-12} ${h-5} 1 ${h-1} 6 ${h*.6} 3 ${h*.64} Z`,fill:`url(#${id})`}));
 if(focused)s.append(svg('path',{d:`M0 ${h} L${w*.82} ${h-5} 0 ${h-4} Z`,fill:ink.gold}));
 return s
}
function art(parent,r,focus=false,sign=false){
 const old=parent.querySelector(':scope > .market-art');old?.remove();const s=swipe(r.width,r.height,focus);
 if(sign)s.append(svg('path',{d:`M10 ${r.height-1} L113 ${r.height-4}`,stroke:ink.gold,'stroke-width':2}));
 parent.prepend(s)
}
function label(text,kind){return e('div','market-label '+kind,text)}
function symbol(name){
 const p={shop:'M3 8h18l-2-5H5z M4 8v13h16V8M2 8c0 4 5 4 5 0 0 4 5 4 5 0 0 4 5 4 5 0 0 4 5 4 5 0M10 21v-7h5v7',back:'M9 5 3 11l6 6 M3 11h12a6 6 0 0 1 6 6',down:'M4 8l8 8 8-8'};
 const s=svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true'});s.append(svg('path',{d:p[name]||p.back,fill:'none',stroke:'currentColor','stroke-width':2.4,'stroke-linecap':'round','stroke-linejoin':'round'}));return s
}
function ticketArt(w,h){
 const s=svg('svg',{class:'market-art',viewBox:`0 0 ${w} ${h}`,'aria-hidden':'true'}),id='mart-ticket-'+(++grad),defs=svg('defs'),clip=svg('clipPath',{id,'clip-rule':'evenodd'}),split=w*.63;
 const rr=`M11 3 H${w-11} Q${w-2} 3 ${w-2} 12 V${h-12} Q${w-2} ${h-3} ${w-11} ${h-3} H11 Q2 ${h-3} 2 ${h-12} V12 Q2 3 11 3 Z M${split-5} 3 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M${split-5} ${h-3} a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0`;
 clip.append(svg('path',{d:rr,'clip-rule':'evenodd'}));defs.append(clip);s.append(defs);
 const g=svg('g',{'clip-path':`url(#${id})`});g.append(svg('rect',{x:2,y:3,width:w-4,height:h-6,fill:ink.paper}),svg('rect',{x:split,y:3,width:w-split-2,height:h-6,fill:ink.gold,opacity:.38}),svg('line',{x1:split,x2:split,y1:10,y2:h-10,stroke:ink.teal,'stroke-opacity':.48,'stroke-dasharray':'3 3'}));s.append(g);return s
}
const cache=new WeakMap();
export function resetMarketHUD(root){cache.get(root)?.ro?.disconnect();cache.delete(root)}
export function drawMarketHUD(root,s,onChoice,icon){
 const old=cache.get(root),signature=JSON.stringify([s.mode,s.money,s.cursor,s.quantity,s.limit,s.total,s.choice,s.ready,s.returnStep,s.rows?.map(r=>[r.id,r.owned,r.price])]);
 if(old?.signature===signature){old.choice=onChoice;const words=root.querySelector('.market-band-words'),wait=root.querySelector('.market-wait');if(words){words.textContent=(s.mode==='browse'?s.rows?.[s.cursor]?.detail:s.message||'')?.replaceAll('\n',' ')||'';words.parentElement.setAttribute('aria-label',words.textContent)}if(wait)wait.hidden=!s.waiting;return}
 const lastScroll=old?.scroll?.scrollTop||0;resetMarketHUD(root);root.hidden=false;
 const atCounter=['speech','counter'].includes(s.mode),list=s.mode==='browse',talking=['speech','printing','receipt'].includes(s.mode),backHidden=!!s.returnStep||talking||s.mode==='counter';
 root.className='field-menu-hud market-hud '+(atCounter?'market-over-field':'market-full');root.replaceChildren();
 const state={signature,choice:onChoice,scroll:null,ro:null},send=t=>{if(s.ready)state.choice(t)};
 const header=e('div','market-region'),store=e('div','market-store');store.append(symbol('shop'));const name=label('POKÉ MART','market-title'),wallet=label(money(s.money),'market-wallet'),back=e('button','market-back');back.type='button';back.setAttribute('aria-label','Back');back.append(symbol('back'));back.disabled=!s.ready;back.onclick=()=>send({type:'back'});back.hidden=backHidden;
 let watermark;if(!atCounter){watermark=svg('svg',{class:'market-insignia','aria-hidden':true});root.append(watermark)}root.append(header,store,name,wallet,back);
 const selected=s.rows?.[s.cursor],band=e('button','market-band'),words=label((list?selected?.detail:s.message||'')?.replaceAll('\n',' ')||'','market-band-words'),wait=e('div','market-wait');wait.append(symbol('down'));wait.hidden=!s.waiting;band.type='button';band.append(words,wait);band.disabled=!(talking&&s.ready);band.setAttribute('aria-label',words.textContent);root.append(band);
 if(talking){const release=()=>state.choice({type:'hold',down:false});band.onpointerdown=ev=>{if(!s.ready)return;band.setPointerCapture?.(ev.pointerId);state.choice({type:'hold',down:true})};band.onpointerup=release;band.onpointercancel=release;band.onlostpointercapture=release;band.onclick=ev=>{if(ev.detail===0)send({type:'continue'})}}
 let actions=[],headings=[],scroll,ticket,adjustments=[],review,answers=[],amount;
 const row=(title,index,selected,iconName)=>nativeStartRow(title,()=>send({type:'row',index}),{icon:iconName,selected,disabled:!s.ready});
 if(s.mode==='counter'){actions=['Buy','Sell','Quit'].map((n,i)=>row(n,i,s.cursor===i,['cart','tag','return'][i]));root.append(...actions)}
 if(list){
  headings=['STOCK','IN BAG','PRICE'].map(n=>label(n,'market-heading'));headings[0].style.justifyContent='flex-start';root.append(...headings);
  scroll=e('div','market-stock');scroll.style.opacity=String(1-.1*(s.returnStep||0));scroll.style.transform=`translateY(${-4*(s.returnStep||0)}px)`;root.append(scroll);state.scroll=scroll;
  s.rows.forEach((r,i)=>{const b=e('button','market-row');b.type='button';b.disabled=!s.ready;b.dataset.selected=String(i===s.cursor);b.setAttribute('aria-pressed',String(i===s.cursor));b.setAttribute('aria-label',r.id?`${r.name}, ${r.owned} in Bag, ${money(r.price)}`:r.name);b.onclick=()=>send({type:'row',index:i});
   const pic=r.id?icon(r.icon):e('span','market-back-symbol');if(!r.id)pic.append(symbol('back'));pic.classList.add('market-row-icon');const n=label(r.name,'market-row-name'),c=label(r.id?String(r.owned):'','market-row-count'),p=label(r.id?money(r.price):'','market-row-price');if(i!==s.cursor&&r.price>s.money)p.style.color='#ff9500';b.append(pic,n,c,p);b._parts=[pic,n,c,p];scroll.append(b)
  })
 }else if(!atCounter&&selected){
  ticket=e('div','market-ticket');const pic=icon(selected.icon);pic.classList.add('market-row-icon');const title=label(selected.name,'market-ticket-title'),bag=label('In Bag  × '+selected.owned,'market-ticket-bag'),units=label(s.quantity>0?money(selected.price)+' × '+s.quantity:'EACH','market-ticket-units'),cost=label(money(s.quantity>0?s.total:selected.price),'market-ticket-cost');ticket.append(pic,title,bag,units,cost);ticket._parts=[pic,title,bag,units,cost];root.append(ticket);
  if(s.mode==='quantity'){adjustments=[-10,-1,1,10].map(n=>{const b=e('button','market-adjust',(n<0?'−':'+')+Math.abs(n));b.type='button';b.disabled=!s.ready;b.setAttribute('aria-label',(n<0?'Decrease by ':'Increase by ')+Math.abs(n));b.onclick=()=>send({type:'adjust',delta:n});return b});amount=label(s.quantity+' / '+s.limit,'market-amount');review=nativeStartRow('Review',()=>send({type:'review'}),{icon:'cart',selected:true,disabled:!s.ready});root.append(...adjustments,amount,review)}
  if(s.mode==='confirm'){answers=['Yes','No'].map((n,i)=>row(n,i,s.choice===i,i?'x':'check'));root.append(...answers)}
 }
 const layout=()=>{
  if(watermark){const W=root.clientWidth,H=root.clientHeight,r=Math.min(W,H)*.43;watermark.setAttribute('viewBox',`0 0 ${W} ${H}`);watermark.replaceChildren();const g=svg('g',{transform:`translate(${W-r*.3} ${H/2}) rotate(${-.32*180/Math.PI})`,fill:'none',stroke:ink.mint,'stroke-opacity':.042,'stroke-width':r*.12});for(const radius of [r,r*.32])g.append(svg('circle',{cx:0,cy:0,r:radius}));for(const side of [-1,1])g.append(svg('line',{x1:side*r*.32,x2:side*r,y1:0,y2:0}));watermark.append(g)}
  const f=marketLayout({x:0,y:0,width:root.clientWidth,height:root.clientHeight},s.mode,backHidden,(s.rows||[]).length);put(header,f.sign);art(header,f.sign,false,true);put(store,f.store);put(name,f.name);put(wallet,f.wallet);put(back,f.back);put(band,f.band);art(band,f.band);put(words,{x:20,y:6,width:f.band.width-51,height:f.band.height-12});words.style.fontSize=Math.min(19,Math.max(15,(f.band.height-14)/2.7))+'px';put(wait,{x:f.band.width-33,y:f.band.height/2-8,width:16,height:16});
  actions.forEach((b,i)=>b.layout(nativeRect(f.actions[i])));
  if(scroll){put(scroll,f.scroll);headings.forEach((n,i)=>put(n,f.headings[i]));for(const [i,b] of [...scroll.children].entries()){const w=f.scroll.width,h=f.rowHeight,sz=Math.min(43,h-6),[pic,n,c,p]=b._parts;b.style.height=h+'px';b.querySelector(':scope > .market-art')?.remove();if(i===s.cursor)b.prepend(swipe(w,h,true));put(pic,{x:12,y:(h-sz)/2,width:sz,height:sz});put(n,{x:12+sz+3,y:0,width:Math.max(1,w-12-sz-137),height:h});put(c,{x:w-133,y:0,width:42,height:h});put(p,{x:w-87,y:0,width:71,height:h})}scroll.scrollTop=lastScroll;const focus=scroll.children[s.cursor];if(focus&&(focus.offsetTop<scroll.scrollTop||focus.offsetTop+focus.offsetHeight>scroll.scrollTop+scroll.clientHeight))scroll.scrollTop=Math.max(0,focus.offsetTop-scroll.clientHeight/2)}
  if(ticket){put(ticket,f.ticket);ticket.querySelector(':scope > .market-art')?.remove();const w=f.ticket.width,h=f.ticket.height,y=h/2,size=Math.min(w*.2,h-8,86),split=w*.63,left=7+size+2;ticket.prepend(ticketArt(w,h));const [pic,title,bag,units,cost]=ticket._parts;put(pic,{x:7,y:y-size/2,width:size,height:size});put(title,{x:left,y:y-26,width:split-left-6,height:29});put(bag,{x:left,y:y+1,width:split-left-6,height:22});put(units,{x:split+5,y:y-24,width:w-split-22,height:20});put(cost,{x:split+5,y:y-6,width:w-split-22,height:31});adjustments.forEach((b,i)=>put(b,f.adjustments[i]));if(amount){put(amount,f.amount);amount.hidden=f.amount.width===0;review.layout(nativeRect(f.review))}answers.forEach((b,i)=>b.layout(nativeRect(f.answers[i])))}
 };
 layout();state.ro=new ResizeObserver(()=>{if(root.contains(header))layout();else state.ro.disconnect()});state.ro.observe(root);cache.set(root,state);if(old?.mode!==s.mode)requestAnimationFrame(()=>actions.concat(answers,review||[]).forEach((b,i)=>b.paint?.(i*.022)));state.mode=s.mode;
}
