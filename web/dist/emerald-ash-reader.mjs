// Direct translation of Superdream AshField.c and AshField.h.
// Copyright 2026 Anshu Chimala and contributors; PolyForm Noncommercial 1.0.0.
// Read-only: the cartridge owns the footprint, ash count, sack and live warps.
export const ASH_MAP=0x1c00,ASH_COVERED=0x20a,ASH_GREEN=0x212;
export function readAshField(r,id){
 if(id!==ASH_MAP||!r||r.gameCode!=='BPEE'||r.crc32!==0x1f1c08fb||r.word(0x030022c4)!==0x08085e5d||r.word(0x080000ac)!==0x45455042||r.byte(0x080000bc)||r.word(0x02037318)!==0x083fa5c4||r.word(0x0203731c)!==0x08529e54)return null;
 const save=r.word(0x03005d8c),player=r.word(0x03005d90),ram=(p,n)=>!(p&3)&&p>=0x02000000&&p<=0x02040000-n&&r.valid(p,n);
 if(!ram(save,0x142e)||!ram(player,0xb0)||r.half(save+4)!==ASH_MAP||r.half(save+0x32)!==29)return null;
 const x=r.half(save),z=r.half(save+2);if(x>=100||z>=20)return null;
 const cell=(x,z)=>r.half(0x02032318+2*((z+7)*115+x+7)),green=Array(80).fill(0);
 let sites=0;for(let j=2;j<=14;j++)for(let i=19;i<=84;i++){if(r.half(0x083f9624+2*(j*100+i))!==(0x3000|ASH_COVERED))continue;sites++;const t=cell(i,j);if(t===(0x3000|ASH_GREEN))green[Math.floor(j/5)*20+Math.floor(i/5)]|=1<<(j%5*5+i%5);else if(t!==(0x3000|ASH_COVERED))return null}if(sites!==270)return null;
 const mask=r.half(player+0xac);let sack=false;for(let i=0;i<30;i++){const p=save+0x5d8+4*i;if(r.half(p)===270&&(r.half(p+2)^mask)===1){sack=true;break}}
 const s={tick:r.word(0x030022e0),count:r.half(save+0x139c+2*0x48),x,z,tile:cell(x,z)&1023,west:cell(41,12),east:cell(88,5),weather:r.byte(save+0x2e),sack,cave:0,dx:0,dz:0,shedding:false,green};
 const entrance=(top,bottom)=>!(bottom&0xc00)&&!!(top&0xc00)&&[0x0a7,0x261,0x34f].includes(bottom&1023)&&(top&1023)+8===(bottom&1023);
 const west=entrance(cell(41,11),s.west),east=entrance(cell(88,4),s.east);if(west!==east)s.cave=west?1:2;
 if(!r.byte(0x03000f2c)&&(r.byte(0x02037590)&31)===1)for(let i=0;i<16;i++){
   const o=0x02037350+36*i;if(!(r.byte(o)&1)||!(r.byte(o+2)&1)||r.byte(o+8)!==255)continue;
   const slot=r.byte(o+4),action=r.byte(o+28);if(slot>=64||r.byte(o+1)&32||!((action>=8&&action<=11)||(action>=53&&action<=56))||r.half(o+16)!==x+7||r.half(o+18)!==z+7)break;
   const sprite=0x02020630+68*slot;if((r.byte(sprite+62)&5)!==1||r.half(sprite+46)!==i)break;
   if(s.tile===ASH_GREEN)for(let p=0x02020630;p<0x02020630+64*68;p+=68)if(r.word(p+28)===0x08155461&&(r.byte(p+62)&5)===1&&r.half(p+46)===2&&r.half(p+48)===x+7&&r.half(p+50)===z+7&&r.half(p+52)===ASH_GREEN){s.shedding=true;break}
   const dx=x+7-r.half(o+20),dz=z+7-r.half(o+22);if(Math.abs(dx)+Math.abs(dz)===1){s.dx=dx;s.dz=dz}break
 }
 if(!(green[Math.floor(z/5)*20+Math.floor(x/5)]&(1<<(z%5*5+x%5))))s.shedding=false;return s
}
