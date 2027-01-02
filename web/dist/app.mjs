import {StoreLiftClock,LotteryClock} from './emerald-lilycove.mjs';
import {drawLilycoveHUD,resetLilycoveHUD} from './emerald-lilycove-hud.mjs';
import {FlyClock,FLIGHT} from './emerald-fly.mjs';
import {drawFlyHUD,resetFlyHUD} from './emerald-fly-hud.mjs';
import {springFloor} from './emerald-spring.mjs';
import {CableView,cableStation} from './emerald-cable.mjs';
import {NavMapClock} from './emerald-nav-map.mjs';
import {SellClock} from './emerald-sell.mjs';
import {MarketClock} from './emerald-market.mjs';
import {readRegistration,RegistrationClock} from './emerald-dex-registration.mjs';
import {drawRegistration,closeRegistration} from './emerald-dex-registration-hud.mjs';
import {clearViewerArt} from './emerald-viewer-art.mjs';
import {DexViewerClock} from './emerald-dex-viewer.mjs';
import {clearDexArt} from './emerald-dex-hud.mjs';
import {clearDexPortraits} from './emerald-dex.mjs';
import {cardArt,releaseCardArt} from './emerald-record-hud.mjs';
import {Emulator,CORE_VERSION,KEYS,SAMPLE_SHA1,hexDigest,observeGrove,groveKeys} from './core.mjs';
import {getLocal,putLocal,persistBattery,downloadBytes} from './storage.mjs';
import {GbaObservation} from './gba-observation.mjs';
import {observeEmerald,EMERALD_SHA1} from './emerald-observer.mjs';
import {cyclingGraphic} from './emerald-cycling.mjs';
import {fieldName} from './emerald-regions.mjs';
import {observeRescue,RescueChoice} from './emerald-rescue.mjs';
import {observeFieldMenu,MenuChoice,menuText,iconPixels} from './emerald-field-menus.mjs';
import {drawFieldMenuHud,resetFieldMenuHud} from './emerald-field-menu-hud.mjs';
import {RescuePerformance} from './emerald-rescue-motion.mjs';
import {observeSingleBattle,readBattlePartyMon} from './emerald-battle-reader.mjs';
import {observePairedBattle,PairedCommandClock} from './emerald-paired-battle.mjs';
import {drawPairedHUD,resetPairedHUD} from './emerald-paired-hud.mjs';
import {SingleMeadowPerformance} from './emerald-single-battle.mjs';
import {drawRescueHud,resetRescueHud} from './emerald-rescue-hud.mjs';
import {LocalAssets,RemoteAssets} from './emerald-assets.mjs';
import {CartridgeAudio} from './audio.mjs';
const $=s=>document.querySelector(s),screen=$('#screen'),canvas=$('#garden'),ctx=screen.getContext('2d',{alpha:false});
const audio=new CartridgeAudio(),keyMap={ArrowUp:KEYS.UP,ArrowDown:KEYS.DOWN,ArrowLeft:KEYS.LEFT,ArrowRight:KEYS.RIGHT,KeyX:KEYS.A,KeyZ:KEYS.B,KeyA:KEYS.L,KeyS:KEYS.R,Enter:KEYS.START,ShiftRight:KEYS.SELECT},padButtons={0:KEYS.A,1:KEYS.B,4:KEYS.L,5:KEYS.R,8:KEYS.SELECT,9:KEYS.START,12:KEYS.UP,13:KEYS.DOWN,14:KEYS.LEFT,15:KEYS.RIGHT};
let emulator=null,creation=null,session=null,state=null,garden=null,mode='classic',pending=false,paused=false,last=0,acc=0,raf=0,tickCount=0,displayFrame=null,steer=null,keys=new Set(),touches=new Map(),noticeTimer=0,lastFlush=0,savedRoundtrip=null,modeEpoch=0,lastStat=0,lastStatFrame=0,lastRender=0;
const player=$('#player'),library=$('#library');
let emeraldState=null,emeraldRenderer=null,emeraldSource=null,emeraldCatalog=null,emeraldPreparing=false,lastObserve=0,emeraldReady=false,emeraldBlocked='';
const cableView=new CableView();
const registrationClock=new RegistrationClock(),registrationHud=$('#registration-hud');
const flyClock=new FlyClock(),storeLift=new StoreLiftClock(),lottery=new LotteryClock();
const navMapClock=new NavMapClock(),sellClock=new SellClock(),marketClock=new MarketClock(),dexViewerClock=new DexViewerClock(),menuChoice=new MenuChoice(),menuHud=$('#field-menu-hud');let menuState=null,menuField=null,lastBagIcon=null;
const pairedClock=new PairedCommandClock();let pairedPresent=false;
const rescueClock=new RescuePerformance(),singleClock=new SingleMeadowPerformance(),rescueChoice=new RescueChoice(),rescueHud=$('#rescue-hud');let rescueStage=null,rescuePreparing=false,rescueBlocked=false,rescueShown=false;
const readEmerald=()=>{if(!session?.isEmerald)return null;const memory=GbaObservation.capture(emulator,session.rom);const flight=mode==='emerald'?flyClock.observe(memory,menuText,iconPixels):null;const registration=registrationClock.observe(mode==='emerald'?readRegistration(memory,session.sha1):null);if(registration){menuState=null;rescueChoice.clear();singleClock.reset();return {phase:'registration',...registration}}const lilyMenu=mode==='emerald'?(storeLift.observe(memory,menuText)||lottery.observe(memory)):null;const observedMenu=flight||lilyMenu||navMapClock.observe(dexViewerClock.observe(sellClock.observe(memory)||marketClock.observe(memory)||observeFieldMenu(memory,session.sha1)),memory);if(observedMenu?.kind==='save-prompt'&&menuState?.kind==='save-prompt'&&menuState.record&&!(menuState.prompt==='opening'&&observedMenu.prompt==='question'))observedMenu.record=menuState.record;if(observedMenu?.kind==='bag'&&observedMenu.icon){lastBagIcon={item:observedMenu.rows?.[observedMenu.cursor-observedMenu.first]?.id,icon:observedMenu.icon}}if(observedMenu?.kind==='bag-prompt'&&lastBagIcon?.item===observedMenu.item)observedMenu.icon=lastBagIcon.icon;menuState=observedMenu?.transition?(menuState?.kind===observedMenu.kind?{...menuState,transition:true,ready:false,neutral:false}:null):observedMenu;const rescue=observeRescue(memory,session.sha1);const first=rescueClock.observe(rescue,memory?.frame);if(first){singleClock.reset();return first}if(mode!=='emerald'){singleClock.reset();return observeEmerald(memory,session.sha1)}const paired=observePairedBattle(memory,session.sha1);pairedClock.observe(paired);if(paired){menuState=null;rescueChoice.clear();singleClock.reset();return {phase:'paired-battle',frame:paired.battle.frame}}const ordinary=observeSingleBattle(memory,session.sha1);const field=singleClock.observe(ordinary)||observeEmerald(memory,session.sha1);
 if(field?.phase==='field'&&field.props?.some(p=>[82,86].includes(p.graphic)&&Math.hypot(field.player.px-p.x,field.player.pz-p.z)<12)){
  const count=memory.byte(0x020244e9),partners=[];if(count>=1&&count<=6)for(let i=0;i<count;i++){const mon=readBattlePartyMon(memory,0x020244ec+100*i);if(mon?.moves.some(m=>[15,70,249].includes(m.id)))partners.push(mon.id)}field.breakPartners=[...new Set(partners)]
 }
 return field};
