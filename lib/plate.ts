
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
 "Rainbow Buddha Bowl",
 "Lemon Herb Salmon",
 "Berry Bliss Bowl",
 "Avocado Egg Toast",
 "Spiced Chicken Curry",
 "Chickpea Garden Salad",
 "Golden Lemon Rice",
 "Banana French Toast",
 "Grilled Lemon Chicken",
 "Pomegranate Greens",
 "Roasted Veggie Quinoa",
 "Fruit & Yogurt Cup",
 "Chole with roti",
 "Aloo paratha",
 "Idli & sambar",
 "Vegetable uttapam",
 "Ghugni",
 "Moong dal khichuri",
 "Kanda poha",
 "Khaman dhokla",
 "Indori poha",
 "Dal bafla",
 "Vegetable thukpa",
 "Assamese tenga"
]
const aliases={daal:'dal',dhal:'dal',chawal:'rice',chaawal:'rice',chapati:'roti',chapathi:'roti',
 sabji:'sabzi',veg:'vegetable',anda:'egg',dahi:'curd',aloo:'potato',biriyani:'biryani',lentils:'dal'}
function words(text:string):string[]{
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
export function matches(value:string){
 const query=value.trim().toLowerCase()
 const tokens=words(query)
 if(!query)return meals.slice(0,5)
 if(!tokens.length)return []
 return index.filter(({parts})=>tokens.every(t=>parts.some(p=>p.startsWith(t))))
   .map(d=>d.name).sort((a,b)=>rank(a)-rank(b)).slice(0,6)
 function rank(name:string){
   const lower=name.toLowerCase()
   return lower===query?0:lower.startsWith(query)?1:2
 }
}

// Illustrative additions per serving. Costs are incremental, in INR.
const rows:[string,string,number,number,string,string,string,RegExp,string][]=[
 ['Paneer crumble','75 g',14,30,'Vegetarian','Milk','Crumble over the hot dish and warm through.',/roti|paratha|sabzi|wrap/i,'paneer cottage cheese'],
 ['Boiled eggs','2 eggs',12,16,'Pescatarian','Eggs','Slice two hard-boiled eggs and serve alongside.',/toast|bread|poha|upma/i,'anda'],
 ['Roasted chana','40 g',8,8,'Vegan','','Crush lightly and sprinkle on top for crunch.',/poha|upma|salad|chaat/i,'chickpeas gram'],
 ['Soya chunks','25 g dry',13,10,'Vegan','Soy','Cook according to the pack, drain and stir in.',/rice|pulao|biryani|chawal/i,'soybean'],
 ['Moong dal','150 g cooked',10,12,'Vegan','','Serve a small bowl of cooked moong alongside.',/roti|chapati|sabzi/i,'mung lentils'],
 ['Plain curd','200 g',7,18,'Vegetarian','Milk','Whisk into a quick raita to serve on the side.',/rice|paratha|chawal/i,'dahi yogurt dairy'],
 ['Tofu cubes','100 g',10,35,'Vegan','Soy','Pan-sear the cubes until golden and fold in.',/noodle|wrap|salad/i,'bean curd'],
 ['Grilled chicken','75 g cooked',23,55,'Omnivore','','Shred cooked chicken and mix it into the filling or serve on the side.',/roll|wrap|sandwich/i,'poultry']
]
export const ideas=rows.map(([name,portion,protein,cost,style,a,how,pair,aliases],id)=>({id,name,portion,protein,cost,style,allergens:a?[a]:[],how,pair,ingredients:name+' '+aliases}))

export type Idea=typeof ideas[number]
export type Saved={meal:string,idea:Idea,count:number}
export const styles=['All foods','Pescatarian','Vegetarian','Vegan']
export function minimumStyle(habit:string){
 if(/vegan|plant.based/i.test(habit))return 3
 if(/non[ -]?veg/i.test(habit))return 0
 if(/\bveg(etarian)?\b/i.test(habit))return 2
 return /pescatarian/i.test(habit)?1:0
}
export function eligible(style:number,avoid:string[],habit:string){
 const excluded=avoid.map(x=>x.trim().toLowerCase().replace(/s$/,'')).filter(Boolean)
 if(/dairy.free|lactose/i.test(habit))excluded.push('milk')
 if(/egg.free|eggless/i.test(habit))excluded.push('egg')
 return ideas.filter(d=>{
  const ingredients=[d.ingredients,...d.allergens,d.allergens.includes('Milk')?'dairy lactose':''].join(' ').toLowerCase()
  return styles.indexOf(d.style==='Omnivore'?'All foods':d.style)>=Math.max(style,minimumStyle(habit))
   && !excluded.some(word=>ingredients.includes(word))
 })
}
export function recommend(meal:string,allowed:Idea[],budget:number){
 return allowed.filter(d=>d.cost<=budget)
  .sort((a,b)=>Number(b.pair.test(meal))-Number(a.pair.test(meal))||b.protein-a.protein).slice(0,3)
}
export function shopping(saved:Saved[]){
 const totals=new Map<Idea,number>()
 let cost=0
 for(const {idea,count} of saved){
  totals.set(idea,(totals.get(idea)||0)+count)
  cost+=idea.cost*count
 }
 return {cost,lines:Array.from(totals,([idea,n])=>idea.name+' · '+idea.portion.replace(/^\d+/,v=>String(Number(v)*n)))}
}
