const assert=require('node:assert/strict');
(async()=>{
 const {readFly,FlyClock,FLIGHT,canFly,flyProgress}=await import('../dist/emerald-fly.mjs');
 const {flyLayout,flightTap}=await import('../dist/emerald-fly-hud.mjs');
 const a=new Map(),r={frame:1,byte:p=>a.get(p)||0,half:p=>r.byte(p)+256*r.byte(p+1),word:p=>(r.half(p)+65536*r.half(p+2))>>>0,copy:(p,n)=>Uint8Array.from({length:n},(_,i)=>r.byte(p+i)),valid:()=>true};
 function put(p,v,n=4){for(let i=0;i<n;i++)a.set(p+i,(v>>>(8*i))&255)}
 const text=(r,p,n)=>'CITY';
 const m=0x02010000,s=0x02020630,t=0x03005e00;
 put(0x080000ac,0x45455042);put(0x030022c4,0x081248d5);put(0x0203a148,m);put(0x0203a144,m+8);put(m+36,s);put(m+40,s+68);put(s+28,0x08124089);put(s+96,0x081244ed);put(m,0x08124d65);put(m+32,0x081230c5);
 put(s+32,28,2);put(s+34,36,2);put(s+100,12,2);put(s+102,20,2);put(m+8,2,2);put(m+10,2,1);
 for(let i=0;i<17;i++){const id=i===16?58:i,p=0x085a147c+id*8;put(p,i,1);put(p+1,2,1);put(p+2,1,1);put(p+3,1,1);put(p+4,0x08000000);put(0x085a096c+56+i,id,1)}
 for(const [i,id] of [[2,0],[3,2],[4,58]]){const p=s+68*i;put(p+62,5,1);put(p+28,0x08124cbd);put(p+46,id,2)}
 let o=readFly(r,text);assert.equal(o.destinations,65541);assert.equal(o.phase,FLIGHT.picking);assert.equal(o.ready,true);
 const c=new FlyClock();let p=c.observe(r,text);assert.ok(canFly(p));assert.deepEqual(p.cursor,[2,2]);assert.deepEqual(p.home,[0,0]);assert.equal(p.chart.pins.length,17);
 assert.ok(c.move(10,4));assert.equal(c.confirm(),false);assert.equal(c.input(),16|128);assert.equal(c.input(2),2);assert.equal(c.target,null);assert.ok(c.confirm());assert.equal(c.input(),1);assert.ok(c.cancel());assert.equal(c.input(),2);
 assert.equal(c.move(28,15),false);put(m+32,0x08123191);put(0x030022e0,1);p=c.observe(r,text);assert.equal(canFly(p),false);assert.ok(c.move(3,2));assert.equal(c.input(),0);
 put(m+32,0x081230c5);put(m,0x08124e0d);put(m+0xa72,1,1);put(0x030022e0,2);assert.equal(c.observe(r,text).phase,FLIGHT.accept);
 put(0x030022c4,0x080860c9);put(0x030022e0,3);assert.equal(c.observe(r,text).phase,FLIGHT.return);
 put(0x030022c4,0x08085e5d);put(t,0x080b6a25);put(t+4,1,1);put(t+40,0x080b91d5);put(t+44,1,1);put(t+48,3,2);put(0x030022e0,4);p=c.observe(r,text);assert.equal(p.phase,FLIGHT.lift);assert.equal(p.age,128);assert.ok(flyProgress(p)>0);
 put(0x030022c4,0x08085fcd);put(0x030022e0,5);assert.equal(c.observe(r,text).phase,FLIGHT.cross);assert.equal(flyProgress(c.page),1);
 c.reset();assert.equal(c.observe(r,text),null,'reject unrelated loader');
 put(0x030022c4,0x081248d5);put(m+36,s+4);assert.equal(readFly(r,text),null);put(m+36,s);put(m,0x08124d65);put(m+10,5,1);assert.equal(readFly(r,text),null);
 for(const [w,h] of [[900,480],[390,700],[720,300]]){const f=flyLayout(w,h);assert.ok(f.glass.w<=680);assert.equal(f.glass.h,f.glass.w*17/30);assert.ok(f.fly.y+f.fly.h<=h);assert.ok(f.glass.y>=f.title.y+f.title.h);assert.ok(f.back.x>=0)}
 assert.deepEqual(flightTap({chart:{pins:[{x:2,y:3,width:1,height:1}]}},35,45,10),[2,3]);assert.equal(flightTap({chart:{pins:[]}},-5,-5,10),null);
 console.log('PASS native Fly menu ownership, visited destination blink, safe separate acceptance, carrier task phases and responsive source layout');
})().catch(e=>{console.error(e);process.exitCode=1})