function updateField(){emeraldState=readEmerald();const s=emeraldState;if(mode==='emerald'&&!emeraldPreparing)emeraldRenderer?.trackCycling(cableView.observe(s,emeraldCatalog));$('#field-status').textContent=s?.phase==='field'?((emeraldCatalog?.areas?.[s.id]?.name||('Map '+s.group+'.'+s.number))+' · '+s.player.x+', '+s.player.z+' · '+s.actors.length+' actors'+(s.locked?' · scripted':'')+(emeraldReady?' · artwork ready':'')):s?.phase==='rescue'?'Original rescue · '+(s.mode<3?'starter selection':'battle'):'Classic scene · waiting for supported field';return s;}
async function getCatalog(){if(emeraldCatalog)return emeraldCatalog;const [c,models,appearances]=await Promise.all(['emerald-graphics-catalog.json','emerald-size-models.json','emerald-appearance-assets.json'].map(async f=>{const response=await fetch(f);if(!response.ok)throw Error('Graphics catalog unavailable');return response.json()}));Object.assign(c.entries,models,appearances,c.derived||{});return emeraldCatalog=c}
function resetRescue(){pairedClock.reset();pairedPresent=false;resetPairedHUD(rescueHud);registrationClock.reset();closeRegistration(registrationHud);rescueClock.reset();singleClock.reset();rescueStage?.dispose();rescueStage=null;rescuePreparing=false;rescueBlocked=false;rescueShown=false;rescueChoice.clear();resetRescueHud(rescueHud)}
function resetEmerald(){flyClock.reset();resetFlyHUD(menuHud);storeLift.reset();lottery.reset();resetLilycoveHUD(menuHud);cableView.reset();navMapClock.reset();sellClock.clear();marketClock.clear();dexViewerClock.reset();clearViewerArt(emeraldSource);clearDexArt(emeraldSource);clearDexPortraits();releaseCardArt(emeraldSource);menuState=null;menuField=null;lastBagIcon=null;menuChoice.clear();resetFieldMenuHud(menuHud);resetRescue();emeraldRenderer?.dispose();emeraldRenderer=null;emeraldSource=null;emeraldReady=false;emeraldPreparing=false;emeraldState=null;lastObserve=0;emeraldBlocked='';$('#emerald-canvas').hidden=true;}
async function configureEmerald(source,catalog){const current=session;const {EmeraldRenderer}=await import('./emerald-renderer.mjs');if(!current?.isEmerald||session!==current)return;resetRescue();clearViewerArt(emeraldSource);clearDexArt(emeraldSource);releaseCardArt(emeraldSource);emeraldRenderer?.dispose();emeraldSource=source;emeraldReady=false;emeraldPreparing=false;emeraldBlocked='';const renderer=new EmeraldRenderer($('#emerald-canvas'),source,catalog);emeraldRenderer=renderer;try{await renderer.init()}catch(e){renderer.dispose();if(renderer===emeraldRenderer)emeraldRenderer=null;throw e}if(session!==current||renderer!==emeraldRenderer){renderer.dispose();return}emeraldReady=true;notify(renderer.nativeLightingUnavailable?'Artwork recognized. To enable translated indoor lighting, reinstall the current original graphics selection.':'Original field artwork recognized. Choose Enhanced 3D.');updateField()}
function emeraldFallback(){pairedPresent=false;pairedClock.request=null;resetPairedHUD(rescueHud);$('#emerald-canvas').style.filter='';resetFieldMenuHud(menuHud);resetRescueHud(rescueHud);screen.hidden=false;$('#emerald-canvas').hidden=true;renderClassic(emulator.frame());$('#adapter-name').textContent='Emerald · Classic fallback';}
function prepareRescue(){
 if(!emeraldReady||!emeraldRenderer||rescueStage?.ready||rescuePreparing||rescueBlocked)return;
 const renderer=emeraldRenderer,epoch=modeEpoch;rescuePreparing=true;
 import('./emerald-rescue-stage.mjs').then(async({RescueStage})=>{
  if(renderer!==emeraldRenderer||epoch!==modeEpoch)return;
  const stage=new RescueStage(renderer,$('#emerald-canvas'),emeraldSource,emeraldCatalog);rescueStage=stage;await stage.init();
  if(stage!==rescueStage){stage.dispose();return}if(emeraldState?.phase==='rescue')notify('Native rescue scene ready')
 }).catch(e=>{if(renderer===emeraldRenderer){rescueBlocked=true;rescueStage?.dispose();rescueStage=null;if(emeraldState?.phase==='rescue')notify('Rescue artwork unavailable · Classic remains playable')}})
 .finally(()=>{if(renderer===emeraldRenderer)rescuePreparing=false});
}
function showRescue(s){pairedPresent=false;resetPairedHUD(rescueHud);
 if(!emeraldReady||!emeraldRenderer){emeraldFallback();return}
 if(!rescueStage?.ready){emeraldFallback();prepareRescue();return}
 screen.hidden=true;$('#emerald-canvas').hidden=false;$('#adapter-name').textContent=s.general?(s.performance?.trainer?'Emerald · native trainer battle':'Emerald · native wild battle'):s.mode<3?'Route 101 · native starter scene':'Route 101 · native rescue battle';
 $('#game-hint').textContent='Original game controls all choices, HP and PP';
 if(!rescueStage.draw(s)){emeraldFallback();return}
 rescueShown=true;drawRescueHud(rescueHud,s,target=>{if(paused||mode!=='emerald'||emeraldState?.phase!=='rescue')return;rescueChoice.request(emeraldState,target,tickCount)},()=>switchMode('classic'),rescueStage.anchors(s))
}
function showEmerald(s){
 s=cableView.observe(s,emeraldCatalog);
 if(s?.phase==='paired-battle'){closeRegistration(registrationHud);resetFieldMenuHud(menuHud);if(!emeraldReady||!emeraldRenderer){emeraldFallback();return}if(!rescueStage?.ready){emeraldFallback();prepareRescue();return}rescueStage.warmPaired(pairedClock.state);const result=rescueStage.drawPaired(pairedClock);if(!result){emeraldFallback();return}if(!pairedPresent){resetRescueHud(rescueHud);pairedPresent=true}screen.hidden=true;$('#emerald-canvas').hidden=false;drawPairedHUD(rescueHud,pairedClock,result,goal=>{if(!paused&&mode==='emerald'&&pairedPresent)pairedClock.select(goal)},()=>switchMode('classic'));$('#adapter-name').textContent='Emerald · original paired commands';return}
 if(pairedPresent){pairedPresent=false;resetPairedHUD(rescueHud);rescueStage?.exit()}
 if(s?.phase==='registration'){resetFieldMenuHud(menuHud);resetRescueHud(rescueHud);$('#emerald-canvas').hidden=true;screen.hidden=false;renderClassic(emulator.frame());if(drawRegistration(registrationHud,s,emeraldSource,emeraldCatalog,()=>{if(!paused&&mode==='emerald')registrationClock.request()}))$('#adapter-name').textContent='Emerald · original Pokédex registration';return}
 closeRegistration(registrationHud);
 if(menuState?.kind==='fly'){
  const flight=menuState,land=flight.phase===FLIGHT.land,renderer=emeraldRenderer;
  renderer?.warmArrival(flight);
  if(land&&s?.phase==='field'&&s.locked&&renderer?.arrivalReady(flight)){
   const field={...s,arrival:flight};if(renderer.supports(field)){
    if(!renderer.active||renderer.currentId!==field.id){const signature='arrival:'+field.id;
     if(!emeraldPreparing&&emeraldBlocked!==signature){const epoch=modeEpoch;emeraldPreparing=true;renderer.prepare(field).then(ok=>{if(epoch===modeEpoch&&renderer===emeraldRenderer&&!ok)emeraldBlocked=signature}).catch(()=>{if(renderer===emeraldRenderer)emeraldBlocked=signature}).finally(()=>{if(renderer===emeraldRenderer)emeraldPreparing=false})}
    }else if(flight.age>=37&&renderer.draw(field)){screen.hidden=true;$('#emerald-canvas').hidden=false;resetFlyHUD(menuHud);resetFieldMenuHud(menuHud);resetRescueHud(rescueHud);$('#adapter-name').textContent='Emerald · original flight recall';return}
   }
  }
  if(!menuHud.classList.contains('native-fly-menu'))resetFieldMenuHud(menuHud);screen.hidden=!land;$('#emerald-canvas').hidden=true;if(land)renderClassic(emulator.frame());resetRescueHud(rescueHud);drawFlyHUD(menuHud,menuState,target=>{if(paused||mode!=='emerald')return;if(target.type==='cell')flyClock.move(target.x,target.y);else if(target.type==='fly')flyClock.confirm();else if(target.type==='back')flyClock.cancel()},emeraldSource,emeraldCatalog);$('#adapter-name').textContent=menuHud.dataset.flight3d==='true'?'Emerald · original 3D flight':'Emerald · original Fly chart';return}
 resetFlyHUD(menuHud);
 if(['store-lift','lottery'].includes(menuState?.kind)){if(!menuHud.classList.contains('native-lilycove-menu'))resetFieldMenuHud(menuHud);screen.hidden=true;$('#emerald-canvas').hidden=true;resetRescueHud(rescueHud);drawLilycoveHUD(menuHud,menuState,index=>{if(!paused&&mode==='emerald'){if(menuState?.kind==='store-lift')storeLift.select(index);else if(menuState?.kind==='lottery')lottery.select(index)}});$('#adapter-name').textContent=menuState.kind==='store-lift'?'Emerald · original elevator':'Emerald · original Loto Ticket';return}
 resetLilycoveHUD(menuHud);
 if(['nav-main','nav-map','nav-condition'].includes(menuState?.kind)){screen.hidden=true;$('#emerald-canvas').hidden=true;resetRescueHud(rescueHud);drawFieldMenuHud(menuHud,menuState,target=>{if(!paused&&mode==='emerald')menuChoice.request(menuState,target,tickCount)},emeraldSource,emeraldCatalog);$('#adapter-name').textContent='Emerald · original PokéNav';return}
 if(menuState?.kind==='trainer-card')menuState.art=cardArt(emeraldSource,emeraldCatalog,menuState.card);
 if(menuState&&!s?.cable&&emeraldReady&&emeraldRenderer?.active&&(menuField||['dialogue','market','nav-incoming'].includes(menuState.kind)&&s?.phase==='field')){
  const field=s?.phase==='field'?{...s,locked:false}:menuField;
  if(emeraldRenderer.supports(field)&&emeraldRenderer.currentId===field.id){
   screen.hidden=true;$('#emerald-canvas').hidden=false;if(!emeraldRenderer.draw(field)){emeraldFallback();return}
   resetRescueHud(rescueHud);if(menuState.kind==='dex-search')menuState.searchPending=menuChoice.search.pending;drawFieldMenuHud(menuHud,menuState,target=>{if(paused||mode!=='emerald')return;menuChoice.request(menuState,target,tickCount)},emeraldSource,emeraldCatalog);
   $('#adapter-name').textContent='Emerald · original '+menuState.kind+' menu';return;
  }
 }
 resetFieldMenuHud(menuHud);
 if(s?.phase==='rescue'){menuField=null;showRescue(s);return}
 if(s?.phase==='field'&&s.id===0x1000&&emeraldReady&&emeraldRenderer?.active&&!emeraldPreparing)prepareRescue();
 if(rescueShown){rescueShown=false;rescueChoice.clear();rescueStage?.exit();resetRescueHud(rescueHud)}
 if(s?.iceGymLoad&&emeraldRenderer?.drawIceHold(s)){screen.hidden=true;$('#emerald-canvas').hidden=false;return}
 if(s?.diveTransition&&emeraldRenderer?.drawDiveHold(s)){screen.hidden=true;$('#emerald-canvas').hidden=false;return}
 if(s?.phase!=='field'&&emeraldRenderer?.drawSpringHold(s)){screen.hidden=true;$('#emerald-canvas').hidden=false;return}
 if(!emeraldReady||!emeraldRenderer?.supports(s)||s.locked&&!s.airGates?.some(r=>r.remaining)&&!s.scope&&!s.surf&&!s.mirage?.scripted&&!s.mirageFloor?.phase&&!s.iceGym?.phase&&!s.spring&&!s.springTrainers?.challenger&&!s.cable&&!s.ferryAboard&&!s.obstacle&&!(s.awakening>=0)&&!s.dojo?.revealing&&!['dialogue','market','nav-incoming'].includes(menuState?.kind)){emeraldFallback();return}
 const signature=s.id+':'+s.player.graphic+':'+s.actors.map(a=>(a.mapId??s.id)+':'+a.id+':'+a.graphic).join(',');
 if(!emeraldRenderer.active||emeraldRenderer.currentId!==s.id){
  emeraldFallback();
  if(!emeraldPreparing&&emeraldBlocked!==signature){
   const renderer=emeraldRenderer,epoch=modeEpoch;emeraldPreparing=true;notify('Loading original '+fieldName(s,emeraldCatalog)+' geometry…');
   renderer.prepare(s).then(ok=>{if(epoch===modeEpoch&&mode==='emerald'&&renderer===emeraldRenderer){if(ok){emeraldBlocked='';notify(fieldName(s,emeraldCatalog)+' 3D ready')}else emeraldBlocked=signature}})
   .catch(e=>{if(renderer===emeraldRenderer){emeraldBlocked=signature;notify('Classic fallback: '+e.message)}})
   .finally(()=>{if(renderer===emeraldRenderer)emeraldPreparing=false});
  }
  return;
 }
 screen.hidden=true;$('#emerald-canvas').hidden=false;$('#adapter-name').textContent=fieldName(s,emeraldCatalog)+' · native 3D';$('#game-hint').textContent='Original field art · Classic for unsupported actors and scenes';
 if(!emeraldRenderer.draw(s))emeraldFallback();else menuField=s;
}
const cover=new Image();cover.onload=()=>$('#sample-cover').getContext('2d').drawImage(cover,0,0);cover.src='samples/cover.png';
function notify(msg){let el=$('#notice');el.textContent=msg;el.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.hidden=true,4000)}
function setBusy(v){pending=v;$('#pick').disabled=v;$('#sample').disabled=v;$('#recent-open').disabled=v;}
function inputMask(){let mask=0;for(const k of keys)mask|=keyMap[k]||0;for(const v of touches.values())mask|=v;for(const pad of navigator.getGamepads?.()||[]){if(!pad)continue;for(const [i,key] of Object.entries(padButtons))if(pad.buttons[i]?.pressed)mask|=key;if(pad.axes[0]<-.45)mask|=KEYS.LEFT;if(pad.axes[0]>.45)mask|=KEYS.RIGHT;if(pad.axes[1]<-.45)mask|=KEYS.UP;if(pad.axes[1]>.45)mask|=KEYS.DOWN;}if(mask&(KEYS.LEFT|KEYS.RIGHT))steer=null;if(mask&(KEYS.UP|KEYS.DOWN))steer=null;if(mode==='enhanced')mask|=groveKeys(state,steer);if(mode==='emerald'&&session?.isEmerald){if(pairedPresent)return pairedClock.input(mask);if(registrationClock.current)return registrationClock.input(mask);if(menuState?.kind==='fly')return flyClock.input(mask);if(menuState?.kind==='store-lift')return storeLift.input(mask);if(menuState?.kind==='lottery')return lottery.input(mask);if(menuState)return menuChoice.step(menuState,tickCount,mask);menuChoice.clear();return rescueChoice.step(emeraldState,tickCount,mask)}return mask;}
function releaseInputs(){pairedClock.request=null;menuChoice.clear();rescueChoice.clear();keys.clear();touches.clear();steer=null;document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))}
function setPaused(v){if(!session)return;paused=v;last=0;acc=0;lastStat=performance.now();lastStatFrame=emulator.count;releaseInputs();audio.clear();$('#pause').textContent=v?'Resume':'Pause';$('#paused-overlay').hidden=!v;document.body.dataset.paused=String(v);if(v)flushBattery();else if(!audio.muted)audio.unlock().catch(()=>{})}
async function getCore(){if(!creation){creation=Emulator.create(window.createMgbaModule,{locateFile:f=>new URL('vendor/mgba/'+f,import.meta.url).href,print:()=>{},printErr:()=>{}}).then(c=>emulator=c).catch(e=>{creation=null;throw e});}return creation}
function titleFromName(name){return name.replace(/\.(gba|gbc|gb)$/i,'')}
let batteryWarning=false;
async function flushBattery({required=false}={}){if(!session||!emulator?.loaded)return false;try{if(session.batteryReadFailed)throw Error('Original local save could not be read.');const stored=await persistBattery(emulator,session.digest);batteryWarning=false;return stored}catch(e){console.warn('Local battery save unavailable',e);if(!batteryWarning){notify('Local save could not be stored. Export your .sav before leaving.');batteryWarning=true}if(required)throw Error('Local save could not be stored. Export your .sav before leaving.');return false}}
function renderClassic(frame){if(!frame)return;const {width,height,pixels}=frame;if(screen.width!==width||screen.height!==height){screen.width=width;screen.height=height;screen.style.setProperty('--screen-ratio',String(width/height));displayFrame=null}
 if(!displayFrame)displayFrame=new ImageData(width,height);displayFrame.data.set(pixels);ctx.putImageData(displayFrame,0,0)}
