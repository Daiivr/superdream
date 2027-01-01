// Derived from Superdream Emerald Sources/Region.c and Emerald.c.
// Copyright 2026 Anshu Chimala and contributing authors. PolyForm Noncommercial 1.0.0.
// Strict subset: ordinary live field layout/tiles and on-screen actor interpolation.
// Unsupported alternate layouts and transitional states remain Classic.
export const EMERALD_SHA1='f3ae088181bf583e55daf962a92bb46f4f1d07b7';
const MAP=0x02037318,OBJECT=0x02037350,SPRITES=0x02020630,PLAY=0x08085e5d;
const RAM=(r,a,n)=>a>=0x02000000&&a<=0x02040000-n&&r.valid(a,n);
const ROM=(r,a,n)=>a>=0x08000000&&a<0x09000000&&r.valid(a,n);
function mapHeader(r,id){
 const group=id&255;if(group>=34)return 0;
 const table=r.word(0x08486578+group*4),off=(id>>>8)*4;
 if(!ROM(r,table+off,4))return 0;
 const header=r.word(table+off);return ROM(r,header,8)?header:0;
}
function actualGraphic(r,save,g){
 if(g<240||g>255||save&3||!RAM(r,save,0x13dc))return g;
 const value=r.half(save+0x139c+2*(0x10+g-240));return value<239?value:g;
}
function actor(r,save,index){
 const o=OBJECT+index*36,id=r.byte(o+8),slot=r.byte(o+4);
 if(!(r.byte(o)&1)||slot>=64||r.byte(o+1)&32)return null;
 const s=SPRITES+68*slot;
 if(r.byte(s+62)&4){if(!(r.byte(o+1)&64)||id===255)return null}
 if(id===255&&!(r.byte(o+2)&1))return null;
 const x=r.signedHalf(o+16)-7,z=r.signedHalf(o+18)-7,dx=x+7-r.signedHalf(o+20),dz=z+7-r.signedHalf(o+22);
 let t=1;
 if(Math.abs(dx)+Math.abs(dz)===1)t=(((r.signedHalf(s+32)-8)*dx+r.signedHalf(s+34)*dz)&15)/16;
 const action=r.byte(o+28),raw=r.byte(o+5);
 if(raw===87&&action>=4&&action<=7&&Math.abs(dx)+Math.abs(dz)===1){const moved=r.signedHalf(s+56);if(moved>=0&&moved<=16)t=moved/16}
 const px=x-dx*(1-t),pz=z-dz*(1-t),graphic=actualGraphic(r,save,raw);
 if(action>=12&&action<=15){const frame=r.signedHalf(s+58);if(frame>=0&&frame<=32)t=frame/32}
 if([63,91,102,107].includes(graphic)&&((action>=66&&action<=69)||(action>=112&&action<=123))){const frame=r.signedHalf(s+58);if(frame>=0&&frame<=16)t=frame/16}
 return {id,index,mapId:(r.byte(o+9)<<8)|r.byte(o+10),x,z,px,pz,facing:r.byte(o+24)&15,action,progress:t,graphic};
}
export function observeEmerald(r,digest){
 if(!r||digest!==EMERALD_SHA1||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb)return null;
 const callback=r.word(0x030022c4),destinationGroup=r.byte(0x020322e4),destinationNumber=r.byte(0x020322e5),base={frame:r.frame,callback,phase:'classic',destination:destinationGroup<34?destinationGroup|(destinationNumber<<8):-1};
 if(callback!==PLAY)return base;
 const save=r.word(0x03005d8c);if(save&3||!RAM(r,save,0x34))return base;
 const id=r.half(save+4),header=mapHeader(r,id),layout=r.word(MAP);
 const labAlternate=id===0x0401&&layout===0x08480dac;
 if(!header||!ROM(r,layout,24)||(!labAlternate&&(r.word(header)!==layout||r.word(MAP+4)!==r.word(header+4))))return base;
 const width=r.word(layout),height=r.word(layout+4),grid=(width+15)*(height+14);
 if(!width||!height||width>1024||height>1024||grid>10240||!RAM(r,0x02032318,grid*2))return base;
 const playerIndex=r.byte(0x02037594);
 if(playerIndex>=16)return base;
 const player=actor(r,save,playerIndex);
 if(!player||player.id!==255||player.px< -7||player.pz< -7||player.px>width+7||player.pz>height+7)return base;
 const tiles=new Uint16Array(width*height);
 for(let z=0;z<height;z++)for(let x=0;x<width;x++)tiles[z*width+x]=r.half(0x02032318+2*((z+7)*(width+15)+x+7));
 const actors=[];for(let i=0;i<16;i++){const a=actor(r,save,i);if(a&&a.id!==255)actors.push(a);}
 // Original regionProps template and hide-flag check for ordinary pickup objects.
 const props=[],events=r.word(MAP+4),count=r.byte(events);
 if(ROM(r,events,4)&&count<=64&&RAM(r,save,0x1390))for(let i=0;i<count;i++){
   const object=save+0xc70+24*i,graphic=r.byte(object+1),id=r.byte(object),flag=r.half(object+20);
   if(graphic!==59||!id||id>64||flag>=0x900||(flag&&(r.byte(save+0x1270+(flag>>>3))&(1<<(flag%8)))))continue;
   const x=r.signedHalf(object+4),z=r.signedHalf(object+6);if(x<0||x>=width||z<0||z>=height)continue;
   props.push({id,graphic,x,z});
 }
 return {...base,phase:'field',id,group:id&255,number:id>>>8,layout,width,height,tiles,player,actors,props,locked:!!r.byte(0x03000f2c),camera:[r.signedHalf(save),r.signedHalf(save+2)]};
}
