// Device-local IndexedDB only. Keys include SHA-256 of exact cartridge bytes.
const DB='prism-pocket-v1',STORE='saves';
let dbPromise;
function open(){
  if(!globalThis.indexedDB)return Promise.reject(new Error('Browser storage unavailable.'));
  if(!dbPromise){
    const promise=new Promise((resolve,reject)=>{
      const req=indexedDB.open(DB,1);
      req.onupgradeneeded=()=>req.result.createObjectStore(STORE);
      req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();if(dbPromise===promise)dbPromise=undefined};resolve(db)};
      req.onerror=()=>reject(req.error||new Error('Could not open local storage.'));
      req.onblocked=()=>reject(new Error('Local storage is blocked by another tab.'));
    });
    dbPromise=promise;
    promise.catch(()=>{if(dbPromise===promise)dbPromise=undefined});
  }
  return dbPromise;
}
export async function getLocal(key){
  const db=await open();
  return new Promise((res,rej)=>{
    const tx=db.transaction(STORE),r=tx.objectStore(STORE).get(key);
    r.onsuccess=()=>res(r.result??null);
    r.onerror=()=>rej(r.error||new Error('Could not read local storage.'));
    tx.onabort=()=>rej(tx.error||new Error('Local storage read aborted.'));
  });
}
export async function putLocal(key,data){
  const db=await open();
  return new Promise((res,rej)=>{
    const tx=db.transaction(STORE,'readwrite');
    tx.oncomplete=()=>res();
    tx.onerror=()=>rej(tx.error||new Error('Could not write local storage.'));
    tx.onabort=()=>rej(tx.error||new Error('Local storage write aborted.'));
    tx.objectStore(STORE).put(data,key);
  });
}
// Distinguish a stored save from cartridges that have no battery data.
// Snapshot before any async storage call and don't announce an uncommitted write.
export async function persistBattery(core,digest,write=putLocal){
  if(!core?.loaded||!digest)throw Error('Open a cartridge first.');
  const bytes=core.saveBattery();
  if(!bytes)return false;
  await write('battery:'+digest,bytes.slice());
  return true;
}
export function downloadBytes(bytes,name,type='application/octet-stream'){const url=URL.createObjectURL(new Blob([bytes],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
