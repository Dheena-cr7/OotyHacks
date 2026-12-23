let outage=false
function probabilities(){return outage&&layer>1?frame.outage:frame.p}
let view,spatial,split=false,twin,baseline=0,extra="",demo=null
function dimension(on){if(on!==spatial)revealScene();spatial=on&&!!view;if(split)single();draw()}
function lens(f){if(spatial)view.zoom(f);else zoom(f)}
const $=id=>document.getElementById(id),canvas=$('map'),ctx=canvas.getContext('2d'),names=['Unassisted','Nearest first','Risk priority'],cell=i=>'C'+String(i).padStart(4,'0'),pct=p=>Math.round(p*100)+'%',km=m=>(m/1000).toFixed(1),mins=t=>String(Math.floor(t/6)).padStart(2,'0')+':'+String(t%6*10).padStart(2,'0')
let opts={...environment,mode:2,seed:7,start:D.start,count:6,gust:1},runs,run,step=0,timer,layer=0,frame,scale=1,cx=32,cy=32,size,left,mapTop
view=createScene();spatial=!!view
const relief=document.createElement('canvas')
relief.width=relief.height=1024
const r=relief.getContext('2d'),pixels=r.createImageData(1024,1024)
function sample(x,y,k){
 x=Math.min(62.999,Math.max(0,x));y=Math.min(62.999,Math.max(0,y))
 const i=(y|0)*64+(x|0),a=x%1,b=y%1
 return (land[i][k]*(1-a)+land[i+1][k]*a)*(1-b)+(land[i+64][k]*(1-a)+land[i+65][k]*a)*b
}
for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){
 let x=i/16-.5,y=j/16-.5,h=sample(x,y,0),f=sample(x,y,1),a=sample(x+.4,y,0)-sample(x-.4,y,0),b=sample(x,y+.4,0)-sample(x,y-.4,0)
 let noise=random(3,1,i,j)*22+random(2,1,i>>2,j>>2)*14-18
 let l=Math.max(-35,Math.min(44,(a+b)*1.4))+noise+(h%40<2?22:0),e=(h-1500)/850
 pixels.data.set([69+74*e-60*f+l,103+60*e-44*f+l,77+32*e-34*f+l*.8,255],(j*1024+i)*4)
}
r.putImageData(pixels,0,0)
for(let k of Object.keys(D.frames))$('scenario').add(new Option(k.replace('-',' · Step '),k))
$('scenario').value=geographic?'Core':'BLIND02-30'
function setup(){
 outage=false;split=false;extra="";twin?.display(false);document.body.classList.remove("split");$("secondary").hidden=true;
 opts.key=$('scenario').value;frame=D.frames[opts.key]
 if(frame)opts.start=D.start
 runs=names.map((_,mode)=>simulate({...opts,mode}));run=runs[opts.mode]
 $('time').max=run.length-1
 $('sub').textContent=frame?'Blackout mission · Reconstructed at '+mins(+opts.key.split('-')[1])+' · Forecast replay':'Core mission · Single ignition at '+cell(opts.start)
 if(geographic)$('sub').textContent='Ooty · '+region.weather.time[limit(Math.round(Number(params.get('hour'))||0),0,144)]+' UTC · hypothetical ignition '+cell(opts.start)
 layer=0;scale=1;cx=cy=32;seek(0)
}
function seek(t,auto=false){
 if(t>0)outage=false;if(t>0&&layer>1){layer=0;extra=""}step=Math.min(run.length-1,t);$('time').value=step
 if(!auto||step===run.length-1){clearTimeout(timer);timer=null;$('play').innerHTML=step===run.length-1?'↻ Replay':'▶ &nbsp; Play'}
 window.dispatchEvent(new CustomEvent('fireline-step',{detail:step}));$('clock').textContent='+'+mins(step)
 let s=run[step],w=s.weather[land[opts.start][4]]
 $('statusText').textContent=!s.active?'EXTINGUISHED':timer?'RUNNING':step?'PAUSED':'READY'
 $('stats').innerHTML=[['Affected area',s.area+' ha'],['Active cells',s.active],['Cells treated',s.used],['Travel',km(s.travel)+' km']].map(([k,v],i)=>'<div><small>'+k+'</small><b style="color:'+(i===1?'#e64c18':'inherit')+'">'+v+'</b></div>').join('')
 const chart=run.map((state,i)=>[i*248/Math.max(1,run.length-1),34-31*state.area/Math.max(1,run.at(-1).area)])
 $('stats').insertAdjacentHTML('beforeend','<svg class="areaChart" viewBox="0 0 248 38" role="img" aria-label="Affected area over replay. Dashed line shows future simulation"><polyline points="'+chart.join(' ')+'" stroke="#516776" stroke-dasharray="4 3" fill="none"/><polyline points="'+chart.slice(0,step+1).join(' ')+'" stroke="#ff8553" stroke-width="2" fill="none"/><circle cx="'+chart[step][0]+'" cy="'+chart[step][1]+'" r="3" fill="#ff985b"/></svg>')
 $('policy').textContent=names[opts.mode]
 $('roster').innerHTML=s.units.map(u=>'<div class=unit><b>'+u.id+'</b><span>'+(u.wait?'Cooling · '+u.wait+' min':u.target<0?'Standby':Math.hypot(X(u.target)-u.x,Y(u.target)-u.y)<.01?'On site':'→ '+cell(u.target))+'</span><small>'+u.used+' treated</small></div>').join('')||'<p>No units dispatched.</p>'
 $('insight').innerHTML='<div class=row><h2>Local weather</h2><small>'+cell(opts.start)+'</small></div><p>Wind '+(Math.hypot(...w.slice(0,2))*opts.gust).toFixed(1)+' m/s <b style="display:inline-block;transform:rotate('+Math.atan2(w[1],w[0])+'rad)">→</b> &nbsp; · &nbsp; '+Math.round(w[2])+' °C &nbsp; · &nbsp; '+Math.round(w[3])+'% RH</p>'
 draw()
}
function toggle(){if(layer>1){layer=0;extra=""}
 if(timer)return seek(step)
 if(step===run.length-1)seek(0)
 function advance(){timer=setTimeout(()=>{seek(step+1,true);if(timer)advance()},1300/parseInt($('speed').value))}
 advance();$('play').textContent='Ⅱ Pause';seek(step,true)
}
function zoom(f){scale=f?Math.max(1,Math.min(5,scale*f)):1;if(scale===1)cx=cy=32;draw()}
let sceneMotion
function revealScene(){
 sceneMotion?.cancel()
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 sceneMotion=$('views').animate?.([{opacity:.72,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:230,easing:'cubic-bezier(.22,.8,.32,1)'})
}
function change(k){if(k!==layer||extra)revealScene();if(k<2)outage=false;if(split)single();extra="";layer=k;if(k>1)seek(0);else draw()}
function draw(){
 const accessible=document.body.classList.contains('accessible')
 const colors=['#ff5622','#855f4a','#26cfa4','#55baff']
 if(accessible){colors[0]='#ffae19';colors[2]='#289eee'}
 let use=spatial
 view?.display(use)
 canvas.hidden=!!use
 $('three').disabled=!view
 $('three').className=use?'on':''
 $('two').className=use?'':'on'
 if(use)view.sync(run[step],split?0:layer,extra)
 let W=use?1:canvas.clientWidth,H=use?1:canvas.clientHeight,d=devicePixelRatio
 canvas.width=W*d;canvas.height=H*d;ctx.scale(d,d)
 let s=run[step],c=ctx
 if(!use){size=Math.min(W,H)*scale/64;left=W/2-cx*size;mapTop=H/2-cy*size
 const px=i=>left+X(i)*size,py=i=>mapTop+Y(i)*size
 c.save();c.translate(left,mapTop);c.scale(size,size)
 for(let i=-Math.ceil(W/size/64);i<=Math.ceil(W/size/64);i++){
 c.save();c.translate(i*64+(i%2?64:0),0);if(i%2)c.scale(-1,1)
 c.drawImage(relief,0,0,64,64);if(i){c.fillStyle='#0d231ec4';c.fillRect(0,0,64,64)}c.restore()}
 c.restore()
 c.strokeStyle='#ffffff16';c.lineWidth=.65
 for(let i=0;i<=64;i++){c.beginPath();c.moveTo(left+i*size,mapTop);c.lineTo(left+i*size,mapTop+64*size);c.moveTo(left,mapTop+i*size);c.lineTo(left+64*size,mapTop+i*size);c.stroke()}
 c.strokeStyle='#ffffff90';c.setLineDash([5,5]);c.strokeRect(left,mapTop,size*64,size*64);c.setLineDash([])
 
 for(let i=0;i<4096;i++){
 let v=s.fire[i],p=layer>1?probabilities()[i][layer-2]:s.risk[i]
 if(extra.startsWith('feed')){
 const signal=frame.signal[i]
 c.fillStyle=signal<0||D.keep[i]>=Number(extra.slice(4))?'#101921':frame.conflict.includes(i)?'#e44fea':signal>.5?'#ff782e':'#20a7a1'
 }else if(extra==='truth')c.fillStyle=frame.truth[i]?'#ff6628':'#19353b'
 else if(extra==='uncertain')c.fillStyle='hsl(191,80%,'+(9+4*p*(1-p)*64)+'%)'
 else if(extra==='topo')c.fillStyle='hsl('+(174-(land[i][0]-1500)*.15)+',36%,'+(25+(land[i][0]-1500)*.05)+'%)'
 else if(layer){
 c.fillStyle=accessible?'hsl('+(215-172*p)+',88%,'+(16+p*60)+'%)':p<.05?'#11272577':'hsla('+(55-53*Math.min(1,p*1.7))+',100%,55%,'+Math.min(.95,.24+p*1.35)+')'
 }else if(!v)continue
 else c.fillStyle=v>0?colors[0]:v===-2?colors[2]:'#342623ce'
 c.fillRect(px(i),py(i),size+.2,size+.2)
 }
 if(!layer){
 c.shadowBlur=9;c.shadowColor='#ff5800';c.fillStyle='#ffce52'
 s.fire.forEach((v,i)=>{if(v>0)c.fillRect(px(i)+size*.22,py(i)+size*.22,size*.56,size*.56)})
 c.shadowBlur=0
 for(let u of s.units){
 let x=left+(u.x+.5)*size,y=mapTop+(u.y+.5)*size;if(x<0||y<0||x>W||y>H)continue;x=Math.max(16,Math.min(W-17,x))
 if(u.target>=0){c.strokeStyle='#96d9ff';c.setLineDash([4,4]);c.beginPath();c.moveTo(x,y);c.lineTo(px(u.target)+size/2,py(u.target)+size/2);c.stroke();c.setLineDash([])}
 c.fillStyle='#106ab6';c.strokeStyle='white';c.lineWidth=1.7;c.beginPath();c.roundRect(x-15,Math.min(H-26,Math.max(4,y-11)),31,22,6);c.fill();c.stroke()
 c.font='bold 12px Segoe UI';c.fillStyle='white';c.fillText(u.id,x-8,Math.min(H-11,Math.max(19,y+4)))
 }}
}
 const tabs=$('layers')
 if(tabs.childElementCount!==(frame?6:2)) tabs.innerHTML=(frame?['Fire','Risk','Active','Affected','+30m','+60m']:['Fire','Risk']).map((v,i)=>'<button class="'+(layer===i?'on':'')+'" onclick="change('+i+')">'+v+'</button>').join('')
 Array.from(tabs.children).forEach((button,i)=>{
  if(button.getAttribute('aria-pressed')!==String(layer===i)){
   button.classList.toggle('on',layer===i)
   button.setAttribute('aria-pressed',String(layer===i))
  }
 })
 $('legend').innerHTML=layer?(layer===1?'Next step · before response':'At cutoff · '+['Active','Affected','New in 30 min','New in 60 min'][layer-2])+' &nbsp; 0% <span style="width:70px;height:9px;background:linear-gradient(90deg,#385345,gold,red)"></span> 100%':['Burning','Burned','Treated','Unit'].map((v,i)=>'<span><i style="background:'+colors[i]+'"></i>'+v+'</span>').join('')
 if(window.updatePanel)updatePanel()
 if(accessible&&layer&&!extra){let ramp=$('legend').querySelector('span');if(ramp)ramp.style.background='linear-gradient(90deg,#051f4b,#20d9c1,#ffe384)'}
}
canvas.onmousemove=e=>{
 let x=(e.offsetX-left)/size,y=(e.offsetY-mapTop)/size,i=Math.floor(y)*64+Math.floor(x),tip=$('tip')
 if(x<0||y<0||x>=64||y>=64)return canvas.onmouseleave()
 if(e.buttons&&scale>1){cx=Math.max(0,Math.min(64,cx-e.movementX/size));cy=Math.max(0,Math.min(64,cy-e.movementY/size));draw();return canvas.onmouseleave()}
 tip.style.cssText='display:block;left:'+Math.max(0,Math.min(canvas.clientWidth-205,e.offsetX+12))+'px;top:'+Math.max(0,Math.min(canvas.clientHeight-135,e.offsetY+10))+'px'
 tip.innerHTML=cell(i)+' · '+Math.round(land[i][0])+' m<br>Fuel '+pct(land[i][1])+' · Moisture '+pct(land[i][2])+'<br>Next ignition '+pct(run[step].risk[i])+(frame?'<br>Cutoff active / affected<br>'+probabilities()[i].slice(0,2).map(pct).join(' / ')+' · +30 / 60 '+probabilities()[i].slice(2).map(pct).join(' / '):'')
}
canvas.onmouseleave=()=>$('tip').style.display='none'
window.onresize=draw
function show(title,html){if(demo&&!demo.paused)pauseDemo();seek(step);$('title').textContent=title;$('body').innerHTML=html;$('modal').showModal()}
function table(rows){return '<table>'+rows.map((r,i)=>'<tr>'+r.map(v=>i?'<td>'+v+'</td>':'<th>'+v+'</th>').join('')+'</tr>').join('')+'</table>'}
function download(url,name,filename=''){return '<a download="'+filename+'" href="'+url+'">'+name+' ↓</a>'}
function explainRisk(){
 const s=run[step],j=s.peak
 if(!s.exposure.length)return show('Next 10 minutes','<p>No exposed unburned neighbours at this step.</p>')
 const rows=[['Burning source','Wind toward target','Slope','Ignition chance']]
 for(const [i,,p] of s.exposure){
  const [u,v]=s.weather[land[i][4]],d=Math.hypot(X(j)-X(i),Y(j)-Y(i))
  const wind=opts.gust*(u*(X(j)-X(i))+v*(Y(j)-Y(i)))/d
  rows.push([cell(i),wind.toFixed(1)+' m/s',(Math.atan((land[j][0]-land[i][0])/(100*d))*180/Math.PI).toFixed(1)+'°',pct(p)])
 }
 show('Highest modelled risk · +10 min','<h2>'+cell(j)+' · '+pct(s.risk[j])+'</h2><p>Terrain fuel '+pct(land[j][1])+' · Base moisture '+pct(land[j][2])+' · Elevation '+Math.round(land[j][0])+' m</p>'+table(rows)+'<p>Positive wind blows toward the target. Positive slope means uphill spread. The model also uses temperature, humidity, distance and adjusted fuel and moisture.</p><p>Before suppression, the chance of ignition is one minus the product of all source failure probabilities. This assumes independent attempts. Simulation only.</p>')
}
function compare(){
 let end=runs.map(a=>a.at(-1)),max=Math.max(...end.map(s=>s.t),1),peak=Math.max(...end.map(s=>s.area),1),colors=['#74827f','#ed581d','#00876a']
 let rows=[['Strategy','Affected ha','Extinction min','Treated','Travel km'],...end.map((s,i)=>[names[i],s.area,s.active?'Unresolved':s.t*10,s.used,km(s.travel)])]
 let diff=end[1].area-end[2].area
 show('Strategy comparison','<p>'+opts.key+' · Seed '+opts.seed+' · Same weather, ignition state and random draws</p>'+table(rows)+'<h2>'+Math.abs(diff)+' ha '+(diff>=0?'less':'more')+' affected with risk priority vs nearest first</h2><p>Area includes previously affected cells. Extinction includes natural burnout.</p><br><svg viewBox="0 0 600 180" id=graph>'+runs.map((a,i)=>'<polyline fill="none" stroke="'+colors[i]+'" stroke-width="3" points="'+a.map(s=>(45+s.t/max*540)+','+(152-s.area/peak*134)).join(' ')+'"/>').join('')+'<g font-size="11"><text x="4" y="16">'+peak+'</text><text x="5" y="150">0 ha</text><text x="45" y="170">0 min</text><text x="530" y="170">'+max*10+' min</text></g></svg><p>'+names.map((n,i)=>'<i style="background:'+colors[i]+'"></i>'+n).join(' &nbsp; ')+'</p><br><div class=row>'+download('data:text/csv;charset=utf-8,'+encodeURIComponent(rows.map(r=>r.join(',')).join('\n')),'Results CSV','AgniVanam-results.csv')+'<button onclick="report()">Report ↓</button><button class=dark onclick="settings()">Change strategy</button></div>')
}
function blackout(){if(geographic){location.href='index.html?open=1&blackout=1';return}
 if(!frame){$('scenario').value=geographic?'Core':'BLIND02-30';setup()}
 let totals=[0,1,2,3].map(k=>frame.p.reduce((a,p)=>a+p[k],0).toFixed(1))
 show('The Blackout · '+opts.key,'<p>Only packets received by the selected cutoff contribute. Heat readings are weighted by quality and grouped by measurement age. Select a map to inspect probability by cell.</p>'+table([['Cutoff evidence','Count'],['Valid thermal packets',frame.packets],['Cell-time conflicts (>40 points)',frame.conflicts],['Cells sampled in last 5 steps',frame.coverage+' / 4096'],['Stations reporting in last 6 steps',frame.stations]])+table([['Prediction','Expected ha',''],...['Active fire','Already affected','New within 30 min','New within 60 min'].map((n,i)=>[n,totals[i],'<button onclick="modal.close();change('+(2+i)+')">Map →</button>'])])+'<p>Expected area sums probabilities. Replay uses thresholds and simulated suppression. Blind outcomes are unknown.</p><br>'+download('predictions.csv','Both blind scenarios · CSV'))
}
function models(){
 show('Model report','<p>Historical ignition uses logistic regression with scenarios 96–119 held out. Blackout uses four gradient-boosted classifiers trained on CAL01 steps 18–54 and evaluated at step 66.</p>'+table([['Target','ROC AUC ↑','Avg precision ↑','Brier ↓'],...Object.entries(D.metrics).map(([n,v])=>[n,...v])])+'<p>Higher average precision indicates better ranking of rare positives. Lower Brier indicates smaller probability errors. One held-out time cannot establish generalisation to new fires. Blind models refit on all CAL01 labels.</p><br><h2>Input audit</h2>'+table([['Source','Rows','Duplicates','Blank fields'],...Object.entries(D.audit).map(([n,v])=>[n.split('/').pop(),...v])])+download('README.md','Technical notes')+' '+download('benchmark.csv','105 runs'))
}
function settings(){
 show('Configure simulation','<form id=config><label>Dispatch strategy<select id=mode>'+names.map((n,i)=>'<option value="'+i+'" '+(opts.mode===i?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+[['count','Available units (first 1–6)',1,6],['seed','Random seed',1,999999],['gust','Wind speed multiplier',0,3],...(!frame?[['start','Ignition cell number',0,4095]]:[])].map(([k,n,a,b])=>'<label>'+n+'<input type=number required id="'+k+'" min="'+a+'" max="'+b+'" step="'+(k==='gust'?.1:1)+'" value="'+opts[k]+'"></label>').join('')+'<p>Nearest first sends units to the closest active cell. Risk priority weighs nearby spread, uncertainty and travel time. Changes restart all runs.</p><button class="orange wide">Apply and restart</button></form>')
 $('config').onsubmit=e=>{e.preventDefault();if(!frame&&!land[+$('start').value][3])return alert('This cell cannot ignite. Choose another cell.')
 for(let k of ['mode','count','seed','gust','start'])if($(k))opts[k]=+$(k).value
 $('modal').close();setup()}
}
setup()






