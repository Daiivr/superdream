// Optional same-origin asset route for a Node/Express service on Render.
// The application must enforce its existing login before calling this handler.
// Only the operator-installed graphics whitelist can be served. No ROM/save route.
import path from 'node:path';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
const catalog=JSON.parse(await fs.readFile(new URL('../dist/emerald-graphics-catalog.json',import.meta.url)));
Object.assign(catalog.entries,catalog.derived||{},JSON.parse(await fs.readFile(new URL('../dist/emerald-size-models.json',import.meta.url))),JSON.parse(await fs.readFile(new URL('../dist/emerald-appearance-assets.json',import.meta.url))));
export function graphicsHandler({root,authorize}){
 if(!root||typeof authorize!=='function')throw Error('Explicit root and authorization callback are required');
 const base=path.resolve(root),prefix='/graphics/emerald-v2/';
 return async function graphics(req,res,next){
  const url=new URL(req.url,'http://localhost');if(!url.pathname.startsWith(prefix)){if(next)return next();res.writeHead(404).end();return}
  if(!['HEAD','GET'].includes(req.method)){res.writeHead(405).end();return}
  let allowed=false;try{allowed=await authorize(req)===true}catch{}if(!allowed){res.writeHead(403,{'Cache-Control':'no-store'}).end();return}
  const name=url.pathname.slice(prefix.length);
  if(!Object.hasOwn(catalog.entries,name)){res.writeHead(404).end();return}
  const file=path.join(base,name),entry=catalog.entries[name];
  try{
   const real=await fs.realpath(file),info=await fs.stat(real);
   if(real!==file||!info.isFile()||info.size!==entry.bytes){res.writeHead(404).end();return}
   let start=0,end=info.size-1,status=200;const range=req.headers.range;
   const headers={'Content-Type':name.endsWith('.png')?'image/png':name.endsWith('.json')?'application/json':'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':'private, max-age=86400, immutable','ETag':'"'+entry.sha256+'"','X-Content-Type-Options':'nosniff'};
   if(range){const m=/^bytes=(\d+)-(\d+)$/.exec(range);if(!m||!Number.isSafeInteger(Number(m[1]))||!Number.isSafeInteger(Number(m[2]))||Number(m[1])>Number(m[2])||Number(m[2])>=info.size){res.writeHead(416,{'Content-Range':'bytes */'+info.size}).end();return}start=Number(m[1]);end=Number(m[2]);status=206;headers['Content-Range']=`bytes ${start}-${end}/${info.size}`;}
   headers['Content-Length']=end-start+1;res.writeHead(status,headers);if(req.method==='HEAD'){res.end();return}const stream=createReadStream(real,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
  }catch{if(!res.headersSent)res.writeHead(404).end();else res.destroy()}
 };
}