async function startRom(bytes,name,{sample=false,remember=false}={}){
 if(pending)return;setBusy(true);$('#sample').textContent='Loading cartridge…';notify('Initializing mGBA WebAssembly…');
 try{
  if(!window.WebAssembly||!crypto?.subtle)throw new Error('This browser cannot run the secure WebAssembly player.');
  // Audio activation happens while the import/sample click remains user initiated.
  audio.unlock().catch(()=>{});
  const digest=await hexDigest(bytes),sha1=await hexDigest(bytes,'SHA-1'),isGrove=sha1===SAMPLE_SHA1,isEmerald=sha1===EMERALD_SHA1;
  let core=await getCore();if(session)await flushBattery({required:true});let battery=null,batteryReadFailed=false;try{battery=await getLocal('battery:'+digest)}catch{batteryReadFailed=true}core.close();
  const platform=/\.gba$/i.test(name)?0:/\.(gb|gbc)$/i.test(name)?1:-1;
  core.boot(bytes,platform);if(battery&&!core.loadBattery(new Uint8Array(battery)))batteryReadFailed=true;
  for(let n=0;n<12;n++){core.step();core.audio()}
  resetEmerald();session={digest,sha1,isGrove,isEmerald,batteryReadFailed,rom:isEmerald?bytes:null,name:isGrove?'Sunseed Grove':titleFromName(name),frameAtStart:core.count};
  if(remember&&!sample)await putLocal('recent',{bytes,name}).catch(()=>notify('Cartridge opened; browser storage could not remember it.'));
  if(garden){garden.last=null;garden.lastTime=null;garden.visits=0;garden.pulse=0;}
  state=isGrove?observeGrove(core.frame()):null;steer=null;mode='classic';modeEpoch++;paused=false;last=0;acc=0;tickCount=0;savedRoundtrip=null;releaseInputs();renderClassic(core.frame());
  player.hidden=false;library.hidden=true;screen.hidden=false;$('#garden').hidden=true;$('#normals').hidden=true;$('#classic').setAttribute('aria-pressed','true');$('#enhanced').setAttribute('aria-pressed','false');$('#enhanced').disabled=!(isGrove||isEmerald);$('#emerald-tools').hidden=!isEmerald;if(isEmerald)updateField();
  $('#adapter-name').textContent=isGrove?'Grove 3D available':isEmerald?'Emerald · native field preview (artwork required)':'Classic · Enhanced package not ported for this cartridge';
  $('#game-title').textContent=session.name;$('#console-type').textContent=core.platform;$('#game-hint').textContent=isGrove?'Guide the bee to the flower.':'Use your keyboard, touch controls or gamepad.';$('#pause').textContent='Pause';$('#paused-overlay').hidden=true;document.body.dataset.game='playing';document.body.dataset.mode=mode;
  lastFlush=performance.now();lastStat=lastFlush;lastStatFrame=core.count;lastRender=0;cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);batteryWarning=batteryReadFailed;notify(batteryReadFailed?'Local save could not be read. Play locally and export your .sav; automatic battery writes are disabled for this session.':'Cartridge running locally.');
 }catch(e){console.error(e);notify(e.message||'Could not start cartridge.');if(emulator?.loaded&&!session)emulator.close()}
 finally{setBusy(false);$('#sample').innerHTML='Play Sunseed Grove <span>▶</span>'}
}
function loop(now){
 if(!session)return;raf=requestAnimationFrame(loop);if(paused||document.hidden)return;
 const dt=last?Math.min(100,now-last):1000/emulator.rate;last=now;acc+=dt*emulator.rate/1000;let n=Math.min(5,Math.floor(acc));if(n===5)acc=0;else acc-=n;
 for(let i=0;i<n;i++){emulator.step(inputMask());if(mode==='emerald'&&session.isEmerald&&(pairedClock.state||singleClock.active||emeraldState?.phase==='registration'||emeraldState?.phase==='rescue'||menuState?.kind==='fly'||flyClock.page||storeLift.page||lottery.page||menuState?.kind==='nav-main'||menuState?.kind==='nav-map'||menuState?.kind==='nav-condition'||menuState?.kind==='nav-incoming'||springFloor(emeraldState?.id)||emeraldState?.spring||emeraldRenderer?.spring.active||emeraldState?.cable||emeraldState?.cableLoad||cableStation(emeraldState?.id)||emeraldState?.ferryAboard||emeraldState?.surf||emeraldRenderer?.surf?.active||emeraldState?.mirage||emeraldState?.mirageFloor||emeraldState?.iceGym||emeraldState?.iceGymLoad||emeraldRenderer?.iceLoadHold?.source||emeraldState?.ash||[0x5b18,0x2418,0x5518].includes(emeraldState?.id&65535)||emeraldState?.obstacle||emeraldRenderer?.obstacle.active||emeraldRenderer?.cycling.active||cyclingGraphic(emeraldState?.player?.graphic)||emeraldState?.dojo?.revealing||emeraldState?.airGates||emeraldState?.scope||menuState?.kind==='dialogue'||menuState?.kind==='market'||menuState?.kind==='sell'||menuState?.kind==='dex-viewer'||menuState?.kind==='dex-search'||menuState?.kind==='dex'&&menuState.detail))emeraldState=readEmerald();if(mode==='emerald'&&!emeraldPreparing){if(springFloor(emeraldState?.id)||emeraldRenderer?.spring.active||emeraldState?.cable||emeraldState?.cableLoad||cableStation(emeraldState?.id))emeraldRenderer?.trackCycling(cableView.observe(emeraldState,emeraldCatalog));else if(emeraldState?.ferryAboard)emeraldRenderer?.trackFerry(emeraldState);else if(emeraldState?.surf||emeraldRenderer?.surf?.active||emeraldState?.iceGym||emeraldState?.iceGymLoad||emeraldRenderer?.iceLoadHold?.source||emeraldState?.ash||emeraldState?.obstacle||emeraldRenderer?.obstacle.active||emeraldRenderer?.cycling.active||cyclingGraphic(emeraldState?.player?.graphic))emeraldRenderer?.trackCycling(emeraldState);}if(session.isGrove)state=observeGrove(emulator.frame())||state;audio.enqueue(emulator.audio());tickCount++}
 if(n){if(session.isEmerald&&now-lastObserve>=50){lastObserve=now;updateField()}if(mode==='classic')renderClassic(emulator.frame());else if(mode==='emerald'){if(now-lastRender>=33){lastRender=now;showEmerald(emeraldState)}else if(!screen.hidden)renderClassic(emulator.frame());}else if(garden&&state&&now-lastRender>33){lastRender=now;garden.draw(state,now/1000);}}
 if(now-lastFlush>15000){lastFlush=now;flushBattery()}
 if(now-lastStat>=500){let measured=Math.max(0,(emulator.count-lastStatFrame)*1000/(now-lastStat));$('#frame-count').textContent='FRAME '+emulator.count;$('#fps').textContent=measured.toFixed(0)+' FPS';$('#fps').title='Native target '+emulator.rate.toFixed(2)+' Hz';lastStat=now;lastStatFrame=emulator.count;}
}
async function switchMode(next){
 if(!session||next===mode||(next==='enhanced'&&mode==='emerald'))return;const epoch=++modeEpoch;
 if(next==='enhanced'&&session.isEmerald){mode='emerald';$('#garden').hidden=true;$('#normals').hidden=true;$('#classic').setAttribute('aria-pressed','false');$('#enhanced').setAttribute('aria-pressed','true');document.body.dataset.mode=mode;updateField();showEmerald(emeraldState);if(!emeraldReady)notify('Choose Import local artwork or Use hosted artwork to enable supported 3D maps.');return;}
 if(next==='enhanced'){
   if(!session.isGrove)return notify('Enhanced graphics are not available for this cartridge yet.');
   try{
    $('#enhanced').disabled=true;const {GroveRenderer}=await import('./grove.mjs');if(epoch!==modeEpoch||!session)return;
    if(!garden)garden=new GroveRenderer($('#garden'));mode='enhanced';screen.hidden=true;$('#garden').hidden=false;$('#normals').hidden=false;garden.draw(state,performance.now()/1000);
    $('#adapter-name').textContent='Grove WebGL scene · real cartridge state';$('#game-hint').textContent='Tap or drag to guide the bee; or use the D-pad.';
   }catch(e){console.error(e);notify('WebGL 2 could not start. Classic mode remains available.');return}
   finally{if(session?.isGrove)$('#enhanced').disabled=false;}
 }else{mode='classic';pairedClock.reset();pairedPresent=false;resetPairedHUD(rescueHud);cableView.reset();$('#emerald-canvas').style.filter='';registrationClock.reset();closeRegistration(registrationHud);menuChoice.clear();resetFieldMenuHud(menuHud);rescueChoice.clear();resetRescueHud(rescueHud);screen.hidden=false;$('#emerald-canvas').hidden=true;$('#garden').hidden=true;$('#normals').hidden=true;steer=null;renderClassic(emulator.frame());$('#adapter-name').textContent='Original cartridge pixels';$('#game-hint').textContent=session.isGrove?'Guide the bee to the flower.':'Classic cartridge running.'}
 $('#classic').setAttribute('aria-pressed',String(mode==='classic'));$('#enhanced').setAttribute('aria-pressed',String(mode==='enhanced'));document.body.dataset.mode=mode;
}
async function closeGame(){
 if(!session)return;try{await flushBattery({required:true})}catch(e){notify(e.message);if(!window.confirm('The battery save could not be stored. Leave this cartridge anyway?'))return}modeEpoch++;cancelAnimationFrame(raf);raf=0;audio.clear();releaseInputs();emulator.close();resetEmerald();session=null;state=null;mode='classic';last=0;paused=false;player.hidden=true;library.hidden=false;document.body.dataset.game='library';
 // Keep the renderer allocated and reuse it for subsequent Grove sessions; reset its observation/visit counters.
 if(garden){garden.last=null;garden.lastTime=null;garden.visits=0;garden.pulse=0;}await refreshRecent()
}
function captureState(){let bytes=emulator?.saveState();if(!bytes)throw new Error('Open a cartridge first.');return {digest:session.digest,core:CORE_VERSION,bytes}}
function loadState(record){if(!record||record.digest!==session?.digest||record.core!==CORE_VERSION)throw new Error('This state belongs to a different ROM or emulator build.');
 menuChoice.clear();flyClock.reset();resetFlyHUD(menuHud);storeLift.reset();lottery.reset();resetLilycoveHUD(menuHud);navMapClock.reset();sellClock.reset();marketClock.reset();dexViewerClock.reset();menuState=null;menuField=null;lastBagIcon=null;resetFieldMenuHud(menuHud);rescueChoice.clear();registrationClock.reset();closeRegistration(registrationHud);rescueClock.reset();singleClock.reset();rescueStage?.exit();if(!emulator.loadState(record.bytes instanceof Uint8Array?record.bytes:new Uint8Array(record.bytes)))throw new Error('mGBA rejected the state.');emeraldRenderer?.cycling.reset();emeraldRenderer?.airCamera.reset();emeraldRenderer?.obstacle.reset();emeraldRenderer?.ash.reset();for(const p of emeraldRenderer?.people.values()||[])p.frame=null;audio.clear();last=0;acc=0;lastStat=performance.now();lastStatFrame=emulator.count;if(session.isGrove)state=observeGrove(emulator.frame())||state;if(mode==='classic')renderClassic(emulator.frame());else if(mode==='emerald'){updateField();showEmerald(emeraldState)}else garden?.draw(state,performance.now()/1000);notify('State restored.');}
