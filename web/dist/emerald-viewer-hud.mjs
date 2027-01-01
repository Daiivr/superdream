// Native DexViewerHUD and DexPlate layout. PolyForm Noncommercial 1.0.0.
import {paintArea,paintCry,paintSize,loadProjection} from './emerald-viewer-art.mjs';
const el=(t,c='',text)=>{const n=document.createElement(t);if(c)n.className=c;if(text!=null)n.textContent=text;return n};
const button=(name,click)=>{const b=el('button','dex-viewer-button',name);b.type='button';b.onclick=click;return b};
// UIKit DexViewerHUD.arrange/layoutSubviews: CSS pixels are UIKit logical points.
export function viewerLayout(width,height,mode,showSize){
 const W=Math.min(720,width-16),H=height-10;if(W<=0||H<=98)return null;
 const x=(width-W)/2,y=5,w=Math.min(92,W*.23),body={x,y:y+49,w:W,h:H-98},midY=body.y+body.h/2;
 const h=mode==='area'?Math.min(body.w/30,body.h/17)*17:Math.min(240,body.h),pw=mode==='area'?h*30/17:W;
 const plate={x:x+(W-pw)/2,y:midY-h/2,w:pw,h},caption={x,y:plate.y+h+5,w:W,h:44};
 const room=showSize?W-w-6:W,rw=Math.min(198,room);
 return {back:{x,y,w,h:44},other:{x:x+W-w,y,w,h:44},title:{x:x+w+4,y,w:W-2*w-8,h:44},plate,caption,
 compare:{x:x+W-w,y:caption.y,w,h:44},replay:{x:Math.min(x+W/2-rw/2,x+room-rw),y:caption.y,w:rw,h:44}};
}
const frame=(e,r)=>{Object.assign(e.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'})};
const pages=new WeakMap();
export function resetViewerHUD(root){pages.delete(root)}
export function drawViewerHUD(root,s,choose,source,catalog){
 let current=pages.get(root),identity=[s.mode,s.species,s.comparison?.personality].join(':');
 if(!current||current.mode!==s.mode){
  root.replaceChildren();root.className='field-menu-hud dex-viewer-menu';const panel=el('div','dex-viewer-panel'),head=el('div','dex-viewer-header');
  const back=button('‹  INFO',()=>pages.get(root)?.choose({type:'back'})),title=el('h2','dex-viewer-title'),other=button('',()=>pages.get(root)?.choose({type:'other'}));head.append(back,title,other);panel.append(head);
  const body=el('div','dex-viewer-body'),canvas=el('canvas','dex-viewer-plate');canvas.setAttribute('role','img');body.append(canvas);panel.append(body);
  const foot=el('div','dex-viewer-footer'),caption=el('div','dex-viewer-caption'),replay=button('▶  PLAY CRY',()=>pages.get(root)?.choose({type:'replay'})),compare=button('SIZE  ›',()=>pages.get(root)?.choose({type:'size'}));replay.classList.add('dex-cry-play');foot.append(caption,replay,compare);panel.append(foot);root.append(panel);
  current={root,mode:s.mode,identity:null,model:null,requested:false,panel,canvas,body,title,back,other,caption,replay,compare,choose};pages.set(root,current)
 }
 current.choose=choose;current.title.textContent=s.name+'  /  '+s.mode.toUpperCase();
 current.other.textContent=s.mode==='size'?'‹  CRY':s.mode==='cry'?'‹  AREA':'CRY  ›';
 current.back.disabled=current.other.disabled=!s.ready;current.replay.disabled=!s.ready||!s.replay;current.compare.disabled=!s.ready;
 current.caption.hidden=s.mode==='cry';current.replay.hidden=s.mode!=='cry';current.compare.hidden=s.mode!=='cry'||!s.caught;
 if(s.mode==='area')current.caption.textContent=!s.loaded?'':s.cells.length||s.points.length?'HOENN · KNOWN HABITAT':'AREA UNKNOWN';
 if(s.mode==='size')current.caption.textContent=s.loaded?Math.floor(s.comparison.inches/12)+'′'+String(s.comparison.inches%12).padStart(2,'0')+'″   /   TRAINER':'';
 current.canvas.dataset.mode=s.mode;current.canvas.style.opacity=String(1-.65*Math.min(1,s.dim/16));
 const label=s.mode==='area'?s.name+' habitat map, '+(s.loaded?s.cells.length+' highlighted areas, '+s.points.length+' special locations':'loading'):s.mode==='size'?s.name+' height comparison, '+current.caption.textContent:s.name+' cartridge cry waveform';
 current.canvas.setAttribute('aria-label',label);
 if(current.identity!==identity){current.identity=identity;current.model=null;current.requested=false}
 if(s.mode==='size'&&s.loaded&&!current.requested&&source&&catalog){current.requested=true;const ref=current;
  loadProjection(source,catalog,s).then(model=>{if(pages.get(root)===ref&&ref.identity===identity){ref.model=model;if(ref.lastState)render(ref,ref.lastState)}})}
 current.lastState=s;render(current,s)
}
function render(current,s){
 const canvas=current.canvas,layout=viewerLayout(current.root.clientWidth,current.root.clientHeight,s.mode,s.mode==='cry'&&s.caught);if(!layout)return;
 for(const [key,rect] of Object.entries(layout))frame(key==='plate'?canvas:current[key],rect);
 const {w,h}=layout.plate;

 const dpr=Math.min(2,window.devicePixelRatio||1),W=Math.max(1,Math.round(w*dpr)),H=Math.max(1,Math.round(h*dpr));if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const ctx=canvas.getContext('2d');if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);
 if(s.mode==='area')paintArea(ctx,w,h,s,window.matchMedia('(prefers-reduced-motion: reduce)').matches);else if(s.mode==='cry')paintCry(ctx,w,h,s.trace||[]);else paintSize(ctx,w,h,s,current.model)
}
