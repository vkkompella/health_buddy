import {localMeals} from './places'
// Illustrative single servings. Grams for protein, carbs, fat and fibre.
export const menu = [
 ['Rainbow Buddha Bowl','Lunch','Asian','Fresh',510,39,48,18,9,'Grilled chicken 100 g, quail eggs, brown rice 100 g, avocado, sweetcorn, cucumber, tomato, cabbage, greens, lime','Eggs','Omnivore','Fibre rich'],
 ['Lemon Herb Salmon','Dinner','Mediterranean','Savory',510,38,31,26,6,'Salmon 150 g, potatoes 150 g, spinach, carrots, zucchini, lemon, dill, olive oil','Fish','Pescatarian','High protein'],
 ['Berry Bliss Bowl','Breakfast','American','Sweet',345,12,54,9,9,'Rolled oats 45 g, chia seeds, oat milk, strawberries, blueberries, banana, apple, mango','Gluten','Vegan','Fibre rich'],
 ['Avocado Egg Toast','Breakfast','American','Savory',325,14,29,17,7,'Whole wheat bread 2 slices, fried egg, avocado, pepper, olive oil','Eggs,Gluten,Wheat','Vegetarian','Quick bite'],
 ['Spiced Chicken Curry','Dinner','Indian','Spicy',548,40,52,20,6,'Chicken 120 g, wheat naan, yogurt, garlic, onions, tomatoes, chilli, cumin, coriander, ghee','Milk,Gluten,Wheat','Omnivore','High protein'],
 ['Chickpea Garden Salad','Lunch','Mediterranean','Fresh',390,14,50,15,13,'Chickpeas 150 g, avocado, tomato, cucumber, radish, red cabbage, lettuce, sweet potato, lemon','','Vegan','Fibre rich'],
 ['Golden Lemon Rice','Lunch','Indian','Spicy',420,11,67,12,6,'Rice 180 g, peas, coriander, peanuts, mustard seeds, turmeric, lemon, chilli, sunflower oil','Peanuts,Mustard','Vegan','Plant based'],
 ['Banana French Toast','Breakfast','French','Sweet',440,18,56,16,6,'Whole wheat bread 2 slices, egg, milk, banana, blueberries, maple syrup, butter','Eggs,Milk,Gluten,Wheat','Vegetarian','Sweet pick'],
 ['Grilled Lemon Chicken','Dinner','Mediterranean','Savory',470,43,34,18,7,'Chicken breast 130 g, roasted potato, bell peppers, carrots, beans, olive oil, rosemary, lemon','','Omnivore','High protein'],
 ['Pomegranate Greens','Snack','Mediterranean','Fresh',210,5,25,10,7,'Spinach 70 g, pomegranate, carrot, avocado, pumpkin seeds, sesame, lemon','Sesame','Vegan','Plant based'],
 ['Roasted Veggie Quinoa','Dinner','Mediterranean','Savory',405,15,57,13,10,'Quinoa 180 g, tomatoes, asparagus, chickpeas, pumpkin seeds, olive oil, lemon','','Vegan','Fibre rich'],
 ['Fruit & Yogurt Cup','Snack','American','Sweet',240,18,30,5,4,'Greek yogurt 150 g, blueberries, orange, granola (oats, almonds), chia seeds','Milk,Gluten,Tree nuts','Vegetarian','High protein']
].map(([name,meal,cuisine,taste,kcal,protein,carbs,fat,fibre,ingredients,allergens,diet,tag],id)=>
 ({name,meal,cuisine,taste,kcal,protein,carbs,fat,fibre,ingredients,allergens:allergens.split(',').filter(Boolean),diet,tag,id}))

