// Native AshField lifecycle, using synthetic game observations only.
const assert=require('node:assert/strict');
(async()=>{
 const {AshField}=await import('../dist/emerald-ash-field.mjs'),{ASH_MAP,ASH_COVERED,ASH_GREEN}=await import('../dist/emerald-ash-reader.mjs'),{Vector2}=await import('../dist/vendor/three/three.module.min.js');
 const a=new AshField(),green=Array(80).fill(0),spec={weather:7,sack:true,count:0,tile:0,x:35,z:6,dx:0,dz:0,shedding:false,cave:0,green},sample=(tick,p={})=>a.sample({id:ASH_MAP,ash:{...spec,tick,...p}});
 sample(100);assert.equal(a.wind,1);sample(101,{x:36,dx:1,tile:ASH_COVERED});assert.equal(a.lifts.length,0);
 sample(102,{x:36,dx:1,tile:ASH_COVERED});const after=green.slice();after[27]=1<<6;
 sample(103,{x:36,dx:1,tile:ASH_GREEN,count:1,shedding:true,green:after});assert.equal(a.lifts.length,1);assert.equal(a.lifts[0].collected,true);
 sample(104,{x:36,dx:1,tile:ASH_GREEN,count:1,shedding:true,green:after});assert.equal(a.lifts.length,1);assert.ok(a.draw(new Vector2(36,6)).vertices.length>0);assert.equal(a.draw(new Vector2(36,6),true).vertices.length,0);
 sample(105,{x:37,dx:1,tile:0,count:1,green:after});assert.equal(a.lifts[0].departure.tick,105);assert.ok(a.coat(37,7,true).coat[0]);assert.equal(a.coat(37,7,false).coat[0],0);assert.equal(a.visible(1131,true),true);assert.equal(a.visible(1132,true),false);
 sample(106,{x:37,cave:1});assert.equal(a.visible(1131,true),false);assert.equal(a.visible(1132,true),true);assert.equal(a.visible(1132,false),false);
 sample(200);assert.equal(a.lifts.length,0);a.sample({id:0});assert.equal(a.active,false);
 const {actorAsset}=await import('../dist/emerald-regions.mjs'),catalog=require('../dist/emerald-graphics-catalog.json');for(const [graphic,species] of [[203,315],[220,286]]){const d=actorAsset({id:graphic===203?4:13,graphic},{id:graphic===203?5:7424},catalog),b=catalog.fieldSpecies[graphic].bounds;assert.equal(d.key,'dex/'+species);assert.equal(d.scale,.84*.7*Math.min(1,1.63/Math.max(.1,b[1][0]-b[0][0],b[1][2]-b[0][2]),1.56/Math.max(.1,b[1][1])))}
 console.log('PASS native ash contact, credit, departure, patch and conditional wall lifecycle');
})().catch(e=>{console.error(e);process.exitCode=1});
