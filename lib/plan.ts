import {foods, recipe, type Data, type Kind, type Food} from './health'

type Option=[Kind,string,string]
const options:Option[]=[
 ['Breakfast','Banana oat bowl','oat:0.7 banana almond:0.5'],
 ['Breakfast','Apple yogurt oats','oat:0.8 apple yogurt'],
 ['Breakfast','Chickpea breakfast skillet','chickpeas potato spinach tomato'],
 ['Lunch','Lentil rice bowl','lentil rice spinach tomato oil:0.5'],
 ['Lunch','Chickpea chapati wraps','chickpeas roti:2 tomato spinach'],
 ['Lunch','Chicken rice bowl','chicken:1.5 rice spinach tomato oil:0.5'],
 ['Dinner','Spinach and chickpea rice','chickpeas rice spinach:2 oil:0.5'],
 ['Dinner','Lentils with baked potatoes','potato:2 lentil tomato spinach'],
 ['Dinner','Paneer chapati plate','paneer roti:2 tomato spinach'],
 ['Snack','Apple and almonds','apple almond:0.75'],
 ['Snack','Banana with yogurt','banana yogurt'],
 ['Snack','Fresh fruit','banana apple']
]
const tags:Record<string,string>={oat:'oats gluten',almond:'almonds tree nuts',roti:'whole wheat gluten bread',paneer:'milk dairy cheese',yogurt:'milk dairy',chickpeas:'chana garbanzo beans legumes',lentil:'dal legumes'}
export function suggestions(d:Data,kind:Kind){
 const p=d.profile
 return options.flatMap(([slot,name,spec])=>{
  if(slot!==kind)return []
  const items=spec.split(' ').map(token=>{
   const [id,n]=token.split(':')
   return {food:foods.find(f=>f.id===id)!,qty:Number(n||1)}
  })
  const words=items.map(({food})=>food.name+' '+(tags[food.id]||'')).join(' ').toLowerCase()
  if(/chicken/.test(words)&&!/^balanced$/i.test(p.habit))return []
  if(/milk/.test(words)&&/vegan|plant.based|dairy.free|lactose/i.test(p.habit))return []
  if(p.avoid.some(a=>words.includes(a.toLowerCase().replace(/s$/,''))))return []
  const food:Food={...recipe(name,items,1),ingredients:items.map(i=>i.food.name).join(', '),source:'Meal plan · estimated'}
  if(d.records.some(r=>r.limit&&r.nutrient&&(food.facts[r.nutrient]??Infinity)>r.limit))return []
  return [food]
 })
}
export const activities={'Brisk walk':140,'Cycling':145,'Jogging':295,'Strength training':110,'Other':0}
export const daysBetween=(a:string,b:string)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)