function safeName(){return (session?.name||'cartridge').replace(/[^a-zA-Z0-9_-]/g,'_')}
async function refreshRecent(){const recent=await getLocal('recent').catch(()=>null);$('#recent').hidden=!recent;if(recent)$('#recent-open').textContent=titleFromName(recent.name)}
$('#pick').onclick=()=>{$('#rom-file').value='';$('#rom-file').click()};$('#rom-file').onchange=async e=>{let f=e.target.files[0];if(!f)return;if(!/\.(gba|gb|gbc)$/i.test(f.name)||f.size>32*1024*1024||f.size<192)return notify('Choose an unzipped .gba, .gb or .gbc ROM up to 32 MB.');try{await startRom(new Uint8Array(await f.arrayBuffer()),f.name,{remember:$('#remember-rom').checked})}catch(e){notify(e.message)}};
$('#sample').onclick=async()=>{try{audio.unlock().catch(()=>{});const response=await fetch('samples/sunseed.gba');if(!response.ok)throw new Error('Sample cartridge could not be retrieved.');await startRom(new Uint8Array(await response.arrayBuffer()),'sunseed.gba',{sample:true})}catch(e){notify(e.message)}};
$('#recent-open').onclick=async()=>{const q=await getLocal('recent').catch(()=>null);if(q)await startRom(new Uint8Array(q.bytes),q.name);};$('#recent-remove').onclick=async()=>{await putLocal('recent',null);refreshRecent();notify('Forgot the remembered ROM. Battery saves remain local.')};
$('#library-back').onclick=closeGame;$('#pause').onclick=()=>setPaused(!paused);$('#mute').onclick=async()=>{audio.setMuted(!audio.muted);$('#mute').textContent=audio.muted?'Sound off':'Sound on';if(!audio.muted)try{if(!await audio.unlock())notify('Sound unavailable until the browser permits audio.')}catch{notify('Sound unavailable.')}};$('#reset').onclick=async()=>{if(!session)return;try{await flushBattery({required:true})}catch(e){notify(e.message);if(!window.confirm('The battery save could not be stored. Reset the cartridge anyway?'))return}emulator.reset();flyClock.reset();resetFlyHUD(menuHud);storeLift.reset();lottery.reset();resetLilycoveHUD(menuHud);navMapClock.reset();sellClock.reset();marketClock.reset();dexViewerClock.reset();menuState=null;menuField=null;lastBagIcon=null;menuChoice.clear();resetFieldMenuHud(menuHud);registrationClock.reset();closeRegistration(registrationHud);rescueClock.reset();singleClock.reset();rescueStage?.exit();audio.clear();last=0;acc=0;lastStat=performance.now();lastStatFrame=emulator.count;releaseInputs();notify('Cartridge restarted.')};
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if($('#machine').requestFullscreen)await $('#machine').requestFullscreen();else notify('Fullscreen is unavailable in this browser. Rotate to landscape instead.')}catch{notify('Fullscreen is not available.')}};
$('#pick-graphics').onclick=()=>{$('#graphics-files').value='';$('#graphics-files').click()};
$('#graphics-files').onchange=async e=>{if(!session?.isEmerald)return;try{const catalog=await getCatalog(),source=new LocalAssets(e.target.files,catalog);if(!source.has('scene.json')||!source.has('scene.bin'))throw Error('Choose the extracted Littleroot artwork folder.');await configureEmerald(source,catalog)}catch(e){notify(e.message)}};
$('#server-graphics').onclick=async()=>{if(!session?.isEmerald)return;try{const catalog=await getCatalog(),source=new RemoteAssets('graphics/emerald-v2/',catalog);await configureEmerald(source,catalog)}catch(e){notify('Hosted artwork unavailable. Use a local artwork folder.')}};
$('#classic').onclick=()=>switchMode('classic');$('#enhanced').onclick=()=>switchMode('enhanced');$('#normals').onclick=()=>{if(!garden)return;garden.setNormals(!garden.inspecting);$('#normals').setAttribute('aria-pressed',String(garden.inspecting));if(paused)garden.draw(state,performance.now()/1000)};
$('#save-state').onclick=async()=>{try{const record=captureState();await putLocal('state:'+session.digest,record);savedRoundtrip=record;notify('State saved to this device.')}catch(e){notify(e.message)}};
$('#load-state').onclick=async()=>{try{const record=await getLocal('state:'+session.digest).catch(()=>savedRoundtrip);if(!record)return notify('No saved state for this cartridge.');loadState(record)}catch(e){notify(e.message)}};
$('#export-state').onclick=()=>{try{const r=captureState(),head=new TextEncoder().encode(JSON.stringify({version:1,digest:r.digest,core:r.core})+'\n'),out=new Uint8Array(head.length+r.bytes.length);out.set(head);out.set(r.bytes,head.length);downloadBytes(out,safeName()+'.prismstate');notify('State exported.')}catch(e){notify(e.message)}};
$('#import-state').onclick=()=>{$('#state-file').value='';$('#state-file').click()};$('#state-file').onchange=async e=>{try{let file=e.target.files[0];if(!file)return;if(file.size>3*1024*1024)throw Error('State file too large.');let b=new Uint8Array(await file.arrayBuffer()),i=b.indexOf(10);if(i<0||i>1024)throw Error('Invalid state file.');let h=JSON.parse(new TextDecoder().decode(b.subarray(0,i)));if(h.version!==1)throw Error('Unsupported state version.');loadState({...h,bytes:b.slice(i+1)})}catch(e){notify(e.message||'Invalid state file.')}};
$('#export-sav').onclick=()=>{const b=emulator.saveBattery();if(!b)return notify('This cartridge does not have battery-backed save data.');downloadBytes(b,safeName()+'.sav');notify('Battery save exported.')};
$('#import-sav').onclick=()=>{$('#sav-file').value='';$('#sav-file').click()};$('#sav-file').onchange=async e=>{let f=e.target.files[0],target=session;if(!f||!target)return;try{if(f.size>1024*1024||f.size===0)throw Error('Invalid battery save file.');const bytes=new Uint8Array(await f.arrayBuffer());if(session!==target)throw Error('Cartridge changed before import.');if(!emulator.loadBattery(bytes))throw Error('mGBA rejected this battery save.');if(!await flushBattery({required:true}))throw Error('This cartridge has no local battery data.');if(session===target)notify('Battery save imported.')}catch(e){notify(e.message)}};
document.addEventListener('keydown',e=>{if(!session||e.target.closest('input,textarea,select')||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='Escape'){if(!e.repeat)setPaused(!paused);return}if(keyMap[e.code]){e.preventDefault();if(!paused)keys.add(e.code)}});
document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',releaseInputs);
document.querySelectorAll('[data-key]').forEach(b=>{const v=Number(b.dataset.key);b.addEventListener('pointerdown',e=>{if(paused||!session)return;e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,v);b.classList.add('held');if(!audio.muted)audio.unlock().catch(()=>{})});function end(e){touches.delete(e.pointerId);b.classList.toggle('held',[...touches.values()].includes(v))}b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);b.addEventListener('lostpointercapture',end)});
function steerTo(e){if(mode==='enhanced'&&garden&&!paused){e.preventDefault();steer=garden.pointerToTarget(e.clientX,e.clientY)}}
$('#garden').addEventListener('pointerdown',e=>{$('#garden').setPointerCapture(e.pointerId);steerTo(e)});$('#garden').addEventListener('pointermove',e=>{if(e.buttons||$('#garden').hasPointerCapture(e.pointerId))steerTo(e)});
document.addEventListener('visibilitychange',()=>{releaseInputs();last=0;acc=0;if(document.hidden){audio.clear();flushBattery()}});window.addEventListener('pagehide',()=>{audio.clear();flushBattery()});
refreshRecent();

