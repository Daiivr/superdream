const assert=require('node:assert/strict');
(async()=>{
 const {readRegistration,RegistrationClock,entryLayout,entryMotion}=await import('../dist/emerald-dex-registration.mjs'),{capturePortraitLens,captureBall,captureFoe}=await import('../dist/emerald-capture.mjs');
 assert.equal(readRegistration(null,''),null);
 const l=entryLayout(900,480);assert.deepEqual(l.card,[110,4,680,472]);assert.ok(l.banner[1]+l.banner[3]<l.stats[1]);assert.equal(l.stats[1]+l.stats[3],l.paper[1]);
 const compact=entryLayout(630,270);assert.ok(compact.card[2]<=630&&compact.card[3]<=270);
 const clock=new RegistrationClock(),seed={id:1,frame:100,trainerID:123,personality:456,ready:false,leaving:false,opacity:.3,exitProgress:0,face:null};
 const s=clock.observe(seed);assert.equal(s.start,100);clock.request();assert.equal(clock.input(0),0);const ready=clock.observe({...seed,frame:101,ready:true});assert.equal(ready.start,100);clock.request();assert.equal(clock.input(0),1);assert.equal(clock.input(0),0);clock.request(true);assert.equal(clock.input(0),2);
 const cold=clock.observe({...seed,frame:200,ready:true});assert.equal(cold.start,164);const m=entryMotion({...cold,opacity:1});assert.equal(m.reveal,1);assert.equal(m.light,1);assert.equal(entryMotion({...cold,exitProgress:1}).reveal,0);assert.equal(entryMotion({...cold,exitProgress:1},true).travel,0);
 const p={x:11,y:0,z:14,scale:1,yaw:-.8},body={top:{y:.8},front:.7,back:.9,half:.4},lens=capturePortraitLens(p,body,1,1.8);assert.deepEqual(lens.center,[11,.52,14]);assert.equal(lens.values[0],-.8);assert.equal(lens.values[1],.19);
 const cap={returning:true,phase:'caught',frame:101,origin:100,code:4,kind:4};assert.equal(captureBall(cap,1,null,0),null);assert.deepEqual(captureFoe(cap,p,1),p);
 console.log('PASS native registration responsive layout, frame-based reveal and departure, neutral one-shot input, returning portrait camera without ball or ally');
})().catch(e=>{console.error(e);process.exit(1)});
