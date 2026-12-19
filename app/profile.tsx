'use client'
import {useState} from 'react'
import {FileText,Pencil,Trash2,Network,Plus,Check} from 'lucide-react'
import {shift,keys,fmt,unit,titles,stamp,showDay,nowTime,uid,labels,readingsFor,initials,type HealthRecord,type Key,type Reading} from '@/lib/health'
import {Vital,measureUnit,readingText,Spark,type Screen,type Save} from './ui'

const types=['Weight','Blood pressure','Height','Blood glucose'] as const
const examples={'Weight':70,'Height':170,'Blood pressure':115,'Blood glucose':90}
const reference={kcal:2000,protein:50,carbs:275,fat:78,sodium:2300,added:50,sugar:undefined}
export function ProfileView({d,open,day}:Screen){
 const p=d.profile
 return <div className="dash diary">
 <div className="stack"><section className="card stack">
 <div className="row"><div className="titleIcon"><span className="avatar">{initials(p.name)}</span><div><h2>{p.name}</h2>{p.age&&<small>{p.age} years</small>}</div></div><button className="link" onClick={()=>open('profile')}><Pencil/> Edit</button></div>
 <div className="row rule"><span>Fitness goal</span><b>{p.goal||"Unspecified"}</b></div>
 <div className="row"><span>Eating habits</span><b>{p.habit||'Unspecified'}</b></div>
 <h3>Allergies & foods to avoid</h3><div className="chips">{p.avoid.map(a=><span className="tag danger" key={a}>{a}</span>)}{!p.avoid.length&&<small>None recorded</small>}</div>
 <h3>Health concerns</h3><p>{p.conditions.join(', ')||'None recorded'}</p>
 </section>
 <section className="card stack"><div className="row"><h2>Daily goals</h2><button className="link" onClick={()=>open('profile')}>Edit goals</button></div>
 <div className="facts">{keys.map(k=><div key={k}>{titles[k]}<b>{fmt(p.goals[k])} {unit(k)}</b></div>)}</div></section></div>
 <div className="stack"><section className="card"><h2>Measurement history</h2>{types.map(t=><Vital key={t} d={d} open={open} type={t}/>)}<button className="dashed" onClick={()=>open('measure')}><Plus/>Add measurement</button></section>
 <section className="card stack"><h2>Your data</h2><button className="soft" onClick={()=>open('graph')}><Network/>My knowledge graph</button></section></div>
 </div>
}
export function ReportView({d,open}:Screen){
 return <section className="card stack"><h2>Health records</h2><p>Add your own notes and any nutrition limits you already follow.</p>
 {d.records.length?d.records.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(record=>
 <button className="line" key={record.id} onClick={()=>open('record',record)}><div><b>{record.title}</b><small>{showDay(record.date)}</small></div><FileText/></button>):<p>No health records yet.</p>}</section>
}
export function HealthDialogs({d,open,name,arg,save}:Screen&{name:string,arg:any,save:Save}){
 const [avoid,setAvoid]=useState(d.profile.avoid),[extra,setExtra]=useState(''),[error,setError]=useState('')
 const [type,setType]=useState<Reading['type']>(arg?.type||'Weight')
 const [confirm,setConfirm]=useState(false)
 if(name==='profile')return <form className="stack" onSubmit={async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget)
 const goals=Object.fromEntries(keys.flatMap(key=>f.get(key)?[[key,Number(f.get(key))]]:[]))
 const conditions=[...new Set(String(f.get('conditions')).split(',').map(x=>x.trim()).filter(Boolean))]
 if(conditions.length>30||conditions.some(x=>x.length>120)){setError('Use up to 30 health concerns with 120 characters each.');return}
 await save({...d,consentedAt:d.consentedAt||new Date().toISOString(),profile:{weekly:Number(f.get('weekly')),target:String(f.get('target')),start:d.profile.target===f.get('target')?d.profile.start||stamp():stamp(),name:String(f.get('name')).trim(),age:f.get('age')?Number(f.get('age')):undefined,goal:String(f.get('goal')).trim(),habit:String(f.get('habit')).trim(),conditions,avoid,goals}},'Profile saved')
 }}>
 <label>Display name<input name="name" maxLength={120} required defaultValue={d.profile.name} autoComplete="nickname"/></label>
 <div className="pair"><label>Age<input name="age" type="number" min={18} max={130} defaultValue={d.profile.age}/></label>
 <label>Fitness goal<input list="focus" name="goal" maxLength={105} defaultValue={d.profile.goal||'Build consistency'}/></label></div>
 <datalist id="focus">{['Build consistency','Improve endurance','Build strength','Manage weight'].map(x=><option key={x}>{x}</option>)}</datalist>
 <div className="pair"><label>Review date<input type="date" required name="target" min={d.profile.target&&d.profile.target<stamp()?d.profile.target:stamp()} defaultValue={d.profile.target||shift(stamp(),56)}/></label>
 <label>Active minutes / week<input type="number" name="weekly" required min="1" max="10080" step="1" defaultValue={d.profile.weekly??150}/></label></div>
 <small>Choose a review date to start a new timeline. Adjust the activity goal to your ability.</small>
 <datalist id="diet">{['Balanced','Vegetarian','Vegan'].map(x=><option key={x}>{x}</option>)}</datalist>
 <label>Eating habits<input list="diet" name="habit" maxLength={150} defaultValue={d.profile.habit||'Balanced'}/></label>
 <label>Health concerns <small>Optional, separated by commas</small><input name="conditions" maxLength={1000} defaultValue={d.profile.conditions.join(", ")}/></label>
 <h3>Allergies & foods to avoid</h3>
 <div className="chips">{[...new Set([...labels,...avoid])].map(x=><button type="button" key={x} aria-pressed={avoid.includes(x)} className={'chip '+(avoid.includes(x)?'active':'')} onClick={()=>setAvoid(a=>a.includes(x)?a.filter(v=>v!==x):[...a,x])}>{avoid.includes(x)&&<Check size={14}/>}{x}</button>)}</div>
 <div className="inline"><input placeholder="Other ingredient (exact wording)" aria-label="Other ingredient" value={extra} maxLength={60} onChange={e=>setExtra(e.target.value)}/><button type="button" className="soft" disabled={!extra.trim()} onClick={()=>{setAvoid([...new Set([...avoid,extra.trim()])]);setExtra('')}}>Add</button></div>
 <h3>Daily goals</h3><small>Editable label references for adults. Sodium and added sugar are limits. Leave any field blank to skip it. Use your own care plan for medical needs.</small><div className="grid3">{keys.map(k=><label key={k}>{titles[k]} ({unit(k)})<input type="number" min="0.1" step="any" max="100000" name={k} defaultValue={d.profile.goals[k]??(!d.consentedAt?reference[k]:undefined)}/></label>)}</div>
 {error&&<p className="error" role="alert">{error}</p>}
 {!d.consentedAt&&<label className="check"><input type="checkbox" required/>I agree to store the information I enter with my signed-in account in Health Buddy and its Neo4j database. Enter only your own information. Leave out documents and records covered by HIPAA.</label>}
 <button className="solid">Save profile</button></form>
 if(name==='trend'){
 const entries=readingsFor(d,arg)
 return <div className="stack"><div className="row"><h2>{readingText(entries.at(-1))} {measureUnit(arg)}</h2><button className="link" onClick={()=>open('measure',{type:arg})}><Plus/>Add reading</button></div>
 {entries.length>0?<><Spark list={entries} large/>{arg==='Blood pressure'&&<><small>Systolic above · Diastolic below</small><Spark large low list={entries} color="#e17567"/></>}<div>{entries.reverse().map(r=><button key={r.id} className="line" onClick={()=>open('measure',r)}><div><b>{readingText(r)} {measureUnit(arg)}</b><small>{showDay(r.when.slice(0,10))} · {r.when.slice(11)}</small></div><Pencil/></button>)}</div></>:<p>No readings yet</p>}</div>
 }
 if(name==='measure')return <form className="stack" onSubmit={async e=>{
   e.preventDefault();const f=new FormData(e.currentTarget),value=Number(f.get('value')),low=Number(f.get('low'))
   if(type==='Blood pressure'&&value<=low){setError('Systolic must be above diastolic.');return}
   const entry:Reading={when:String(f.get('when')),id:arg?.id||uid(),type,value,...(low?{low}:{})}
   if(await save({...d,readings:[...d.readings.filter(r=>r.id!==entry.id),entry]},'Reading saved'))open('trend',type)
 }}>
 <label>Measurement<select disabled={!!arg?.id} value={type} onChange={e=>setType(e.target.value as Reading['type'])}>{types.map(t=><option key={t}>{t}</option>)}</select></label>
 <label>Date and time<input name="when" required type="datetime-local" max={stamp()+'T'+nowTime()} defaultValue={arg?.when||stamp()+'T'+nowTime()}/></label>
 {!arg?.id&&<div key={'verify'+type}><small>Example only. Enter your measured values before saving.</small><label className="check"><input type="checkbox" required/>I confirm this is my reading</label></div>}
 <div className="pair" key={type}><label>{type==='Blood pressure'?'Systolic':type} ({measureUnit(type)})<input name="value" type="number" step="0.1" min=".1" max="1000" defaultValue={arg?.value??examples[type]} required/></label>{type==='Blood pressure'&&<label>Diastolic (mmHg)<input name="low" type="number" min={1} max={500} defaultValue={arg?.low??75} required/></label>}</div>
 {error&&<small className="dangerText">{error}</small>}<div className="actions">{arg?.id&&<button className="link dangerText" type="button" onClick={async()=>{if(!confirm){setConfirm(true);return}if(await save({...d,readings:d.readings.filter(r=>r.id!==arg.id)},'Reading deleted'))open('trend',type)}}><Trash2/>{confirm?'Confirm deletion':'Delete'}</button>}<button className="solid">Save reading</button></div></form>
 if(name!=='record')return null
 const record=arg as HealthRecord|undefined
 return <form className="stack" onSubmit={async e=>{
   e.preventDefault()
   const form=new FormData(e.currentTarget)
   const nutrient=String(form.get('nutrient')) as Key|''
   const limit=Number(form.get('limit'))
   if(Boolean(nutrient)!==(limit>0)){setError('Enter both a nutrient and a limit, or leave both blank.');return}
   const entry:HealthRecord={id:record?.id||uid(),date:String(form.get('date')),title:String(form.get('title')).trim(),notes:String(form.get('notes')).trim(),...(nutrient?{nutrient,limit}:{})}
   await save({...d,records:[...d.records.filter(x=>x.id!==entry.id),entry]},'Health record saved')
 }}>
 <label>Title<input name="title" required maxLength={120} defaultValue={record?.title}/></label>
 <label>Date<input name="date" type="date" max={stamp()} required defaultValue={record?.date||stamp()}/></label>
 <label>Notes<textarea name="notes" rows={3} maxLength={2000} defaultValue={record?.notes}/></label>
 <div className="pair"><label>Nutrient (optional)<select name="nutrient" defaultValue={record?.nutrient||''}><option value="">None</option>{keys.map(k=><option key={k} value={k}>{titles[k]} ({unit(k)})</option>)}</select></label>
 <label>Limit per serving<input name="limit" type="number" min="0.1" max="100000" step="any" defaultValue={record?.limit}/></label></div>
 {error&&<p className="error" role="alert">{error}</p>}
 <div className="actions">{record&&<button className="link dangerText" type="button" onClick={()=>{if(!confirm){setConfirm(true);return}void save({...d,records:d.records.filter(x=>x.id!==record.id)},'Health record deleted')}}><Trash2/>{confirm?'Confirm deletion':'Delete'}</button>}<button className="solid">Save record</button></div>
 </form>
}
