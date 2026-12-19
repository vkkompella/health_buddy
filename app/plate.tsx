'use client'
import {useState} from 'react'
import {Heart,Check} from 'lucide-react'
import {matches,eligible,minimumStyle,recommend,shopping,styles,type Idea,type Saved} from '@/lib/plate'
import type {Screen} from './ui'

const key=(meal:string,idea:Idea)=>JSON.stringify([meal.toLowerCase(),idea.id])

export function Plate({d,open,plus}:Screen&{plus:boolean}){
 const {habit,avoid}=d.profile
 const [query,type]=useState(''),[meal,setMeal]=useState(''),[show,toggle]=useState(false)
 const [diet,setDiet]=useState<number|null>(null),[budget,setBudget]=useState(30)
 const [saved,save]=useState<Record<string,Saved>>({}),[tried,mark]=useState<Record<string,boolean>>({})
 const [library,view]=useState(false)
 const min=minimumStyle(habit),style=Math.max(min,diet??min)
 const allowed=eligible(style,avoid,habit)
 const choices=matches(query),valid=/\p{L}/u.test(query)
 const picks=recommend(meal,allowed,budget)
 const entries=Object.entries(saved).filter(([,s])=>allowed.includes(s.idea))
 const list=shopping(entries.map(([,s])=>s))
 function choose(value:string){
  type(value);toggle(false);setMeal('')
 }
 function remove(k:string){
  const next={...saved};delete next[k];save(next)
 }
 return <section className="card stack plate">
  <div className="row"><h2>What’s on your plate?</h2>
   <button className="link" onClick={()=>view(!library)}>{library?'Find swaps':'Saved swaps ('+entries.length+')'}</button>
  </div>
  {!library&&<form className="stack" onSubmit={e=>{
   e.preventDefault()
   if(!valid){toggle(true);return}
   const name=choices.find(x=>x.toLowerCase()===query.trim().toLowerCase())||choices[0]||query.trim()
   choose(name);setMeal(name)
  }}>
   <div className="plateFields">
    <div className="plateSearch" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))toggle(false)}}
     onKeyDown={e=>{
      if(e.key==='Escape'){toggle(false);return}
      if(!['ArrowDown','ArrowUp'].includes(e.key))return
      e.preventDefault()
      if(!show){toggle(true);return}
      const items=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('input,button'))
      items[(items.indexOf(e.target as HTMLElement)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()
     }}>
     <label>Search meals<input maxLength={80} autoComplete="off" placeholder="e.g. Dal chawal" value={query}
      onChange={e=>{type(e.target.value);setMeal('');toggle(true)}} onFocus={()=>toggle(true)} onClick={()=>toggle(true)}/></label>
     {show&&<div className="plateOptions">
      {choices.map(x=><button key={x} type="button" onClick={()=>choose(x)}>{x}</button>)}
      {!choices.length&&(valid?<button type="button" onClick={()=>choose(query.trim())}>Use “{query.trim()}”</button>:<small>Enter a meal name.</small>)}
     </div>}
    </div>
    <label>Eating style<select value={style} onChange={e=>setDiet(+e.target.value)}>{styles.slice(min).map((s,i)=><option key={s} value={min+i}>{s}</option>)}</select></label>
    <label>Extra budget<select value={budget} onChange={e=>setBudget(+e.target.value)}>{[15,30,60].map(x=><option key={x} value={x}>Up to ₹{x}</option>)}</select></label>
    <button className="solid" disabled={!valid}>Find swaps</button>
   </div>
   <div className="chips"><small>Try</small>{['Dal chawal','Roti sabzi','Poha'].map(x=><button key={x} type="button" className="chip" onClick={()=>choose(x)}>{x}</button>)}
    <button type="button" className="link" onClick={()=>open('profile')}>Preferences</button>
   </div>
  </form>}
  {library?<><small>Saved for this session. Your eating style and profile exclusions still apply.</small>
   {!entries.length&&<p>No saved swaps match your preferences.</p>}
   {entries.map(([k,s])=><div key={k} className="box row">
    <div><h3>{s.meal} + {s.idea.name}</h3><small>{s.idea.portion} · +{s.idea.protein} g protein · ~₹{s.idea.cost} per serving</small><p>{s.idea.how}</p></div>
    {plus&&<label>Servings · ~₹{s.count*s.idea.cost}<select value={s.count} onChange={e=>save({...saved,[k]:{...s,count:+e.target.value}})}>{[1,2,3,4,5,6,7].map(n=><option key={n}>{n}</option>)}</select></label>}
    <button className="link" onClick={()=>remove(k)}>Remove</button>
   </div>)}
   {!!entries.length&&(plus?<div className="hint"><h3>Shopping list · ~₹{list.cost}</h3><ul>{list.lines.map(x=><li key={x}>{x}</li>)}</ul>Estimates include only the additions.</div>:<button className="soft" onClick={()=>open('plus')}>Plan multiple servings with Plus</button>)}
  </>:meal&&<div className="stack" aria-live="polite">
   <h3>Protein swaps for {meal}</h3>
   {!picks.length?<p>No additions fit. Try a higher budget or review your preferences.</p>:<>
    <small>{!picks.some(x=>x.pair.test(meal))?'General suggestions for your settings. ':''}Choose one addition. Protein and cost are estimates per serving. Check ingredients and allergens before eating.</small>
    <div className="plateIdeas">{picks.map(idea=>{
     const k=key(meal,idea)
     return <div className="box stack" key={k}>
      <strong className="green">+{idea.protein} g protein · ~₹{idea.cost}</strong>
      <div><h3>{idea.name}</h3><small>{idea.portion}{idea.allergens.length?' · Contains '+idea.allergens.join(', '):''}</small></div>
      <p>{idea.how}</p>
      <div className="chips"><button className="chip" aria-pressed={!!saved[k]} onClick={()=>saved[k]?remove(k):save({...saved,[k]:{meal,idea,count:1}})}><Heart fill={saved[k]?'currentColor':'none'}/>{saved[k]?'Saved':'Save'}</button>
       <button className="link" aria-pressed={!!tried[k]} onClick={()=>mark({...tried,[k]:!tried[k]})}>{tried[k]?<><Check/>Tried</>:'I tried this'}</button></div>
     </div>
    })}</div>
   </>}
  </div>}
 </section>
}
