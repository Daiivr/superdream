const assert=require('node:assert/strict');
(async()=>{
 const c=require('../dist/emerald-graphics-catalog.json'),{supportedField,planPlacements,fieldActors,actorAsset}=await import('../dist/emerald-regions.mjs'),{nativeGroveName}=await import('../dist/emerald-grove.mjs');
 const ids=[0,0x1300,2,0x0102,0x0202,0x0302,0x0402,8,0x0108,0x0208,0x0308,0x0408,0x0508,0x0608];
 for(const id of ids){const a=c.areas[id];assert.ok(a&&a.id===id);assert.ok(c.entries[a.metadata]&&c.entries[a.mesh]);assert.ok(supportedField({id,width:a.width,height:a.height,phase:'field',player:{graphic:0}},c));if(!a.indoor)assert.ok(c.derived['grove/'+nativeGroveName(id)+'.raw.bin'])}
 // Original Slateport map group 9, floors and entrances keep the exact
 // cartridge map numbers and archive members. Unsupported creature rigs
 // must never receive a fabricated human costume.
 for(let num=0;num<14;num++){const id=num*256+9,a=c.areas[id];assert(a&&a.indoor&&a.id===id);assert.equal(a.metadata,'regions/9.'+num+'.json');assert.equal(a.mesh,'regions/9.'+num+'.bin');assert(c.entries[a.metadata]?.stored&&c.entries[a.mesh]?.stored);assert(supportedField({id,width:a.width,height:a.height,phase:'field',player:{graphic:0}},c))}
 for(const [local,graphic] of [[6,208],[7,203],[8,210]])assert.equal(actorAsset({id:local,graphic,mapId:1545},{id:1545,actors:{6:0,7:0,8:0},graphics:{6:208,7:203,8:210}},c),null);
 // Route 110 / Mauville use exact native map IDs and decoded Grove packets.
 for(const [id,n] of [[6400,'0.25'],[512,'0.2'],[29,'29.0'],[2845,'29.11'],[3101,'29.12'],[13336,'24.52']]){const a=c.areas[id];assert(a&&a.id===id);assert.equal(a.metadata,'regions/'+n+'.json');assert(c.entries[a.mesh]?.stored);if(!a.indoor&&!a.nativeWithoutGrove)assert(c.derived['grove/'+n+'.raw.bin'])}
 // A resolved dynamic rival uses the exact native fallback from HumanCatalog;
 // never render the original unresolved variable as a generic town actor.
 const route110={id:6400,actors:{28:1},graphics:{28:240}};
 assert.equal(actorAsset({id:28,graphic:105,mapId:6400},route110,c)?.key,'humans/89');
 assert.equal(actorAsset({id:28,graphic:240,mapId:6400},route110,c),null);
 assert.equal(nativeGroveName(0),'0.0');assert.deepEqual(planPlacements({id:0,links:[{id:0x1100,x:30,z:10}]},c).map(x=>x.id),[0,0x1100]);assert.deepEqual(planPlacements({id:0x1100,links:[{id:0,x:-30,z:-10}]},c).map(x=>x.id),[0x1100,0]);
 const map={id:0x1100,propIDs:[7],berryBranches:[]},state={id:map.id,player:{id:255,graphic:0},actors:[{id:7,graphic:62,mapId:map.id},{id:7,graphic:26,mapId:0}],props:[{id:7,graphic:60,x:24,z:2,berry:7,stage:5,yieldCount:2,watered:false}]};
 const cast=fieldActors(state,map);assert.equal(cast.filter(a=>a.id===7&&a.mapId===map.id).length,1);assert.equal(cast.find(a=>a.id===7&&a.mapId===map.id).asset,'props/plot-5');assert.equal(cast.find(a=>a.id===7&&a.mapId===0).graphic,26);assert.ok(actorAsset(cast.find(a=>a.id===7&&a.mapId===0),map,c));
 const unsupported=actorAsset({id:3,mapId:0x1300,graphic:240},{id:0x1300,actors:{},graphics:{}},c);assert.equal(unsupported,null);
 console.log('PASS native region registration, zero map ID and neighbor placement, stage-shifted berry event and unsupported-actor fallback');
})().catch(e=>{console.error(e);process.exit(1)});
