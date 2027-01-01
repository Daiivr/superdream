const assert=require('node:assert/strict');
(async()=>{
 const {observeNavMain,navMainKey}=await import('../dist/emerald-nav.mjs'),{navLayout}=await import('../dist/emerald-nav-hud.mjs');
 const {MenuChoice}=await import('../dist/emerald-field-menus.mjs');
 const mem=new Map(),r={frame:1,valid:()=>true,byte:p=>mem.get(p)||0,half:p=>(mem.get(p)||0)|((mem.get(p+1)||0)<<8),word:p=>((mem.get(p)||0)|((mem.get(p+1)||0)<<8)|((mem.get(p+2)||0)<<16)|((mem.get(p+3)||0)<<24))>>>0};
 const set=(p,v,n=4)=>{for(let i=0;i<n;i++)mem.set(p+i,(v>>>(8*i))&255)},root=0x02000100,save=0x02004000,menu=0x02001000;
 set(0x030022c4,0x081c7401);set(0x080000ac,0x45455042);set(0x03005d8c,save);set(0x0203cf40,root);set(0x03005e00,0x081c742d);set(0x03005e04,1,1);set(0x03005e08,3,2);set(root,0x081c941d);set(root+20,menu);set(menu+12,0x081c943d);
 const setup=(type,ids,cursor=0)=>{set(menu,type,2);set(menu+2,cursor,2);set(menu+4,ids[cursor],2);for(let i=0;i<ids.length;i++){set(0x08620244+28*type+4*i,0x0862020c+4*ids[i]);set(0x086202d4+4*ids[i],0x08002000+32*ids[i])}};
 const read=()=>observeNavMain(r,(_,p,max)=>max===96&&p>=0x08002000&&p<0x08002100?'ROM help':null);
 setup(0,[0,1,4]);assert.equal(read(),null,'must have actual unlock flag');
 set(save+0x1270+(0x862>>>3),1<<(0x862&7),1);
 for(const [type,ids] of [[0,[0,1,4]],[1,[0,1,2,4]],[2,[0,1,2,3,4]]]){setup(type,ids);const page=read();assert.ok(page);assert.deepEqual(page.rows.map(x=>x.id),ids);assert.equal(navMainKey(page,{type:'row',index:ids.length-1}),128);assert.equal(navMainKey(page,{type:'row',index:0}),1);assert.equal(navMainKey(page,{type:'back'}),128);assert.equal(navMainKey({...page,forced:true},{type:'back'}),0);
 for(const [W,H] of [[900,480],[630,270],[370,600]]){const f=navLayout(page,W,H);assert.equal(f.buttons.length,ids.length);assert.ok(f.dial.w>0);for(const q of [f.dial,...f.buttons]){assert.ok(q.x>=0&&q.y>=0&&q.w>0&&q.h>0,JSON.stringify(q));assert.ok(q.x+q.w<=W+1&&q.y+q.h<=H+1)}}
 }
 setup(1,[0,1,2,4],1);let page=read();set(menu+4,2,2);assert.equal(read(),null,'live sprite ID must match cursor');set(menu+4,1,2);set(menu+12,0x081c97bd);assert.equal(read().ready,false);set(menu+12,0x081c943d);
 const chooser=new MenuChoice();chooser.request(page,{type:'row',index:3},0);assert.equal(chooser.step(page,1),128);assert.equal(chooser.step(page,2),0);assert.equal(chooser.step(page,3),0);assert.equal(chooser.step({...page,rows:page.rows.slice(0,3)},4),0);assert.equal(chooser.target,null);
 set(root,0x081cab25);assert.equal(read(),null,'unported directory must remain Classic');set(root,0);set(0x03005e08,1,2);assert.equal(read().mode,'power');assert.equal(navLayout(read(),900,480).dial.w,(480-8)*.58);
 console.log('PASS literal PokéNav power and three native main menu variants, unlock, cursor, layout and safe fallback');
})().catch(e=>{console.error(e);process.exit(1)});
