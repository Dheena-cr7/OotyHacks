const params=new URLSearchParams(location.search)
const geographic=params.get('region')==='ooty'
const metresPerPixel=40075016.686*Math.cos(11.4*Math.PI/180)/1048576
const spacing=100/metresPerPixel
const limit=(x,a,b)=>Math.max(a,Math.min(b,x))
const axis=(name,def)=>Math.round(limit(Number(params.get(name))||def,86,169))
const origin=[axis('x',143),axis('y',102)]
const pixel=(x,z)=>Math.round(origin[1]+(z-31.5)*spacing)*256+Math.round(origin[0]+(x-31.5)*spacing)
const pixelWorld=([a,b])=>[(a-.5-origin[0])/spacing+31.5,(b-.5-origin[1])/spacing+31.5]
const twinCover=[]
const validationPredictions=D.frames['CAL01-66'].p
if(geographic){
 const data=region.weather
 D.frames={}
 D.terrain=Array.from({length:4096},(_,i)=>{
  const j=pixel(i%64,i>>6),c=region.cover[j]
  twinCover.push(c)
  return [dem[j],[.44,.82,.51,.16,0,.02,.04][c],.23,c===4?0:1,0]
 })
 const h=limit(Math.round(Number(params.get('hour'))||0),0,144)
 D.weather=Array.from({length:24},(_,t)=>{
  const i=h+t,r=data.wind_direction_10m[i]*Math.PI/180,s=data.wind_speed_10m[i]
  return [[-Math.sin(r)*s,Math.cos(r)*s,data.temperature_2m[i],data.relative_humidity_2m[i],data.precipitation[i]]]
 })
 D.start=limit(Math.trunc(Number(params.get('cell')??2015))||0,0,4095)
 if(!D.terrain[D.start][3])D.start=D.terrain.findIndex(a=>a[3])
}
const environment={rotation:0,heat:0,humidity:0,wet:0,fuel:1,rain:0,delay:0}
