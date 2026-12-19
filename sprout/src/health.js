import {site} from './plus'
import {stamp,nowTime,uid,readingsFor,keys,titles,unit,totals,fmt,kinds} from '../../lib/health.ts'
import {project} from '../../lib/graph.ts'
import {assess} from '../../lib/assess.ts'

const reports={sodium:{name:'Sample sodium limit',line:'Fictional example · 500 mg',date:'2026-01-01',limit:500},sugar:{name:'Sample sugar limit',line:'Fictional example · 15 g',date:'2026-01-01',limit:15}}
const android=location.hostname==='appassets.androidplatform.net'
const endpoint=android?'http://127.0.0.1:4174/api/state':'/api/state'
async function request(payload){
 const res=await fetch(endpoint+'?day='+stamp(),{method:payload?'PUT':'GET',headers:{'X-Sprout':'demo','Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(24000)})
 const json=await res.json()
 if(!res.ok)throw Error(json.error||'Request failed')
 return json
}
export function healthHub({show,icon,escape:e,toast,entries}){
 const root=document.querySelector('#health'),dialog=document.querySelector('dialog')
 let data,version,backend,loading,saving=false
 const button=(id,text,style='outline')=>`<button class="${style}" data-hub="${id}">${text}</button>`
 const field=(label,name,value='',attrs='required maxlength="120"')=>`<label class="input">${label}<input name="${name}" value="${e(value??'')}" ${attrs}></label>`
 const number='type="number" min="0" max="100000000" step="any"'
 function open(){
  if(android&&!new URLSearchParams(location.search).has('demo')){
   root.innerHTML=`<section class="hb-top"><div><small>SPROUT × HEALTH BUDDY</small><h1>Your health dashboard</h1><p>Track measurements, plan meals and review food labels with your signed-in profile. Your device diary stays separate.</p><a class="primary" href="${site}">Open Health Buddy ↗</a></div><aside><strong>Health Buddy Plus</strong><p>Manage your plan or activate your membership on this device.</p><button class="outline" data-action="membership">Manage Plus</button></aside></section>`
   return
  }
  if(loading)return loading
  if(saving)return
  root.innerHTML='<p role="status">Loading Health Buddy…</p>'
  loading=request().then(state=>{
   ;({data,version,backend}=state)
   render()
  }).catch(()=>{
   data=null
   root.innerHTML=`<article><h2>Health Buddy</h2><p>Open your signed-in dashboard for meal planning, health records and Plus. Your local diary stays on this device.</p><a class="primary" href="${site}" target="${location.hostname==='appassets.androidplatform.net'?'_self':'_blank'}" rel="noopener noreferrer">Open Health Buddy ↗</a><p>The optional local demo requires the Sprout server.</p>${button('retry','Try again')}</article>`
  }).finally(()=>loading=null)
  return loading
 }
 const reading=r=>r?r.value+(r.low?'/'+r.low:'')+' '+({Weight:'kg',Height:'cm','Blood pressure':'mmHg'})[r.type]:'No entries'
 function render(){
  const {profile,checks,meals}=data
  const rows=meals.filter(m=>m.day===stamp())
  const facts=totals(rows).facts
  const weights=readingsFor(data,'Weight').slice(-12)
  const nums=weights.map(r=>r.value),min=Math.min(...nums),range=Math.max(...nums)-min||1
  const points=nums.map((n,i)=>[4+i*292/(nums.length-1),62-(n-min)*54].join(',')).join(' ')
  const card=(id,label,symbol,content)=>`<article><button data-hub="${id}">${icon(symbol)}${label}${icon('ArrowRight')}</button>${content}</article>`
  root.innerHTML=`<div class="hb-top"><div><small>HEALTH BUDDY &nbsp; / &nbsp; SHARED DEMO</small><h1>${e(profile.name)}</h1><p>${e(profile.goal)} · ${e(profile.habit)}</p>${button('profile','Edit demo profile')} <a class="link" href="${site}" target="${location.hostname==='appassets.androidplatform.net'?'_self':'_blank'}" rel="noopener noreferrer">My Health Buddy ↗</a></div>
  <aside><strong>${icon('Activity')} ${backend==='Neo4j'?'Synced with Neo4j':e(backend)}</strong><p>Use fictional data only. Everyone on this server shares this profile. Changes persist after logout.</p>${button('retry','Refresh','link')}</aside></div>
  <div class="hb-grid">
  ${card('readings','Measurements','Scale',`<h2>${reading(weights.at(-1))}</h2>${weights.length>1?`<svg class="trend" viewBox="0 0 300 70" role="img" aria-label="Last ${weights.length} weights in order"><polyline points="${points}" stroke="currentColor" stroke-width="3" fill="none" stroke-linejoin="round"/></svg>`:''}<p>Blood pressure · ${reading(readingsFor(data,'Blood pressure').at(-1))}</p>`)}
  ${card('meals','Demo diary','NotebookText',`<h2>${fmt(facts.kcal)} kcal</h2><p>Today · ${rows.length} entries · ${fmt(facts.protein)} g protein</p><progress max="${profile.goals.kcal||1}" value="${facts.kcal||0}"></progress><p>Known values only · ${profile.goals.kcal} kcal goal</p>`)}
  ${card('history','Label checks','ScanLine',`<h2>${e(checks.at(-1)?.result||'No checks')}</h2><p>${e(checks.at(-1)?.food.name||'Review a food label')}</p>${button('check','Check a label','primary')}`)}
  ${card('reports','Sample reports','ClipboardList',`<p>${data.records.length} active limit${data.records.length===1?"":"s"} · ${data.records.length} report${data.records.length===1?"":"s"}</p>`)}
  ${card('graph','Knowledge graph','Network',`<p>${project(data).edges.length} connections in this profile</p>`)}
  ${card('profile','Avoid list','Leaf',`<p>${e(profile.avoid.join(', ')||'No exclusions')}</p>`)}
  </div><p>Demo checks cannot establish allergy safety. Verify labels and cross-contact warnings independently.</p>`
 }
 function panel(title,content,submit,label='Save changes'){
  show(`<section class="pad hb"><h2>${title}</h2>${submit?'<form>':''}${content}<p role="alert"></p>${submit?`<button class="primary">${label}</button></form>`:''}</section>`)
  if(submit)dialog.querySelector('form').onsubmit=event=>{
   event.preventDefault()
   submit(Object.fromEntries(new FormData(event.target)))
  }
 }
 async function save(next,after){
  if(saving)return
  saving=true
  const box=dialog.querySelector('.hb')
  box.querySelector('[role=alert]').textContent='Saving…'
  box.querySelectorAll('button').forEach(b=>b.disabled=true)
  try{
   const state=await request({version,data:next})
   version=state.version;backend=state.backend;data=next
   render()
   if(box.isConnected&&dialog.open)after?after():dialog.close()
   toast(backend==='Neo4j'?'Saved and synced':'Saved locally · '+backend)
  }catch(err){
   box.querySelector('[role=alert]').textContent=err.message+' Close and refresh to reload.'
  }finally{saving=false;box.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
 function profile(){
  const p=data.profile
  panel('Demo profile',`<p>Fictional adults only. Changes are shared.</p>${field('Name','name',p.name)}${field('Age','age',p.age,'type="number" required min="18" max="130"')}${field('Goal','goal',p.goal)}${field('Eating habits','habit',p.habit)}${field('Avoid list, comma separated','avoid',p.avoid.join(', '),'maxlength="600"')}<h3>Daily goals</h3><div class="hb-fields">${keys.map(k=>field(titles[k]+' ('+unit(k)+')',k,p.goals[k],number+' required')).join('')}</div>`,
   f=>save({...data,profile:{name:f.name,goal:f.goal,habit:f.habit,age:+f.age,avoid:f.avoid.split(',').map(s=>s.trim()).filter(Boolean),goals:Object.fromEntries(keys.map(k=>[k,+f[k]]))}}))
 }
 function measurements(){
  const list=[...data.readings].sort((a,b)=>b.when.localeCompare(a.when))
  panel('Measurements',`<label class="input">Measurement<select name="type"><option>Weight</option><option>Height</option><option>Blood pressure</option></select></label>
   ${field('Date and time','when',stamp()+'T'+nowTime(),'type="datetime-local" required')}
   <div id="reading-fields"></div><button class="primary">Add reading</button>
   <h3>History</h3>${list.map(r=>`<p>${e(r.when.replace('T',' '))} · ${reading(r)}</p>`).join('')}`,
   f=>save({...data,readings:[...data.readings,{...f,id:uid(),value:+f.value,low:f.low?+f.low:undefined}]},measurements))
  const select=dialog.querySelector('select')
  dialog.querySelector('form > button:last-child').remove()
  const attrs=number.replace('min="0"','min="0.01"')+' required'
  select.onchange=()=>dialog.querySelector('#reading-fields').innerHTML=field(['Weight (kg)','Height (cm)','Systolic (mmHg)'][select.selectedIndex],'value','',attrs)+(select.selectedIndex===2?field('Diastolic (mmHg)','low','',attrs):'')
  select.onchange()
 }
 function mealDiary(){
  const rows=entries()
  panel('Demo diary',`<p>Today · ${stamp()}</p>${data.meals.filter(m=>m.day===stamp()).map(m=>`<p>${m.time} · ${m.kind}<br><b>${e(m.food.name)} × ${m.qty}</b></p>`).join('')}
  <h3>Copy from Sprout</h3><p>Only copy fictional entries. This shares the selected food, portions, energy and protein with the demo server.</p>${rows.length?`<label class="input">Today’s local entries<select name="row">${rows.map((r,i)=>`<option value="${i}">${e(r.name)} × ${r.count}</option>`).join('')}</select></label><label class="input">Meal<select name="kind">${kinds.map(k=>`<option>${k}</option>`).join('')}</select></label>`:'<p>Log a food in Sprout to copy it here.</p>'}`,
  rows.length?f=>{
   const r=rows[f.row]
   save({...data,meals:[...data.meals,{id:uid(),day:stamp(),kind:f.kind,time:nowTime(),qty:r.count,food:{id:uid(),name:r.name,measure:'serving',facts:{kcal:r.kcal,protein:r.protein},source:'Sprout diary'}}]},mealDiary)
  }:null,'Copy to shared demo')
 }
 function samples(){
  panel('Sample reports',`<p>Select fictional limits to use in future label checks.</p>${Object.entries(reports).map(([key,r])=>`<label class="hb-rule"><input type="checkbox" name="${key}" ${data.records.some(record=>record.id===key)?'checked':''}><b>${r.name}</b><p>${r.date} · ${r.line}</p></label>`).join('')}`,f=>save({...data,records:Object.keys(f).map(id=>({id,title:reports[id].name,notes:reports[id].line,date:reports[id].date,limit:reports[id].limit,nutrient:id}))}))
 }
 function graph(){
  const {nodes,edges}=project(data)
  const names=new Map(nodes.map(n=>[n.key,n.props.name||(n.kind==='Measurement'?n.props.when+' · '+reading(n.props):n.props.label)||n.kind]))
  names.set('me',data.profile.name)
  panel('Knowledge graph',`<p>${nodes.length+1} nodes · ${edges.length} relationships from the current profile · ${e(backend)}</p>
  <label class="input">Relationship<select><option value="">All connections</option>${[...new Set(edges.map(r=>r.type))].map(k=>`<option value="${k}">${k.replaceAll('_',' ').toLowerCase()}</option>`).join('')}</select></label><div id="links"></div>`)
  const select=dialog.querySelector('select')
  select.onchange=()=>dialog.querySelector('#links').innerHTML=edges.filter(r=>!select.value||select.value===r.type).map(r=>`<div class="hb-edge">${e(names.get(r.from))} <small>${r.type.replaceAll('_',' ').toLowerCase()} →</small> <b>${e(names.get(r.to))}</b></div>`).join('')
  select.onchange()
 }
 function history(){
  panel('Label checks',`<p>Results reflect the demo profile at check time.</p>${button('check','Check a label','primary')}${data.checks.slice().reverse().map(c=>`<details><summary>${e(c.food.name)} · ${e(c.result)}</summary><p>${e(c.day)} · ${e(c.at)}</p>${c.lines.map(line=>`<p>${e(line)}</p>`).join('')}</details>`).join('')}`)
 }
 async function check(food={}){
  if(loading)await loading
  if(!data||root.hidden||saving)return
  panel('Check a label',`<p>Against ${e(data.profile.name)}’s demo profile · Avoiding ${e(data.profile.avoid.join(', ')||'nothing specified')}. Verify the pack. This cannot confirm allergy safety.</p>
   ${field('Product','name',food.name)}<label class="input">Ingredients and warnings<textarea name="ingredients" maxlength="6000" required>${e(food.ingredients||'')}</textarea></label>
   <p>Per ${food.name?'100 g':'serving'} · Leave unknown values blank.</p><div class="hb-fields">${['kcal','protein','sugar','added','sodium'].map(k=>field(titles[k]+' ('+unit(k)+')',k,food[k],number)).join('')}</div>`,f=>{
    const dish={id:uid(),name:f.name,ingredients:f.ingredients,measure:food.name?'100 g':'serving',facts:Object.fromEntries(keys.filter(k=>f[k]).map(k=>[k,+f[k]]))}
    const scan={id:uid(),day:stamp(),at:nowTime(),food:dish,...assess(data,dish,stamp(),false)}
    save({...data,checks:[...data.checks,scan]},()=>{history();dialog.querySelector('details').open=true})
   },'Check and save to demo')
 }
 const actions={profile,readings:measurements,reports:samples,meals:mealDiary,history,graph,check:()=>check(),retry:open}
 document.addEventListener('click',event=>{
  const target=event.target.closest('[data-hub]')
  if(target&&!saving)actions[target.dataset.hub]()
 })
 return {open,check}
}
