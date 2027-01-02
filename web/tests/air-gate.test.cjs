const assert=require('node:assert/strict');
(async()=>{
const {AIR_GATE_MAP,AIR_MOUNTS,WHEELS,readAirGates,validAirGates,airGateLean,atAirOpening,AirGateCamera,airGateJoints,airGateMesh,updateAirGateMesh,AIR_THROW,AIR_AXLE,airRodLength}=await import('../dist/emerald-air-gate.mjs');
const {readFieldScope,scopeTilt}=await import('../dist/emerald-field-scope.mjs');
const {supportedField}=await import('../dist/emerald-regions.mjs'),catalog=require('../dist/emerald-graphics-catalog.json');
const bytes=new Map(),r={crc32:0x1f1c08fb,byte:a=>bytes.get(a)||0,half:a=>r.byte(a)+256*r.byte(a+1),word:a=>(r.half(a)+65536*r.half(a+2))>>>0};
function put(a,v,n=4){for(let i=0;i<n;i++)bytes.set(a+i,(v>>>(8*i))&255)}
const save=0x02020000;put(0x080000ac,0x45455042);put(0x030022c4,0x08085e5d);put(0x03005d8c,save);put(save+4,AIR_GATE_MAP,2);put(save+0x32,100,2);put(0x02037318,0x0842ae44);put(0x0203731c,0x08530d80);for(let i=0;i<8;i++)put(save+0x139c+i,AIR_MOUNTS[i][3],1);
let q=readAirGates(r,AIR_GATE_MAP);assert.ok(atAirOpening(q));assert.equal(readAirGates(r,0x0400),null);put(0x0203731c,0);assert.equal(readAirGates(r,AIR_GATE_MAP),null);put(0x0203731c,0x08530d80);
const spr=0x02020630+68*13,st=0x03000b70+12*9;put(spr+28,0x080fbae5);put(spr+62,1,1);put(spr+16,0x08591f78);put(spr+1,1,1);put(spr+46,0,2);put(spr+2,9<<9,2);put(st,8,1);put(st+1,1,1);put(st+2,7,1);put(st+9,(7*4-64)&255,1);
q=readAirGates(r,AIR_GATE_MAP);assert.equal(q[0].remaining,7);assert.equal(q[0].orientation,1);assert.ok(airGateLean(q)>0);assert.equal(atAirOpening(q),false);
put(st+9,0,1);assert.equal(readAirGates(r,AIR_GATE_MAP)[0].remaining,0);put(st,5/*reverse slow src 1 */,1);put(save+0x139c,0,1);put(st+2,12,1);put(st+9,(-48)&255,1);assert.equal(readAirGates(r,AIR_GATE_MAP)[0].remaining,-12);put(save+0x139c,4,1);assert.equal(readAirGates(r,AIR_GATE_MAP),null);
assert.ok(!validAirGates([{orientation:0,remaining:0}]));
const field={phase:'field',id:AIR_GATE_MAP,width:20,height:25,player:{graphic:0}};assert.equal(supportedField(field,catalog),false);assert.ok(supportedField({...field,airGates:q},catalog));
for(let w=0;w<3;w++){const g=airGateMesh(w),n=WHEELS[w].filter(x=>x).length;assert.equal(airGateJoints(w,{orientation:0,remaining:0}).length,2+4*n);assert.ok(g.index.count>3000);const base=g.attributes.position.count;assert.ok(base>1000);
for(let i=0;i<4;i++)for(let j=-16;j<=16;j++){const r={orientation:i,remaining:j},joints=airGateJoints(w,r);for(const m of joints)assert.ok(m.elements.every(Number.isFinite));updateAirGateMesh(g,r);assert.ok(g.attributes.position.array.every(Number.isFinite));assert.equal(g.attributes.position.count,base);
for(let arm=0;arm<n;arm++){const span=WHEELS[w].filter(x=>x)[arm],ecc=joints[2+arm*4+1],rod=joints[2+arm*4+2],shoe=joints[2+arm*4+3],e=ecc.elements,a=rod.elements,b=shoe.elements;
const crankX=e[12]+AIR_THROW*e[0],crankZ=e[14]+AIR_THROW*e[2],reach=airRodLength(span);
assert.ok(Math.hypot(crankX-a[12],crankZ-a[14])<1e-6);assert.ok(Math.hypot(a[12]+reach*a[0]-b[12],a[14]+reach*a[2]-b[14])<1e-6);
}}
g.dispose()}
const cam=new AirGateCamera(),a=cam.shot([5.5,6.5],16/9);assert.ok(a.projection.elements.every(Number.isFinite));cam.gesture([1,-1],10);assert.equal(cam.zoom,1.4);assert.deepEqual(cam.pan,[-.19,.19]);cam.reset();assert.equal(cam.zoom,1);
put(0x03000e44,0x08099d95);put(0x03000e48,0x081f56dd);put(0x081f56da,0x28,1);put(0x081f56db,60,2);put(0x020375c8,30,2);
assert.deepEqual(readFieldScope(r,[{id:30,graphic:204}],true),{30:.5});assert.equal(readFieldScope(r,[{id:30,graphic:204,distant:true}],true),null);assert.equal(readFieldScope(r,[],true),null);assert.equal(readFieldScope(r,[{id:30,graphic:204}],false),null);assert.ok(scopeTilt(.5)>0);put(0x020375c8,61,2);assert.equal(readFieldScope(r,[{id:30,graphic:204}],true),null);
console.log('PASS 8 authentic air gate rotor guards, rigid procedural meshes, pinned crank/rod linkage, camera and visible Kecleon script delay');
})().catch(e=>{console.error(e);process.exitCode=1})
