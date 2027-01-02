// Original Superdream Emerald.c fieldDialogueRead/emeraldPrinterText and
// DialogueSession.swift. Copyright 2026 Anshu Chimala and contributors;
// PolyForm Noncommercial 1.0.0. Ordinary field windows, exact Yes/No and native Dewford ferry and Rydel bicycle choice.
const base=0x02021fc4,printer=0x020201b0,bg=0x0600f800,frame=bg+14*64;
const taskMsg=0x08098155,taskYes=0x080e215d,taskMulti=0x080e2059;
const glyphs={0:' ',6:'É',0x1b:'é',0x2d:'&',0x2e:'+',0x35:'=',0x36:';',0x51:'¿',0x52:'¡',0x53:'PK',0x54:'MN',0x5b:'%',0x5c:'(',0x5d:')',0x68:'â',0x6f:'í',0x79:'↑',0x7a:'↓',0x7b:'←',0x7c:'→',0xab:'!',0xac:'?',0xad:'.',0xae:'-',0xaf:'·',0xb0:'…',0xb1:'“',0xb2:'”',0xb3:'‘',0xb4:'’',0xb5:'♂',0xb6:'♀',0xb7:'₽',0xb8:',',0xb9:'×',0xba:'/',0xef:'▶',0xf0:':',0xf1:'Ä',0xf2:'Ö',0xf3:'Ü',0xf4:'ä',0xf5:'ö',0xf6:'ü',0xfe:'\n'};
const activeTask=(r,fn)=>{for(let i=0;i<16;i++){const p=0x03005e00+40*i;if(r.byte(p+4)===1&&r.word(p)===fn)return p}return 0};
const fieldWindow=r=>r.word(0x030022c4)===0x08085e5d&&!!r.byte(0x03000f2c)&&(r.half(0x04000000)&0x180)===0x100&&r.half(0x04000008)===0x1f08;
function overlay(r,yes,rows,menu=0){for(let y=0;y<rows;y++)for(let x=0;x<30;x+=2){if((yes||menu===2)&&y>=8&&x>=20&&x<=26)continue;if(menu===1&&y>=6&&x>=20)continue;if(r.word(bg+64*y+2*x)&0x03ff03ff)return false}return true}
export function readFieldPrinter(r){const cursor=r.word(printer),step=r.byte(printer+28),active=r.byte(printer+27)===1;if(cursor<base||cursor>base+1000||r.half(printer+4)!==0x0100||step>6)return null;let text='',ended=false;
 for(let p=base;p<cursor;){let c=r.byte(p++);if(c===0xff){if(p!==cursor)return null;ended=true;break}if(c===0xfb){if(p<cursor||step!==2)text='';continue}if(c===0xfa){if(p===cursor&&(step===3||step===4))continue;const drop=text.indexOf('\n');if(drop<0)return null;text=text.slice(drop+1);c=0xfe}if(c===0xfc){if(p===cursor)return null;const k=r.byte(p++),skip=[1,2,3,5,8].includes(k)?1:k===4?3:[9,10,23,24].includes(k)?0:[11,16].includes(k)?2:-1;if(skip<0||p+skip>cursor)return null;p+=skip;continue}if(c===0xfe&&text.includes('\n'))return null;const g=c>=187&&c<=212?String.fromCharCode(c-187+65):c>=213&&c<=238?String.fromCharCode(c-213+97):c>=161&&c<=170?String.fromCharCode(c-161+48):glyphs[c];if(g==null)return null;text+=g;if(text.length>=512)return null}
 return active||ended?{text,step,active}:null}
// Emerald.c scriptedWindow / fieldScriptMenu: all the native script, map,
 // visible frame, task and window checks must agree before replacing video.
export function ferryMenu(r){
 if(r.word(0x03000e48)!==0x081e9528||r.half(r.word(0x03005d8c)+4)!==0x0b00||r.word(bg+6*64+40)!==0xe215e214||r.word(bg+13*64+56)!==0xe21ce21b||!activeTask(r,taskMulti))return 0;
 return r.word(0x02020010)===0x08071500&&r.word(0x02020014)===0x00640f06&&r.byte(0x0203cd94)===2&&r.byte(0x0203cd92)<=2?1:0;
}
// Exact Rydel script PC, field map, native choice border, window shape and task.
export function bicycleMenu(r){
 if(r.word(0x03000e48)!==0x0820ec21||r.half(r.word(0x03005d8c)+4)!==0x010a||r.word(bg+8*64+40)!==0xe2140000||r.word(bg+13*64+52)!==0xe21ce21b||!activeTask(r,taskMulti))return 0;
 return r.word(0x02020010)===0x05091600&&r.word(0x02020014)===0x00640f04&&r.byte(0x0203cd94)===1&&r.byte(0x0203cd92)<=1?2:0;
}
export function observeDialogue(r){
 if(!fieldWindow(r))return null;
 const multi=activeTask(r,taskMulti),menu=ferryMenu(r)||bicycleMenu(r);if(multi&&!menu)return null;
 const task=activeTask(r,taskYes),hasFrame=r.word(frame)===0xf203f201&&r.word(frame+68)===0xf195f194&&r.word(frame+5*64)===0xfa03fa01;
 if(!hasFrame){if(menu)return null;const blank=!(r.word(frame)&0x03ff03ff)&&overlay(r,false,20);if(!blank)return null;for(let i=0;i<16;i++){const p=0x03005e00+i*40;if(r.byte(p+4)&&![0x080ab1b1,0x0809d88d,0x0809e639,0x0809d909,0x080d3661,taskMsg].includes(r.word(p)))return null}return{kind:'dialogue',frame:r.frame,text:'',choice:-1,waiting:false,ready:false,neutral:false,blank:true}}
 const page=readFieldPrinter(r);if(!page||page.active&&!activeTask(r,taskMsg)||!overlay(r,!!task,14,menu)||menu&&(page.active||task))return null;const choice=task||menu?r.byte(0x0203cd92):-1;if(task&&(page.active||choice>1||r.byte(0x0203cd91)!==1))return null;
 return{kind:'dialogue',frame:r.frame,text:page.text,choice,cursor:choice,waiting:choice<0&&(!page.active||[1,2,3].includes(page.step)),menu,ready:choice<0||!!menu||!!task&&r.half(task+12)>=5,neutral:!(r.half(0x030022ec)&255),labels:choice>=0?(menu===1?['Petalburg','Slateport','Exit']:menu===2?['Mach','Acro']:['Yes','No']):[],count:choice>=0?(menu===1?3:2):0}
}
export function dialogueKey(s,target){if(!s?.ready||!s.neutral||s.blank)return 0;if(s.choice<0)return target.type==='continue'?1:0;if(target.type!=='row'||target.index<0||target.index>=s.count)return 0;return target.index===s.choice?1:target.index<s.choice?64:128}
export function dialogueLayout(w,h,landscape=true){const side=landscape?Math.min(158,w*.225):0,width=Math.min(620,w-2*side-12),height=width<420?84:96,bottom=h-(landscape?5:12),base=Math.min(20,Math.max(15,(width-60)/21)),font=Math.min((height-32)/2,base);return{width,height,x:(w-width)/2,y:bottom-height-62,font}}

// DialogueHUD.arrangeButtons: native three-port ribbon widths and stagger.
export function dialogueButtons(width,count){
 if(count===3){const line=Math.min(428,width),port=Math.floor(line*.38),start=(width-line)/2;return [[start,3,port,56],[start+port,1,port,56],[start+2*port,0,line-2*port,56]]}
 return [[width-204,3,100,56],[width-104,0,100,56]];
}
