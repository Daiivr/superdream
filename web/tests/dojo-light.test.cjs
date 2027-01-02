const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
(async()=>{
 const {dojoRequired,readDojoLight,dojoUniform,dojoBackdrop,DOJO_INK,DOJO_ATTENUATE_GLSL}=await import('../dist/emerald-dojo-light.mjs'),{supportedField,normalizeMap,fieldActors,actorAsset}=await import('../dist/emerald-regions.mjs');
 const c=require('../dist/emerald-graphics-catalog.json'),m=new Map(),r={valid:(a,n)=>Number.isInteger(a)&&a>=0&&n>0,byte:a=>m.get(a)||0,half:a=>(m.get(a)||0)|((m.get(a+1)||0)<<8),word:a=>((m.get(a)||0)|((m.get(a+1)||0)<<8)|((m.get(a+2)||0)<<16)|((m.get(a+3)||0)<<24))>>>0};
 const put=(a,v,n=4)=>{for(let i=0;i<n;i++)m.set(a+i,(v>>>(i*8))&255)};
 const save=0x02010000,map=0x02037318,header=0x08483fa0;
 put(0x030022c4,0x08085e5d);put(0x080000ac,0x45455042);put(0x03005d8c,save);put(save+4,2072,2);put(save+0x32,133,2);put(save+0x30,7,1);
 put(0x08486118+8*4,header);put(header,0x08431d40);put(header+4,0x08500000);put(header+18,133,2);put(header+21,1,1);
 put(map,0x08431d40);put(map+4,0x08500000);put(map+18,133,2);put(map+21,1,1);
 [200,72,64,56,48,40,32,24].forEach((v,i)=>put(0x0854fe64+i*2,v,2));
 assert.equal(dojoRequired(r,2072),true);assert.equal(dojoRequired(r,1816),false);assert.equal(dojoRequired(r,771),true);
 let s=readDojoLight(r,2072);assert.deepEqual(s,{map:2072,level:7,radiusPixels:24,revealing:false});assert.deepEqual(dojoUniform(s,{px:2,pz:5}),[2,5,1.5,1]);assert.deepEqual(dojoBackdrop(s),DOJO_INK);
 put(save+0x30,1,1);assert.equal(readDojoLight(r,2072).radiusPixels,72);put(save+0x30,0,1);assert.deepEqual(dojoUniform(readDojoLight(r,2072),{px:2,pz:5}),[0,0,0,0]);assert.equal(dojoBackdrop(readDojoLight(r,2072)),null);
 put(save+0x30,7,1);put(map+21,0,1);assert.equal(readDojoLight(r,2072),null);put(map+21,1,1);
 // Actual native Flash task's two scanline steps, no visible BG0 window.
 put(0x03000f2c,1,1);put(0x03000e48,0x082926fa);put(0x03000e38,1,1);put(0x082926f8,0x9a,1);put(0x082926f9,1,1);
 const t=0x03005e00;put(t,0x080afe09);put(t+4,1,1);put(t+8,0,2);put(t+10,120,2);put(t+12,80,2);put(t+14,40,2);put(t+16,72,2);put(t+18,1,2);put(t+20,0,2);
 put(0x04000000,0x100,2);put(0x04000008,0x1f08,2);s=readDojoLight(r,2072);assert.equal(s.radiusPixels,39.5);assert.ok(s.revealing);put(0x0600f800,1);assert.equal(readDojoLight(r,2072).revealing,false);
 // Gym is a separate exact layout and full reveal to 200 pixels.
 put(save+4,771,2);put(save+0x32,65,2);put(map,0x08427620);put(save+0x30,4,1);s=readDojoLight(r,771);assert.equal(s.radiusPixels,48);assert.equal(dojoBackdrop(s),null);
 assert.match(DOJO_ATTENUATE_GLSL,/smoothstep\(-\.43,\.43,edge\)/);
 const specs=[3,259,515,771,1027,1283,1816,2072,2328,2584].map(id=>c.areas[id]);assert.ok(specs.every(Boolean));for(const a of specs){const common={id:a.id,phase:'field',width:a.width,height:a.height,player:{graphic:0}};assert.equal(supportedField(common,c),!a.requiresDojo);assert.ok(supportedField({...common,dojo:{map:a.id}},c))}
 const cave={id:2328,actors:{3:0,4:0},graphics:{3:86,4:86},propIDs:[1,2]},hero={id:255,graphic:0},props=[{id:3,graphic:86,x:4,z:7}];const actors=fieldActors({id:2328,player:hero,actors:[{id:3,graphic:86,mapId:2328},{id:4,graphic:86,mapId:2328}],props},cave);assert.deepEqual(actors.map(a=>a.id),[255,3]);assert.equal(actorAsset(actors[1],cave,c).key,'props/smash');
 if(process.env.PRISM_GRAPHICS_ROOT){const read=k=>{const b=new Uint8Array(fs.readFileSync(path.join(process.env.PRISM_GRAPHICS_ROOT,k))),d=c.entries[k];assert.equal(b.length,d.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),d.sha256);return b};for(const a of specs){const meta=normalizeMap(JSON.parse(new TextDecoder().decode(read(a.metadata))),a,c);assert.ok(meta.chunks.length>0);read(a.mesh)}for(const g of [126,49,37,134]){const key='humans/'+g;const meta=JSON.parse(new TextDecoder().decode(read(key+'/scene.json')));read(key+'/scene.bin');for(const t of new Set(meta.chunks.map(x=>x.tex).filter(Boolean)))read(key+'/t'+t+'.png')}}
 console.log('PASS cartridge-guarded native dojo/cave light, radius scanline and reveal, Dewford and all Granite Cave mesh catalog, zero-alias smash rocks');
})().catch(e=>{console.error(e);process.exit(1)})
