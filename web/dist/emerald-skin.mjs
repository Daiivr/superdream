// Native 8-byte Skin records and authored joint pivots from Superdream Mesh.h,
// RescueRig.swift, TorchicRig.swift and MudkipRig.swift.
// Original code: MIT platform, PolyForm Noncommercial Emerald package.
export function validateRig(joints){
 if(!Array.isArray(joints)||!joints.length||joints.length>64)throw Error('Invalid native rig');
 for(let i=0;i<joints.length;i++){const j=joints[i];if(typeof j.name!=='string'||!Number.isInteger(j.parent)||j.parent< -1||j.parent>=i||!Array.isArray(j.pivot)||j.pivot.length!==3||!j.pivot.every(Number.isFinite))throw Error('Invalid joint hierarchy')}
 return joints
}
export function decodeSkin(bytes,sourceIndices,vertexCount,jointCount){
 if(bytes.length!==vertexCount*8||jointCount<1||jointCount>64)throw Error('Invalid native skin span');
 const indices=new Uint16Array(sourceIndices.length*4),weights=new Float32Array(indices.length);
 for(let i=0;i<sourceIndices.length;i++){
  const at=sourceIndices[i]*8;if(at+8>bytes.length)throw Error('Skin index out of bounds');
  let sum=0;for(let j=0;j<4;j++){const id=bytes[at+j],w=bytes[at+4+j];if(id>=jointCount)throw Error('Unknown skin joint');indices[4*i+j]=id;weights[4*i+j]=w/255;sum+=w}if(sum!==255)throw Error('Invalid normalized skin weights')
 }
 return {indices,weights}
}
const smooth=(v,a,b)=>{let u=Math.min(1,Math.max(0,(v-a)/(b-a)));return u*u*(3-2*u)};
export function idleRig(species,time,side=1){
 const angles={},sin=Math.sin,cos=Math.cos;let offset=[0,0,0],absolute=false;
 if(species===277||species===288){
  const breath=sin(time*3.9),listen=sin(time*1.9);
  if(species===277){
   const pitch=.14+.04*breath;angles.Chest=[pitch,0,.07*listen];angles.Head=[-pitch*.68+.095*breath,.095*listen,-.1*listen];angles.Tail=[.09+.11*breath,.20*listen*(1.5-.5*listen*listen),0];const q=sin(time*1.9-.74);angles.Tip=[.15*sin(time*3.9-.8),.16*q*(1.5-.5*q*q),0];
   for(const key of ["L","R"]){const s=key==="L"?1:-1;angles[key+"Arm"]=[-.36-.08*sin(time*3.9+s),-s*.12,-s*1.29];angles[key+"Elbow"]=[0,-s*.56,s*.15];angles[key+"Hand"]=[-.17*breath,.08*s,s*.12]}
  }else{
   const brush=lag=>smooth(sin((time-lag/60)*1.9),.5,1);
   angles.Spine1=[.045*breath,0,0];angles.Neck=[-.08*breath,.12*listen,0];angles.Head=[0,.08*sin(time*3),.11*listen];angles.Tail1=[.13*breath,.17*brush(8),0];angles.Tail2=[.17*listen,.13*brush(16),0];
   for(const key of ['L','R']){const sign=key==='L'?1:-1,twitch=Math.max(0,sin(time*3.1+sign)*5-4);angles[key+'Ear1']=[0,0,sign*.31*twitch];angles[key+'Ear2']=[0,0,sign*.18*twitch]}
  }
 }else if(species===280){
  // TorchicRig.Motion idle subset. The original solves absolute foot and
  // crest positions; retain authored body/head angles in the correct bind axes.
  absolute=true;const near=side===1?-1:1,breath=time*4.8,rock=sin(time*2.4),t=(time*60)%297;
  const rev=smooth(t,75,85),look=smooth(t,29,40)-rev*1.65+smooth(t,97,122)*.65,peep=smooth(t,77,84)-smooth(t,84,94);
  const body=[.06+.06*sin(breath-.5),.09*rock,-.049*rock];angles.Hips=body.map((a,i)=>a*[.54,.86,.56][i]);angles.Chest=body;angles.Head=[-.115+.052*sin(breath-1.13),near*(.073+.35*look),.06*sin(time*3)-near*.22*look];
  offset=[.012*rock,-.016+.009*sin(breath),0];
  angles.Tail=[.13+.18*sin(breath+.7),.35*sin(time*3.16),0];angles.Crest=[.091*sin(breath-1.82)+.18*peep,.068*sin(breath),.076*rock];
 }else if(species===283){
  const breath=sin(3.75*time),lag=sin(3.75*time-.9),sway=sin(1.97*time),look=smooth(sin(1.34*time-.7),.57,.98),pip=look*sin(12*time);
  offset=[.008*sway-.018*look,-.008+.008*breath,.007*lag];
  angles.Pelvis=[.024*lag,.046*sway,-.017*sway];angles.Chest=[-.041*breath-.036*look,-.034*sway,.022*sway];angles.Head=[-.097-.066*lag+.056*pip,.07-.1*sway+(side===1?.83:.29)*look,-.065*sway-.24*look+.038*pip];angles.Jaw=[-.32+.046*lag+.16*look+.06*pip,0,0];angles.Crest=[-.062+.115*breath,.12*sway,.12*look+.05*lag];angles.Tail=[.27+.09*lag,.43*sin(4.87*time)-.14*look,.065*sway];
 }
 return{angles,offset,absolute}
}
