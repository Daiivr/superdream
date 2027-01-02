import {observeMatchDirectory,matchDirectoryKey} from './emerald-match-call.mjs';
// Direct translation of MatchCall.c mainMenu and matchCallRead's guarded
// power/main branches, plus the ordinary directional input goals.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
const RAM=(r,p,n)=>!(p&3)&&p>=0x02000000&&p<=0x02040000-n&&r.valid(p,n);
const TASK=0x03005e00,NAV=0x0203cf40;
const labels=['HOENN MAP','CONDITION','MATCH CALL','RIBBONS','SWITCH OFF'];
function task(r,fn){for(let p=TASK;p<0x03006080;p+=40)if(r.byte(p+4)===1&&r.word(p)===fn)return p;return 0}
export function observeNavMain(r,text){
 const cb=r.word(0x030022c4),save=r.word(0x03005d8c);
 if(![0x081c72bd,0x081c7401].includes(cb)||!RAM(r,save,0x15c4)||r.word(0x080000ac)!==0x45455042||r.byte(0x080000bc)||!(r.byte(save+0x1270+(0x862>>>3))&(1<<(0x862&7))))return null;
 const page={kind:'nav-main',mode:'power',frame:r.frame,cursor:0,rows:[],ready:false,closing:false,forced:false,neutral:!r.half(0x030022ec),message:''};
 if(cb===0x081c72bd)return r.word(0x03000e48)===0x081e0825?page:null;
 const root=r.word(NAV),t=task(r,0x081c742d);if(!t||!RAM(r,root,88))return null;
 const phase=r.half(t+8),handler=r.word(root);if(phase>5)return null;page.ready=phase===3;page.closing=phase===5;page.forced=r.byte(root+8)===1;
 if(!handler&&phase<=1)return page;
 if(handler!==0x081c941d)return observeMatchDirectory(r,text);
 const menu=r.word(root+20);if(!RAM(r,menu,16))return null;
 const type=r.half(menu),fn=r.word(menu+12);if(type>2||![0x081c943d,0x081c9521,0x081c9589,0x081c97bd].includes(fn))return null;
 page.mode='main';page.count=3+type;page.cursor=r.half(menu+2);if(page.cursor>=page.count)return null;page.ready&&=fn!==0x081c97bd&&!page.closing;
 for(let i=0;i<page.count;i++){const p=r.word(0x08620244+type*28+i*4);if(p<0x0862020c||p>0x0862021c||(p&3))return null;const id=(p-0x0862020c)/4;page.rows.push({id,index:i,name:labels[id]})}
 const selected=r.half(menu+4);if(selected!==page.rows[page.cursor].id)return null;const message=text(r,r.word(0x086202d4+4*selected),96);if(!message)return null;page.message=message;return page
}
export function navMainKey(s,t){if(s?.mode!=='main')return matchDirectoryKey(s,t);if(!s?.ready||!s.neutral||s.closing||s.mode!=='main')return 0;if(t.type==='back'){if(s.forced)return 0;const row=s.rows.findIndex(r=>r.id===4);if(row<0)return 0;t={type:'row',index:row}}if(t.type!=='row'||!Number.isInteger(t.index)||t.index<0||t.index>=s.rows.length)return 0;return t.index===s.cursor?1:t.index<s.cursor?64:128}
