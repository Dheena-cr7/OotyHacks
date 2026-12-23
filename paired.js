const fs=require('fs')
const sources=['bundle','engine'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')
const {simulate}=new Function(sources+';return {simulate}')()
const rows=['scenario,seed,nearest_ha,risk_ha,ha_saved,nearest_min,risk_min,nearest_treated,risk_treated,nearest_travel_m,risk_travel_m']
let wins=0,total=0
for(let seed=7;seed<27;seed++){
 const [a,b]=[1,2].map(mode=>simulate({mode,seed,key:'BLIND02-30'}).at(-1))
 const saved=a.area-b.area
 if(saved>0)wins++
 total+=saved
 rows.push(['BLIND02-30',seed,a.area,b.area,saved,a.active?'unresolved':a.t*10,b.active?'unresolved':b.t*10,a.used,b.used,Math.round(a.travel),Math.round(b.travel)].join(','))
}
fs.writeFileSync('paired-results.csv',rows.join('\n'))
console.log('Risk priority reduced area in',wins,'of 20 pairs. Mean difference in hectares',total/20)
