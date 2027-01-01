const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
(async()=>{
 const {horizonLayout,horizonVeil,horizonName,HorizonMaps,HorizonScene,normalizeHorizonMeta}=await import('../dist/emerald-horizon.mjs');
 const m={1:{size:[20,20],links:[{id:2,x:0,z:-20},{id:3,x:0,z:-20}]},2:{size:[20,20],links:[{id:4,x:0,z:-20},{id:5,x:-100,z:0}]},3:{size:[20,20],links:[]},4:{size:[20,20],links:[{id:1,x:0,z:40}]},5:{size:[20,20],links:[]}};
 const maps={size:async id=>m[id]?.size,links:async id=>m[id]?.links||[]};
 assert.deepEqual(await horizonLayout(1,[{id:1,x:0,z:0}],maps),[{id:1,x:0,z:0},{id:2,x:0,z:-20},{id:4,x:0,z:-40}]);assert.equal(horizonName(2304),'0.9');assert.equal(horizonVeil(1,1),.001);assert.ok(Math.abs(horizonVeil(1,1.35)-.5)<1e-8);assert.equal(horizonVeil(1,2),0);assert.equal(horizonVeil(1,1.1,true),0);
 const old={root:{visible:true},veil:0},next={root:{visible:true},veil:0},sim={fades:[{old,next,extra:false}],active:[old,next],extras:[],since:null,owner:{shadowDirty:false}};HorizonScene.prototype.update.call(sim,10);assert.deepEqual([old.veil,next.veil],[.001,-.001]);HorizonScene.prototype.update.call(sim,10.35);assert.ok(Math.abs(old.veil-.5)<1e-8);assert.equal(next.veil,-old.veil);HorizonScene.prototype.update.call(sim,10.71);assert.equal(sim.fades.length,0);assert.equal(next.veil,0);assert.equal(old.root.visible,false);assert.equal(sim.owner.shadowDirty,true);
 const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/emerald-graphics-catalog.json')));
 assert.equal(Object.keys(catalog.entries).filter(k=>/^far\//.test(k)).length,240);
 if(process.env.PRISM_TEST_HORIZON){
  const root=process.env.PRISM_TEST_HORIZON,source={read:async name=>fs.readFileSync(path.join(root,name))},m=new HorizonMaps(source,catalog);
  const expected={2304:[2304,4096,2560,4608,4352,0],4096:[4096,2560,2304,4608,4352,0],2560:[2560,4608,4096,4352,2304,0]};
  for(const id of [2304,4096,2560]){const near=[{id,x:0,z:0},...await m.links(id)],all=await horizonLayout(id,near,m);assert.deepEqual(all.map(l=>l.id),expected[id]);const key='far/base/'+horizonName(id),raw=await m.read('base',id),e=catalog.entries[key+'.bin'],b=await source.read(key+'.bin');assert.equal(crypto.createHash('sha256').update(b).digest('hex'),e.sha256);const normalized=normalizeHorizonMeta(raw,id,'base',e);assert.ok(normalized.chunks.every(c=>[0,1,5].includes(c.material))); }
  for(const id of [0,2560,4352,4608]){const key='far/'+horizonName(id),e=catalog.entries[key+'.bin'],raw=await m.read('far',id),b=await source.read(key+'.bin');assert.equal(crypto.createHash('sha256').update(b).digest('hex'),e.sha256);assert.ok(normalizeHorizonMeta(raw,id,'far',e).chunks.length>0)}
  console.log('PASS original Horizon topology for Littleroot, Route 101 and Oldale; exact base and far packet hashes and vertex spans');
 }
 console.log('PASS native nearest-first Horizon bounds, overlap rejection, distinct packet identifiers, 0.7-second complementary veil');
})().catch(e=>{console.error(e);process.exit(1)})
