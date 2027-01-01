// A local directory or a same-origin, operator-authorized asset server.
// Never uploads files. Asset bytes and ROM bytes are independent.
export class LocalAssets {
 constructor(files,catalog){this.files=new Map();this.catalog=catalog;for(const f of files){const relative=f.webkitRelativePath?.split('/').slice(1).join('/'), name=relative||f.name;if(Object.hasOwn(catalog.entries,name)&&f.size===catalog.entries[name].bytes)this.files.set(name,f)}}
 async read(name,start=0,end=this.catalog.entries[name]?.bytes){const e=this.catalog.entries[name],f=this.files.get(name);if(!e||!f||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<=start||end>e.bytes)throw Error('Missing or invalid graphics asset: '+name);return new Uint8Array(await f.slice(start,end).arrayBuffer())}
 has(name){return this.files.has(name)}
}
export class RemoteAssets {
 constructor(base,catalog){this.base=new URL(base,location.href);if(this.base.origin!==location.origin)throw Error('Graphics server must be same-origin');this.catalog=catalog}
 async read(name,start=0,end=this.catalog.entries[name]?.bytes){
  const e=this.catalog.entries[name];if(!e||start<0||end<=start||end>e.bytes)throw Error('Unexpected asset range');
  const partial=start!==0||end!==e.bytes,response=await fetch(new URL(name,this.base),{credentials:'same-origin',headers:partial?{'Range':`bytes=${start}-${end-1}`}:{}});
  if(partial?(response.status!==206||response.headers.get('content-range')!==`bytes ${start}-${end-1}/${e.bytes}`):!response.ok)throw Error('Graphics asset unavailable: '+name);
  const b=new Uint8Array(await response.arrayBuffer());if(b.byteLength!==end-start)throw Error('Truncated graphics asset');return b;
 }
}
export async function checkedAsset(source,catalog,name){
 const b=await source.read(name),e=catalog.entries[name];if(!e||b.length!==e.bytes)throw Error('Invalid asset length');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==e.sha256)throw Error('Graphics asset integrity mismatch: '+name);return b;
}
