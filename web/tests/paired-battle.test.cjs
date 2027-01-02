const assert=require('node:assert/strict');
(async()=>{
 const {pairedContacts,pairedPlateScale,pairedFootprint,pairedLayout,pairedButton,pairedCamera,pairedMarks,pairedHome,pairedScale,pairedPage,pairedChoiceKey,PairedCommandClock,observePairedBattle}=await import('../dist/emerald-paired-battle.mjs');
 assert.deepEqual(pairedContacts([{slot:3,species:288,x:11,z:13,scale:1,lift:0}]).slice(0,3),[[0,0,0,0],[0,0,0,0],[0,0,0,0]]);assert.ok(Math.abs(pairedContacts([{slot:3,species:288,x:11,z:13,scale:1,lift:0}])[3][2]-1/(.57*.57))<1e-9);assert.equal(pairedFootprint(15,0,1,8),10);assert.equal(pairedFootprint(15,1,0,8),5);assert.equal(pairedFootprint(15,2,1,32),11);assert.equal(pairedFootprint(15,2,-1,16),4);assert.equal(pairedFootprint(15,2,1,64),0);assert.equal(pairedFootprint(7,2,1,8),2);
 assert.deepEqual(pairedMarks(0),[[8.88,16.7],[11.18,13.28],[10.92,16.92],[9.06,13.06]]);assert.ok(Math.abs(Math.hypot(...pairedHome(2))-1)<1e-12);assert.equal(pairedScale([[-1,0,-.5],[1,2,.5]]),.78);
 const l=pairedLayout(900,480);assert.equal(l.tray.w,748);assert.equal(l.tray.h,56);assert.equal(l.field.h,365);assert.equal(pairedButton(l,0,4).w,(748+5)/4-5);assert.equal(pairedLayout(630,250),null);const compact=pairedLayout(630,300);assert.ok(compact&&compact.stage.h>=110);assert.equal(pairedPlateScale(l),1);assert.ok(pairedPlateScale(pairedLayout(630,270))<.8);
 const {settleBoxes}=await import('../dist/emerald-rescue-board.mjs');const tight=pairedLayout(630,270),ps=pairedPlateScale(tight),area=Object.fromEntries(Object.entries(tight.field).map(([k,v])=>[k,v/ps]));
 // Four compressed fighter perches on a short landscape game surface.
 const anchors=[[213,72,196,72,37,59],[362,49,355,49,13,31],[393,94,374,94,39,54],[279,41,276,41,8,32]];
 const boxes=settleBoxes(anchors.map(([x,y,bx,by,bw,bh])=>({visible:true,w:140,h:41,crown:{x:x/ps,y:y/ps},body:{x:bx/ps,y:by/ps,w:bw/ps,h:bh/ps}})),area);
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];assert.ok(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<=1||Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<=1,'Compact health plates overlap')}
 
 const cam=pairedCamera(l.stage,{x:0,y:0,w:900,h:480});assert.equal(cam.projection.length,16);assert.ok(cam.projection.every(Number.isFinite));
 const move=(id,name,target=0)=>({id,name,target,pp:10,maxPP:15,type:0});
 const b=(id,name,side)=>({side,slot:id,absent:false,command:-1,mon:{id,name,nickname:name,hp:20,maxHP:20,moves:[move(33,'TACKLE'),move(57,'SURF',8)]}});
 const battlers=[b(282,'BLAZIKEN',0),b(286,'POOCHYENA',1),b(183,'MARILL',0),b(313,'WAILMER',1)],f={frame:1,flags:0x800d,menu:3,neutral:true,owner:0,cursor:1,moveSlot:0,battlers,text:'',opponent:{name:'GRUNT'},opponentB:{name:'GRUNT'}},p={battle:f,alive:15,sprites:15,controlled:5,entering:0,recalling:0,fainting:0,source:-1,aim:0,preview:2,selectedTarget:1,selectable:14,orders:[{kind:0},{kind:0},{kind:0},{kind:0}]};
 const page=pairedPage(p);assert.deepEqual(page.options.map(o=>o.index),[3,1,2]);assert.equal(pairedChoiceKey(page,3),32);assert.equal(pairedChoiceKey(page,1),1);assert.equal(pairedChoiceKey(page,0),0);
 const clock=new PairedCommandClock();clock.observe(p);clock.select(3);assert.equal(clock.input(0),32);assert.equal(clock.input(0),0);clock.observe({...p,battle:{...f,frame:2,cursor:3},selectedTarget:3,preview:8});assert.equal(clock.input(0),1);
 clock.select(1);clock.observe({...p,battle:{...f,frame:3,menu:1,owner:2,cursor:0},selectedTarget:-1,preview:0});assert.equal(clock.input(0),0);assert.equal(clock.input(16),16);assert.equal(clock.request,null);assert.equal(observePairedBattle(null,'wrong'),null);
 console.log('PASS native paired coverage, layout, camera, target ordering and stale cursor edge cancellation')
})().catch(e=>{console.error(e);process.exit(1)});
