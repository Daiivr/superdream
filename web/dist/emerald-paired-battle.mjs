// Direct translation of local shared-party paths of PairedBattle.c/.swift.
// Copyright 2026 Anshu Chimala/contributors; PolyForm Noncommercial 1.0.0.
// Four physical battler IDs (0/2 near, 3/1 far). No inferred results.
import{observeLocalBattle}from './emerald-battle-reader.mjs';
const bit=i=>i>=0&&i<4?1<<i:0;
const choose=0x0803be75,orderTurn=0x0803d2e9,beginTurn=0x0803d6f1;
export function pairedFootprint(alive,user,target,kind){switch(kind){case 8:return alive&(user&1?5:10);case 32:return alive&~bit(user);case 16:return bit(user);case 64:return 0;default:return bit(target)}}
export function observePairedBattle(r,digest){
 const f=observeLocalBattle(r,digest,true);if(!f||f.parties.some(p=>p.count<2))return null;
 const p={battle:f,controlled:5,alive:0,sprites:0,entering:0,recalling:0,fainting:0,trainerIntro:false,vacantReturn:false,orders:[],selectedTarget:-1,selectable:0,preview:0,source:-1,move:0,target:-1,aim:0,proposed:0};
 for(let i=0;i<4;i++){
  const b=f.battlers[i],mask=bit(i);p.orders.push({kind:0,move:0,moveSlot:-1,target:-1,switchSlot:-1,aim:0});
  if(b.absent)continue;if(b.mon.hp)p.alive|=mask;
  if(b.command===47)p.entering|=f.flags===0x800d&&b.side?mask:5<<b.side;
  if([4,5].includes(b.command))p.entering|=mask;
  if(b.command===6||b.slot!==b.partyIndex)p.recalling|=mask;if(b.command===10)p.fainting|=mask;
  const sprite=r.byte(0x020241e4+i);if(sprite<64){const a=0x02020630+68*sprite;if((r.byte(a+62)&5)===1&&r.word(a+28)!==0x080a6f99)p.sprites|=mask}
  const announce=f.printerOwner===i&&b.stringID===4;
  if(announce||b.command===15){const move=announce?f.move:b.animation;if(move<1||move>354||f.attacker<0||f.target<0||p.source!==-1||f.menu)return null;Object.assign(p,{source:f.attacker,move,target:f.target})}
 }
 p.vacantReturn=!p.alive&&!p.sprites&&!p.entering&&f.outcome===0&&f.mainFunction===0x0803e019&&f.script===0x082da81c&&!f.battlers[0].mon.hp;
 if(p.source>=0)p.aim=pairedFootprint(p.alive,p.source,p.target,r.byte(0x0831c898+12*p.move+6));
 if([0x0803af81,0x0803b121,0x0803b159,0x0803b181,0x0803b25d,0x0803b1dd].includes(f.mainFunction)){p.trainerIntro=true;p.sprites=0}
 else if([0x0803b315,0x0803b3cd,0x0803b4c9,0x0803b42d].includes(f.mainFunction)){p.trainerIntro=true;p.sprites&=10}
 else if(f.mainFunction===0x0803b629){p.trainerIntro=true;if(f.battlers[0].controller===0x08057459)p.sprites&=10}
 if(f.menu===4&&f.script===0x082dabf4)p.proposed=r.half(0x020244e2);
 if(f.outcome===1&&(f.opponentB||f.mainFunction===0x0803dcd9))p.sprites&=5;
 if(f.menu===4){if(f.owner!==-1&&!(p.controlled&bit(f.owner)))return null}
 else if(f.menu){const i=f.owner;if(!(p.controlled&p.alive&bit(i))||f.mainFunction!==choose)return null;
  if(f.menu!==1){const m=f.battlers[i].mon.moves[f.moveSlot];if(!m)return null;
   if(f.menu===2){if(!f.reorder)p.preview=pairedFootprint(p.alive,i,-1,m.target)}
   else {if(f.menu!==3||![0,2].includes(m.target))return null;p.selectable=p.alive;if(m.target!==2)p.selectable&=~bit(i);if(!(p.selectable&bit(f.cursor)))return null;p.selectedTarget=f.cursor;p.preview=bit(f.cursor)}
  }
 }
 if([choose,orderTurn,beginTurn].includes(f.mainFunction)){
  const work=r.word(0x0202449c);if((work&3)||work<0x02000000||work>0x02040000-0x80-4)return null;
  for(let i=0;i<4;i++){
   if(!(p.alive&bit(i))||r.byte(0x02024332+i)!==5)continue;const o=p.orders[i],b=f.battlers[i];
   switch(r.byte(0x0202421c+i)){
    case 0:{const slot=r.byte(work+0x80+i),move=r.half(0x02024274+2*i),target=r.byte(work+0x0c+i);if(!move||slot>=4||b.mon.moves[slot].id!==move)continue;if(!bit(target))return null;Object.assign(o,{kind:1,move,moveSlot:slot,target,aim:pairedFootprint(p.alive,i,target,b.mon.moves[slot].target)});break}
    case 1:o.kind=2;break;
    case 2:{const slot=r.byte(work+0x5c+i),mon=f.parties[b.side].slots[slot];if(!mon?.hp||f.flags===0x800d&&b.side&&Math.floor(slot/3)!==Math.floor(i/2)||slot===b.slot||p.alive&bit(i^2)&&slot===f.battlers[i^2].slot)return null;Object.assign(o,{kind:3,switchSlot:slot});break}
    case 3:o.kind=4;break;
   }
  }
 }
 return p;
}
const capital=s=>s.toLowerCase().replace(/(^|[ -])\p{L}/gu,m=>m.toUpperCase());
const name=b=>!(b.side)&&b.mon.nickname.trim()&&b.mon.nickname!==b.mon.name?b.mon.nickname:capital(b.mon.name);
export function pairedPage(p){
 if(!p)return null;const f=p.battle,owner=f.owner,cursor=f.cursor,mon=f.battlers[owner],text=f.text.replace(/\n/g,' ').trim();let page={owner,cursor,title:'',detail:'',options:[],canBack:false,canAdvance:false};
 const option=(index,title,detail='',symbol='',type)=>({index,title,detail,symbol,...(type===undefined?{}:{type})});
 switch(f.menu){
 case 1:{page.mode='action';page.title=name(mon);const o=p.orders[0];if(owner===2&&o.kind===1){page.detail=name(f.battlers[0])+' · '+capital(f.battlers[0].mon.moves[o.moveSlot].name);if(o.aim&&!(o.aim&(o.aim-1)))page.detail+=' → '+name(f.battlers[Math.log2(o.aim)])}else if(owner===2&&o.kind===3)page.detail=name(f.battlers[0])+' → '+f.parties[0].slots[o.switchSlot].nickname;page.options=['Fight','Bag','Pokémon','Run'].map((x,i)=>option(i,x,'',['burst.fill','backpack.fill','arrow.triangle.2.circlepath','figure.run'][i]));page.canBack=owner===2&&!!(p.alive&1);break}
 case 2:page.mode='moves';page.title=name(mon);page.detail=f.reorder?'Swap '+capital(mon.mon.moves[f.moveSlot].name)+' with…':'Choose a move';page.options=mon.mon.moves.flatMap((m,i)=>m.id?[option(i,capital(m.name),m.pp+'/'+m.maxPP+' PP','',m.type)]:[]);page.canBack=true;break;
 case 3:page.mode='target';page.title=capital(mon.mon.moves[f.moveSlot].name);page.detail=name(mon)+' → '+name(f.battlers[cursor]);page.options=[3,1,0,2].filter(id=>p.selectable&bit(id)).map(id=>{const ally=!(id&1),position=id===3||id===0?'Left':'Right';return option(id,name(f.battlers[id]),ally?'Ally · '+position:position,ally?'shield.fill':'scope')});page.canBack=true;break;
 case 4:page.mode='prompt';page.title=text;page.options=[option(0,'Yes','','checkmark'),option(1,'No','','xmark')];page.canBack=true;break;
 default:page.mode='message';page.title=text||capital(f.opponent.name)+(f.opponentB?' & '+capital(f.opponentB.name):'');page.canAdvance=f.waiting||f.printing;break;
 }return page;
}
// Exact native PairedBattle.input cursor cycling; caller re-reads after every edge.
export function pairedChoiceKey(page,goal,reorder=false){
 if(!page?.options.some(o=>o.index===goal))return 0;const at=page.cursor;if(at===goal)return reorder?4:1;if(page.mode==='target')return 32;
 if(page.mode==='prompt'||page.mode==='replacement')return at<goal?128:64;
 if(at===1&&goal===2&&!page.options.some(o=>o.index===3))return 32;
 return Math.floor(at/2)!==Math.floor(goal/2)?at<goal?128:64:at<goal?16:32;
}
const grid=[[8.88,16.70],[11.18,13.28],[10.92,16.92],[9.06,13.06]];
export function pairedMarks(spread=0){return grid.map(([x,z],i)=>i%2===0?[10+(x-10)*(1+spread*1.3),z-spread*.3]:[10+(x-10)*(1+spread*.5),z])}
export function pairedHome(i){const h=[(10-grid[i][0])*.46,i%2===0?-1:1],l=Math.hypot(...h);return h.map(v=>v/l)}
// Native PairedLayout: direct screen/deck frame formulas. The browser's
// game surface is both screen and safe rectangle unless a split is supplied.
const rect=(x,y,w,h)=>({x,y,w,h}),midX=r=>r.x+r.w/2,midY=r=>r.y+r.h/2,maxY=r=>r.y+r.h;
export function pairedLayout(w,h,{portrait=false,screen=rect(0,0,w,h),safe=rect(0,0,w,h),deck=null}={}){
 const inside=(a,b,dx,dy)=>rect(Math.max(a.x,b.x)+dx,Math.max(a.y,b.y)+dy,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)-2*dx,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)-2*dy);
 const view=inside(screen,safe,8,5),split=!!deck,controls=inside(deck??safe,safe,split?10:9,split?8:5);
 if(controls.w<260||controls.h<140||view.w<260)return null;
 const wide=controls.w>=510&&controls.h<525,width=Math.min(controls.w,wide?748:510),height=wide?101:Math.min(177,Math.max(140,controls.h*.27)),box=rect(midX(controls)-width/2,maxY(controls)-height,width,height);
 const original=rect(box.x,box.y,44,44),back=rect(box.x+width-44,box.y,44,44),heading=rect(box.x+46,box.y,width-92,44),tray=rect(box.x,box.y+45,width,height-45);
 const bottom=split?maxY(view):Math.min(maxY(view),box.y-4),field=rect(view.x,view.y,view.w,bottom-view.y);if(field.h<150)return null;
 const top=Math.min(62,field.h*.2),stageHeight=field.h-top-4;if(stageHeight<110)return null;const stageWidth=portrait?Math.min(field.w,stageHeight):field.w;
 return {field,stage:rect(midX(field)-stageWidth/2,field.y+top,stageWidth,stageHeight),tray,heading,original,back,wide,split};
}
// A browser game surface may be letterboxed smaller than an iOS view.
// Preserve the source 140×41 brush and its 9pt air / 5pt margins by
// converting the whole health-board coordinate system to logical points.
export function pairedPlateScale(layout){return Math.min(1,layout.field.h/(3*(41+9+5)+41+8))}
export function pairedButton(layout,i,count){const {tray,wide}=layout,rows=wide||count<=2?1:2,cols=Math.ceil(count/rows),w=(tray.w+5)/cols,h=(tray.h+5)/rows,centered=rows===2&&count===3&&i===2;return rect(centered?midX(tray)-(w-5)/2:tray.x+i%cols*w,tray.y+Math.floor(i/cols)*h,w-5,h-5)}
const smooth=(x,a,b)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},norm=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0);
export const pairedScale=b=>b?.length===2&&b.every(v=>v.length===3)?Math.min(1,1.63/Math.max(.1,b[1][0]-b[0][0],b[1][2]-b[0][2]),1.56/Math.max(.1,b[1][1])):1;
// Native PairedBattle.camera calm command branch, including off-axis lens
// and the original short-landscape spread. Entrance and move effects are
// deliberately left to the cartridge until their source clocks are ported.
export function pairedCamera(stage,viewport,pan=[0,0],wide=0,instances=[]){
 const aspect=stage.w/Math.max(1,stage.h),across=smooth(aspect,1.5,2.3),center=[10+pan[0]*.14,.46-.51*across,15+pan[1]*.105],z=norm([-.12+.15*across+pan[0]*.065,.89-.24*across+wide*.11,1]),distance=Math.max(5.75+2.86*across,6.15/Math.max(.2,aspect))+wide*.48,x=norm(cross([0,1,0],z)),y=cross(z,x),eye=center.map((v,i)=>v+z[i]*distance);
 let lens=2.58+1.62*across,extent=0;for(const p of instances)for(const lift of [p.y,p.y+p.scale*1.24]){const v=[p.x-eye[0],lift-eye[1],p.z-eye[2]],depth=dot(z,v);if(depth<-.1)extent=Math.max(extent,Math.abs(dot(y,v))*lens/-depth)}
 if(extent>.94){const excess=extent-.94;lens*=(.94+.05*excess/(.05+excess))/extent}
 const w=Math.max(1,viewport.w),h=Math.max(1,viewport.h),sx=lens*stage.h/w,sy=lens*stage.h/h,ox=(midX(viewport)-midX(stage))*2/w,oy=(midY(stage)-midY(viewport))*2/h;
 // Metal's negative-one reverse depth convention is translated to WebGL
 // clip depth (near .05, far ~50), as for the original rescue camera.
 return{eye,center,axis:z,spread:across,view:[...x,-dot(x,eye),...y,-dot(y,eye),...z,-dot(z,eye),0,0,0,1],projection:[sx,0,ox,0,0,sy,oy,0,0,0,-1.002,-.1001,0,0,-1,0]};
}
export class PairedCommandClock{
 constructor(){this.reset()}
 reset(){this.page=null;this.state=null;this.generation=0;this.request=null;this.release=false;this.pan=[0,0];this.wide=0;this.motion=[];this.frame=-1}
 observe(p){if(!p){this.reset();return null}const f=p.battle,page=pairedPage(p),changed=!this.page||this.page.mode!==page.mode||this.page.owner!==page.owner||JSON.stringify(this.page.options)!==JSON.stringify(page.options)||this.page.canAdvance!==page.canAdvance||f.moveSlot!==this.state?.battle.moveSlot&&page.mode==='target';
 const consecutive=this.frame>=0&&f.frame===this.frame+1;if(changed){this.generation++;this.request=null}
 this.page=page;this.state=p;if(f.frame===this.frame)return this;
 if(!consecutive)this.motion=[];let cue=p.preview|p.aim;if(!cue&&f.owner>=0)cue=bit(f.owner);this.focus=cue;
 const multi=!!(cue&(cue-1)),id=cue&&!multi?Math.log2(cue):f.owner,aim=id>=0&&!multi?grid[id].map((v,j)=>v-[10,15][j]):[0,0];this.pan=this.pan.map((v,i)=>v+(aim[i]-v)*.105);this.wide+=(Number(multi)-this.wide)*.13;
 for(let i=0;i<4;i++){const b=f.battlers[i],key=[b.slot,b.mon.id,b.mon.personality,b.mon.trainerID].join(':'),home=pairedHome(i),old=this.motion[i];let m=old?.key===key?old:{key,facing:Math.atan2(...home),attention:0};let facing=home;if(f.owner===i&&p.selectedTarget>=0&&i!==p.selectedTarget)facing=norm(grid[p.selectedTarget].map((v,j)=>v-grid[i][j]));const delta=Math.atan2(...facing)-m.facing;m.facing+=Math.atan2(Math.sin(delta),Math.cos(delta))*.19;m.attention+=(Number(f.owner===i)-m.attention)*.14;this.motion[i]=m}
 this.frame=f.frame;return this;
 }
 // Only the native command formation is admitted by the first renderer.
 // Original video owns announcements, throws, effects and unported courts.
 get visible(){const p=this.state,f=p?.battle;return !!(f&&[1,2,3].includes(f.menu)&&!f.outcome&&!p.trainerIntro&&p.source<0&&!p.entering&&!p.recalling&&!p.fainting) }
 poses(spread=0){const p=this.state;if(!p)return[];const marks=pairedMarks(spread),f=p.battle;return f.battlers.flatMap((b,i)=>{if(b.absent||!b.mon.hp||(!(p.sprites&bit(i))&&p.selectedTarget!==i))return[];const m=this.motion[i],phase=(f.frame%7200)*Math.PI/45+i*1.9,breath=Math.sin(phase),home=pairedHome(i),shift=.105*m.attention;return[{id:i,mon:b.mon,x:marks[i][0]+home[0]*shift,z:marks[i][1]+home[1]*shift,y:0,yaw:m.facing,scale:1+.009*breath+.025*m.attention,tilt:.018*breath,flash:0,phase}]})}
 select(goal){if(!this.page)return;const valid=goal==='back'?this.page.canBack:goal==='advance'?this.page.canAdvance:this.page.options.some(o=>o.index===goal);if(valid)this.request={goal,generation:this.generation,left:18}}
 input(mask){if(mask){this.request=null;this.release=true;return mask}if(this.release){this.release=false;return 0}if(!this.state?.battle.neutral)return 0;const r=this.request;if(!r||r.generation!==this.generation||r.left--<=0){this.request=null;return 0}const at=this.page.cursor,goal=r.goal,k=goal==='back'?2:goal==='advance'?1:pairedChoiceKey(this.page,goal);if(at===goal||typeof goal==='string'||!k)this.request=null;this.release=true;return k}
}

// Renderer.swift placePair: all four contact slots are physical battler IDs.
// Do not borrow the single-battle/town three-slot contact list.
export function pairedContacts(actors){const contacts=Array.from({length:4},()=>[0,0,0,0]);for(const a of actors){if(!Number.isInteger(a.slot)||a.slot<0||a.slot>3)continue;const radius=Math.max(.01,(a.species===288?.57:.35)*a.scale);contacts[a.slot]=[a.x,a.z,1/(radius*radius),.71/(1+4*Math.max(0,a.lift||0))]}return contacts}
