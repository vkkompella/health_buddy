import {regions,nearest} from './places'

const key='sprout.diary.v1'
const today=()=>{
 const d=new Date()
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
const fields=[['kcal','Calories','kcal'],['protein','Protein','g'],['fibre','Fibre','g']]
const round=n=>Math.round(n*10)/10
const total=(rows,k)=>round(rows.reduce((sum,r)=>sum+r[k]*r.count,0))

export function diary({show,icon,escape,refresh,toast,close}){
 const $=s=>document.querySelector(s)
 let data={goals:{},days:{}},region='',date=today(),minor=false
 try{data=JSON.parse(localStorage.getItem(key))||data}catch{}
 function save(next,message){
   try{
     localStorage.setItem(key,JSON.stringify(next))
     data=next
     close();refresh();toast(message)
     return true
   }catch{
     $('#body [role=alert]').textContent='Could not save. Check your device storage.'
     return false
   }
 }
 const target=k=>minor?0:data.goals[k]
 function progress(rows){
   return fields.map(([k,label,unit])=>{
     const value=total(rows,k),goal=target(k)
     return `<div class="nutrient"><div>${label}<strong>${value}${goal?' / '+goal:''} ${unit}</strong></div>
     <div class="track"><b style="width:${goal?Math.min(100,value/goal*100):0}%"></b></div></div>`
   }).join('')
 }
 function dashboard(isMinor){
   minor=isMinor
   date=today()
   const rows=data.days[date]||[]
   const left=round(target('kcal')-total(rows,'kcal'))
   $('#dashboard').innerHTML=`<div id="hero"><div>
   <button class="place" data-action="place">${icon('MapPin')}${region?region+' India':'Choose location'} ${icon('ChevronDown')}</button>
   <h1>What to eat<br> <span>today?</span></h1>
   <button data-action="preferences">${icon('SlidersHorizontal')}Preferences</button>
   </div><img src="avo.svg" alt=""></div>
   <section class="today"><div class="pair"><h3>Today’s nutrition</h3>
   ${minor?'':`<button data-action="goals">${icon('Target')}${Object.values(data.goals).some(Boolean)?'Edit goals':'Set goals'}</button>`}</div>
   ${progress(rows)}
   <div class="pair"><button class="primary" data-action="log">${icon('Plus')}Log food</button>
   <button data-action="diary">Food diary ${icon('ArrowRight')}</button></div>
   ${target('kcal')?`<small>${Math.abs(left)} kcal ${left<0?'above goal':'remaining'}</small>`:''}</section>`
 }
 function changePlace(){
   show(`<div class="pad"><h2>Where are you?</h2><p>Choose a region for local food ideas. Availability varies by place.</p>
   <button class="primary" id="locate">${icon('MapPin')}Use my location</button>
   <p>Sprout matches your location to selected Indian cities on this device. Coordinates aren’t saved.</p>
   <label class="input">Region<select id="region"><option value="">General suggestions</option>${regions.map(v=>`<option value="${v}" ${v===region?'selected':''}>${v} India</option>`).join('')}</select></label>
   <p id="location-status" role="status"></p><button class="outline" id="apply">Show suggestions</button></div>`)
   const locate=$('#locate'),select=$('#region'),status=$('#location-status')
   function apply(value){
     region=value;close();refresh()
   }
   $('#apply').onclick=()=>apply(select.value)
   locate.onclick=()=>{
     locate.disabled=true
     status.textContent='Finding your region…'
     const fail=()=>{locate.disabled=false;status.textContent='No location match. Choose a region below.'}
     if(!navigator.geolocation)return fail()
     navigator.geolocation.getCurrentPosition(pos=>{
       if(!locate.isConnected||!$('dialog').open)return
       const match=nearest(pos.coords)
       if(match)apply(match)
       else fail()
     },fail,{timeout:10000,maximumAge:300000})
   }
 }
 function numbers(values,goals){
   return fields.map(([k,label,unit])=>`<label class="input">${label} (${unit})<input type="number" inputmode="decimal" name="${k}" min="${goals?1:0}" max="99999" step="${goals?1:0.1}" value="${values[k]??''}" ${!goals&&k==='kcal'?'required':'placeholder="Optional"'}></label>`).join('')
 }
 const values=form=>Object.fromEntries(fields.map(([k])=>[k,Number(form.elements[k].value)||undefined]))
 function goals(){
   if(minor)return
   show(`<form class="pad" id="goals"><h2>Daily food goals</h2><p>Set your own targets. Leave a field blank to turn off that goal. Suggestions favour meals that fit your remaining calories and help meet your protein and fibre goals.</p>
   ${numbers(data.goals,true)}<p>Goals and diary entries stay on this device across sessions, including after logout.</p>
   <p role="alert"></p><button class="primary">Save goals</button></form>`)
   $('#goals').onsubmit=e=>{
     e.preventDefault()
     save({...data,goals:values(e.target)},'Goals updated')
   }
 }
 function log(item={},day=today(),index=-1){
   show(`<form class="pad" id="entry"><h2>${index<0?'Log food':'Edit entry'}</h2>
   <p>${day} · Enter nutrition per serving. Optional fields left blank count as zero.</p>
   <label class="input">Food<input required type="text" name="food" maxlength="120" value="${escape(item.name||'')}" placeholder="e.g. Dal and rice"></label>
   <label class="input">Servings${item.scanned?' (100 g or 100 ml each)':''}<input required name="count" type="number" min="0.01" step="0.01" max="100" value="${item.count??1}"></label>
   ${numbers(item,false)}<p>Saved on this device across sessions.</p><p role="alert"></p>
   <button class="primary">Save to diary</button></form>`)
   const form=$('#entry')
   const update=()=>form.querySelector('button').textContent='Save to diary'+(form.elements.kcal.value?' · '+round(form.elements.count.value*form.elements.kcal.value)+' kcal':'')
   form.oninput=update
   if(item.kcal!=null)update()
   form.onsubmit=e=>{
     e.preventDefault()
     const name=form.elements.food.value.trim()
     if(!name){form.querySelector('[role=alert]').textContent='Enter a food name.';return}
     const rows=[...(data.days[day]||[])]
     const v=values(form)
     rows[index<0?rows.length:index]={name,count:Number(form.elements.count.value),kcal:v.kcal||0,protein:v.protein||0,fibre:v.fibre||0,scanned:!!item.scanned}
     if(save({...data,days:{...data.days,[day]:rows}},'Food logged'))history(day)
   }
 }
 function history(day=today()){
   const rows=data.days[day]||[]
   show(`<section class="pad today"><h2>Food diary</h2>
   <input aria-label="Diary date" type="date" id="day" max="${today()}" value="${day}">
   ${progress(rows)}
   ${rows.map((r,i)=>`<div class="pair entry"><button data-edit="${i}">${escape(r.name)} × ${r.count} · ${round(r.count*r.kcal)} kcal ${icon('Pencil')}</button><button aria-label="Delete entry" data-remove="${i}">${icon('Trash2')}</button></div>`).join('')||'<p>No food logged for this day.</p>'}
   <p role="alert"></p><button class="primary" id="add">${icon('Plus')}Log food</button>
   <p>Totals use your current goals. This diary stays on the device after logout.</p>
   <button id="clear">Clear diary and goals</button></section>`)
   $('#day').onchange=e=>{if(e.target.value&&e.target.validity.valid)history(e.target.value)}
   $('#add').onclick=()=>log({},day)
   $('#clear').onclick=()=>{
     if(confirm('Delete all diary entries and goals on this device?'))save({days:{},goals:{}},'Diary cleared')
   }
   document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>log(rows[b.dataset.edit],day,Number(b.dataset.edit)))
   document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
     const next=rows.filter((_,i)=>i!==Number(b.dataset.remove))
     if(save({...data,days:{...data.days,[day]:next}},'Entry deleted'))history(day)
   })
 }
 function bonus(){
   const rows=data.days[today()]||[]
   const remaining=k=>target(k)?Math.max(0,target(k)-total(rows,k)):0
   const kcal=remaining('kcal'),protein=remaining('protein'),fibre=remaining('fibre')
   const score=d=>(d.region===region?10:0)+(kcal&&d.kcal<=kcal?3:0)+Math.min(protein,d.protein)/20+Math.min(fibre,d.fibre)/6
   return score
 }
 const rollover=()=>{if(date!==today()&&!$('dialog').open)refresh()}
 setInterval(rollover,30000)
 window.addEventListener('focus',rollover)
 return {get entries(){return data.days[today()]||[]},dashboard,bonus,log,history,goals,changePlace,get region(){return region}}
}
