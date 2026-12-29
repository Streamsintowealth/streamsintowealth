document.addEventListener("DOMContentLoaded",function(){
(function(){'use strict';
const box=document.getElementById('leaderQuery'),root=document.querySelector('.site-main');if(!box||!root)return;
const section=document.createElement('section');section.className='panel';section.id='globalLeaderSearch';
section.innerHTML='<h2 data-simple="Search beyond the saved leader list" data-advanced="Live global political figure directory">Search beyond the saved leader list</h2><p class="muted" data-simple="Search a name to find more people using Wikidata. Check official sources to confirm who holds an office today." data-advanced="Search additional international officeholders and political figures using Wikidata; current office and jurisdiction must be verified independently.">Search a name to find more people using Wikidata. Check official sources to confirm who holds an office today.</p><p id="wikiStatus" class="muted" role="status">Type a name above to search more records.</p><div id="wikiLeaders" class="leaders-grid"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button id="wikiNext" class="button-primary" style="display:none" type="button">Show more matches</button><a class="button-outline" target="_blank" rel="noopener" href="https://www.usa.gov/elected-officials">U.S. official directories ↗</a></div>';
root.append(section);const status=document.getElementById('wikiStatus'),results=document.getElementById('wikiLeaders'),next=document.getElementById('wikiNext');
let q='',offset=0,lastId=0,hasNext=false,loading=false,timer;
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function tx(s,a){return window.siwMode()==='simple'?s:a}
function updateText(){next.textContent=tx('Show more people','Load next search results');if(!q)status.textContent=tx('Type a name above to find more people.','Search the live Wikidata entity index by name.');}
async function fetchMore(reset){if(loading)return;const thisQuery=box.value.trim();if(thisQuery.length<2){q='';results.replaceChildren();next.style.display='none';status.textContent=tx('Type at least two letters to search more leaders.','A minimum two-character query is required.');return;}if(reset){q=thisQuery;offset=0;results.replaceChildren();next.style.display='none'}loading=true;const id=++lastId;status.textContent=tx('Searching for more people…','Querying Wikidata records…');
try{let uri='https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&uselang=en&origin=*&limit=50&search='+encodeURIComponent(q)+'&continue='+offset;let res=await fetch(uri,{headers:{Accept:'application/json'}});if(!res.ok)throw Error('Unavailable');let json=await res.json();if(id!==lastId||q!==box.value.trim())return;const people=(json.search||[]);for(const p of people){let card=document.createElement('article');card.className='leader-card';const desc=p.description||tx('Information not provided','No official role verified');card.innerHTML='<span class="pill">Wikidata · '+esc(p.id)+'</span><h3>'+esc(p.label)+'</h3><p>'+esc(desc)+'</p><a target="_blank" rel="noopener noreferrer" href="https://www.wikidata.org/wiki/'+encodeURIComponent(p.id)+'">'+tx('Check record and original sources','Open entity provenance')+' ↗</a>';results.append(card)}offset=(typeof json['search-continue']==='number'?json['search-continue']:offset+people.length);hasNext=people.length===50;next.style.display=hasNext?'inline-block':'none';next.textContent=tx('Show more people','Load next search results');status.textContent=people.length?tx('Additional search results (not all may be political leaders). Confirm roles on official websites.','External matches may include non-officeholders; verify current tenure using authoritative institutional records.'):tx('No additional records. Try a different name.','No Wikidata entity matches returned.');
}catch(e){status.textContent=tx('The live search is unavailable right now. Try official government directories.','External political-figure lookup failed; consult primary governmental directories.');next.style.display='none'}finally{loading=false}}
box.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>fetchMore(true),450)});document.getElementById('leaderSearchButton')?.addEventListener('click',()=>fetchMore(true));next.addEventListener('click',()=>fetchMore(false));window.addEventListener('siw:language',()=>{next.textContent=tx('Show more people','Load next search results')});
})();
});;

