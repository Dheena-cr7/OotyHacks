const land=D.terrain, X=i=>i%64,Y=i=>i>>6,dist=(i,j)=>Math.hypot(X(i)-X(j),Y(i)-Y(j))
const neighbors=land.map((_,i)=>[-65,-64,-63,-1,1,63,64,65].map(d=>d+i).filter(j=>land[j]?.[3]&&dist(i,j)<2))
function random(seed,t,i,j){
 let h=Math.imul(seed,73856093)^Math.imul(t,19349663)^Math.imul(i,83492791)^Math.imul(j,1597334677)
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b)
 return ((h^(h>>>16))>>>0)/4294967296
}
function simulate({key='Core',seed=7,start=D.start,count=6,mode=2,gust=1,rotation=0,heat=0,humidity=0,wet=0,fuel=1,rain=0,delay:lag=0}={}){
 const frame=D.frames[key],prob=frame?.p
 let fire=new Int8Array(4096),units=D.units.slice(0,mode?count:0).map(([id,c,speed,cap,delay])=>({id,x:X(+c.slice(1)),y:Y(+c.slice(1)),speed,cap,delay,wait:0,travel:0,used:0,target:-1}))
 if(frame)prob.forEach(([b,a],i)=>fire[i]=b>=.35?4:a>=.5?-1:0)
 else fire[start]=5
 const history=[]
 const theta=rotation*Math.PI/180,cs=Math.cos(theta),sn=Math.sin(theta)
 let soaked=0
 for(let t=0;t<=144;t++){
  let active=[],area=0,risk=new Float32Array(4096),edges=[]
  const raw=frame?.w||D.weather[Math.floor(t/6)%24]
  const weather=raw.map(([u,v,temp,rh,mm=0])=>[u*cs-v*sn,u*sn+v*cs,temp+heat,Math.min(100,Math.max(0,rh+humidity)),mm+rain])
  soaked=Math.min(.65,soaked*.98+weather[0][4]*.006)
  for(let i=0;i<4096;i++){
   if(fire[i])area++
   if(fire[i]<=0)continue
   active.push(i)
   const [u,v,T,H]=weather[land[i][4]]
   for(const j of neighbors[i]){
    if(fire[j])continue
    let [z,f,m]=land[j],d=dist(i,j),slope=Math.atan((z-land[i][0])/(100*d))*180/Math.PI
    f=Math.min(1,f*fuel);m=Math.min(1,Math.max(0,m+wet+soaked))
    let wind=gust*(u*(X(j)-X(i))+v*(Y(j)-Y(i)))/d
    let [a,b,c,e,g,h]=D.coef
    let p=1/(1+Math.exp(-(a*f+b*m+c*slope+e*wind+g*d*100+h+.025*(T-22)-.009*(H-45))))
    risk[j]+=p*(1-risk[j])
    edges.push([i,j,p])
   }
  }
  const peak=risk.reduce((best,p,i)=>p>risk[best]?i:best,0)
  const exposure=edges.filter(edge=>edge[1]===peak).sort((a,b)=>b[2]-a[2])
  history.push({peak,exposure,fire:fire.slice(),risk,area,active:active.length,units:units.map(u=>({...u})),weather,t,travel:units.reduce((a,u)=>a+u.travel,0),used:units.reduce((a,u)=>a+u.used,0)})
  if(!active.length||t===144)break
  const score=new Float32Array(4096)
  for(let [i,j,p] of edges)score[i]+=p*(1+(prob&&t<6?prob[j][3]+prob[j][1]*(1-prob[j][1]):0))
  const reserved=new Set()
  for(const u of units){
   u.target=-1;u.decision=null
   if(t*10<lag)continue
   if(u.wait>0){u.wait=Math.max(0,u.wait-10);continue}
   const distance=i=>Math.hypot(u.x-X(i),u.y-Y(i))
   let best=-Infinity
   for(let i of active){
    if(fire[i]<=0||reserved.has(i))continue
    const d=distance(i)
    const merit=mode===1?-d:(.15+score[i]+neighbors[i].reduce((a,j)=>a+(fire[j]>0?.25+score[j]:0),0))/(1+d*10/u.speed)
    if(merit>best){best=merit;u.target=i}
   }
   if(u.target<0)continue
   const i=u.target,d=distance(i),step=Math.min(d,u.speed/10)
   u.decision={merit:best,distance:d*100,pressure:score[i],eta:d*100/u.speed,forecast:!!prob&&t<6,treated:[]}
   reserved.add(i)
   if(d){u.x+=(X(i)-u.x)*step/d;u.y+=(Y(i)-u.y)*step/d;u.travel+=100*step}
   if(step<d)continue
   let cluster=active.filter(j=>fire[j]>0&&dist(i,j)<=2).sort((j,k)=>mode===1?dist(i,j)-dist(i,k):score[k]-score[j])
   for(let j of cluster.slice(0,u.cap)){fire[j]=-2;u.used++;u.decision.treated.push(j)}
   u.wait=Math.ceil(u.delay/10)*10-10
  }
  const next=fire.slice()
  for(let i of active)if(fire[i]>0)next[i]=fire[i]===1?-1:fire[i]-1
  for(let [i,j,p] of edges)if(fire[i]>0&&random(seed,t,i,j)<p)next[j]=3+Math.round(3*land[j][1])
  fire=next
 }
 return history
}

