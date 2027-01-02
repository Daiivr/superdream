const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
(async()=>{
 const {appearanceLink,appearancePalette,appearanceEyes}=await import('../dist/emerald-appearance-motion.mjs');
 const {validateRig,decodeSkin}=await import('../dist/emerald-skin.mjs'),{validateChunk,decodeNativeChunk}=await import('../dist/emerald-mesh.mjs');
 const {readBodyPart,measureBody,bodyForm}=await import('../dist/emerald-rescue-body.mjs');
 const joints=[{name:'Root',parent:-1,pivot:[0,0,0]},{name:'Spine',parent:0,pivot:[0,.3,0]},{name:'LEar',parent:1,pivot:[.1,.4,.1]},{name:'LFan',parent:2,pivot:[.1,.5,.1]},{name:'Tail1',parent:0,pivot:[0,.1,-.1]},{name:'RForeKnee',parent:1,pivot:[-.1,.2,.1]}];
 assert.deepEqual(joints.map(j=>appearanceLink(j,joints).kind),['fixed','torso','ear','earTip','tail','knee']);
 const a=appearancePalette(joints,{tick:10,side:-1}),b=appearancePalette(joints,{tick:60,side:-1,beat:{age:140,side:-1,move:'tackle',contact:null}});assert.equal(a.length,joints.length);assert.notDeepEqual(a[1].elements,b[1].elements);
 assert.deepEqual(appearanceEyes(286,80,-1,{age:100,side:-1,move:'tackle',contact:null}),[.5,0]);assert.deepEqual(appearanceEyes(286,80,-1,{age:200,side:1,move:'scratch',contact:3}),[0,.5]);
 const catalog=require('../dist/emerald-appearance-assets.json');assert.deepEqual(Object.keys(catalog),['dex/286/t1.png','dex/286/t2.png','dex/290/t1.png','dex/290/t2.png','dex/405/manifest.json','dex/405/scene.bin','dex/405/scene.json','dex/405/t1.png','dex/405/t2.png']);
 if(process.env.PRISM_PRIVATE_TEST){
  const root=path.join(process.env.PRISM_PRIVATE_TEST,'viewer-art'),dir='dex/286/',read=p=>fs.readFileSync(path.join(root,p)),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
  const index=require('../dist/emerald-size-models.json'),manifest=JSON.parse(read(dir+'manifest.json')),scene=JSON.parse(read(dir+'scene.json')),bytes=read(dir+'scene.bin');assert.equal(hash(bytes),manifest.geometry);assert.equal(index[dir+'scene.bin'].sha256,manifest.geometry);for(const [name,e] of Object.entries(catalog).filter(([name])=>!name.startsWith("dex/405/")))assert.equal(hash(read(name)),e.sha256);
  const rig=scene.rigs['286'];validateRig(rig);assert.equal(rig.length,27);
  const parts=scene.chunks.map(chunk=>{const c=validateChunk(chunk,scene.bytes),v=bytes.subarray(c.vertex,c.vertex+c.stride),i=bytes.subarray(c.start,c.start+c.count*4),s=bytes.subarray(c.skin,c.skin+c.stride/20*8),g=decodeNativeChunk(c,v,i);decodeSkin(s,g.sourceIndices,c.stride/20,rig.length);return readBodyPart(v,s,c.tex===2)});
  const body=measureBody(parts);assert.ok(body&&bodyForm(body));let sampled=0;
  for(let tick=0;tick<400;tick++){const p=appearancePalette(rig,{tick,side:-1,beat:{age:tick,side:-1,move:'tackle',contact:tick>180?tick-180:null}});assert.equal(p.length,27);assert.ok(p.every(m=>m.elements.every(Number.isFinite)));sampled++}
  console.log('PASS pinned original 27-joint model, packed textures, body/skin ranges and '+sampled+' sampled palettes')
 }
 console.log('PASS native AppearanceMotion links, YXZ palette and original atlas cell expressions')
})().catch(e=>{console.error(e);process.exit(1)})