const airPointers=new Map();
const airCanvas=$('#emerald-canvas'),airActive=()=>mode==='emerald'&&emeraldState?.id===0x010c&&emeraldRenderer?.active&&!paused;
airCanvas.addEventListener('pointerdown',e=>{if(!airActive())return;e.preventDefault();airCanvas.setPointerCapture(e.pointerId);airPointers.set(e.pointerId,[e.clientX,e.clientY])});
airCanvas.addEventListener('pointermove',e=>{if(!airActive()||!airPointers.has(e.pointerId))return;const prev=airPointers.get(e.pointerId),other=[...airPointers].find(([id])=>id!==e.pointerId)?.[1],b=airCanvas.getBoundingClientRect(),next=[e.clientX,e.clientY];let scale=1,drag=[(next[0]-prev[0])/b.width,(next[1]-prev[1])/b.height];if(other){const d=Math.hypot(prev[0]-other[0],prev[1]-other[1]);if(d>1)scale=Math.hypot(next[0]-other[0],next[1]-other[1])/d;drag=drag.map(v=>v*.5)}airPointers.set(e.pointerId,next);emeraldRenderer.airGesture(drag,scale)});
for(const event of ['pointerup','pointercancel','lostpointercapture'])airCanvas.addEventListener(event,e=>airPointers.delete(e.pointerId));
airCanvas.addEventListener('wheel',e=>{if(airActive()){e.preventDefault();emeraldRenderer.airGesture([0,0],Math.exp(-e.deltaY*.001))}},{passive:false});
