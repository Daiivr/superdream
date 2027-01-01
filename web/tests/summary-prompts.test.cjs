const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
(async()=>{
 const {observeFieldMenu,MenuChoice,menuKey}=await import('../dist/emerald-field-menus.mjs'),{summaryKey,summaryDone}=await import('../dist/emerald-summary.mjs'),{EMERALD_SHA1}=await import('../dist/emerald-observer.mjs'),{GbaObservation}=await import('../dist/gba-observation.mjs');
 const base={kind:'summary',ready:true,neutral:true,tab:2,slot:0,count:1,cursor:-1,origin:-1,moves:[{name:'SCRATCH'},{name:'GROWL'}],actions:[]};
 assert.equal(summaryKey(base,{type:'inspect',index:1}),1);assert.equal(summaryKey({...base,cursor:0},{type:'inspect',index:1}),128);assert.equal(summaryKey({...base,cursor:0},{type:'tab',index:1}),2);assert.ok(summaryDone({...base,tab:1},{type:'tab',index:1}));assert.equal(summaryKey({...base,cursor:0,origin:0},{type:'place',index:1}),128);
 const target={kind:'bag-prompt',prompt:'target',ready:true,neutral:true,members:[{name:'A'},{name:'B'}],cursor:0,actions:[]};
 assert.equal(menuKey(target,{type:'member',index:1}),128);assert.equal(menuKey(target,{type:'apply',index:1}),0);assert.equal(menuKey(target,{type:'apply',index:0}),1);assert.equal(menuKey({...target,ready:false},{type:'apply',index:0}),0);const confirm={...target,prompt:'toss-confirm',choice:0};assert.equal(menuKey(confirm,{type:'answer',index:1}),128);assert.equal(menuKey({...confirm,choice:1},{type:'answer',index:1}),1);
 assert.equal(menuKey({...target,prompt:'amount'},{type:'adjust',delta:-10}),32);
 const intent=new MenuChoice();intent.request(target,{type:'apply',index:0},0);assert.equal(intent.step({...target,prompt:'message'},0),0);assert.equal(intent.step(target,1),0);
 console.log('PASS summary navigation, move switching and explicit recipient/prompt confirmation guards');
 if(process.env.PRISM_TEST_ROM&&process.env.PRISM_TEST_SUMMARY){
 const rom=fs.readFileSync(process.env.PRISM_TEST_ROM),digest=crypto.createHash('sha1').update(rom).digest('hex');assert.equal(digest,EMERALD_SHA1);
 const {Emulator}=await import('../dist/core.mjs'),core=await Emulator.create(require('../dist/vendor/mgba/mgba.js'),{wasmBinary:fs.readFileSync(__dirname+'/../dist/vendor/mgba/mgba.wasm')});core.boot(rom,0);
 const load=f=>assert.ok(core.loadState(fs.readFileSync(f))),sample=()=>observeFieldMenu(GbaObservation.capture(core,rom),digest);
 function drive(request,done){let s=sample(),d=new MenuChoice();d.request(s,request,0);for(let tick=0;tick<240;tick++){if(tick%3===0)s=sample();if(done(s))return s;core.step(d.step(s,tick))}throw Error('No cartridge transition for '+JSON.stringify(request)+' '+ JSON.stringify({kind:s?.kind,tab:s?.tab,cursor:s?.cursor,origin:s?.origin,ready:s?.ready,transition:s?.transition,driver:d.target}))}
 load(process.env.PRISM_TEST_SUMMARY);let s=sample();assert.equal(s.kind,'summary');assert.equal(s.profile.speciesName,'TORCHIC');assert.equal(s.profile.level,5);assert.equal(s.profile.type1,'FIRE');assert.equal(s.profile.ability,'BLAZE');assert.ok(s.portrait.pixels.some(x=>x>0));assert.equal(s.moves[0].name,'SCRATCH');
 for(const tab of [1,2,3,2]){s=drive({type:'tab',index:tab},x=>x?.kind==='summary'&&x.tab===tab&&x.ready);assert.equal(s.tab,tab)}
 s=drive({type:'inspect',index:1},x=>x?.kind==='summary'&&x.cursor===1&&x.ready);assert.equal(s.moves[s.cursor].name,'GROWL');
 s=drive({type:'startSwap'},x=>x?.kind==='summary'&&x.origin===1&&x.ready);assert.equal(s.origin,1);
 s=drive({type:'place',index:0},x=>x?.kind==='summary'&&x.origin===-1&&x.moves[0]?.name==='GROWL'&&x.ready);assert.equal(s.moves[1].name,'SCRATCH');
 s=drive({type:'tab',index:0},x=>x?.kind==='summary'&&x.tab===0&&x.ready);assert.equal(s.moves[0].name,'GROWL');
 console.log('PASS actual Summary profile, four tabs, move inspection and native move reorder');
 if(process.env.PRISM_TEST_RECIPIENT){load(process.env.PRISM_TEST_RECIPIENT);s=sample();assert.equal(s.prompt,'target');assert.equal(s.name,'POTION');assert.equal(s.members[0].hp,s.members[0].maxHP);
 s=drive({type:'apply',index:0},x=>x?.kind==='bag-prompt'&&x.prompt==='message'&&x.waiting);assert.match(s.message,/won.t have any effect/i);
 s=drive({type:'advance'},x=>x?.kind==='bag-prompt'&&x.prompt==='target'&&x.ready||x?.kind==='bag'&&x.ready);if(s.kind==='bag-prompt')s=drive({type:'back'},x=>x?.kind==='bag'&&x.ready);
 assert.equal(s.rows.find(r=>r.id===13)?.quantity,1);console.log('PASS actual Potion recipient, no-effect response and inventory retained')}
 if(process.env.PRISM_TEST_INJURED){load(process.env.PRISM_TEST_INJURED);s=sample();assert.equal(s.prompt,'target');assert.equal(s.members[0].hp,18);assert.equal(s.members[0].maxHP,20);s=drive({type:'apply',index:0},x=>x?.kind==='bag-prompt'&&x.prompt==='message'&&x.waiting);assert.equal(s.members[0].hp,20);assert.match(s.message,/HP was restored/);s=drive({type:'advance'},x=>x?.kind==='bag'&&x.ready);assert.ok(!s.rows.some(r=>r.id===13));console.log('PASS actual injured starter heals 18 to 20 HP and consumes the Potion')}
 if(process.env.PRISM_TEST_TOSS){load(process.env.PRISM_TEST_TOSS);s=sample();assert.equal(s.prompt,'toss-confirm');assert.equal(s.quantity,1);s=drive({type:'answer',index:1},x=>x?.kind==='bag'&&x.ready);assert.equal(s.rows.find(r=>r.id===13)?.quantity,1);console.log('PASS actual toss No retains cartridge stock')}
 core.close()
 }
})().catch(e=>{console.error(e);process.exit(1)})
