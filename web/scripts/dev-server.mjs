// Local-only QA server. Do not deploy this permissive loopback adapter publicly.
import http from 'node:http';import fs from 'node:fs/promises';import path from 'node:path';import {createReadStream} from 'node:fs';import {fileURLToPath} from 'node:url';import {graphicsHandler} from './graphics-http.mjs';
const root=fileURLToPath(new URL('../dist/',import.meta.url)).replace(/\/$/,''),assetRoot=process.env.PRISM_GRAPHICS_ROOT;
const graphics=assetRoot?graphicsHandler({root:assetRoot,authorize:req=>['127.0.0.1','::ffff:127.0.0.1','::1'].includes(req.socket.remoteAddress)}):null;
const types={'.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.wasm':'application/wasm','.png':'image/png','.txt':'text/plain'};
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost');if(url.pathname.startsWith('/graphics/')){if(graphics)return graphics(req,res);res.writeHead(404).end();return}
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
 let target=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(target!==root&&!target.startsWith(root+path.sep)){res.writeHead(404).end();return}
 let stat=await fs.stat(target);if(stat.isDirectory()){target=path.join(target,'index.html');stat=await fs.stat(target)}
 if(!stat.isFile()){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':'no-store'});if(req.method==='HEAD'){res.end();return}createReadStream(target).pipe(res);
 }catch{res.writeHead(404).end()}});
server.listen(Number(process.env.PORT)||4174,'127.0.0.1',()=>console.log('Local QA: http://127.0.0.1:'+server.address().port));