(function(){'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const t=(s,a)=>window.siwMode?.()==='advanced'?a:s;
const endpoint='https://unitedstates.github.io/congress-legislators/legislators-current.json';
let directory=[],filtered=[],visible=0,ready=false;
const $box=$('#congressName'),$chamber=$('#congressChamber'),$state=$('#congressState'),$out=$('#congressResults'),$summary=$('#congressSummary'),$more=$('#congressMore');
if(!$box||!$out)return;
function fillStates(){const states=[...new Set(directory.map(r=>r.state).filter(Boolean))].sort();$state.innerHTML='<option value="">'+t('All states','All jurisdictions')+'</option>'+states.map(st=>'<option value="'+esc(st)+'">'+esc(st)+'</option>').join('')}
function role(rec){const name=rec.term.type==='sen'?t('U.S. Senator','United States Senator'):t('U.S. Representative','United States Representative');return name+(rec.term.type==='rep'&&rec.term.district!==undefined?' · '+t('District','Congressional district')+' '+rec.term.district:'');}
function card(r){const site=r.term.url&&/^https:\/\//.test(r.term.url)?r.term.url:null;
const bio=r.bioguide?'https://bioguide.congress.gov/search/bio/'+encodeURIComponent(r.bioguide):'https://www.congress.gov/members';
const name=esc(r.name);return `<article class="congress-member"><span class="pill">${esc(r.state)} · ${esc(r.term.type==='sen'?t('Senate','Senate'):t('House','House'))}</span><h3>${name}</h3><div class="role">${esc(role(r))}</div><p>${esc(t('Political party','Party affiliation'))}: ${esc(r.term.party||'—')}</p><p>${esc(t('Current dataset — verify dates','Current roster entry; verify tenure'))}</p><a href="${esc(bio)}" target="_blank" rel="noopener">${esc(t('Check official biography','Biographical Directory record'))} ↗</a>${site?` · <a target="_blank" rel="noopener" href="${esc(site)}">${esc(t('Official website','Office homepage'))} ↗</a>`:''}</article>`;}
function slice(){const segment=filtered.slice(visible,visible+9);$out.insertAdjacentHTML('beforeend',segment.map(card).join(''));visible+=segment.length;$more.hidden=visible>=filtered.length;
$summary.textContent=t(`${filtered.length} matching leaders; showing ${visible}.`,`Directory: ${filtered.length} matched records; ${visible} rendered.`);}
function rerender(){if(!ready)return;const q=$box.value.toLowerCase().trim().replace(/\s+/g,' '),ch=$chamber.value,st=$state.value;
filtered=directory.filter(p=>{if(ch!=='all'&&p.term.type!==ch)return false;if(st&&p.state!==st)return false;return !q||[p.name,p.state,p.term.party,p.term.type,p.term.district,'congress','senator','representative','house'].join(' ').toLowerCase().includes(q)});
visible=0;$out.replaceChildren();slice();}
$box.addEventListener('input',rerender);$chamber.addEventListener('change',rerender);$state.addEventListener('change',rerender);$more.addEventListener('click',slice);
window.addEventListener('siw:language',()=>{if(!ready)return;let old=$state.value;fillStates();$state.value=old;rerender()});
async function load(){const ctrl=new AbortController();let timer=setTimeout(()=>ctrl.abort(),12000);
try{const response=await fetch(endpoint,{signal:ctrl.signal,mode:'cors'});if(!response.ok)throw Error('Source unavailable');const rows=await response.json();if(!Array.isArray(rows))throw Error('Unexpected data');
const today=new Date().toISOString().slice(0,10);
directory=rows.map(r=>{let terms=(r.terms||[]).filter(tm=>tm.start<=today&&(!tm.end||tm.end>=today));if(!terms.length)return null;
const term=terms[terms.length-1];if(!term)return null;const name=r.name?.official_full||[r.name?.first,r.name?.middle,r.name?.last].filter(Boolean).join(' ');if(!name)return null;
return {name,state:term.state||'',term,bioguide:r.id?.bioguide||null};}).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name));
ready=true;fillStates();rerender();if(directory.length<100){$summary.textContent=t('Directory returned fewer members than expected. Verify data at the source.','Roster response is incomplete; verify source coverage.')} }
catch(err){$summary.className='congress-error';$summary.textContent=t('The expanded U.S. Congress directory could not load. Use the official member lists below or the worldwide leader search above.','Live congressional roster fetch failed or was blocked. Use linked authoritative directories and Wikidata lookup.');$more.hidden=true;}
finally{clearTimeout(timer)}}
load();
})();
;

/* Directory view controls: display one section at a time; preserve both original data/search systems. */
(function(){
 const buttons=Array.from(document.querySelectorAll('[data-siw-leader-view]'));
 const featured=document.getElementById('featured-leaders');
 const congress=document.getElementById('all-political-leaders');
 const chamber=document.getElementById('congressChamber');
 if(!buttons.length||!featured||!congress||!chamber)return;
 function show(view){
  const isFeatured=view==='featured';
  featured.hidden=!isFeatured;
  congress.hidden=isFeatured;
  if(!isFeatured){chamber.value=view==='senate'?'sen':'rep';chamber.dispatchEvent(new Event('change',{bubbles:true}));}
  buttons.forEach(b=>{const active=b.dataset.siwLeaderView===view;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
 }
 buttons.forEach(b=>b.addEventListener('click',()=>show(b.dataset.siwLeaderView)));
 show('featured');
})();
