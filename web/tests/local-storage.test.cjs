const assert=require('node:assert/strict');
(async()=>{
 let records=new Map(),failOpen=false,failWrite=false,abortWrite=false,db;
 globalThis.indexedDB={open(){const req={};queueMicrotask(()=>{if(failOpen){req.error=Error('open denied');req.onerror();return}db={close(){},transaction(_name,mode){const tx={objectStore(){return{get(key){const r={};queueMicrotask(()=>{r.result=records.get(key);r.onsuccess()});return r},put(data,key){queueMicrotask(()=>{if(failWrite){tx.error=Error('quota');tx.onerror();return}if(abortWrite){tx.error=null;tx.onabort();return}records.set(key,structuredClone(data));tx.oncomplete()})}}}};return tx}};req.result=db;req.onsuccess()});return req}};
 const {getLocal,putLocal,persistBattery}=await import('../dist/storage.mjs');
 failOpen=true;await assert.rejects(getLocal('battery:a'),/open denied/);failOpen=false;assert.equal(await getLocal('battery:a'),null);
 let bytes=Uint8Array.from([1,2,3]),core={loaded:true,saveBattery:()=>bytes};
 assert.equal(await persistBattery(core,'a'),true);
 // New storage connection, same device database: save survives reconnection.
 db.onversionchange();assert.deepEqual(await getLocal('battery:a'),Uint8Array.from([1,2,3]));
 let pending=persistBattery(core,'b');bytes[0]=9;await pending;assert.deepEqual(await getLocal('battery:b'),Uint8Array.from([1,2,3]));
 failWrite=true;await assert.rejects(persistBattery(core,'a'),/quota/);failWrite=false;assert.deepEqual(await getLocal('battery:a'),Uint8Array.from([1,2,3]));
 abortWrite=true;await assert.rejects(putLocal('battery:a',bytes),/aborted/);abortWrite=false;assert.deepEqual(await getLocal('battery:a'),Uint8Array.from([1,2,3]));
 assert.equal(await persistBattery({loaded:true,saveBattery:()=>null},'no-battery'),false);
 assert.equal(await getLocal('battery:no-battery'),null);
 await assert.rejects(persistBattery({loaded:false},'a'),/Open a cartridge/);
 console.log('PASS device-local battery snapshots, reopen, failed/aborted writes preserve prior bytes, no false commit');
})().catch(e=>{console.error(e);process.exit(1)});
