/* Streams Into Wealth — automatic cycle estimate, based on public FRED series.
   Pure model functions are also exported for reproducible, offline tests. */
(function(){
'use strict';
const stages=['Trough','Early Expansion','Mid Expansion','Late Expansion','Peak','Early Contraction','Mid Contraction','Late Contraction'];
const specs=[
 {id:'GDPC1',name:'Real GDP growth',easy:'Economic growth (GDP)',unit:'% annualized QoQ',frequency:'quarter',maxAge:125,source:'BEA via FRED'},
 {id:'UNRATE',name:'Unemployment rate',easy:'Unemployment',unit:'%',frequency:'month',maxAge:60,source:'BLS via FRED'},
 {id:'PCEPILFE',name:'Core PCE inflation',easy:'Inflation (Core PCE)',unit:'% YoY',frequency:'month',maxAge:70,source:'BEA via FRED'},
 {id:'CFNAIMA3',name:'Chicago Fed activity index',easy:'Business activity (Chicago Fed)',unit:'Index, 3-month average',frequency:'month',maxAge:60,source:'Chicago Fed via FRED'},
 {id:'DFEDTARU',name:'Fed target range upper bound',easy:'Fed interest rate (upper limit)',unit:'% · latest day of each month',frequency:'daily',maxAge:10,source:'Federal Reserve via FRED'}
];
const round=(n,p=4)=>Number(n.toFixed(p));
const dayms=86400000;
const month=(d)=>Number(d.slice(0,4))*12+Number(d.slice(5,7))-1;
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
function normalized(raw,today){
 const map=new Map();
 for(const r of Array.isArray(raw)?raw:[]){
  if(Array.isArray(r)&&validDate(r[0])&&r[0]<=today&&typeof r[1]==='number'&&Number.isFinite(r[1]))map.set(r[0],r[1]);
 }
 return [...map].sort((a,b)=>a[0].localeCompare(b[0]));
}
function observations(id,rows){
 const map=new Map(rows.map(r=>[month(r[0]),r[1]]));
 if(id==='GDPC1'||id==='PCEPILFE'){
  const gap=id==='GDPC1'?3:12;
  const computed=rows.map(([d,v])=>{
   const prior=map.get(month(d)-gap);
   return [d,v>0&&prior>0?round((Math.pow(v/prior,id==='GDPC1'?4:1)-1)*100):null];
  });
  return computed.slice(-3);
 }
 if(id==='DFEDTARU'){
  // Last available effective daily target in each calendar month, including current partial month.
  const byMonth=new Map();
  for(const r of rows)byMonth.set(month(r[0]),r);
  return [...byMonth.values()].slice(-3);
 }
 return rows.slice(-3);
}
function periodEnd(d,frequency){
 if(frequency==='daily')return Date.parse(d);
 return Date.UTC(Number(d.slice(0,4)),Number(d.slice(5,7))+(frequency==='quarter'?2:0),0);
}
function collect(data,now=new Date(),fallback=null){
 const today=now.toISOString().slice(0,10);
 function row(spec,feed){
  const raw=normalized(feed?.series?.[spec.id],today);
  const values=observations(spec.id,raw);
  const checked=typeof feed?.checked?.[spec.id]==='string'?feed.checked[spec.id]:null;
  const snapshot=validDate(feed?.snapshot_date)?feed.snapshot_date:null;
  const stamp=raw.length?(checked||snapshot):null;
  const daysSinceCheck=(now.getTime()-Date.parse(stamp))/dayms;
  const complete=values.length===3&&values.every((r,i)=>Number.isFinite(r[1])&&(!i||month(r[0])-month(values[i-1][0])===(spec.frequency==='quarter'?3:1)));
  const latest=values.at(-1);
  const age=latest?(Date.parse(today)-periodEnd(latest[0],spec.frequency))/dayms:Infinity;
  let reason='';
  if(!complete)reason=raw.length?'Need three comparable readings':'No published readings in cache';
  else if(age>spec.maxAge)reason='Latest observation is too old';
  else if(!Number.isFinite(daysSinceCheck)||daysSinceCheck>30||daysSinceCheck<-.1)reason='No recent dated source or snapshot';
  const fresh=!reason&&Boolean(checked)&&daysSinceCheck<=7;
  return {...spec,values,checked,stamp,fresh,ok:!reason,reason,provenance:checked?(fresh?'Source checked':'Older source check'):'Dated snapshot'};
 }
 return specs.map(spec=>{
  const primary=row(spec,data),backup=row(spec,fallback);
  if(primary.ok){if(!backup.ok||primary.fresh||!backup.fresh&&primary.values.at(-1)[0]>=backup.values.at(-1)[0])return primary;return backup;}
  if(backup.ok)return backup;
  return primary.values.length?primary:backup;
 });
}
function signalText(rows){
 const last=i=>rows[i].ok?rows[i].values.at(-1)[1]:NaN;
 const change=i=>rows[i].ok?round(last(i)-rows[i].values[0][1]):NaN;
 const [g,u,p,a,r]=rows.map((_,i)=>last(i)),[dg,du,dp,da,dr]=rows.map((_,i)=>change(i));
 return {
  growth:!rows[0].ok?'Unavailable':g<0?'GDP is shrinking':dg>=.45?'Growth accelerating':dg<=-.45?'Growth slowing':'Growth broadly steady',
  labor:!rows[1].ok?'Unavailable':du>=.2?'Unemployment rising':du<=-.2?'Unemployment falling':'Unemployment broadly steady',
  inflation:!rows[2].ok?'Unavailable':dp>=.15?'Inflation rising':dp<=-.15?'Inflation cooling':'Inflation broadly steady',
  activity:!rows[3].ok?'Unavailable':a<=-.7?'Very weak activity':a<0?(da>=.2?'Below trend, improving':'Below-trend activity'):da<=-.2?'Activity slowing':'At or above trend',
  policy:!rows[4].ok?'Unavailable':dr>=.1?'Target rate rising':dr<=-.1?'Target rate falling':'Target rate broadly steady'
 };
}
function classify(rows){
 if(rows.length!==5)return null;
 const ready=rows.filter(r=>r.ok).length;
 const growthCount=[0,1,3].filter(i=>rows[i].ok).length;
 if(ready<3||growthCount<2)return null;
 const provisional=ready<5||rows.some(r=>!r.fresh);
 if(growthCount===2)return classifyPartial(rows,ready,growthCount);
 const [g,u,p,a,r]=rows.map(s=>s.ok?s.values.at(-1)[1]:NaN);
 const [dg,du,dp,da,dr]=rows.map(s=>s.ok?round(s.values[2][1]-s.values[0][1]):NaN);
 const oldActivity=rows[3].values.slice(0,2).some(x=>x[1]<=-.7);
 const lastGDP=rows[0].values[1][1];
 const signals=signalText(rows);
 const contraction=[g<0,a<=-.7,du>=.2];
 const weakness=[g<=1||dg<=-.45,a<=-.7||da<=-.2,du>=.2];
 const improvement=[dg>=.45,da>=.2,du<=-.2];
 const expansion=[g>0,a>-.7,du<.2];
 const sum=x=>x.filter(Boolean).length;
 const weak=sum(weakness),improving=sum(improvement);
 let idx,reason,alignment,alignmentLabel;
 if((g<0&&(a<=-.7||du>=.2))||(a<=-.7&&du>=.2&&g<=.5)){
  if(g>-.7&&a>-.9&&dg>=.45&&da>=.2&&du<.2){idx=0;reason='Output remains weak, but GDP and broad activity are improving together.';}
  else if(improving>=2){idx=7;reason='Activity is still weak, but multiple growth signals are improving.';}
  else if((g<-1.5&&du>=.2)||a<-1.2||weak===3){idx=6;reason='Broad economic weakness is pronounced across output, activity or labor.';}
  else{idx=5;reason='Weak output and deteriorating activity or labor suggest an emerging decline.';}
 }else if(g<0){
  if(dg>=.45&&da>=.2&&du<.2){idx=0;reason='GDP is negative, but output and activity are improving — possible bottoming, not confirmed.';}
  else{idx=4;reason='GDP is negative, but the other broad activity and labor signals have not confirmed a downturn. The stage is tentative.';}
 }else if(weak>=2&&(g<=2||a<0)){
  idx=4;reason='Multiple growth indicators are weakening while GDP has not turned decisively negative.';
 }else if(g===0||a<=-.7||weak>=1||(p>=3&&dp>=.15&&dr>=.1)){
  idx=3;reason='The economy has positive or flat GDP, but at least one growth or inflation-policy signal warrants caution.';
 }else if(g>0&&((oldActivity&&a>-.7&&da>=.2&&du<.2)||(lastGDP<=0&&dg>=.45&&du<.2)||(dg>=.45&&da>=.2&&du<.2))){
  idx=1;reason='Positive output and improving momentum suggest early-stage growth.';
 }else{idx=2;reason='GDP is not contracting, broad activity is not severely weak, and labor is not materially worsening.';}
 if([0,1,7].includes(idx)){alignment=sum(improvement);alignmentLabel='show improving momentum';}
 else if([3,4].includes(idx)){alignment=weak;alignmentLabel='show weakness or slowing';}
 else if([5,6].includes(idx)){alignment=sum(contraction);alignmentLabel='show contraction or labor stress';}
 else{alignment=sum(expansion);alignmentLabel='support continued growth';}
 return {idx,reason,alignment,alignmentLabel,signals,ready,growthCount,provisional,mixed:alignment<2||(g>0&&a<=-.7)||(g<0&&a>-.7)};
}
function classifyPartial(rows,ready,growthCount){
 const signals=signalText(rows);
 const growth=[0,1,3].filter(i=>rows[i].ok).map(i=>{
  const vals=rows[i].values, v=vals[2][1], d=round(v-vals[0][1]);
  if(i===0)return {weak:v<=1||d<=-.45,contract:v<0,improve:d>=.45,expand:v>0,severe:v<-1.5};
  if(i===1)return {weak:d>=.2,contract:d>=.2,improve:d<=-.2,expand:d<.2,severe:d>=.5};
  return {weak:v<=-.7||d<=-.2,contract:v<=-.7,improve:d>=.2,expand:v>-.7,severe:v<-1.2};
 });
 const count=k=>growth.filter(x=>x[k]).length;
 const weak=count('weak'),contract=count('contract'),improve=count('improve');
 let idx,reason,alignment,alignmentLabel;
 if(contract===2){
  if(improve===2){idx=7;reason='Both available growth measures show stress but are improving.';}
  else if(count('severe')){idx=6;reason='Both available growth measures show stress, including pronounced weakness.';}
  else{idx=5;reason='Both available growth measures show stress or decline.';}
 }else if(contract===1){
  if(improve===2){idx=7;reason='One growth measure remains weak, but both are improving. Recovery is not yet confirmed.';}
  else{idx=4;reason='One growth measure shows stress or contraction, but the other does not confirm broad decline.';}
 }else if(weak===2){idx=4;reason='Both available growth measures show weakness or slowing.';}
 else if(weak===1){idx=3;reason='One available growth measure is weakening, while the other does not indicate broad contraction.';}
 else if(improve===2){idx=1;reason='Both available growth measures are improving.';}
 else{idx=2;reason='The two available growth measures do not indicate broad contraction.';}
 if([1,7].includes(idx)){alignment=improve;alignmentLabel='show improving momentum';}
 else if([3,4].includes(idx)){alignment=weak;alignmentLabel='show weakness or slowing';}
 else if([5,6].includes(idx)){alignment=contract;alignmentLabel='show contraction or labor stress';}
 else{alignment=count('expand');alignmentLabel='support continued growth';}
 return {idx,reason,alignment,alignmentLabel,signals,ready,growthCount,provisional:true,mixed:true};
}
if(typeof module!=='undefined'&&module.exports){module.exports={stages,specs,observations,collect,classify};return;}
const $=s=>document.querySelector(s);
if(!$('#automatic-cycle'))return;
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const historyKey='sw.cycle-stage-changes.v1';
const estimateKey='sw.cycle-last-estimate.v1';
let currentRows=[],current=null,lastData=null,mode='auto',loaded=false,shown=null;
const fmt=(d,quarter=false)=>quarter?d.slice(0,4)+' Q'+(Math.floor(Number(d.slice(5,7))/3-.01)+1):new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
const period=(d,s)=>s.frequency==='daily'?d:fmt(d,s.frequency==='quarter');
const val=(v,s)=>Number.isFinite(v)?v.toFixed(s.id==='CFNAIMA3'||s.id==='DFEDTARU'?2:1)+(s.id==='CFNAIMA3'?'':'%'):'—';
function history(){
 try{const records=JSON.parse(localStorage.getItem(historyKey)||'[]');return Array.isArray(records)?records.filter(x=>Number.isInteger(x.idx)&&x.idx>=0&&x.idx<8&&validDate(x.date)).slice(0,12):[];}catch{return [];}
}
function lastEstimate(){
 try{
  const saved=JSON.parse(localStorage.getItem(estimateKey)||'null');
  if(saved&&Number.isInteger(saved.idx)&&saved.idx>=0&&saved.idx<8&&validDate(saved.date)&&saved.date<=new Date().toISOString().slice(0,10))return {...saved,cached:true};
 }catch{}
 return null;
}
function record(){
 if(!current)return;
 const date=new Date().toISOString().slice(0,10);
 const records=history();
 if(records[0]?.idx!==current.idx){
  records.unshift({idx:current.idx,date});
  try{localStorage.setItem(historyKey,JSON.stringify(records.slice(0,12)))}catch{}
 }
 try{localStorage.setItem(estimateKey,JSON.stringify({idx:current.idx,date,provisional:current.provisional}));}catch{}
}
function renderHistory(){
 const records=history();
 $('#auto-history-list').innerHTML=records.length?'<ul>'+records.map(x=>'<li>'+safe(x.date)+' · '+safe(stages[x.idx])+'</li>').join('')+'</ul>':'No automatic estimates recorded yet.';
}
function render(){
 const simple=window.siwMode?.()!=='advanced';
 $('#auto-tiles').innerHTML=stages.map((s,i)=>'<div class="tile'+(shown?.idx===i?' active':'')+'"'+(shown?.idx===i?' aria-current="step"':'')+'>'+safe(s.replace(' ','\n'))+'</div>').join('');
 const count=currentRows.filter(x=>x.ok).length;
 const fresh=currentRows.filter(x=>x.fresh).length;
 const missing=currentRows.filter(x=>!x.ok).map(x=>simple?x.easy:x.name);
 const status=loaded?count+' / 5 sources ready · '+fresh+' checked within 7 days':count+' / 5 sources ready · checking published updates…';
 $('#auto-status').textContent=status;
 if(current){
  const heading=window.stageData?.[current.idx]?.name||stages[current.idx];
  const badge=current.provisional?'Provisional estimate':current.mixed?'Mixed signals':'Full-input estimate';
  $('#auto-estimate').innerHTML='<div class="auto-result-head"><div><span class="eyebrow">'+(current.provisional?'PROVISIONAL STAGE · LIMITED DATA':'ESTIMATED STAGE · NOT OFFICIAL')+'</span><h3 id="auto-stage-name">'+safe(heading)+'</h3></div><span class="status-pill"'+(current.provisional?' style="background:#35290d;color:#ffdf9f"':'')+'>'+badge+'</span></div><p>'+safe(current.reason)+'</p><p class="auto-agreement"><b>'+current.alignment+' of '+current.growthCount+' available growth indicators</b> '+safe(current.alignmentLabel)+'. Inflation and rates provide context, not independent votes.</p>'+(missing.length?'<p class="small">Awaiting: '+safe(missing.join(', '))+'. No missing readings have been invented.</p>':'')+(current.provisional&&fresh<count?'<p class="small">Some inputs are dated snapshots or older source checks. Check the dates below.</p>':'')+'<a class="btn alt" href="markets.html?stage='+current.idx+'&amp;basis=auto#cycle-sectors">Explore sectors for this stage →</a>';
 }else if(shown){
  const heading=window.stageData?.[shown.idx]?.name||stages[shown.idx];
  $('#auto-estimate').innerHTML='<div class="auto-result-head"><div><span class="eyebrow">LAST RECORDED STAGE · NOT CURRENT</span><h3 id="auto-stage-name">'+safe(heading)+'</h3></div><span class="status-pill" style="background:#35290d;color:#ffdf9f">Saved estimate</span></div><p>Last calculated '+safe(shown.date)+(shown.provisional?' (provisional)':'')+'. Current data is insufficient to update the stage.</p>'+(missing.length?'<p class="small">Missing or stale: '+safe(missing.join(', '))+'.</p>':'')+'<a class="btn alt" href="markets.html?stage='+shown.idx+'&amp;basis=auto#cycle-sectors">Review sectors for saved stage →</a>';
 }else{
  $('#auto-estimate').innerHTML='<h3 id="auto-stage-name">'+(loaded?'Estimate pending':'Waiting for data')+'</h3><p>A provisional estimate requires at least three usable indicators, including two measures of growth: GDP, unemployment or broad activity.</p>'+(missing.length?'<p class="small">Missing or stale: '+safe(missing.join(', '))+'.</p>':'')+'<p class="small">Refresh the published feed or use the Manual checklist while sources catch up.</p>';
 }
 const sigKeys=['growth','labor','inflation','activity','policy'];
 const tones={growth:current?.signals.growth.includes('shrinking')?'bad':current?.signals.growth.includes('slowing')?'caution':'neutral',labor:current?.signals.labor.includes('rising')?'caution':'neutral',inflation:current?.signals.inflation.includes('rising')?'caution':'neutral',activity:current?.signals.activity.includes('weak')||current?.signals.activity.includes('Below')||current?.signals.activity.includes('slowing')?'caution':'neutral',policy:'neutral'};
 $('#auto-signals').innerHTML=currentRows.map((s,i)=>{
  const readings=s.values.map(([d,v])=>'<div class="auto-reading"><small>'+safe(period(d,s))+'</small><b>'+safe(val(v,s))+'</b></div>').join('');
  return '<article class="auto-signal"><div class="auto-signal-heading"><h3>'+safe(simple?s.easy:s.name)+'</h3><a href="https://fred.stlouisfed.org/series/'+s.id+'" target="_blank" rel="noopener noreferrer">'+safe(s.source)+' ↗</a></div><div class="auto-readings">'+(readings||'<p style="grid-column:1/-1;margin:0">No comparable published readings yet.</p>')+'</div><div class="auto-signal-foot"><span>'+safe(s.unit)+'</span><strong class="flag '+(s.ok?(tones[sigKeys[i]]||'neutral'):'caution')+'">'+safe(s.ok?(current?.signals[sigKeys[i]]||'Readings available'):s.reason)+'</strong></div>'+(s.stamp?'<div class="small">'+safe(s.provenance+' · '+s.stamp.slice(0,10))+'</div>':'')+'</article>';
 }).join('');
 renderHistory();
}
function setMode(next){
 mode=next;
 $('#automatic-cycle').hidden=next!=='auto';$('#manual-cycle').hidden=next!=='manual';
 $('#auto-mode').setAttribute('aria-pressed',String(next==='auto'));$('#manual-mode').setAttribute('aria-pressed',String(next==='manual'));
 if(next==='auto'&&shown&&location.hash==='#cycle-checklist')window.siwGuideSetStage?.(shown.idx);
 if(next==='manual')window.dispatchEvent(new Event('siw:language'));
}
function refreshEstimate(){
 currentRows=collect(lastData,new Date(),window.snapshot);
 current=classify(currentRows);
 if(current)record();
 shown=current||lastEstimate();
 window.siwAutoCurrent=shown;
 render();
 if(shown&&((mode==='auto'&&location.hash==='#cycle-checklist')||(location.hash==='#cycle-sectors'&&new URLSearchParams(location.search).get('basis')==='auto'&&Number(new URLSearchParams(location.search).get('stage'))===shown.idx)||(location.hash==='#cycle-sectors'&&!new URLSearchParams(location.search).has('stage'))))window.siwGuideSetStage?.(shown.idx);
 else window.siwGuideRefresh?.();
}
window.siwAutoReceive=data=>{
 loaded=true;
 // Retain the most recent feed in memory; a dated built-in fallback is always available.
 if(data?.series&&(!lastData?.updated_utc||data.updated_utc>=lastData.updated_utc))lastData=data;
 refreshEstimate();
 $('#cycle-refresh').disabled=false;
};
$('#auto-mode').addEventListener('click',()=>setMode('auto'));
$('#manual-mode').addEventListener('click',()=>setMode('manual'));
$('#cycle-refresh').addEventListener('click',()=>{
 $('#cycle-refresh').disabled=true;
 $('#auto-status').textContent='Requesting the newest published cache…';
 window.dispatchEvent(new Event('siw:cycle-refresh'));
 // If another background request was already in progress its completion will still update this view.
 setTimeout(()=>{if($('#cycle-refresh').disabled){$('#cycle-refresh').disabled=false;render();}},22000);
});
window.addEventListener('siw:language',render);
window.addEventListener('hashchange',()=>{if(mode==='auto'&&shown&&(location.hash==='#cycle-checklist'||(location.hash==='#cycle-sectors'&&!new URLSearchParams(location.search).has('stage'))))window.siwGuideSetStage?.(shown.idx);});
refreshEstimate();setMode('auto');
})();
