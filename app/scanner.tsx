'use client'
import {useState} from 'react'
import {CheckCircle,ScanLine,AlertTriangle,ChevronRight,Search,History,Plus} from 'lucide-react'
import {stamp,uid,type Scan,type Facts,type Food,keys,unit,titles,fmt,nowTime} from '@/lib/health'
import {type Screen,type Save,Status} from './ui'
import {scale,labelFacts} from '@/lib/assess'
import {Capture,barcode,Numbers,recognize} from './capture'

export function Scanner({d,day,open,save,previous}:Screen&{save:Save,previous?:Scan}){
 const f=previous?.food
 const [tab,mode]=useState(f?'Enter text':'Barcode'),[language,lang]=useState('eng'),[status,note]=useState(''),[busy,progress]=useState('')
 const [code,setCode]=useState(f?.barcode||''),[name,title]=useState(f?.name||''),[text,entry]=useState(f?.ingredients||''),[measure,size]=useState(f?.measure||'1 serving'),[facts,change]=useState<Facts>(f?.facts||{}),[source,from]=useState(f?.source||'Manual label')
 const [verified,verify]=useState(false),[grams,weight]=useState(''),[edit,setEdit]=useState(!!previous),[picture,preview]=useState('')
 const [openFacts,expand]=useState(!!previous)
 async function lookup(id:string){
  progress('Looking up product…');note('');setCode(id);verify(false);setEdit(true)
  try{
   const r=await fetch('/api/product?code='+encodeURIComponent(id))
   const x:any=await r.json();if(!r.ok)throw Error()
   title(x.name||'');entry(x.ingredients||'');size(x.measure);change(x.facts);from('Open Food Facts');expand(true);weight('')
   note('Verify the brand, size, country and ingredients against the actual package.')
  }catch{title('');entry('');change({});size('1 serving');from('Manual label');note('No match available. Scan the ingredients or enter the label below.');mode('Label photo')}
  finally{progress('')}
 }
 async function capture(c:HTMLCanvasElement){
  note('');preview(c.toDataURL('image/jpeg',.72));verify(false)
  if(tab==='Barcode'){
   progress('Reading barcode…')
   try{await lookup(await barcode(c))}catch{note('Barcode unclear. Enter its digits or try a closer image.');progress('')}
   return
  }
  progress('Reading the label on this device…');setEdit(true)
  try{
    const words=await recognize(c,language)
    if(!words)throw Error()
    entry(old=>[old,words].filter(Boolean).join('\n').slice(0,6000));const values=labelFacts(words)
    if(Object.keys(values).length){expand(true);change(f=>({...f,...values}))}
    if(/100\s*(?:g|ml)\b/i.test(words))size('100 g or 100 ml')
    note('Check the text, units and serving size below before confirming.');from('Package photo')
  }catch{note('No readable text found. Try a better lit photo or enter the label manually.')}finally{progress('')}
 }
 const ready=edit||tab!=='Barcode'
 async function check(){
 const food:Food={id:f?.id||uid(),ingredients:text.trim(),barcode:code||undefined,name:name.trim()||'Label check',facts:grams?scale(facts,Number(grams)/100):facts,measure:grams?grams+(/ml/i.test(measure)&&!/100 g/i.test(measure)?' ml':' g'):measure.trim()||'1 serving',source}
 progress('Checking label…')
 try{
  const response=await fetch('/api/assessment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({food,day,verified})})
  if(!response.ok)throw Error('Assessment unavailable')
  const result=await response.json() as Pick<Scan,'result'|'lines'|'complete'|'personalized'>
  const s:Scan={id:previous?.id||uid(),day:previous?.day||day,at:nowTime(),food,...result}
  if(await save({...d,checks:[s,...d.checks.filter(x=>x.id!==s.id)].slice(0,500)},''))open('result',s)
 }catch{note('Could not check this label. Try again.')}
 finally{progress('')}
 }
 return <div className="stack">
 <div className="tabs">{['Barcode','Label photo','Enter text'].map(x=><button key={x} disabled={!!busy} className={tab===x?'active':''} onClick={()=>{mode(x);note('');preview('')}}>{x}</button>)}</div>
 {tab==='Barcode'&&<><div className="hint">Center the full barcode in a clear photo, or type the digits below. We send only the barcode for lookup.</div>
 <form className="inline" onSubmit={e=>{e.preventDefault();lookup(code)}}><input type="text" inputMode="numeric" placeholder="8–14 barcode digits" aria-label="Barcode" value={code} maxLength={14} onChange={e=>{setCode(e.target.value.replace(/\D/g,''));setEdit(false);note('')}}/><button disabled={code.length<8||!!busy} className="solid"><Search/>Lookup</button></form></>}
 {tab==='Label photo'&&<><label>Label language<select value={language} onChange={e=>lang(e.target.value)}><option value="eng">English</option><option value="hin+eng">Hindi & English</option><option value="deu+eng">German & English</option></select></label>
 <small>Photograph the ingredients, allergen statement or nutrition panel. Each photo adds its text to this check.</small></>}
 {tab!=='Enter text'&&<Capture busy={!!busy} usePhoto={capture}/>}
 {picture&&<img className="thumbnail" alt="Package photo for verification" src={picture}/>}
 {busy&&<p role="status">{busy}</p>}{status&&<div className="hint" role="status">{status}</div>}
 {ready&&<>
 <label>Product name<input maxLength={110} placeholder="e.g. Oat granola" value={name} onChange={e=>title(e.target.value)}/></label>
 <label>Ingredients & allergen warnings<textarea rows={4} maxLength={6000} value={text} onChange={e=>{entry(e.target.value);verify(false)}} placeholder="Paste or type in English, Hindi or German"/></label>
 <label className="check"><input type="checkbox" checked={verified} disabled={!text.trim()} onChange={e=>verify(e.target.checked)}/>I checked the full ingredient list and trace warnings against the package.</label>
 <details className="box" open={openFacts} onToggle={e=>expand(e.currentTarget.open)}><summary>Nutrition & serving size</summary>
 <div className="stack"><label>Values on label per<input maxLength={90} value={measure} onChange={e=>{size(e.target.value);weight('')}} placeholder="1 serving, 100 g or 100 ml"/></label>
 <Numbers facts={facts} change={change}/>
 <small>Leave missing values blank. Enter sodium in mg. If the label gives salt in grams, multiply by 400 for sodium in mg.</small>
 {/^100\s*(g|ml)/i.test(measure)&&<label>Portion to check (same units)<input type="number" value={grams} min=".1" step="any" max="5000" placeholder="100" onChange={e=>weight(e.target.value)}/></label>}</div></details>
 <button className="solid" disabled={!!busy||(!text.trim()&&!keys.some(k=>facts[k]!=null))||Number(grams)<0||Object.values(facts).some(n=>n!=null&&n<0)} onClick={check}><ScanLine/>Check product</button>
 </>}
 <div className="row"><button className="link" onClick={()=>open('history')}><History/>Scan history</button></div>
 <small>Product data by <a href="https://world.openfoodfacts.org/" target="_blank" rel="noreferrer">Open Food Facts</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">ODbL</a>. Always check the actual packaging.</small>
 </div>
}
export function Result({scan:s,open}:Screen&{scan:Scan}){
 return <div className="stack">
 <div className="row"><div><h3>{s.food.name}</h3><small>{s.food.measure} · {s.food.source}</small></div><Status s={s}/></div>
 <div className="stack tight">{s.lines.map((l,i)=><div key={i} className={l.startsWith('Listed')?'error':/^(Above|Missing|Possible|Check)/.test(l)?'hint warn':'hint'}>{l}</div>)}</div>
 {!s.complete&&<b className="notice">Incomplete check · Add missing details or verify the label.</b>}
 <div className="box"><b>Original label</b><p className="text">{s.food.ingredients||'Not supplied'}</p>{s.food.source==='Open Food Facts'&&<a href={'https://world.openfoodfacts.org/product/'+s.food.barcode} target="_blank" rel="noreferrer">Open Food Facts · ODbL</a>}</div>
 {s.personalized===false&&<button className="soft" onClick={()=>open('plus')}>Upgrade for profile-based checks</button>}
 <small>Only the listed text and available values were checked. Ingredients can change. This result cannot guarantee allergy safety.</small>
 <button className="solid" onClick={()=>open('scan',s)}>{s.complete?'Review label':'Add or correct details'}</button>
 <div className="row"><button className="link" onClick={()=>open('scan')}>New scan</button><button className="link" onClick={()=>open('add',{food:s.food})}><Plus/>Log if eaten</button></div>
 </div>
}

