import {menu} from './menu'

const meals=[
 'Dal chawal','Roti sabzi','Poha','Masala dosa','Rajma chawal','Vegetable upma',
 'Dal tadka','Dal makhani','Dal khichdi','Dal with roti','Chole chawal','Curd rice',
 'Jeera rice','Vegetable fried rice','Egg fried rice','Chicken fried rice','Sambar rice',
 'Vegetable pulao','Vegetable biryani','Chicken biryani','Egg biryani','Paneer biryani',
 'Paneer paratha','Gobi paratha','Paneer bhurji','Palak paneer','Paneer butter masala',
 'Paneer wrap','Chicken wrap','Vegetable sandwich','Egg sandwich','Vegetable noodles',
 'Chicken noodles','Plain dosa','Rava dosa','Besan chilla','Moong dal chilla',
 'Egg bhurji','Omelette with toast','Masala oats','Fruit salad','Sprouts chaat',
 'Roti','Rice','Paratha','Idli','Dosa','Oats','Pasta','Chicken curry','Fish curry',
 ...menu.map(d=>d.name)
]
const aliases={daal:'dal',dhal:'dal',chawal:'rice',chaawal:'rice',chapati:'roti',chapathi:'roti',
 sabji:'sabzi',veg:'vegetable',anda:'egg',dahi:'curd',aloo:'potato',biriyani:'biryani',lentils:'dal'}
function words(text){
 return text.toLowerCase().match(/[\p{L}\p{M}\d]+/gu)||[]
}
const index=meals.map(name=>{
 const parts=new Set(words(name))
 for(const [alias,term] of Object.entries(aliases)){
   if(parts.has(alias))parts.add(term)
 }
 for(const [alias,term] of Object.entries(aliases)){
   if(parts.has(term))parts.add(alias)
 }
 return {name,parts:[...parts]}
})
function matches(query){
 const tokens=words(query)
 if(!query)return meals.slice(0,5)
 if(!tokens.length)return []
 return index.filter(({parts})=>tokens.every(t=>parts.some(p=>p.startsWith(t))))
   .map(d=>d.name).sort((a,b)=>rank(a)-rank(b)).slice(0,6)
 function rank(name){
   const lower=name.toLowerCase()
   return lower===query?0:lower.startsWith(query)?1:2
 }
}

export function mealSearch(form,escape,invalidate){
 const input=form.elements.meal
 const search=form.querySelector('.meal-search')
 const panel=search.querySelector('.meal-results')
 const prompt=search.querySelector('#meal-prompt')
 const options=search.querySelector('#meal-options')
 let selection=''
 function close(){panel.hidden=true}
 function show(){
   const query=input.value.trim()
   const results=matches(query.toLowerCase())
   prompt.textContent=!query?'Choose a meal or type to search':results.length?'Which meal is on your plate?':/\p{L}/u.test(query)?'No match. Try another name or use your own meal.':'Enter a meal name to search.'
   options.innerHTML=results.map(name=>`<button type="button" data-choice="${escape(name)}">${escape(name)}</button>`).join('')
   if(/\p{L}/u.test(query)&&!results.length){
     options.innerHTML=`<button type="button" data-choice="${escape(query)}">Use “${escape(query)}”</button>`
   }
   panel.hidden=false
 }
 function choose(name){
   invalidate()
   selection=input.value=name
   input.focus()
   close()
 }
 form.addEventListener('input',e=>{
   invalidate()
   if(e.target===input){
     selection=''
     show()
   }
 })
 form.addEventListener('click',e=>{
   const button=e.target.closest('[data-choice],[data-meal]')
   if(button)choose(button.dataset.choice||button.dataset.meal)
 })
 input.onfocus=()=>{if(!selection)show()}
 input.onclick=show
 search.onfocusout=e=>{if(!search.contains(e.relatedTarget))close()}
 search.onkeydown=e=>{
   if(e.key==='Escape'){
     input.focus()
     close()
   }
   if(!['ArrowDown','ArrowUp'].includes(e.key))return
   e.preventDefault()
   if(panel.hidden)show()
   const buttons=[input,...options.children]
   const step=e.key==='ArrowDown'?1:-1
   buttons[(buttons.indexOf(e.target)+step+buttons.length)%buttons.length].focus()
 }
 return ()=>{
   close()
   if(selection&&selection===input.value)return selection
   input.focus()
   show()
   return ''
 }
}