menu.push(...localMeals)
export const options = {
 'Eating style':['Omnivore','Pescatarian','Vegetarian','Vegan'],
 'Allergies':['Milk','Eggs','Peanuts','Tree nuts','Wheat','Gluten','Soy','Fish','Shellfish','Sesame','Mustard','Celery','Lupin','Sulphites'],
 'Nutrition goals':['More protein','More fibre','Lighter meals','More plants'],
 'Favourite cuisines':[...new Set(menu.map(d=>d.cuisine))],
 'Flavours':['Fresh','Savory','Sweet','Spicy'],
 'Daily activity':['Mostly sitting','A mix of sitting and moving','On my feet most of the day'],
 'Exercise habits':['Gym or strength training','Walking','Running or cycling','Sports','Yoga or stretching','Other exercise'],
 'Workout frequency':['Rarely or never','1–2 days a week','3–4 days a week','5 or more days a week'],
 'Meal routine':['Regular meal times','Meal times vary','Often eat on the go']
}
export function conflicts(d,p){
  const banned = (p.avoid||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean)
  return [...d.allergens.filter(a=>p.Allergies?.includes(a)),...banned.filter(s=>[d.ingredients,...d.allergens].join(' ').toLowerCase().includes(s))]
}
function routineScore(p){
 const activity=p['Daily activity']?.[0]
 const exercise=p['Exercise habits']||[]
 const frequency=p['Workout frequency']?.[0]
 const routine=p['Meal routine']?.[0]
 const strength=exercise.includes('Gym or strength training')
 const cardio=exercise.some(v=>v==='Running or cycling'||v==='Sports')
 const training=frequency?options['Workout frequency'].indexOf(frequency)/3:exercise.length?0.5:0
 return d=>{
   const protein=d.protein/45, carbs=d.carbs/70, fibre=d.fibre/15
   const daily=activity==='Mostly sitting'?fibre:
     activity==='On my feet most of the day'?d.kcal/550:
     activity?(protein+fibre)/2:0
   const workout=strength||cardio?((strength?protein:0)+(cardio?carbs:0))/(strength&&cardio?2:1):
     exercise.length?(carbs+fibre)/2:(protein+carbs+fibre)/3
   const quick=d.meal==='Snack'||d.tag==='Quick bite'
   const schedule=routine==='Often eat on the go'?Number(quick)*2:
     routine==='Meal times vary'?Number(quick||d.name.includes('Bowl')):
     routine==='Regular meal times'?Number(d.meal!=='Snack'):0
   return daily+training*workout*2+schedule
 }
}
export const details=[
 ['age','Age (years)',['Under 18','18–24','25–34','35–44','45–54','55–64','65 and over']],
 ['height','Height (cm)',['Under 140','140–149','150–159','160–169','170–179','180–189','190–199','200 and over']],
 ['weight','Weight (kg)',['Under 40','40–49','50–59','60–69','70–79','80–89','90–99','100–119','120 and over']],
 ['goal','What’s your main goal?',['Gain weight','Lose weight','Maintain weight','Build muscle','No specific goal']]
]

function goalScore(p){
 const [age,height,weight]=details.map(([key,,ranges])=>ranges.indexOf(p[key]))
 const shifts={'Gain weight':0.35,'Lose weight':-0.35,'Maintain weight':0,'Build muscle':0.1,'No specific goal':0}
 if(age<1||height<0||weight<0||shifts[p.goal]===undefined)return ()=>0
 // Relative positions within the menu, not daily energy targets.
 const size=(height-4)*0.035+(weight-4)*0.045-(age-3)*0.025
 const position=Math.max(0,Math.min(1,0.5+size+shifts[p.goal]))
 const targets=new Map()
 for(const {meal} of menu){
   if(targets.has(meal))continue
   const calories=menu.filter(d=>d.meal===meal).map(d=>d.kcal)
   const low=Math.min(...calories)
   targets.set(meal,{low,span:Math.max(...calories)-low})
 }
 return d=>{
   const {low,span}=targets.get(d.meal)
   const distance=span?Math.abs((d.kcal-low)/span-position):0
   return p.goal==='Build muscle'?d.protein/10-distance:-2*distance
 }
}
export function suggestions(p,saved,bonus=()=>0){
 const routine=routineScore(p)
 const goal=goalScore(p)
 const likes = Object.values(p).flat()
 const score = d => bonus(d)+goal(d)+routine(d)+Number(likes.includes(d.cuisine)) * 3 + Number(likes.includes(d.taste))*2 +
   (likes.includes('More protein')?d.protein/10:0)+(likes.includes('More fibre')?d.fibre/3:0)+
   (likes.includes('Lighter meals')?(600-d.kcal)/100:0)+(likes.includes('More plants')&&d.diet==='Vegan'?3:0)+
   menu.some(m=>saved.includes(m.id)&&m.cuisine===d.cuisine)*0.5
 const styles = options['Eating style']
 return menu.filter(d=>!conflicts(d,p).length && styles.indexOf(d.diet)>=styles.indexOf(p['Eating style']?.[0]))
   .sort((a,b)=>score(b)-score(a))
}
