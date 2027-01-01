// Original SellMenu.swift UIKit SellLayout, SaleInk, SellRow, SellTag,
// SellWords, SellMenuHUD translated to browser drawing and native input.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
import {sellLayout} from './emerald-sell.mjs';
import {glyph,nativeStartRow} from './emerald-dex-search-hud.mjs';
const ink={navy:'#070d1a',teal:'#104752',paper:'#fff9e6',mint:'#9ef0d4',gold:'#ffcf4a',red:'#d60c29'};
const money=n=>'₽'+Number(n).toLocaleString('en-US'),ns='http://www.w3.org/2000/svg';
const e=(t,c,text)=>{const n=document.createElement(t);n.className=c;if(text!=null)n.textContent=text;return n};
const svg=(t,a)=>{const n=document.createElementNS(ns,t);for(const [k,v] of Object.entries(a||{}))n.setAttribute(k,String(v));return n};
const rect=(x,y,width,height)=>({x,y,width,height}),put=(n,r)=>Object.assign(n.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'}),nr=r=>({x:r.x,y:r.y,w:r.width,h:r.height});
const label=(t,k)=>e('div','market-label '+k,t);
const cache=new WeakMap();let suffix=0;
function gradient(s,c1,c2){const id='sale-'+(++suffix),d=svg('defs'),g=svg('linearGradient',{id,x1:0,y1:0,x2:.5,y2:1});g.append(svg('stop',{offset:0,'stop-color':c1}),svg('stop',{offset:1,'stop-color':c2}));d.append(g);s.append(d);return 'url(#'+id+')'}
function brush(w,h,selected=false){
 const s=svg('svg',{class:'market-art',viewBox:`0 0 ${w} ${h}`,preserveAspectRatio:'none','aria-hidden':'true'}),fill=gradient(s,selected?'#ff402b':ink.teal,selected?ink.red:ink.navy);
 s.append(svg('path',{d:`M12 5 Q${w*.56} 0 ${w-1} 1 L${w-8} ${h*.4} ${w-5} ${h*.36} ${w-12} ${h-5} 1 ${h-2} 8 ${h*.6} 4 ${h*.66} Z`,fill}));
 s.append(svg('path',{d:`M2 ${h} L${w*.19} ${h-5} ${w*.17} ${h-3} ${w*(selected?.98:.6)} ${h-5} ${w*.41} ${h-2} Z`,fill:selected?ink.gold:ink.mint,opacity:selected?1:.2}));return s
}
function tagArt(w,h){
 const s=svg('svg',{class:'market-art',viewBox:`0 0 ${w} ${h}`,'aria-hidden':'true'}),split=w*.63,id='sale-tag-'+(++suffix),defs=svg('defs'),clip=svg('clipPath',{id});
 let path=`M0 ${h/2} L20 6 ${w-3} 1 ${w-1} ${h-6} 20 ${h-1} Z M8 ${h/2} a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0`;
 for(const y of [3,h-4])path+=` M${split-6} ${y} a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0`;
 clip.append(svg('path',{d:path,'clip-rule':'evenodd'}));defs.append(clip);s.append(defs);const fill=gradient(s,'#ffffff',ink.paper),g=svg('g',{'clip-path':`url(#${id})`});
 g.append(svg('rect',{x:0,y:0,width:w,height:h,fill}),svg('rect',{x:split,y:0,width:w-split,height:h,fill:ink.gold}),svg('line',{x1:split,x2:split,y1:11,y2:h-12,stroke:ink.teal,'stroke-opacity':.58,'stroke-dasharray':'3 3'}));s.append(g);return s
}
function art(n,r,kind,focus=false){n.querySelector(':scope > .market-art')?.remove();n.prepend(kind==='tag'?tagArt(r.width,r.height):brush(r.width,r.height,focus))}
const glyphWrap=(name,cls)=>{const b=e('span',cls);b.append(glyph(name));return b};
function slide(n,x=0,y=0,delay=0){if(!n||matchMedia('(prefers-reduced-motion: reduce)').matches)return;n.animate([{transform:`translate(${x}px,${y}px)`},{transform:'translate(0px,0px)'}],{duration:220,delay:delay*1000,easing:'cubic-bezier(.15,.74,.21,1)',fill:'backwards'})}
export function resetSellHUD(root){cache.get(root)?.ro?.disconnect();cache.delete(root)}
export function drawSellHUD(root,s,onChoice,icon){
 const old=cache.get(root),sig=JSON.stringify([s.mode,s.money,s.pocket,s.cursor,s.choice,s.quantity,s.total,s.selected?.id,s.selected?.owned,s.waiting,s.ready,s.rows.map(r=>[r.id,r.owned,r.price,!!r.icon]),!!s.portrait]);
 if(old?.sig===sig){old.choice=onChoice;const words=root.querySelector('.market-band-words');if(words){words.textContent=s.message;words.parentElement.setAttribute('aria-label',s.message||'Shopkeeper')}return}
 const lastScroll=old?.scroll?.scrollTop||0;resetSellHUD(root);root.hidden=false;root.className='field-menu-hud market-hud sell-hud';root.replaceChildren();
 const state={sig,choice:onChoice,mode:s.mode,pocket:s.pocket,cursor:s.cursor,money:s.money},send=t=>{if(s.ready)state.choice(t)};
 const browse=s.mode==='browse',talking=['printing','receipt'].includes(s.mode);
 const mark=svg('svg',{class:'market-insignia','aria-hidden':true}),headerLine=svg('svg',{class:'market-insignia','aria-hidden':true}),stripe=svg('svg',{class:'market-insignia','aria-hidden':true});
 const heading=label(s.title+'  /  '+s.pockets[s.pocket],'market-title'),wallet=label(money(s.money),'market-wallet'),back=e('button','market-back');
 back.type='button';back.append(glyph('return'));back.hidden=talking;back.disabled=!s.ready;back.setAttribute('aria-label',browse?'Return to shop':'Cancel sale');back.onclick=()=>send({type:'back'});
 root.append(mark,headerLine,stripe,heading,wallet,back);
 let tabs=[],scroll,pic,detail,ticket,band,words,wait,adjustments=[],review,answers=[];
 if(browse){
  tabs=s.pockets.map((name,i)=>{const b=e('button','sell-tab');b.type='button';b.append(glyph(['bag','ball','disc','leaf','key'][i]));b.style.color=i===s.pocket?ink.gold:ink.paper;b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(i===s.pocket));b.disabled=!s.ready;b.onclick=()=>send({type:'pocket',index:i});return b});root.append(...tabs);
  scroll=e('div','market-stock');root.append(scroll);state.scroll=scroll;
  for(const [i,r] of s.rows.entries()){
   const row=e('button','market-row sell-row');row.type='button';row.disabled=!s.ready;row.dataset.selected=String(i===s.cursor);row.setAttribute('aria-pressed',String(i===s.cursor));row.setAttribute('aria-label',r.id?`${r.name}, ${r.owned} in Bag, ${r.price?money(r.price):'Cannot be sold'}`:r.name);row.onclick=()=>send({type:'row',index:i});
   const art=r.id?(r.icon?icon(r.icon):null):glyphWrap('return','sell-return-icon');if(art)art.classList.add('market-row-icon');
   const name=label(r.name,'market-row-name'),count=label(r.id?'×'+r.owned:'','market-row-count'),offer=label(r.id?r.price?money(r.price):'No sale':'','market-row-price');row.append(...[art,name,count,offer].filter(Boolean));row._parts=[art,name,count,offer];scroll.append(row)
  }
  pic=s.portrait?icon(s.portrait):e('span','sell-none');pic.classList.add('market-row-icon','sell-preview');detail=label(s.selected.detail,'sell-detail');root.append(pic,detail)
 }else{
  const selected=s.selected,paid=s.mode==='receipt';ticket=e('div','market-ticket');pic=s.portrait?icon(s.portrait):null;if(pic)pic.classList.add('market-row-icon');
  const title=label(selected.name,'market-ticket-title'),units=label(paid?'Sold ×'+s.quantity:'In Bag ×'+selected.owned,'market-ticket-bag'),rate=label(selected.price?money(selected.price)+' × '+s.quantity:'','sell-tag-rate'),total=label(selected.price?(paid?'+':'')+money(s.total):'No sale','sell-tag-total');ticket.append(...[pic,title,units,rate,total].filter(Boolean));ticket._parts=[pic,title,units,rate,total];root.append(ticket);
  band=e('button','market-band');band.type='button';words=label(s.message||'','market-band-words');wait=glyphWrap('down','market-wait');wait.hidden=!s.waiting;band.append(words,wait);band.disabled=!(talking&&s.ready);band.setAttribute('aria-label',s.message||'Shopkeeper');root.append(band);
  if(talking){const release=()=>state.choice({type:'hold',down:false});band.onpointerdown=ev=>{if(!s.ready)return;band.setPointerCapture?.(ev.pointerId);state.choice({type:'hold',down:true})};band.onpointerup=release;band.onpointercancel=release;band.onlostpointercapture=release;band.onclick=ev=>{if(ev.detail===0)send({type:'continue'})}}
  if(s.mode==='quantity'){adjustments=[-10,-1,1,10].map(n=>{const b=e('button','sell-adjust',(n<0?'−':'+')+Math.abs(n));b.type='button';b.disabled=!s.ready;b.setAttribute('aria-label',(n<0?'Decrease by ':'Increase by ')+Math.abs(n));b.onclick=()=>send({type:'adjust',delta:n});return b});review=nativeStartRow('Review',()=>send({type:'review'}),{icon:'tag',selected:true,disabled:!s.ready});root.append(...adjustments,review)}
  if(s.mode==='confirm'){answers=s.answers.map((n,i)=>nativeStartRow(n,()=>send({type:'row',index:i}),{icon:i?'x':'check',selected:i===s.choice,disabled:!s.ready}));root.append(...answers)}
 }
 const layout=()=>{
  const W=root.clientWidth,H=root.clientHeight,g=sellLayout(rect(0,0,W,H),s.rows.length===1,s.rows.length),head=g.header,d=Math.min(W,H)*.7;
  mark.setAttribute('viewBox',`0 0 ${W} ${H}`);mark.replaceChildren(svg('path',{d:`M${-.6*d} 0 L${-.33*d} ${-.34*d} ${.6*d} ${-.34*d} ${.6*d} ${.34*d} ${-.33*d} ${.34*d} Z M${-.45*d} 0 a${.075*d} ${.075*d} 0 1 0 ${.15*d} 0 a${.075*d} ${.075*d} 0 1 0 ${-.15*d} 0 M${-.37*d} 0 C${-.74*d} ${.31*d} ${-.86*d} ${-.66*d} ${-1.4*d} ${-.45*d}`,fill:'none',stroke:ink.mint,'stroke-opacity':.065,'stroke-width':Math.max(5,d*.05),'stroke-linejoin':'round',transform:`translate(${W/2+d*.28} ${H/2}) rotate(${-.44*180/Math.PI})`}));
  headerLine.setAttribute('viewBox',`0 0 ${W} ${H}`);headerLine.replaceChildren(svg('path',{d:`M${head.x+4} ${head.y+44} Q${head.x+26} ${head.y+39} ${head.x+142} ${head.y+39} L${head.x+19} ${head.y+45} Z`,fill:ink.gold}));
  const bx=head.x+head.width-44,aw=Math.min(133,head.width*.35);put(back,rect(bx,head.y,44,44));put(wallet,rect(bx-aw,head.y,aw,44));put(heading,rect(head.x+6,head.y,bx-aw-head.x-10,44));
  if(browse){tabs.forEach((t,i)=>put(t,g.tab[i]));const tab=g.tab[s.pocket];stripe.setAttribute('viewBox',`0 0 ${W} ${H}`);stripe.replaceChildren(svg('path',{d:`M${tab.x+4} ${tab.y+43} L${tab.x+12} ${tab.y+39} ${tab.x+tab.width-3} ${tab.y+38} ${tab.x+tab.width-12} ${tab.y+42} Z`,fill:ink.gold}));
   put(scroll,g.list);
   for(const [i,row] of [...scroll.children].entries()){const w=g.list.width,h=g.rowHeight,[p,name,count,offer]=row._parts,size=Math.min(46,h-6,w*.125),left=p?13+size+4:18,right=w-17,amount=Math.min(w*.22,84),offerX=right-amount,countX=offerX-49,end=s.rows[i].id?countX-3:right;
    row.style.height=h+'px';art(row,rect(0,0,w,h),'brush',i===s.cursor);if(p)put(p,rect(13,(h-size)/2,size,size));put(name,rect(left,0,end-left,h));name.style.fontSize=Math.min(24,h*.46)+'px';put(count,rect(countX,0,44,h));put(offer,rect(offerX,0,amount,h))}
   scroll.scrollTop=lastScroll;const focus=scroll.children[s.cursor];if(focus&&(focus.offsetTop<scroll.scrollTop||focus.offsetTop+focus.offsetHeight>scroll.scrollTop+scroll.clientHeight))scroll.scrollTop=Math.max(0,focus.offsetTop-scroll.clientHeight/2);
   const panel=g.preview,empty=s.rows.length===1,stacked=g.sideBySide||empty&&panel.height>=105,size=s.portrait?Math.min(empty?172:96,panel.height*(stacked?(empty?.62:.47):.96)):0;
   detail.style.fontSize=Math.min(18,Math.max(15,panel.height/4))+'px';
   if(stacked){const start=empty?Math.max(panel.y,panel.y+panel.height/2-(size+38)/2):panel.y;put(pic,rect(panel.x+(panel.width-size)/2,start,size,size));put(detail,rect(panel.x+3,start+size,panel.width-6,Math.min(empty?38:panel.height,panel.y+panel.height-start-size)));detail.style.textAlign='center';detail.style.justifyContent='center'}
   else{put(pic,rect(panel.x+3,panel.y+(panel.height-size)/2,size,size));put(detail,rect(panel.x+3+size+7,panel.y,panel.width-size-16,panel.height));detail.style.textAlign='left';detail.style.justifyContent='flex-start'}
  }else{put(ticket,g.ticket);art(ticket,g.ticket,'tag');const w=g.ticket.width,h=g.ticket.height,size=Math.min(w*.19,h-10,94),split=w*.63,mid=h/2,[p,title,units,rate,total]=ticket._parts,left=p?18+size+3:26,h1=Math.min(35,h*.41),h2=Math.min(24,h*.31);
   if(p)put(p,rect(18,mid-size/2,size,size));put(title,rect(left,mid-h1,split-left-5,h1));title.style.fontSize=Math.min(28,h1*.84)+'px';put(units,rect(left,mid,split-left-5,h2));put(rate,rect(split+5,mid-h2,w-split-13,h2));put(total,rect(split+5,mid-3,w-split-13,h1));total.style.fontSize=Math.min(27,h1*.82)+'px';
   put(band,g.band);art(band,g.band,'brush');put(words,rect(19,4,g.band.width-53,g.band.height-8));words.style.fontSize=Math.min(19,Math.max(15,(g.band.height-10)/3))+'px';put(wait,rect(g.band.width-34,g.band.height/2-8,16,16));adjustments.forEach((b,i)=>put(b,rect(g.adjust[i].x+1,g.adjust[i].y+3,g.adjust[i].width-2,g.adjust[i].height-6)));if(review)review.layout(nr(g.review));answers.forEach((b,i)=>b.layout(nr(g.answers[i])))
  }
 };
 layout();state.ro=new ResizeObserver(()=>{if(root.contains(heading))layout();else state.ro.disconnect()});state.ro.observe(root);cache.set(root,state);
 if(old?.money!==s.money&&old)slide(wallet,0,6);
 if(browse){if(old?.mode!==s.mode||old?.pocket!==s.pocket){const delta=(s.pocket-(old?.pocket??s.pocket)+5)%5;[...scroll.children].forEach((v,i)=>slide(v,delta<=2?18:-18,0,.018*i))}if(old?.mode!==s.mode||old?.pocket!==s.pocket||old?.cursor!==s.cursor)slide(pic,0,6)}
 else if(old?.mode!==s.mode){if(!old||old.mode==='browse')slide(ticket,0,-16);if(s.mode==='receipt')slide(ticket,0,7);review?.paint?.(0);answers.forEach((b,i)=>b.paint?.(i*.028))}
}
