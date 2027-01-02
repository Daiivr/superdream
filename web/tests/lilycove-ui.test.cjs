const assert=require('node:assert/strict');
(async()=>{
 const {StoreLiftClock,readStoreLift,LotteryClock,lotteryDesk}=await import('../dist/emerald-lilycove.mjs');
 const {liftLayout,stopY,lotteryLayout}=await import('../dist/emerald-lilycove-hud.mjs');
 const bytes=new Map(),r={gameCode:'BPEE',crc32:0x1f1c08fb,frame:1,byte:p=>bytes.get(p)||0,half:p=>r.byte(p)+256*r.byte(p+1),word:p=>(r.half(p)+65536*r.half(p+2))>>>0,valid:()=>true};
 const put=(p,v,n=4)=>{for(let i=0;i<n;i++)bytes.set(p+i,(v>>>(8*i))&255)};
 const BG=0x0600f800,pc=0x03000e48,motor=0x03005e00,save=0x02010000,entry=0x0858b760+57*8,actions=0x08001000,p=0x020201b0,msg=0x02021fc4;
 put(0x030022c4,0x08085e5d);put(0x03000f2c,1,1);put(0x03005d8c,save);put(save+4,0x160d,2);put(0x04000000,0x100,2);put(0x04000008,0x1f08,2);put(0x020375e2,4,2);put(entry,actions);put(entry+4,6);for(let i=0;i<6;i++)put(actions+8*i,0x08002000+i*32);
 const text=(r,p)=>['5F','4F','3F','2F','1F','EXIT'][(p-0x08002000)/32];
 // Native motor: floor display indexes run opposite to menu ordering.
 put(pc,0x082207f8);put(motor,0x08139af5);put(motor+4,1,1);put(0x020375e4,7,2);put(save+20,0x130d,2);put(motor+12,10,2);put(motor+18,40,2);put(motor+20,0,2);
 let lift=readStoreLift(r,text);assert.equal(lift.origin,4);assert.equal(lift.destination,1);assert.equal(lift.position,3.25);assert.deepEqual(lift.actions,[]);
 put(motor+20,1,2);assert.equal(readStoreLift(r,text),null);put(motor+20,0,2);
 // Native printer and multichoice task.
 put(pc,0x0822068f+48);put(0x0822068f+48-6,0x70,1);put(0x0822068f+48-3,57,1);put(0x0822068f+48-2,4,1);
 put(0x02020010,0x08011500);put(0x02020014,0x00080f04);put(BG+40,0xe215e214);put(BG+5*64+58,0xe21c,2);
 put(p,msg+2);put(p+4,0x0100,2);put(msg,187,1);put(msg+1,255,1);put(BG+14*64,0xf203f201);put(BG+15*64+4,0xf195f194);put(BG+19*64,0xfa03fa01);
 put(0x020375f0,255,2);put(0x0202001c,0x05010100);put(0x02020020,0x00640f0c);put(0x0203cd94,0x0205,2);put(0x0203cd92,4,1);put(motor,0x080e2059);put(motor+20,0x00390002);put(BG,0xe215e214);put(BG+13*64+12,0xe21c,2);
 const clock=new StoreLiftClock();lift=clock.observe(r,text);assert.equal(lift.cursor,4);assert.deepEqual(lift.actions,[0,1,2,3,4,5]);assert.equal(clock.select(2),true);assert.equal(clock.input(),64);assert.equal(clock.input(),0);put(0x0203cd92,3,1);clock.observe(r,text);assert.equal(clock.input(),64);assert.equal(clock.input(),0);put(0x0203cd92,2,1);clock.observe(r,text);assert.equal(clock.input(),1);
 put(0x02039f90,1,1);assert.equal(clock.observe(r,text).cursor,-1);assert.equal(clock.select(4),false);
 put(save+4,0x100d,2);put(pc,0x0821f6cf);put(pc-8,0,1);put(0x020375e8,42,2);let t=lotteryDesk(r);assert.equal(t.number,-1);assert.equal(t.picking,true);
 put(pc-8,1,1);put(pc+4,0x0821f6e2);put(p,msg+30);assert.equal(lotteryDesk(r).number,-1);put(p,msg+33);put(msg+32,0xfb,1);assert.equal(lotteryDesk(r).number,42);
 put(pc+4,0x0821f720);put(0x020375e0,2,2);put(0x020375e2,23,2);t=lotteryDesk(r);assert.equal(t.matching,3);assert.equal(t.prize,23);
 put(0x020375e0,5,2);assert.equal(lotteryDesk(r),null);
 const loto=new LotteryClock();loto.page={enabled:true,choice:1};assert.ok(loto.select(0));assert.equal(loto.input(),64);assert.equal(loto.input(),0);loto.page.choice=0;assert.equal(loto.input(),1);loto.page={enabled:false,choice:0};assert.equal(loto.select(0),false);
 for(const [w,h] of [[900,480],[700,300],[390,680]]){const f=liftLayout(w,h,lift),a=lotteryLayout(w,h,{choice:0});assert.equal(f.buttons.length,6);assert.ok(f.buttons.every(b=>b.x>=0&&b.x+b.w<=w&&b.y+b.h<=h));assert.ok(stopY(f.shaft,4)>stopY(f.shaft,0));assert.ok(a.buttons.every(b=>b.x>=0&&b.x+b.w<=w&&b.y+b.h<=h));}
 console.log('PASS native StoreLift task and motor guards, input routing, real ticket reveal/rank and compact original layouts');
})().catch(e=>{console.error(e);process.exitCode=1});
