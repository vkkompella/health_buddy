'use client'
import {useEffect,useState,type ReactNode} from 'react'
import {LayoutDashboard,NotebookText,HeartPulse,Files,Plus,ChevronDown,Check,TriangleAlert,ScanBarcode,Settings2,History as Time,RotateCcw,Menu,X,Database,Utensils,Network,Leaf,Sparkles,ShieldCheck} from 'lucide-react'
import {type Data,type Reading,type Meal,type Scan,stamp,keys,unit,fmt,titles,showDay,readingsFor,totals,initials} from '@/lib/health'
import {type Screen,type Save,Home,DateBar,Dialog,History,Bars,MealList} from './ui'
import {Planner,ActivityForm} from './plan'
import {Discover} from './discover'
import {Plate} from './plate'
import {ProfileView,ReportView,HealthDialogs} from './profile'
import {MealDialog} from './meal'
import {Scanner,Result} from './scanner'
import {project,type Payment} from '@/lib/graph'

const nav=[['Overview',LayoutDashboard],['Food diary',NotebookText],['Health profile',HeartPulse],['Health records',Files]] as const
type Pop={name:string,arg?:any}
export default function Buddy({showPlus=false}:{showPlus?:boolean}){
 const [code,setCode]=useState('')
 async function activate(){
  setBusy(true);setErr('')
  try{
   const r=await fetch('/api/billing/activate',{method:'POST'})
   const result=await r.json() as {code?:string}
   if(!r.ok||!result.code)throw Error()
   setCode(result.code)
  }catch{setErr('Could not create a code. Refresh your Plus status and try again.')}finally{setBusy(false)}
 }
 const [d,setData]=useState<Data|null>(null),[version,setVersion]=useState(0)
 const [storage,setStorage]=useState(''),[vision,setVision]=useState(false)
 const [billing,setBilling]=useState(false),[plus,setPlus]=useState(false)
 const [payments,setPayments]=useState<Payment[]>([])
 const [day,setDay]=useState(''),[tab,setTab]=useState('Overview'),[menu,setMenu]=useState(false)
 const [pop,setPop]=useState<Pop|null>(showPlus?{name:'plus'}:null),[busy,setBusy]=useState(false),[err,setErr]=useState(''),[toast,setToast]=useState('')
 const [loadError,fail]=useState('')
 useEffect(()=>{
  let live=true;const today=stamp();setDay(today)
  fetch('/api/state?day='+today).then(async r=>{const res:any=await r.json();if(!r.ok)throw Error(res.error);return res}).then(x=>{
    if(!live)return
    setData(x.data);setVersion(x.version);setStorage(x.backend);setVision(x.vision);setPayments(x.payments||[]);setBilling(x.billing);setPlus(x.plus)
  }).catch(()=>fail('Could not load your profile. Check your connection and sign-in.'))
  return()=>{live=false}
 },[])
 useEffect(()=>{if(toast){const id=setTimeout(()=>setToast(''),3200);return()=>clearTimeout(id)}},[toast])
 useEffect(()=>{const end=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenu(false)};document.addEventListener('keydown',end);return()=>document.removeEventListener('keydown',end)},[])
 function open(name:string,arg?:any){
  setErr('');setMenu(false)
  if(nav.some(n=>n[0]===name)){setTab(name);setPop(null);window.scrollTo(0,0)}
  else setPop({name,arg})
 }
 function close(){if(!busy){setPop(null);setErr('')}}
 const save:Save=async(data,note='Changes saved')=>{
   if(busy)return false
   setBusy(true);setErr('')
   try{
    const r=await fetch('/api/state?day='+stamp(),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({version,data})})
    const x:any=await r.json()
    if(!r.ok){setErr(x.error);return false}
    setData(x.data||data);setVersion(x.version);setStorage(x.backend);setPop(showPlus&&!d?.consentedAt?{name:'plus'}:null);if(note)setToast(note)
    return true
   }catch{setErr('Could not confirm the save. Reload and check the record before retrying.');return false}finally{setBusy(false)}
 }
 if(!d)return <main className="loading"><img src="/favicon.svg" alt="" width={52}/><h2>Health Buddy</h2><p>{loadError||'Opening your dashboard…'}</p>{loadError&&<button className="solid" onClick={()=>location.reload()}>Try again</button>}</main>
 const view={d,day,open},meals=d.meals.filter(m=>m.day===day),total=totals(meals),n=pop?.name,a=pop?.arg
 if(!d.consentedAt)return <main className="wrap setup"><section className="card stack">
 <img src="/favicon.svg" alt="" width={44}/><h1>Set up your health profile</h1>
 <p>Add your food habits, goals, and anything you want Health Buddy to consider in a food check. You can add measurements and health records after setup.</p>
 <fieldset disabled={busy}><HealthDialogs {...view} name="profile" arg={null} save={save}/></fieldset>
 {busy&&<p role="status">Saving profile…</p>}{err&&<p className="error" role="alert">{err}</p>}
 </section></main>
 async function checkout(){
  setBusy(true);setErr('')
  try{
   const response=await fetch('/api/billing/checkout',{method:'POST'})
   const result=await response.json() as {error?:string,url?:string}
   if(!response.ok||!result.url){setErr(result.error||'Checkout unavailable.');return}
   window.location.assign(result.url)
  }catch{setErr('Could not open checkout. Try again.')}
  finally{setBusy(false)}
 }
 const greeting=new Date().getHours()<12?'Good morning':new Date().getHours()<17?'Good afternoon':'Good evening'
 let body:ReactNode=null,heading=''
 if(n==='activity'){heading=a?'Edit activity':'Log exercise';body=<ActivityForm d={d} day={day} save={save} entry={a}/>}
 else if(n==='nutrition'){heading='Daily nutrition';body=<div className="stack"><p>{showDay(day)} · {meals.length} entries</p><Bars d={d} day={day} details/>{total.missing.length>0&&<div className="hint">Partial totals exclude missing values. {meals.filter(m=>keys.some(k=>m.food.facts[k]==null)).map(m=>m.food.name).join(', ')}.</div>}<button className="soft" onClick={()=>open('profile')}>Edit nutrition goals</button></div>}
 else if(n==='history'){heading='Scan history';body=<History d={d} open={open} all/>}
 else if(n==='add'){heading=a?.id?'Edit meal':'Log a meal';body=<MealDialog {...view} initial={a} save={save} vision={vision}/>}
 else if(n==='scan'){heading='Food scanner';body=<Scanner {...view} previous={a} save={save}/>}
 else if(n==='result'){heading='Product check';body=<Result {...view} scan={a}/>}
 else if(n==='graph'){heading='My knowledge graph';body=<Graph d={d} payments={payments} storage={storage}/>}
 else if(n==='payments'){heading='Payment history';body=<div className="stack"><div className="hint">Only captured payments verified by Health Buddy appear here and in your knowledge graph.</div>{payments.length?payments.map(p=><div className="box" key={p.id}><b>₹{(p.amountPaise/100).toFixed(2)} · {p.currency}</b><small> {new Date(p.paidAt).toLocaleDateString()} · {p.id}</small></div>):<p>No verified payments linked to this account yet.</p>}<button className="soft" onClick={()=>open('plus')}>View Plus plan</button></div>}
 else if(n==='plus'){heading='Health Buddy Plus';body=<div className="stack plusOffer">
  <div className="plusPrice"><span><Sparkles/> Plus plan</span><strong>₹30 <small>/ month</small></strong></div>
  <p>Personalize your food checks with your health profile, goals, food habits, and saved history.</p>
  <div className="plusFeatures"><span><Check/> Profile-based ingredient checks</span><span><Check/> Custom goals and meal history</span><span><Check/> Your own knowledge graph</span></div>
  <span><Check/> Plan up to seven servings per swap with a combined shopping list</span>
  <div className="hint"><ShieldCheck/> {plus?'Your Plus subscription is active.':billing?'Razorpay will bill ₹30 monthly for 12 cycles. Return here after payment to check activation.':'Automatic subscription checkout is unavailable.'}</div>
  {billing&&!plus&&<button className="solid" onClick={checkout}>Continue to Razorpay</button>}
  {!plus&&<button className="soft" onClick={()=>location.reload()}>Refresh payment status</button>}
  {plus&&<><button className="solid" onClick={activate}>Create Sprout activation code</button>
   {code&&<label>Paste into Sprout within 10 minutes. Keep this single-use code private.
    <input readOnly value={code} onFocus={e=>e.target.select()}/>
    <button className="soft" onClick={()=>navigator.clipboard.writeText(code).then(()=>setErr(''),()=>setErr('Select and copy the code manually.'))}>Copy code</button></label>}</>}
  <button className="link" onClick={()=>open('payments')}>Payment history</button>
 </div>}
 else if(n){heading=({profile:'Edit health profile',measure:a?.id?'Edit measurement':'Add measurement',trend:a+' history',record:a?.id?'Edit health record':'Add health record'} as Record<string,string>)[n]||'Health profile'
 body=<HealthDialogs {...view} name={n} arg={a} save={save}/>}
 return <>
 <header><div className="wrap header">
 <button className="logo" onClick={()=>open('Overview')}><img src="/favicon.svg" alt="" width="38" height="38"/>Health Buddy</button>
 <nav>{nav.map(([name,Icon])=><button className={tab===name?'active':''} aria-current={tab===name?'page':undefined} onClick={()=>open(name)} key={name}><Icon/>{name}</button>)}</nav>
 <div className="person"><button className="upgrade" onClick={()=>open('plus')}><Sparkles/> {plus?'Plus':'Upgrade'}</button><button className="account" aria-expanded={menu} aria-label="Profile menu" onClick={()=>setMenu(!menu)}><span className="avatar">{initials(d.profile.name)}</span><span><b>{d.profile.name}</b><small>{plus?'Plus member':'Health profile'}</small></span><ChevronDown/></button>
 {menu&&<><button aria-label="Close menu" className="shield" onClick={()=>setMenu(false)}/><div className="menu">
 <button onClick={()=>open('profile')}><Settings2/>Edit health profile</button>
 <button onClick={()=>open('history')}><Time/>Scan history</button>
 <button onClick={()=>open('graph')}><Network/>My knowledge graph</button>
 <button onClick={()=>open('payments')}><Database/>Payment history</button>
 <button onClick={()=>open('plus')}><Sparkles/> Upgrade to Plus · ₹30</button>
 <small>{storage} · {vision?'Cloud help available':'On-device only'}</small></div></>}</div>
 </div></header>
 <main className="wrap">
 <div className="top"><h1>{tab==='Overview'?<>{greeting}, {d.profile.name.split(/\s+/)[0]}<span className="green">!</span></>:tab}</h1>
 <div className="tools">{(tab==='Overview'||tab==='Food diary')&&<DateBar day={day} setDay={setDay}/>}
 {tab==='Overview'?<button className="solid" onClick={()=>open('add')}><Plus/>Log meal</button>:tab==='Food diary'?<><button className="soft" onClick={()=>open('scan')}><ScanBarcode/>Scan</button><button className="solid" onClick={()=>open('add')}><Plus/>Log meal</button></>:tab==='Health profile'?<button className="solid" onClick={()=>open('measure')}><Plus/>Add measurement</button>:<button className="solid" onClick={()=>open('record')}><Plus/>Add health record</button>}</div></div>
 <div hidden={tab!=='Overview'}><Plate {...view} plus={plus}/></div>
 {tab==='Overview'?<><Discover {...view}/><Planner key={day} {...view} save={save} busy={busy}/>{!pop&&err&&<p className="error" role="alert">{err}</p>}<Home {...view}/></>:tab==='Food diary'?<div className="dash diary"><section className="card"><div className="row"><h2>Meals</h2><span className="muted">{fmt(total.facts.kcal)} kcal{total.missing.includes('kcal')?' · partial':''}</span></div><MealList meals={meals} open={open}/><button className="dashed" onClick={()=>open('add',{mode:'Recipe'})}><Plus/>Create recipe</button></section>
 <section className="card stack"><div className="row"><h2>Daily goals</h2><button className="link" onClick={()=>open('profile')}>Edit goals</button></div><Bars d={d} day={day} details/>{total.missing.length>0&&<small>Missing values are excluded from partial totals.</small>}</section>
 <section className="card"><div className="row"><h2>Saved recipes</h2><button className="link" onClick={()=>open('add',{mode:'Recipe'})}>New recipe</button></div>
 {d.recipes.length?d.recipes.map(f=><button key={f.id} className="line" onClick={()=>open('add',{food:f})}><div><b>{f.name}</b><small>{f.parts?.length} ingredients · {f.yield} servings</small></div><Plus/></button>):<p className="empty">Create a recipe to reuse it here.</p>}</section><section className="card"><div className="row"><h2>Recent scans</h2><button className="link" onClick={()=>open('history')}>View history</button></div><History d={d} open={open}/></section></div>:tab==='Health profile'?<ProfileView {...view}/>:<ReportView {...view}/>}
 <footer><span>Food checks are informational. Verify the product label.</span><button onClick={()=>open('graph')}><Database/>{storage}</button></footer>
 </main>
 {pop&&<Dialog key={n} name={heading} close={close} wide={n==='scan'||n==='add'||n==='graph'}><fieldset disabled={busy}>{body}</fieldset>{busy&&<p role="status">Saving…</p>}{err&&<p className="error" role="alert">{err}</p>}</Dialog>}
 {toast&&!pop&&<div className="toast" role="status"><Check/>{toast}</div>}
 </>
}
function Graph({d,payments,storage}:{d:Data,payments:Payment[],storage:string}){
 const graph=project(d,payments),[filter,set]=useState('All links')
 const label=(id:string)=>{if(id==='me')return d.profile.name
 const x=graph.nodes.find(n=>n.key===id)?.props
 return String(x?.name??(x?.type+' · '+x?.value+(x?.low?'/'+x.low:'')+' '+x?.unit))}
 return <div className="stack"><div className="hint">{storage==='Neo4j'?'Saved in Neo4j Aura.':'Graph sync is pending.'} {graph.nodes.length+1} nodes · {graph.edges.length} relationships · {payments.length} verified payments.</div>
 <select value={filter} aria-label="Filter relationships" onChange={e=>set(e.target.value)}>{['All links',...new Set(graph.edges.map(e=>e.type))].map(x=><option key={x}>{x}</option>)}</select>
 <div className="connections">{graph.edges.filter(e=>filter==='All links'||e.type===filter).map((e,i)=><div key={i}><span>{label(e.from)}</span><code>{e.type}</code><span>{label(e.to)}</span></div>)}</div></div>
}
