// Direct port of the ordinary local single-battle paths in Superdream
// BattleReader.c/.h (partyMon, battler, controller, script, windowCaption,
// snapshot and battleEvents). Copyright 2026 Anshu Chimala/contributors;
// PolyForm Noncommercial 1.0.0. Read-only BPEE r0; specialized facilities,
// Transform/Forecast, interrupted checksums, and non-single formats are
// deliberately not admitted by this first general-reader boundary.
import {EMERALD_SHA1} from './emerald-observer.mjs';
const A={callback:0x030022c4,main:0x03005d04,controllers:0x03005d60,selection:0x03005d74,printer:0x020201b0,display:0x02022e2c,flags:0x02022fec,buffer:0x02023064,execution:0x02024068,count:0x0202406c,index:0x0202406e,positions:0x02024076,mons:0x02024084,move:0x020241ea,damage:0x020241f0,attacker:0x0202420b,target:0x0202420c,absent:0x02024210,critical:0x02024211,script:0x02024214,result:0x0202427c,hitMarker:0x02024280,conditions:0x0202428e,status3:0x020242ac,pause:0x0202432c,communication:0x02024332,outcome:0x0202433a,actions:0x020244ac,moves:0x020244b0,spriteData:0x020244d0,playerCount:0x020244e9,player:0x020244ec,enemy:0x02024744,trainer:0x02038bca,save:0x03005d8c,trainerTable:0x08310030,classTable:0x0830fcd4,speciesNames:0x083185c8,moveNames:0x0831977c,moveData:0x0831c898,national:0x0831dc82};
const glyphs={0:' ',0x1b:'É',0x2d:'&',0x2e:'+',0x35:'=',0x36:';',0x51:'¿',0x52:'¡',0x53:'PK',0x54:'MN',0x5b:'%',0x5c:'(',0x5d:')',0x68:'â',0x6f:'í',0x79:'↑',0x7a:'↓',0x7b:'←',0x7c:'→',0xab:'!',0xac:'?',0xad:'.',0xae:'-',0xaf:'·',0xb0:'…',0xb1:'“',0xb2:'”',0xb3:'‘',0xb4:'’',0xb5:'♂',0xb6:'♀',0xb7:'₽',0xb8:',',0xb9:'×',0xba:'/',0xef:'▶',0xf0:':',0xf1:'Ä',0xf2:'Ö',0xf3:'Ü',0xf4:'ä',0xf5:'ö',0xf6:'ü',0xfe:'\n'};
function glyph(c){if(c>=0xbb&&c<=0xd4)return String.fromCharCode(65+c-0xbb);if(c>=0xd5&&c<=0xee)return String.fromCharCode(97+c-0xd5);if(c>=0xa1&&c<=0xaa)return String.fromCharCode(48+c-0xa1);return glyphs[c]??null}
function label(r,p,n){let s='';for(let i=0;i<n;i++){const c=r.byte(p+i);if(c===255)return s||null;if(c===254&&p!==A.display)return null;const g=glyph(c);if(g===null)return null;s+=g}return n===10?s:null}
const ram=(p,n=1)=>Number.isInteger(p)&&p>=0x02000000&&p<=0x02040000-n;
const validID=id=>id>=1&&id<=411&&!(id>251&&id<277);
const validMon=m=>m.level>=1&&m.level<=100&&m.maxHP>=1&&m.maxHP<=714&&m.hp<=m.maxHP&&m.status<0x1000&&m.moves[0]?.id;
function species(r,id){if(!validID(id))return null;const national=r.half(A.national+2*(id-1)),name=label(r,A.speciesNames+11*id,11);return national>=1&&national<=386&&name?{id,national,name}:null}
function moveInfo(r,id,pp,ups){if(!id)return pp===0?{id:0,pp:0,maxPP:0,name:''}:null;if(id>354)return null;const p=A.moveData+12*id,base=r.byte(p+4),maxPP=base+Math.floor(base*(ups&3)/5),name=label(r,A.moveNames+13*id,13);
 return name&&pp<=maxPP?{id,name,pp,maxPP,effect:r.byte(p),power:r.byte(p+1),type:r.byte(p+2),accuracy:r.byte(p+3),target:r.byte(p+6)}:null}
