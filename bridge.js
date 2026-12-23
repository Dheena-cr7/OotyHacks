if(geographic){
 document.querySelector('main h1').textContent='Ooty digital twin'
 document.querySelector('main .eyebrow').textContent='NILGIRIS   /   EXPERIMENTAL MODEL'
 document.querySelector('footer span:last-child').textContent='© OpenStreetMap contributors · OpenFreeMap · Mapzen · Open-Meteo · Hypothetical fire'
 $('scenario').options[0].textContent='Ooty · 6.4 km'
 $('assets').hidden=true
}
function answerRequest(question){
 const q=question.toLowerCase().trim()
 const u=q.match(/(?:unit\s*|u)([1-6])\b/)
 const units=q.match(/\b([1-6])\s*(?:units?|trucks?|crews?)\b/)
 const mode=split?2:opts.mode
 if(units){
  const count=+units[1],m=mode||2,b=runs[m].at(-1),s=simulate({...opts,mode:m,count}).at(-1)
  return names[m]+' · '+opts.key+' · seed '+opts.seed+'. With '+count+' units the simulated run ends at '+s.area+' ha versus '+b.area+' ha with '+opts.count+'. '+(s.active?'It remains active at 24 hours.':'Extinction occurs after '+s.t*10+' minutes.')+' Travel totals '+km(s.travel)+' km. The current run is unchanged.'
 }
 if(u){
  const unit=atStep(runs[mode],step||1).units[+u[1]-1],d=unit?.decision
  if(!unit)return 'That unit is not in the active fleet.'
  if(!d)return unit.id+' had no dispatch in this interval. Cooldown remaining '+unit.wait+' min. Dispatch delay setting '+(opts.delay||0)+' min.'
  return (step?'At +'+mins(step):'First interval preview')+', '+unit.id+' selected '+cell(unit.target)+', '+Math.round(d.distance)+' m away. '+(mode===1?'It was the nearest available active cell.':'This was its highest-ranked available target. The score of '+d.merit.toFixed(3)+' accounts for nearby spread and '+d.eta.toFixed(1)+' minutes of travel.'+(d.forecast?' Forecast and uncertainty weights were active.':''))+' Treated '+d.treated.length+' cells.'
 }
 if(/wind|weather|rain/.test(q)){
  const [x,z,t,h,mm]=run[step].weather[land[opts.start][4]]
  return 'At '+cell(opts.start)+', simulated wind is '+(Math.hypot(x,z)*opts.gust).toFixed(1)+' m/s, temperature '+t.toFixed(1)+' °C, humidity '+h.toFixed(1)+'% and rainfall '+mm.toFixed(1)+' mm/h.'
 }
 if(/risk|predict|forecast|next/.test(q)){
  const s=run[step],i=s.risk.indexOf(Math.max(...s.risk))
  return s.risk[i]?'Highest next-step ignition probability before suppression is '+pct(s.risk[i])+' in '+cell(i)+'. This concerns one synthetic 10-minute interval.':'No exposed neighbours have a positive modelled risk in this step.'
 }
 if(/compar|sav|strategy|result/.test(q))return runs.map((r,i)=>names[i]+' · '+r.at(-1).area+' ha · '+fmt(r.at(-1))).join('\n')
 if(/status|burn|area|summary/.test(q))return 'At +'+mins(step)+', '+run[step].area+' hectares have been affected, '+run[step].active+' cells are burning and '+run[step].used+' cells have been treated.'
 return 'I can calculate results for 1–6 units, explain U1–U6, or report weather, next-step risk, strategy comparisons and current status. I cannot advise on real emergencies.'
}
function configuration(){
 return {version:4,domain:geographic?'Ooty':'benchmark',origin:geographic?origin:null,hour:geographic?params.get('hour'):null,settings:{...environment,...opts},reduced:outage}
}
function applySettings(values,reduced){
 if(!land[values.start]?.[3])throw Error('Choose a burnable ignition cell.')
 opts={...opts,...values}
 setup()
 if(reduced&&frame){outage=true;inspect('')}
}
window.fireline={validationPredictions,compare,configuration,applySettings,geographic,validation,archiveData,panorama,answerRequest,
 data:D,cover:twinCover,home:single,lab,report,compare,models,showDemo:startDemo,stop:()=>seek(step),play:toggle,
 scenario:()=>opts.key,forecast:()=>!!frame,
 setOutage:()=>inspect('feed0.25'), getSettings:()=>({...environment,...opts}),
 getProfile:()=>({area:run[step].area,active:run[step].active,t:step}),
 resetConfig:v=>{
  if(v.domain!==(geographic?'Ooty':'benchmark')||v.version!==4)throw Error('Load a version 4 configuration for this workspace.')
  if(geographic&&(String(v.origin)!==String(origin)||v.hour!==params.get('hour')))throw Error('Open the same Ooty window and hour first.')
  if(!Array.from($('scenario').options).some(o=>o.value===v.settings.key))throw Error('Unknown scenario.')
  if(!land[v.settings.start]?.[3])throw Error('Invalid start cell.')
  $('scenario').value=v.settings.key;applySettings(v.settings,!!v.reduced)
 }}
if(params.has('benchmark'))compare()
else if(params.has('blackout'))evidence()
if(params.has('demo'))startDemo()
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{})
