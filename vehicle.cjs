const T=require('./three.min.js'),fs=require('fs')
const buffers=[],bufferViews=[],accessors=[],meshes=[]
let offset=0
function add(a){
 const index=accessors.length
 const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
 buffers.push(b);bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,target:34962});offset+=b.length
 const v=new T.BufferAttribute(a,3),bounds=new T.Box3().setFromBufferAttribute(v)
 accessors.push({bufferView:index,componentType:5126,count:a.length/3,type:'VEC3',min:bounds.min.toArray(),max:bounds.max.toArray()})
 return index
}
let p=[],n=[],c=[]
function piece(g,col,x,y,z){
 const v=g.index?g.toNonIndexed():g
 v.translate(x,y,z);p.push(...v.attributes.position.array);n.push(...v.attributes.normal.array)
 const rgb=new T.Color(col).toArray()
 for(let i=0;i<v.attributes.position.count;i++)c.push(...rgb)
}
function box(col,x,y,z,a,b,d){piece(new T.BoxGeometry(a,b,d),col,x,y,z)}
function finish(name){
 meshes.push({name,primitives:[{attributes:{POSITION:add(new Float32Array(p)),NORMAL:add(new Float32Array(n)),COLOR_0:add(new Float32Array(c))},material:0}]})
 p=[];n=[];c=[]
}
const red=0xf13b17,black=0x152327,silver=0xb9c4c3,white=0xfff8d7
box(black,0,.31,0,1.08,.25,2.32)
box(red,0,.64,-.36,1.06,.66,1.48)
box(red,0,.65,.77,1.12,.61,.82)
box(black,0,1.04,.78,1.09,.39,.81)
box(white,0,1.28,.77,1.14,.11,.89)
box(0x3dd6ff,0,1.39,.74,.78,.12,.19)
box(silver,0,.38,1.22,1.22,.14,.14)
box(silver,0,.41,-1.19,1.2,.12,.12)
for(let i=0;i<4;i++)box(black,0,.54+i*.078,1.19,.49,.039,.03)
for(const s of [-1,1]){
 box(white,s*.39,.68,1.2,.21,.14,.05)
 box(red,s*.51,1.06,.42,.082,.38,.06)
 box(black,s*.63,1,.97,.14,.16,.08)
 box(white,s*.551,.74,.72,.03,.086,.79)
 box(silver,s*.54,.69,-.35,.045,.46,1.2)
 for(let i=0;i<4;i++)box(black,s*.566,.52+i*.083,-.35,.015,.012,1.2)
 box(silver,s*.22,1.09,-.36,.048,.075,1.36)
}
for(let i=0;i<8;i++)box(white,0,1.1,-.97+i*.17,.44,.04,.045)
finish('Engine')
function wheel(col,r,h,x){piece(new T.CylinderGeometry(r,r,h,18).rotateZ(Math.PI/2),col,x,0,0)}
wheel(black,.29,.21,0)
for(const s of [-1,1]){
 wheel(silver,.16,.03,s*.115)
 wheel(black,.08,.04,s*.13)
 for(let j=0;j<5;j++)piece(new T.BoxGeometry(.04,.05,.12).translate(0,0,.1).rotateX(j*2*Math.PI/5),white,s*.141,0,0)
}
finish('Wheel')
const nodes=[{mesh:0,name:'Engine'}]
for(let side of [-1,1])for(let axle of [-1,1])nodes.push({name:'Wheel',mesh:1,translation:[side*.53,.29,axle*.74]})
const model={asset:{version:'2.0',generator:'Fireline procedural vehicle'},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,buffers:[{byteLength:offset,uri:'data:application/octet-stream;base64,'+Buffer.concat(buffers).toString('base64')}],bufferViews,accessors,materials:[{pbrMetallicRoughness:{metallicFactor:.16,roughnessFactor:.62}}]}
fs.writeFileSync('vehicle.gltf',JSON.stringify(model))
fs.writeFileSync('vehicle.js','const vehicleData='+JSON.stringify(model)+';')
