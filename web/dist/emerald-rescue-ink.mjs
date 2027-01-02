// Superdream BattleInk.swift, MoveSlash.swift, BattleStage.swift BattleSolids,
// Meadow.metal inkPaint (brush kinds 0/1/2). Original source authored geometry;
// copyright 2026 Anshu Chimala/contributors; PolyForm Noncommercial 1.0.0.
import * as T from './vendor/three/three.module.min.js';
import {smooth,clamp} from './emerald-rescue-motion.mjs';
import {rescueRigBeat} from './emerald-torchic-rig.mjs';
import {battleLaneOffset} from './emerald-rescue-camera.mjs';
import {leerOrigin,howlOrigin} from './emerald-rescue-body.mjs';
import {captureTime,captureCenter} from './emerald-capture.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=(x,y,z,w=1)=>[x,y,z,w],up=V(0,1,0),lateral=V(.6,0,.8),
 sin=Math.sin,cos=Math.cos,pi=Math.PI,env=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d)),
 add=(a,b,s=1)=>a.clone().addScaledVector(b,s),sum=(...p)=>p.reduce((a,b)=>a.add(b),V()),
 scaled=(p,s)=>p.clone().multiplyScalar(s),cross=(a,b)=>a.clone().cross(b),norm=p=>p.clone().normalize(),mix=(a,b,t)=>a.clone().lerp(b,t);
