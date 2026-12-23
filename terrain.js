function createScene(host=document.querySelector('.map'),el=$('world')){
 if(!window.THREE)return null
 const T=THREE
 let renderer
 try{renderer=new T.WebGLRenderer({canvas:el,antialias:true,alpha:true})}catch{return null}
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-50,50,30,-30,.1,400)
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 const light=new T.DirectionalLight(0xffedc8,2.25)
 light.position.set(-30,52,18)
 const ambient=new T.HemisphereLight(0xd7efff,0x9e8060,1.65);scene.add(light,ambient)
 const vec=(...args)=>new T.Vector3(...args),rng=(i,j)=>random(888,5,i,j)
 const height=(x,z)=>(sample(x,z,0)-(geographic?2220:1900))*.018
 const at=(x,z,dy=0)=>vec(x-31.5,height(x,z)+dy,z-31.5)
 const lit=color=>new T.MeshStandardMaterial({color,flatShading:true,roughness:1})
 const solid=color=>new T.MeshBasicMaterial({color})
 function mesh(g,m,parent=scene){let o=new T.Mesh(g,m);parent.add(o);return o}
 const box=new T.BoxGeometry()
 function block(parent,m,x,y,z,w,h,d){
  let o=mesh(box,m,parent);o.position.set(x,y,z);o.scale.set(w,h,d);return o
 }
 const geo=new T.PlaneGeometry(64,64,64,64)
 geo.rotateX(-Math.PI/2)
 let pos=geo.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,height(pos.getX(i)+31.5,pos.getZ(i)+31.5))
 geo.computeVertexNormals()
 const ground=mesh(geo,lit(0xffffff))
 const tint=document.createElement('canvas');tint.width=tint.height=512
 const brush=tint.getContext('2d'),texture=new T.CanvasTexture(tint)
 texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.NearestFilter
 ground.material.map=texture
 for(let side=0;side<4;side++){
  let points=[],idx=[]
  for(let i=0;i<=64;i++){
   let x=side<2?i-32:side===2?-32:32,z=side<2?side?-32:32:i-32
   points.push(x,height(x+31.5,z+31.5),z,x,-8.6,z)
   let a=i*2;if(i<64)idx.push(a,a+1,a+2,a+2,a+1,a+3)
  }
  let edge=new T.BufferGeometry()
  edge.setAttribute('position',new T.Float32BufferAttribute(points,3));edge.setIndex(idx);edge.computeVertexNormals()
  let m=lit(0x524a3a);m.side=T.DoubleSide;mesh(edge,m)
 }
 block(scene,lit(0x202f32),0,-9,0,64.1,.9,64.1)
 const grid=new T.GridHelper(220,110,0x354347,0x303c42)
 grid.position.y=-9.6;grid.material.transparent=true;grid.material.opacity=.47;scene.add(grid)
 const dummy=new T.Object3D(),color=new T.Color()
 function batch(g,m,n){
  let b=new T.InstancedMesh(g,m,n);b.count=0;b.frustumCulled=false;scene.add(b);return b
 }
 function add(b,p,w,h,d,c,tilt=0){
  dummy.position.copy(p);dummy.rotation.set(0,0,tilt);dummy.scale.set(w,h,d);dummy.updateMatrix()
  b.setMatrixAt(b.count,dummy.matrix);if(c!==null)b.setColorAt(b.count,color.set(c));b.count++
 }
 function upload(b){b.instanceMatrix.needsUpdate=true;if(b.instanceColor)b.instanceColor.needsUpdate=true}
 const tree=batch(new T.ConeGeometry(.5,1,6),lit(0xffffff),18000)
 const canopy=batch(new T.IcosahedronGeometry(.5,0),lit(0xffffff),9000)
 const trunks=batch(new T.CylinderGeometry(.055,.105,1,5),lit(0xffffff),12000)
 const rock=batch(new T.DodecahedronGeometry(.5),lit(0xffffff),4096)
 const sparks=batch(new T.OctahedronGeometry(.5),solid(0xffce64),8192)
 const beacon=batch(new T.CylinderGeometry(.05,.17,1,4),solid(0xffffff),4096)
 const tower=batch(new T.ConeGeometry(.34,.6,4),solid(0xffffff),4096)
 const glow=new T.PointLight(0xff6112,105,18,1.6)
 scene.add(glow)
 const aircraft=new T.Group(),rotor=new T.Group()
 scene.add(aircraft);aircraft.add(rotor)
 const orange=lit(0xff6823),metal=lit(0xb0c1c5),glass=lit(0x18374a)
 block(aircraft,orange,0,0,0,1.25,1.1,2.6)
 block(aircraft,glass,0,.12,1,1.29,.75,1.05)
 block(aircraft,metal,0,.1,-2.4,.31,.35,3)
 block(aircraft,orange,0,.5,-3.8,.15,1.2,.5)
 block(aircraft,metal,0,.78,0,.16,.6,.16)
 for(const side of [-1,1]){
  block(aircraft,metal,side*.63,-.8,0,.11,.12,3.2)
  block(aircraft,metal,side*.58,-.59,0,.11,.5,.15)
 }
 block(rotor,glass,0,1.06,0,7.4,.06,.19)
 block(rotor,glass,0,1.06,0,.19,.06,7.4)
 const flame=batch(new T.ConeGeometry(.5,1,6),solid(0xffffff),12288)

 const water=batch(new T.SphereGeometry(.5,5,4),solid(0x87efff),6*14*14)
 let sprays=[],prior,changing=false
 const haze=solid(0xa8a29b);haze.transparent=true;haze.opacity=.19;haze.depthWrite=false
 const smoke=batch(new T.IcosahedronGeometry(.5),haze,4096)
 const villages=new T.Group()
 scene.add(villages);villages.visible=false
 const roof=lit(0xaf4427),stone=lit(0xead8ae),windowLight=solid(0xffbd68)
 for(const [cx,cz] of [[10,16],[43,47],[49,12]])for(const [dx,dz] of [[0,0],[2,1],[-1,2]]){
  const cottage=new T.Group()
  cottage.position.copy(at(cx+dx,cz+dz,.1));villages.add(cottage)
  block(cottage,stone,0,.45,0,1.55,1.3,1.4)
  const cap=mesh(new T.ConeGeometry(1.4,.85,4),roof,cottage)
  cap.position.y=1.45;cap.rotation.y=Math.PI/4
  block(cottage,glass,0,.33,.73,.38,.8,.06)
  block(cottage,windowLight,.48,.56,.73,.3,.3,.05)
 }
 const arrows=[]
 for(let z=7;z<64;z+=16)for(let x=7;x<64;x+=16){
  const arrow=new T.ArrowHelper(vec(1,0,0),at(x,z,3.5),3,0x76edfa,.8,.55)
  villages.add(arrow);arrows.push([arrow,z*64+x])
 }
 let showScenery=false
 const effects=terrainAddons(T,scene,renderer,at,tree,flame,smoke,ground,light,rng)
 const calm=matchMedia('(prefers-reduced-motion: reduce)')
 let tourTimer
 const emberGeometry=new T.BufferGeometry(),emberPositions=new T.BufferAttribute(new Float32Array(384*3),3)
 emberGeometry.setAttribute('position',emberPositions)
 const windAsh=new T.Points(emberGeometry,new T.PointsMaterial({color:0xffb44d,size:.095,transparent:true,opacity:.82,blending:T.AdditiveBlending,depthWrite:false}))
 windAsh.frustumCulled=false
 scene.add(windAsh)
 function drift(t){
  windAsh.visible=!!hot.length&&!overlay&&!split&&!calm.matches
  if(!windAsh.visible)return
  const count=Math.min(384,hot.length*12)
  for(let k=0;k<count;k++){
   const i=hot[Math.floor(k*hot.length/count)],a=(t*.48+rng(k,7))%1
   const [u,v]=state.weather[land[i][4]],w=a*a*.16*opts.gust
   const p=at(X(i),Y(i),.6+a*3)
   emberPositions.setXYZ(k,p.x+u*w+.28*Math.sin(k+5*a),p.y,p.z+v*w+.28*Math.cos(k+4*a))
  }
  emberGeometry.setDrawRange(0,count);emberPositions.needsUpdate=true
 }
 const addTruck=fleetParts(T),column=plume(T,scene)
 const trucks=D.units.map(([id])=>{
  let obj=new T.Group();scene.add(obj)
  const tyres=[]
  addTruck(obj,tyres)
  const tag=document.createElement('span');tag.className='pin';tag.textContent=id;host.append(tag)
  const path=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0x69dfff,dashSize:.55,gapSize:.45}))
  scene.add(path);return {obj,tag,path,tyres}
 })
 let accessible=false,reduced=false,overlay=0,detail="",motion=0,transition,nightMode=false,shade=1;let yaw=.26,pitch=.57,magnify=1,focus=vec(0,-1,0),W,H,state,hot=[],last=0,began=0,from=[],dirty=true
 function resize(){
  W=host.clientWidth;H=host.clientHeight
  if(!W||!H)return; if(el.clientWidth!==W||el.width!==Math.floor(W*renderer.getPixelRatio())||el.height!==Math.floor(H*renderer.getPixelRatio()))renderer.setSize(W,H,false)
  const span=Math.max(59,85*H/W)/magnify
  camera.top=span/2;camera.bottom=-span/2;camera.left=-span*W/H/2;camera.right=-camera.left
  camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(140).add(focus)
  camera.lookAt(focus);camera.updateProjectionMatrix();camera.updateMatrixWorld();dirty=true
 }
 function zoom(f){clearTimeout(tourTimer);motion=0;transition=null;if(!f){yaw=.26;pitch=.57;magnify=1;focus.set(0,-1,0)}else magnify=Math.min(4,Math.max(.7,magnify*f));resize()}
 function sync(s,k=0,kind=""){
  if(!enabled)return
  if(W!==host.clientWidth||H!==host.clientHeight)resize()
  const contrast=document.body.classList.contains('accessible')
  if(s===state&&overlay===k&&detail===kind&&outage===reduced&&accessible===contrast)return
  accessible=contrast
  reduced=outage
  if(k!==overlay||kind!==detail){
   el.getAnimations?.().forEach(a=>a.cancel())
   el.animate?.([{opacity:.42},{opacity:1}],{duration:480})
  }
  overlay=k;detail=kind;beacon.count=tower.count=0
  for(const [arrow,i] of arrows){
   const [u,v]=s.weather[land[i][4]],d=Math.hypot(u,v)*opts.gust
   arrow.visible=d>.01
   if(arrow.visible){arrow.setDirection(vec(u,0,v).normalize());arrow.setLength(Math.min(5,1+d*.25),.8,.55)}
  }
  const conflicts=new Set(frame?.conflict)
  const cutoff=detail.startsWith('feed')?Number(detail.slice(4)):1
  changing=!!(timer||demo)&&state?.t===s.t-1
  prior=state
  from=changing?state.units:s.units;state=s;began=performance.now()
  sprays=[]
  if(changing)s.fire.forEach((v,i)=>{
   if(v!==-2||prior.fire[i]===-2)return
   const source=s.units.find(u=>u.decision?.treated.includes(i))
   if(source)sprays.push([source,i])
  })
  hot=[];tree.count=rock.count=canopy.count=trunks.count=0
  s.fire.forEach((v,i)=>{
   const x=X(i),z=Y(i),[h,f,m,ok]=land[i]
   if(overlay){
    let prob=overlay===1?s.risk[i]:probabilities()[i][overlay-2]
    let colour=prob<.015?'#17313d':'hsl('+(54-54*Math.min(1,prob*1.5))+',97%,'+(22+prob*37)+'%)'
    if(accessible)colour='hsl('+(215-172*prob)+',88%,'+(16+prob*60)+'%)'
    if(detail.startsWith('feed')){
     const signal=frame.signal[i],seen=signal>=0&&D.keep[i]<cutoff
     colour=!seen?'#101921':conflicts.has(i)?'#e44fea':signal>.5?'#ff782e':'#20a7a1'
     if(seen&&(conflicts.has(i)||i%9===0)){
      const c=conflicts.has(i)?0xff62f4:0x79f6ee
      add(beacon,at(x,z,.9),1,2,1,c);add(tower,at(x,z,2),1,1,1,c)
     }
    }else if(detail==='truth')colour=frame.truth[i]?'#ff6628':'#19353b'
    else if(detail==='uncertain')colour='hsl(191,80%,'+(9+4*prob*(1-prob)*64)+'%)'
    else if(detail==='topo')colour='hsl('+(174-(h-1500)*.15)+',36%,'+(25+(h-1500)*.05)+'%)'
    brush.fillStyle=colour;brush.fillRect(x*8,z*8,8,8)
    if(detail==='topo'&&h%50<7){brush.fillStyle='#c6eee5';brush.fillRect(x*8,z*8,8,1)}
    return
   }
   if(v>0)hot.push(i)
   brush.fillStyle=v>0?'#e74712':v===-2?(accessible?'#289eee':'#32bbac'):v?'#463731':geographic&&twinCover[i]===4?'#167bb2':geographic&&twinCover[i]===3?'#928777':!ok?'#8a8976':'hsl('+(69+f*33)+',29%,'+(51-18*f+4*rng(i,3))+'%)'
   brush.fillRect(x*8,z*8,8,8)
   if(v){
    if(v<0&&rng(i,39)<f)add(trunks,at(x,z,.32),1,.98,1,0x302823,.22)
    return
   }
   if(geographic&&[4,5].includes(twinCover[i]))return
   if(!ok){add(rock,at(x,z,.13),1,.8,.92,0x999689);return}
   for(let j=0;j<2;j++){
    if(rng(i,10+j)>f*1.14)continue
    let a=x+rng(i,20+j)-.5,b=z+rng(i,25+j)-.5,k=.55+f*.88+rng(i,30+j)*.56
    if(rng(i,61+j)<.26){
     add(trunks,at(a,b,k*.21),1,k*.87,1,0x543b27)
     add(canopy,at(a,b,k*.61),k*.83,k*.79,k*.75,rng(i,72)>.5?0x588438:0x779449)
     continue
    }
    add(tree,at(a,b,k*.29),k*.59,k*.88,k*.59,rng(i,j)>.5?0x164432:0x235439)
    add(tree,at(a,b,k*.63),k*.44,k*.78,k*.44,rng(i,j)>.5?0x347047:0x477843)
   }
  })
  upload(tower);upload(beacon);upload(tree);upload(trunks);upload(canopy);upload(rock);renderer.shadowMap.needsUpdate=true;texture.needsUpdate=true;dirty=true
 }
 function animate(now){
  requestAnimationFrame(animate)
  if(document.body.classList.contains("intro")||document.hidden||!enabled||!state||(!dirty&&now-last<32))return
  const dt=Math.min(100,now-last)
  last=now;dirty=false
  const t=now*.001,frac=Math.min(1,(now-began)*parseInt($('speed').value)/1240)
  if(transition){
   let a=Math.min(1,(now-transition.time)/850);a=a*a*(3-2*a)
   yaw=transition.y+(transition.to.y-transition.y)*a;pitch=transition.p+(transition.to.p-transition.p)*a;magnify=transition.m+(transition.to.m-transition.m)*a
   focus.lerpVectors(transition.f,transition.to.f,a);resize();if(a===1)transition=null
  }else if(motion){
   const u=state.units[0],i=hot[Math.floor(hot.length*.72)]
   if(!calm.matches&&(motion===3||motion===6))yaw+=dt*.0001
   if(motion===4&&u)focus.lerp(at(u.x,u.y,1),.08)
   if((motion===5||motion===6)&&i!==undefined)focus.lerp(at(X(i),Y(i),1),.06)
   resize()
  }
  if(split&&el.id==='world'&&twin)twin.match(yaw,pitch,magnify,focus,nightMode)
  villages.visible=showScenery&&!overlay&&!split
  aircraft.visible=!overlay&&!split&&motion===3
  if(aircraft.visible){aircraft.position.set(19*Math.cos(t*.32),10,19*Math.sin(t*.32));aircraft.rotation.y=-t*.32;rotor.rotation.y=t*25}
  shade+=(Number(!nightMode)-shade)*.07
  light.intensity=.33+1.92*shade;ambient.intensity=.48+shade*1.17
  glow.visible=hot.length>0
  if(glow.visible){const i=hot[hot.length>>1];glow.position.copy(at(X(i),Y(i),3));glow.intensity=110+25*Math.sin(t*9)}
  sparks.count=0
  flame.count=smoke.count=water.count=0
  if(frac>.5&&frac<1)for(const [u,i] of sprays){
   for(let j=0;j<14;j++){
    let a=(j/14+t*2)%1
    const q=at(u.x,u.y,1.3).lerp(at(X(i),Y(i),.2),a)
    q.y+=5*a*(1-a)
    add(water,q,.165,.165,.165,null)
   }
  }
  upload(water)
  for(let i of hot){
   let x=X(i),z=Y(i),h=1.3+rng(i,1)*1.5+.45*Math.sin(t*8+i),[u,v]=state.weather[land[i][4]]
   x+=(rng(i,100)-.5)*.52;z+=(rng(i,101)-.5)*.52;h*=.8+.48*rng(i,105)
   if(changing&&prior.fire[i]===0)h*=Math.min(1,.08+frac*1.35)
   add(flame,at(x,z,h*.38),1.36,h,1.36,accessible?0xffaa00:0xff4810,-.14)
   add(flame,at(x+.14,z+.18,h*.35),1,h*.83,1,0xff9c11,.13)
   add(flame,at(x,z+.38,h*.19),.78,h*.65,.78,0xffec78)
   const drift=(t*.69+rng(i,77))%1
   add(sparks,at(x+u*drift*.28*opts.gust,z+v*drift*.28*opts.gust,drift*4.8),.13,.27,.13,null)
   if(i%4===0){
    let a=(t*.23+rng(i,4))%1,d=1+3*a
    add(smoke,at(x+u*a*.6*opts.gust,z+v*a*.6*opts.gust,1.5+a*7),d,d,d,null)
   }
  }
  upload(sparks);upload(flame);upload(smoke)
  trucks.forEach(({obj,tag,path,tyres},j)=>{
   let u=overlay?null:state.units[j];obj.visible=!!u;path.visible=false;tag.hidden=true;if(!u)return
   let old=from[j]||u,travel=Math.min(1,frac*(u.used>old.used?2:1)),x=old.x+(u.x-old.x)*travel,z=old.y+(u.y-old.y)*travel
   for(const wheel of tyres)wheel.rotation.x=(old.travel+(u.travel-old.travel)*travel)/26.5
   obj.position.copy(at(x,z,.22))
   if(u.target>=0){
    let dx=X(u.target)-x,dz=Y(u.target)-z
    if(Math.hypot(dx,dz)>.01)obj.rotation.y=Math.atan2(dx,dz)
    if(Math.hypot(dx,dz)>1){
     path.visible=true
     const pts=Array.from({length:42},(_,k)=>at(x+dx*k/41,z+dz*k/41,1.25))
     if(!path.geometry.attributes.position)path.geometry.setFromPoints(pts)
     else{let p=path.geometry.attributes.position;pts.forEach((v,n)=>p.setXYZ(n,v.x,v.y,v.z));p.needsUpdate=true}
     path.frustumCulled=false;const g=path.geometry
     if(!g.attributes.lineDistance)path.computeLineDistances()
     else{
      const lengths=g.attributes.lineDistance
      let length=0
      for(let k=1;k<42;k++){length+=pts[k].distanceTo(pts[k-1]);lengths.setX(k,length)}
      lengths.needsUpdate=true
     }
    }
   }else obj.rotation.y=Math.atan2(32-x,32-z)
   const p=at(x,z,2).project(camera)
   tag.hidden=Math.abs(p.x)>.97||Math.abs(p.y)>.96;tag.style.left=(p.x+1)*W/2+'px';tag.style.top=(1-p.y)*H/2+'px'
  })
  column(t,camera,glow.visible&&!split?glow.position.clone().add(new T.Vector3(0,-2,0)):null,10)
  drift(t)
  effects(t,state.weather[0],overlay)
  renderer.render(scene,camera)
 }
 let drag,enabled=true
 el.onpointerdown=e=>{clearTimeout(tourTimer);motion=0;transition=null;el.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];$('tip').style.display='none'}
 el.onpointerup=el.onpointercancel=()=>drag=null
 el.onpointermove=e=>{
  if(!drag)return
  let dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY]
  if(e.shiftKey||e.buttons===2){
   focus.x-=(Math.cos(yaw)*dx+Math.sin(yaw)*dy)*camera.top*2/H
   focus.z-=(Math.cos(yaw)*dy-Math.sin(yaw)*dx)*camera.top*2/H
  }else{yaw-=dx*.008;pitch=Math.max(.25,Math.min(1.48,pitch+dy*.007))}
  resize()
 }
 el.oncontextmenu=e=>e.preventDefault()
 el.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001))} 
 requestAnimationFrame(animate)
 function shot(n){
  clearTimeout(tourTimer)
  if(n===8){
   const queue=[3,...(hot.length?[6]:[1]),state.units.length?4:1,2,0]
   function advance(){
    shot(queue.shift())
    if(queue.length)tourTimer=setTimeout(advance,5000)
   }
   advance()
   return
  }
  if(n===7){if(split)single();extra='topo';layer=1;draw();n=2}
  else if(detail==='topo'){extra='';layer=0;draw()}
  motion=n>=3?n:0
  const to={y:.26,p:.57,m:1,f:vec(0,-1,0)}
  if(n===2){to.y=0;to.p=1.56;to.m=.83}
  if(n===3){to.p=.46;to.m=1.12}
  if(n===4&&state.units.length){const u=state.units[0];to.f=at(u.x,u.y,1);to.m=3.6;to.p=.45}
  if([1,5,6].includes(n)&&hot.length){
   const i=hot[Math.floor(hot.length*.72)]
   to.f=at(X(i),Y(i),1);to.y=.7;to.m=2.65;to.p=n===6?.26:.41
  }
  if(calm.matches){transition=null;match(to.y,to.p,to.m,to.f,nightMode);return}
  transition={time:performance.now(),y:yaw,p:pitch,m:magnify,f:focus.clone(),to}
 }
 function match(y,p,m,f,d){yaw=y;pitch=p;magnify=m;focus.copy(f);nightMode=d;resize()}
 return {sync,zoom,shot,match,scenery(button){
  showScenery=!showScenery;button.classList.toggle('selected',showScenery)
  document.querySelector('.hint').textContent=showScenery?'Illustrative cabins · cyan arrows show local wind':'Drag to orbit · Scroll to zoom · Shift + drag to pan'
 },night(){nightMode=!nightMode},display(on){enabled=on;el.hidden=!on;host.classList.toggle('dimensional',on);if(on)resize()}}
}



