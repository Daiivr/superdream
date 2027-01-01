const assert=require('node:assert/strict');
(async()=>{const {NativeStrikeClock,NativeStrikePace,SingleMeadowPerformance,supportsSingleMeadow,strikeCue}=await import('../dist/emerald-single-battle.mjs'),{RescueChoice,choiceKey}=await import('../dist/emerald-rescue.mjs');
 const clock=new NativeStrikeClock('scratch');assert.equal(clock.due({saying:true,left:4}),65);assert.equal(clock.due({swinging:true}),37);for(let i=0;i<37;i++)clock.due({swinging:true});assert.equal(clock.due({swinging:false}),2);const pace=new NativeStrikePace(0,160);let age=0;for(let due=160;due>0;due--)age=pace.step(age,due);assert.ok(age>115&&age<125);
 const m=(id)=>({id,national:id===280?255:263,name:id===280?'TORCHIC':'ZIGZAGOON',nickname:id===280?'TORCHIC':'ZIGZAGOON',status:0,level:5,hp:20,maxHP:20,personality:0x11112222,trainerID:0x33334444,marks:{gender:1,progress:.4},moves:[{id:10,name:'SCRATCH',pp:35,maxPP:35},{id:45,name:'GROWL',pp:40,maxPP:40}]});
 const frame=(n)=>({phase:'single-battle',flags:4,origin:0x1200,trainer:false,count:2,battlers:[{mon:m(280),command:18,stringID:-1,shownHP:-1},{mon:m(288),command:-1,stringID:-1,shownHP:-1}],attacker:0,target:1,move:10,menu:1,cursor:0,frame:n,neutral:true,text:'What will TORCHIC do?',textLength:0,textOffset:0,waiting:false,printing:false,printerOwner:-1,hitMarker:0,resultFlags:0,outcome:0});
 assert.ok(supportsSingleMeadow(frame(1)));const p=new SingleMeadowPerformance();let s=p.observe(frame(1));assert.equal(s.mode,4);assert.equal(s.performance.releaseFrame,149);assert.equal(s.ally.experience,.4);assert.equal(s.ally.gender,1);assert.equal(s.foe.experience,null);
 assert.equal(choiceKey({...s,choices:true,mode:3,cursor:0},1),128);assert.equal(choiceKey({...s,mode:5,cursor:1,ally:{...s.ally,moves:Array(3).fill({})}},2),32);
 const choice=new RescueChoice();choice.request(s,1,0);assert.equal(choice.step({...s,neutral:false},1),0);assert.equal(choice.step(s,2),16);assert.equal(choice.step({...s,cursor:1},3),0);
 const wrong=frame(2);wrong.battlers[1].mon={...m(288),id:287};assert.equal(p.observe(wrong),null);assert.equal(p.observe({...frame(3),flags:12}),null);const equal=frame(4);equal.battlers[1].mon=m(280);assert.equal(p.observe(equal).foe.id,280);
 const cue=strikeCue({...frame(5),battlers:[frame(5).battlers[0],{...frame(5).battlers[1],command:24,barDamage:4,shownHP:16}]});assert.equal(cue.struck,true);assert.deepEqual(cue.shown,[null,16]);
 // Consecutive same-species enemy slots: mark before the announcement,
 // preserve the original battle entrance and do not rethrow the player.
 const two=(n,slot,hp,text='',menu=0)=>{const f=frame(n);return {...f,trainer:true,flags:12,origin:0x1100,terrain:9,opponent:{id:615,portrait:73,partySize:2},menu,text,battlers:[{...f.battlers[0],slot:0},{...f.battlers[1],slot,mon:{...m(290),hp,personality:0x11112222+slot}}]}};
 const team=new SingleMeadowPerformance();let first=team.observe(two(1,0,20,'',1));assert.equal(first.performance.releaseFrame,149);
 team.observe(two(2,0,0,'Foe fainted!'));let reserve=team.observe(two(3,1,20));assert.equal(reserve.performance.foeThrow,-1);assert.equal(reserve.performance.entrance,3);assert.equal(reserve.performance.releaseFrame,149);
 let announcement=team.observe(two(4,1,20,'TRAINER sent out WURMPLE!'));assert.equal(announcement.performance.foeThrow,0);
 assert.equal(team.observe(two(5,1,20,'TRAINER sent out WURMPLE!')).performance.foeThrow,1);assert.equal(team.observe(two(6,1,20,'',1)).performance.foeThrow,null);
 console.log('PASS native strike clock/pace, exact cue HP, source card fields, supported meadow gate and neutral cursor targeting');
})().catch(e=>{console.error(e);process.exit(1)});
