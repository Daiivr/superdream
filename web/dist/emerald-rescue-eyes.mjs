// Encounter.eyeOffset, MudkipRig.eyeOffset, Renderer.swift and Mesh.h.
// Original packed eye atlases are sampled with repeat and unchanged UVs
// on all non-eye materials. Copyright 2026 Anshu Chimala/contributors;
// PolyForm Noncommercial 1.0.0.
import {rescueRigBeat} from './emerald-torchic-rig.mjs';
import {smooth} from './emerald-rescue-motion.mjs';
const eyeTextures={277:2,280:4,283:6,288:7};
export const isRescueEye=(actor,tex)=>eyeTextures[actor]===tex;
export function rescueEyes(species,{tick,ally=0,beat:raw,inBattle=false,sending=false,throwTime=0,foeThrow=null}){
 if(!inBattle)return [0,0];const b=rescueRigBeat(raw),hero=species===ally;
 if(species===283){
  const focus=[.5,0],heavy=[0,.25],happy=[.5,.25],shut=[0,.5],worry=[.5,.5],wince=[0,.75];
  if(b){const hit=b.impact;
   if((b.side>0)!==hero){if(hit>=0){if(hit<10)return wince;if(b.knockout)return shut;if(hit<18)return heavy}
    else if(b.resolve<.8){if(b.pressure>.56)return wince;if(b.pressure>.13||(!b.ranged&&smooth(b.performanceAge,108,180)>.4))return worry}}
   else if(b.resolve<.8&&b.performanceAge>32&&hit<12)return b.move==='growl'&&b.age<57?shut:focus;
  }else if(hero&&sending)return throwTime<74?happy:[0,0];else if(!hero&&foeThrow!==null&&foeThrow<52)return happy;
  const blink=(tick+49)%197;return [0,1,6].includes(blink)?heavy:blink>=2&&blink<=5?shut:[0,0];
 }
 if(!Object.hasOwn(eyeTextures,species))return[0,0];const tree=species===277,shut=[0,tree?-.75:.5],narrow=[0,tree?-.25:.25];
 if(b){const attacking=hero===(b.side>0);
  if(!attacking&&b.impact>=0){if(b.knockout||b.impact<9)return shut;if(b.impact<17)return narrow}
  if(attacking&&(b.move==='snore'||b.move==='sleeptalk'))return shut;
  if(attacking&&b.impact<12&&b.performanceAge>31&&b.resolve<.85)return tree?narrow:[.5,0];
  if(!attacking&&b.pressure>.55)return narrow;return[0,0];
 }
 const blink=(tick+(tree?73:19))%(tree?191:157);return blink<2||blink===6?narrow:blink<6?shut:[0,0];
}
