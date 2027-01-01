// Web frontend adapter for the real mGBA C ABI. No ROM logic is simulated.
export const CORE_VERSION='mGBA-wasm 0.3.1 / upstream c034660f';
export const KEYS=Object.freeze({A:1,B:2,SELECT:4,START:8,RIGHT:16,LEFT:32,UP:64,DOWN:128,R:256,L:512});
export const SAMPLE_SHA1='a3a4f2622911c92a6205336ffcbb578005060fe7';
export async function hexDigest(bytes,algorithm='SHA-256'){
  const d=await crypto.subtle.digest(algorithm,bytes);return Array.from(new Uint8Array(d),v=>v.toString(16).padStart(2,'0')).join('');
}
export class Emulator {
  constructor(module){this.m=module;this.loaded=false;this.audioPtr=0;this.m._mgbawasm_init();this.m._mgbawasm_set_log_level(0)}
  static async create(factory,opts={}){return new Emulator(await factory(opts))}
  withBytes(bytes,fn){const m=this.m,p=m._malloc(bytes.length);if(!p)throw new Error('Not enough emulator memory.');try{m.HEAPU8.set(bytes,p);return fn(p)}finally{m._free(p)}}
  boot(bytes,platform=-1){if(!(bytes instanceof Uint8Array)||bytes.length<192||bytes.length>32*1024*1024)throw new Error('Select an unzipped GB, GBC, or GBA cartridge between 192 bytes and 32 MB.');
    const m=this.m;this.loaded=false;if(!this.withBytes(bytes,p=>m._mgbawasm_load(p,bytes.length,0,0,platform,0,1)))throw new Error('mGBA could not recognize or initialize this cartridge.');
    this.loaded=true;return this.frame();}
  get rate(){return this.m._mgbawasm_framerate_micro()/1e6||59.7275}
  get platform(){return this.m._mgbawasm_platform()===0?'GBA':'GB / GBC'}
  get count(){return this.m._mgbawasm_frame_counter()}
  step(mask=0){if(!this.loaded)return;this.m._mgbawasm_set_keys(mask&1023);this.m._mgbawasm_run_frame()}
  frame(){if(!this.loaded)return null;const m=this.m,w=m._mgbawasm_video_width(),h=m._mgbawasm_video_height(),ptr=m._mgbawasm_video_ptr();return {width:w,height:h,pixels:m.HEAPU8.subarray(ptr,ptr+w*h*4)}}
  reset(){if(this.loaded){this.m._mgbawasm_set_keys(0);this.m._mgbawasm_reset()}}
  audio(){const m=this.m,n=Math.min(16384,m._mgbawasm_audio_available());if(!n)return null;if(!this.audioPtr)this.audioPtr=m._malloc(16384*4);const read=m._mgbawasm_read_audio(this.audioPtr,n);return {samples:m.HEAP16.slice(this.audioPtr>>1,(this.audioPtr>>1)+read*2),rate:m._mgbawasm_sample_rate()}}
  saveState(){if(!this.loaded)return null;const m=this.m,n=m._mgbawasm_state_size(),p=m._malloc(n);if(!p)throw new Error('Could not allocate state.');try{if(!m._mgbawasm_state_save(p))throw new Error('mGBA refused to save.');return m.HEAPU8.slice(p,p+n)}finally{m._free(p)}}
  loadState(bytes){if(!this.loaded||bytes.length!==this.m._mgbawasm_state_size())return false;return !!this.withBytes(bytes,p=>this.m._mgbawasm_state_load(p))}
  saveBattery(){if(!this.loaded)return null;const m=this.m,n=m._mgbawasm_sram_save(),p=m._mgbawasm_sram_ptr();return n>0&&p?m.HEAPU8.slice(p,p+n):null}
  loadBattery(bytes){return this.loaded&&bytes.length>0&&bytes.length<=1024*1024&&!!this.withBytes(bytes,p=>this.m._mgbawasm_sram_load(p,bytes.length))}
  close(){if(this.audioPtr){this.m._free(this.audioPtr);this.audioPtr=0}if(this.loaded)this.m._mgbawasm_unload();this.loaded=false}
}
// Exact original GrovePackage.readGarden algorithm: exclusively read two five-pixel
// color crosses from the actual emulated 240×160 picture. Derived from MIT source.
export function observeGrove(frame){
  if(!frame||frame.width!==240||frame.height!==160)return null;const px=frame.pixels;
  let bx=0,by=0,fx=0,fy=0,bees=0,flowers=0;
  for(let y=-37;y<=37;y++)for(let x=-45;x<=45;x++){
    const i=((80+y)*240+120+x)*4;
    if(px[i]===255&&px[i+1]===255){bx+=x;by+=y;bees++}
    else if(px[i]===255&&px[i+1]===0){fx+=x;fy+=y;flowers++}
  }
  return bees===5&&flowers===5?{bee:[Math.trunc(bx/5),Math.trunc(by/5)],flower:[Math.trunc(fx/5),Math.trunc(fy/5)]}:null;
}
export function groveKeys(state,target){if(!state||!target)return 0;const x=target[0]-state.bee[0],y=target[1]-state.bee[1];return (x>.5?16:x<-.5?32:0)|(y>.5?128:y<-.5?64:0)}
