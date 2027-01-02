const assert=require('node:assert/strict');
(async()=>{
 const {terrainSeam,terrainSeamTouches}=await import('../dist/emerald-terrain-seam.mjs'),{waterfallHeight,waterfallLevel,waterfallCurtain}=await import('../dist/emerald-waterfall.mjs');
 const a={x:0,z:0,width:20,height:20},b={x:20,z:0,width:100,height:20};
 assert.deepEqual(terrainSeam(a,b),{axis:0,border:19.5,side:-1,start:-.5,end:19.5,band:3});assert.equal(terrainSeam(b,a).side,1);
 assert.equal(terrainSeam(a,{x:40,z:0,width:10,height:10}),null);assert.equal(terrainSeam(a,{x:20,z:20,width:10,height:10}),null);
 assert.equal(terrainSeam(a,{x:0,z:20,width:20,height:20}).axis,1);assert.ok(terrainSeamTouches({left:17,right:19,near:1,far:3},a,terrainSeam(a,b)));assert.equal(terrainSeamTouches({left:0,right:3,near:1,far:3},a,terrainSeam(a,b)),false);
 const bank=[11.5,4,9,15],s={falls:[bank,[21,1.5,23,30]],frame:1234,player:{px:11,pz:12}};
 assert.ok(waterfallHeight(11.5,9,bank)>2);assert.equal(waterfallHeight(11.5,15,bank),0);assert.equal(waterfallHeight(-10,10,bank),0);assert.ok(waterfallLevel(s,11.5,12)>0);assert.ok(waterfallCurtain(s).vertices.length>200);assert.equal(waterfallCurtain(s,true).vertices.length,0);
 console.log('PASS terrain boundary topology, native waterfall height and ambient ink');
})().catch(e=>{console.error(e);process.exitCode=1});
