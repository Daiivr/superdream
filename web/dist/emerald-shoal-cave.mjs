// Direct translation of ShoalCave.h and ShoalCave.swift: game-owned
// salt/shell deposits and world-space ink. No clock-derived tide guesses.
import * as T from './vendor/three/three.module.min.js';
import {InkGeometry} from './emerald-rescue-ink.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),plus=(a,b,k=1)=>a.clone().addScaledVector(b,k);
export const shoalRoom=id=>[0x2f18,0x3018,0x3118].includes(id);
export function readShoalDeposits(r,id){
 if(!shoalRoom(id)||r?.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb)return [];
 const save=r.word(0x03005d8c),events=r.word(0x0203731c),layout=r.word(0x02037318);
 if(save<0x02000000||save>0x02040000-6||r.half(save+4)!==id||events<0x08000000||events>0x08ffffec||layout<0x08000000||layout>0x08ffffe8)return [];
 const n=r.byte(events+3),p=r.word(events+16),w=r.word(layout),h=r.word(layout+4);if(n>6||p<0x08000000||p>0x09000000-n*12||w>46||h>38)return [];
 let deposits=[];for(let i=0;i<n;i++){const a=p+i*12,x=r.half(a),z=r.half(a+2);if(x>=w||z>=h||r.byte(a+5))continue;const tile=r.half(0x02032318+2*((z+7)*(w+15)+x+7))&1023;if(tile===0x358||tile===0x359)deposits.push({x,z,shell:tile===0x359})}return deposits
}
export function shoalInk(deposits,time,quiet=false){
 const ink=new InkGeometry(),phase=(time%4)*Math.PI/2,pearl=[1,.92,.71,1],edge=[.09,.16,.22,1],ice=[.61,.91,1,1];for(const site of deposits||[]){const root=V(site.x,.035,site.z),gleam=quiet?0:Math.max(0,Math.sin(phase+root.x+root.z*2));let peak;
 if(site.shell){const hinge=plus(root,V(0,.025,.19));let tip=hinge;for(let i=0;i<=14;i++){const a=(i-7)*.15,flute=i%2===0,rim=plus(hinge,V(.4*Math.sin(a),flute?.21:.3,-.35*Math.cos(a)));if(i>0){const shade=flute?[.76,.26,.19,1]:[1,.52,.27,1],lip=V(0,.032,0);ink.quad(hinge,hinge,rim,tip,edge,shade);ink.quad(tip,rim,plus(rim,lip),plus(tip,lip),shade,pearl);ink.quad(tip,rim,plus(rim,lip,-3),plus(tip,lip,-3),shade,edge)}tip=rim}peak=plus(root,V(0,.36,-.15))}
 else{for(let i=-1;i<=1;i++){const base=plus(root,V(i*.17,0,Math.abs(i)*.08)),top=plus(base,V(i*.09,i===0?.47:.26,-.055)),u=V(.115,0,.048),v=V(-.048,0,.115);ink.quad(plus(base,u,-1),plus(base,v),plus(top,v),plus(top,u,-1),edge,ice);ink.quad(plus(base,v),plus(base,u),plus(top,u),plus(top,v),edge,[.21,.54,.72,1]);ink.quad(plus(top,u,-1),plus(top,v),plus(top,u),plus(top,v,-1),ice,pearl)}peak=plus(root,V(0,.47,-.055))}
 const ray=.14*gleam**3;if(ray>.01){const x=V(ray,0,0),y=V(0,ray,0);ink.quad(plus(peak,x,-1),plus(peak,y,.18),plus(peak,x),plus(peak,y,-.18),pearl,pearl);ink.quad(plus(peak,y,-1),plus(peak,x,.18),plus(peak,y),plus(peak,x,-.18),pearl,pearl)}
 }return ink
}
