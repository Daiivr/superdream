// Uses a sparse synthetic file with the expected length, not original artwork.
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
(async()=>{const {graphicsHandler}=await import('../scripts/graphics-http.mjs');const catalog=require('../dist/emerald-graphics-catalog.json');
 // Every catalogue entry included by the installer must have a real member
 // span. Browser range tests alone cannot catch incomplete archive descriptors.
 const extras=[require('../dist/emerald-size-models.json'),require('../dist/emerald-appearance-assets.json')];
 const install={...catalog.entries,...extras[0],...extras[1]};
 for(const [name,e] of Object.entries(install)){
  assert.equal(e.path,name,name);
  assert(Number.isSafeInteger(e.offset)&&e.offset>=0,name+' offset');
  assert(Number.isSafeInteger(e.stored)&&e.stored>0&&e.stored<=e.bytes,name+' stored length');
  assert(e.offset+e.stored<=catalog.archiveBytes,name+' archive bounds');
  assert.match(e.sha256,/^[0-9a-f]{64}$/,name+' checksum');
 }
 for(const e of Object.values(catalog.derived||{}))assert(install[e.source]?.stored,e.source);
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'prism-http-test-')),file=path.join(root,'scene.bin');const h=await fs.open(file,'w');await h.truncate(catalog.entries['scene.bin'].bytes);await h.close();const nested='regions/1.0.bin';await fs.mkdir(path.join(root,'regions'));const r=await fs.open(path.join(root,nested),'w');await r.truncate(catalog.entries[nested].bytes);await r.close();
 const handler=graphicsHandler({root,authorize:req=>req.headers['x-test-session']==='yes'}),server=http.createServer((q,r)=>handler(q,r));await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const base='http://127.0.0.1:'+server.address().port+'/graphics/emerald-v2/';let denied=await fetch(base+'scene.bin');assert.equal(denied.status,403);
  let result=await fetch(base+'scene.bin',{headers:{'x-test-session':'yes',Range:'bytes=0-79'}});assert.equal(result.status,206);assert.equal((await result.arrayBuffer()).byteLength,80);assert.equal(result.headers.get('content-range'),'bytes 0-79/'+catalog.entries['scene.bin'].bytes);
  let region=await fetch(base+nested,{headers:{'x-test-session':'yes',Range:'bytes=4-23'}});assert.equal(region.status,206);assert.equal((await region.arrayBuffer()).byteLength,20);let rom=await fetch(base+'cartridge.gba',{headers:{'x-test-session':'yes'}});assert.equal(rom.status,404);
  let invalid=await fetch(base+'scene.bin',{headers:{'x-test-session':'yes',Range:'bytes=0-999999999999'}});assert.equal(invalid.status,416);
  console.log('PASS authenticated root and nested region ranges, unauthorized request, unlisted cartridge, invalid range');
 }finally{await new Promise(r=>server.close(r));await fs.rm(root,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exit(1)})