const orders=['GAEM','GAME','GEAM','GEMA','GMAE','GMEA','AGEM','AGME','AEGM','AEMG','AMGE','AMEG','EGAM','EGMA','EAGM','EAMG','EMGA','EMAG','MGAE','MGEA','MAGE','MAEG','MEGA','MEAG'];
function sum(data){return data.reduce((s,d)=>s+(d&65535)+(d>>>16),0)&65535}
export function readBattlePartyMon(r,p){if(!ram(p,100)||(r.byte(p+19)&7)!==2)return null;const personality=r.word(p),trainerID=r.word(p+4),key=personality^trainerID,order=orders[personality%24],raw=Array.from({length:12},(_,i)=>r.word(p+32+4*i)),expected=r.half(p+28);let data=raw.map(v=>(v^key)>>>0);
 if(sum(data)!==expected){if(sum(raw)!==expected)return null;data=raw}
 const g=order.indexOf('G')*3,a=order.indexOf('A')*3,sp=species(r,data[g]&65535),nickname=label(r,p+8,10);if(!sp||!nickname)return null;const m={...sp,nickname,personality,trainerID,item:data[g]>>>16,experience:data[g+1],status:r.word(p+80),level:r.byte(p+84),hp:r.half(p+86),maxHP:r.half(p+88),moves:[]};
 for(let i=0;i<4;i++){const id=(data[a+(i>>1)]>>>(16*(i%2)))&65535,pp=(data[a+2]>>>(8*i))&255,move=moveInfo(r,id,pp,data[g+2]>>>(2*i));if(!move)return null;m.moves.push(move)}
 return validMon(m)?m:null
}
function trainer(r,id){if(id<=0||id>=855)return null;const p=A.trainerTable+40*id,trainerClass=r.byte(p+1),female=!!(r.byte(p+2)&128),portrait=r.byte(p+3),partySize=r.byte(p+32),name=label(r,p+4,12),className=label(r,A.classTable+13*trainerClass,13);return trainerClass<=65&&partySize>=1&&partySize<=6&&name&&className?{id,trainerClass,female,portrait,partySize,name,className}:null}
const introMain=new Set([0x0803af81,0x0803b121,0x0803b159,0x0803b181,0x0803b25d,0x0803b315,0x0803b3cd,0x0803b4c9,0x0803b629,0x0803b905,0x0803b9bd,0x0803be75,0x0803d2e9,0x0803d6f1,0x0803d8c1,0x0803dac1,0x0803dba1,0x0803de41,0x0803deb5,0x0803df71]);
const runningMain=new Set([0x0803d819,0x0803dcd9,0x0803e019]);
const packed16=(r,p)=>r.byte(p)|(r.byte(p+1)<<8);
function setCursor(f,menu,owner,cursor,n){if(f.menu||cursor<0||cursor>=n)return false;Object.assign(f,{menu,owner,cursor});return true}
function script(r,f){if(f.mainFunction===0x0803b1dd)return f.flags===0x800d;if(introMain.has(f.mainFunction))return true;if(!runningMain.has(f.mainFunction))return false;f.script=r.word(A.script);if(!f.script)return true;if(f.script<0x08000000||f.script>0x08fffffd)return false;f.opcode=r.byte(f.script);if(f.opcode>0xf8)return false;
 switch(f.opcode){case 0x12:if(!r.byte(A.communication+7))break;case 0x39:f.waitElapsed=r.half(A.pause);f.waitDuration=packed16(r,f.script+1);break;
 case 0xf3:if(r.byte(A.communication)===4||f.flags===4&&f.script===0x082dbdaf&&[2,3].includes(r.byte(A.communication)))break;
 case 0x67:if(r.byte(A.communication)===1&&!f.executing)return setCursor(f,4,-1,r.byte(A.communication+1),2);return r.byte(A.communication)===0;
 case 0x6c:return false;
 case 0x5a:case 0x5b:{if(f.flags!==0x800d||f.mainFunction!==0x0803e019||![0x082dabf4,0x082dac03].includes(f.script)||f.executing)return false;const step=r.byte(0x02024493),move=r.half(0x020244e2);if(!move||move>354)return false;return step===1?setCursor(f,4,-1,r.byte(A.communication+1),2):step===0||step===5}
 case 0xf2:return f.flags===4&&f.script===0x082dbda4&&r.byte(A.communication)<2;
 }return true
}
function party(r,base,count){if(count<1||count>6)return null;const slots=[];for(let i=0;i<6;i++){const p=base+100*i,flags=r.byte(p+19)&7;if(i>=count){if(flags)return null;continue}const m=readBattlePartyMon(r,p);if(!m)return null;slots.push(m)}return slots}
// BattleStage.c battleStageMarks: original species gender and EXP tables.
export function battleStageMarks(r,m){if(!validID(m.id)||m.level<1||m.level>100)return {gender:0,progress:0};const info=0x083203cc+28*m.id,ratio=r.byte(info+16),growth=r.byte(info+19);if(growth>5)return {gender:0,progress:0};const gender=ratio===255?0:ratio===254||(m.personality&255)<ratio?2:1;if(m.level===100)return {gender,progress:0};const row=0x0831f72c+4*(101*growth+m.level),first=r.word(row),next=r.word(row+4);return {gender,progress:next>first&&m.experience>first?Math.min(1,(m.experience-first)/(next-first)):0}}
function ownsSlot(f,id,slot){return slot>=0&&slot<6&&!!f.parties[id&1].slots[slot]&&(!(f.flags===0x800d&&(id&1))||Math.floor(id/2)===Math.floor(slot/3))}
function battler(r,f,id){const side=id&1,position=r.byte(A.positions+id),partyIndex=r.half(A.index+2*id),party=f.parties[side].slots,p=A.mons+88*id;if(position!==id||!ownsSlot(f,id,partyIndex))return null;
 const status2=r.word(p+80),status3=r.word(A.status3+4*id),personality=r.word(p+72),trainerID=r.word(p+84),body=r.half(p),matches=party.map((m,i)=>m&&ownsSlot(f,id,i)&&m.personality===personality&&m.trainerID===trainerID?i:-1).filter(i=>i>=0);if(matches.length!==1)return null;const slot=matches[0],member=party[slot];if(member.id!==body||(slot!==partyIndex&&f.opcode!==0x4d)||status2&(1<<21)||status2&(1<<24))return null;
 const m={id:body,national:member.national,name:member.name,nickname:member.nickname,personality,trainerID,experience:r.word(p+68),status:r.word(p+76),level:r.byte(p+42),hp:r.half(p+40),maxHP:r.half(p+44),item:r.half(p+46),moves:[]},ability=r.byte(p+32),type1=r.byte(p+33),type2=r.byte(p+34),stages=Array.from({length:8},(_,i)=>r.byte(p+24+i));
 for(let i=0;i<4;i++){const move=moveInfo(r,r.half(p+12+2*i),r.byte(p+36+i),r.byte(p+59)>>>(2*i));if(!move)return null;m.moves.push(move)}
 if(!validMon(m)||ability>77||type1>17||type2>17||stages.some(v=>v>12)||m.national===351)return null;
 m.marks=battleStageMarks(r,m);return{position,side,partyIndex,slot,absent:!!(r.byte(A.absent)&(1<<id)),mon:m,ability,type1,type2,stages,status2,status3,command:-1,stringID:-1,animation:-1,argument:0,barDamage:0,shownHP:-1}
}
const playerFns={0x0805c005:[18],0x0805c115:[20],0x08057459:[47,25],0x08057555:[4],0x080586f9:[55],0x080587b1:[55],0x08058845:[7],0x0805887d:[8],0x080588b5:[9],0x08058925:[47],0x0805896d:[47],0x08058b41:[47],0x08058edd:[5],0x08058fc1:[5],0x0805902d:[5],0x08059131:[24],0x080591a1:[25],0x080596a9:[10],0x0805b465:[6],0x08059745:[6],0x0805991d:[12,13],0x08059959:[41],0x08059d61:[26,27],0x08059d91:[52],0x0805bdfd:[15],0x0805ce39:[48]};
const foeFns={0x0805f161:[47],0x0805f2a9:[47],0x0805f2f1:[47],0x0805f561:[47],0x0805f1d1:[7],0x0805f209:[8],0x0805f241:[9],0x0805f995:[4],0x0805fa71:[24],0x0805fac5:[10],0x08061605:[6],0x0805fb09:[6],0x0805fb95:[41],0x0805fc11:[5],0x0805fc81:[5],0x0805fd01:[5],0x0805fdf1:[5],0x0805feb9:[26,27],0x0805fee9:[52],0x08061db1:[15],0x08062a2d:[48]};
function shownHP(r,id){const data=r.word(A.spriteData);if(!ram(data,16)||(data&3))return -1;const bars=r.word(data+12);if(!ram(bars,80)||(bars&3))return -1;const p=bars+20*id,most=r.word(p+4)|0,from=r.word(p+8)|0;let now=r.word(p+16)|0;if(most<1||most>714||from<0||from>most)return -1;if(now===-32768)return from;if(now<=0)return 0;if(most<48)now=(now+255)>>>8;return Math.min(now,most)}
function controller(r,f,b,id){const fn=b.controller=r.word(A.controllers+4*id),foe=!!(id&1),dispatch=foe?0x0805f181:0x08057505,noop=foe?0x0805f161:0x08057459;
 if(!(f.executing&(1<<id)))return fn===dispatch||fn===noop;
 const p=A.buffer+512*id,cmd=b.command=r.byte(p);const trainerSpeech=foe&&f.outcome===1&&f.mainFunction===0x0803dcd9&&(f.flags===0x800d&&[8,9].includes(cmd)||f.flags===0x0d&&id===1&&f.script===0x082da948&&cmd===8);if(cmd>56||b.absent&&!trainerSpeech||!foe&&[21,22].includes(cmd))return false;
 switch(cmd){case 16:case 17:b.stringID=r.half(p+2);if(fn===dispatch)break;if(fn!==(foe?0x0805fb7d:0x080597b5)||f.printerOwner>=0)return false;f.printerOwner=id;break;
 case 13:b.argument=r.byte(p+1);break;
 case 15:b.animation=packed16(r,p+1);b.argument=r.byte(p+3);if(b.animation<1||b.animation>354)return false;break;
 case 52:b.animation=r.byte(p+1);b.argument=r.half(p+2);if(b.animation>22)return false;break;
 case 24:b.barDamage=(r.half(p+2)<<16)>>16;b.shownHP=shownHP(r,id);break;
 }
 if(fn===dispatch)return true;if(fn===(foe?0x0805fb7d:0x080597b5))return f.printerOwner===id;
 if(!foe){
  if(fn===0x08057589)return cmd===18&&setCursor(f,1,id,r.byte(A.actions+id),4);
  if(fn===0x08057bfd||fn===0x08058139||fn===0x08057825){if(cmd!==20)return false;const slot=r.byte(A.moves+id);if(slot>=4||!b.mon.moves[slot].id)return false;f.moveSlot=slot;
   for(let i=0;i<4;i++){const m=b.mon.moves[i];if(m.id!==r.half(p+4+2*i))return false;m.pp=r.byte(p+12+i);m.maxPP=r.byte(p+16+i);if(m.pp>m.maxPP||m.maxPP>64)return false}
   if(fn===0x08057bfd)return setCursor(f,2,id,slot,4);
   const to=r.byte(A.selection);if(fn===0x08057825)return f.count===4&&to<4&&!(r.byte(A.absent)&(1<<to))&&setCursor(f,3,id,to,f.count);if(to>=4||!b.mon.moves[to].id||!setCursor(f,2,id,to,4))return false;f.reorder={from:slot,to,moves:b.mon.moves.map(m=>m.id)};return true
  }if(fn===0x080599d5)return cmd===19&&setCursor(f,4,id,r.byte(A.selection),2)
 }return (foe?foeFns:playerFns)[fn]?.includes(cmd)??false
}
function windowCaption(r,f){if(f.menu===1){f.text=label(r,A.display,64);return f.text!==null}if(f.menu===2||f.menu===3)return true;
 const base=A.printer,end=r.word(base),owned=f.printerOwner>=0,active=r.byte(base+27)===1,step=r.byte(base+28),speech=f.trainer&&f.outcome===1&&f.mainFunction===0x0803dcd9&&f.script===0x082da94c&&f.printerOwner===0&&f.battlers[0].stringID===12,limit=speech?A.flags-A.display:300;
 if(!owned&&f.mainFunction===0x0803be75&&Array.from({length:f.count/2},(_,i)=>2*i).some(id=>[18,20].includes(r.byte(A.buffer+512*id))))return true;
 if(!owned&&r.word(A.display)===0xbfcad3ce&&r.word(A.display+4)===0x0106fcba)return true;
 if(end<A.display||end>A.display+limit||r.byte(base+4)!==0||r.byte(base+5)!==1)return !owned;
 if(!owned&&(active||end===A.display||r.byte(end-1)!==255||r.half(A.display)===0x02fc))return true;
 if(step>6||r.byte(base+27)>1)return false;let text='',ended=false;
 for(let p=A.display;p<end;){let ch=r.byte(p++);if(ch===255){if(p!==end)return !owned;ended=true;break}if(ch===251){if(p<end||step!==2)text='';continue}if(ch===250){if(p===end&&[3,4].includes(step))continue;const line=text.indexOf('\n');if(line<0)return false;text=text.slice(line+1);ch=254}
  if(ch===252){if(p===end)return false;const skip=({1:1,2:1,3:1,5:1,8:1,4:3,9:0,10:0,23:0,24:0,11:2,16:2})[r.byte(p++)];if(skip===undefined||p+skip>end)return false;p+=skip;continue}
  const g=glyph(ch);if(g===null)return false;text+=g;if(text.length>=512)return false
 }if(ended===active)return false;f.text=text;f.textOffset=end-A.display;f.printerStep=step;f.printing=active;f.waiting=active&&[1,2,3].includes(step);let n=0;while(n<limit&&r.byte(A.display+n)!==255)n++;if(speech&&n===limit)return false;f.textLength=n;return true
}
// CaptureReturn.h: the registration portrait must be both the matching
// cartridge capture identity and the hardware OAM sprite, not the script alone.
export function captureReturn(r,f){
 if(f.count!==2||f.flags!==4)return false;
 const exiting=f.outcome===7&&[0x0803de41,0x0803df71].includes(f.mainFunction);
 if(!exiting&&(f.script<0x082dbda5||f.script>0x082dbdc9))return false;
 const task=0x03005e00,sprite=0x02020630,oam=0x07000000,m=f.battlers[1].mon;
 if(r.word(task)!==0x080c012d||r.byte(task+4)||r.half(task+10)!==m.national||r.word(task+32)!==m.trainerID||r.word(task+36)!==m.personality||r.half(0x04000000)!==0xb940||r.word(oam)!==0xc0580030||r.half(oam+4))return false;
 return exiting&&f.mainFunction===0x0803df71||r.word(sprite+28)===0x080c01cd&&(r.byte(sprite+62)&5)===1&&r.word(sprite+32)===0x00500078
}
export function observeSingleBattle(r,digest){return observeLocalBattle(r,digest,false)}
export function observeLocalBattle(r,digest,paired=false){
 if(!r||digest!==EMERALD_SHA1||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb||r.word(A.callback)!==0x08038421||r.byte(0x080000bc)!==0)return null;
 const flags=r.word(A.flags);const count=paired?4:2;if(!(paired?[0x0d,0x800d]:[4,12]).includes(flags)||r.byte(A.count)!==count)return null;
 const executing=r.word(A.execution);if((executing|r.byte(A.absent))>>>count)return null;const outcome=r.byte(A.outcome);if(outcome>10)return null;
 const save=r.word(A.save),f={phase:paired?'paired-battle':'single-battle',frame:r.frame,neutral:!(r.half(0x030022ec)&255),flags,trainer:!!(flags&8),origin:ram(save,6)&&!(save&3)?r.half(save+4):-1,terrain:r.byte(A.flags+4),item:r.half(0x02024208),count,mainFunction:r.word(A.main),executing,outcome,script:0,opcode:-1,menu:0,owner:-1,cursor:-1,moveSlot:-1,printerOwner:-1,text:'',textOffset:0,textLength:0,printing:false,waiting:false,opponent:null,parties:[],battlers:[]};
 if(!script(r,f))return null;if(f.trainer){f.opponent=trainer(r,r.half(A.trainer));if(!f.opponent)return null}
 if(flags===0x800d){f.opponentB=trainer(r,r.half(0x02038bcc));if(!f.opponentB||f.opponentB.id===f.opponent.id||f.opponent.partySize>3||f.opponentB.partySize>3)return null}
 for(let side=0;side<2;side++){const count=side?(f.opponent?.partySize??1)+(f.opponentB?.partySize??0):r.byte(A.playerCount);let slots;
 if(side&&f.opponentB){slots=Array(6).fill(null);for(let i=0;i<6;i++){const owner=i<3?f.opponent:f.opponentB,slot=i%3,p=A.enemy+100*i;if(slot>=owner.partySize){if(r.byte(p+19)&7)return null;continue}const mon=readBattlePartyMon(r,p);if(!mon)return null;const tr=A.trainerTable+40*owner.id,stride=r.byte(tr)&1?16:8,entry=r.word(tr+36)+stride*slot;if(r.half(entry+2)!==mon.level||r.half(entry+4)!==mon.id)return null;slots[i]=mon}}
 else slots=party(r,side?A.enemy:A.player,count);
 if(!slots)return null;f.parties.push({count,slots,conditions:r.half(A.conditions+2*side)})}
 for(let i=0;i<count;i++){const b=battler(r,f,i);if(!b||!controller(r,f,b,i)||i>=2&&!b.absent&&!f.battlers[i-2].absent&&b.slot===f.battlers[i-2].slot)return null;f.battlers.push(b)}
 f.attacker=r.byte(A.attacker);if(f.attacker>=count)f.attacker=-1;f.target=r.byte(A.target);if(f.target>=count)f.target=-1;f.move=r.half(A.move);f.chosenMove=r.half(A.move+2);f.resultFlags=r.byte(A.result);f.criticalMultiplier=r.byte(A.critical);f.hitMarker=r.word(A.hitMarker);f.damage=r.word(A.damage)|0;
 if(f.printerOwner>=0&&f.battlers[f.printerOwner].stringID===4&&(f.move<1||f.move>354||f.attacker<0))return null;
 f.captureReturn=captureReturn(r,f);return windowCaption(r,f)?f:null
}
// Native battleEvents uses consecutive verified frames, not inferred outcomes.
export function singleBattleEvents(before,now){if(!before||!now||now.frame!==before.frame+1||now.flags!==before.flags||now.opponent?.id!==before.opponent?.id)return[];const out=[],add=(kind,actor,target,value,previous)=>out.push({kind,actor,target,value,previous});
 for(let i=0;i<2;i++){const a=before.battlers[i],b=now.battlers[i],old=a.mon,m=b.mon;if(b.command!==-1&&['command','stringID','animation','argument','barDamage'].some(k=>a[k]!==b[k]))add('command',i,-1,b.command,a.command);
 if(now.printerOwner===i&&b.stringID===4&&(before.printerOwner!==i||a.stringID!==4||now.textOffset<before.textOffset))add('move',now.attacker,now.target,now.move,0);
 if(a.slot!==b.slot||m.personality!==old.personality||m.trainerID!==old.trainerID){add('switch',i,-1,b.slot,a.slot);continue}
 if(old.hp!==m.hp){add('hp',i,-1,m.hp,old.hp);if(!m.hp)add('faint',i,-1,0,old.hp)}
 if(old.status!==m.status||a.status2!==b.status2||a.status3!==b.status3)add('status',i,-1,m.status,old.status);if(a.stages.some((v,j)=>v!==b.stages[j]))add('stages',i,-1,0,0);if(old.moves.some((v,j)=>v.id!==m.moves[j].id||v.pp!==m.moves[j].pp))add('moves',i,-1,0,0);if(old.level!==m.level)add('level',i,-1,m.level,old.level)
 }if(now.menu!==before.menu||now.owner!==before.owner)add('menu',now.owner,-1,now.menu,before.menu);else if(now.cursor!==before.cursor)add('cursor',now.owner,-1,now.cursor,before.cursor);if(now.waiting&&!before.waiting)add('wait',now.printerOwner,-1,now.printerStep,0);if(now.outcome&&now.outcome!==before.outcome)add('outcome',-1,-1,now.outcome,before.outcome);return out
}
