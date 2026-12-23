const panels=$('analysisPanel'),standard=$('standard')
let experiment,mcToken=0
const atStep=(a,t)=>a[Math.min(a.length-1,t)]
const fmt=u=>u.active?'Unresolved':u.t*10+' min'
const badge=(label,value)=>'<div><small>'+label+'</small><b>'+value+'</b></div>'
const action=(name,fn)=>'<button onclick="'+fn+'">'+name+'</button>'
function single(){
 revealScene()
 if(split){
  split=false;document.body.classList.remove('split')
  twin?.display(false);$('secondary').hidden=true
  run=runs[opts.mode];$('time').max=run.length-1
 }
 outage=false;extra='';layer=0;seek(step)
}
function parallel(mode=0){
 revealScene()
 if(!view){compare();return}
 if(!twin)twin=createScene($('secondary'),$('other'))
 if(!twin){compare();return}
 outage=false;baseline=mode;split=true;layer=0;extra='';spatial=true
 $('secondary').hidden=false;document.body.classList.add('split')
 twin.display(true)
 run=Array.from({length:Math.max(runs[mode].length,runs[2].length)},(_,i)=>atStep(runs[mode],i))
 $('time').max=run.length-1
 view.zoom(0);seek(0)
}
function inspect(kind){
 revealScene()
 if(split)single()
 if(!frame){$('scenario').value='BLIND02-30';setup()}
 if(kind==='truth'&&!frame.truth)return
 if(kind.startsWith('feed'))outage=kind==='feed0.25'
 extra=kind;layer=2;spatial=!!view;seek(0);view?.shot(2)
}
function evidence(){if(geographic){location.href='index.html?open=1&blackout=1';return}inspect('feed1')}
function panelButton(label,kind){return '<button class="'+(extra===kind&&(kind||layer===2)?'selected':'')+'" onclick="inspect(\''+kind+'\')">'+label+'</button>'}
function updatePanel(){
 $('shots').hidden=split||!spatial
 $('assets').hidden=!!layer||geographic
 $('cameraMode').options[2].disabled=!run[step].units.length
 $('cameraMode').options[3].disabled=!run[step].active
 
 const analysis=split||layer>1||extra==='topo'
 standard.hidden=!!analysis;panels.hidden=!analysis
 $('home').classList.toggle('on',!split);$('pair').classList.toggle('on',split)
 $('layers').hidden=split
 if(split){
  let a=run[step],b=atStep(runs[2],step)
  twin.sync(b)
  $('first').textContent=names[baseline]+'  ·  '+a.area+' ha'
  $('second').textContent='Risk priority  ·  '+b.area+' ha'
  let delta=a.area-b.area
  $('legend').textContent='Matched seed '+opts.seed+'   /   '+Math.abs(delta)+' ha '+(delta>=0?'less':'more')+' affected under risk priority · Drag left scene to orbit both'
  panels.innerHTML='<section><div class=eyebrow>PARALLEL UNIVERSE</div><h2>Same fire, two responses</h2><p>Clocks are synchronized. An extinguished fire stays at its final state.</p><div class=actionbar>'+action('Unassisted','parallel(0)')+action('Nearest first','parallel(1)')+'</div></section><section><h2>At +'+mins(step)+'</h2>'+table([['Metric',baseline?'Nearest':'None','Risk'],['Area (ha)',a.area,b.area],['Burning',a.active,b.active],['Treated',a.used,b.used],['Travel (km)',km(a.travel),km(b.travel)],['Extinction',a.active?'—':fmt(a),b.active?'—':fmt(b)]])+'<button class="wide orange" onclick="compare()">Final results ↗</button></section><section><button class=wide onclick="single()">Return to simulation</button></section>'
  return
 }
 if(extra==='topo'){$('legend').textContent='Elevation tint · synthetic terrain · metres';panels.innerHTML='<section><h2>Topographic view</h2><p>Terrain elevation with bands at 50 m intervals. Heights are exaggerated for visibility.</p><button class=wide onclick="single()">Return to fire</button></section>';return}
 if(!analysis)return
 let feed=extra.startsWith('feed'),truth=extra==='truth',unc=extra==='uncertain'
 let available=frame.signal.filter((v,i)=>v>=0&&D.keep[i]<+extra.slice(4)).length
 let total=probabilities().reduce((s,v)=>s+v[layer-2],0)
 let title=feed?'Sensor coverage':truth?'Known active cells':unc?'Model uncertainty':['Estimated active fire','Already affected','New within 30 min','New within 60 min'][layer-2]
 let text=feed?'Latest five steps. Hide 75% removes a deterministic sample of recent cells. Reconstruct uses the reduced inputs.':truth?'Labelled CAL01 active fire at this checkpoint.':unc?'Brighter cyan means closer to 50% active probability. This measures ambiguity, not forecast error.':'Expected hectares sum cell probabilities at the checkpoint, before simulated response.'
 if(feed)$('legend').innerHTML='<span style="color:#39d8ca">● Cooler</span><span style="color:#ff973f">● Heat > 50%</span><span style="color:#ed73ff">● Conflict</span> Dark = unobserved'
 if(truth||unc)$('legend').textContent=truth?'Orange · observed active fire in CAL01 labels':'Ambiguity · 4p(1−p) · dark 0 to cyan 1'
 if(outage&&!feed&&!truth){
  title+=' · outage'
  text='Reduced thermal input. Full-input estimate '+frame.p.reduce((s,v)=>s+v[layer-2],0).toFixed(1)+' ha. Replay uses the original packets.'
 }
 if(frame.truth&&!feed){
  const brier=probabilities().reduce((s,v,i)=>s+(v[0]-frame.truth[i])**2,0)/4096
  text+=' Active Brier error '+brier.toFixed(4)+(opts.key==='CAL01-66'?' · held out.':' · in sample.')
 }
 panels.innerHTML='<section><div class=eyebrow>'+opts.key+' / CHECKPOINT</div><h2>'+title+'</h2><div class=stats>'+badge(feed?'Visible cells':truth?'Burning':unc?'p 40–60%':'Expected area',feed?available:truth?frame.truth.reduce((a,b)=>a+b):unc?probabilities().filter(p=>Math.abs(p[0]-.5)<=.1).length:total.toFixed(1)+' ha')+badge('Recent conflicts',frame.conflict.filter(i=>D.keep[i]<(feed?+extra.slice(4):outage?.25:1)).length)+'</div><p>'+text+'</p></section><section><h2>Blackout reconstruction</h2><div class=actionbar>'+panelButton('Samples','feed1')+panelButton('Hide 75%','feed0.25')+panelButton('Reconstruct','')+panelButton('Uncertainty','uncertain')+(frame.truth?panelButton('CAL01 truth','truth'):action('CAL01 test','calibration()'))+action('Packet audit','blackout()')+'</div><p>'+frame.coverage+' of 4,096 cells sampled recently · '+frame.packets.toLocaleString()+' packets received.</p></section><section><h2>Future projection</h2><div class=actionbar>'+action('Now','change(2)')+action('+30 min','change(4)')+action('+60 min','change(5)')+'</div><button class=wide onclick="single();view?.shot(0)">Return to simulation</button></section>'
}
function calibration(){$('scenario').value='CAL01-66';setup();inspect('truth')}
function decisions(){
 let t=step||1,policy=split?2:opts.mode,s=atStep(runs[policy],t)
 let rows=s.units.map(u=>{
  const d=u.decision
  if(!d)return '<p>'+u.id+' · '+(u.wait?'Cooling down':'No dispatch')+'</p>'
  return '<section><div class=row><h2>'+u.id+' → '+cell(u.target)+'</h2><span class=tag>'+d.treated.length+' treated</span></div><p>'+Math.round(d.distance)+' m at assignment · '+d.eta.toFixed(1)+' min travel · '+(policy===1?'Nearest available target':'Priority '+d.merit.toFixed(3)+' · local spread score '+d.pressure.toFixed(3))+'</p><p>'+(d.treated.length?'Treated '+d.treated.map(cell).join(', '):'Moving towards target')+'</p></section>'
 }).join('')
 show('Dispatch log · +'+mins(t),'<p>'+names[policy]+' · '+(step?'Completed interval':'First interval preview')+'. '+(policy===2?'Each unit picks the highest remaining score. The numerator includes local and neighbouring ignition pressure. Travel time increases the denominator. '+(frame&&t<=6?'Weights include 60-minute spread and affected-state uncertainty.':''):'')+' Scores are rankings, not confidence percentages.</p>'+ (rows||'<p>No units assigned.</p>'))
}
function lab(){
 show('Intelligence centre','<div class=actionbar>'+action('Dispatch log','decisions()')+action('Monte Carlo','monte()')+action('Data quality','models()')+action('Strategy results','compare()')+action('Download report','report()')+'</div><br><h2>Model laboratory</h2><p>CAL01 step 66 · trained on steps 18–54 with identical features. Higher average precision (AP) and lower Brier error are better.</p>'+table([['Target','Model','AUC','AP','Brier'],...Object.keys(D.reference).flatMap((k,i)=>[[['Active','Affected','+30 min','+60 min'][i],'Logistic',...D.reference[k]],['','Boosted',...D.metrics[k]]])])+'<p>Blind labels are unavailable. The benchmark evaluates synthetic fire spread only.</p>')
}
function monte(){
 const token=++mcToken, options={...opts},rows=[]
 show('Monte Carlo · 20 paired seeds','<p>Nearest first and risk priority share each random seed. Weather, origin and resources stay fixed. This measures simulation variability only.</p><div id=mc></div>')
 const box=$('mc')
 function next(){
  if(!box.isConnected||!$('modal').open||token!==mcToken)return
  const seed=options.seed+rows.length
  let [a,b]=[1,2].map(mode=>simulate({...options,seed,mode}).at(-1))
  rows.push([seed,a.area,b.area,a.area-b.area,a.used,b.used,Math.round(a.travel),Math.round(b.travel)])
  box.innerHTML='<p>Seed pairs '+rows.length+' / 20</p><progress max=20 value='+rows.length+'></progress>'
  if(rows.length<20)return setTimeout(next,10)
  experiment={options,rows}
  const quant=(i,p)=>rows.map(r=>r[i]).sort((a,b)=>a-b)[Math.max(0,Math.ceil(p*20)-1)]
  const matrix=[['Affected ha','Mean','P10','Median','P90'],...[1,2,3].map(i=>[['Nearest','Risk','Nearest − risk'][i-1],(rows.reduce((a,r)=>a+r[i],0)/20).toFixed(1),quant(i,.1),quant(i,.5),quant(i,.9)])]
  box.innerHTML=table(matrix)+'<p>Risk priority reduced affected area in '+rows.filter(r=>r[3]>0).length+' of 20 paired runs. Percentiles are empirical, using nearest rank.</p><br>'+download('data:text/csv;charset=utf-8,'+encodeURIComponent(['seed,nearest_ha,risk_ha,difference_ha,nearest_treated,risk_treated,nearest_m,risk_m',...rows].join('\n')),'Seed results')+' '+action('Full report','report()')
 }
 setTimeout(next,20)
}
function report(){
 const endings=runs.map(a=>a.at(-1))
 const html='<!doctype html><meta charset=utf-8><title>AgniVanam evaluation</title><style>body{font:15px/1.6 system-ui;color:#152e38;margin:6%;max-width:900px}table{width:100%;border-collapse:collapse}td,th{text-align:left;border-bottom:1px solid #ccc;padding:7px}h1{border-top:6px solid coral}tr{break-inside:avoid}</style><h1>AgniVanam / Evaluation report</h1><p>'+(geographic?'Experimental Ooty terrain · hypothetical':'Synthetic simulation')+' · '+opts.key+' · seed '+opts.seed+' · '+opts.count+' available units · wind ×'+opts.gust+' · origin '+cell(opts.start)+'</p><p>Rotation '+(opts.rotation||0)+'° · temperature shift '+(opts.heat||0)+' °C · humidity shift '+(opts.humidity||0)+' points · moisture shift '+(opts.wet||0)+' · fuel ×'+(opts.fuel??1)+' · extra rain '+(opts.rain||0)+' mm/h · dispatch delay '+(opts.delay||0)+' min</p><h2>Matched interventions</h2>'+table([['Strategy','Affected ha','Extinction','Treated','Travel km'],...endings.map((s,i)=>[names[i],s.area,fmt(s),s.used,km(s.travel)])])+'<p>All interventions share initial states and seeded edge draws. Affected area includes every previously affected cell. Extinction includes natural burnout. Treatment count is a resource proxy.</p><h2>Validation</h2>'+table([['Target','Classifier','AUC','AP','Brier'],...Object.keys(D.metrics).flatMap(k=>D.reference[k]?[[k,'Boosted',...D.metrics[k]],[k,'Logistic',...D.reference[k]]]:[[k,'Logistic',...D.metrics[k]]])])+'<p>Historical ignition holds out scenarios 96–119. Reconstruction holds out CAL01 step 66. No blind truth or operational validation.</p><h2>Source audit</h2>'+table([['Source','Rows','Duplicates','Blanks'],...Object.entries(D.audit).map(([k,v])=>[k,...v])])+(experiment&&JSON.stringify(experiment.options)===JSON.stringify(opts)?'<h2>Paired Monte Carlo results</h2>'+table([['Seed','Nearest ha','Risk ha','Δ ha','N treated','R treated','N m','R m'],...experiment.rows]):'')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.download='AgniVanam-'+opts.key+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
const chapters=[
 [0,'Terrain','A 6.4 km square with 4,096 cells. Trees represent fuel. The helicopter is illustrative.'],
 [15,'Ignition','One ignition, no response. Each step advances the model ten minutes.'],
 [30,'Forecast','BLIND02 · new spread within 30 minutes, then 60 minutes. These are checkpoint probabilities.'],
 [45,'Dispatch','Six units coordinate using projected spread, travel time and recent uncertainty.'],
 [60,'Blackout','Watch the observed cells disappear in an illustrative sensor outage. Magenta indicates conflict.'],
 [80,'Reconstruction','Active fire is reconstructed with about 75% of recently sampled cells withheld. Cyan highlights ambiguous probabilities.'],
 [100,'Parallel universe','Nearest first on the left. Risk priority on the right. Both use identical weather and random draws.'],
 [115,'Results','']
]
function startDemo(){
 if(geographic){location.href='index.html?demo=1';return}
 if(demo)return
 if(!view){show('WebGL required','<p>The guided 3D tour needs WebGL. The 2D simulator and reports remain available.</p>');return}
 demo={prev:{...opts},clock:0,paused:false,last:-1,stamp:performance.now(),prevSpatial:spatial}
 $('director').hidden=false;document.body.classList.add('tour')
 $('hold').textContent='Pause'
 spatial=true
 opts={mode:0,seed:7,start:D.start,count:6,gust:1}
 $('scenario').value='Core';setup()
 demo.handle=setInterval(tickDemo,140);tickDemo()
}
function tickDemo(){
 if(!demo)return
 const now=performance.now()
 if(!demo.paused)demo.clock+=(now-demo.stamp)/1000
 demo.stamp=now
 if(demo.clock>=120){stopDemo(true);return}
 const t=demo.clock,k=chapters.findLastIndex(c=>c[0]<=t),dt=t-chapters[k][0]
 $('progress').value=t
 if(k!==demo.last){
  demo.last=k
  $('chapter').textContent='0'+(k+1)+' / 08   •   '+chapters[k][1]
  $('caption').textContent=chapters[k][2]
  const core=k<2,desired=core?'Core':'BLIND02-30'
  if(opts.key!==desired||split){opts.mode=core?0:2;$('scenario').value=desired;setup()}
  single();view.shot([3,5,2,0,2,2,0,0][k])
  if(k===5)outage=true; if(k===6||k===7)parallel(1)
  if(k===7){
   const a=runs[1].at(-1),b=runs[2].at(-1)
   $('caption').textContent=(a.area-b.area)+' fewer ha · '+(a.t-b.t)*10+' minutes earlier extinction · '+(b.used-a.used)+' additional cells treated · '+km(b.travel-a.travel)+' km extra travel.'
  }
 }
 const playTo=n=>{if(n!==step)seek(n)}
 if(k===1)playTo(Math.floor(dt*1.5))
 if(k===2){let n=dt<7?4:5;if(layer!==n)change(n)}
 if(k===3)playTo(Math.floor(dt*.9))
 if(k===4){const kind=dt<6?'feed1':dt<12?'feed0.5':'feed0.25';if(extra!==kind)inspect(kind)}
 if(k===5){let kind=dt<10?'':'uncertain';if(extra!==kind||layer!==2)inspect(kind)}
 if(k===6)playTo(Math.floor(dt/15*(run.length-1)))
 if(k===7)playTo(run.length-1)
}
function pauseDemo(){if(!demo)return;demo.paused=!demo.paused;demo.stamp=performance.now();$('hold').textContent=demo.paused?'Resume':'Pause'}
function cue(n){
 if(!demo)return
 if(demo.last+n>=chapters.length)return stopDemo(true)
 demo.clock=chapters[Math.max(0,demo.last+n)][0];demo.stamp=performance.now();demo.last=-1;tickDemo()
}
function stopDemo(end=false){
 if(!demo)return
 clearInterval(demo.handle);const prev=demo;demo=null
 $('director').hidden=true;document.body.classList.remove('tour')
 if(end){compare();return}
 opts=prev.prev;spatial=prev.prevSpatial;$('scenario').value=opts.key;setup();view.shot(0)
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&demo)stopDemo()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&demo&&!demo.paused)pauseDemo()})
new ResizeObserver(()=>{if(view&&spatial){view.display(true);if(split)twin.display(true)}}).observe($('primary'))
updatePanel()
