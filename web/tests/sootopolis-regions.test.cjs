const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),catalog=require('../dist/emerald-graphics-catalog.json');
(async()=>{const {normalizeMap,actorAsset}=await import('../dist/emerald-regions.mjs'),root=process.env.PRISM_COASTAL_CACHE,hash=b=>crypto.createHash('sha256').update(b).digest('hex');let total=0;
 for(const [group,n] of [[15,15],[16,15]])for(let number=0;number<n;number++){const id=group|(number<<8),a=catalog.areas[id];assert.ok(a&&a.indoor&&a.id===id);assert.equal(a.metadata,'regions/'+group+'.'+number+'.json');assert.equal(a.mesh,'regions/'+group+'.'+number+'.bin');
 if(root){const raw=fs.readFileSync(path.join(root,a.metadata)),mesh=fs.readFileSync(path.join(root,a.mesh));assert.equal(hash(raw),catalog.entries[a.metadata].sha256);assert.equal(hash(mesh),catalog.entries[a.mesh].sha256);const m=normalizeMap(JSON.parse(raw),a,catalog);assert.equal(m.id,id);assert.ok(m.chunks.length>0);assert.ok(m.chunks.every(c=>Number.isFinite(c.x)&&Number.isFinite(c.z)));}total++}
 for(const id of [121,122,123,124,133,218])for(const k of ['scene.json','scene.bin','t1.png']){const name='humans/'+id+'/'+k;assert.ok(catalog.entries[name]);if(root)assert.equal(hash(fs.readFileSync(path.join(root,name))),catalog.entries[name].sha256)}
 assert.equal(catalog.areas[15].requiresIceGym,true);
 console.log('PASS '+total+' exact Sootopolis/Ever Grande interior registrations and original trainer models');
})().catch(e=>{console.error(e);process.exit(1)});
