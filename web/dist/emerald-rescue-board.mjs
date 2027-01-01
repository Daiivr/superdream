// Literal StageBoard.settle and StagePlate.point from BattleStagePlate.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
const clamp=(x,a,b)=>Math.min(Math.max(x,a),b),mx=r=>r.x+r.w/2,my=r=>r.y+r.h/2,
 inset=(r,x,y)=>({x:r.x+x,y:r.y+y,w:r.w-2*x,h:r.h-2*y});
function intersection(a,b){const x=Math.max(a.x,b.x),y=Math.max(a.y,b.y),w=Math.min(a.x+a.w,b.x+b.w)-x,h=Math.min(a.y+a.h,b.y+b.h)-y;return w>0&&h>0?{x,y,w,h}:null}
export function settleBoxes(items,area,avoiding=[]){
 if(area.w<=120||area.h<=60)return null;
 const boxes=items.map(i=>{const p=i.crown||{x:mx(area),y:area.y};return{x:p.x-i.w/2,y:p.y-9-i.h,w:i.w,h:i.h}}),live=items.flatMap((i,n)=>i.visible&&i.crown?[n]:[]),field=inset(area,2,0),limit=r=>({...r,x:clamp(r.x,field.x,field.x+field.w-r.w),y:clamp(r.y,field.y,field.y+field.h-r.h-8)});
 for(const i of live)boxes[i]=limit(boxes[i]);
 for(let pass=0;pass<14;pass++){
  for(const a of live)for(const b of live){if(b<=a)continue;const over=intersection(inset(boxes[a],-5,-5),boxes[b]);if(!over)continue;const high=items[a].crown.y<items[b].crown.y?a:b,low=high===a?b:a;
   if(over.h<=over.w*.8){boxes[high].y-=over.h*.5;boxes[low].y+=over.h*.5}else{const west=mx(boxes[a])<mx(boxes[b])?a:b;boxes[west].x-=over.w*.5;boxes[west===a?b:a].x+=over.w*.5}
  }
  for(const a of live){
   for(let b=0;b<items.length;b++){if(b===a||!items[b].body)continue;const body=items[b].body,over=intersection(inset(boxes[a],-3,-3),body);if(!over)continue;const crown=items[a].crown.x,room=boxes[a].w*.5-16,way=mx(boxes[a])<mx(body)?-1:1,x=mx(boxes[a])+way*over.w;boxes[a].x=clamp(x,crown-room,crown+room)-boxes[a].w/2}
   for(const face of items.map(i=>i.face).filter(Boolean).concat(avoiding)){const over=intersection(boxes[a],face);if(!over||over.w<=1||over.h<=1)continue;if(over.h<=over.w)boxes[a].y+=(my(boxes[a])<my(face)?-1:1)*over.h;else boxes[a].x+=(mx(boxes[a])<mx(face)?-1:1)*over.w}
   boxes[a]=limit(boxes[a])
  }
 }
 return boxes;
}
export function brushPoint(w,h,x,reach){const foot=clamp(x,24,w-26),tip=clamp(x,4,w-6),y=h+clamp(reach,3,9);return 'M'+(foot-9)+' '+(h-5)+' Q'+(foot-3)+' '+(h-1)+' '+tip+' '+y+' Q'+(foot+4)+' '+(h-1)+' '+(foot+8)+' '+(h-6)+' Z'}
export class RescueBoard{
 constructor(){this.reset()}
 reset(){this.rests=new Map()}
 settle(items,area,{calm=false,quiet=false,frames=1,avoiding=[],pixelRatio=1}={}){
  const boxes=settleBoxes(items,area,avoiding);if(!boxes)return null;
  const wide=inset(area,-46,-70);
  return items.map((i,n)=>{const box=boxes[n],goal={x:mx(box),y:my(box)},shown=!!(i.visible&&i.crown&&i.crown.x>=wide.x&&i.crown.y>=wide.y&&i.crown.x<=wide.x+wide.w&&i.crown.y<=wide.y+wide.h);let r=this.rests.get(i.key)||{x:goal.x,y:goal.y,alpha:0};
   // Source runs one step per frame; batch elapsed observed frames.
   for(let f=0;f<Math.min(12,Math.max(1,frames));f++){if(r.alpha<.02||quiet){r.x=goal.x;r.y=goal.y}else{const k=calm?.11:.16;r.x+=(goal.x-r.x)*k;r.y+=(goal.y-r.y)*k}const target=shown?1:0;r.alpha+=quiet?target-r.alpha:clamp(target-r.alpha,-.09,.07)}
   this.rests.set(i.key,r);const x=Math.round(r.x*pixelRatio)/pixelRatio,y=Math.round(r.y*pixelRatio)/pixelRatio+.5,tail=i.crown?brushPoint(i.w,i.h,i.crown.x-r.x+i.w/2,i.crown.y-r.y-i.h/2):'';
   return{x,y,alpha:r.alpha,w:i.w,h:i.h,tail};
  });
 }
}
