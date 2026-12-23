const fs=require('fs'),assert=require('assert/strict')
const {data,simulate}=new Function(fs.readFileSync('bundle.js','utf8')+'\n'+fs.readFileSync('engine.js','utf8')+'\nreturn {data:D,simulate}')()
let csv=['scenario,seed,strategy,affected_ha,extinction_min,treated_cells,travel_m']
const lines=fs.readFileSync('predictions.csv','utf8').trim().split(/\r?\n/).slice(1)
assert.equal(lines.length,40960)
const ids=new Set()
for(const row of lines){
 const [s,c,id,...p]=row.split(',')
 assert(s.startsWith('BLIND'))
 ids.add([s,c,id].join())
 assert.deepEqual(p.map(Number),data.frames[s+'-'+c].p[+id.slice(1)])
}
assert.equal(ids.size,40960)
for(const frame of Object.values(data.frames)){
 assert.equal(frame.signal.filter(v=>v>=0).length,frame.coverage)
 assert(frame.conflict.every(i=>frame.signal[i]>=0))
 for(const p of [frame.p,frame.outage]){
 assert.equal(p.length,4096)
 for(const [b,a,h,k] of p)assert(b>=0&&b<=a&&h>=0&&h<=k&&a+k<=1.000001)
}
}
for(const key of ['Core',...Object.keys(data.frames)]){
 for(const seed of key==='Core'?Array.from({length:20},(_,i)=>i+1):[7]){
 let first
 for(let mode=0;mode<3;mode++){
 const run=simulate({key,mode,seed})
 first??=run[0].fire
 assert.deepEqual(run[0].fire,first)
 for(let j=1;j<run.length;j++){
 let s=run[j],prev=run[j-1]
 assert(s.area>=prev.area)
 s.units.forEach((u,i)=>{
 let v=prev.units[i]
 assert.equal(u.decision?.treated.length??0,u.used-v.used)
 if(u.decision){
  assert(Number.isFinite(u.decision.merit))
  assert(u.decision.treated.every(j=>s.fire[j]===-2&&prev.fire[j]>0))
 }
 assert(u.travel-v.travel<=10*u.speed+.001&&u.used-v.used<=u.cap)
 if(v.wait)assert(u.used===v.used&&u.travel===v.travel)
 })
 }
 const s=run.at(-1)
 csv.push([key,seed,['unassisted','nearest','risk'][mode],s.area,s.active?'unresolved':10*s.t,s.used,Math.round(s.travel)].join(','))
 }
 }
}
fs.writeFileSync('benchmark.csv',csv.join('\n'))
console.log('Passed',csv.length-1,'runs')
