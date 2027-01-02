// Direct translation of Superdream FlightSky.swift. Original authors,
// PolyForm Noncommercial 1.0.0. The pilot is only the live cartridge OBJ;
// no substitute or independently sourced sprite is created.
import {FLIGHT} from './emerald-fly.mjs';
const {sin,cos,PI,min,max,pow}=Math,clamp=v=>max(0,min(1,v)),paper='rgb(255,249,230)',gold='rgb(255,210,81)',ink='rgb(6,14,26)';
const rgb=(r,g,b,a=1)=>`rgba(${r*255},${g*255},${b*255},${a})`;
export function flightSkyTime(page){switch(page.phase){case FLIGHT.accept:return page.age;case FLIGHT.return:return 23+page.age;case FLIGHT.lift:return 34+page.age;case FLIGHT.cross:return 251+page.age;case FLIGHT.land:return 262+page.age;default:return 0}}
export function skyMotion(p,w,h,quiet=false){const time=flightSkyTime(p),facing=p.home[0]<=p.cursor[0]?1:-1,t=quiet?.5:min(1,time/321),travel=facing>0?t:1-t,v=quiet?.5:clamp((time-93)/204),bank=quiet?0:.066*sin(t*21);
 return {time,facing,t,travel,alpha:clamp((time-10)/22),sun:{radius:h*.18,x:w*(.81-travel*.37),y:h*(.57-.25*sin(PI*t))},pilot:{side:min(h*1.01,w*.47),x:w*(.5+facing*(v-.5)*(.36+.92*pow(Math.abs(v*2-1),5))),y:h*(.45+bank),rotation:facing*bank*2,mirror:-facing,alpha:quiet?1:clamp((time-96)/14)}}
}
const lobes=[[-2.7,-.28,-2.2,-.22],[-1.6,-1.19,-.93,-.77],[-.69,-1.88,.35,-1.56],[1.18,-1.31,1.31,-.56],[1.97,-.85,2.24,-.29],[2.91,-.29,3.92,0]];
function cloud(c,x,y,r,tint){c.beginPath();c.moveTo(x-r*3.4,y);for(const [a,b,u,v] of lobes)c.quadraticCurveTo(x+r*a,y+r*b,x+r*u,y+r*v);c.closePath();c.fillStyle=tint;c.fill()}
function ridgeLayer(w,h,offset){const canvas=document.createElement('canvas'),W=max(1,Math.round(w)),H=max(1,Math.round(h));canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');c.scale(W/w,H/h);
 const near=offset===1;
 if(offset===2){for(let j=0;j<14;j++){const x=w*(j+.3)/13.4,y=h*(1.12+.09*sin(j*2.91)),r=h*(.16+.07*cos(j*1.4));cloud(c,x,y,r,'rgba(255,249,230,.89)');cloud(c,x+r,y+r*.24,r*.97,rgb(.85,.96,1,.75))}return canvas}
 if(!near)for(let j=0;j<8;j++){const x=w*(j+.4)/8,y=h*(.34+.15*sin(j*2.13)),r=h*(.093+.064*cos(j*1.91));cloud(c,x,y,r,'rgba(255,249,230,.63)');cloud(c,x-r,y,r*.64,rgb(.65,.86,.96,.64))}
 const path=new Path2D(),points=[],n=max(36,Math.floor(w/2.4));for(let j=0;j<=n;j++){const t=j/n,u=t*(near?12.6:9.5),rolls=sin(u*2.87+offset)*.11+.065*cos(u*5.21),detail=sin(u*8.74)*.03+.021*cos(u*28)+sin(u*109)*.009,y=(near?.87:.73)+rolls+detail,pt=[w*t,h*y];points.push(pt);j===0?path.moveTo(...pt):path.lineTo(...pt)}
 path.lineTo(w,h);path.lineTo(0,h);path.closePath();c.save();c.clip(path);const wash=c.createLinearGradient(0,h*(near?.65:.46),0,h);wash.addColorStop(0,near?rgb(.17,.57,.52):rgb(.37,.70,.70));wash.addColorStop(1,near?rgb(.035,.25,.36):rgb(.16,.46,.57));c.fillStyle=wash;c.fillRect(0,0,w,h);
 for(let i=2;i<n;i+=5){const pt=points[i],next=points[min(n,i+3)],lit=next[1]<pt[1];c.beginPath();c.moveTo(...pt);c.lineTo(...next);c.lineTo(pt[0]-h*.21,pt[1]+h*.17);c.fillStyle=lit?'rgba(255,249,230,.15)':'rgba(6,14,26,.09)';c.fill()}
 c.lineWidth=2.3;c.strokeStyle='rgba(255,249,230,.37)';c.stroke(path);c.restore();return canvas
}
export class FlightSky{
 constructor(){this.reset()}
 reset(){this.cache=null;this.pilot=null;this.portrait=null}
 draw(canvas,w,h,p,quiet=false){if(!(w>1&&h>1))return false;const dpr=min(2,window.devicePixelRatio||1),motion=skyMotion(p,w,h,quiet),c=canvas.getContext('2d');if(!c)return false;
 const W=max(1,Math.round(w*dpr)),H=max(1,Math.round(h*dpr));if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 if(!this.cache||this.cache.w!==W||this.cache.h!==H)this.cache={w:W,h:H,parts:[1.3,1.95,2.7].map((scale,i)=>({canvas:ridgeLayer(w*scale,h,i),width:w*scale}))};
 if(p.portrait!==this.portrait&&p.portrait?.width===64&&p.portrait.pixels?.length===64*64*4){const image=document.createElement('canvas');image.width=image.height=64;image.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p.portrait.pixels),64,64),0,0);this.pilot=image;this.portrait=p.portrait}
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);canvas.style.opacity=String(motion.alpha);c.globalAlpha=1;const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,rgb(.098,.48,.63));sky.addColorStop(.50,rgb(.56,.87,.85));sky.addColorStop(.81,rgb(1,.85,.57));sky.addColorStop(1,rgb(1,.85,.57));c.fillStyle=sky;c.fillRect(0,0,w,h);
 const sun=motion.sun;c.save();c.shadowColor=gold;c.shadowBlur=15;c.fillStyle=paper;c.beginPath();c.arc(sun.x,sun.y,sun.radius,0,2*PI);c.fill();c.restore();
 const layer=i=>{const part=this.cache.parts[i];c.drawImage(part.canvas,-(part.width-w)*motion.travel,0,part.width,h)};layer(0);layer(1);
 if(this.pilot&&motion.pilot.alpha>0){const a=motion.pilot;c.save();c.globalAlpha*=a.alpha;c.translate(a.x,a.y);c.rotate(a.rotation);c.scale(a.mirror,1);c.imageSmoothingEnabled=false;c.shadowColor=ink;c.shadowOffsetX=1;c.shadowOffsetY=3;c.shadowBlur=3;c.drawImage(this.pilot,-a.side/2,-a.side/2,a.side,a.side);c.restore()}
 layer(2);c.globalAlpha=1;return true
 }
}
