import React,{useState as state,useEffect as effect,useRef as ref} from 'react'
import {createRoot} from 'react-dom/client'
import {ranges,ensure,persistence} from './math'
import engine from './engine.js?raw'
const api=(window as any).fireline
const $=(s:string)=>document.querySelector(s) as HTMLElement
const url=new URLSearchParams(location.search)
function save(data:unknown,name:string){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function Intro({launch}:any){
 const canvas=ref<HTMLCanvasElement>(null)
 effect(()=>api.panorama(canvas.current),[])
 return <div className="welcome">
 <canvas ref={canvas}/><div className="veil"/>
 <div className="brandline"><strong><img src="icon.svg" width="32" height="36" alt=""/> AgniVanam</strong><button onClick={()=>launch('pro')}>Skip introduction ↗</button></div>
 <div className="hero"><div className="kicker">NILGIRIS, INDIA &nbsp; / &nbsp; WILDFIRE INTELLIGENCE</div>
 <h1>Predict the fire.<br/><em>Protect the future.</em></h1>
 <p>Explore the hills of Ooty. Watch a simulated wildfire unfold. Compare what happens when response teams change course.</p>
 <div className="buttons"><button className="hot" onClick={()=>launch('pro')}>Launch workspace &nbsp; ↗</button><button onClick={()=>launch('demo')}>▷ &nbsp; Jury demo</button><button onClick={()=>launch('public')}>Public explorer</button></div>
 </div>
 <div className="heroFoot">{[['4,096','Grid cells'],['06','Simulated units'],['40,960','Blind predictions']].map(([n,t])=><div key={n}><b>{n}</b><small>{t}</small></div>)}<small>Ooty elevation · simulated fire<br/>Research prototype · no live alerts</small></div></div>
}
function WhatIf({close}:any){
 const [v,set]=state(api.getSettings),[reduced,reduce]=state(api.configuration().reduced),[note,msg]=state(''),[result,update]=state<any>(null)
 effect(()=>{
  const code='onmessage=({data:{D,v}})=>{'+engine+';postMessage([1,2].map(mode=>{const s=simulate({...v,mode}).at(-1);return [s.area,s.active?null:s.t*10,s.used,Math.round(s.travel)]}))}'
  const path=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
  let worker:Worker|undefined
  update(null)
  const t=setTimeout(()=>{worker=new Worker(path);worker.onmessage=e=>update(e.data);worker.postMessage({D:{...api.data,frames:{[v.key]:api.data.frames[v.key]}},v})},220)
  return ()=>{clearTimeout(t);worker?.terminate();URL.revokeObjectURL(path)}
 },[v])
 async function load(f?:File){
  if(!f)return
  try{if(f.size>20000)throw Error('File too large');const obj=JSON.parse(await f.text());ensure(obj.settings);api.resetConfig(obj);close()}catch(e:any){msg(e.message)}
 }
 return <><p>Changes are relative to the original weather and fuels. Previews rerun both strategies with seed {v.seed}.</p><div className="formgrid">{Object.entries(ranges).map(([k,[title,min,max,step]])=><label key={k}>{title}<output>{v[k]}</output><input type="range" min={min} max={max} step={step} value={v[k]} onChange={e=>set({...v,[k]:+e.target.value})}/></label>)}
 {api.forecast()&&<label>Recent sensor input<select value={reduced?'low':'all'} onChange={e=>reduce(e.target.value==='low')}><option value="all">All available</option><option value="low">About 25% retained</option></select></label>}</div>
 <p>Sensor selection affects checkpoint reconstruction only. Simulation starts from the original reconstruction.</p>
 <table><thead><tr>{['Preview','Affected','Extinction','Treated','Travel'].map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{['Nearest first','Risk priority'].map((name,i)=><tr key={name}><td>{name}</td>{result?<><td>{result[i][0]} ha</td><td>{result[i][1]===null?'Open':result[i][1]+' min'}</td><td>{result[i][2]}</td><td>{result[i][3]} m</td></>:<td colSpan={4}>Calculating…</td>}</tr>)}</tbody></table>
 <div className="buttons"><button className="hot" onClick={()=>{api.applySettings(ensure(v),reduced);close()}}>Apply & restart</button>
 <button onClick={()=>save({...api.configuration(),settings:v,reduced},'scenario.json')}>Save JSON</button><label className="file">Restore JSON<input hidden type="file" accept=".json" onChange={e=>load(e.target.files?.[0])}/></label>
 <button onClick={()=>{set({...v,rotation:0,heat:0,humidity:0,rain:0,wet:0,fuel:1,count:6,delay:0,gust:1});reduce(false)}}>Defaults</button></div><p role="alert">{note}</p></>
}
function Copilot(){
 const [messages,add]=state<string[][]>([]),[text,set]=state('')
 function ask(q:string){if(q.trim()){add([...messages,[q,api.answerRequest(q)]]);set('')}}
 return <><p>Offline, rule-based assistant for this simulation. It uses current model values and reruns comparisons locally.</p>
 <div className="buttons">{['Why U3?','What if we have 3 units?','Compare strategies','Next risk','Weather','Status'].map(q=><button key={q} onClick={()=>ask(q)}>{q}</button>)}</div>
 <div aria-live="polite">{messages.slice(-4).map(([q,a],i)=><div className="answer" key={i}><b>{q}</b><p>{a}</p></div>)}</div>
 <form className="buttons" onSubmit={e=>{e.preventDefault();ask(text)}}><input value={text} onChange={e=>set(e.target.value)} placeholder="Ask about a unit, weather or results" aria-label="Simulation question"/><button className="hot">Ask →</button></form></>
}
function Chart({data,name,diag}:any){
 return <div><h3>{name}</h3><svg viewBox="0 0 300 166" role="img" aria-label={name}>
 {[0,.25,.5,.75,1].map(v=><g key={v}><path d={'M28 '+(140-v*125)+'H284'} stroke="#344653"/><text x="0" y={143-v*125}>{v}</text><text x={25+v*255} y="160">{v}</text></g>)}
 {diag&&<path d="M28 140L283 15" stroke="#a0abba" strokeDasharray="4 3"/>}
 <polyline points={data.map(([x,y]:number[])=>[28+255*x,140-125*y].join(',')).join(' ')} fill="none" stroke="#49dacf" strokeWidth="2"/>
 {diag&&data.map(([x,y,n]:number[],i:number)=><circle key={i} cx={28+255*x} cy={140-125*y} r="3" fill="#ff9e62"><title>{n} cells</title></circle>)}</svg></div>
}
function Science(){
 const [target,pick]=state('burning_now'),v=api.validation[target],j=Object.keys(api.validation).indexOf(target)
 const canvas=ref<HTMLCanvasElement>(null)
 effect(()=>{
 const c=canvas.current!.getContext('2d')!
 api.validationPredictions.forEach((row:number[],i:number)=>{
 let err=row[j]-v.labels[i]
 c.fillStyle=err>0?'rgba(255,128,64,'+Math.abs(err)+')':'rgba(49,210,255,'+Math.abs(err)+')'
 c.clearRect(i%64,i>>6,1,1);c.fillRect(i%64,i>>6,1,1)
 })
 },[target])
 return <><div className="buttons">{Object.keys(api.validation).map((k,i)=><button key={k} className={target===k?'hot':''} onClick={()=>pick(k)}>{['Active','Affected','New +30 min','New +60 min'][i]}</button>)}</div>
 {api.geographic&&<p>These results measure performance on the Wind Shift benchmark. Accuracy on Ooty terrain remains unverified.</p>}
 <p>Holdout CAL01 step 66 · 4,096 cells. Earlier steps train the models. This is one simulated trajectory.</p>
 <table><thead><tr><th>Classifier</th><th>ROC AUC ↑</th><th>Avg precision ↑</th><th>Brier ↓</th></tr></thead><tbody>{[['Gradient boosting',api.data.metrics[target]],['Logistic regression',api.data.reference[target]],['XGBoost',v.xgb]].map(([n,r])=><tr key={n}><td>{n}</td>{r.map((a:number,i:number)=><td key={i}>{a}</td>)}</tr>)}</tbody></table>
 <div className="charts"><Chart name="Observed vs predicted probability" data={v.cal} diag/><Chart name="Precision vs recall" data={v.curve}/></div>
 <div className="charts"><div><h3>Spatial error</h3><canvas width="64" height="64" ref={canvas}/><p>Blue underprediction · orange overprediction. Intensity shows absolute error.</p></div>
 <div><h3>Classification at 0.5</h3><div className="quad">{v.confusion.map((n:number,i:number)=><div key={i}>{['True negative','False positive','False negative','True positive'][i]}<b>{n}</b></div>)}</div>
 <h3>Permutation importance</h3>
 {Object.entries(v.importance).map(([k,a]:any)=><p key={k}>{k}<output>{a.toFixed(4)}</output><meter value={Math.max(0,a)} max={Math.max(.000001,...Object.values(v.importance) as number[])}/></p>)}</div></div>
 <p>Importance is the increase in Brier error after shuffling each feature group once before probability constraints. Negative values are possible. The deployed boosted model applies physical probability bounds. Other classifiers are raw baselines.</p>
 <h3>Data lineage</h3><p>Wind Shift CSVs → deduplication and unit conversion → arrival-time cutoff → spatial features → model fit → four bounded probabilities → independent simulations.</p>
 <div className="buttons"><button onClick={()=>save(api.validation,'validation.json')}>Validation JSON</button><a download href="predictions.csv">Blind CSV</a><a download href="benchmark.csv">105 runs</a><button onClick={api.report}>Evaluation report</button></div></>
}
function Replay(){
 const {points,land,weather}=api.archiveData
 const [hour,set]=state(191),[running,play]=state(false),canvas=ref<HTMLCanvasElement>(null)
 const day=weather.time[hour].slice(0,10),time=weather.time[hour].slice(0,13)
 const visible=points.filter((r:any)=>r[0].slice(0,13)<=time)
 const past=persistence(visible,day)
 effect(()=>{if(!running)return;const id=setInterval(()=>set(t=>{if(t>=191){play(false);return 191}return t+1}),180);return()=>clearInterval(id)},[running])
 effect(()=>{
 const c=canvas.current!.getContext('2d')!,x=(a:number)=>(a-53)*16,y=(a:number)=>(42-a)*16
 c.fillStyle='#081b28';c.fillRect(0,0,960,800)
 c.fillStyle='#274753';c.strokeStyle='#527283'
 land.forEach((ring:number[][])=>{c.beginPath();ring.forEach(([a,b],i)=>i?c.lineTo(x(a),y(b)):c.moveTo(x(a),y(b)));c.closePath();c.fill();c.stroke()})
 c.font='14px Segoe UI';c.fillStyle='#b2c2c9'
 for(let i=60;i<=110;i+=10)c.fillText(i+'°E',x(i),780)
 for(let i=0;i<=40;i+=10)c.fillText(i+'°N',8,y(i))
 c.strokeStyle='#64ebff'
 for(const k of past.forecast){let [a,b]=k.split(',').map(Number);c.strokeRect(x(a),y(b+1),16,16)}
 for(const [stamp,a,b] of visible){c.fillStyle=stamp.startsWith(day)?'#ff8a46':'#b4a08960';c.beginPath();c.arc(x(a),y(b),3,0,7);c.fill()}
 c.fillStyle='white';c.fillText('× Reference weather',x(84.1),y(25.15))
 },[hour])
 return <><p>NASA FIRMS MODIS · South Asia · 15–22 December 2026 UTC. Thermal anomalies may have non-fire causes. The last day is incomplete.</p>
 <div className="replay"><canvas ref={canvas} width="960" height="800"/><div><h3>{time.replace('T',' ')}:00 UTC</h3><p>{visible.length} cumulative detections<br/>Orange today · grey earlier</p><h3>Persistence baseline</h3>
 <p>Cyan outlines are yesterday’s 1° cells. Predicting the same cells today gives {past.hit} hits, {past.miss} missed and {past.falseAlarm} unmatched predictions so far.</p>
 <h3>Reference weather</h3><p>25.15° N, 84.1° E<br/>{weather.temperature_2m[hour]??'—'} °C · {weather.relative_humidity_2m[hour]??'—'}% RH<br/>{weather.wind_speed_10m[hour]??'—'} m/s · {weather.precipitation[hour]??'—'} mm</p></div></div>
 <div className="buttons"><button className="hot" onClick={()=>{if(hour===191)set(0);play(!running)}}>{running?'Pause':'▶ Replay'}</button><input aria-label="UTC hour" type="range" max={191} value={hour} onChange={e=>set(+e.target.value)}/><a download href="thermal-region.csv">Source CSV</a></div>
 <p>This regional check uses observed cells only. It does not score the synthetic spread model. Weather is for one location. Coastline © Natural Earth.</p></>
}
const railPaths=["M3 4h18v16H3zM9 4v16","M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0","M2 20L10 4l5 10 3-5 5 11ZM7 10l3 2 3-2","M3 20V4M3 20h18M8 16v-5m5 5V5m5 11V8","M8 3h8M10 3v6L4 20h16L14 9V3M8 14h8","M3 4h18v13H9l-6 4ZM8 9h8m-8 4h5","M4 3h16v18H4zM8 12l3 3 5-6","M3 10a9 9 0 1 1 1 7M3 4v6h6m3-3v6l4 2","M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20v20","M3 6Q12 0 21 6V18Q12 24 3 18ZM3 6Q12 12 21 6M3 12Q12 18 21 12"]
function railIcon(index:number){
 return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={railPaths[index]}/></svg>
}
const panels:any={'What-if lab':WhatIf,'Copilot':Copilot,'Model validation':Science,'Historical replay':Replay}
function Platform(){
 const [intro,setIntro]=state(!location.search&&!location.hash),[publicMode,setPublic]=state(url.has('public')),[panel,open]=state(''),[collapse,fold]=state(false),[color,contrast]=state(false),[brief,update]=state(api.getProfile())
 const dialog=ref<HTMLDialogElement>(null)
 function launch(k:string){setIntro(false);setPublic(k==='public');if(k==='demo')api.showDemo()}
 effect(()=>{document.body.classList.toggle('intro',intro);document.body.classList.toggle('publicMode',publicMode);document.body.classList.toggle('compact',collapse);document.body.classList.toggle('accessible',color);window.dispatchEvent(new Event('resize'))},[intro,publicMode,collapse,color])
 effect(()=>{const onstep=()=>requestAnimationFrame(()=>update(api.getProfile()));window.addEventListener('fireline-step',onstep);return()=>window.removeEventListener('fireline-step',onstep)},[])
 effect(()=>{if(panel){api.stop();dialog.current?.showModal()}else dialog.current?.close()},[panel])
 if(intro)return <Intro launch={launch}/>
 const Panel=panels[panel]
 return <>
 <aside className="rail"><button title="Collapse navigation" onClick={()=>fold(!collapse)}>{railIcon(0)} <span>Workspace</span></button>
 <button title="Change mode" onClick={()=>setPublic(!publicMode)}>{railIcon(1)} <span>{publicMode?'Professional':'Public explorer'}</span></button>
 <a title="Ooty twin" href="index.html?region=ooty">{railIcon(2)} <span>Ooty twin</span></a>
 <a title="Benchmark" href="index.html?open=1&benchmark=1" onClick={e=>{if(!api.geographic&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();api.compare()}}}>{railIcon(3)} <span>Benchmark</span></a>
 {Object.keys(panels).filter(n=>!publicMode||['Copilot','Historical replay'].includes(n)).map(k=><button key={k} title={k} onClick={()=>open(k)}>{railIcon(4+Object.keys(panels).indexOf(k))} <span>{k}</span></button>)}
 <button title="High contrast" aria-pressed={color} onClick={()=>contrast(!color)}>{railIcon(8)} <span>Blue / amber</span></button>
 <button title="About this data" onClick={()=>open('About the data')}>{railIcon(9)} <span>Data sources</span></button>
 </aside>
 {publicMode&&<div className="publicCard"><b>Explorer · {brief.active} burning cells · {brief.area} hectares affected</b><p>Press Play to follow a hypothetical fire. Each square covers one hectare. Orange shows burning cells. Blue tags identify simulated crews. This is not a live alert.</p></div>}
 <dialog className="nextDialog" ref={dialog} onCancel={()=>open('')}><div className="dialogTop"><h2>{panel}</h2><button aria-label="Close" onClick={()=>open('')}>✕</button></div>
 {Panel?<Panel close={()=>open('')}/>:panel&&<><p>Ooty uses Mapzen elevation, OpenFreeMap land cover derived from OpenStreetMap, and hourly Open-Meteo reanalysis starting 1 March 2024. Roads are display-only. Mapped buildings are rasterized proxies. The fuel assumptions are unvalidated.</p>
 {api.geographic&&<p>{api.cover.filter((v:number)=>v===0).length} of 4,096 cells have no matched cover. They use fuel density 0.44. One regional weather series covers the entire grid.</p>}
 <p>Historical replay uses NASA FIRMS MODIS C6.1 thermal detections and a separate archived weather series. The synthetic benchmark uses Wind Shift participant data. No live data or emergency guidance is provided.</p><div className="buttons">
 <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a><a href="https://openfreemap.org/">OpenFreeMap</a><a href="https://open-meteo.com/">Open-Meteo</a><a href="https://firms.modaps.eosdis.nasa.gov/">NASA FIRMS</a><a download href="README.md">Methodology</a></div></>}
 </dialog></>
}
createRoot($('#platform')).render(<Platform/>)
