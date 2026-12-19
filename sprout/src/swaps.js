import {conflicts,options} from './menu'
import {mealSearch} from './meal-search'

// Illustrative additions per serving. Costs are incremental, in INR.
const ideas=[
 ['Paneer crumble','75 g',14,30,'Vegetarian','Milk','Crumble over the hot dish and warm through.',/roti|paratha|sabzi|wrap/i,'paneer cottage cheese'],
 ['Boiled eggs','2 eggs',12,16,'Pescatarian','Eggs','Slice two hard-boiled eggs and serve alongside.',/toast|bread|poha|upma/i,'anda'],
 ['Roasted chana','40 g',8,8,'Vegan','','Crush lightly and sprinkle on top for crunch.',/poha|upma|salad|chaat/i,'chickpeas gram'],
 ['Soya chunks','25 g dry',13,10,'Vegan','Soy','Cook according to the pack, drain and stir in.',/rice|pulao|biryani|chawal/i,'soybean'],
 ['Moong dal','150 g cooked',10,12,'Vegan','','Serve a small bowl of cooked moong alongside.',/roti|chapati|sabzi/i,'mung lentils'],
 ['Plain curd','200 g',7,18,'Vegetarian','Milk','Whisk into a quick raita to serve on the side.',/rice|paratha|chawal/i,'dahi yogurt dairy'],
 ['Tofu cubes','100 g',10,35,'Vegan','Soy','Pan-sear the cubes until golden and fold in.',/noodle|wrap|salad/i,'bean curd'],
 ['Grilled chicken','75 g cooked',23,55,'Omnivore','','Shred cooked chicken and mix it into the filling or serve on the side.',/roll|wrap|sandwich/i,'poultry']
].map(([name,portion,protein,cost,style,a,how,pair,aliases],id)=>({id,name,portion,protein,cost,style,allergens:a?[a]:[],how,pair,ingredients:name+' '+aliases}))

