// Source port: Emerald TrainerCard.c / TrainerCard.swift and SavePrompt.c /
// SavePrompt.swift, Copyright 2026 Anshu Chimala and contributors.
// PolyForm Noncommercial 1.0.0. Only read validated local cartridge state.
const TASK=0x03005e00,CB=0x030022c4,START=0x03005df4,ROW=0x0203760e,WIN=0x02020004,CARD=0x02039ce8;
const ram=(p,n)=>p>=0x02000000&&p<=0x02040000-n&&!(p&3);
const selectedStart=(r,id)=>{const count=r.byte(ROW+1),idx=r.byte(ROW);return r.word(0x030022c0)===0x08085e05&&r.byte(0x03000f2c)&&r.word(START)===r.word(0x08510544+id*8)&&count>=5&&count<=8&&idx<count&&r.byte(ROW+2+idx)===id&&r.byte(ROW+1+count)===7};
const activeTask=(r,fn,from=0)=>Array.from({length:16-from},(_,i)=>TASK+(i+from)*40).find(p=>r.byte(p+4)&&r.word(p)===fn);
const returning=(r)=>{const cb=r.word(CB),stage=r.byte(0x030026f8),after=r.word(0x03005db0);return selectedStart(r,4)&&(cb===0x08086195?!stage&&!after&&r.word(TASK)===0x080c2761:cb===0x080860f5&&stage<=3&&([0x080af6a5,0x0809fa01].includes(after)||!after&&stage===3&&activeTask(r,0x080af661)))};
export function observeTrainerCard(r,menuText){
 const cb=r.word(CB),p=r.word(CARD),loading=cb===0x080c2c81,step=r.byte(0x030026f8);
 if(!p&&returning(r))return{kind:'trainer-card',transition:true,ready:false,neutral:false};
 if(![0x080c2c81,0x080c2711].includes(cb)||!ram(p,0x7ca8)||r.word(p+0x530)!==0x08086195||r.byte(p+5))return null;
 if(loading&&(step>11||!selectedStart(r,4)||r.byte(p)))return null;
 if((!loading||step)&&(!r.byte(TASK+4)||r.word(TASK)!==0x080c2761))return null;
 const card=p+0x534,phase=r.byte(p),save=r.word(0x03005d90),name=menuText(r,card+0x30,7,{trainer:true});
 if(phase>14||phase===9||r.byte(card+0x38)!==3||r.byte(card)>1||r.byte(card+1)>4||r.byte(p+8)>1||!ram(save,0x14)||!name)return null;
 let flags=0,hasDex=!!r.byte(p+10),badges=0;
 if(loading&&!step){const world=r.word(0x03005d8c);if(!ram(world,0x4000))return null;flags=world+0x1270;hasDex=!!(r.byte(flags+(0x861>>3))&2)}
 for(let i=0;i<8;i++){const bit=flags?(r.byte(flags+((0x867+i)>>3))>>((0x867+i)%8))&1:r.byte(p+0x11+i);if(bit>1)return null;badges|=bit<<i}
 const turning=phase===12||phase===13,flip=turning?activeTask(r,0x080c4961,1):0,fold=flip?r.half(flip+10):0;if(fold>77)return null;
 const title=menuText(r,0x085ecfab,32)||'TRAINER CARD',suffix=menuText(r,0x085ecfa8,24)||"’s TRAINER CARD";
 const categories=[0x085ecfb8,0x085ecfcd,0x085ed010,0x085ed085,0,0x085ed0b6].map((a,i)=>a?menuText(r,a,40):'CONTEST WINS WITH FRIENDS');if(categories.some(t=>!t))return null;for(let i=0;i<categories.length;i++){categories[i]=categories[i].replace('W/','WITH ').toLowerCase().replace(/^./,c=>c.toUpperCase())}categories[0]='Hall of Fame debut';
 return{kind:'trainer-card',frame:r.word(0x030022e0),ready:phase===10||phase===11,neutral:!r.half(0x030022ec),back:!!r.byte(p+8),turning,closing:phase===14,light:phase<8?0:r.half(0x05000062)&31,fold,colon:!r.byte(p+7),card:{name,title,suffix,categories,money:r.word(card+0x24),trainerID:r.half(card+14),caught:r.half(card+12),hours:Math.min(999,r.half(save+14)),minutes:Math.min(59,r.byte(save+16)),debutHours:r.half(card+6),debutMinutes:r.half(card+8),debutSeconds:r.half(card+10),wins:r.half(card+0x14),losses:r.half(card+0x16),trades:r.half(card+0x20),blocks:r.half(card+0x1e),contests:r.half(card+0x1c),points:r.half(card+0x62),stars:r.byte(card+1),female:!!r.byte(card),hasDex,badges}};
}
const win=(r,id,shape,tiles)=>id<32&&r.word(WIN+12*id)===shape&&r.word(WIN+12*id+4)===tiles&&ram(r.word(WIN+12*id+8),(shape>>>24)*(tiles&255)*32);
const SAVE=0x0203761c,STRING=0x02021fc4,PRINTER=0x020201b0,YESNO=0x0203cd9f,MENU=0x0203cd90;
const sources={question:0x082c87b4,overwrite:0x082c87d5,writing:0x082c8810,saved:0x082c8832,warning:0x082c8845,error:0x082c892a};
function saveRecord(r,text){
 const world=r.word(0x03005d8c),trainer=r.word(0x03005d90),section=r.byte(0x0203732c);if(!ram(world,0x1380)||!ram(trainer,0x60)||section>212)return null;
 let place=section===0x56?0x085ec9d8:section===0x57?0x085ec9d2:r.word(0x085a147c+8*section+4);
 if(place<0x08000000||!r.valid(place,64))return null;
 const fields=[text(r,place,64),text(r,trainer,8,{trainer:true}),text(r,0x085ee6e2,5),text(r,0x085eed26,7),text(r,0x085eed2d,7),text(r,0x085eed34,8),text(r,0x085eed3c,5),text(r,0x085ee491,7)];if(fields.some(x=>!x))return null;
 const [location,name,title,player,badgeLabel,dex,time,answers]=fields,hours=r.half(trainer+14),minutes=r.byte(trainer+16);if(hours>999||minutes>59)return null;
 const flags=world+0x1270;let badges=0,owned=-1;for(let i=0x867;i<=0x86e;i++)badges+=(r.byte(flags+(i>>3))>>(i%8))&1;
 if(r.byte(flags+(0x861>>3))&2){const national=r.byte(trainer+0x1a)===0xda;owned=0;for(let i=0;i<(national?386:202);i++){const id=national?i:r.half(0x0831dfb8+2*i)-1;if(id<0||id>=386)return null;owned+=(r.byte(trainer+0x28+(id>>3))>>(id%8))&1}}
 const choices=answers.split(/\s+/);if(choices.length!==2)return null;return{location,name,title,player,badgeLabel,dex,time,choices,hours,minutes,badges,owned,leftIsA:r.byte(trainer+19)===2}
}
const glyph=b=>b>=187&&b<=212?String.fromCharCode(65+b-187):b>=213&&b<=238?String.fromCharCode(97+b-213):({0:' ',0x1b:'é',0xab:'!',0xac:'?',0xad:'.',0xb0:'…',0xb4:'’',0xb8:',',0xfe:'\n',0xfa:'\n'})[b];
function saveMessage(r,mode,record){
 let source=sources[mode],cursor=r.word(PRINTER),step=r.byte(PRINTER+28),active=r.byte(PRINTER+27)===1;
 if(cursor<STRING||cursor>STRING+256||r.half(PRINTER+4)!==0x100||r.byte(PRINTER+27)>1||![0,2,3,4].includes(step))return null;
 const data=mode==='writing'&&!active?source:STRING;let start=STRING,second=0,end=0,p=STRING;
 if(mode==='saved'){if(r.half(source)!==0x01fd)return null;source+=2;let name=r.word(0x03005d90);while(p<STRING+7&&r.byte(name)!==255)if(r.byte(p++)!==r.byte(name++))return null}
 const body=p;
 for(;p<STRING+256;p++,source++){let b=r.byte(data+p-STRING);if(b!==r.byte(source))return null;if(b===255)break;if(end)continue;
  if(b===0xfe){if(second)return null;second=p+1}else if(b===0xfb||b===0xfa){if(cursor<=p||cursor===p+1&&step)end=p;else if(b===0xfb){start=p+1;second=0}else{if(!second)return null;start=second;second=p+1}}
 }
 if(p===STRING+256||cursor>p+1||!active&&cursor!==p+1)return null;if(!end)end=p;if(end<start||end-start>80||cursor<start)return null;
 if(step&&(!active||cursor!==end+1||r.byte(end)!==(step===2?0xfb:0xfa)))return null;
 let revealed=Math.min(cursor,end)-start,message='';if(mode==='saved'){message=record.name;start=body}
 for(let i=start;i<end;i++){const ch=glyph(r.byte(data+i-STRING));if(ch===undefined)return null;message+=ch}
 return{message,revealed,waiting:step===2||step===3};
}
export function observeSavePrompt(r,text){
 if(r.word(CB)!==0x08085e5d||!r.byte(0x03000f2c)||(r.half(0x04000000)&0x180)!==0x100||r.half(0x04000008)!==0x1f08)return null;
 const owner=r.word(START),count=r.byte(ROW+1),idx=r.byte(ROW);
 // Only ordinary local Start SAVE. Facility and link prompts remain Classic.
 if(![0x0809fcfd,0x0809fe29,0x0809fe45].includes(owner)||count<5||count>8||idx>=count||r.byte(ROW+2+idx)!==5||r.byte(ROW+1+count)!==7||!win(r,0,0x1b0f0200,0x01940f04))return null;
 for(let i=1;i<count;i++)if(r.byte(ROW+2+i)<=r.byte(ROW+1+i))return null;
 const task=activeTask(r,0x0809fa35);if(!task||!r.half(task+8))return null;
 const record=saveRecord(r,text);if(!record)return null;let s={kind:'save-prompt',prompt:'opening',frame:r.frame,record,choice:-1,ready:false,neutral:!r.half(0x030022ec),held:r.half(0x030022ec),waiting:false,message:'',revealed:0};
 if(owner!==0x0809fe45)return s;const fn=r.word(SAVE),w=r.byte(0x02037622);
 if(fn===0x080a00a1)return s;
 if(!win(r,w,0x0e010100,record.owned<0?0x00080f08:0x00080f0a)){
  const keys=r.half(0x030022ee);if(![0x080a0109,0x080a01ed].includes(fn)||!(keys&2||keys&1&&r.byte(MENU+2)===1)||w>=32||(r.byte(WIN+w*12)!==255&&!win(r,w,0x07011600,0x01390f00+2*count+2)))return null;return{...s,prompt:'closing'}
 }
 if([0x080a00ed,0x080a0109].includes(fn))s.prompt='question';else if(fn===0x080a017d)return s;
 else if([0x080a01b5,0x080a01d1,0x080a01ed].includes(fn))s.prompt=r.byte(0x020322d4)===1?'warning':'overwrite';
 else if(fn===0x080a0235)return{...s,prompt:'writing'};else if(fn===0x080a024d)s.prompt='writing';
 else if([0x080a02b1,0x080a02d9].includes(fn))s.prompt='saved';else if([0x080a02fd,0x080a0325].includes(fn))s.prompt='error';else return null;
 const message=saveMessage(r,s.prompt,record);if(!message)return null;Object.assign(s,message);
 if([0x080a0109,0x080a01ed].includes(fn)){const cursor=r.byte(MENU+2);if(r.byte(PRINTER+27)||!win(r,r.byte(YESNO),0x05091500,0x01250f04)||r.byte(MENU+1)!==1||cursor>1||r.byte(MENU+3)||r.byte(MENU+4)!==1)return null;s.choice=cursor}
 if(fn===0x080a02d9)s.waiting=r.byte(0x02037620)<60;
 if(fn===0x080a0325)s.waiting=!r.byte(0x02037620);
 s.ready=s.choice>=0||s.waiting;return s;
}
export function recordMenuKey(s,t){
 if(!s.ready||!s.neutral||s.transition)return 0;
 if(s.kind==='trainer-card')return t.type==='flip'?(s.back?2:1):t.type==='back'?(s.back?1:2):0;
 if(t.type==='answer'&&s.choice>=0&&[0,1].includes(t.index))return s.choice===t.index?1:t.index===0?64:128;
 if(t.type==='advance'&&s.waiting)return 1;if(t.type==='back'&&s.choice>=0)return 2;return 0
}
