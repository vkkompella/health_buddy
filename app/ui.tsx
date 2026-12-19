'use client'
import {useEffect,useRef,type ReactNode} from 'react'
import {X,Flame,Utensils,ChevronLeft,ChevronRight,CalendarDays,Plus,ArrowUpRight,Scale,HeartPulse,ArrowDownRight,ArrowUp,ChevronRight as Next,ScanBarcode,ClipboardList,ScanLine,Salad} from 'lucide-react'
import {type Data,type Meal,type Reading,type Key,type Scan,fmt,titles,unit,shift,stamp,readingsFor,totals} from '@/lib/health'

export type Save=(d:Data,note?:string,reset?:boolean)=>Promise<boolean>
export type Open=(name:string,arg?:any)=>void
export type Screen={d:Data,day:string,open:Open}
export const colors:Record<Key,string>={protein:'#8065d7',carbs:'#e7a039',fat:'#ed8468',sugar:'#3aa1a6',sodium:'#5782cb',kcal:'#16855e',added:'#709ec3'}
export function Dialog({name,children,close,wide=false}:{name:string,children:ReactNode,close:()=>void,wide?:boolean}){
 const el=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const node=el.current!;node.showModal();document.body.style.overflow='hidden';return()=>{node.close();document.body.style.overflow=''}},[])
 return <dialog className={wide?'wide':''} aria-label={name} ref={el} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===el.current)close()}}>
 <div className="dlg"><div className="row dhead"><h2>{name}</h2><button type="button" className="icon" aria-label="Close" onClick={close}><X/></button></div>{children}</div></dialog>
}
export function DateBar({day,setDay}:{day:string,setDay:(v:string)=>void}){
 const input=useRef<HTMLInputElement>(null)
 return <div className="datebar">
 <button className="icon" aria-label="Previous day" onClick={()=>setDay(shift(day,-1))}><ChevronLeft/></button>
 <button className="date" onClick={()=>input.current?.showPicker()}><CalendarDays/>{day===stamp()?'Today, ':''}{new Date(day+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</button>
 <input ref={input} aria-label="Select date" type="date" max={stamp()} value={day} onChange={e=>e.target.value&&setDay(e.target.value)} />
 <button className="icon" disabled={day>=stamp()} aria-label="Next day" onClick={()=>setDay(shift(day,1))}><ChevronRight/></button>
 </div>
}
export const clock=(time:string)=>(Number(time.slice(0,2))%12||12)+time.slice(2)+(Number(time.slice(0,2))<12?' AM':' PM')
export function Bars({d,day,details=false}:{d:Data,day:string,details?:boolean}){
 const {facts,missing}=totals(d.meals.filter(m=>m.day===day))
 const list:Key[]=details?['kcal','protein','carbs','fat','sugar','added','sodium']:['protein','carbs','fat','sugar']
 return <div className="bars">{list.map(k=>{
 const target=d.profile.goals[k], value=facts[k]??0
 return <div key={k}><div className="row barText"><span>{titles[k]}{missing.includes(k)&&<small> · partial</small>}</span><span><b>{fmt(facts[k])}</b> {target!=null&&<> / {fmt(target)}</>} {unit(k)}</span></div><div className="rail" style={{background:colors[k]+'22'}}><div style={{width:Math.min(100,target?value/target*100:0)+'%',background:colors[k]}}/></div></div>
 })}</div>
}
export function Nutrition({d,day,open}:Screen){
 const {facts,missing}=totals(d.meals.filter(m=>m.day===day)),target=d.profile.goals.kcal
 const fraction=Math.min(1,target?(facts.kcal??0)/target:0)
 return <section className="card nutrition">
 <div className="row"><h2>Daily nutrition</h2><button className="link" onClick={()=>open('nutrition')}>View details <Next/></button></div>
 <div className="nutrow"><button className="calring" onClick={()=>open('nutrition')} aria-label="See calorie totals">
 <svg viewBox="0 0 190 190" className="ring" aria-hidden><circle cx="95" cy="95" r="83" fill="none" stroke="#e5f2eb" strokeWidth="15"/><circle cx="95" cy="95" r="83" fill="none" stroke="#198561" strokeWidth="15" pathLength="100" strokeDasharray={fraction*100+' 100'} strokeLinecap="round" transform="rotate(-90 95 95)"/></svg>
 <Flame fill="#e1f5db"/><strong>{fmt(facts.kcal)}</strong><span>{target!=null?`of ${fmt(target)} kcal`:"kcal"}</span><small>{missing.includes('kcal')?'Partial total':target==null?'No goal set':fmt(Math.abs(target-(facts.kcal??0)))+((facts.kcal??0)>target?' over':' left')}</small></button>
 <Bars d={d} day={day}/></div></section>
}
export function MealList({meals,open,summary=false}:{meals:Meal[],open:Open,summary?:boolean}){
 return <div className="mealList">{meals.length===0?<div className="empty"><Salad/><p>No meals logged yet.</p><button className="link" onClick={()=>open('add')}>Log a meal</button></div>:
 meals.slice().sort((a,b)=>a.time.localeCompare(b.time)).slice(0,summary?4:undefined).map(m=>
 <button className="meal" key={m.id} onClick={()=>open('add',m)}>
 {m.food.img?<img src={'/'+m.food.img+'.jpg'} alt="" />:<span className="foodIcon"><Utensils/></span>}
 <span className="mealName"><b>{m.food.name}</b><small>{m.kind} <i>·</i> {clock(m.time)}{!summary&&' · '+fmt(m.qty)+' × '+m.food.measure}</small></span>
 <span className="kc">{fmt(m.food.facts.kcal==null?undefined:m.food.facts.kcal*m.qty)} <small>kcal</small></span><Next className="go"/></button>)}</div>
}
export function Spark({list,color='#168360',large=false,low=false}:{list:Reading[],color?:string,large?:boolean,low?:boolean}){
 const vs=list.map(r=>low?r.low!:r.value)
 const min=Math.min(...vs),max=Math.max(...vs)
 const h=large?125:46,w=large?450:132
 const xy=vs.map((v,i)=>[5+(w-10)*(vs.length===1?.5:i/(vs.length-1)),max===min?h/2:h-7-(v-min)/(max-min)*(h-15)])
 const gid='grad'+color.substring(1)+(large?'big':'')+(low?'low':'')
 if(!list.length)return null
 const line=xy.map(([x,y],i)=>{if(i===0)return 'M'+x+' '+y;const [a,b]=xy[i-1],mid=(a+x)/2;return 'C'+mid+' '+b+' '+mid+' '+y+' '+x+' '+y}).join(' ')
 return <svg role="img" aria-label="Measurement trend" className={large?'bigSpark':'spark'} viewBox={'0 0 '+w+' '+h} preserveAspectRatio="none">
 <defs><linearGradient id={gid} x2="0" y2="1"><stop stopColor={color} stopOpacity=".19"/><stop offset="1" stopColor={color} stopOpacity="0"/></linearGradient></defs>
 <path d={line+' L'+(w-5)+' '+h+' H5 Z'} fill={'url(#'+gid+')'}/><path d={line} stroke={color} strokeWidth={large?3:2.2} fill="none" strokeLinecap="round"/>{xy.map(([x,y],i)=>large||i===vs.length-1?<circle key={i} cx={x} cy={y} r="3.3" fill={color}><title>{list[i].when.slice(0,10)+' · '+fmt(vs[i])}</title></circle>:null)}</svg>
}
export const measureUnit=(type:Reading['type'])=>type==='Weight'?'kg':type==='Height'?'cm':type==='Blood glucose'?'mg/dL':'mmHg'
export const readingText=(r?:Reading)=>r?fmt(r.value)+(r.low?'/'+fmt(r.low):''):'—'
export function Vital({d,type,open}:{d:Data,type:Reading['type'],open:Open}){
 const list=readingsFor(d,type),r=list.at(-1),delta=r&&list.length>1?r.value-list[0].value:0
 const pressure=type==='Blood pressure'
 return <button className="vital" onClick={()=>open('trend',type)}>
 <span className={'bubble '+(pressure?'pink':'')} >{pressure?<HeartPulse/>:<Scale/>}</span>
 <span className="vitalText"><small>{type}</small><span><b>{readingText(r)}</b> <small>{measureUnit(type)}</small></span>{!!delta&&<small className="delta">{delta>0?<ArrowUp/>:<ArrowDownRight/>}{fmt(Math.abs(delta))} {pressure?'systolic':measureUnit(type)} since start</small>}</span>
 {list.length>0&&<Spark list={list} color={pressure?'#ec796f':'#218768'}/>}<Next className="go"/>
 </button>
}
export function History({d,open,all=false}:{d:Data,open:Open,all?:boolean}){
 return <div className="history">{d.checks.length===0?<div className="empty"><ScanBarcode/>Check your first package to see it here.</div>:d.checks.slice(0,all?undefined:3).map(s=><button key={s.id} className="line" onClick={()=>open('result',s)}><div><b>{s.food.name}</b><small>{s.day} · {s.food.measure}</small></div><Status s={s}/></button>)}</div>
}
export function Status({s}:{s:Scan}){return <span className={'tag '+(s.result==='Avoid'?'danger':s.result==='No listed conflicts'?'good':'warn')}>{s.result}</span>}
export function Home({d,day,open}:Screen){
 const meals=d.meals.filter(m=>m.day===day)
 return <div className="dash">
 <Nutrition d={d} day={day} open={open}/>
 <section className="hero"><div className="heroWords"><div className="heroMark"><ScanLine/></div><h2>Food scanner</h2><p>Check ingredients against your health profile.</p><button className="solid" onClick={()=>open('scan')}><ScanBarcode/> Scan product</button></div></section>
 <section className="card today"><div className="row"><h2>{day===stamp()?'Today’s meals':'Meals'}</h2><button className="link" onClick={()=>open('Food diary')}>View diary <Next/></button></div>
 <MealList meals={meals} open={open} summary/>
 {meals.length>0&&<button className="dashed" onClick={()=>open('add')}><Plus/> Log a meal</button>}</section>
 <section className="card snapshot"><div className="row"><h2>Health snapshot</h2><button className="link" onClick={()=>open('Health profile')}>View profile <Next/></button></div>
 <Vital d={d} type="Weight" open={open}/><Vital d={d} type="Blood pressure" open={open}/>
 <button className="dashed" onClick={()=>open('measure')}><Plus/>Add measurement</button></section>
 {d.checks.length>0&&<section className="card scanHistory"><div className="row"><h2>Recent checks</h2><button className="link" onClick={()=>open('history')}>View history <Next/></button></div><History d={d} open={open}/></section>}
 </div>
}
