// Uses a sparse synthetic file with the expected length, not original artwork.
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
(async()=>{const {graphicsHandler}=await import('../scripts/graphics-http.mjs');const catalog=require('../dist/emerald-graphics-catalog.json');
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'prism-http-test-')),file=path.join(root,'scene.bin');const h=await fs.open(file,'w');await h.truncate(catalog.entries['scene.bin'].bytes);await h.close();
 const handler=graphicsHandler({root,authorize:req=>req.headers['x-test-session']==='yes'}),server=http.createServer((q,r)=>handler(q,r));await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const base='http://127.0.0.1:'+server.address().port+'/graphics/emerald-v2/';let denied=await fetch(base+'scene.bin');assert.equal(denied.status,403);
  let result=await fetch(base+'scene.bin',{headers:{'x-test-session':'yes',Range:'bytes=0-79'}});assert.equal(result.status,206);assert.equal((await result.arrayBuffer()).byteLength,80);assert.equal(result.headers.get('content-range'),'bytes 0-79/'+catalog.entries['scene.bin'].bytes);
  let rom=await fetch(base+'cartridge.gba',{headers:{'x-test-session':'yes'}});assert.equal(rom.status,404);
  let invalid=await fetch(base+'scene.bin',{headers:{'x-test-session':'yes',Range:'bytes=0-999999999999'}});assert.equal(invalid.status,416);
  console.log('PASS authenticated range, unauthorized request, unlisted cartridge, invalid range');
 }finally{await new Promise(r=>server.close(r));await fs.rm(root,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exit(1)})
