// Import only the original artwork for the first connected-region preview from pinned
// upstream CC-BY-NC graphics parts. No cartridge, saves, executable code or music.
// Run by an operator only after reviewing the catalog rights.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {decodeGrove} from './decode-grove.mjs';
const catalog=JSON.parse(await fs.readFile(new URL('../dist/emerald-graphics-catalog.json',import.meta.url)));
Object.assign(catalog.entries,JSON.parse(await fs.readFile(new URL('../dist/emerald-size-models.json',import.meta.url))),JSON.parse(await fs.readFile(new URL('../dist/emerald-appearance-assets.json',import.meta.url))));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
export function expandFrames(b,expected){
 let result=Buffer.alloc(expected),pos=0,out=0;
 while(out<expected){
  if(pos+5>b.length)throw Error('Truncated frame');
  const mode=b[pos],len=b.readUInt32LE(pos+1),n=Math.min(expected-out,4<<20);pos+=5;
  if(![0,1,20].includes(mode)||len<1||len>n||pos+len>b.length)throw Error('Invalid frame');
  const body=b.subarray(pos,pos+len);pos+=len;
  const raw=mode===0?body:zlib.brotliDecompressSync(body,{maxOutputLength:n});
  if(raw.length!==n)throw Error('Invalid decoded length');
  if(mode===20){const rows=Math.floor(n/20);for(let lane=0;lane<20;lane++){let v=0;for(let i=0;i<rows;i++){v=(v+raw[lane*rows+i])&255;result[out+i*20+lane]=v}}raw.copy(result,out+rows*20,rows*20)}
  else raw.copy(result,out);
  out+=n;
 }
 if(pos!==b.length)throw Error('Unexpected trailing bytes');return result;
}
async function main(){
 const args=process.argv.slice(2),destination=args[0],cacheArg=args[1];
 if(!destination||args.includes('--help'))throw Error('Usage: node scripts/install-emerald-graphics.mjs DESTINATION [DIRECTORY_OF_VERIFIED_BRD_PARTS]');
 const dest=path.resolve(destination);await fs.mkdir(path.dirname(dest),{recursive:true});
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'prism-graphics-'));
 const stage=await fs.mkdtemp(path.join(path.dirname(dest),'.prism-install-'));
 try{
 const starts=[0];for(const a of catalog.parts)starts.push(starts.at(-1)+a.decodedBytes);
 if(starts.at(-1)!==catalog.archiveBytes)throw Error('Bad catalog');
 const required=new Set();for(const e of Object.values(catalog.entries))for(let j=0;j<catalog.parts.length;j++)if(e.offset<starts[j+1]&&e.offset+e.stored>starts[j])required.add(j);
 for(const j of required){
  const a=catalog.parts[j],name='part-'+String(j+1).padStart(2,'0')+'.brd';
  let b;if(cacheArg)b=await fs.readFile(path.join(cacheArg,name));else{const resp=await fetch(a.url,{redirect:'follow'});if(!resp.ok)throw Error('Graphics download failed: '+resp.status);b=Buffer.from(await resp.arrayBuffer())}
  if(b.length!==a.bytes||hash(b)!==a.sha256)throw Error('Download integrity failure');
  await fs.writeFile(path.join(tmp,String(j)),expandFrames(b,a.decodedBytes));console.log('Verified original graphics part '+(j+1));
 }
 for(const [name,e] of Object.entries(catalog.entries)){
  const chunks=[];let offset=e.offset,left=e.stored;
  while(left){const j=starts.findIndex((v,i)=>v<=offset&&offset<starts[i+1]);if(j<0)throw Error('Invalid range');const at=offset-starts[j],count=Math.min(left,starts[j+1]-offset),fd=await fs.open(path.join(tmp,String(j)),'r'),b=Buffer.alloc(count);try{if((await fd.read(b,0,count,at)).bytesRead!==count)throw Error('Truncated asset')}finally{await fd.close()}chunks.push(b);left-=count;offset+=count}
  let decoded=Buffer.concat(chunks);
  if(e.stored<e.bytes){if(decoded.subarray(0,8).toString()!=='SDBLOCK1'||decoded.readUInt32LE(8)!==e.bytes)throw Error('Wrong compact member');decoded=expandFrames(decoded.subarray(12),e.bytes)}
  if(decoded.length!==e.bytes||hash(decoded)!==e.sha256)throw Error('Asset integrity failure: '+name);
  if(!/^(?:[A-Za-z0-9][A-Za-z0-9._-]*\/)*[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)||name.includes('..'))throw Error('Unsafe installed path');
  const file=path.join(stage,name);await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,decoded,{flag:'wx'});
 }
 await decodeGrove(stage,catalog,tmp);
 await fs.writeFile(path.join(stage,'rights.json'),JSON.stringify(catalog.rights,null,2)+'\n');
 // Refuse overwrites of any existing destination.
 try{await fs.lstat(dest);throw Error('Destination exists; choose a new generation directory')}catch(err){if(err.code!=='ENOENT')throw err}
 await fs.rename(stage,dest);
 console.log('Verified first-region artwork installed. Keep this directory outside Git and site build output.');
 }finally{await fs.rm(tmp,{recursive:true,force:true});await fs.rm(stage,{recursive:true,force:true})}
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===path.resolve(process.argv[1]))main().catch(e=>{console.error(e.message);process.exitCode=1});
