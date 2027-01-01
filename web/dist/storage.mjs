// Device-local IndexedDB only. Keys include SHA-256 of exact cartridge bytes.
const DB='prism-pocket-v1',STORE='saves';
let dbPromise;
function open(){
  if(!globalThis.indexedDB)return Promise.reject(new Error('Browser storage unavailable.'));
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});return dbPromise;
}
export async function getLocal(key){const db=await open();return new Promise((res,rej)=>{const r=db.transaction(STORE).objectStore(STORE).get(key);r.onsuccess=()=>res(r.result??null);r.onerror=()=>rej(r.error);})}
export async function putLocal(key,data){const db=await open();return new Promise((res,rej)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(data,key);tx.oncomplete=res;tx.onerror=()=>rej(tx.error);})}
export function downloadBytes(bytes,name,type='application/octet-stream'){const url=URL.createObjectURL(new Blob([bytes],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