export class InkGeometry{
 constructor(){this.vertices=[];this.impact=null;this.fronts=[];this.direction=null;}
 vertex(p,c,brush=[0,0,0,0]){return {p:p.clone(),c,brush}}
 quad(a,b,c,d,first,last){const x=this.vertex(a,first),y=this.vertex(b,first),z=this.vertex(c,last),w=this.vertex(d,last);this.vertices.push(x,y,z,z,w,x)}
 strip(points,widths,color,kind){if(points.length<2)return;const vert=(i,s)=>this.vertex(add(points[i],widths[i],s),color,[i/(points.length-1),s,kind,0]);let lo=vert(0,-1),hi=vert(0,1);for(let i=1;i<points.length;i++){const a=vert(i,-1),b=vert(i,1);this.vertices.push(lo,hi,b,b,a,lo);lo=a;hi=b}}
 illuminate(point,age,impulse,power,tint){this.impact={point:point.clone(),age,impulse:impulse.clone(),power,tint}}
 bend(dir,...fronts){this.direction=dir.clone();this.fronts=fronts}
 spiral(center,axis,progress,radius,pitch,tint,count){if(progress<=0||progress>=1)return;const a=norm(cross(axis,V(0,0,1))),b=cross(axis,a),opacity=sin(pi*progress);for(let strand=0;strand<count;strand++){const points=[],widths=[];for(let j=0;j<=34;j++){const f=j/34,angle=strand*2*pi/count+progress*6.6+f*3.63,radial=sum(scaled(a,cos(angle)),scaled(b,sin(angle))),r=radius*(.68+.32*f),rise=pitch*(progress*1.6+f*.8-1.05);points.push(sum(center,scaled(radial,r),scaled(axis,rise)));widths.push(scaled(add(radial,axis,.76),.098*opacity*sin(pi*f)))}this.strip(points,widths,C(tint[0],tint[1],tint[2],tint[3]*opacity),1)}}
}
export function slashTiming(b){const t=b.performanceAge,h=b.impact,approach=1-smooth(b.age,217,262),loaded=smooth(t,94,171)*approach,extra=10*(1-loaded);return{approach,tick:h-extra*(1-smooth(h,5+extra,33)),strike:smooth(h,0,extra+3),end:5.6,lag:k=>.88*(k+1)}}
function slashRecoil(timing,landing){const t=timing.tick-2,flight=clamp(t/11),arc=4*flight*(1-flight),step=smooth(t,14,29),skid=flight*(2-flight)-step,shock=env(t,0,2,3,9),catchFoot=env(t,9,15,16,24);return{time:t,push:.32*skid,slip:.12*skid,lift:.105*arc+.34*step*(1-step)+.034*catchFoot+(timing.tick<36?.049*landing:0),tilt:-.13*arc+.095*catchFoot,turn:-.24*skid+.09*catchFoot,shock}}
function slashEdge(g,a,b,bow,near,view,tail,head,power){const length=head-tail;if(length<=.001)return;const opacity=power*(1-smooth(tail,.42,1)),dark=V(.39,.055,.019),enamel=V(1,.38,.047),light=V(1,.95,.54),rim=[],widths=[];let last=[a,a,a,a];
 for(let j=0;j<=20;j++){const f=j/20,u=tail+f*length,center=sum(a,scaled(b.clone().sub(a),u),scaled(bow,4*u*(1-u))),tangent=norm(sum(b.clone().sub(a),scaled(bow,4-8*u))),across=norm(cross(near,tangent)),face=across.applyAxisAngle(tangent,(u-.48)*-.86),normal=cross(tangent,face),taper=4*f*(1-f)*(.47+f),w=.039*taper*Math.sqrt(length)*power*(1-.48*smooth(u,.72,1)),crest=add(center,face,.23*w),tip=add(center,face,w),back=add(center,face,-w),front=add(crest,normal,.43*w),rear=add(crest,normal,-.43*w),flash=Math.max(0,1-Math.abs(f-.73+.26*tail)*3)**3,gloss=C(...mix(enamel,light,flash).toArray(),opacity),spine=C(...dark.toArray(),.92*opacity),shine=C(...light.toArray(),opacity);
  if(j>0)for(const s of [-1,1]){const p=s>0?front:rear,prev=s>0?last[1]:last[3],n=scaled(normal,s);if(add(n,face,-.35).dot(view)>0)g.quad(last[0],back,p,prev,spine,gloss);if(add(n,face,.56).dot(view)>0)g.quad(prev,p,tip,last[2],gloss,shine)}
  last=[back,front,tip,rear];rim.push(tip);widths.push(scaled(face,.52*w))
 }g.strip(rim,widths,C(1,.38,.047,.79*opacity),1)
}
function slashChips(g,contact,axis,near,time,timing){for(let i=0;i<6;i++){const k=i,toe=i%3-1,t=time-timing.lag(toe)-.13*k,life=9+5*Math.abs(cos(k*2.73));if(t<=0||t>=life)continue;const u=t/life,scatter=sin(k*2.4),forward=.086*scatter-.019,height=.032+.047*cos(k*2.4),velocity=sum(scaled(axis,forward),scaled(near,.061*sin(k*4.13)),scaled(up,height)),origin=add(contact,add(scaled(axis,.13),up,.066),toe),p=sum(origin,scaled(velocity,t*(1-.36*u)),scaled(up,-.0028*t*t));if(p.y<=.045)continue;const power=smooth(t,0,2)*(1-smooth(u,.42,1))*smooth(p.y,.045,.21),heading=add(scaled(velocity,1-.72*u),up,-.0056*t),span=scaled(heading,1.06*power),roll=k+t*.28,edge=scaled(sum(scaled(up,cos(roll)),scaled(near,sin(roll))),.023*power),ridge=add(p,cross(edge,heading),6),lit=C(1,.94,.54,power),dim=C(1,.19,.024,power);g.quad(add(p,span,-1),add(p,edge,-1),add(p,span),ridge,dim,lit);g.quad(add(p,span,-1),ridge,add(p,span),add(p,edge),lit,dim)}}
function shear(g,start,spacing,axis,near,timing){const t=timing.tick-timing.end;if(t<=0)return;const dir=norm(add(axis,near,.36)),side=norm(add(near,dir,-dir.dot(near))),range=.52,run=9;
 const point=(lane,u)=>sum(start,scaled(dir,range*u*(2-u)),scaled(add(spacing,side,.19*u),lane));
 const furrow=k=>{const a=t-timing.lag(k),progress=clamp(a/run),power=env(a,0,2,3,run+5);return{point:point(k,progress),power:power*.135}};g.bend(dir,furrow(-1),furrow(0),furrow(1));
 for(let i=0;i<6;i++){const k=i,lane=i%3-1,seed=Math.abs(sin(k*5.14)),s=i%2===0?1:-1,phase=(k+.5*seed)/7,age=t-phase*run-timing.lag(lane),u=age/(12+7*Math.abs(cos(k*5.3)));if(u<=0||u>=1)continue;const outward=s*(.038+u*(.17+seed*.33)),distance=u*(.18+.28*seed),altitude=4*u*(1-u)*(.14+.19*Math.abs(sin(k*3.69))),p=sum(point(lane,phase),scaled(dir,distance),scaled(side,outward),scaled(up,altitude)),angle=k*2.4+s*u*5.4,size=.081*smooth(u,0,.14)*(1-smooth(u,.69,1)),stem=scaled(sum(scaled(up,cos(angle)),scaled(side,sin(angle))),size),rim=scaled(dir,size*.26),fold=scaled(sum(scaled(side,cos(angle)),scaled(up,-sin(angle))),size*.18),shade=C(.055,.24,.025),lit=C(.44+.29*cos(angle),.83,.083),base=add(p,stem,-.56);g.quad(add(base,rim,-1),add(p,rim,-1),add(p,stem),add(base,fold),shade,lit);g.quad(add(base,fold),add(p,stem),add(p,rim),add(base,rim),lit,shade)}
}
export function drawScratch(g,b,root,target,view,axis){if(b.missed)return;const timing=slashTiming(b),h=timing.tick,t=b.performanceAge,near=scaled(cross(axis,up),b.side),r=slashRecoil(timing,b.landing),facing=sum(scaled(near,sin(r.turn)),scaled(axis,-cos(r.turn))),offset=sum(scaled(facing,.52*sin(r.tilt)),V(0,r.lift+.52*cos(r.tilt),0)),mark=sum(target,scaled(offset,-1),scaled(axis,-r.push),scaled(near,-r.slip)),contact=sum(mark,scaled(axis,-.49),scaled(near,.41),scaled(up,.75));
 if(r.time>=0&&h<33)g.illuminate(contact,r.time,norm(sum(axis,scaled(up,-1.25),scaled(near,.23))),.54,C(1,.39,.055));
 const press=env(t,69,95,97,121)*(1-smooth(h,0,4));if(press>0)g.bend(scaled(axis,-1),{point:sum(V(root.x,.052,root.z),scaled(near,.12),scaled(axis,-.19)),power:.27*press});
 const exit=sum(mark,scaled(axis,-.06),scaled(near,.46),scaled(up,.044)),spacing=sum(scaled(axis,.16),scaled(near,.096)),ready=smooth(t,150,174)*timing.approach,open=ready+(1-ready)*smooth(h,0,3);
 if(open>0&&h<18){const lock=smooth(h,0,3),extend=smooth(t,144,174)*(1-smooth(t,167,212)),foot=sum(scaled(axis,.22+.16*extend),scaled(up,.18+.18*extend)),mount=sum(root,foot,scaled(near,.14-.067*b.side));for(let i=-1;i<=1;i++){const tick=h-timing.lag(i),lane=scaled(sum(scaled(axis,.145),scaled(up,.079),scaled(near,-.052)),i),heel=sum(contact,scaled(axis,-.19),scaled(up,.34),scaled(near,-.04)),a=add(mix(mount,heel,lock),lane,.35+.58*lock),end=add(exit,spacing,i),bow=sum(scaled(axis,b.side>0?.12:.17),scaled(up,.075),scaled(near,.16+i*.041)),tip=.12*ready+(1-.12*ready)*smooth(tick,0,timing.end);slashEdge(g,a,end,bow,near,view,smooth(tick,4.5,14),tip,open)}}
 if(r.time>=0&&h<36){slashChips(g,contact,axis,near,r.time,timing);shear(g,exit,spacing,axis,near,timing)}
}
export function burst(g,center,axis,view,age,power){
 const side=norm(cross(axis,up)),top=cross(side,axis);
 if(age<15){const u=age/15;for(let i=0;i<3;i++){const phase=i*2.094+.23,curve=[],widths=[];for(let j=0;j<=24;j++){const f=j/24,angle=phase+f*(1.64-.62*u)+.32*u,normal=sum(scaled(top,cos(angle)),scaled(side,sin(angle))),radius=(.265+.62*u*(2-u)+.045*sin(3*angle))*power,bend=.16*cos(f*pi)+.36*u-.11;curve.push(sum(center,scaled(normal,radius),scaled(axis,bend)));widths.push(scaled(add(normal,axis,.54),sin(f*pi)*.088*(1-u)))}g.strip(curve,widths,C(1,.78,.35,1.14*(1-u)**2),1)}}
 for(let i=0;i<29;i++){const f=i,angle=f*2.39996,life=11+i*13%22,time=age+2-(i%5)*.81;if(time<0||time>=life)continue;const speed=(.061+.094*Math.abs(sin(7.72*f)))*power,velocity=scaled(sum(scaled(top,cos(angle)),scaled(side,sin(angle)),scaled(axis,.12+1.09*cos(f*3.43))),speed),position=t=>sum(center,scaled(velocity,.75+12*(1-Math.exp(-t/12))),scaled(up,-.00144*t*t)),head=position(time);if(head.y<=.015)continue;const tail=position(Math.max(-.65,time-2.6)),normal=cross(head.clone().sub(tail),view);if(normal.lengthSq()<=.000001)continue;const u=time/life,w=scaled(norm(normal),(.017+.021*Math.abs(cos(11*f)))*(1-u*.75)),color=C(1,.27+.39*Math.abs(cos(f)),.085,1-smooth(u,.42,1));g.strip([tail,add(head,head.clone().sub(tail),.13)],[w,w],color,2)}
 const ground=V(center.x,.04,center.z);
 for(let i=0;i<17;i++){const f=i,angle=f*2.39996,t=age-3-i%4;if(t<=0)continue;const outward=V(cos(angle),0,sin(angle)),y=t*(.028+.039*Math.abs(sin(f*5.19))-.00225*t);if(y<0)continue;const p=sum(ground,scaled(outward,.26+.03*t),scaled(up,y)),spin=t*.24+f,long=scaled(sum(scaled(outward,cos(spin)),scaled(up,sin(spin))),.054),wide=scaled(cross(outward,up),.017),fold=scaled(norm(cross(long,wide)),.012),a=C(.15,.29,.025),b=C(.75,.91,.13);g.quad(add(p,long,-1),add(p,wide),add(p,long),add(p,fold),a,b);g.quad(add(p,long,-1),add(p,fold),add(p,long),add(p,wide,-1),b,a)}
}
// The actual authored BattleInk uses root and victim before the stage
// stretches the lane. Reproduce its triangle-component rigid placement.
export function placeInk(g,stage){
 if(!stage)return g;const vs=g.vertices,parent=vs.map((_,i)=>i),ids=new Map(),find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i},lane=p=>.8*(p.x-10)-.6*(p.z-15),off=s=>battleLaneOffset(s,stage),place=(p,d)=>V(p.x+.8*d,p.y,p.z-.6*d);
 for(let i=0;i<vs.length;i++){const p=vs[i].p,key=p.toArray().map(Math.fround).join(',');if(ids.has(key))parent[i]=find(ids.get(key));else ids.set(key,i);if(i%3===2){const a=find(i-2),b=find(i-1),c=find(i),r=Math.min(a,b,c);parent[a]=parent[b]=parent[c]=r}}
 const spans=new Map();for(let i=0;i<vs.length;i++){const r=find(i),s=lane(vs[i].p),span=spans.get(r)||[s,s];span[0]=Math.min(span[0],s);span[1]=Math.max(span[1],s);spans.set(r,span)}
 // Quad/strip vertices can reuse the same object. Create placed vertex
 // copies; mutating shared positions twice would stretch the mesh.
 g.vertices=vs.map((v,i)=>{const [lo,hi]=spans.get(find(i)),loose=smooth(hi-lo,.75,1.35),d=v.brush[3]<-50?off(-100-v.brush[3]):off((lo+hi)*.5)*(1-loose)+off(lane(v.p))*loose;return{...v,p:place(v.p,d)}});
 if(g.impact)g.impact={...g.impact,point:place(g.impact.point,off(lane(g.impact.point)))};g.fronts=g.fronts.map(f=>({...f,point:place(f.point,off(lane(f.point)))}));return g;
}
const world=(p,v=V())=>v.clone().multiplyScalar(p.scale??1).applyEuler(new T.Euler(p.tilt||0,p.yaw||0,0,'YXZ')).add(V(p.x,(p.y||0)+.012,p.z));
function sweep(g,path,view,age){if(path.length<3)return;const curve=[],widths=[];for(let i=1;i<path.length;i++){const a=path[i-1].point,b=path[i].point,m=scaled(b.clone().sub(path[Math.max(0,i-2)].point),.5),n=scaled(path[Math.min(path.length-1,i+1)].point.clone().sub(a),.5);for(let j=0;j<6;j++){const u=j/6,v=1-u;curve.push(sum(mix(a,b,u*u*(3-2*u)),scaled(m,v*v*u),scaled(n,-u*u*v)))}}curve.push(path.at(-1).point);let normal=V(0,1,0);for(let i=0;i<curve.length;i++){const tangent=curve[Math.min(i+1,curve.length-1)].clone().sub(curve[Math.max(0,i-1)]),side=cross(tangent,view);if(side.lengthSq()>.000001){const next=norm(side);normal=next.dot(normal)<0?scaled(next,-1):next}widths.push(scaled(normal,.145*sin(i/(curve.length-1)*pi)))}g.strip(curve,widths,C(.25,1,.51,1.02*(1-smooth(age,-1,8))),1)}
export class RescueInkMotion{
 constructor(){this.reset()}
 reset(){this.path=[];this.contact=null;this.key=null}
 recall(departure,starter,balls){
  this.reset();const g=new InkGeometry(),t=departure;
  for(let i=0;i<3;i++){const p=balls[i];if(!p)continue;const center=V(p.x,p.y,p.z),u=smooth(t,1,35);
   if(u>0&&u<1){const start=V(p.x,.62,i===starter?15.32:14.70),dir=norm(start.clone().sub(center)),point=mix(start,center,u);g.spiral(point,dir,u,.50*(1-u)+.11,.42,C(1,.14,.22,1.18),2);const width=V(.128*sin(pi*u),0,0);g.strip([point,mix(point,center,.46),center],[V(),width,scaled(width,.19)],C(1,.12,.21,1),1)}
   if(i===starter){const strength=sin(pi*smooth(t,25,98));if(strength>0)for(let j=0;j<11;j++){const time=(t+j*3.6)*.094,dir=V(cos(time),sin(time),sin(j*4)),p=add(center,dir,strength*(.19+.17*Math.abs(cos(j)))),w=V(0,.014*strength,0);g.strip([add(p,dir,-.08),add(p,dir,.02)],[w,w],C(1,.58,.18,strength),2)}}
  }return g
 }
 summon(t,tick,ball,eye,stage,opponent=false){
  const key=opponent?'foe-summon':'summon';if(this.key!==key){this.reset();this.key=key}const g=new InkGeometry(),origin=opponent?V(11.04,.73,14.22):V(8.96,.73,15.78),view=norm(eye.clone().sub(origin)),right=norm(cross(up,view)),vertical=cross(view,right);
  if(t>=(opponent?21:31)&&ball){if(this.path.at(-1)?.tick!==tick)this.path.push({tick,point:V(ball.x,ball.y,ball.z)});this.path=this.path.filter(v=>tick>=v.tick&&tick-v.tick<=7);const curve=this.path.map(v=>v.point),width=curve.map((_,i)=>scaled(vertical,.042*i/curve.length));g.strip(curve,width,C(.38,.82,1,.78),1)}
  if(t<=50)return placeInk(g,stage);
  const age=t-50,glow=smooth(age,0,4)*(1-smooth(age,5,16)),lift=smooth(age,0,28);
  g.spiral(origin,up,lift,.16+.77*lift,.91,C(.12,.73,1,1.18),3);
  if(age>=3)g.illuminate(origin,age-3,V(0,-1,0),.8,C(.19,.79,1,1));
  for(let i=0;i<24;i++){const angle=i*2.39996,axis=sum(scaled(vertical,sin(angle)),scaled(right,cos(angle))),side=cross(axis,view),span=.43+.57*Math.abs(sin(i*6.78)),v=add(origin,view,.08);
   if(glow>0)g.strip([v,add(v,axis,.1),add(v,axis,glow*span)],[scaled(side,.084),scaled(side,.05),V()],C(.26,.88,1,glow),1);
   const u=smooth(age,2+i*.24,22+i*.35),spark=sum(v,scaled(axis,u*span*1.56),scaled(vertical,.35*u*u),scaled(view,.3*cos(i))),radius=sin(pi*u)*.044;
   for(const dir of [vertical,right]){const w=scaled(cross(view,dir),radius*.22);g.strip([add(spark,dir,-radius*2),spark,add(spark,dir,radius*2)],[V(),w,V()],C(.65,1,1,1),1)}
  }return placeInk(g,stage)
 }
 draw(raw,actor,victim,eye,{tick,body,palette,species,stage}={}){
  const g=new InkGeometry(),b=rescueRigBeat(raw);if(!b||!actor||!victim||b.missed){this.reset();return g}
  const key=[b.side,b.move].join('/');if(key!==this.key){this.reset();this.key=key}
  const {age:t,impact:h}=b,axis=scaled(V(.8,0,-.6),b.side),root=world(actor),target=world(victim,V(0,.52,0)),view=norm(eye.clone().sub(target)),right=norm(cross(up,view)),vertical=cross(view,right);
  if(b.move==='scratch'){this.path=[];this.contact=null;drawScratch(g,b,root,target,view,axis);return placeInk(g,stage)}
  if(b.status){
   this.path=[];this.contact=null;
   if(b.move==='leer'){
    const point=species===277?V(-.192,1.09,.28).applyMatrix4(palette?.[2]||new T.Matrix4()):body?leerOrigin(body,palette,b.side>0):V(0,.52,.39),iris=add(world(actor,point),view,.085),shine=env(t,33,65,108,147),focus=sum(target,scaled(up,.11),scaled(axis,-.39),scaled(view,.12)),travel=smooth(t,85,131),head=mix(iris,focus,travel),flash=env(t,85,106,130,161);
    g.bend(axis,{point:head,power:flash*.65});if(flash>0){const tail=mix(iris,focus,smooth(t,108,150));g.strip([tail,mix(tail,head,.5),head],[V(),scaled(vertical,.047),V()],C(1,.17,.035,flash),1)}
    const glint=(p,size,power)=>{if(power<=0)return;for(const [dir,extent] of [[right,.53],[vertical,.18]]){const width=scaled(cross(dir,view),.044*size),span=scaled(dir,extent*size*power);g.strip([add(p,span,-1),p,add(p,span)],[V(),width,V()],C(1,.24,.02,power*1.25),1)}const edge=scaled(right,.19*size),haze=scaled(vertical,.16*size);g.strip([add(p,edge,-1),p,add(p,edge)],[V(),haze,V()],C(1,.075,.01,power*.55),1)};glint(iris,1,shine);glint(head,.56,flash)
   }else if(b.move==='stringShot'){
    // MoveTrail.swift: the three original silk strands, drape, binding
    // coils and release glints. The real cartridge owns the status change.
    const side=cross(up,axis),from=sum(root,scaled(axis,.36),scaled(up,.44)),tension=b.pressure;
    const thread=(path,power,width)=>{if(power<=0||path.length<=2)return;const shade=C(.36,.68,.80,.81*power),silk=C(.96,.99,1,.92*power),last=path.length-1,ribbon=[];let normal=up.clone();for(let i=0;i<=last;i++){const tangent=path[Math.min(i+1,last)].clone().sub(path[Math.max(0,i-1)]),section=cross(tangent,view);if(section.lengthSq()>.000001){const next=norm(section);normal=next.dot(normal)<0?scaled(next,-1):next}ribbon.push(scaled(normal,width));if(i>0)g.quad(add(path[i-1],ribbon[i-1],-1),add(path[i-1],ribbon[i-1]),add(path[i],ribbon[i]),add(path[i],ribbon[i],-1),shade,silk)}g.strip(path,ribbon.map(v=>scaled(v,1.66)),C(.39,.89,1,.47*power),1)};
    g.bend(axis,{point:target,power:.39*tension});
    for(let i=0;i<3;i++){const fire=42+i*31,fly=smooth(t,fire,fire+60),spool=smooth(t,fire+60,fire+142),cut=smooth(t,207+10*i,259+10*i),dissolve=smooth(t,270+13*i,328+13*i);if(fly<=0||dissolve>=1)continue;const anchor=sum(target,scaled(axis,-.45),scaled(up,.21*(i-1))),lineWeight=smooth(t,fire,fire+12)*(1-cut);
     if(lineWeight>0){const arc=[];for(let j=0;j<=30;j++){const f=j/30,u=fly*(f+(1-f)*cut),slack=4*u*(1-u)*(1-tension*.74),angle=u*10+i*2.09-.097*t,bow=sum(scaled(side,.26*cos(angle)),scaled(up,.23+.14*sin(angle)));arc.push(add(mix(from,anchor,u),bow,slack))}thread(arc,lineWeight,.014)}
     if(spool>0){const coil=[];for(let j=0;j<=48;j++){const u=spool*j/48,a=u*10+i*.64*u,normal=sum(scaled(side,sin(a)),scaled(axis,-cos(a))),height=.21*(i-1)+.18*sin(a*.61+i*pi),tight=.45+.13*sin(u*pi)-.12*tension*u,stretch=.28*dissolve;coil.push(sum(target,scaled(normal,tight+stretch),scaled(up,height-stretch)))}thread(coil,(1-dissolve)*smooth(spool,0,.15),.023)}
    }
    for(let i=0;i<18;i++){const u=clamp((t-262-2.4*i)/45);if(u<=0||u>=1)continue;const dir=V(cos(i*2.4),0,sin(i*2.4)),pos=sum(target,scaled(dir,.38+u*.68),scaled(up,.18*sin(i)+u*(.84-1.23*u))),w=scaled(up,.037*sin(pi*u));g.strip([add(pos,dir,-.24),pos],[w,w],C(.64,.95,1,1-u),2)}
   }else if(b.move==='howl'){
    // MoveGuard.swift: three rising overtones anchored at the measured
    // mouth, then the brief ground crest; no impact on the other Pokémon.
    if(t>60&&t<201&&body){
     const mouth=world(actor,howlOrigin(body,palette)),side=cross(up,axis),unit=Math.min(1.21,Math.max(.77,mouth.distanceTo(root))),reach=Math.min(1.74,Math.max(0,body.top.y-(mouth.y-root.y)-.38)),swell=env(t,60,87,137,176),dir=norm(add(up,axis,.48)),back=cross(side,dir),first=g.vertices.length;
     for(let i=0;i<3;i++){const age=t-60-29*i;if(age<=0||age>=77)continue;const phase=age/77,strength=i===1?1:.76,light=strength*smooth(age,0,14)*(1-smooth(age,36,77)),lift=reach*smooth(phase,0,.59),center=add(mouth,dir,unit*(.053+.91*phase)+lift),span=unit*(.08+.81*Math.pow(phase,.76))+.24*lift,spread=.42*sin(pi*phase);
      for(const flank of [-1,1]){const points=[],widths=[],wake=[];for(let j=0;j<=16;j++){const u=j/16,a=.06+2.84*u,arc=sum(scaled(side,flank*sin(a)),scaled(back,-cos(a))),upward=scaled(dir,span*(.13*u+spread*sin(pi*u))),edge=scaled(add(arc,dir,-1),unit*sin(pi*u));points.push(sum(center,scaled(arc,span),upward));widths.push(scaled(edge,.037));wake.push(scaled(edge,.115))}g.strip(points,wake,C(1,.38,.061,.45*light),0);g.strip(points,widths,C(1,.73,.32,light),1)}
     }
     if(.67*swell>.005){const horizontal=cross(up,view),r=scaled(horizontal,unit*.33/Math.max(.001,horizontal.length())),v=cross(view,r),at=(x,y)=>g.vertex(sum(mouth,scaled(r,x),scaled(v,y)),C(1,.44,.11,.67*swell),[x,y,17,1]),a=at(-1,-1),q=at(1,-1),c=at(1,1),d=at(-1,1);g.vertices.push(a,q,c,c,d,a)}
     // Original rigid plate anchor: the waves follow their caster.
     const mark=-100-(.8*(mouth.x-10)-.6*(mouth.z-15));for(let i=first;i<g.vertices.length;i++)g.vertices[i].brush[3]=mark;
     const travel=smooth(t,78,185),weight=env(t,78,106,121,201),foot=V(root.x,.063,root.z),crest=add(foot,axis,unit*(.12+.91*travel));g.bend(axis,{point:crest,power:.37*weight});
     if(weight>0)for(const sign of [-1,1]){const path=[],edge=[];for(let j=0;j<=14;j++){const u=j/14,angle=1.68*u,outward=sum(scaled(side,sign*sin(angle)),scaled(axis,cos(angle))),offset=scaled(outward,unit*(.58+.91*travel-.21*u));path.push(sum(foot,offset,scaled(up,.14*u*travel)));edge.push(scaled(add(outward,up,-1),.058*sin(pi*u)))}g.strip(path,edge,C(1,.77,.43,.53*weight),1)}
    }
   }else if(b.move==='growl'){
    const mouth=sum(root,scaled(up,.54),scaled(axis,b.side<0?.72:.39)),crest=i=>clamp((t-59-i*24)/88),release=.36;let jawLift=0;
    if(body&&crest(0)>0&&crest(2)<release){const jaw=world(actor,howlOrigin(body,palette));jawLift=clamp(jaw.y-mouth.y,-.32,.65)}
    const fronts=[];for(let i=0;i<3;i++){const u=crest(i),center=sum(mouth,scaled(axis,3.1*u),scaled(up,jawLift*(1-smooth(u,0,release)))),strength=sin(pi*u)*(1-i*.13),radius=.14+1.04*u;fronts.push({point:center,power:strength});if(u<=0||u>=1)continue;
     for(let section=0;section<3;section++){const points=[],widths=[];for(let j=0;j<=32;j++){const f=j/32,angle=(f+section)*2.0944+u*.67+i*.52,out=sum(scaled(up,cos(angle)),scaled(lateral,sin(angle))),flutter=sin(angle*5-t*.105)*.032;points.push(sum(center,scaled(out,radius+flutter),scaled(axis,-flutter*2)));widths.push(scaled(add(out,axis,-1.17),.15*sin(pi*f)))}g.strip(points,widths,C(.21,.68,1,strength*1.25),1)}
     for(let j=0;j<15;j++){const f=j,angle=f*2.39996+i,out=sum(scaled(up,cos(angle)),scaled(lateral,sin(angle))),tip=add(center,out,radius*(.75+.25*sin(f*4))),w=scaled(out,.027);g.strip([add(tip,axis,-(.18+.22*Math.abs(cos(f)))),tip],[w,w],C(.52,.86,1,strength),2)}
    }g.bend(axis,...fronts);for(let i=0;i<32;i++){const seed=i,distance=1.13+1.49*Math.abs(sin(seed*13)),time=(t-59-distance*(88/3.1))/64;if(time<=0||time>=1)continue;const lane=cos(seed*3.82),lift=4*time*(1-time),trail=sum(scaled(axis,distance+time*.74),scaled(lateral,lane*(.49+time*.43))),pos=sum(V(mouth.x,.09,mouth.z),trail,scaled(up,lift*(.36+.24*sin(seed)))),angle=seed+time*11,blade=scaled(sum(scaled(right,cos(angle)),scaled(vertical,sin(angle))),.083*lift),w=scaled(cross(view,blade),.33);g.quad(add(pos,blade,-1),add(pos,w),add(pos,blade),add(pos,w,-1),C(.12,.33,.025),C(.84,.98,.19))}
   }return placeInk(g,stage)
  }
  const pound=b.move==='pound',palm=pound&&species===277&&palette?.[7]?world(actor,V(-.61,.70,.23).applyMatrix4(palette[7])):null,poundMark=sum(target,scaled(axis,-.58),scaled(up,.14));
  if(pound&&t>148&&h<11&&b.resolve<.75){const high=sum(root,scaled(up,.96*(actor.scale??1)),scaled(axis,.46*(actor.scale??1))),hand=palm||mix(high,this.contact||poundMark,smooth(b.contact??0,0,4));if(this.path.at(-1)?.tick!==tick)this.path.push({tick,point:hand});this.path=this.path.filter(v=>tick-v.tick<=6);sweep(g,this.path,view,h)}else this.path=[];
  if(h<0)this.contact=null;const start=add(V(10,.03,15),axis,-1.44),launch=t-(b.side>0?107:91)+(b.contact??0);
  if(launch>0&&launch<44)for(let i=0;i<21;i++){const f=i,age=launch/60,side=sin(f*42.73),pos=sum(start,scaled(axis,-age*(.4+Math.abs(side))),scaled(lateral,side*(age+.08)),scaled(up,age*(1.6+cos(f*3.1))-4*age*age)),width=(1-smooth(launch,12,44))*.033,edge=scaled(sum(scaled(right,cos(age*13+f)),scaled(vertical,sin(age*13+f))),width),tip=scaled(cross(view,edge),1.9);g.quad(add(pos,edge,-1),add(pos,tip),add(pos,edge),add(pos,tip,-1),C(.12,.27,.025),C(.85,.96,.14))}
  if(h<0)return placeInk(g,stage);
  if(!this.contact){if(pound&&palm){const muzzle=sum(target,scaled(axis,-.71),scaled(up,.14));this.contact=sum(mix(palm,muzzle,.5),scaled(up,.075),scaled(axis,-.05))}else this.contact=pound?poundMark:add(target,axis,-(b.side>0?.53:.30))}
  const center=this.contact;if(b.knockout&&h>38){for(let i=0;i<42;i++){const f=i,a=smooth(h,39+f*.4,69+f*.42),p=sum(target,scaled(sum(scaled(right,sin(f*19)),scaled(view,cos(f*19))),.18+a*.38),scaled(up,a*.78+.31*sin(f*11))),size=.034*sin(a*pi);g.quad(add(p,right,-size),add(p,vertical,size*2),add(p,right,size),add(p,vertical,-size*2),C(1,.96,.67),C(.32,.83,1))}}
  if(h>=39)return placeInk(g,stage);const power=pound?1.24:.86;
  if(pound){const u=smooth(h,0,23),dir=norm(add(axis,up,-.29)),front=add(center,dir,1.57*u),strength=sin(pi*u);g.bend(dir,{point:front,power:strength});g.spiral(front,dir,u,.25+u*1.13,.49,C(1,.49,.09,1.36),3);
   for(let i=0;i<15;i++){const seed=i,angle=seed*2.4,radial=sum(scaled(lateral,cos(angle)),scaled(up,sin(angle))),a=smooth(h,seed*.24,16+seed*.54),tip=sum(center,scaled(radial,.27+.68*a),scaled(dir,a*(1.42+.6*sin(seed)))),w=scaled(radial,.054*sin(pi*a));g.strip([add(tip,dir,-.64),tip],[w,w],C(1,.65,.14,1-a),2)}const floor=smooth(h,4,30);g.spiral(V(front.x,.18,front.z),up,floor,.23+1.26*floor,.11,C(1,.83,.32,.54),2)}
  const direction=norm(add(axis,up,-(pound?.64:.08)));g.illuminate(center,h,direction,power,pound?C(1,.38,.045):C(1,.61,.16));burst(g,center,direction,view,h,power);return placeInk(g,stage)
 }
}
// BattleInk.displace: four history samples per fighter, in rendered tile space.
export class RescueTurf{
 constructor(){this.reset()}
 reset(){this.traces=new Map()}
 update(tick,actors){const tracks=[];for(const a of actors){if(!a.pose){tracks.push(...Array.from({length:4},()=>[0,0,0,0]));continue}const p=a.pose,history=(this.traces.get(a.id)||[]).filter(v=>tick>=v.tick&&tick-v.tick<=20);
  if(history.at(-1)?.tick!==tick)history.push({tick,x:p.x,z:p.z,y:p.y||0});this.traces.set(a.id,history);
  for(let i=0;i<4;i++){const offset=i*5,sample=history.findLast(h=>tick-h.tick>=offset);if(!sample){tracks.push([0,0,0,0]);continue}const prior=history.findLast(h=>h.tick<sample.tick)||sample,drop=Math.max(0,prior.y-sample.y),strength=(1-smooth(sample.y,.01,.24))*(1-offset/21),size=a.id===288?.44:.29,spread=size+Math.min(.38,drop*3+Math.hypot(sample.x-prior.x,sample.z-prior.z)*.85);tracks.push([sample.x,sample.z,strength,spread])}}
  return tracks
 }
}
const vert=`attribute vec4 pigment,brush;varying vec4 inkColor,inkBrush;void main(){inkColor=pigment;inkBrush=brush;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const frag=`varying vec4 inkColor,inkBrush;out vec4 fragColor;float ashNoise(vec2 xy){vec2 uv=floor(xy);vec4 x=uv.x+vec4(0,1,0,1),y=uv.y+vec4(0,0,1,1),salt=fract(x*.03773+y*.1171);salt=fract((salt*17.334+2.121)*salt*(salt+17.61));vec2 f=fract(xy);f=f*f*(3.-2.*f);vec2 row=mix(salt.xz,salt.yw,f.x);vec2 w=fwidth(xy);return mix(mix(row.x,row.y,f.y),.5,smoothstep(.3,.9,max(w.x,w.y)));}void main(){vec4 c=inkColor,b=inkBrush;if(b.z<.5){fragColor=vec4(c.rgb*c.a,c.a);return;}float u=b.x,v=b.y;vec3 hue=c.rgb,emission;if(b.z==12.){vec2 p=b.xy;float r=dot(p,p),shell=1.-smoothstep(.72,1.,r),edge=smoothstep(.27,.83,r);vec2 glint=p-vec2(-.36,.43);float shine=exp2(-36.*dot(glint,glint)),arc=smoothstep(.22,.62,-p.y)*edge,alpha=c.a*shell*clamp(.047+.56*edge+shine+.28*arc,0.,1.);fragColor=vec4(mix(hue,vec3(1),shine)*alpha,alpha);return;}if(b.z==15.){float mote=c.a*exp2(-5.*dot(b.xy,b.xy));fragColor=vec4(hue*mote,.35*mote);return;}if(b.z==11.){vec2 p=b.xy;float rolling=ashNoise(1.7*p+b.w)+.38*ashNoise(4.7*p-b.w),density=(1.-smoothstep(.04,1.,dot(p,p)+.43*(rolling-.68)))*c.a,rim=.91+.16*rolling+.14*p.y;fragColor=vec4(hue*rim*density,density);return;}if(b.z==17.){vec2 p=b.xy;float r=dot(p,p),rim=1.-smoothstep(.5,1.,r),cross_=b.w>0.?0.:exp2(-90.*abs(p.y))*exp2(-4.*abs(p.x))+exp2(-90.*abs(p.x))*exp2(-6.*abs(p.y));emission=(vec3(1.,.98,.9)*exp2(-60.*r)+hue*(.75*exp2(-9.*r)+cross_))*rim;}else if(b.z<1.5){float d=v-.23,edge=exp2(-d*d*88.),bed=exp2(-v*v*4.),end=smoothstep(0.,.28,u)*(1.-smoothstep(.88,1.,u));emission=(vec3(.91,1.,.94)*edge*.86+hue*bed*.48)*end;}else{vec2 dist=vec2((u-.79)*5.,v);float core=exp2(-dot(dist,dist)*6.),streak=exp2(-v*v*24.)*smoothstep(0.,.71,u)*(1.-smoothstep(.77,1.,u)),halo=exp2(-dot(dist,dist)*1.35);emission=vec3(1.,1.,.83)*core+hue*(streak*1.62+halo*.82);}fragColor=vec4(emission*c.a,0.);}`;
export class RescueInkRenderer{
 constructor(){this.geometry=new T.BufferGeometry();this.material=new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation});this.mesh=new T.Mesh(this.geometry,this.material);this.mesh.frustumCulled=false;this.mesh.renderOrder=20;this.mesh.userData.nativeShadow=this.material;this.mesh.userData.noCast=true;this.mesh.visible=false;this.depthMaterial=new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:vert,fragmentShader:frag.replace('fragColor=vec4(c.rgb*c.a,c.a);return;','if(max(c.a,max(max(c.r,c.g),c.b)*c.a)<.12)discard;fragColor=vec4(0.);return;').replace('fragColor=vec4(emission*c.a,0.);','vec3 lit=emission*c.a;if(max(max(lit.r,lit.g),lit.b)<.12)discard;fragColor=vec4(0.);'),transparent:true,depthWrite:true,depthTest:true,colorWrite:false,side:T.DoubleSide});this.depthMesh=new T.Mesh(this.geometry,this.depthMaterial);this.depthMesh.frustumCulled=false;this.depthMesh.renderOrder=21;this.depthMesh.visible=false;this.depthMesh.userData.nativeShadow=this.depthMaterial;this.depthMesh.userData.noCast=true;this.capacity=0}
 update(g){const n=g.vertices.length;this.mesh.visible=this.depthMesh.visible=n>0;if(!n)return;if(n>this.capacity){this.capacity=2**Math.ceil(Math.log2(n));for(const [key,size] of [['position',3],['pigment',4],['brush',4]])this.geometry.setAttribute(key,new T.BufferAttribute(new Float32Array(this.capacity*size),size).setUsage(T.DynamicDrawUsage))}
 const p=this.geometry.attributes.position,c=this.geometry.attributes.pigment,b=this.geometry.attributes.brush;for(let i=0;i<n;i++){const v=g.vertices[i];p.setXYZ(i,v.p.x,v.p.y,v.p.z);c.setXYZW(i,...v.c);b.setXYZW(i,...v.brush)}for(const a of [p,c,b])a.needsUpdate=true;this.geometry.setDrawRange(0,n)}
 dispose(){this.geometry.dispose();this.material.dispose();this.depthMaterial.dispose()}
}


// Capture.swift BattleInk.paint, dry meadow branch. All trails are analytic
// and use the same authored ball path; no rendering-rate dependent particles.
export function captureInk(state,cast,height,eye,stage){
 const g=new InkGeometry();if(!cast?.ball||state.returning)return g;
 const p=cast.ball,{t,breakAge,lockAge,pull}=captureTime(state),point=V(p.x,p.y+.012,p.z),view=norm(eye.clone().sub(point)),right=norm(cross(up,view)),vertical=cross(view,right),face=V(sin(p.yaw)*cos(p.tilt),-sin(p.tilt),cos(p.yaw)*cos(p.tilt)),stud=add(point,face,.139*p.scale),amber=C(1,.50,.07),red=C(1,.065,.085),ice=C(.16,.78,1),forward=V(.8,0,-.6),mark=V(11.04,0,14.22),base=V(10.91,.115*1.13+.003-.012,14.46),launch=cast.hand?2:3,flight=age=>V(...captureCenter(age,height,cast.hand));
 const glint=(p,x,y,size,tint)=>{if(size<=.0001)return;const a=scaled(x,size),b=scaled(y,size);g.strip([add(p,a,-1),p,add(p,a)],[V(),scaled(b,.18),V()],tint,1);g.strip([add(p,b,-1),p,add(p,b)],[V(),scaled(a,.13),V()],tint,1);g.strip([add(p,a,-1),p,add(p,a)],[V(),scaled(b,.66),V()],C(tint[0],tint[1],tint[2],.36),1)};
 if(t>launch&&t<46){const fade=1-smooth(t,38,46);for(let strand=0;strand<=1;strand++){const path=[],widths=[];for(let j=0;j<=12;j++){const u=j/12,age=Math.max(launch,Math.min(38,t-9*(1-u))),head=flight(age),tangent=flight(Math.min(38,age+.3)).sub(flight(Math.max(launch,age-.3))),side=norm(cross(view,tangent)),s=sin(u*pi);path.push(add(head,side,strand===0?0:-.075*s));widths.push(scaled(side,s*(strand===0?.049:.013)))}const tint=(strand===0?amber:red).slice();tint[3]=fade*smooth(t,3,9);g.strip(path,widths,tint,1)}}
 if(t>=38&&t<91){const core=add(point,face,.076),from=add(mark,up,.35*height),strength=smooth(t,40,51)*(1-smooth(t,76,85)),dir=norm(core.clone().sub(from)),x=norm(cross(dir,view)),z=cross(x,dir);for(let strand=0;strand<=2;strand++){const path=[],widths=[];for(let j=0;j<=24;j++){const u=j/24,h=pull+(1-pull)*u,angle=h*5.1+strand*2.094-(t-38)*.16,r=(.49*(1-h)+.031)*strength,radial=sum(scaled(x,sin(angle)),scaled(z,cos(angle)));path.push(add(mix(from,core,h),radial,r));widths.push(scaled(add(radial,dir,.51),.063*strength*sin(pi*u)))}g.strip(path,widths,C(1,.059,.16,strength),1)}
  const lift=mix(from,core,pull);g.bend(forward,{point:lift,power:.82*strength});const snap=t>=84;g.illuminate(core,(snap?t-84:t-38),dir,snap?.48:.79,red);glint(core,right,vertical,.12*strength+.21*sin(pi*smooth(t,78,90)),red)
 }
 for(const [index,time] of [107,133,155,174].entries()){const age=t-time;if(age<0||age>=17)continue;const contact=flight(time),power=1-index*.21;g.illuminate(contact,age,forward,power*.27,amber);for(let j=0;j<9;j++){const seed=j*2.4+time,radial=V(cos(seed),0,sin(seed)),u=Math.min(1,age/(14+3*sin(seed))),size=.038*(1-u)*power,rise=4*u*(1-u)*power*(.12+.05*sin(3*seed)),leaf=add(contact,radial,.09+power*u*.46);leaf.y=.048+rise;const tip=scaled(sum(scaled(up,cos(seed+6*u)),scaled(radial,sin(seed+6*u))),size),edge=scaled(cross(view,tip),.32);g.quad(add(leaf,tip,-1),add(leaf,edge),add(leaf,tip),add(leaf,edge,-1),C(.17,.34,.04,1-u),C(.84,.89,.19,1-u))}}
 if(breakAge>=0){const b=breakAge,source=add(base,up,.09);g.illuminate(source,b,up,.84,ice);const open=smooth(b,0,15);g.spiral(add(source,up,open*.46),up,open,.09+.73*open,.55,ice,3);for(let j=0;j<17;j++){const seed=j*2.4,dir=norm(sum(scaled(right,cos(seed)),scaled(vertical,.32+Math.abs(sin(seed))),scaled(view,.38*sin(7*seed)))),u=smooth(b,0,12+3*cos(seed)),span=scaled(dir,.7+.37*sin(4*seed)),width=scaled(cross(dir,view),.041*sin(pi*u));g.strip([add(source,span,u*u),add(source,span,u),add(source,span,1.27*u)],[V(),width,V()],C(.21,.79,1,1-u),2)}}
 if(lockAge>=0){const age=lockAge,latch=smooth(age,1,9)*(1-smooth(age,10,31));glint(stud,right,vertical,latch*.091,amber);if(age>=40&&age<72){g.illuminate(stud,age-40,right,.37,amber);const t=age-40;for(let i=-1;i<=1;i++){const u=Math.min(1,t/(i===0?28:24)),weight=smooth(u,0,.22)*(1-smooth(u,.62,1));if(weight<=0)continue;const dir=sum(scaled(right,i*.46),scaled(vertical,i===0?.51:.35)),arc=sum(point,scaled(vertical,.07),scaled(view,.098)),head=sum(arc,scaled(dir,u*(2-u)),scaled(vertical,-u*u*.19)),tail=sum(arc,scaled(dir,u),scaled(vertical,-u*u*.19)),r=(i===0?.082:.069)*weight;g.strip([tail,mix(tail,head,.5),head],[V(),scaled(right,r*.26),V()],C(1,.42,.03,weight),1);const turn=(i===0?1:i)*(u-.45)*2.2,normal=sum(scaled(right,cos(turn)),scaled(view,.32*sin(6*u))),rim=[];for(let j=0;j<10;j++){const a=j*pi/5,spoke=sum(scaled(normal,sin(a+turn)),scaled(vertical,cos(a+turn)));rim.push(add(head,spoke,j%2===0?r:.48*r))}for(let j=0;j<10;j++){const c=j%2===0?C(1,.78,.14):C(.95,.29,.022);g.vertices.push(g.vertex(add(head,view,.28*r),C(1,1,.75)),g.vertex(rim[j],c),g.vertex(rim[(j+1)%10],c))}glint(add(head,view,r*.34),right,vertical,1.55*r,C(1,.71,.12,weight))}}}
 return placeInk(g,stage)
}
