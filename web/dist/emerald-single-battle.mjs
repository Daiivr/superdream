// Direct translation of the supported ordinary-wild branch of Duel.swift,
// Encounter.swift, MovePace.swift, and BattleBeat.StrikePace. Cartridge
// controls all outcomes; absent or unported presentations retain Classic.
// Copyright 2026 Anshu Chimala/contributors; PolyForm Noncommercial 1.0.0.
import{smooth,clamp}from './emerald-rescue-motion.mjs';
import{STARTERS}from './emerald-rescue.mjs';
import{TrainerFinishClock,supportsTrainerMeadow} from './emerald-trainer-battle.mjs';
import{NativeCaptureClock}from './emerald-capture.mjs';
const supported=new Set([277,280,283,286,288,290]),moves={1:'pound',10:'scratch',33:'tackle',43:'leer',45:'growl',81:'stringShot',336:'howl'},lengths={pound:39,scratch:38,tackle:47};
const status=move=>move==='growl'||move==='leer'||move==='howl'||move==='stringShot';
const shiny=m=>((m.personality>>>16)^(m.personality&65535)^(m.trainerID>>>16)^(m.trainerID&65535))<8;
// Duel.slots: two equal species must never share a pose, eye or skin binding.
export function battleSlots(ally,foe){return [(ally>=400&&ally<=410)?13000+ally:ally,(foe>=400&&foe<=410)||ally===foe?14000+foe:foe]}
export function supportsSingleMeadow(f){
 if(!f||!(f.flags===4&&!f.trainer&&[0x1000,0x1100,0x1200].includes(f.origin)&&![2,3,4,5,6,7,8].includes(f.terrain)||supportsTrainerMeadow(f))||f.count!==2||f.battlers.some(b=>b.absent||!supported.has(b.mon.id)||shiny(b.mon)))return false;
 return true
}
export function strikeCue(f){const fighters=f.battlers,shown=fighters.map(b=>b.shownHP<0?null:b.shownHP),cue={move:0,side:0,shown};if(f.attacker<0||f.attacker>1||f.move<=0)return cue;
 const a=fighters[f.attacker],b=fighters[1-f.attacker];return {...cue,move:f.move,side:f.attacker===0?1:-1,damage:f.damage,still:!!(f.hitMarker&0x80),saying:f.printerOwner>=0&&fighters[f.printerOwner].stringID===4&&f.printing,left:Math.max(0,f.textLength-f.textOffset),swinging:a.command===15,fainting:b.command===10,struck:b.command===41||b.command===24&&b.barDamage>0}
}
export class NativeStrikeClock{
 constructor(move){this.move=move;this.printed=0;this.letter=4;this.last=-1;this.quiet=0;this.swung=0;this.over=0}
 get spent(){return this.over>16}
 due(cue){const len=cue.still?4:lengths[this.move]??130;if(cue.swinging){this.swung++;this.over=0;return Math.max(0,len-this.swung)}if(this.swung>0){this.over++;return Math.max(0,3-this.over)}if(cue.saying){this.printed++;if(this.last>=0&&cue.left<this.last){this.letter+=(clamp(this.printed/(this.last-cue.left),.5,9)-this.letter)*.4;this.printed=0}this.last=cue.left;return cue.left*this.letter+11+len}this.quiet++;return Math.max(1,11-this.quiet)+len}
}
export class NativeStrikePace{
 constructor(age,due){const ratio=Math.max(.01,122-age)/Math.max(1,due);this.release=Math.pow(ratio,ratio>1?.75:.5);this.speed=null}
 step(age,due){let goal;if(due<1)goal=Math.max(0,129-age)*.05;else{const coil=Math.max(0,48-age),rest=Math.max(0,122-Math.max(age,48)),tail=rest/this.release;goal=coil>0&&due>tail+2?coil/(due-tail):(coil+rest)/due}this.speed=this.speed===null?goal:this.speed+(goal-this.speed)*.22;return age+Math.min(7,this.speed)}
}
function active(b){if(!b)return false;if(b.missed)return b.age<145;if(b.status)return b.age<(b.move==="stringShot"?364:b.move==="howl"?239:215);if(b.contact==null)return b.age<264;const h=b.contact-(b.move==='tackle'&&b.side<0?5:b.move==='pound'?4:0);return h<(b.knockout?90:38)}
function visualBeat(b){if(!b)return null;const lead=b.status?0:80,age=b.age+lead*smooth(b.age,0,75);return{move:b.move,side:b.side,status:b.status,age,scriptAge:b.age,contact:b.contact,knockout:b.knockout,missed:b.missed,tempo:b.tempo,collapse:b.collapse||false,strain:(b.progress||0)**2*(1-smooth(b.contact??0,0,11))}}
const known=m=>m.moves.slice(0,m.moves.findIndex(x=>!x.id)<0?m.moves.length:m.moves.findIndex(x=>!x.id));
const publicMon=(m,hp,ally)=>({id:m.id,name:(ally&&m.nickname.trim()&&m.nickname!==m.name?m.nickname:m.name).trim(),level:m.level,hp,maxHP:m.maxHP,status:m.status,gender:/[♂♀]$/.test(ally&&m.nickname?m.nickname:m.name)?0:(m.marks?.gender??0),experience:ally?(m.marks?.progress??0):null,moves:known(m).map(x=>({id:x.id,name:x.name,pp:x.pp,maxPP:x.maxPP}))});
function newBeat(move,side,raw,missed=false){return{move,side,status:status(move),age:0,contact:null,knockout:false,scriptMove:raw,tempo:1,missed,pace:null}}
export class SingleMeadowPerformance{
 constructor(){this.captureClock=new NativeCaptureClock();this.finishClock=new TrainerFinishClock();this.reset()}
 reset(){this.captureClock.reset();this.finishClock.reset();this.trainerOpening=false;this.foeThrow=null;this.last=null;this.active=false;this.block=false;this.playerOpening=false;this.releaseFrame=0;this.entrance=0;this.beat=null;this.recovery=null;this.clock=null;this.bars=[null,null];this.landed=null;this.doomed=null;this.caption='';this.lastVisual=null}
 // A reader discontinuity can be a bag/party handoff. Re-enter on a valid
 // ordinary frame; never invent an actor, a hit, or a sprite in that gap.
 observe(f){
  if(!supportsSingleMeadow(f)){this.reset();return null}if(this.last&&f.frame===this.last.frame)return this.lastVisual;
  const a=f.battlers[0].mon,b=f.battlers[1].mon,now=[a,b],ident=(p,q)=>p.id===q.id&&p.personality===q.personality&&p.trainerID===q.trainerID,prior=this.last,consecutive=prior&&f.frame===prior.frame+1,same=prior&&now.every((m,i)=>ident(m,prior.battlers[i].mon)&&f.battlers[i].slot===prior.battlers[i].slot),dt=consecutive?1:Math.min(12,Math.max(1,f.frame-(prior?.frame??f.frame-1))),mode=f.menu===1?4:f.menu===2?5:3;
  const refilled=prior&&f.trainer&&!f.outcome&&prior.flags===f.flags&&prior.origin===f.origin&&prior.opponent?.id===f.opponent?.id&&f.frame>prior.frame&&f.frame-prior.frame<=12&&b.hp>0&&prior.battlers[1].mon.hp===0&&f.battlers[1].slot!==prior.battlers[1].slot;
  if(refilled){this.foeThrow=-1;this.beat=this.recovery=this.clock=null;this.landed=this.doomed=null;this.bars=[null,null]}else if(!same||!prior||f.frame<prior.frame||f.frame-prior.frame>12){this.reset();this.playerOpening=f.battlers[0].command===7||!f.trainer&&f.battlers[0].command===16&&f.battlers[0].stringID===0;this.trainerOpening=f.trainer&&this.playerOpening;this.foeThrow=this.trainerOpening?-1:null;this.releaseFrame=this.playerOpening?0:149}
  const captureValid=this.captureClock.sample(f),capture=this.captureClock.state,capturing=captureValid&&(capture?.kind===4||capture?.returning);
  // Only the ordinary plain Poké Ball branch is ported. A restored throw
  // without the observed release edge, a different ball, or registration
  // portrait remains cartridge video, not a guessed result.
  if(capturing){
   this.last=f;this.active=true;this.block=false;this.beat=this.recovery=this.clock=null;this.landed=this.doomed=null;this.entrance+=dt;this.releaseFrame=149;this.caption=f.text.replace(/\n/g,' ').trim();
   const {target,...publicCapture}=capture;
   return this.lastVisual={phase:'rescue',general:true,mode:3,frame:f.frame,starter:Math.max(0,STARTERS.indexOf(a.id)),cursor:f.menu===4?f.cursor:-1,ready:true,neutral:f.neutral,caption:this.caption,waiting:f.waiting,choices:f.menu===4,striking:false,ally:publicMon(a,a.hp,true),foe:publicMon(b,b.hp,false),performance:{beat:null,hit:null,entrance:this.entrance,releaseFrame:149,release:1,playerOpening:false,general:true,capture:publicCapture},origin:f.origin}
  }
  const unsupported=!!(!captureValid||capture||f.menu===2&&f.cursor>=known(a).length||f.reorder||f.battlers.some(x=>x.command===13)||f.outcome&&!([1,2,4].includes(f.outcome)));
  if(unsupported){this.block=true;this.last=f;this.lastVisual=null;return null}
  if(this.block&&mode>=4){this.block=false;this.beat=null;this.recovery=null;this.clock=null}
  const cue=strikeCue(f),caption=f.text.replace(/\n/g,' ').trim(),move=moves[cue.move];
  if(cue.saying&&!move||cue.swinging&&!move||f.outcome===4||f.outcome===2)this.block=true;
  if(this.block){this.last=f;this.lastVisual=null;return null}
  this.active=true;this.entrance+=dt;
  if(this.recovery){for(let i=0;i<dt;i++)this.recovery.contact+=this.recovery.contact<8?1:this.recovery.tempo;if(!active(this.recovery))this.recovery=null}
  if(mode>=4){this.beat=null;this.clock=null;this.landed=null;this.doomed=null}
  if(!this.beat&&!this.recovery&&cue.saying&&move&&lengths[move]!==undefined&&(f.resultFlags&0x29)===0){
   const clock=new NativeStrikeClock(move),due=clock.due(cue);if(due<=236){this.beat=newBeat(move,cue.side,cue.move);this.clock=clock}
  }
  if(this.beat&&!(this.recovery&&this.beat.age===0)){
   for(let i=0;i<dt;i++){if(this.clock){const due=this.clock.due(cue);if(this.clock.spent){this.beat.age++;this.beat.scriptMove=0}else{if(!this.beat.pace)this.beat.pace=new NativeStrikePace(this.beat.age,due);this.beat.live=(this.beat.live||0)+1;this.beat.progress=Math.max(this.beat.progress||0,this.beat.live/(this.beat.live+Math.max(0,due)));this.beat.age=this.beat.pace.step(this.beat.age,due)}}else this.beat.age++}
   if(!active(this.beat))this.beat=null
  }
  const hit=prior&&same&&(a.hp<prior.battlers[0].mon.hp||b.hp<prior.battlers[1].mon.hp),struckSide=hit&&b.hp<prior.battlers[1].mon.hp?1:-1;
  if(this.beat&&!this.beat.status&&!this.beat.missed&&((cue.struck&&cue.side===this.beat.side&&cue.move===this.beat.scriptMove)||(hit&&struckSide===this.beat.side))){
   const blow={...this.beat,contact:0},target=now[blow.side>0?1:0];if(cue.struck&&cue.damage>=target.hp){const drain=target.maxHP>=48?target.hp:target.hp*48/Math.max(1,target.maxHP),empty=35+drain;if(empty<=95){blow.knockout=true;blow.tempo=clamp(46/empty,.5,1)}else this.doomed=blow.side}else if(!target.hp)blow.knockout=true;this.recovery=blow;this.beat=null;this.clock=null;this.landed={move:blow.scriptMove,side:blow.side}
  }
  if(caption!==this.caption&&caption.endsWith('!')&&caption.includes(' used ')&&move&&(!this.beat||this.beat.move!==move||this.beat.side!==cue.side||!this.beat.pace)){
   if(!this.landed||this.landed.move!==cue.move||this.landed.side!==cue.side){this.beat=newBeat(move,cue.side,cue.move,!!(f.resultFlags&1));this.clock=status(move)?null:new NativeStrikeClock(move)}
  }
  if(f.menu||!this.playerOpening)this.releaseFrame=149;if(caption.startsWith('Go!')||this.releaseFrame>0)this.releaseFrame=Math.min(this.releaseFrame+dt,149);
  const display=now.map((m,i)=>{if(cue.shown[i]!==null&&cue.shown[i]!==undefined)this.bars[i]=cue.shown[i];else if(!prior||!same||m.hp!==prior.battlers[i].mon.hp||mode>=4)this.bars[i]=null;return this.bars[i]??m.hp});
  if(this.doomed!==null&&display[this.doomed>0?1:0]===0){this.recovery={...newBeat('tackle',this.doomed,33),age:200,contact:30,knockout:true,collapse:true};this.doomed=null}
  if(this.foeThrow!==null&&this.foeThrow>=0)this.foeThrow=this.foeThrow<112?this.foeThrow+dt:null;if(mode>=4)this.foeThrow=null;if(f.trainer&&caption!==this.caption&&caption.endsWith('!')&&caption.includes(' sent out '))this.foeThrow=0;
  const finish=this.finishClock.sample(f);this.caption=caption;this.last=f;
  const beat=visualBeat(this.recovery||this.beat),release=smooth(Math.max(0,this.releaseFrame-(this.trainerOpening?63:40)),52,79),starter=Math.max(0,STARTERS.includes(a.id)?STARTERS.indexOf(a.id):1);
  return this.lastVisual={phase:'rescue',general:true,mode,frame:f.frame,starter,cursor:mode>=4||f.menu===4?f.cursor:-1,ready:true,neutral:f.neutral,caption,waiting:f.waiting,choices:f.menu===4,striking:this.landed!==null&&caption.includes(' used '),ally:publicMon(a,display[0],true),foe:publicMon(b,display[1],false),performance:{beat,hit:null,entrance:this.entrance,releaseFrame:this.releaseFrame,release,playerOpening:this.playerOpening,general:true,trainer:!!f.trainer,trainerOpening:this.trainerOpening,foeThrow:this.foeThrow,finish},origin:f.origin}
 }
}
