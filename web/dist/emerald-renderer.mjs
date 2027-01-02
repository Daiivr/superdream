import {shoalInk} from './emerald-shoal-cave.mjs';
import {ICE_GYM,IceGymMotion,IceLoadHold,iceGymGeometry,iceGymPose,iceGymCamera,iceGymOpacity} from './emerald-ice-gym.mjs';
import {DiveLens} from './emerald-dive-light.mjs';
import {awakeningStage,legendPalette,awakeningCamera,awakeningSignal,awakeningInk,AwakeningPressure} from './emerald-awakening.mjs';
import {FlightArrival,arrivalSupported,arrivalGrip,arrivalPalette} from './emerald-flight-arrival.mjs';
import {AIR_GATE_MAP,AIR_MOUNTS,validAirGates,AirGateCamera,airGateLean,airGateMesh,updateAirGateMesh} from './emerald-air-gate.mjs';
import {scopeTilt} from './emerald-field-scope.mjs';
import {actorGround,regionGround} from './emerald-ledge-relief.mjs';
import {SurfRide,surfPalette,applySurfSkin} from './emerald-surf.mjs';
import {validateRig,decodeSkin} from './emerald-skin.mjs';
import {mirageActors,mirageCamera,mirageInk} from './emerald-mirage.mjs';
import {mirageFloorPose,mirageFloorOpacity,mirageFloorGeometry,mirageFloorInk} from './emerald-mirage-floor.mjs';
import {SpringJet,springFloor,SPRING_LENS_GLSL} from './emerald-spring.mjs';
import {CableRide,CABLE_SKYWAY,cableStation,cableProjection,cableAssetsReady} from './emerald-cable.mjs';
import {terrainSeam,terrainSeamTouches} from './emerald-terrain-seam.mjs';
import {waterfallLevel,waterfallEase,waterfallCurtain} from './emerald-waterfall.mjs';
import {AshField} from './emerald-ash-field.mjs';
import {ASH_MAP} from './emerald-ash-reader.mjs';
// Portions adapted from Superdream Emerald Renderer.swift, Region.swift and EmeraldProfile.swift.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
import * as T from './vendor/three/three.module.min.js';
import {validateChunk,decodeNativeChunk} from './emerald-mesh.mjs';
import {checkedAsset} from './emerald-assets.mjs';
import {fieldMaterial,fieldShadowMaterial,metalFieldProjection,nativeSunProjection,nativeWalkWeights,nativeContacts,resetNativeContacts} from './emerald-field-shading.mjs';
import {loadGrove,replacesGrass,nativeWoodIndices,groveBudget,requiresOriginalField} from './emerald-grove.mjs';
import {HorizonScene} from './emerald-horizon.mjs';
import {WindField} from './emerald-wind.mjs';
import {GroveScene,groveSoilMaterial} from './emerald-grove-renderer.mjs';
import {TOWN,normalizeMap,planPlacements,fieldCamera,supportedField,actorAsset,fieldActors,actorKey} from './emerald-regions.mjs';
import {Ferry,nativeCoastalStride} from './emerald-ferry.mjs';
import {dojoUniform,dojoBackdrop} from './emerald-dojo-light.mjs';
import {FieldBreak} from './emerald-field-break.mjs';
import {FieldCycling,cyclingGraphic,sampleCyclingFrames,samplePackedCycleFrames} from './emerald-cycling.mjs';
import {Circuit} from './emerald-circuit.mjs';
import {RescueInkRenderer} from './emerald-rescue-ink.mjs';
const angle=face=>face===2?Math.PI:face===3?-Math.PI/2:face===4?Math.PI/2:0;
const nextTick=()=>new Promise(r=>setTimeout(r,0));
// Retain the original native pose/camera interface while streaming current
// region chunks and only the linked regions that intersect the visible view.
export class EmeraldRenderer {
 constructor(canvas,source,catalog){
  this.source=source;this.catalog=catalog;this.canvas=canvas;this.dead=false;
  this.renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
  const gl=this.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info'),gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'';
  this.software=!gpu||/software|swiftshader|llvmpipe/i.test(gpu);
  this.renderer.setPixelRatio(this.software?.60:Math.min(1.25,devicePixelRatio||1));this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.scene=new T.Scene();this.scene.background=new T.Color(0x99c7b2);this.scene.add(new T.HemisphereLight(0xfff0c4,0x7094a1,1.5));const legacySun=new T.DirectionalLight(0xffedbb,2.0);legacySun.position.set(32.4,20,8.6);this.scene.add(legacySun);
  const size=this.software?768:1600;this.sunTarget=new T.WebGLRenderTarget(size,size,{depthBuffer:true,stencilBuffer:false});this.sunTarget.depthTexture=new T.DepthTexture(size,size,T.UnsignedShortType);this.sunTarget.depthTexture.compareFunction=T.LessEqualCompare;this.sunTarget.depthTexture.minFilter=this.sunTarget.depthTexture.magFilter=T.LinearFilter;
  this.wind=new WindField(this.renderer);this.fieldUniforms={...this.wind.uniforms,diveWater:{value:new T.Vector4()},diveFlow:{value:new T.Vector2()},surfEnabled:{value:0},surfContact:{value:new T.Vector4()},surfRing:{value:new T.Vector4()},surfCourse:{value:new T.Vector3()},skyway:{value:0},skywayTime:{value:0},falls:{value:[new T.Vector4(),new T.Vector4()]},fallFlow:{value:new T.Vector4()},dojoLamp:{value:new T.Vector4()},sunMatrix:{value:new T.Matrix4()},sunSpan:{value:new T.Vector2()},shadow:{value:this.sunTarget.depthTexture},shadowResolution:{value:size},hero:{value:new T.Vector2()},regional:{value:0},clock:{value:0},screenHeight:{value:1},contacts:{value:nativeContacts()}};this.fieldMaterials=new Map();this.shadowDirty=true;this.groveShare=1;this.groveCastShare=1;this.groveBudgetKey=null;
  this.camera=new T.PerspectiveCamera(42,1,.1,250);
  this.frustum=new T.Frustum();this.matrix=new T.Matrix4();
  this.airCamera=new AirGateCamera();this.airMeshes=[];this.seamMaterials=new Map();this.maps=new Map();this.mapRequests=new Map();this.placements=[];this.textures=new Map();this.materials=new Map();this.models=new Map();this.people=new Map();this.spans=new Map();this.pending=new Set();
  this.arrival=new FlightArrival();this.arrivalInk=new RescueInkRenderer();this.scene.add(this.arrivalInk.mesh);this.arrivalGrips=new Map();this.arrivalWarm=new Set();this.arrivalValid=new Set();this.surf=new SurfRide();this.diveLens=new DiveLens(this.renderer);this.surfInk=new RescueInkRenderer();this.scene.add(this.surfInk.mesh);this.mirageInk=new RescueInkRenderer();this.scene.add(this.mirageInk.mesh);this.mirageFloorInk=new RescueInkRenderer();this.shoalInk=new RescueInkRenderer();this.scene.add(this.shoalInk.mesh);this.iceGymMotion=new IceGymMotion();this.iceLoadHold=new IceLoadHold();this.scene.add(this.mirageFloorInk.mesh);this.mirageRock=null;this.mirageCells="";this.spring=new SpringJet();this.springInk=new RescueInkRenderer();this.scene.add(this.springInk.mesh);this.springOverlay=new T.Scene();this.springOverlayCamera=new T.Camera();this.springLensMaterial=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{jet:{value:new T.Vector4()},aspect:{value:1}},vertexShader:'varying vec2 vUV;void main(){vUV=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 vUV;uniform vec4 jet;uniform float aspect;${SPRING_LENS_GLSL} void main(){gl_FragColor=springLens(vec2(vUV.x,1.-vUV.y),aspect,jet);
#include <colorspace_fragment>
}`});this.springLensMesh=new T.Mesh(new T.PlaneGeometry(2,2),this.springLensMaterial);this.springLensMesh.frustumCulled=false;this.springOverlay.add(this.springLensMesh);this.springWarm=null;this.fallsInk=new RescueInkRenderer();this.scene.add(this.fallsInk.mesh);this.ash=new AshField();this.ashInk=new RescueInkRenderer();this.scene.add(this.ashInk.mesh);this.ferry=new Ferry();this.cable=new CableRide();this.cableWarm=null;this.cycling=new FieldCycling();this.circuit=new Circuit();this.circuitInk=new RescueInkRenderer();this.scene.add(this.circuitInk.mesh);this.obstacle=new FieldBreak();this.fieldBreakWarm=new Set();this.awakeningPressure=new AwakeningPressure(this.renderer);this.awakeningInk=new RescueInkRenderer();this.scene.add(this.awakeningInk.mesh);this.obstacleInk=new RescueInkRenderer();this.scene.add(this.obstacleInk.mesh);
  this.ferryWake=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false}));this.ferryWake.visible=false;this.ferryWake.frustumCulled=false;this.ferryWake.renderOrder=12;this.scene.add(this.ferryWake);
  this.horizon=new HorizonScene(this);this.currentId=null;this.current=null;this.active=false;this.busy=false;this.last=0;this.epoch=0;this.clock=0;this.error=null;this.blockedActors='';
 }
 // Metadata is small; actual artwork is mounted only when a region is visited.
 async init(){await this.getMap(TOWN);try{const bytes=await checkedAsset(this.source,this.catalog,'sun.bin');this.bake=new T.DataTexture(bytes.slice(0,384*384*4),384,384,T.RGBAFormat);this.bake.flipY=false;this.bake.minFilter=this.bake.magFilter=T.LinearFilter;this.bake.needsUpdate=true}catch(e){this.bake=null;this.nativeLightingUnavailable=e.message}}
 supports(s){return (!s?.renderOnly||!!this.bake)&&supportedField(s,this.catalog)}
 get meshes(){return new Map(Array.from(this.maps).flatMap(([id,m])=>Array.from(m.meshes,([i,mesh])=>[`${id}:${i}`,mesh])))}
 async getMap(id){
  if(this.maps.has(id))return this.maps.get(id);if(!this.catalog.areas[id])throw Error('Map not ported');
  if(!this.mapRequests.has(id))this.mapRequests.set(id,(async()=>{
   const spec=this.catalog.areas[id],raw=await checkedAsset(this.source,this.catalog,spec.metadata);
   const meta=normalizeMap(JSON.parse(new TextDecoder().decode(raw)),spec,this.catalog);
   if(spec.eventsFrom){const source=await this.getMap(spec.eventsFrom);for(const k of ["actors","graphics","propIDs","berths","fieldModels"])if(source.meta[k]!==undefined)meta[k]=source.meta[k]}
   if(Object.values(meta.graphics).includes(60)&&this.catalog.entries['props/branches.json']){
    const b=JSON.parse(new TextDecoder().decode(await checkedAsset(this.source,this.catalog,'props/branches.json')));
    if(!Array.isArray(b)||b.length>16||b.some(v=>!Array.isArray(v)||v.length!==4||!v.every(Number.isFinite)))throw Error('Invalid original berry branch positions');
    meta.berryBranches=b;
   }
   if(this.dead)throw Error('Graphics session was closed');
   const root=new T.Group();root.visible=false;this.scene.add(root);
   const m={meta,root,meshes:new Map(),geometries:new Map(),stamp:++this.clock};this.maps.set(id,m);return m;
  })().finally(()=>this.mapRequests.delete(id)));
  return this.mapRequests.get(id);
 }
 async texture(name,linear=false){
  if(!name)return null;
  const textureKey=name+':'+linear;if(!this.textures.has(textureKey))this.textures.set(textureKey,(async()=>{
   const b=await checkedAsset(this.source,this.catalog,name),url=URL.createObjectURL(new Blob([b],{type:'image/png'}));try{
    const t=await new T.TextureLoader().loadAsync(url);t.colorSpace=linear?T.NoColorSpace:T.SRGBColorSpace;t.flipY=false;t.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());t.wrapS=t.wrapT=T.ClampToEdgeWrapping;return t;
   }finally{URL.revokeObjectURL(url)}
  })().catch(e=>{this.textures.delete(textureKey);throw e}));
  return this.textures.get(textureKey);
 }
 async material(c){
  const key=c.material+':'+(c.texture||'none');
  if(!this.materials.has(key))this.materials.set(key,(async()=>new T.MeshLambertMaterial({vertexColors:true,map:await this.texture(c.texture),side:T.DoubleSide,alphaTest:c.texture&&c.actor===0?.35:0}))().catch(e=>{this.materials.delete(key);throw e}));
  return this.materials.get(key);
 }
 async geometry(c,pool,animate=false,native=false,grove=null){
  const step=!native&&this.software&&c.actor===0?([3,5,6,7].includes(c.material)?5:c.material===2?2:1):1;
  const key=[c.source,c.vertex,c.start,c.count,c.stride,c.poses,step,animate,!!grove,c.ashTag||0].join(':');
  if(!pool.has(key))pool.set(key,(async()=>{
   const end=c.vertex+c.stride*(animate?c.poses:1),spanKey=[c.source,c.vertex,end].join(':');let span=this.spans.get(spanKey);
   if(!span){span=this.source.read(c.source,c.vertex,end);this.spans.set(spanKey,span)}
   let [vertices,indexBytes]=await Promise.all([span,this.source.read(c.source,c.start,c.start+c.count*4)]);if(grove&&c.actor===0){if(c.region&&c.ashTag!==1130&&replacesGrass(c,vertices,indexBytes))return null;if(!c.region&&[3,5].includes(c.material)&&!grove.ground.has(c.i)){indexBytes=nativeWoodIndices(c,vertices,indexBytes,c.material===5&&!grove.stones.has(c.i));if(!indexBytes.length)return null;c={...c,count:indexBytes.length/4}}}
   const a=decodeNativeChunk(c,vertices,indexBytes,{step,animate});
   if(this.dead)throw Error('Graphics session closed');
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a.positions,3));g.setAttribute('normal',new T.BufferAttribute(a.normals,3));g.setAttribute('color',new T.BufferAttribute(a.colors,3));g.setAttribute('uv',new T.BufferAttribute(a.uv,2));g.setAttribute('tree',new T.BufferAttribute(a.tree,1));if(a.ashBlade)g.setAttribute('ashBlade',new T.BufferAttribute(a.ashBlade,2));g.setIndex(new T.BufferAttribute(a.indices,1));if(a.poses.length){g.morphAttributes.position=a.poses.map(p=>new T.BufferAttribute(p,3));g.morphAttributes.normal=a.poseNormals.map(p=>new T.BufferAttribute(p,3))}g.computeBoundingSphere();if(c.skin!==undefined)g.userData.sourceIndices=a.sourceIndices;return g;
  })().catch(e=>{pool.delete(key);throw e}));
  return pool.get(key);
 }
 async nativeMaterial(c,grovePose=0){
  const key=[c.material,c.texture||'none',c.actor||0,!!c.region,grovePose,c.ashTag||0].join(':');
  if(!this.fieldMaterials.has(key))this.fieldMaterials.set(key,(async()=>{const coast=[44,45,46,48,49].includes(c.material)&&c.actor===0;const tex=await this.texture(coast?'strandArena/t1.png':c.texture,c.material===2);if(coast){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true}const m=fieldMaterial(c,tex,this.fieldUniforms,this.bake,grovePose);return {material:m,shadow:fieldShadowMaterial(m)}})().catch(e=>{this.fieldMaterials.delete(key);throw e}));
  return this.fieldMaterials.get(key)
 }
 setupNativeMesh(mesh,parts,c,map=null){
  mesh.userData.shadow=parts.shadow;mesh.userData.field=parts.material;mesh.userData.chunk=c;
  mesh.onBeforeRender=(_,scene,camera,geometry,material)=>{if(c.ashTag===1130&&material.uniforms?.ashCoat){const q=this.ash.coat(c.x,c.z,map?.meta.id===this.currentId,globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false);material.uniforms.ashCoat.value.set(...q.coat);material.uniforms.ashAction.value.set(...q.action);material.uniformsNeedUpdate=true}if(material.uniforms?.springAction){material.uniforms.springAction.value.set(...(mesh.userData.springAction||[0,0]));material.uniformsNeedUpdate=true}if(material.uniforms?.scopeReveal){material.uniforms.scopeReveal.value.set(...(mesh.userData.scopeReveal||[0,0,0,0]));material.uniforms.scopeScale.value=mesh.userData.scopeScale??1;material.uniformsNeedUpdate=true}if(material.uniforms?.flightLid){material.uniforms.flightLid.value=mesh.userData.flightLid??0;material.uniformsNeedUpdate=true}if(material.uniforms?.legendActor){material.uniforms.legendActor.value=mesh.userData.legendActor??0;material.uniforms.legendEye.value.set(...(mesh.userData.legendEye||[0,0]));material.uniforms.awakeningTime.value=this.awakeningTime??-1;material.uniforms.awakeningTheater.value=this.awakeningId===0x5518?-1:this.awakeningId===0x2418?1:0;const fronts=this.awakeningSignal?.fronts;for(const [i,key] of ["awakeningOrb","awakeningHead","awakeningPulse"].entries())material.uniforms[key].value.set(...(fronts?.[i]||[0,0,0,0]));material.uniformsNeedUpdate=true}if(material.uniforms?.fieldFlash){material.uniforms.fieldFlash.value=mesh.userData.fieldFlash??0;material.uniformsNeedUpdate=true}if(material.uniforms?.regionDraw){material.uniforms.regionDraw.value=c.region?1:map?.meta.id===TOWN&&this.currentId!==TOWN?2:0;material.uniforms.regionOffset.value.set(map?.root.position.x||0,map?.root.position.z||0);if(material.uniforms.horizonVeil)material.uniforms.horizonVeil.value=map?.veil||0;if(material.uniforms.waterHome){const at=map?.meta.at||[0,0];material.uniforms.waterHome.value.set(at[0]-(map?.root.position.x||0),at[1]-(map?.root.position.z||0))}if(material.uniforms.grovePose){const g=map?.grove?.map;material.uniforms.grovePose.value=!g?0:c.region?4:g.stones.has(c.i)?3:c.material===5||g.leafy.has(c.i)?2:1}material.uniformsNeedUpdate=true}};
  return mesh
 }
 async prepareGrove(m){
  if(!this.bake||m.meta.indoor||m.grove||m.groveChecked)return !!m.grove;
  try{const data=await loadGrove(this.source,this.catalog,m.meta.id,this.grovePlants);if(!data)return false;this.grovePlants=data.plants;const g=new GroveScene(data.plants,data.map,this.fieldUniforms);m.grove={...data,scene:g};this.scene.add(g.root);return true}catch(e){this.groveError=e.message;return false}finally{m.groveChecked=true}
 }
 async loadTerrain(m,c){
  const native=!!this.bake&&(m.meta.indoor||m.grove||m.meta.nativeWithoutGrove);let [g,parts]=await Promise.all([this.geometry(c,m.geometries,false,native,m.grove?.map),native?this.nativeMaterial(c,!m.grove?0:c.region?4:m.grove.map.stones.has(c.i)?3:c.material===5||m.grove.map.leafy.has(c.i)?2:1):this.material(c).then(material=>({material,shadow:null}))]);
  if(this.dead||m.disposed)return;if(!g){m.meshes.set(c.i,null);return}
  const painted=m.grove&&(c.region?c.material===1&&m.grove.map.soil:m.grove.map.ground.has(c.i));if(painted){m.grove.soilMaterial??=groveSoilMaterial(m.grove.scene,this.fieldUniforms,m.meta.id===TOWN&&this.currentId!==TOWN);parts={material:m.grove.soilMaterial,shadow:parts.shadow};}const mesh=this.setupNativeMesh(new T.Mesh(g,parts.material),parts,c,m);mesh.visible=false;this.shadowDirty=true;
  if(c.region){mesh.position.set(c.x,c.y+.012,c.z);mesh.rotation.y=c.yaw;mesh.scale.setScalar(c.scale)}
  m.root.add(mesh);m.meshes.set(c.i,mesh);
 }
 async getModel(desc){
  const cacheKey=(this.nativeField?'native:':'legacy:')+desc.key;if(this.models.has(cacheKey)){const model=await this.models.get(cacheKey);model.last=++this.clock;return model}
  this.models.set(cacheKey,(async()=>{
   let chunks,rigs=null;
   if(desc.kind==='town'){
    const town=await this.getMap(TOWN);chunks=town.meta.chunks.filter(c=>c.actor===desc.alias);
   }else{
    const file=desc.key+'/scene.json',mesh=desc.key+'/scene.bin',raw=await checkedAsset(this.source,this.catalog,file),meta=JSON.parse(new TextDecoder().decode(raw));
    if(meta.bytes!==this.catalog.entries[mesh].bytes||!meta.chunks?.length||meta.chunks.length>(desc.key==='rescue'?8192:64))throw Error('Invalid native actor model');
    rigs=/^dex\/(183|184|313|305|309|310|404|405|406)(-shiny)?$/.test(desc.key)?meta.rigs:null;chunks=meta.chunks.filter(c=>desc.key!=='rescue'||c.actor===401&&c.material===12).map(c=>({...validateChunk(c,meta.bytes),source:mesh,texture:c.tex?desc.key+'/t'+c.tex+'.png':null}));
   }
   if(!chunks.length)throw Error('Missing native actor artwork');
   if(/^humans\/(3|93)$/.test(desc.key)&&!this.arrivalGrips.has(desc.key)){const c=chunks[0];const bytes=await checkedAsset(this.source,this.catalog,c.source);this.arrivalGrips.set(desc.key,arrivalGrip(bytes,c.vertex,c.stride,c.poses))}

   const pool=new Map(),parts=await Promise.all(chunks.map(async c=>{
    const g=await this.geometry(c,pool,c.poses>1&&(this.nativeField||!this.software),this.nativeField),mat=await (this.nativeField?this.nativeMaterial(c):this.material(c).then(material=>({material,shadow:null})));
    let skin=null,joints=null;if(rigs?.[String(c.actor)]&&Number.isInteger(c.skin)&&g.userData.sourceIndices){joints=validateRig(rigs[String(c.actor)]);skin=decodeSkin(await this.source.read(c.source,c.skin,c.skin+c.stride/20*8),g.userData.sourceIndices,c.stride/20,joints.length)}return {g,mat,chunk:c,skin,joints}
   }));
   return {parts,pool,last:++this.clock};
  })().catch(e=>{this.models.delete(cacheKey);throw e}));
  return this.models.get(cacheKey);
 }
 descriptor(a,map){
  const d=actorAsset(a,map,this.catalog);
  if(!d)return null;
  // Earlier local artwork installs have only the native town archive.
  if(d.kind==='human'&&this.source.has&&!this.source.has(d.key+'/scene.json')&&map.id===TOWN&&a.graphic!==89)return {kind:'town',key:'town/'+a.id,alias:a.id,scale:[5,6].includes(a.id)?1:.84};
  return d;
 }
 fieldCast(s,map){this.ash.sample(s);let actors=iceGymPose(s.iceGym,mirageFloorPose(s.mirageFloor,mirageActors(s.mirage,fieldActors(s,map))));if(springFloor(map.id)){this.spring.sample(s.id,s.locked,s.spring,s.frame);const position=this.spring.avatar?[this.spring.avatar.px,this.spring.avatar.pz]:[s.player.px,s.player.pz];actors=this.spring.stage(actors,position,s.springTrainers,s.frame)}else if(this.spring.discharge)this.spring.reset();if(s.renderOnly||cableStation(map.id)){this.ferry.reset();this.cycling.reset();this.circuit.reset();this.obstacle.reset()}if(s.renderOnly)return actors;if(this.nativeField&&[0x5b18,0x2418,0x5518].includes(s.id&65535))return awakeningStage(s,actors,this.catalog);if(s.arrival&&arrivalSupported(s.arrival,this.catalog)){const key='humans/'+(s.arrival.crew.girl?93:3);return this.arrival.sample(s.arrival,actors,map.id,this.arrivalGrips.get(key))}this.arrival.reset();if(cableStation(map.id)){const ride=this.cable.sample(s.cable,map.id,actors,s.frame);return ride?.actors||actors}this.cable.reset();if(s.id===10){if(!this.circuit.sample(map.circuit,s))throw Error('Native Wattson circuit layout or live grid unavailable');actors.push(...this.circuit.buttons())}else this.circuit.reset();return this.surf.sample(s,this.obstacle.sample(s,this.cycling.sample(s,this.ferry.sample(s,map,actors))),this.catalog,map).map(a=>s.falls?{...a,lift:(a.lift||0)+waterfallLevel(s,a.px,a.pz)}:a)}
 trackCycling(s){if(!s||!this.active)return;this.iceLoadHold.observe(s);if(this.iceLoadHold.active)return;this.iceGymMotion.sample(s.iceGym);if(s.diveTransition&&this.surf.hold(s,this.catalog,this.current.meta))return;if(s.phase!=='field'){if(!s.diveTransition){this.surf.crossing=null;this.surf.held=null;this.surf.holdDestination=null}this.ash.reset();this.cycling.suspend();if(this.spring.active&&!this.spring.hold(s.springLoad,s.frame))this.spring.reset();return}if(this.currentId===s.id){this.fieldCast(s,this.current.meta);this.warmFieldBreak(s)}}
 warmFieldBreak(s){
  if(!this.nativeField||!s.breakPartners?.length)return;
  const cue=[89,93].includes(s.player.graphic)?93:3,keys=['humans/'+cue,...s.breakPartners.map(id=>'dex/'+id)];
  for(const key of keys)if(!this.fieldBreakWarm.has(key)&&this.catalog.entries[key+'/scene.json']){
   this.fieldBreakWarm.add(key);this.getModel({kind:key.startsWith('dex/')?'prop':'human',key,scale:.84}).catch(()=>{});
  }
 }
 warmArrival(p){
  if(!p?.crew||!this.nativeField)return;const c=p.crew,keys=['humans/'+(c.girl?92:2),'humans/'+(c.girl?93:3),'dex/'+c.species+(c.shiny?'-shiny':''),'rescue'];if(![305,309,310,406].includes(c.species))return;for(const key of keys)if(!this.arrivalWarm.has(key)&&this.catalog.entries[key+'/scene.json']&&this.catalog.entries[key+'/scene.bin']){this.arrivalWarm.add(key);this.getModel({kind:key.startsWith('humans/')?'human':'prop',key}).then(m=>{if(!key.startsWith('dex/')||m.parts.length&&m.parts.every(p=>p.skin&&arrivalPalette(p.joints,{graphic:c.species,flightTime:260})))this.arrivalValid.add(key)}).catch(()=>this.arrivalWarm.delete(key))}
 }
 arrivalReady(p){const c=p?.crew;if(!c||!this.nativeField)return false;return ['humans/'+(c.girl?92:2),'humans/'+(c.girl?93:3),'dex/'+c.species+(c.shiny?'-shiny':''),'rescue'].every(k=>this.arrivalValid.has(k))}
 warmCable(){
  if(this.cableWarm||!this.nativeField||!cableAssetsReady(this.catalog))return;
  this.cableWarm=(async()=>{const m=await this.getMap(CABLE_SKYWAY);for(let i=0;i<m.meta.chunks.length&&!this.dead;i+=4)await Promise.all(m.meta.chunks.slice(i,i+4).filter(c=>!m.meshes.has(c.i)).map(c=>this.loadTerrain(m,c)));return m})().catch(()=>{this.cableWarm=null})
 }
 warmSpring(id){if(this.springWarm||!this.nativeField||!springFloor(id))return;const other=id===260?516:260;this.springWarm=(async()=>{const m=await this.getMap(other);for(let i=0;i<m.meta.chunks.length&&!this.dead;i+=4)await Promise.all(m.meta.chunks.slice(i,i+4).filter(c=>!m.meshes.has(c.i)).map(c=>this.loadTerrain(m,c)));return m})().catch(()=>{this.springWarm=null})}
 paintSpringLens(){if(this.spring.vapor<=0)return;this.springLensMaterial.uniforms.jet.value.set(...this.spring.lens(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false));this.springLensMaterial.uniforms.aspect.value=this.w/this.h;const saved=this.renderer.autoClear;this.renderer.autoClear=false;this.renderer.render(this.springOverlay,this.springOverlayCamera);this.renderer.autoClear=saved}
 drawIceHold(s){if(!this.active||!this.nativeField||!this.iceLoadHold.observe(s)||this.currentId!==this.iceLoadHold.source)return false;this.canvas.style.filter="brightness(0)";return true}
 drawDiveHold(s){if(!this.active||!this.nativeField||!s?.diveTransition)return false;const held=this.surf.hold(s,this.catalog,this.current.meta);return !!held&&this.draw(held)}
 drawSpringHold(s){if(!this.active||!this.nativeField||!this.spring.hold(s?.springLoad,s?.frame))return false;this.renderer.render(this.scene,this.camera);this.paintSpringLens();return true}
 trackFerry(s){if(this.active&&this.currentId===s.id&&s.ferryAboard)this.fieldCast(s,this.current.meta)}
 removePerson(p){this.scene.remove(p.group);for(const mesh of p.parts)if(mesh.userData.cycleFrames||mesh.userData.surfSkin)mesh.geometry.dispose()}
 packedPoseMesh(part,expected){
  const source=part.g,geo=new T.BufferGeometry(),positions=source.morphAttributes.position,normals=source.morphAttributes.normal;
  if(positions?.length!==expected||normals?.length!==expected)throw Error('Original costume is missing packed poses');
  for(const [key,attr] of Object.entries(source.attributes))geo.setAttribute(key,key==='position'||key==='normal'?attr.clone().setUsage(T.DynamicDrawUsage):attr.clone());
  geo.setIndex(source.index.clone());geo.boundingSphere=source.boundingSphere?.clone()??null;
  const mesh=this.setupNativeMesh(new T.Mesh(geo,part.mat.material),part.mat,part.chunk);
  mesh.userData.cycleFrames={position:positions.map(v=>v.array),normal:normals.map(v=>v.array)};mesh.userData.cycleRest={position:source.attributes.position.array,normal:source.attributes.normal.array};return mesh
 }
 packedWalk(mesh,phase,weight){const frames=mesh.userData.cycleFrames,rest=mesh.userData.cycleRest;if(!frames||!rest)return;const w=weight<=.00001?0:Math.max(0,Math.min(1,weight)),key=(w===0?0:phase)+':'+w;if(mesh.userData.packedWalkKey===key)return;mesh.userData.packedWalkKey=key;for(const k of ['position','normal']){const attr=mesh.geometry.attributes[k],v=frames[k];if(w>=.97)samplePackedCycleFrames(v,phase,attr.array);else{const q=phase/(2*Math.PI),a=v[Math.round((q-Math.floor(q))*v.length)%v.length],b=rest[k];for(let i=0;i<attr.array.length;i++)attr.array[i]=b[i]+(a[i]-b[i])*w}attr.needsUpdate=true}}
 surfSkinMesh(part){
  const geo=part.g.clone();geo.attributes.position.setUsage(T.DynamicDrawUsage);geo.attributes.normal.setUsage(T.DynamicDrawUsage);const mesh=this.setupNativeMesh(new T.Mesh(geo,part.mat.material),part.mat,part.chunk);mesh.frustumCulled=false;mesh.userData.surfSkin={skin:part.skin,joints:part.joints,position:part.g.attributes.position.array,normal:part.g.attributes.normal.array};return mesh
 }
 async ensureActors(s,map,epoch){
  const cast=this.fieldCast(s,map);
  for(const a of cast){
   const d=this.descriptor(a,map);if(!d)throw Error('Original actor model not yet supported');
   const key=actorKey(a,map.id),old=this.people.get(key);if(old?.key===d.key)continue;
   let model;try{model=await this.getModel(d)}catch(e){
    if(map.id!==TOWN||d.kind!=='human'||a.graphic===89||a.id===255&&a.graphic!==0)throw e;
    const exact={0:255,6:1,17:2,9:3,215:4}[a.graphic];
    if(exact!==a.id)throw e;const fallback={kind:'town',key:'town/'+a.id,alias:a.id,scale:.84};model=await this.getModel(fallback);
   }
   if(this.dead||epoch!==this.epoch)return;
   if(a.legend&&!model.parts.every(part=>part.skin&&legendPalette(part.joints,0,0,false,a.legendSpecies??405)))throw Error("Original legendary pack rig unavailable");
   if(old)this.removePerson(old);
   const group=new T.Group(),parts=model.parts.map(part=>{const mesh=(a.surfMount||a.flightMount||a.legend)&&part.skin?this.surfSkinMesh(part):a.flightPose&&a.id===255&&part.g.morphAttributes.position?.length?this.packedPoseMesh(part,part.g.morphAttributes.position.length):a.surfRider?this.packedPoseMesh(part,12):cyclingGraphic(a.graphic)?this.packedPoseMesh(part,18):a.fieldBreak&&a.id===255&&[3,93].includes(a.graphic)?this.packedPoseMesh(part,12):d.kind==='human'&&[12,18].includes(part.g.morphAttributes.position?.length)?this.packedPoseMesh(part,part.g.morphAttributes.position.length):this.setupNativeMesh(new T.Mesh(part.g,part.mat.material),part.mat,part.chunk);group.add(mesh);return mesh});group.visible=false;this.scene.add(group);
   this.people.set(key,{key:d.key,group,parts,frame:null,phase:0,weight:0,sprint:0,yaw:0,px:0,pz:0,placed:false,scale:d.scale});
  }
  for(const [id,a] of this.people)if(!cast.some(c=>actorKey(c,map.id)===id)){this.removePerson(a);this.people.delete(id)}
 }
 actorReady(s){return !!this.current&&this.fieldCast(s,this.current.meta).every(a=>{const d=this.descriptor(a,this.current.meta);return d&&this.people.get(actorKey(a,this.current.meta.id))?.key===d.key})}
 async ensureAirGates(){
  if(this.airMeshes.length)return;
  const chunk={material:0,actor:450,region:false,texture:null},parts=await this.nativeMaterial(chunk);
  for(const [x,z,w] of AIR_MOUNTS){const mesh=this.setupNativeMesh(new T.Mesh(airGateMesh(w),parts.material),parts,chunk);mesh.position.set(x,0,z);mesh.visible=false;this.scene.add(mesh);this.airMeshes.push(mesh)}
 }
 updateAirGates(s){
  const active=s.id===AIR_GATE_MAP&&validAirGates(s.airGates);
  for(let i=0;i<this.airMeshes.length;i++){const m=this.airMeshes[i];m.visible=active;if(active&&updateAirGateMesh(m.geometry,s.airGates[i]))this.shadowDirty=true}
 }
 airGesture(drag,scale){if(this.currentId===AIR_GATE_MAP&&this.active)this.airCamera.gesture(drag,scale)}
 layout(s){
  const bounds=this.canvas.hidden?this.canvas.parentElement.getBoundingClientRect():this.canvas.getBoundingClientRect(),w=Math.max(2,bounds.width),h=Math.max(2,bounds.height),aspect=w/h;
  if(this.w!==w||this.h!==h){this.w=w;this.h=h;this.renderer.setSize(w,h,false);this.fieldUniforms.screenHeight.value=this.canvas.height}
  if(s.id===AIR_GATE_MAP&&validAirGates(s.airGates)){const g=this.airCamera.shot([s.player.px,s.player.pz],aspect);this.camera.position.set(...g.eye);this.camera.lookAt(...g.focus);this.camera.aspect=aspect;this.camera.projectionMatrix.copy(g.projection);this.camera.projectionMatrixInverse.copy(g.projection).invert();this.camera.updateMatrixWorld();this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse));return}
  const ice=iceGymCamera(s.iceGym,[s.player.px,s.player.pz],aspect,globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches||false);if(ice){this.camera.position.set(...ice.eye);this.camera.lookAt(...ice.focus);this.camera.aspect=aspect;this.camera.projectionMatrix.copy(ice.projection);this.camera.projectionMatrixInverse.copy(ice.projection).invert();this.camera.updateMatrixWorld();this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse));return}
  const shot=s.cableFlight?.shot;
  if(s.renderOnly&&shot){this.camera.position.set(...shot.focus.map((v,i)=>v+shot.offset[i]));this.camera.lookAt(...shot.focus);this.camera.aspect=aspect;this.camera.projectionMatrix.set(...cableProjection(aspect));this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();this.camera.updateMatrixWorld();this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse));return}
  const fieldSubject=this.ferry.camera??[s.player.px,s.player.pz],subject=mirageCamera(s.mirage,this.spring.active?this.spring.camera(this.spring.avatar?[this.spring.avatar.px,this.spring.avatar.pz]:fieldSubject):fieldSubject,globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches||false),cam=fieldCamera(subject[0],subject[1],aspect,this.current.meta);this.camera.aspect=aspect;this.camera.fov=cam.fov;this.camera.position.set(...cam.eye);this.camera.lookAt(...cam.target);this.camera.updateProjectionMatrix();this.camera.projectionMatrix.copy(metalFieldProjection(aspect,cam.scale));this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();if(s.falls){const x=subject[0],z=subject[1],h=waterfallLevel(s,x,z);let close=0;for(const b of s.falls)if(b[1]>0){const reach=waterfallEase((z-b[2]+3.8)/4.3)*waterfallEase((b[3]+4.5-z)/5);close=Math.max(close,reach*waterfallEase((b[1]+3-Math.abs(x-b[0]))/3))}const amount=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:close,focus=new T.Vector3(x,.96,z-.64),track=new T.Vector3(0,h+.09*amount,-.14*amount),arm=this.camera.position.clone().sub(focus),lower=Math.max(0,Math.atan2(arm.y,arm.z)-.59)*amount*.74,turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.38*amount).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),lower));this.camera.position.copy(focus.add(track).add(arm.applyQuaternion(turn).multiplyScalar(1-.19*amount)));this.camera.quaternion.premultiply(turn);}this.camera.updateMatrixWorld();
  if([0x5b18,0x2418,0x5518].includes(s.id&65535)&&s.awakening>=0)awakeningCamera(this.camera,aspect,s.awakening,globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches||false,s.id&65535);
  if(s.arrival){this.arrival.frame(this.camera.projectionMatrix,this.camera.matrixWorldInverse,aspect);this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert()}
  this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse))
 }
 visible(c,s,l){
  if(c.actor!==0||c.ashTag&&!this.ash.visible(c.ashTag,l.id===s.id))return false;const m=this.maps.get(l.id);if(m?.grove&&(c.region?[2,5].includes(c.material):m.grove.map.gone.has(c.i)))return false;
  const x=s.player.px,z=s.player.pz,rad=this.nativeField?Infinity:this.software?10:14;
  if(c.right+l.x<x-rad||c.left+l.x>x+rad||c.far+l.z<z-rad||c.near+l.z>z+rad)return false;
  if(this.nativeField&&!c.region&&m?.grove)return !this.frustum.planes.some(p=>p.normal.x*((p.normal.x<0?c.left:c.right)+l.x)+p.normal.z*((p.normal.z<0?c.near:c.far)+l.z)+p.normal.y*(p.normal.y<0?-.2:c.top)+p.constant<-.32);
  if(this.nativeField&&c.region)return !this.frustum.planes.some(p=>p.normal.x*(c.x+l.x)+p.normal.z*(c.z+l.z)+p.constant+(Math.abs(p.normal.x)+Math.abs(p.normal.z))*c.radius+Math.max(-p.normal.y,p.normal.y*(c.top+(c.y||0)+(s.falls?3.6:0)))<0);
  return this.frustum.intersectsBox(new T.Box3(new T.Vector3(c.left+l.x-1.4,-2,c.near+l.z-1.4),new T.Vector3(c.right+l.x+1.4,Math.max(2,c.top+(c.y||0)+2),c.far+l.z+1.4)))
 }
 async populate(s,epoch,{currentOnly=false}={}){
  if(this.dead||epoch!==this.epoch)return;this.layout(s);
  let wanted=[];
  for(const l of this.placements){
   if(currentOnly&&l.id!==this.currentId)continue;
   const m=this.maps.get(l.id);if(!m)continue;
   for(const c of m.meta.chunks){let key=m.meta.id+':'+c.i;if(this.visible(c,s,l)&&!m.meshes.has(c.i)&&!this.pending.has(key))wanted.push({m,c,key,l})}
  }
  wanted.sort((a,b)=>(a.l.id===s.id?0:1)-(b.l.id===s.id?0:1)||Math.hypot((a.c.left+a.c.right)/2+a.l.x-s.player.px,(a.c.near+a.c.far)/2+a.l.z-s.player.pz)-Math.hypot((b.c.left+b.c.right)/2+b.l.x-s.player.px,(b.c.near+b.c.far)/2+b.l.z-s.player.pz));
  for(const w of wanted)this.pending.add(w.key);
  try{for(let i=0;i<wanted.length&&!this.dead&&epoch===this.epoch;i+=4){const batch=wanted.slice(i,i+4);await Promise.all(batch.map(w=>this.loadTerrain(w.m,w.c)));await nextTick()}}
  finally{for(const w of wanted)this.pending.delete(w.key);if(epoch===this.epoch)this.spans.clear()}
 }
 clearTerrainSeams(){
  for(const m of this.maps.values())for(const mesh of m.meshes.values())if(mesh?.userData.seams){for(const overlay of mesh.userData.seams.values())mesh.remove(overlay);mesh.userData.seams.clear()}
  for(const mat of this.seamMaterials.values()){mat.userData.groveFields.forEach(t=>t.dispose());mat.dispose()}this.seamMaterials.clear()
 }
 syncTerrainSeams(){
  const maps=this.placements.map(l=>({l,m:this.maps.get(l.id)})).filter(q=>q.m?.root.visible);
  for(const {l,m} of maps)for(const exit of m.meta.links){
   const link=maps.find(q=>q.l.id===exit.id),n=link?.m;if(!n?.grove?.map.soil||!m.grove||m.meta.indoor||n.meta.indoor)continue;
   const both=m.grove.map.soil&&n.grove.map.soil;
   // A canonical field at the shared boundary guarantees matching authored paint from either direction.
   // Let the other field approach it gradually, while retaining each map's original vegetation and geometry.
   const b={...link.l,width:n.meta.width,height:n.meta.height},a={...l,width:m.meta.width,height:m.meta.height},edge=terrainSeam(a,b,{band:3});if(!edge)continue;
   const key=m.meta.id+':'+n.meta.id,weight=1,paint=both&&m.meta.id<n.meta.id?m:n;
   let mat=this.seamMaterials.get(key);if(!mat){mat=groveSoilMaterial(paint.grove.scene,this.fieldUniforms,false,true);this.seamMaterials.set(key,mat)}
   mat.uniforms.seam.value.set(edge.axis,edge.border,edge.side,edge.band);mat.uniforms.seamExtent.value.set(edge.start,edge.end);mat.uniforms.seamWeight.value=weight;mat.uniforms.seamCommon.value=both?1:0;
   const coverKey=key+':cover';let cm=this.seamMaterials.get(coverKey);if(!cm){cm=groveSoilMaterial(paint.grove.scene,this.fieldUniforms,false,true);this.seamMaterials.set(coverKey,cm)}cm.uniforms.seam.value.copy(mat.uniforms.seam.value);cm.uniforms.seam.value.w=2.1;cm.uniforms.seamExtent.value.copy(mat.uniforms.seamExtent.value);cm.uniforms.seamWeight.value=weight;cm.uniforms.seamCommon.value=both?1:0;cm.uniforms.seamDecor.value=1;
   for(const [i,mesh] of m.meshes){const c=m.meta.chunks[i];if(!mesh||!c||!(c.material===1||both&&(c.material===6&&c.top<=.04||c.material===0))||!terrainSeamTouches(c,l,edge))continue;const overlays=mesh.userData.seams??=new Map();if(!overlays.has(key)){const overlay=new T.Mesh(mesh.geometry,c.material===0?cm:mat);overlay.renderOrder=7;overlay.userData.seamOverlay=true;overlay.frustumCulled=false;mesh.add(overlay);overlays.set(key,overlay)}}
  }
 }
 trim(){
  const retain=new Set([...this.placements,...this.horizon.extras].map(l=>l.id));if(cableStation(this.currentId)&&this.cableWarm)retain.add(CABLE_SKYWAY);if(springFloor(this.currentId)&&this.springWarm)retain.add(this.currentId===260?516:260);const old=[...this.maps.entries()].filter(([id])=>!retain.has(id)).sort((a,b)=>a[1].stamp-b[1].stamp);
  while(this.maps.size>4&&old.length){const [id,m]=old.shift();m.disposed=true;this.scene.remove(m.root);if(m.grove){this.scene.remove(m.grove.scene.root);m.grove.scene.dispose();if(m.grove.soilMaterial){m.grove.soilMaterial.userData.groveFields.forEach(t=>t.dispose());m.grove.soilMaterial.dispose()}}for(const g of m.geometries.values())g.then(g=>g?.dispose()).catch(()=>{});this.maps.delete(id);if(id===CABLE_SKYWAY)this.cableWarm=null;if(springFloor(id))this.springWarm=null}
 }
 async prepare(s){
  this.airCamera.reset();for(const mesh of this.airMeshes)mesh.visible=false;
  if(this.mirageRock)this.mirageRock.visible=false;
  if(!this.supports(s))throw Error('Map is not supported');
  this.clearTerrainSeams();const before=this.placements.map(l=>({...l,map:this.maps.get(l.id)}));for(const p of this.horizon.active)p.root.visible=false;const epoch=++this.epoch;this.active=false;this.error=null;this.busy=false;this.blockedActors='';
  for(const a of this.people.values())this.removePerson(a);this.people.clear();
  if(s.id===CABLE_SKYWAY&&this.cableWarm)await this.cableWarm;const current=await this.getMap(s.id);if(epoch!==this.epoch||this.dead)return false;
  this.currentId=s.id;this.current=current;if(!current.meta.indoor)await this.prepareGrove(current);this.nativeField=!!this.bake&&(current.meta.indoor||!!current.grove||current.meta.nativeWithoutGrove);this.fieldCast(s,current.meta);if((requiresOriginalField(this.catalog,s.id)||[0,0x1100,0x1200,0x1300,0x0300,0x0b18,0x1f00,0x0418,0x0011,0x0b00,0x1400,0x1500,0x1600,0x1700,0x1800,0x0100,0x1900,0x0200,0x1a00,0x1b00,0x1c00,0x1d00,0x0d00,0x2000,0x2100,0x0c00,0x0c18,0x0d18,0x2200,0x0400,0x2300,0x2400,0x2600,0x0500,0x150d,0x2500,0x1518,0x1618].includes(s.id))&&!this.nativeField)throw Error("Original regional graphics are not installed");this.placements=planPlacements(current.meta,this.catalog);if(this.nativeField)this.scene.background.setRGB(...(current.meta.indoor?[0,0,0]:[.52,.78,1]));else this.scene.background.set(current.meta.indoor?0x171525:0x99c7b2);this.shadowDirty=true;
  for(const m of this.maps.values()){m.veil=0;m.root.visible=false;if(m.grove)m.grove.scene.root.visible=false;}current.root.position.set(0,0,0);current.root.visible=true;current.stamp=++this.clock;
  if((current.meta.requiresMirageFloor||current.meta.requiresIceGym)&&!this.mirageRock){const c={material:0,actor:450,region:false,texture:null};const parts=await this.nativeMaterial(c);if(epoch!==this.epoch||this.dead)return false;this.mirageRock=this.setupNativeMesh(new T.Mesh(mirageFloorGeometry([]),parts.material),parts,c);this.scene.add(this.mirageRock);this.mirageRock.visible=false}
  if(s.id===AIR_GATE_MAP){if(!this.nativeField)throw Error('Original air gate lighting is unavailable');await this.ensureAirGates();this.updateAirGates(s)}
  // Current map models and visible terrain must arrive before enabling 3D.
  await Promise.all([this.populate(s,epoch,{currentOnly:true}),this.ensureActors(s,current.meta,epoch)]);
  if(epoch!==this.epoch||this.dead)return false;this.active=current.meshes.size>0&&this.actorReady(s);if(cableStation(s.id))this.warmCable();if(springFloor(s.id))this.warmSpring(s.id);
  // Adjacent native maps are asynchronous. Failure leaves the current map
  // playable and Classic fallback remains available at an unsupported exit.
  const adjacent=this.placements.filter(l=>l.id!==s.id);
  this.busy=true;Promise.allSettled(adjacent.map(async l=>{
   const m=await this.getMap(l.id);if(this.nativeField&&!m.meta.indoor)await this.prepareGrove(m);if(this.dead||epoch!==this.epoch)return;m.root.position.set(l.x,0,l.z);m.root.visible=true;m.stamp=++this.clock;
  })).then(()=>{if(epoch!==this.epoch||this.dead)return;return Promise.allSettled([this.populate(s,epoch),this.nativeField?this.horizon.select(s,current,this.placements,before,epoch):Promise.resolve(this.horizon.conceal())])}).finally(()=>{if(epoch===this.epoch){this.busy=false;this.trim()}});
  return this.active;
 }
 draw(s){
  if(this.renderer.getContext().isContextLost()){this.error=Error('WebGL context lost; Classic remains playable');return false}
  if(!this.supports(s)||!this.active||s.id!==this.currentId)return false;
  const epoch=this.epoch;
  if(!this.actorReady(s)){
   const signature=this.fieldCast(s,this.current.meta).map(a=>actorKey(a,this.currentId)+':'+a.graphic+':'+(a.asset||'')).join(',');
   if(!this.busy&&this.blockedActors!==signature){this.busy=true;this.ensureActors(s,this.current.meta,epoch).catch(e=>{this.error=e;this.blockedActors=signature}).finally(()=>{if(epoch===this.epoch)this.busy=false})}
   return false;
  }
  this.updateAirGates(s);this.layout(s);this.horizon.update(s.frame/59.7275);
  for(const l of [...this.placements,...this.horizon.extras]){let m=this.maps.get(l.id);if(!m)continue;for(const c of m.meta.chunks){let mesh=m.meshes.get(c.i);if(mesh){const visible=this.visible(c,s,l);if(mesh.visible!==visible)this.shadowDirty=true;mesh.visible=visible}}}
  const cast=this.fieldCast(s,this.current.meta),groundMaps=this.nativeField?[...this.placements,...this.horizon.extras].map(offset=>({offset,map:this.maps.get(offset.id)?.meta})).filter(q=>q.map):[];
  const ground=(x,z)=>regionGround(groundMaps,x,z);
  for(const [id,p] of this.people){
   const a=cast.find(a=>actorKey(a,this.currentId)===id);p.group.visible=!!a;if(!a)continue;
   if(p.frame===s.frame&&p.placed)continue;for(const mesh of p.parts){mesh.userData.springAction=[a.springTuck??0,a.springBend??0];mesh.userData.scopeReveal=[0,0,0,0];mesh.userData.scopeScale=1;}p.frame=s.frame;const floorLift=actorGround(a,ground);const dx=a.px-p.px,dz=a.pz-p.pz,r=Math.hypot(dx,dz),moving=!a.asset&&!a.deck&&p.placed&&r>.0001&&r<.8;
   if(a.legend){p.group.position.set(a.px,.012+a.lift+floorLift,a.pz);p.group.rotation.order='YXZ';p.group.rotation.x=a.tilt??0;p.group.rotation.y=a.yaw;p.group.scale.setScalar(a.scale);for(const mesh of p.parts){const q=mesh.userData.surfSkin,palette=legendPalette(q.joints,a.legendTime,a.legendClock,a.legendAwake,a.legendSpecies??405);if(!palette)throw Error('Unsupported legendary rig');applySurfSkin(q.position,q.normal,q.skin,palette,mesh.geometry.attributes.position.array,mesh.geometry.attributes.normal.array);mesh.geometry.attributes.position.needsUpdate=true;mesh.geometry.attributes.normal.needsUpdate=true;mesh.userData.legendActor=1;mesh.userData.legendEye=mesh.userData.chunk.tex===2?a.eye:[0,0]}p.px=a.px;p.pz=a.pz;p.yaw=a.yaw;p.placed=true;this.shadowDirty=true;continue}
   if(a.surfRider||a.surfMount){
    p.group.position.set(a.px,.012+a.lift+floorLift,a.pz);p.group.rotation.order='YXZ';p.group.rotation.x=a.tilt??0;p.group.rotation.y=a.yaw??0;p.group.scale.setScalar(a.scale??p.scale);
    for(const mesh of p.parts){mesh.userData.fieldFlash=a.flash??0;const q=mesh.userData.surfSkin;if(q){const palette=surfPalette(q.joints,a);if(palette){applySurfSkin(q.position,q.normal,q.skin,palette,mesh.geometry.attributes.position.array,mesh.geometry.attributes.normal.array);mesh.geometry.attributes.position.needsUpdate=true;mesh.geometry.attributes.normal.needsUpdate=true}}else if(mesh.userData.cycleFrames){for(const key of ['position','normal']){const attr=mesh.geometry.attributes[key];samplePackedCycleFrames(mesh.userData.cycleFrames[key],a.phase??0,attr.array);attr.needsUpdate=true}}}
    p.px=a.px;p.pz=a.pz;p.yaw=a.yaw??0;p.phase=a.phase??0;p.weight=a.weight??0;p.placed=true;this.shadowDirty=true;continue
   }
   if(a.flightPose){
    p.group.position.set(a.px,.012+(a.lift??0)+floorLift,a.pz);p.group.rotation.order='YXZ';p.group.rotation.x=a.tilt??0;p.group.rotation.y=a.yaw??0;p.group.scale.setScalar(a.scale??p.scale);for(const mesh of p.parts){mesh.userData.fieldFlash=a.flash??0;mesh.userData.flightLid=a.lid??0;const q=mesh.userData.surfSkin;if(q){const palette=arrivalPalette(q.joints,a);if(palette){applySurfSkin(q.position,q.normal,q.skin,palette,mesh.geometry.attributes.position.array,mesh.geometry.attributes.normal.array);mesh.geometry.attributes.position.needsUpdate=true;mesh.geometry.attributes.normal.needsUpdate=true}}else if(mesh.userData.cycleFrames)this.packedWalk(mesh,a.phase??0,a.weight??0);else if(mesh.morphTargetInfluences)nativeWalkWeights(mesh.morphTargetInfluences,a.phase??0,a.weight??0)}p.px=a.px;p.pz=a.pz;p.yaw=a.yaw??0;p.phase=a.phase??0;p.weight=a.weight??0;p.placed=true;this.shadowDirty=true;continue
   }
   if(a.fieldBreak){
    p.group.position.set(a.px,.012+(a.lift??0)+floorLift,a.pz);p.group.rotation.order='YXZ';p.group.rotation.x=a.tilt??0;p.group.rotation.y=a.yaw??0;p.group.scale.setScalar(a.scale??p.scale);
    for(const mesh of p.parts){mesh.userData.fieldFlash=a.flash??0;if(mesh.userData.cycleFrames){for(const key of ['position','normal']){const attr=mesh.geometry.attributes[key];samplePackedCycleFrames(mesh.userData.cycleFrames[key],a.phase??0,attr.array);attr.needsUpdate=true}}else if(mesh.morphTargetInfluences)nativeWalkWeights(mesh.morphTargetInfluences,a.phase??0,a.weight??0)}
    p.px=a.px;p.pz=a.pz;p.yaw=a.yaw??0;p.phase=a.phase??0;p.weight=a.weight??0;p.placed=true;this.shadowDirty=true;continue
   }
   if(a.cycling){
    p.group.position.set(a.px,.012+a.lift+floorLift,a.pz);p.group.rotation.order='YXZ';p.group.rotation.x=a.tilt;p.group.rotation.y=a.yaw;p.group.scale.setScalar(a.scale);
    for(const mesh of p.parts)if(mesh.userData.cycleFrames){
     for(const key of ['position','normal']){const attr=mesh.geometry.attributes[key];sampleCyclingFrames(mesh.userData.cycleFrames[key],a.phase,attr.array);attr.needsUpdate=true}
    }else if(mesh.morphTargetInfluences)nativeWalkWeights(mesh.morphTargetInfluences,a.phase,a.weight);
    p.px=a.px;p.pz=a.pz;p.yaw=a.yaw;p.phase=a.phase;p.weight=a.weight;p.placed=true;this.shadowDirty=true;continue
   }
   const yaw=a.yaw??(moving?Math.atan2(dx,dz):angle(a.facing));
   const before=p.phase,priorWeight=p.weight;p.yaw=p.placed?p.yaw+Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw))*.48:yaw;if(moving)p.phase+=r*4.38/.84;p.weight+=((moving?1:0)-p.weight)*.36;const hurry=(a.id===255&&r>.1||a.action>=53&&a.action<=56)&&r>.035&&r<.36;p.sprint+=((hurry?1:0)-p.sprint)*.24;const vault=a.action>=12&&a.action<=15&&a.progress<1,air=4*a.progress*(1-a.progress);if(vault)p.phase=before;else p.phase+=(before-p.phase)*.24*p.sprint;let lift=vault?air*.73:.061*p.sprint*Math.abs(Math.sin(p.phase)),tilt=vault?.18*air*(1-2*a.progress):.105*p.sprint;const coastal=!a.deck&&nativeCoastalStride(a.graphic,before,p.placed?r:0,a.scale??p.scale,a.graphic===211?priorWeight:p.weight);if(coastal){p.phase=coastal.phase;p.weight=coastal.weight;lift=coastal.lift;tilt=coastal.tilt;this.shadowDirty=true}else if(a.deck){lift=0;tilt=0}if(moving||a.deck||a.asset==='props/dynamo-key'||Math.abs(p.weight)>.005||vault||!p.placed)this.shadowDirty=true;
   p.group.position.set(a.px,.012+(a.lift||0)+lift+floorLift,a.pz);p.group.rotation.order='YXZ';const reveal=a.graphic===204?(s.scope?.[a.id]||0):0; p.group.rotation.x=(a.tilt??tilt)+(a.id===255&&s.id===AIR_GATE_MAP?airGateLean(s.airGates):0)+scopeTilt(reveal);p.group.rotation.y=a.yaw??(p.key.startsWith("props/")?0:p.key==='town/5'||p.key==='town/6'?0:p.yaw);p.group.scale.setScalar(a.scale??p.scale);for(const mesh of p.parts){mesh.userData.scopeReveal=[a.px,a.pz,p.group.position.y,reveal];mesh.userData.scopeScale=a.scale??p.scale}
   for(const mesh of p.parts)if(mesh.userData.cycleFrames)this.packedWalk(mesh,a.phase??p.phase,a.weight??p.weight);else if(mesh.morphTargetInfluences){nativeWalkWeights(mesh.morphTargetInfluences,a.phase??p.phase,a.weight??p.weight)}
   p.px=a.px;p.pz=a.pz;p.placed=true
  }
  const quiet=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches||false;this.awakeningId=s.id&65535;this.awakeningTime=[0x5b18,0x2418,0x5518].includes(s.id&65535)?s.awakening??-1:-1;this.awakeningSignal=this.awakeningTime>=0?awakeningSignal(this.awakeningTime,quiet,this.awakeningId):null;this.awakeningInk.update(awakeningInk(this.awakeningTime,this.camera.position,quiet,this.awakeningId));this.shoalInk.update(shoalInk(s.shoalDeposits,s.frame/59.7275,quiet));this.arrivalInk.update(this.arrival.draw(ground,quiet));this.surfInk.update(this.surf.draw(quiet));this.mirageInk.update(mirageInk(s.mirage,[s.player.px,s.player.pz],quiet));this.iceGymMotion.sample(s.iceGym);this.mirageFloorInk.update(s.iceGym?this.iceGymMotion.draw(quiet):mirageFloorInk(s.mirageFloor,quiet));if(this.mirageRock){const cells=s.iceGym?.cells||s.mirageFloor?.cells||[],key=JSON.stringify([s.iceGym?"ice":"rock",cells,s.iceGym?.phase===1?s.iceGym.progress:0]);if(key!==this.mirageCells){this.mirageRock.geometry.dispose();this.mirageRock.geometry=s.iceGym?iceGymGeometry(cells,s.iceGym):mirageFloorGeometry(cells);this.mirageCells=key;this.shadowDirty=true}this.mirageRock.visible=cells.length>0}
  this.springInk.update(this.spring.draw(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false));this.updateFerryWake();this.fallsInk.update(waterfallCurtain(s,globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false));this.ashInk.update(this.ash.draw(new T.Vector2(s.player.px,s.player.pz),globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false));this.obstacleInk.update(this.obstacle.draw(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches||false));this.circuitInk.update(this.circuit.draw(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false));if(this.nativeField)this.renderField(s);else this.renderer.render(this.scene,this.camera);this.paintSpringLens();this.canvas.style.filter=s.renderOnly?'brightness('+s.cableFlight.opacity+')':cableStation(s.id)&&this.cable.opacity<1?'brightness('+this.cable.opacity+')':s.iceGym?.fade?'brightness('+iceGymOpacity(s.iceGym)+')':s.mirageFloor?.fade?'brightness('+mirageFloorOpacity(s.mirageFloor)+')':'';
  if(!this.busy&&performance.now()-this.last>(this.ferry.riding?120:800)){this.last=performance.now();this.busy=true;this.populate(s,epoch).catch(e=>{this.error=e}).finally(()=>{if(epoch===this.epoch)this.busy=false})}
  return true;
 }
 updateFerryWake(){
  const q=this.ferry.wake.quads(),pos=[],color=[];
  for(const item of q)for(const i of [0,1,2,2,3,0]){pos.push(...item.vertices[i]);color.push(...item.colors[i])}
  this.ferryWake.visible=!!q.length;
  if(!q.length)return;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(color,4));
  this.ferryWake.geometry.dispose();this.ferryWake.geometry=g;
 }
 renderField(s){
  const u=this.fieldUniforms,regional=s.id!==TOWN;u.skyway.value=s.renderOnly?1:0;u.skywayTime.value=s.cableFlight?.shot.time??0;for(let i=0;i<2;i++)u.falls.value[i].set(...(s.falls?.[i]||[0,0,0,0]));u.fallFlow.value.set(s.player.px,s.player.pz,globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:s.frame/59.7275,0);u.dojoLamp.value.set(...dojoUniform(s.dojo,s.player));const ink=dojoBackdrop(s.dojo);if((s.id&65535)===0x5518)this.scene.background.setRGB(.55,.75,.89);else if(ink)this.scene.background.setRGB(...ink);else if(this.current.meta.indoor)this.scene.background.setRGB(0,0,0);u.hero.value.set(s.player.px,s.player.pz);const dive=this.surf.column?.uniforms(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches||false);u.diveWater.value.set(...(dive?.water||[0,0,0,0]));u.diveFlow.value.set(...(dive?.flow||[0,0]));if(dive)this.scene.background.setRGB(.008,.085,.205);const wake=this.surf.wake.uniforms();u.surfEnabled.value=wake.enabled?1:0;u.surfContact.value.set(...wake.contact);u.surfRing.value.set(...wake.ring);u.surfCourse.value.set(...wake.course);const groves=[...this.placements,...this.horizon.extras].map(l=>({l,m:this.maps.get(l.id)})).filter(x=>x.m?.grove);for(const {l,m} of groves){m.grove.scene.root.visible=true;m.grove.scene.uniforms.offset.value.set(l.x,l.z);m.grove.scene.uniforms.horizonVeil.value=m.veil||0;if(m.grove.soilMaterial)m.grove.soilMaterial.uniforms.cut.value=m.meta.id===TOWN&&s.id!==TOWN?1:0;}this.syncTerrainSeams();const actor=this.people.get("player");resetNativeContacts(u.contacts.value,this.ferry.riding?[]:[{id:255,x:s.player.px,z:s.player.pz,scale:actor?.scale||.84,lift:Math.max(0,(actor?.group.position.y||.012)-.012)}]);u.regional.value=regional?.5:0;u.clock.value=s.frame/59.7275;
  if(groves.length){const hero=[s.player.px,s.player.pz],people=this.fieldCast(s,this.current.meta).filter(a=>a.id!==255&&(this.people.get(actorKey(a,this.currentId))?.scale||0)>.2).map(a=>[a.px,a.pz]).sort((a,b)=>Math.hypot(a[0]-hero[0],a[1]-hero[1])-Math.hypot(b[0]-hero[0],b[1]-hero[1])).slice(0,3);if(this.wind.step(u.clock.value,s.id,hero,[hero,...people],globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches||false))this.shadowDirty=true;}else this.wind.indoor();
  const sunKey=s.renderOnly?'cable:'+s.frame:regional?[Math.round(s.player.px),Math.round(s.player.pz),s.id].join(':'):'town';
  if(this.sunKey!==sunKey){this.sunKey=sunKey;this.sun=nativeSunProjection(s.player.px,s.player.pz,regional,s.cableFlight?.shot.focus);u.sunMatrix.value.copy(this.sun.matrix);u.sunSpan.value.set(...this.sun.span);this.shadowDirty=true}
  if(this.shadowDirty){
   const shadowPlanes=new T.Frustum().setFromProjectionMatrix(this.sun.matrix).planes;this.budgetGroves(groves,s,shadowPlanes,true);this.horizon.pass(shadowPlanes,true);const swapped=[];this.scene.traverse(mesh=>{if(mesh.userData.seamOverlay){swapped.push([mesh,mesh.material,mesh.visible]);mesh.visible=false;return}if(!mesh.isMesh||!mesh.userData.shadow)return;const c=mesh.userData.chunk;if(c.actor===0&&[1,6,7,10,48,49].includes(c.material)){swapped.push([mesh,mesh.material,mesh.visible]);mesh.visible=false;return}swapped.push([mesh,mesh.material,mesh.visible]);mesh.material=mesh.userData.shadow});
   const awakeningVisible=this.awakeningInk.mesh.visible,arrivalVisible=this.arrivalInk.mesh.visible,surfVisible=this.surfInk.mesh.visible,mirageVisible=this.mirageInk.mesh.visible,mirageFloorVisible=this.mirageFloorInk.mesh.visible,springVisible=this.springInk.mesh.visible,fallsVisible=this.fallsInk.mesh.visible,ashVisible=this.ashInk.mesh.visible,circuitVisible=this.circuitInk.mesh.visible,obstacleVisible=this.obstacleInk.mesh.visible;this.awakeningInk.mesh.visible=false;this.arrivalInk.mesh.visible=false;this.surfInk.mesh.visible=false;this.mirageInk.mesh.visible=false;this.mirageFloorInk.mesh.visible=false;this.springInk.mesh.visible=false;this.fallsInk.mesh.visible=false;this.ashInk.mesh.visible=false;this.circuitInk.mesh.visible=false;this.obstacleInk.mesh.visible=false;this.renderer.setRenderTarget(this.sunTarget);this.renderer.clear();this.renderer.render(this.scene,this.sun.camera);this.renderer.setRenderTarget(null);this.awakeningInk.mesh.visible=awakeningVisible;this.arrivalInk.mesh.visible=arrivalVisible;this.surfInk.mesh.visible=surfVisible;this.mirageInk.mesh.visible=mirageVisible;this.mirageFloorInk.mesh.visible=mirageFloorVisible;this.springInk.mesh.visible=springVisible;this.fallsInk.mesh.visible=fallsVisible;this.ashInk.mesh.visible=ashVisible;this.circuitInk.mesh.visible=circuitVisible;this.obstacleInk.mesh.visible=obstacleVisible;for(const [mesh,material,visible]of swapped){mesh.material=material;mesh.visible=visible}this.shadowDirty=false;
  }
  this.budgetGroves(groves,s,this.frustum.planes,false);this.horizon.pass(this.frustum.planes,false);if(dive)this.diveLens.draw(this.scene,this.camera,dive.sea);else this.awakeningPressure.draw(this.scene,this.camera,this.awakeningTime??-1,globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches||false,this.awakeningId)
 }
 budgetGroves(groves,s,planes,casting){
  if(!groves.length)return 0;
  const key=groves.map(({m})=>m.meta.id).join(',')+(casting?':cast':':view'),prop=casting?'groveCastKey':'groveBudgetKey',share=casting?'groveCastShare':'groveShare',budget=casting?280000:950000,initial=this[prop]!==key;this[prop]=key;
  const steps=initial?8:1;let count=0;for(let i=0;i<steps;i++){count=0;for(const {l,m} of groves){const g=m.grove.scene;g.share=this.groveShare;g.castShare=this.groveCastShare;count+=g.update(this.camera,[s.player.px,s.player.pz],[l.x,l.z],planes,casting)}this[share]=groveBudget(this[share],count,budget)}
  return count
 }
 dispose(){
  for(const m of this.airMeshes){this.scene.remove(m);m.geometry.dispose()}this.airMeshes=[];
  for(const p of this.people.values())this.removePerson(p);this.people.clear();
  this.dead=true;this.epoch++;
  for(const m of this.maps.values()){m.grove?.scene.dispose();if(m.grove?.soilMaterial){m.grove.soilMaterial.userData.groveFields.forEach(t=>t.dispose());m.grove.soilMaterial.dispose()}for(const g of m.geometries.values())g.then(x=>x?.dispose()).catch(()=>{});}
  for(const model of this.models.values())model.then(m=>{for(const g of m.pool.values())g.then(g=>g.dispose()).catch(()=>{})}).catch(()=>{});
  for(const m of this.materials.values())m.then(m=>m.dispose()).catch(()=>{});
  for(const t of this.textures.values())t.then(t=>t.dispose()).catch(()=>{});
  for(const v of this.fieldMaterials.values())v.then(({material,shadow})=>{material.dispose();shadow.dispose()}).catch(()=>{});this.shoalInk.dispose();this.arrivalInk.dispose();this.surfInk.dispose();this.mirageInk.dispose();this.mirageFloorInk.dispose();this.mirageRock?.geometry.dispose();this.springInk.dispose();this.springLensMesh.geometry.dispose();this.springLensMaterial.dispose();this.ferryWake.geometry.dispose();this.ferryWake.material.dispose();this.circuitInk.dispose();this.awakeningPressure.dispose();this.diveLens.dispose();this.awakeningInk.dispose();this.obstacleInk.dispose();this.ashInk.dispose();this.fallsInk.dispose();this.horizon.dispose();this.wind.dispose();this.sunTarget.dispose();this.bake?.dispose();this.spans.clear();this.renderer.dispose()
 }
}
