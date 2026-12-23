export const ranges:Record<string,[string,number,number,number]>={
 gust:['Wind speed multiplier',0,3,.1],rotation:['Wind rotation °',-180,180,5],heat:['Temperature change °C',-15,15,1],humidity:['Relative humidity change (points)',-50,50,1],rain:['Additional rain (mm/h)',0,20,.5],wet:['Fuel moisture change',-.3,.5,.01],fuel:['Fuel density multiplier',.1,2,.1],count:['Response units',1,6,1],delay:['Dispatch delay (min)',0,120,10]}
export function ensure(values:any){
 for(const [k,[label,min,max,step]] of Object.entries({...ranges,mode:['mode',0,2,1],seed:['seed',1,999999,1],start:['start',0,4095,1]} as typeof ranges)){
 const v=values[k]
 if(!Number.isFinite(v)||v<min||v>max||Math.abs((v-min)/step-Math.round((v-min)/step))>1e-6)throw Error('Invalid '+label)
 }
 return values
}
export function persistence(points:any[],day:string){
 const yesterday=new Date(Date.parse(day)-86400000).toISOString().slice(0,10)
 const cells=(d:string)=>new Set(points.filter(p=>p[0].startsWith(d)).map(p=>Math.floor(p[1])+','+Math.floor(p[2])))
 const forecast=cells(yesterday),seen=cells(day)
 const hit=[...forecast].filter(k=>seen.has(k)).length
 return {forecast,seen,hit,miss:seen.size-hit,falseAlarm:forecast.size-hit}
}
