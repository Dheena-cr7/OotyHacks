function terrainAddons(T,scene,renderer,at,tree,flame,smoke,ground,light,rng){
 const group=new T.Group()
 scene.add(group)
 const clock={value:0},water={value:0},wind={value:0}
 function sway(material,code){
  material.onBeforeCompile=shader=>{
   shader.uniforms.uTime=clock;shader.uniforms.uWind=wind
   shader.vertexShader='uniform float uTime; uniform float uWind;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+code)
  }
  material.customProgramCacheKey=()=>code
 }
 sway(tree.material,'transformed.x+=sin(uTime*1.7+instanceMatrix[3].x*.58+instanceMatrix[3].z)*.006*uWind*max(0.,position.y+.35);')
 sway(flame.material,'float phase=uTime*6.+instanceMatrix[3].x*7.+instanceMatrix[3].z; transformed.x+=(sin(phase+position.y*5.)*.18+.009*uWind)*pow(max(0.,position.y+.5),2.); transformed.z+=cos(phase)*.11*(position.y+.5);')
 smoke.material.onBeforeCompile=shader=>{
  shader.uniforms.uTime=clock
  shader.fragmentShader='uniform float uTime;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.a*=.62+.27*sin(gl_FragCoord.x*.13+uTime)*cos(gl_FragCoord.y*.09-uTime);')
 }
 ground.receiveShadow=true;tree.castShadow=true;light.castShadow=true
 Object.assign(light.shadow.camera,{left:-50,right:50,top:50,bottom:-50,near:.5,far:150})
 light.shadow.camera.updateProjectionMatrix()
 light.shadow.mapSize.set(1024,1024);light.shadow.normalBias=.055
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 const dropGeo=new T.BufferGeometry(),coords=[]
 for(let i=0;i<1300;i++)coords.push(70*rng(i,480)-35,25*rng(i,481),70*rng(i,482)-35)
 dropGeo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 const drops=new T.Points(dropGeo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{uTime:clock},
  vertexShader:'uniform float uTime;void main(){vec3 p=position;p.y=mod(p.y-uTime*13.,25.)-6.;p.x+=p.y*.15;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=4.;}',
  fragmentShader:'void main(){if(abs(gl_PointCoord.x-.5)>.18)discard;gl_FragColor=vec4(.7,.85,1.,.45);}'
 }))
 scene.add(drops)
 if(geographic){
  const road=new T.LineBasicMaterial({color:0xe1cda3,transparent:true,opacity:.88}),line=[]
  for(const path of region.roads){
   const pts=path.map(pixelWorld)
   for(let i=1;i<pts.length;i++){
    let [a,b]=pts[i-1],[c,d]=pts[i],n=Math.ceil(Math.hypot(a-c,b-d)*3)
    for(let j=0;j<n;j++){
     const seg=[j/n,(j+1)/n].map(k=>[a+(c-a)*k,b+(d-b)*k])
     if(seg.every(p=>p.every(v=>v>=-.5&&v<63.5)))line.push(...seg.map(([x,z])=>at(x,z,.12)))
    }
   }
  }
  group.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(line),road))
  const house=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:0xe2dbca}),4096)
  house.count=0
  const dummy=new T.Object3D()
  twinCover.forEach((c,i)=>{
   if(c!==5)return
   dummy.position.copy(at(X(i),Y(i),.24));dummy.scale.set(.82,.65,.76)
   dummy.updateMatrix();house.setMatrixAt(house.count++,dummy.matrix)
  })
  group.add(house)
 }
 return (time,weather,overlay)=>{
  clock.value=time;wind.value=Math.min(20,Math.hypot(weather[0],weather[1])*opts.gust)
  group.visible=!overlay
  drops.visible=!overlay&&weather[4]>0;dropGeo.setDrawRange(0,Math.min(1300,Math.ceil(weather[4]*120)))
 }
}
function panorama(el){
 if(!window.THREE)return ()=>{}
 const T=THREE
 let renderer
 try{renderer=new T.WebGLRenderer({canvas:el,alpha:true,antialias:true})}catch{return ()=>{}}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.45))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(47,1,.1,600)
 scene.fog=new T.FogExp2(0xc49b7a,.009)
 const geo=new T.PlaneGeometry(270,270,220,220);geo.rotateX(-Math.PI/2)
 const pos=geo.attributes.position,colors=[],c=new T.Color()
 const height=(x,z)=>(dem[limit(Math.floor(z*.94+128),0,255)*256+limit(Math.floor(x*.94+128),0,255)]-2200)*.071
 for(let i=0;i<pos.count;i++){
  let h=height(pos.getX(i),pos.getZ(i));pos.setY(i,h)
  c.setHSL(.39,.3,.14+h*.002+random(i,1,3,4)*.04);colors.push(c.r,c.g,c.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true})))
 const sun=new T.DirectionalLight(0xffbd82,3.8);sun.position.set(40,18,-65)
 scene.add(sun,new T.HemisphereLight(0xb3cbd0,0x302b25,1.32))
 const forest=new T.InstancedMesh(new T.ConeGeometry(1,1,6),new T.MeshStandardMaterial({flatShading:true}),19000),dummy=new T.Object3D()
 for(let i=0;i<forest.count;i++){
  let x=random(i,7,3,6)*200-100,z=random(i,7,4,6)*180-100,k=.7+random(i,6,5,6)*2.8
  dummy.position.set(x,height(x,z)+k*.23,z);dummy.scale.set(.24*k,k,.24*k);dummy.updateMatrix()
  forest.setMatrixAt(i,dummy.matrix);forest.setColorAt(i,c.setHSL(.36,.35,.065+random(i,6,7,6)*.12))
 }
 scene.add(forest)
 const scenePlume=plume(T,scene),originPoint=new T.Vector3(9,height(9,-9)+1,-9)
 const front=new T.Group(),fireLight=new T.PointLight(0xff6524,650,30,1.5)
 fireLight.position.copy(originPoint);fireLight.position.y+=3
 scene.add(front,fireLight)
 for(let i=0;i<150;i++){
  let x=9+random(i,77,3,2)*17-8,z=-9+Math.sin(x*.36)*3+random(i,4,31,2)*3
  const torch=new T.Mesh(new T.ConeGeometry(.57,1,6),new T.MeshBasicMaterial({color:i%3?0xff6124:0xffb53a,fog:false}))
  torch.position.set(x,height(x,z)+1,z);front.add(torch)
 }
 let frame,px=0,py=0
 const move=e=>{px=e.clientX/innerWidth-.5;py=e.clientY/innerHeight-.5}
 window.addEventListener('pointermove',move)
 const resize=()=>{const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 window.addEventListener('resize',resize);resize()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let last=0
 function fly(now){
  frame=requestAnimationFrame(fly)
  if(now-last<42)return
  last=now
  const t=reduced?0:now*.0001
  camera.position.set(8+9*Math.sin(t)+px*4,27+py*2,74+Math.sin(t)*4)
  camera.lookAt(-20,7,0);front.children.forEach((o,i)=>{o.scale.y=2.9+Math.sin(i+t*60)*1.7;o.rotation.z=.23+.14*Math.cos(i+t*38)})
  scenePlume(reduced?0:now/1000,camera,originPoint,29);renderer.render(scene,camera)
 }
 fly(100)
 return ()=>{cancelAnimationFrame(frame);window.removeEventListener('pointermove',move);window.removeEventListener('resize',resize);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.dispose();renderer.forceContextLoss()}
}
function fleetParts(T){
 const raw=Uint8Array.from(atob(vehicleData.buffers[0].uri.split(',')[1]),s=>s.charCodeAt(0))
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.16})
 const parts=vehicleData.meshes.map(m=>{
  const geo=new T.BufferGeometry()
  for(const [k,index] of Object.entries(m.primitives[0].attributes)){
   const a=vehicleData.accessors[index],v=vehicleData.bufferViews[a.bufferView]
   geo.setAttribute(({COLOR_0:'color',POSITION:'position',NORMAL:'normal'})[k],new T.BufferAttribute(new Float32Array(raw.buffer,v.byteOffset,a.count*3),3))
  }
  return geo
 })
 return (obj,tyres)=>vehicleData.nodes.forEach(node=>{
  const o=new T.Mesh(parts[node.mesh],material);obj.add(o)
  if(node.translation)o.position.fromArray(node.translation)
  if(node.name==='Wheel')tyres.push(o)
 })
}
function plume(T,scene){
 const material=new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{clock:{value:0}},
 vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`
 varying vec2 v;uniform float clock;
 float hash(vec3 p){return fract(sin(dot(p,vec3(17.7,47.3,101.1)))*21713.9);}
 float noise(vec3 p){
 vec3 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 vec3 x=vec3(1,0,0),y=x.yxz,z=x.yzx;
 return mix(mix(mix(hash(i),hash(i+x),f.x),mix(hash(i+y),hash(i+x+y),f.x),f.y),mix(mix(hash(i+z),hash(i+x+z),f.x),mix(hash(i+y+z),hash(i+x+y+z),f.x),f.y),f.z);
 }
 void main(){
 vec2 p=vec2(v.x-.34-v.y*.26,v.y);float fog=0.;
 for(int i=0;i<9;i++){
 float z=float(i)/9.-.5;
 vec3 q=vec3(p.x,p.y-clock*.085,z);
 float n=noise(q*6.)*.7+noise(q*15.)*.3;
 float density=smoothstep(.35,.71,n)*(1.-smoothstep(.02,.09+.35*p.y,length(vec2(p.x,z))));
 fog+=density*.24*(1.-fog);
 }
 float a=fog*(1.-smoothstep(.55,1.,v.y));
 float flame=(1.-smoothstep(.01,.1,abs(p.x)))*(1.-smoothstep(0.,.19,v.y));
 gl_FragColor=vec4(mix(vec3(.28,.235,.22),vec3(1.,.43,.08),flame),max(a,flame));
 }`
 })
 const bill=new T.Mesh(new T.PlaneGeometry(1,1),material)
 scene.add(bill)
 return (t,cam,pos,size)=>{
  bill.visible=!!pos
  if(!pos)return
  material.uniforms.clock.value=t
  bill.quaternion.copy(cam.quaternion);bill.scale.set(size*.76,size,1)
  bill.position.copy(pos);bill.translateY(size*.5);bill.translateX(.12*size)
 }
}
