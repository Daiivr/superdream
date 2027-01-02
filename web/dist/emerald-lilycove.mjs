// Direct translation of StoreLift.c/.swift and GameCorner.c lotteryDesk / Lottery.swift.
// Original Superdream authors; PolyForm Noncommercial 1.0.0.
// These readers observe the real cartridge. No fabricated tickets, floor states,
// prizes, game memory writes, or shortcuts through the original scripts.
import {readFieldPrinter,observeDialogue} from './emerald-dialogue.mjs';
const CB=0x030022c4,FIELD=0x08085e5d,SAVE=0x03005d8c,PC=0x03000e48,TASK=0x03005e00,BG=0x0600f800,PRINTER=0x020201b0;
const ram=(p,n)=>!(p&3)&&p>=0x02000000&&p<=0x02040000-n,rom=(p,n)=>p>=0x08000000&&p<=0x09000000-n;
const exact=r=>!!r&&r.gameCode==='BPEE'&&r.crc32===0x1f1c08fb&&r.word(CB)===FIELD&&!!r.byte(0x03000f2c);
const task=(r,fn)=>{for(let p=TASK;p<TASK+16*40;p+=40)if(r.byte(p+4)===1&&r.word(p)===fn)return p;return 0};
const liftActions=p=>p.advance?[-1]:p.cursor>=0?[0,1,2,3,4,5]:[];
export function readStoreLift(r,text){
 if(!exact(r))return null;const save=r.word(SAVE);if(!ram(save,22)||r.half(save+4)!==0x160d||(r.half(0x04000000)&0x187)!==0x100||r.half(0x04000008)!==0x1f08||(r.byte(0x02037fdb)&128))return null;
 const pc=r.word(PC),from=r.half(0x020375e2);if(from<4||from>8)return null;
 const s={kind:'store-lift',frame:r.frame,origin:8-from,destination:-1,cursor:-1,progress:0,advance:false,prompt:'',neutral:!r.half(0x030022ec)};
 if(pc===0x082207f8){
  const motor=task(r,0x08139af5),to=r.half(0x020375e4);if(!motor||to<4||to>8||from===to||r.half(save+20)!==((to+12)<<8|13))return null;
  const tick=r.half(motor+12),total=r.half(motor+18);if(!total||tick>=total||r.half(motor+20)!==Number(to<from))return null;s.destination=8-to;s.progress=tick/total;
 }else{
  const page=readFieldPrinter(r);if(r.word(0x02020010)!==0x08011500||r.word(0x02020014)!==0x00080f04||r.word(BG+40)!==0xe215e214||r.half(BG+5*64+58)!==0xe21c||!page||page.text.length>=256)return null;s.prompt=page.text;
  const message=r.word(BG+14*64)===0xf203f201&&r.word(BG+15*64+4)===0xf195f194&&r.word(BG+19*64)===0xfa03fa01;
  if(pc===0x08220642){const printing=!!r.byte(PRINTER+27);if(r.byte(0x0202001c)!==255||printing&&!task(r,0x08098155)||!message&&(!printing||s.prompt))return null;s.advance=printing&&r.byte(PRINTER+28)===2}
  else{
   const multi=task(r,0x080e2059);if(!message||r.byte(PRINTER+27)||pc!==0x0822068f+12*s.origin||r.byte(pc-6)!==0x70||r.byte(pc-3)!==57||r.byte(pc-2)!==s.origin||r.half(0x020375f0)!==255||r.word(0x0202001c)!==0x05010100||r.word(0x02020020)!==0x00640f0c||r.half(0x0203cd94)!==0x0205||r.byte(0x0203cd92)>5)return null;
   if(!multi){if(r.half(BG)===0xe214||r.byte(0x0203cd92)!==s.origin)return null}
   else if(r.word(multi+20)!==0x00390002)return null;
   else if(!r.byte(0x02039f90)){if(r.word(BG)!==0xe215e214||r.half(BG+13*64+12)!==0xe21c)return null;s.cursor=r.byte(0x0203cd92)}
  }
 }
 const entry=0x0858b760+57*8,actions=r.word(entry);if(r.word(entry+4)!==6||!rom(actions,48))return null;const labels=[];for(let i=0;i<6;i++){const p=r.word(actions+8*i),name=rom(p,32)?text(r,p,32):null;if(!name)return null;labels.push(name)}
 s.labels=labels;s.actions=liftActions(s);s.position=s.destination<0?s.origin:s.origin+(s.destination-s.origin)*s.progress;s.ledger=s.destination<0?labels[s.origin]:labels[s.origin]+'  →  '+labels[s.destination];return s;
}
export class StoreLiftClock{
 constructor(){this.reset()}
 reset(){this.page=null;this.target=null;this.release=false;this.remaining=0}
 observe(r,text){const s=readStoreLift(r,text);if(!s){this.reset();return null}if(this.page?.origin!==s.origin||s.cursor<0&&!s.advance){this.target=null;this.release=false}return this.page=s}
 select(row){if(!this.page?.actions.includes(row))return false;this.target=row;this.remaining=6;this.release=false;return true}
 input(pad=0){const p=this.page;if(!p||pad||this.remaining<=0){this.target=null;this.release=false;return pad}if(this.release){this.release=false;return pad}if(this.target===null)return pad;this.remaining--;if(this.target===p.cursor){this.target=null;return 1}if(this.target>=0&&p.cursor>=0){this.release=true;return this.target>p.cursor?128:64}return pad}
}
export function lotteryDesk(r){if(!exact(r))return null;const save=r.word(SAVE);if(!ram(save,8)||r.half(save+4)!==0x100d)return null;
 const pc=r.word(PC),caller=r.word(PC+4),depth=r.byte(PC-8),inside=v=>v>=0x0821f69c&&v<=0x0821f82e;if(!inside(depth?caller:pc))return null;
 const s={number:-1,matching:-1,prize:0,picking:false,checking:false,dormant:false};
 if(!depth){s.picking=pc===0x0821f6cf;s.checking=pc>=0x0821f6ec&&pc<=0x0821f708;s.dormant=true;if(s.checking)s.number=r.half(0x020375e8);return s}
 if(caller===0x0821f6e2){const end=r.word(PRINTER);if(end>=0x02021fc4+31&&end<=0x02021fc4+160&&r.byte(0x02021fc4+32)===0xfb)s.number=r.half(0x020375e8)}
 else if(caller>=0x0821f720&&caller<=0x0821f767||caller===0x0821f7a9||caller===0x0821f7b7){const rank=r.half(0x020375e0);if(rank>4)return null;s.number=r.half(0x020375e8);s.matching=rank?rank+1:0;if(rank)s.prize=r.half(0x020375e2)}
 return s
}
export class LotteryClock{
 constructor(){this.reset()}
 reset(){this.page=null;this.gap=0;this.selection=null;this.release=false;this.timeout=0}
 observe(r){const t=lotteryDesk(r);if(!t){this.reset();return null}const dialogue=observeDialogue(r),valid=!!dialogue&&!dialogue.blank;
  if(valid)this.gap=0;else if(++this.gap>4||!this.page){this.reset();return null}
  const prompt=valid?dialogue.text:this.page.prompt,choice=valid?dialogue.choice:-1,enabled=valid&&!t.dormant&&(choice<0?dialogue.waiting:dialogue.ready);
  if(!enabled||this.page?.prompt!==prompt){this.selection=null;this.release=false}
  return this.page={kind:'lottery',frame:r.frame,prompt,choice,...t,enabled,digits:t.number<0?'·····':String(t.number).padStart(5,'0'),neutral:!r.half(0x030022ec)};
 }
 select(i){if(!this.page?.enabled||!(i===0||this.page.choice>=0&&i===1))return false;this.selection=i;this.timeout=12;return true}
 input(pad=0){const p=this.page;if(!p||this.selection===null)return pad;if(!p.enabled||pad||this.timeout<=0){this.selection=null;this.release=false;return pad}this.timeout--;if(this.release){this.release=false;return pad}if(p.choice>0&&this.selection===0){this.release=true;return 64}const val=this.selection===0?1:2;this.selection=null;return val}
}
