const assert=require('node:assert/strict');
(async()=>{
 const {readFieldPrinter,observeDialogue,dialogueKey,dialogueLayout}=await import('../dist/emerald-dialogue.mjs'),{MenuChoice}=await import('../dist/emerald-field-menus.mjs');
 const bytes=new Map(),set=(p,n,size)=>{for(let i=0;i<size;i++)bytes.set(p+i,(n>>>(8*i))&255)},read=(p,n)=>Array.from({length:n},(_,i)=>(bytes.get(p+i)||0)*2**(8*i)).reduce((a,b)=>a+b,0),r={byte:p=>read(p,1),half:p=>read(p,2),word:p=>read(p,4),frame:100};
 const base=0x02021fc4,printer=0x020201b0,frame=0x0600f800+14*64;
 set(0x030022c4,0x08085e5d,4);set(0x03000f2c,1,1);set(0x04000000,0x100,2);set(0x04000008,0x1f08,2);set(frame,0xf203f201,4);set(frame+68,0xf195f194,4);set(frame+320,0xfa03fa01,4);
 const text=[0xbb,0xbc,0xfe,0xbd,0xff];text.forEach((v,i)=>set(base+i,v,1));set(printer,base+text.length,4);set(printer+4,0x0100,2);
 assert.equal(readFieldPrinter(r).text,'AB\nC');const s=observeDialogue(r);assert.equal(s.text,'AB\nC');assert.equal(s.waiting,true);assert.equal(dialogueKey(s,{type:'continue'}),1);
 set(0x03005e00,0x080e215d,4);set(0x03005e04,1,1);set(0x03005e0c,5,2);set(0x0203cd91,1,1);const choice=observeDialogue(r);assert.deepEqual(choice.labels,['Yes','No']);assert.equal(dialogueKey(choice,{type:'row',index:1}),128);
 const intent=new MenuChoice();intent.request(choice,{type:'row',index:1},0);assert.equal(intent.step(choice,1),128);assert.equal(intent.step({...choice,choice:1,cursor:1},2),0);assert.equal(intent.step({...choice,choice:1,cursor:1},3),0);assert.equal(intent.step({...choice,choice:1,cursor:1},4),1);
 intent.request(s,{type:'hold',down:true},5);assert.equal(intent.step(s,6),1);assert.equal(intent.step(s,7),1);intent.request(s,{type:'hold',down:false},8);assert.equal(intent.step(s,9),0);
 set(0x0600f800,1,2);assert.equal(observeDialogue(r),null);set(0x0600f800,0,2);set(0x03005e00,0x080e2059,4);assert.equal(observeDialogue(r),null);
 const l=dialogueLayout(900,480);assert.equal(l.width,572);assert.equal(l.height,96);assert.equal(l.x,164);assert.equal(l.y,317);assert.equal(dialogueLayout(630,270).height,84);
 console.log('PASS native printer, strict visible overlay and task ownership, choice direction, held dialogue, landscape layout');
})().catch(e=>{console.error(e);process.exit(1)});
