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
export function idleRig(species,time,side=1,action=null){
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
 if(action){
  const {coil=0,drive=0,air=0,back=0,voice=0,shock=0,land=0,ready=0,rake=0}=action;
  const add=(name,v)=>{angles[name]=(angles[name]||[0,0,0]).map((n,i)=>n+v[i])};
  // Subset of native RescueRig, TorchicRig.Motion/strike and MudkipRig.Motion/strike.
  // Root travel uses the native BattleBeat/MoveSlash; these are its rig gestures.
  if(species===277){
   add('Chest',[.55*coil+.35*drive-.43*shock+.21*air+.27*land, -.59*coil+.34*drive, .18*drive]);add('Head',[-.55*coil+.18*voice, .44*coil-.25*drive, .27*shock]);add('Tail',[.35*coil+.14*air+.31*drive,.34*coil,0]);add('Tip',[.15*land-.29*air,0,0]);
   for(const key of ['L','R']){const sign=key==='L'?1:-1,lead=sign<0;add(key+'Arm',[lead?.41*coil-3.11*ready-1.04*drive+.88*back:-1.14*coil+.73*ready+1.13*drive,0,sign*(.31*ready+.35*shock-.19*drive)]);add(key+'Elbow',[0,-sign*(.51*coil-.48*drive),0]);add(key+'Hip',[-.23*air+.18*land,0,sign*.055]);add(key+'Knee',[.46*air-.31*drive,0,0])}
  }else if(species===280){
   const s=side===1?-1:1;add('Chest',[.18*coil,-s*.51*coil,s*.19*coil]);add('Hips',[.10*coil,-s*.27*coil,s*.10*coil]);add('Head',[-.13*coil+.18*voice,s*.18*coil,-s*.18*coil]);add('Tail',[.39*coil-.62*ready,s*(.54*coil-.64*ready),0]);add('Crest',[.27*coil-.62*air-.4*ready+.52*drive+.36*back-.42*land,.2*air,0]);add('Jaw',[.36*air+.79*drive+.30*voice,0,0]);
   add('RThigh',[-.63*air-.94*drive+.27*land,0,-.17*rake]);add('RHock',[.88*air+.41*drive,0,0]);add('RFoot',[-.18*air-.34*drive,0,0]);add('LThigh',[.14*coil+.25*land,0,0]);
   offset[1]-=.057*coil+.054*land;offset[2]-=.042*coil;
  }else if(species===283){
   add('Pelvis',[-.068*coil-.14*air,.12*coil-.11*air,.06*coil-.11*air]);add('Chest',[.071*coil-.17*air+.13*drive-.21*back,-.16*coil+.13*air-.21*drive+.09*back,-.05*coil+.14*air-.16*drive+.1*back]);add('Head',[.29*coil+.37*ready-.23*air+.39*drive-.27*back+.25*land,.10*coil-.11*ready+.12*air-.19*drive,-.14*coil+.12*ready+.11*air-.25*drive]);add('Jaw',[-.1*coil+.22*air-.13*drive+.19*back+.24*voice,0,0]);add('Crest',[.2*coil-.53*ready+.36*shock+.25*back,0,0]);add('Tail',[.47*coil-.12*air+.35*drive+.3*land,-.56*coil+.48*ready-.69*back,0]);offset[1]-=.048*coil+.022*ready+.04*land;offset[2]+=.034*drive;
  }else if(species===288){
   add('Spine1',[.22*coil-.27*drive+.15*shock,0,.11*coil]);add('Hips',[.18*Math.cos(time*6)*ready-.21*drive,0,0]);add('Neck',[-.16*coil+.21*drive-.18*shock,0,.15*shock]);add('Head',[.21*coil-.17*drive+.19*voice,0,.2*shock]);add('Jaw',[.27*voice+.15*drive,0,0]);for(const key of ['L','R']){const sign=key==='L'?1:-1,stride=Math.sin(time*9+sign*2)*ready;add(key+'Arm',[-.86*stride-3.8*air,0,0]);add(key+'ForeArm',[.72*air+.4*stride,0,0]);add(key+'Thigh',[.45*stride+.4*coil,0,0])}
  }
 }
 return{angles,offset,absolute}
}
