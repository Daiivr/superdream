const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
(async()=>{
 const {metalFieldProjection,nativeSunProjection,nativeWalkWeights,nativeContacts,resetNativeContacts}=await import('../dist/emerald-field-shading.mjs'),{fieldCamera}=await import('../dist/emerald-regions.mjs'),T=await import('../dist/vendor/three/three.module.min.js');
 const map={id:1,width:11,height:9,indoor:true,links:[],buildings:[]},cam=fieldCamera(4,5,1.875,map);assert.equal(cam.scale,Math.sqrt(.97));const p=metalFieldProjection(1.875,cam.scale);
 const view=new T.Vector4(0,0,-.1,1).applyMatrix4(p);assert.ok(Math.abs(view.z/view.w+1)<.001);const far=new T.Vector4(0,0,-250,1).applyMatrix4(p);assert.ok(Math.abs(far.z/far.w-1)<.001);
 const live=fieldCamera(4,2,.55,map,{liveRoom:true,lead:.5});assert.equal(live.scale,1.15);assert.equal(live.target[1],.3);assert.ok(live.target[2]>cam.target[2]-3);
 const sun=nativeSunProjection(4.2,5.7,true);assert.deepEqual(sun.span,[1/38,1/33]);const origin=new T.Vector4(4,0,4,1).applyMatrix4(sun.matrix);assert.ok(Math.abs(origin.x)<1e-6&&Math.abs(origin.y)<1e-6&&Math.abs(origin.z-(2*Math.hypot(32.4,20,8.6)/72-1))<1e-6);
 let weights=new Float32Array(8);nativeWalkWeights(weights,Math.PI/4,.5);assert.equal(weights[1],.5);assert.equal(weights.reduce((s,v)=>s+v,0),.5);nativeWalkWeights(weights,Math.PI*3/16,1);assert.equal(weights[0],.25);assert.equal(weights[1],.75);nativeWalkWeights(weights,Math.PI*15/8,1);assert.equal(weights[7],.5);assert.equal(weights[0],.5);
 // The original SIMD4.zero contact slots must not behave like a default
 // Three Vector4 (w=1), which blackened the red component of every path stone.
 const contacts=nativeContacts();assert.ok(contacts.every(v=>v.toArray().every(x=>x===0)));
 resetNativeContacts(contacts,[{id:255,x:5,z:9,scale:.84,lift:0}]);assert.equal(contacts[0].w,.71);assert.ok(contacts.slice(1).every(v=>v.w===0));const standing=(x,z)=>Math.max(...contacts.map(v=>v.w*Math.exp(-((x-v.x)**2+(z-v.y)**2)*v.z)));assert.ok(standing(9,4)<1e-10);assert.equal(standing(5,9),.71);resetNativeContacts(contacts,[]);assert.equal(standing(5,9),0);
 const catalog=JSON.parse(fs.readFileSync(__dirname+'/../dist/emerald-graphics-catalog.json'));assert.equal(catalog.entries['sun.bin'].sha256,'c2fc43d5a74da22eb79cf19d344090927a0e25bc792b75713eb79789302b7bc0');
 if(process.env.PRISM_TEST_SUN){const bytes=fs.readFileSync(process.env.PRISM_TEST_SUN);assert.equal(bytes.length,catalog.entries['sun.bin'].bytes);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),catalog.entries['sun.bin'].sha256)}
 console.log('PASS native Metal projection/depth conversion, regional sunlight transform, live-room camera option, native rest/walk frame blends and authentic sun bake identity');
})().catch(e=>{console.error(e);process.exit(1)})
