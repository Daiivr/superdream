const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
(async()=>{
 const {bagPromptFrames}=await import('../dist/emerald-native-menu-hud.mjs');
 const s={prompt:'target',members:[{},{}],icon:{}};let f=bagPromptFrames(900,480,s);
 assert.deepEqual(f.space,{x:150,y:4,w:600,h:472});assert.equal(f.title.h,86);assert.equal(f.buttons.h,62);assert.equal(f.words.h,52);assert.equal(f.members[0].h,104);assert.equal(f.members[1].y-f.members[0].y,104);assert.equal(f.choices[1].x,450);
 f=bagPromptFrames(630,270,{...s,prompt:'amount',members:[]});assert.equal(f.title.h,55.019999999999996);assert.ok(f.words.h>0);assert.equal(f.steps.length,4);assert.ok(f.steps[3].x+f.steps[3].w<=f.space.x+f.space.w);
 console.log('PASS original BagPromptLayout frame equations at desktop and compact landscape');
 if(process.env.PRISM_TEST_ROM&&process.env.PRISM_TEST_BAG_ACTIONS){
  const rom=fs.readFileSync(process.env.PRISM_TEST_ROM),hash=crypto.createHash('sha1').update(rom).digest('hex');
  const{EMERALD_SHA1}=await import('../dist/emerald-observer.mjs');assert.equal(hash,EMERALD_SHA1);
  const {observeFieldMenu,MenuChoice}=await import('../dist/emerald-field-menus.mjs'),{GbaObservation}=await import('../dist/gba-observation.mjs'),{Emulator}=await import('../dist/core.mjs'),core=await Emulator.create(require('../dist/vendor/mgba/mgba.js'),{wasmBinary:fs.readFileSync(__dirname+'/../dist/vendor/mgba/mgba.wasm')});core.boot(rom,0);
  const load=()=>assert.ok(core.loadState(fs.readFileSync(process.env.PRISM_TEST_BAG_ACTIONS))),sample=()=>observeFieldMenu(GbaObservation.capture(core,rom),hash);
  function drive(target,done){const driver=new MenuChoice();let page=sample();driver.request(page,target,0);for(let tick=0;tick<360;tick++){page=sample();if(done(page))return page;core.step(driver.step(page,tick))}throw Error('No transition: '+JSON.stringify({target,kind:page?.kind,prompt:page?.prompt,actions:page?.actions,cursor:page?.cursor,choice:page?.choice,ready:page?.ready}))}
  const snap=(key)=>{if(process.env.PRISM_QA_DIR){fs.writeFileSync(process.env.PRISM_QA_DIR+'/'+key+'.state',core.saveState());}};
  load();let page=sample();assert.equal(page.kind,'bag');console.log(page.actions);
  const action=x=>page.actions.find(a=>a.name===x).index;
  page=drive({type:'action',index:action('Give')},s=>s?.prompt==='target'&&s.ready);assert.equal(page.members[0].iconID,280);assert.equal(page.icon.width,24);assert.match(page.message,/give/i);snap('audit-bag-recipient');
  page=drive({type:'back'},s=>s?.kind==='bag'&&s.ready);assert.equal(page.rows[0].quantity,5);
  load();page=sample();page=drive({type:'action',index:action('Toss')},s=>s?.prompt==='amount'&&s.ready);assert.equal(page.stock,5);assert.equal(page.quantity,1);assert.equal(page.icon.width,24);snap('audit-bag-amount');
  page=drive({type:'adjust',delta:1},s=>s?.prompt==='amount'&&s.quantity===2);snap('audit-bag-amount-adjusted');
  page=drive({type:'review'},s=>s?.prompt==='toss-confirm'&&s.ready);assert.equal(page.quantity,2);snap('audit-bag-confirm');page=drive({type:'answer',index:1},s=>s?.kind==='bag'&&s.ready);assert.equal(page.rows[0].quantity,5);core.close();console.log('PASS actual cartridge Give recipient / Cancel and Toss quantity / review / No; real item icon and original portrait identity, stock retained');
 }
})().catch(e=>{console.error(e);process.exit(1)})
