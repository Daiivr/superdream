// Format derived from mGBA's MPL-2.0 serialize.h. Copyright 2013–2016 Jeffrey Pfau.
// See licenses/mgba-MPL-2.0.txt.
// Read-only view of the pinned mGBA GBA serialized-state ABI.
// Offsets and version from mGBA c034660f include/mgba/internal/gba/serialize.h.
// Capture at a frame boundary; never write to the emulator through this view.
export const GBA_STATE_SIZE=0x61000;
export const GBA_STATE_MAGIC=0x0100000b;
const regions=[
 [0x02000000,0x40000,0x21000,'workRAM'],
 [0x03000000,0x8000,0x19000,'internalRAM'],
 [0x04000000,0x400,0x400,'io'],
 [0x05000000,0x400,0x800,'palette'],
 [0x06000000,0x18000,0x1000,'vram'],
 [0x07000000,0x400,0xc00,'oam'],
];
export class GbaObservation {
 #state;#rom;
 constructor(state,rom){
  if(!(state instanceof Uint8Array)||state.length!==GBA_STATE_SIZE||!(rom instanceof Uint8Array)||rom.length<192||rom.length>0x2000000)throw Error('Unsupported GBA observation format');
  this.#state=new DataView(state.buffer,state.byteOffset,state.byteLength);this.#rom=new DataView(rom.buffer,rom.byteOffset,rom.byteLength);
  if(this.#state.getUint32(0,true)!==GBA_STATE_MAGIC)throw Error('Incompatible GBA state version');
  this.crc32=this.#state.getUint32(8,true);this.frame=this.#state.getUint32(0x1fc,true);
  this.gameCode=String.fromCharCode(...new Uint8Array(state.buffer,state.byteOffset+0x1c,4));
  if(this.gameCode!==String.fromCharCode(...rom.subarray(0xac,0xb0)))throw Error('Cartridge identity does not match captured state');
 }
 #locate(address,n){
  if(!Number.isSafeInteger(address)||!Number.isSafeInteger(n)||n<1)return null;
  if(address>=0x08000000&&address-0x08000000<=this.#rom.byteLength-n)return [this.#rom,address-0x08000000];
  for(const [begin,length,offset] of regions)if(address>=begin&&address-begin<=length-n)return [this.#state,offset+address-begin];
  return null;
 }
 valid(address,n=1){return this.#locate(address,n)!==null}
 byte(address){const r=this.#locate(address,1);return r?r[0].getUint8(r[1]):0}
 half(address){const r=this.#locate(address,2);return r?r[0].getUint16(r[1],true):0}
 signedHalf(address){const r=this.#locate(address,2);return r?r[0].getInt16(r[1],true):0}
 word(address){const r=this.#locate(address,4);return r?r[0].getUint32(r[1],true):0}
 copy(address,n){const r=this.#locate(address,n);return r?new Uint8Array(r[0].buffer,r[0].byteOffset+r[1],n).slice():null}
 static capture(core,rom){if(!core?.loaded||core.platform!=='GBA')return null;try{return new GbaObservation(core.saveState(),rom)}catch{return null}}
}