export function mealTool({icon,escape,upgrade}){
 const root=document.querySelector('#swaps')
 const form=document.querySelector('#meal-form')
 const output=document.querySelector('#ideas')
 const styles=options['Eating style']
 let profile,plus,meal='',activated=false
 const saved=new Map(),tried=new Set()
 const source=new URLSearchParams(location.search).get('utm_source')
 const track=event=>window.dispatchEvent(new CustomEvent('sprout:event',{detail:{event,source}}))
 const key=(meal,d)=>JSON.stringify([meal,d.id])
 const allowed=d=>styles.indexOf(d.style)>=styles.indexOf(form.elements.diet.value)&&!conflicts(d,profile).length
 function draw(){
   output.hidden=!meal
   if(!meal)return
   const picks=ideas.filter(d=>allowed(d)&&d.cost<=Number(form.elements.budget.value))
     .sort((a,b)=>Number(b.pair.test(meal))-Number(a.pair.test(meal))||b.protein-a.protein).slice(0,3)
   output.innerHTML=`<h2>With ${escape(meal)}</h2>
   <p>${picks.length?'Choose one addition. Extra protein and cost per serving are estimates. Check ingredients and allergens before eating.':'No additions fit these settings. Try a higher budget or review your exclusions.'}</p>
   ${picks.length&&!picks.some(d=>d.pair.test(meal))?'<p>No specific pairing found. These are general ideas for your budget and eating style.</p>':''}
   <div class="idea-grid">${picks.map(d=>`<div class="idea">
     <strong>+${d.protein} g protein</strong> <b>₹${d.cost}</b>
     <h3>${d.name}</h3><p>${d.portion}${d.allergens.length?' · Contains '+d.allergens[0]:''}</p><p>${d.how}</p>
     <div><button class="outline" data-save="${d.id}" aria-pressed="${saved.has(key(meal,d))}">${icon('Heart')}${saved.has(key(meal,d))?'Saved':'Save'}</button>
     <button data-try="${d.id}" aria-pressed="${tried.has(key(meal,d))}">${tried.has(key(meal,d))?'✓ Tried':'I tried this'}</button></div>
   </div>`).join('')}</div>
   ${picks.length?`<div class="repeat">${plus?'Open Saved to plan repeat meals.':'Cooking this again?'} <button data-next>${plus?'View saved swaps →':'See Health Buddy Plus →'}</button></div>`:''}`
   return picks.length
 }
 const selectedMeal=mealSearch(form,escape,()=>{
   meal=''
   output.hidden=true
 })
 form.onsubmit=e=>{
   e.preventDefault()
   meal=selectedMeal()
   if(!meal)return
   track('meal_submitted')
   if(draw()&&!activated){activated=true;track('first_recommendation')}
   output.focus()
   output.scrollIntoView({block:'start'})
 }
 output.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.hasAttribute('data-next'))return upgrade(plus)
   const d=ideas[b.dataset.save??b.dataset.try],k=key(meal,d)
   if(b.hasAttribute('data-save')){
     if(saved.has(k))saved.delete(k)
     else{saved.set(k,{meal,d,count:1});track('swap_saved')}
   }else if(tried.has(k))tried.delete(k)
   else{tried.add(k);track('swap_tried')}
   draw()
 }
 const library=document.querySelector('#library')
 function renderLibrary(){
   library.innerHTML='<h2>Saved swaps</h2><p>Saved for this session. '+(plus?'Choose how many servings to shop for.':'')+'</p>'
   const totals=new Map()
   let cost=0
   for(const [k,item] of saved){
     const {meal,d,count}=item
     if(!allowed(d))continue
     totals.set(d,(totals.get(d)||0)+count)
     cost+=count*d.cost
     const row=document.createElement('div')
     row.className='repeat'
     row.innerHTML=`<div><h3>${escape(meal)} + ${d.name}</h3><p>${d.portion} · +${d.protein} g protein · ~₹${d.cost} per serving</p><p>${d.how}</p></div>
       ${plus?`<label>Servings<select>${Array.from({length:7},(_,i)=>`<option ${i+1===count?'selected':''}>${i+1}</option>`).join('')}</select></label>
       <strong>${count} × ${d.portion} · ~₹${count*d.cost}</strong>`:''}
       <button>Remove</button>`
     row.onchange=e=>{item.count=Number(e.target.value);renderLibrary()}
     row.querySelector('button').onclick=()=>{saved.delete(k);renderLibrary();draw()}
     library.append(row)
   }
   if(plus&&totals.size){
     const lines=[...totals].map(([d,n])=>{
       const qty=d.portion.replace(/^\d+/,v=>String(Number(v)*n))
       return `<li>${d.name} · ${qty}</li>`
     }).join('')
     library.insertAdjacentHTML('beforeend',`<div class="idea"><h3>Shopping list · ~₹${cost}</h3><ul>${lines}</ul><p>Estimated totals for the additions above. Your usual meal ingredients are separate.</p></div>`)
   }
   if(!library.querySelector('.repeat'))library.insertAdjacentHTML('beforeend','<p>No swaps match your current preferences. Save a suggestion from Discover.</p>')
   else if(!plus){
     const b=document.createElement('button')
     b.className='outline';b.textContent='Plan multiple servings with Plus →';b.onclick=()=>upgrade(false);library.append(b)
   }
 }
 let lastStyle
 return (discover,p,plan)=>{
   profile=p;plus=plan==='plus'
   const style=p['Eating style']?.[0]||'Omnivore'
   if(style!==lastStyle){
     form.elements.diet.innerHTML=styles.slice(styles.indexOf(style)).map(s=>`<option value="${s}">${s==='Omnivore'?'All foods':s}</option>`).join('')
     lastStyle=style
   }
   root.hidden=!discover;library.hidden=discover
   if(discover)draw()
   else renderLibrary()
 }
}
