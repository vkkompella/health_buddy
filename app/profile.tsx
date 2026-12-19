'use client'
import {useState} from 'react'
import {FileText,Download,ChevronRight,Pencil,Trash2,Network,Plus,Check,RotateCcw} from 'lucide-react'
import {keys,fmt,unit,titles,stamp,showDay,nowTime,uid,reports,reportFile,labels,readingsFor,type ReportId,type Reading} from '@/lib/health'
import {Vital,measureUnit,readingText,Spark,type Screen,type Save} from './ui'

const types=['Weight','Blood pressure','Height'] as const
const reportIds=Object.keys(reports) as ReportId[]
export function ProfileView({d,open,day}:Screen){
 const p=d.profile
 return <div className="dash diary">
 <div className="stack"><section className="card stack">
 <div className="row"><div className="titleIcon"><span className="avatar">AM</span><div><h2>{p.name}</h2><small>Fictional profile · {p.age} years</small></div></div><button className="link" onClick={()=>open('profile')}><Pencil/> Edit</button></div>
 <div className="row rule"><span>Fitness goal</span><b>{p.goal}</b></div>
 <div className="row"><span>Eating habits</span><b>{p.habit||'Unspecified'}</b></div>
 <h3>Allergies & foods to avoid</h3><div className="chips">{p.avoid.map(a=><span className="tag danger" key={a}>{a}</span>)}{!p.avoid.length&&<small>None recorded</small>}</div>
 <div className="row"><h3>Report restrictions</h3><button className="link" onClick={()=>open('Reports')}>Review <ChevronRight/></button></div>
 <div className="chips">{d.rules.map(id=><span className="tag good" key={id}>{reports[id].label}</span>)}{!d.rules.length&&<small>None confirmed</small>}</div>
 </section>
 <section className="card stack"><div className="row"><h2>Daily goals</h2><button className="link" onClick={()=>open('profile')}>Edit goals</button></div>
 <div className="facts">{keys.map(k=><div key={k}>{titles[k]}<b>{fmt(p.goals[k])} {unit(k)}</b></div>)}</div></section></div>
 <div className="stack"><section className="card"><h2>Measurement history</h2>{types.map(t=><Vital key={t} d={d} open={open} type={t}/>)}<button className="dashed" onClick={()=>open('measure')}><Plus/>Add measurement</button></section>
 <section className="card stack"><h2>Demo settings</h2><p>Use sample values only. These checks cannot diagnose illness or guarantee that a food is safe.</p><button className="soft" onClick={()=>open('graph')}><Network/>My knowledge graph</button><button className="soft" onClick={()=>open('reset')}><RotateCcw/>Reset demo data</button></section></div>
 </div>
}
export function ReportView({d,open}:Screen){
 return <div className="stack"><div className="hint">Fictional samples only. Open a report here or download it and try a simulated upload. Keep real health records private.</div>
 <div className="dash">{reportIds.map(id=>{
 const r=reports[id]
 return <section className="card stack" key={id}><div className="row"><span className="bubble"><FileText/></span><span className={'tag '+(d.rules.includes(id)?'good':'')}>{d.rules.includes(id)?'Confirmed':d.reports.includes(id)?'Dismissed':'Sample report'}</span></div><div><h2>{r.name}</h2><small>{r.date} · Alex Morgan</small></div><p>{r.line}</p><div className="actions">
 <a className="soft inline" href={'data:text/plain;charset=utf-8,'+encodeURIComponent(reportFile(id))} download={'healthbuddy-'+id+'.txt'}><Download/>Sample file</a>
 <button className="solid" onClick={()=>open('report',id)}>Review</button></div></section>})}</div>
 <section className="card stack"><h2>How restrictions work</h2><p>Only a limit you confirm will affect a product check. You can dismiss it later. These examples are fictional and do not set clinical targets.</p></section></div>
}
export function HealthDialogs({d,open,name,arg,save}:Screen&{name:string,arg:any,save:Save}){
 const [avoid,setAvoid]=useState(d.profile.avoid),[extra,setExtra]=useState(''),[error,setError]=useState('')
 const [type,setType]=useState<Reading['type']>(arg?.type||'Weight')
 const [confirm,setConfirm]=useState(false)
 if(name==='profile')return <form className="stack" onSubmit={async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget)
 const goals={...d.profile.goals};for(const k of keys)goals[k]=Number(f.get(k))
 await save({...d,profile:{...d.profile,age:Number(f.get('age')),goal:String(f.get('goal')).trim(),habit:String(f.get('habit')).trim(),avoid,goals}},'Profile updated')
 }}>
 <div className="hint">Edit Alex’s fictional profile. Use sample values only.</div>
 <div className="pair"><label>Age<input name="age" required type="number" min={18} max={130} defaultValue={d.profile.age}/></label>
 <label>Fitness goal<input name="goal" required maxLength={105} defaultValue={d.profile.goal}/></label></div>
 <label>Eating habits<input name="habit" maxLength={150} defaultValue={d.profile.habit}/></label>
 <h3>Allergies & foods to avoid</h3>
 <div className="chips">{[...new Set([...labels,...avoid])].map(x=><button type="button" key={x} aria-pressed={avoid.includes(x)} className={'chip '+(avoid.includes(x)?'active':'')} onClick={()=>setAvoid(a=>a.includes(x)?a.filter(v=>v!==x):[...a,x])}>{avoid.includes(x)&&<Check size={14}/>}{x}</button>)}</div>
 <div className="inline"><input placeholder="Other ingredient (exact wording)" aria-label="Other ingredient" value={extra} maxLength={60} onChange={e=>setExtra(e.target.value)}/><button type="button" className="soft" disabled={!extra.trim()} onClick={()=>{setAvoid([...new Set([...avoid,extra.trim()])]);setExtra('')}}>Add</button></div>
 <h3>Daily goals</h3><div className="grid3">{keys.map(k=><label key={k}>{titles[k]} ({unit(k)})<input required type="number" min="0.1" step="any" max="100000" name={k} defaultValue={d.profile.goals[k]}/></label>)}</div>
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
 <div className="pair" key={type}><label>{type==='Blood pressure'?'Systolic':type} ({measureUnit(type)})<input name="value" type="number" step="0.1" min=".1" max="1000" defaultValue={arg?.value} required/></label>{type==='Blood pressure'&&<label>Diastolic (mmHg)<input name="low" type="number" min={1} max={500} defaultValue={arg?.low} required/></label>}</div>
 {error&&<small className="dangerText">{error}</small>}<small>Fictional measurements only.</small><div className="actions">{arg?.id&&<button className="link dangerText" type="button" onClick={async()=>{if(!confirm){setConfirm(true);return}if(await save({...d,readings:d.readings.filter(r=>r.id!==arg.id)},'Reading deleted'))open('trend',type)}}><Trash2/>{confirm?'Confirm deletion':'Delete'}</button>}<button className="solid">Save reading</button></div></form>
 if(name==='upload')return <div className="stack"><p>Choose an unmodified sample text file from the Reports page. The browser checks the file locally and only submits a recognized sample ID.</p><label>Sample report<input type="file" accept=".txt" onChange={async e=>{
  const file=e.target.files?.[0];if(!file)return
  const text=file.size<2048?(await file.text()).replace(/\r/g,''):''
  const match=reportIds.find(k=>text===reportFile(k))
  if(match)open('report',match);else setError('This file is not a Health Buddy sample. Download a sample file from Reports.')
 }}/></label>{error&&<div className="error">{error}</div>}</div>
 const id=arg as ReportId,r=reports[id]
 function toggle(accept:boolean){
 const rules=d.rules.filter(k=>k!==id);if(accept)rules.push(id)
 save({...d,rules,reports:[...new Set([...d.reports,id])]},accept?'Restriction confirmed':'Restriction dismissed')
 }
 return <div className="stack"><div className="box text">{reportFile(id)}</div><p>Apply this limit when checking a snack?</p><div className="hint">{r.label}</div>
 <div className="actions"><button className="soft" onClick={()=>toggle(false)}>Dismiss</button><button className="solid" onClick={()=>toggle(true)}>Confirm restriction</button></div></div>
}
