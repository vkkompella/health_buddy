'use client'
import {useState} from 'react'
import {activities,daysBetween,suggestions} from '@/lib/plan'
import {stamp,shift,showDay,fmt,uid,totals,readingsFor,type Data,type Kind} from '@/lib/health'
import type {Screen,Save} from './ui'

type Workout=NonNullable<Data['workouts']>[number]
export function ActivityForm({d,day,save,entry}:{d:Data,day:string,save:Save,entry?:Workout}){
 const [name,setName]=useState(entry?.name||'Brisk walk')
 const [duration,setDuration]=useState(String(entry?.minutes??30))
 const [energy,setEnergy]=useState<string|null>(entry?String(entry.kcal):null)
 const weight=readingsFor(d,'Weight').filter(x=>x.when.slice(0,10)<=day).at(-1)?.value??70
 const estimate=Math.round((activities[name as keyof typeof activities]||0)*Number(duration)*weight/2100)
 const rest=(d.workouts||[]).filter(x=>x.id!==entry?.id)
 return <form className="stack" onSubmit={e=>{
  e.preventDefault()
  void save({...d,workouts:[...rest,{id:entry?.id||uid(),name,day,minutes:Number(duration),kcal:Number(energy||estimate)}]},'Activity saved')
 }}>
 <h3>{showDay(day)}</h3>
 <label>Exercise<select value={name} onChange={e=>{setName(e.target.value);setEnergy(null)}}>{Object.keys(activities).map(x=><option key={x}>{x}</option>)}</select></label>
 <div className="pair"><label>Minutes<input type="number" required min="1" max="1440" value={duration} onChange={e=>{setDuration(e.target.value);setEnergy(null)}}/></label>
 <label>Burned (kcal)<input type="number" min="0" max="30000" required value={energy?? (name==='Other'?'':estimate)} onChange={e=>setEnergy(e.target.value)} onFocus={e=>e.target.select()}/></label></div>
 <small>{name==='Other'?'Enter your own estimate.':'Rough estimate using '+fmt(weight)+' kg. Change the calories to match your tracker.'}</small>
 <div className="actions">{entry&&<button type="button" className="link dangerText" onClick={()=>{if(window.confirm('Delete this activity?'))void save({...d,workouts:rest},'Activity deleted')}}>Delete</button>}<button className="solid">Save activity</button></div>
 </form>
}

