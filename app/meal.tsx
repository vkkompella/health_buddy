'use client'
import {useState} from 'react'
import {Plus,ChevronRight,Check,Camera,Trash2,X} from 'lucide-react'
import {foods,kinds,fmt,uid,nowTime,recipe,totals,type Meal,type Food,type Kind,type Facts} from '@/lib/health'
import {type Screen,type Save} from './ui'
import {Capture,Numbers,classify} from './capture'

function Photo({choose,vision,all}:{choose:(x:Food|string)=>void,vision:boolean,all:Food[]}){
 const [photo,setPhoto]=useState(''),[busy,setBusy]=useState(''),[note,setNote]=useState(''),[names,setNames]=useState<string[]>([])
 const [confirm,setConfirm]=useState(false)
 return <div className="stack">
 <small>Frame one dish at a time. Use food-only images. Suggestions are estimates and cannot identify every ingredient or allergen.</small>
 <Capture busy={!!busy} usePhoto={async c=>{
 setNames([]);setNote('');setConfirm(false);setBusy('Identifying food on your device…')
 const small=document.createElement('canvas'),ratio=Math.min(1,800/Math.max(c.width,c.height))
 small.width=c.width*ratio;small.height=c.height*ratio;small.getContext('2d')!.drawImage(c,0,0,small.width,small.height)
 setPhoto(small.toDataURL('image/jpeg',.83))
 try{const suggestions=await classify(c);setNames(suggestions);if(!suggestions.length)setNote('No confident match. Try a closer photo or enter the food manually.')}
 catch{setNote('The on-device model could not read this image. Try search or manual entry.')}finally{setBusy('')}
 }}/>
 {photo&&<><img className="photo" src={photo} alt="Selected meal"/>{busy&&<p role="status">{busy}</p>}{note&&<p className="notice">{note}</p>}
 {names.length>0&&<><h3>Select one food to review</h3><div className="chips">{names.map(x=>{
 const match=all.find(f=>f.name.toLowerCase()===x.toLowerCase()||x.length>3&&f.name.toLowerCase().includes(x.toLowerCase()))
 return <button className="chip" key={x} onClick={()=>choose(match||x)}>{x}{match?' · '+match.name:''}</button>})}</div></>}
 {!busy&&(vision?(confirm?<div className="hint stack"><p>Send only the food image shown above to OpenAI Vision for more suggestions? Your profile, reports and diary stay out of the request. OpenAI may retain data for abuse monitoring.</p><div className="actions"><button className="soft" onClick={()=>setConfirm(false)}>Keep local</button><button className="solid" onClick={async()=>{
 setConfirm(false);setBusy('Asking OpenAI Vision…')
 try{const r=await fetch('/api/vision',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({photo,consent:true})});const x:any=await r.json()
 if(!r.ok||!x.names?.length)throw Error()
 setNames(Array.from(new Set<string>([...x.names,...names])));setNote('Review suggestions before logging.')
 }catch{setNote('Cloud analysis unavailable. You can still use local results.')}finally{setBusy('')}
 }}>Send this image</button></div></div>:<button className="soft" onClick={()=>setConfirm(true)}>Try OpenAI Vision</button>):<small>On-device only · OpenAI Vision isn’t connected.</small>)}</>}
 </div>
}
export function MealDialog({d,day,initial,save,vision}:Screen&{initial?:Partial<Meal>&{mode?:string},save:Save,vision:boolean}){
 const [mode,setMode]=useState(initial?.mode||'Search'),[selected,pick]=useState<Food|undefined>(initial?.food),[q,query]=useState('')
 const [qty,amount]=useState(String(initial?.qty||1)),[kind,meal]=useState<Kind>(initial?.kind||(['Breakfast','Lunch','Dinner','Snack'] as const)[new Date().getHours()<11?0:new Date().getHours()<15?1:new Date().getHours()<18?3:2])
 const [time,setTime]=useState(initial?.time||nowTime()),[title,name]=useState(''),[measure,size]=useState('serving'),[facts,change]=useState<Facts>({})
 const [portion,count]=useState('4'),[parts,items]=useState<Array<{food:Food,qty:number}>>([]),[remove,request]=useState(false),[pendingRecipe,pending]=useState(false)
 const [ingredients,setIngredients]=useState(initial?.food?.ingredients||''),[verified,verify]=useState(false)
 const all=[...d.recipes,...foods],list=all.filter(f=>f.name.toLowerCase().includes(q.toLowerCase()))
 const adding=!!initial?.id
 const recipeMode=mode==='Recipe'
 const create=()=>recipe(title.trim(),parts,+portion)
 const createValid=!!title.trim()&&+portion>0&&parts.length>0&&parts.every(p=>p.qty>0)
 const valid=selected&&+qty>0&&time&&verified
 function select(f:Food){pick(f);verify(false);amount('1');setIngredients(f.ingredients||f.parts?.map(p=>p.name).join(', ')||'')}
 function choose(x:Food|string){if(typeof x==='string'){name(x);setMode('Manual')}else select(x)}
 const getList=()=> <><input type="search" aria-label="Search foods" placeholder="Search foods and recipes" value={q} onChange={e=>query(e.target.value)}/><div className="list">{list.map(f=><button key={f.id} className="line" onClick={()=>{if(recipeMode){items([...parts,{food:f,qty:1}]);query('')}else select(f)}}><div><b>{f.name}</b><small>{f.measure} · {fmt(f.facts.kcal)} kcal</small></div>{recipeMode?<Plus/>:<ChevronRight/>}</button>)}{list.length===0&&<button className="link" onClick={()=>{name(q);setMode('Manual')}}>Add “{q}” manually</button>}</div></>
 if(selected){
 const portionFacts=totals([{food:selected,qty:Number(qty)}])
 return <div className="stack">
 <div className="row"><div><h3>{selected.name}</h3><small>{selected.source||'Manual entry'} · {selected.measure}</small></div><button className="link" onClick={()=>{pick(undefined);pending(false);query('')}}>Change</button></div>
 <div className="pair"><label>Meal<select value={kind} onChange={e=>meal(e.target.value as Kind)}>{kinds.map(k=><option key={k}>{k}</option>)}</select></label><label>Time<input required type="time" value={time} onChange={e=>setTime(e.target.value)}/></label></div>
 <label>Quantity × {selected.measure}<input type="number" step="any" min=".01" max="5000" value={qty} onChange={e=>{amount(e.target.value);verify(false)}}/></label>
 <div className="facts">{(['kcal','protein','sugar','added','sodium','fat'] as const).map(k=><div key={k}>{({kcal:'Calories',protein:'Protein',sugar:'Total sugar',added:'Added sugar',sodium:'Sodium',fat:'Fat'})[k]}<b>{fmt(portionFacts.facts[k])} {k==='sodium'?'mg':k==='kcal'?'kcal':'g'}</b></div>)}</div>
 <details><summary>Review ingredients & nutrition</summary><div className="stack"><label>Known ingredients<textarea value={ingredients} placeholder="Add known ingredients, e.g. rice, lentils" maxLength={6000} onChange={e=>{setIngredients(e.target.value);verify(false)}}/></label><small>Values for one {selected.measure}. Blank means unknown.</small><Numbers facts={selected.facts} change={v=>{pick({...selected,facts:v});verify(false)}}/></div></details>
 <label className="check"><input type="checkbox" checked={verified} onChange={e=>verify(e.target.checked)}/>I confirm the food, portion and known ingredients. Nutrition values may be estimates.</label>
 <div className="actions">{adding&&<button className="link dangerText" onClick={()=>remove?save({...d,meals:d.meals.filter(m=>m.id!==initial.id)},'Meal deleted'):request(true)}><Trash2/>{remove?'Confirm deletion':'Delete'}</button>}
 <button className="solid" disabled={!valid} onClick={()=>{
 const entry:Meal={id:initial?.id||uid(),kind,day:initial?.day||day,time,qty:+qty,food:{...selected,id:uid(),ingredients:ingredients||selected.ingredients}}
 save({...d,recipes:pendingRecipe?[...d.recipes,selected]:d.recipes,meals:[...d.meals.filter(x=>x.id!==entry.id),entry]},adding?'Meal updated':'Meal logged')
 }}>{adding?'Save changes':pendingRecipe?'Save recipe and log':'Log meal'}</button></div>
 </div>
 }
 return <div className="stack"><div className="tabs">{['Search','Manual','Recipe','Photo'].map(x=><button className={mode===x?'active':''} key={x} onClick={()=>{setMode(x);query('')}}>{x==='Photo'&&<Camera/>}{x}</button>)}</div>
 {mode==='Search'&&<>{getList()}<small>Typical portions are illustrative estimates. Check the package or adjust before logging.</small></>}
 {mode==='Photo'&&<Photo choose={choose} all={all} vision={vision}/>}
 {mode==='Manual'&&<><div className="pair"><label>Food name<input maxLength={120} value={title} onChange={e=>name(e.target.value)}/></label><label>Serving size<input value={measure} maxLength={90} onChange={e=>size(e.target.value)}/></label></div>
 <label>Known ingredients<textarea value={ingredients} maxLength={6000} onChange={e=>setIngredients(e.target.value)}/></label>
 <small>Nutrition per serving. Leave any unknown values blank.</small><Numbers facts={facts} change={change}/>
 <button className="solid" disabled={!title.trim()||!measure.trim()} onClick={()=>select({name:title.trim(),measure:measure.trim(),facts,ingredients,id:uid()})}>Review portion</button></>}
 {mode==='Recipe'&&<><div className="pair"><label>Recipe name<input value={title} maxLength={90} placeholder="My dal" onChange={e=>name(e.target.value)}/></label><label>Servings made<input type="number" min={1} value={portion} onChange={e=>count(e.target.value)}/></label></div>
 {parts.map((p,i)=><div className="row" key={i}><div style={{flex:1}}><b>{p.food.name}</b><br/><small>× {p.food.measure}</small></div><input type="number" aria-label={p.food.name+' quantity'} style={{width:85}} value={p.qty||''} min=".01" step="any" onChange={e=>items(parts.map((v,j)=>j===i?{...v,qty:+e.target.value}:v))}/><button aria-label="Remove ingredient" onClick={()=>items(parts.filter((_,j)=>i!==j))}><X/></button></div>)}
 <small>Search and tap an ingredient to add it to the full recipe.</small>{getList()}
 <div className="actions"><button disabled={!createValid} className="soft" onClick={()=>save({...d,recipes:[...d.recipes,create()]},'Recipe saved')}>Save recipe</button><button className="solid" disabled={!createValid} onClick={()=>{select(create());pending(true)}}>Review portion</button></div></>}
 </div>
}
