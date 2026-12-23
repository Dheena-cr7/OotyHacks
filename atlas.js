'use strict'
const T=THREE,by=id=>document.getElementById(id),surface=by('surface'),gl=by('gl')
const rad=Math.PI/180,meters=40075016.686*Math.cos(11.4*rad)/1048576
function coordinates(x,z){
 return [(2920+(x+.5)/256)*360/4096-180,Math.atan(Math.sinh(Math.PI*(1-2*(1917+(z+.5)/256)/4096)))/rad]
}
function project(lon,lat){
 return [((lon+180)*4096/360-2920)*256-.5,((1-Math.asinh(Math.tan(lat*rad))/Math.PI)*2048-1917)*256-.5]
}
const idx=(x,z)=>Math.min(255,Math.max(0,Math.round(z)))*256+Math.min(255,Math.max(0,Math.round(x)))
const slopes=dem.map((h,i)=>{
 let x=i%256,z=i>>8
 return Math.atan(Math.hypot((dem[idx(x+1,z)]-dem[idx(x-1,z)])/(x===0||x===255?1:2),(dem[idx(x,z+1)]-dem[idx(x,z-1)])/(z===0||z===255?1:2))/meters)/rad
})
let renderer
try{renderer=new T.WebGLRenderer({canvas:gl,antialias:true,alpha:true})}
catch{surface.textContent='WebGL is unavailable. Open this atlas with graphics acceleration enabled.';throw Error('WebGL unavailable')}
renderer.setPixelRatio(Math.min(1.65,devicePixelRatio))
const scene=new T.Scene(),cam=new T.OrthographicCamera(-200,200,150,-150,.1,2000)
const sun=new T.DirectionalLight(0xffefdf,2.15)
sun.position.set(-120,130,52)
scene.add(sun,new T.HemisphereLight(0xe6f4ff,0x737980,1.45))
const geo=new T.PlaneGeometry(255,255,255,255)
geo.rotateX(-Math.PI/2)
const ground=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}))
scene.add(ground)
const edges=[]
for(let k=0;k<256;k++)edges.push(k)
for(let k=1;k<256;k++)edges.push(256*k+255)
for(let k=254;k>=0;k--)edges.push(65280+k)
for(let k=254;k>=0;k--)edges.push(k*256)
const wall=new T.BufferGeometry(),tri=[]
wall.setAttribute('position',new T.BufferAttribute(new Float32Array(edges.length*6),3))
edges.forEach((_,j)=>{let a=2*j;tri.push(a,a+1,a+2,a+1,a+3,a+2)})
wall.setIndex(tri)
scene.add(new T.Mesh(wall,new T.MeshStandardMaterial({color:0x244345,flatShading:true,side:T.DoubleSide})))
let yaw=.33,pitch=.73,scale=1,selected=[158,80],drag,points=[],center=new T.Vector3()
const pin=new T.Mesh(new T.SphereGeometry(2.2,16,12),new T.MeshBasicMaterial({color:0xfffcdb}))
scene.add(pin)
let dots=new T.InstancedMesh(new T.CylinderGeometry(1,1,8,8),new T.MeshBasicMaterial({color:0xff5919}),10000)
dots.count=0;dots.frustumCulled=false;scene.add(dots)
function altitude(i){return (dem[i]-2220)*Number(by('lift').value)/meters}
function draw(){
 const w=surface.clientWidth,h=surface.clientHeight
 if(!w||!h)return
 let half=Math.max(140,188*h/w)/scale
 cam.top=half;cam.bottom=-half;cam.right=half*w/h;cam.left=-cam.right
 cam.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(600).add(center)
 cam.lookAt(center);cam.updateProjectionMatrix()
 by('north').style.transform='rotate('+Math.atan2(Math.sin(yaw),Math.cos(yaw)*Math.sin(pitch))+'rad)'
 renderer.render(scene,cam)
}
function reset(over){pitch=over?1.5707:.73;yaw=over?0:.33;scale=1;center.set(0,0,0);draw()}
function zoomBy(v){scale=Math.min(6,Math.max(.65,scale*v));draw()}
function paint(slope){
 const palette=(slope?[0x216c73,0x92baa0,0xf5c566,0xcd4a30]:[0x11424b,0x297765,0x7fa56e,0xc9be89,0xf8e6cc]).map(c=>new T.Color(c))
 const colors=new Float32Array(65536*3),c=new T.Color()
 dem.forEach((h,i)=>{
  let n=Math.max(0,Math.min(.99999,slope?slopes[i]/45:(h-1919)/643))*(palette.length-1),j=Math.floor(n)
  c.copy(palette[j]).lerp(palette[j+1],n-j)
  if(!slope&&h%50<3)c.multiplyScalar(.69)
  c.toArray(colors,i*3)
 })
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 by('key').innerHTML=(slope?'0°':'1,919 m')+'<span style="background:linear-gradient(90deg,'+palette.map(c=>'#'+c.getHexString()).join(',')+')"></span>'+(slope?'45°+':'2,562 m')
 by('slope').classList.toggle('on',slope);by('relief').classList.toggle('on',!slope)
 draw()
}
function select(x,z,focus=false){
 selected=[x,z]
 let i=idx(x,z),[lon,lat]=coordinates(x,z)
 pin.position.set(x-127.5,altitude(i)+2,z-127.5)
 if(focus){center.copy(pin.position);scale=2.4}
 by('coord').textContent=lat.toFixed(5)+'° N  ·  '+lon.toFixed(5)+'° E'
 by('facts').innerHTML='<div><small>Elevation</small><b>'+dem[i]+' m</b></div><div><small>Slope</small><b>'+slopes[i].toFixed(1)+'°</b></div>'
 draw()
}
function savePoint(){
 let i=idx(...selected)
 let f={type:'Feature',geometry:{type:'Point',coordinates:coordinates(...selected)},properties:{elevation_m:dem[i],slope_deg:+slopes[i].toFixed(2),source:'Mapzen Terrarium 12/2920/1917'}}
 writeJSON(f,'ooty-point.geojson')
}
function exportDetections(){
 writeJSON({type:'FeatureCollection',features:points.map(({x,z,stamp})=>({
 type:'Feature',geometry:{type:'Point',coordinates:coordinates(x,z)},
 properties:{acquired_utc:stamp,elevation_m:dem[idx(x,z)],classification:'Imported thermal anomaly'}
 }))},'ooty-detections.geojson')
}
function writeJSON(f,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(f)],{type:'application/geo+json'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function rebuild(){
 by('ratio').textContent=by('lift').value+'×'
 dem.forEach((h,i)=>geo.attributes.position.setY(i,altitude(i)))
 geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere()
 edges.forEach((i,k)=>{
  const x=i%256-127.5,z=(i>>8)-127.5
  wall.attributes.position.setXYZ(2*k,x,altitude(i),z)
  wall.attributes.position.setXYZ(2*k+1,x,-310*by('lift').value/meters-3,z)
 })
 wall.attributes.position.needsUpdate=true;wall.computeVertexNormals();wall.computeBoundingSphere()
 dots.count=points.length
 points.forEach(({x,z},i)=>dots.setMatrixAt(i,new T.Matrix4().makeTranslation(x-127.5,altitude(idx(x,z))+4,z-127.5)))
 dots.instanceMatrix.needsUpdate=true
 select(...selected)
}
function parseCSV(text){
 const lines=text.trim().split(/\r?\n/),split=row=>row.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s=>s.trim().replace(/^"|"$/g,''))
 if(lines[0].length>4096)throw Error('Invalid CSV header.')
 const fields=split(lines.shift().toLowerCase()),ids=['latitude','longitude','acq_date','acq_time'].map(k=>fields.indexOf(k))
 if(ids.includes(-1))throw Error('Required columns: latitude, longitude, acq_date, acq_time.')
 const seen=new Set(),list=[]
 let invalid=0,outside=0,duplicate=0
 for(const line of lines){
  if(line.length>4096){invalid++;continue}
  const row=split(line),[a,b,date,time]=ids.map(i=>row[i])
  if(!a||!b||!Number.isFinite(+a)||!Number.isFinite(+b)||Math.abs(+a)>90||Math.abs(+b)>180||!/^\d{4}-\d\d-\d\d$/.test(date)||isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||!/^\d{1,4}$/.test(time)||+time>2359||+time%100>59){invalid++;continue}
  const [x,z]=project(+b,+a)
  if(x<-.5||x>255.5||z<-.5||z>255.5){outside++;continue}
  const stamp=date+' '+time.padStart(4,'0').replace(/(..)(..)/,'$1:$2')+' UTC',key=[+a,+b,stamp].join()
  if(seen.has(key)){duplicate++;continue}
  seen.add(key);list.push({x,z,stamp})
  if(list.length>10000)throw Error('More than 10,000 local points. Narrow the date range.')
 }
 return {list:list.sort((a,b)=>b.stamp.localeCompare(a.stamp)),invalid,duplicate,outside}
}
by('pick').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
  if(file.size>5000000)throw Error('Choose a CSV smaller than 5 MB.')
  const {list,invalid,duplicate,outside}=parseCSV(await file.text())
  points=list;by('records').replaceChildren()
  by('notice').textContent=file.name+' · '+points.length+' local detections (orange). '+outside+' outside map, '+invalid+' invalid, '+duplicate+' duplicates. '+(points.length?'Select from the latest 30 below.':'')
  by('exportAll').hidden=!points.length
  for(const {x,z,stamp} of list.slice(0,30)){
   let button=document.createElement('button');button.textContent=stamp+' ↗';button.onclick=()=>select(x,z,true);by('records').append(button)
  }
  rebuild();reset(0)
 }catch(err){by('notice').textContent=err.message+' Previous map unchanged.'}
 e.target.value=''
}
by('lift').oninput=rebuild
gl.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.001))}
gl.onpointerdown=e=>{drag=[e.clientX,e.clientY,false];gl.setPointerCapture(e.pointerId)}
gl.onpointermove=e=>{
 if(!drag)return
 let dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 if(!drag[2]&&Math.hypot(dx,dy)<4)return
 drag=[e.clientX,e.clientY,true];yaw-=dx*.008;pitch=Math.max(.23,Math.min(1.5707,pitch+dy*.008));draw()
}
gl.onpointercancel=()=>drag=null
gl.onpointerup=e=>{
 if(drag&&!drag[2]){
  const ray=new T.Raycaster()
  ray.setFromCamera({x:2*e.offsetX/gl.clientWidth-1,y:1-2*e.offsetY/gl.clientHeight},cam)
  const hit=ray.intersectObject(ground)[0]
  if(hit)select(hit.point.x+127.5,hit.point.z+127.5,scale>1.2)
 }
 drag=null
}
new ResizeObserver(()=>{renderer.setSize(surface.clientWidth,surface.clientHeight,false);draw()}).observe(surface)
rebuild();paint(false)

function launchTwin(){
 const [x,z]=selected, cx=Math.round(Math.max(86,Math.min(169,x))),cy=Math.round(Math.max(86,Math.min(169,z)))
 const cell=(v,c)=>Math.min(63,Math.max(0,Math.round((v-c)*meters/100+31.5)))
 location.href='index.html?region=ooty&x='+cx+'&y='+cy+'&cell='+(64*cell(z,cy)+cell(x,cx))
}