const slots:[Kind,string,number][]=[['Breakfast','08:00',.25],['Lunch','13:00',.3],['Snack','16:00',.15],['Dinner','19:00',.3]]
export function Planner({d,day,open,save,busy}:Screen&{save:Save,busy:boolean}){
 const [planDay,chooseDay]=useState(day)
 const [swaps,swap]=useState<Partial<Record<Kind,number>>>({})
 const p=d.profile, all=d.workouts||[], today=all.filter(x=>x.day===day)
 const minutes=(list:Workout[])=>list.reduce((n,x)=>n+x.minutes,0)
 const week=minutes(all.filter(x=>x.day>=shift(day,-6)&&x.day<=day))
 const weekly=p.weekly??150
 const meals=d.meals.filter(x=>x.day===day), {facts,missing}=totals(meals)
 const target=p.goals.kcal, left=p.target?daysBetween(day,p.target):null
 const limits=(['sodium','added'] as const).filter(k=>p.goals[k]&&(facts[k]||0)>=p.goals[k]!)
 const offset=daysBetween('1970-01-01',planDay)
 const plans=d.plans||[]
 const planned=slots.map(([kind,time,share])=>{
  const logged=meals.filter(m=>m.kind===kind)
  const choices=suggestions(d,kind)
  const saved=plans.find(x=>x.day===planDay&&x.kind===kind)
  const index=choices.findIndex(x=>x.name===saved?.name)
  const first=index>=0?index:Math.abs(offset)%choices.length
  const food=choices[(first+(swaps[kind]||0))%choices.length]
  return {kind,time,share,logged,choices,food}
 })
 const pending=planned.filter(x=>!x.logged.length&&x.food)
 const projected=totals([...meals,...pending.map(x=>({food:x.food,qty:1}))])
 const warnings=(['added','sodium'] as const).filter(k=>p.goals[k]&&(projected.facts[k]||0)>p.goals[k]!)

 return <details className="dayPlan">
 <summary><b>My daily plan</b><span>{minutes(today)} min · {fmt(today.reduce((v,x)=>v+x.kcal,0))} kcal burned</span><strong>Meals & activity</strong></summary>
 <div className="dash diary">
 <section className="card stack">
 <div className="row"><h2>Meal ideas</h2><button className="link" onClick={()=>open('scan')}>Check a label</button></div>
 <label>Plan meals for<input type="date" value={planDay} onChange={e=>{if(e.target.value){chooseDay(e.target.value);swap({})}}}/></label>
 <p>{fmt(facts.kcal)}{target?' / '+fmt(target):''} kcal logged{missing.includes('kcal')?' · partial':''}</p>
 <b>With these meals · {fmt(projected.facts.kcal)} kcal{projected.missing.includes('kcal')?' (partial)':''} · {fmt(projected.facts.protein)} g protein{projected.missing.includes('protein')?' (partial)':''}</b>
 {warnings.length>0&&<small>Plan exceeds your {warnings.map(k=>k==='added'?'added sugar':'sodium').join(' and ')} limit. Try swapping meals or adjusting portions.</small>}
 {limits.length>0&&<p className="hint">At or above your {limits.map(k=>k==='added'?'added sugar':'sodium').join(' and ')} limit. Try {limits.includes('sodium')?'unsalted ingredients':'unsweetened drinks'}.</p>}
 <small>Portions are estimates. Check ingredients, allergens and your care plan. Only listed exclusions and per-serving limits are screened.</small>
 {planned.map(({kind,time,share,logged,choices,food})=>{
  return <div className="planSlot" key={kind}>
  <div className="row"><b>{time} · {kind}</b><small>{target?'Guide '+Math.round(target*share)+' kcal':''}</small></div>
  {logged.length?<button className="link" disabled={planDay!==day} onClick={()=>open('Food diary')}>Logged · {logged.map(m=>m.food.name).join(', ')}</button>:food?<><h3>{food.name} · {fmt(food.facts.kcal)} kcal</h3>
  <small>{food.parts?.map(part=>fmt(part.quantity)+' × '+part.name+' ('+part.measure+')').join(' · ')}</small>
  <div className="row"><button className="link" disabled={planDay>stamp()} onClick={()=>open('add',{food,kind,time,day:planDay})}>{planDay>stamp()?'Upcoming':'Review & log'}</button>{choices.length>1&&<button className="soft" onClick={()=>swap({...swaps,[kind]:(swaps[kind]||0)+1})}>Swap</button>}</div></>:<button className="link" disabled={planDay>stamp()} onClick={()=>open('add',{kind,time,day:planDay})}>No match · Add your own meal</button>}
  </div>
 })}
 {!!pending.length&&<button className="solid" disabled={busy} onClick={async()=>{
  const updated=plans.filter(x=>x.day!==planDay||!pending.some(m=>m.kind===x.kind))
  if(await save({...d,plans:[...updated,...pending.map(x=>({day:planDay,kind:x.kind,name:x.food.name}))]},'Meal plan saved'))swap({})
 }}>Save meal plan</button>}
 </section>
 <div className="stack"><section className="card stack">
 <div className="row"><h2>{p.goal||'Build consistency'}</h2><button className="link" onClick={()=>open('profile')}>Edit plan</button></div>
 {left!==null&&p.target&&p.start?<><p>{showDay(p.start)} – {showDay(p.target)}</p>
 <progress max={Math.max(1,daysBetween(p.start,p.target))} value={Math.max(0,daysBetween(p.start,day))}/>
 <b>{left>0?left+' days until review':'Time to review your goals'}</b></>:<button className="link" onClick={()=>open('profile')}>Set a review date</button>}
 <div className="row"><b>Last 7 days</b><span>{week} / {weekly} min</span></div>
 <progress max={weekly} value={week}/>
 <div className="weekStrip">{Array.from({length:7},(_,i)=>{
 const date=shift(day,i-6)
 return <span title={date} key={date}>{new Date(date+'T12:00').toLocaleDateString('en',{weekday:'short'})}<b>{minutes(all.filter(x=>x.day===date))}</b></span>
 })}</div>
 <p>{week>=weekly?'Activity goal reached. Allow time for recovery.':p.goal==='Build strength'?'Try a strength session with rest between sets.':'Try a walk at a comfortable pace if you feel ready.'}</p>
 </section>
 <section className="card stack"><div className="row"><h2>Activity</h2><button className="solid" onClick={()=>open('activity')}>Log exercise</button></div>
 {today.map(x=><button key={x.id} className="line" onClick={()=>open('activity',x)}><b>{x.name}</b><span>{x.minutes} min · {x.kcal} kcal</span></button>)}
 <small>Exercise calories are estimates and don’t change your food goal.</small></section></div>
 </div></details>
}
