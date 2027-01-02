// Superdream SurfRide.swift (DiveCrossing) and SurfWake.swift (DiveColumn).
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
import * as T from './vendor/three/three.module.min.js';
import {InkGeometry} from './emerald-rescue-ink.mjs';
const {sin,cos,PI,min,max,hypot,abs,exp2}=Math,clamp=x=>min(1,max(0,x)),smooth=x=>{const q=clamp(x);return q*q*(3-2*q)},V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),W=(x=0,z=0)=>new T.Vector2(x,z),add=(a,b,s=1)=>a.clone().addScaledVector(b,s),mul=(a,s)=>a.clone().multiplyScalar(s),norm=a=>a.clone().normalize();
export const DIVE_MAPS=new Set([0x3200,0x3300,0x3400,0x3500,0x3600,0x3700]);
// Region.c regionReadPhase, conservative subset: only authentic loader and
// fade callbacks, with the exact task/display gates. Unknown menus and tasks
// are never hidden by a retained field frame.
export function readDiveTransition(r){
 if(!r||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb)return null;
 const cb=r.word(0x030022c4);
 if([0x08085fcd,0x08137201,0x08085ffd].includes(cb))return 'load';
 if(cb===0x081371d5)return r.byte(0x03005e04)===1&&[0x08137405,0x08137421,0x081374c5,0x0813750d,0x08137575,0x081375bd,0x081375d9,0x08137679,0x081376dd].includes(r.word(0x03005e00))?'load':null;
 if(cb!==0x08085e5d||!r.byte(0x03000f2c)||(r.half(0x04000000)&0x180)!==0x100||r.half(0x04000008)!==0x1f08)return null;
 let fade=false,caption=false;const passive=new Set([0x080ab1b1,0x0809d88d,0x0809e639,0x0809d909,0x080d3661,0x080ab161,0x080b4119,0x080b45bd,0x080985bd,0x0801697d,0x0800eb45,0x08016ca1,0x0808a655,0x08199b85,0x08098155]);
 for(let i=0;i<16;i++){const p=0x03005e00+40*i;if(r.byte(p+4)!==1)continue;const fn=r.word(p);if(fn===0x080afa0d)fade=true;else if(fn===0x080d487d)caption=true;else if(!passive.has(fn))return null}
 if(!fade)return null;
 const bg=0x0600f800,mapName=r.word(bg)===0xe21ee21d&&r.word(bg+4*64+20)===0xe23ae239;
 // A disappearing source caption may be accepted only if its full original
 // grid is intact. The rest of BG0 must be free of dialog/menu tiles.
 if(mapName&&!caption&&(r.byte(0x02037590)&16)){let border=0xe21d,text=0xe107;caption=true;for(let y=0;y<5;y++)for(let x=0;x<12;x++)if(r.half(bg+64*y+2*x)!==(y&&y<4&&x&&x<11?text++:border++))caption=false}
 caption&&=mapName;
 for(let y=0;y<20;y++)for(let x=caption&&y<5?12:0;x<30;x+=2)if(r.word(bg+64*y+2*x)&0x03ff03ff)return null;
 return 'fade';
}
export function divePivot(angle,rise,reach,rider,mount){
 const f=W(sin(rider.yaw),cos(rider.yaw)),saddle=rider.lift+.64,center=W(rider.px,rider.pz),reachRider=add(center,f,reach-.64*sin(angle)),fore=W(mount.px,mount.pz).sub(center).dot(f),below=mount.lift-saddle,m=add(center,f,reach+fore*cos(angle)+below*sin(angle));
 mount.px=m.x;mount.pz=m.y;mount.lift=saddle+rise+below*cos(angle)-fore*sin(angle);rider.lift=saddle+rise-.64*cos(angle);rider.px=reachRider.x;rider.pz=reachRider.y;rider.tilt+=angle;mount.tilt+=angle;
}
export function diveStroke(tick,ascending,rider,mount){const load=smooth((tick-8)/37)*(1-smooth((tick-52)/18)),launch=smooth((tick-61)/25),carry=smooth((tick-80)/30),cast=sin(PI*smooth((tick-60)/27)),arch=ascending?-.67*launch:.55*launch+.71*carry-.33*cast,rise=ascending?.61*launch+3.14*carry:.55*cast-2.36*carry;divePivot(arch+.16*load,rise-.14*load,.41*launch+.26*carry,rider,mount);mount.phase+=1.23*launch+3.8*carry;mount.weight=max(mount.weight,launch)}
export function diveArrive(deep,t,rider,mount){const settle=1-smooth(t/32),angle=deep?.61*settle:-.37*cos(.16*t)*settle,drop=deep?1.87*settle:-1.06*cos(.204*t)*settle*settle;divePivot(angle,drop,-.35*settle,rider,mount)}
export function divePose(rider,mount,time,stroke,power,girl){const breath=sin(time*2*PI/174),buoy=.94+.081*breath+.057*cos(stroke-.74)-.13*power,pitch=.042*sin(stroke)+power*(.14+.063*cos(stroke));rider.graphic=girl?112:111;rider.phase=stroke;rider.tilt+=pitch+.017*breath;mount.tilt+=pitch;mount.lift+=buoy;rider.lift+=buoy+.012*breath;const reach=(rider.lift-mount.lift)*sin(pitch);rider.px+=sin(rider.yaw)*reach;rider.pz+=cos(rider.yaw)*reach}
const shape=[[.500,.012,.014,.008],[.470,.046,.044,.030],[.410,.082,.077,.050],[.310,.119,.112,.066],[.170,.146,.138,.074],[.010,.143,.132,.069],[-.140,.108,.098,.052],[-.280,.063,.057,.030],[-.390,.035,.033,.014],[-.440,.036,.035,.008]],coarse=[0,2,4,6,8].map(i=>shape[i]);
const inward=p=>W(.935*p.x-.355*p.y,.355*p.x+.935*p.y),outward=p=>W(.935*p.x+.355*p.y,.935*p.y-.355*p.x);
function fish(g,anchor,at,heading,length,beat,turn,kind,range,open){
 const view=V(0,.74,.67),sun=norm(V(.52,1,-.27)),gap=at.clone().sub(V(anchor.x,.9,anchor.y)),along=gap.dot(view),clear=open*(along<0?1:clamp((add(gap,view,-along).length()-.7)*2.2));if(clear<=0)return;
 const ahead=V(heading.x,0,heading.y),side=V(-heading.y,0,heading.x),up=V(0,1,0),back=[V(.035,.17,.42),V(.62,.13,.03),V(.50,.30,.03)][kind],flank=[V(.20,.62,.95),V(1,.45,.10),V(1,.77,.16)][kind],belly=[V(.86,.97,1),V(1,.90,.76),V(1,.97,.80)][kind],haze=V(.014,.13,.25),murk=1-2**(-.0165*max(range-2.4,0)**1.75),half=norm(view.clone().add(sun));
 const sway=x=>{const b=.5-x;return (.012+.135*b*b+.03*b)*sin(4.6*x+beat)+turn*(x-.1)**2},spot=(x,h,w)=>at.clone().addScaledVector(ahead,x*length).addScaledVector(up,h*length).addScaledVector(side,(w+sway(x))*length);
 const lit=(n,paint,alpha=1)=>{const key=max(0,.25+.75*n.dot(sun)),gleam=max(0,n.dot(half))**22*.34,c=paint.clone().multiply(V(.36,.50,.58).addScaledVector(V(.74,.74,.64),key)).addScaledVector(V(.5,.75,.78),gleam).lerp(haze,murk*.94);return [...c.toArray(),clear*alpha]};
 const v=(p,c)=>g.vertex(p,c),fan=points=>{for(let i=1;i<points.length-1;i++)g.vertices.push(points[0],points[i],points[i+1])},web=(a,b)=>{for(let i=1;i<a.length;i++)g.vertices.push(a[i-1],b[i-1],b[i],a[i-1],b[i],a[i])};
 const fine=length>.5&&range<9,rings=fine?shape:coarse,count=fine?12:6,fin=flank.clone().lerp(back,.25),finUp=norm(add(up,side,.3)),tips=(points,c)=>points.map(p=>v(spot(...p),c));
 const root=tips([[-.42,.034,0],[-.43,0,0],[-.42,-.034,0]],lit(finUp,fin)),mid=tips([[-.54,.115,0],[-.525,0,0],[-.54,-.115,0]],lit(finUp,fin,.92)),end=tips([[-.68,.185,0],[-.565,0,0],[-.68,-.185,0]],lit(finUp,belly.clone().lerp(flank,.5),.45));web(root,mid);web(mid,end);
 const ridge=[[.24,.128,0],[.16,.138,.085],[.04,.136,.098],[-.09,.118,.066],[-.21,.08,.055]];web(ridge.map(([x,h,k])=>v(spot(x,h,0),lit(finUp,fin))),ridge.map(([x,h,k])=>v(spot(x-.6*k,h+k,0),lit(finUp,flank,.55))));
 if(fine)fan([v(spot(-.12,-.10,0),lit(finUp,fin)),v(spot(-.25,-.17,0),lit(finUp,flank,.5)),v(spot(-.27,-.055,0),lit(finUp,fin))]);
 const flap=.5+.35*sin(.7*beat),paddle=s=>{const n=norm(add(up,side,.4*s)),out=.13*flap;fan([v(spot(.23,-.045,.066*s),lit(n,fin)),v(spot(.13,-.05+.02*flap,(.085+out)*s),lit(n,flank,.7)),v(spot(.03,-.085,(.085+.8*out)*s),lit(n,belly,.45)),v(spot(.12,-.085,.07*s),lit(n,fin,.8))])},away=side.dot(view)>0?-1:1;paddle(away);
 const grid=rings.map(([x,top,low,wide])=>Array.from({length:count},(_,k)=>{const a=k*2*PI/count,h=cos(a);return spot(x,h*(h>0?top:low),sin(a)*wide)})),tint=rings.map(([x],i)=>{const fore=grid[max(0,i-1)],aft=grid[min(rings.length-1,i+1)],core=spot(x,0,0);return grid[i].map((p,k)=>{let n=grid[i][(k+1)%count].clone().sub(grid[i][(k+count-1)%count]).cross(aft[k].clone().sub(fore[k]));if(n.dot(p.clone().sub(core))<0)n.negate();n=n.length()>1e-9?n.normalize():ahead;const h=cos(k*2*PI/count),dark=smooth((h-.15)/.75),pale=smooth((.28-h)/.6),paint=flank.clone().lerp(back,dark).lerp(belly,pale);if(fine&&x===.31)paint.multiplyScalar(.8);return lit(n,paint)})});
 for(const front of [false,true])for(let i=1;i<rings.length;i++)for(let k=0;k<count;k++){const m=(k+1)%count,a=grid[i-1][k],b=grid[i][k],c=grid[i][m],d=grid[i-1][m],n=c.clone().sub(a).cross(d.clone().sub(b));if(n.dot(a.clone().add(c).addScaledVector(spot(rings[i][0],0,0),-2))<0)n.negate();const size=n.length(),facing=n.dot(view)/size;if(size<=1e-9||!(front?facing>0:facing>-.4&&facing<=0))continue;const ca=tint[i-1][k],cb=tint[i][k],cc=tint[i][m],cd=tint[i-1][m];g.vertices.push(v(a,ca),v(b,cb),v(c,cc),v(a,ca),v(c,cc),v(d,cd))}
 paddle(-away);for(const s of [1,-1])if(side.dot(view)*s>-.35){const sides=fine?10:6,disc=(x,h,r,lift,paint)=>{const c=[...paint.clone().lerp(haze,murk*.94).toArray(),clear];fan(Array.from({length:sides},(_,k)=>{const a=k*2*PI/sides;return v(spot(x+r*cos(a),h+r*sin(a),(.047+lift-.35*r*sin(a))*s),c)}))};if(fine)disc(.395,.026,.025,.003,mul(belly,.9));disc(.397,.026,fine?.017:.024,.005,V(.01,.025,.045));if(fine)disc(.403,.034,.006,.007,V(.9,1,1))}
}
export class DiveColumn{
 constructor(){this.bubbles=[];this.anchor=W();this.shift=W();this.flow=W();this.seconds=0;this.tiles=[];this.width=0}
 rebase(delta){this.shift.sub(W(...delta));for(const b of this.bubbles)b.p.add(V(delta[0],0,delta[1]))}
 sample(rider,power,clock,stroke,s){this.anchor.set(rider.px,rider.pz);const f=W(sin(rider.yaw),cos(rider.yaw));this.flow.copy(f).multiplyScalar(power);this.seconds=clock/60;this.tiles=s.tiles||[];this.width=s.width||0;
 for(const b of this.bubbles){const a=b.age*.135+b.spin,drift=V(.006+.011*cos(a),.019+b.radius*.26,.007*sin(a));b.velocity.lerp(drift,.071);b.p.add(b.velocity);b.age++}this.bubbles=this.bubbles.filter(b=>b.age<130);
 const face=V(f.x,0,f.y),side=V(f.y,0,-f.x),base=V(this.anchor.x,rider.lift,this.anchor.y),breath=Math.trunc(clock)%174;
 if([6,9,12,14,17,21,26,30,32,38,49].includes(breath)){const phase=clock*2.61,p=base.clone().add(V(0,1.22,0)).addScaledVector(face,.21+rider.tilt).addScaledVector(side,-.115),velocity=mul(side,.012*sin(phase)-.016).addScaledVector(face,.024+.029*power).add(V(0,.022,0)),radius=breath===12||breath===32?.094:.05+.017*sin(phase);this.bubbles.push({p,velocity,radius,spin:phase,age:0})}
 if(power>.31&&Math.trunc(clock)%4===0){const k=sin(stroke)>0?-1:1,p=base.clone().sub(V(0,.21,0)).addScaledVector(side,k*.43).addScaledVector(face,-.19),velocity=mul(side,k*.027).addScaledVector(face,-.018*power);this.bubbles.push({p,velocity,radius:.024+cos(stroke)*.009,spin:stroke,age:0})}}
 rock(p){let sum=0,all=0,x=Math.round(p.x),z=Math.round(p.y);for(let j=z-1;j<=z+1;j++)for(let i=x-1;i<=x+1;i++){const k=max(0,1.5-abs(i-p.x))*max(0,1.5-abs(j-p.y));all+=k;if(i>=0&&i<this.width&&j>=0&&j*this.width+i<this.tiles.length&&(this.tiles[j*this.width+i]&0xc00))sum+=k}return sum/all}
 uniforms(quiet=false){return {water:[this.shift.x,this.shift.y,quiet?0:this.seconds,1],flow:this.flow.toArray(),sea:[this.anchor.x+this.shift.x,this.anchor.y+this.shift.y,quiet?0:this.seconds,1]}}
 draw(quiet=false){const g=new InkGeometry();if(quiet)return g;const right=V(1,0,0),up=V(0,.67,-.74),quad=(p,dx,dy,c,kind)=>{const v=(u,w)=>g.vertex(p.clone().addScaledVector(dx,u).addScaledVector(dy,w),c,[u,w,kind,0]),a=v(-1,-1),b=v(1,-1),d=v(-1,1),q=v(1,1);g.vertices.push(a,b,q,a,q,d)};
 for(const b of this.bubbles){const q=b.age/130,r=b.radius*(.86+.48*q),strength=min(1,q*13,4*(1-q)),stretch=1+.091*sin(b.spin+29*q);quad(b.p,mul(right,r*stretch),mul(up,r/stretch),[.43,.92,1,strength],12)}
 this.shoals(g);
 const origin=this.anchor.clone().add(this.shift),x=Math.floor(origin.x/1.46),z=Math.floor(origin.y/1.46);for(let ix=x-6;ix<=x+6;ix++)for(let iz=z-6;iz<=z+6;iz++){const hash=Math.imul(Math.imul(ix,73856093)^Math.imul(iz,19349663),2654435761)>>>0,phase=hash>>>24,drift=phase+this.seconds*(.3+.14*sin(phase)),pos=W(ix*1.46,iz*1.46).add(W(hash&255,(hash>>>8)&255).multiplyScalar(.0057)).add(W(.34*sin(drift),.23*cos(drift))),alpha=min(1,(7.4-pos.distanceTo(origin))*.62);if(alpha<=0)continue;const height=.28+((hash>>>16)&255)*.012+.19*cos(.87*drift),center=V(pos.x-this.shift.x,height,pos.y-this.shift.y),flake=(hash&15)===0,size=flake?.052:.021+.009*cos(phase);quad(center,mul(right,size),mul(up,size),[.62,.95,.93,alpha*(flake?.24:.46+.3*sin(2*drift))],15)}
 return g}
 shoals(g){const t=this.seconds,here=this.anchor.clone().add(this.shift),period=W(15,9),drift=W(.83*t,0),center=inward(here).sub(drift).divide(period);center.set(Math.sign(center.x)*Math.round(abs(center.x)),Math.sign(center.y)*Math.round(abs(center.y)));
 for(let cx=-1;cx<=1;cx++)for(let cz=-1;cz<=1;cz++){const cell=center.clone().add(W(cx,cz)),order=cell.x*4.3+cell.y*1.88,place=W(1.42*sin(order),.97*cos(order+1.35)+.23*sin(.88*t+order)),kind=Math.trunc(abs(cell.x*5+cell.y*3))%3;
 for(let i=0;i<20;i++){const young=i>5,phase=order+i*2.28,lane=young?W(-.9-.17*(i-6)+.5*sin(i*4.1),1.5*sin(i*2.4)):W(1.07-.61*abs(2-i),.46*i-1.19);lane.add(W(.69*cos(phase)+.32*sin(.97*t-phase),.25*sin(phase+.71*t)));const h=1.95+.42*sin(i*1.9+order)+.12*sin(.6*t+i),ground=outward(cell.clone().multiply(period).add(drift).add(place).add(lane)).sub(W(-.52,.27).multiplyScalar(h)).sub(this.shift),range=ground.distanceTo(this.anchor);if(range>=13)continue;const near=min(1,max(0,(ground.y-this.anchor.y+1.5)*.5,(7-range)*.7));let open=1;if(near>0){const slope=W(this.rock(add(ground,W(.5,0)))-this.rock(add(ground,W(-.5,0))),this.rock(add(ground,W(0,.5)))-this.rock(add(ground,W(0,-.5))));ground.addScaledVector(slope,-1.1*near);open=1-near*clamp((this.rock(ground)-.3)*8)}if(open<=0)continue;const course=W(.83+.31*cos(.97*t-phase),.18*cos(phase+.71*t)+.2*cos(.88*t+order));fish(g,this.anchor,V(ground.x,h,ground.y),norm(outward(course)),young?.36:.86+.1*sin(phase),(young?9.4:6.1)*t+phase,.22*sin(.8*t+phase),kind,range,open)}}
 }
}
