import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {emptyProfile,schema,foodSchema,kinds} from '../lib/health'
import {suggestions,daysBetween} from '../lib/plan'
import {Planner,ActivityForm} from '../app/plan'

const d=schema.parse(emptyProfile('Test'))
const day='2026-12-19'
d.profile.habit='Balanced'
for(const kind of kinds){
 const meals=suggestions(d,kind)
 assert.ok(meals.length>1)
 for(const food of meals)foodSchema.parse(food)
}
d.profile.habit='Vegan'
d.profile.avoid=['Tree nuts','Gluten']
for(const kind of kinds){
 const meals=suggestions(d,kind)
 assert.ok(meals.length)
 for(const food of meals)assert.doesNotMatch(food.ingredients!,/chicken|paneer|yogurt|almond|oat|chapati/i)
}
assert.equal(daysBetween('2026-12-19','2027-01-02'),14)
d.workouts=[{id:'a',day,name:'Walking',minutes:30,kcal:140},{id:'b',day:'2026-12-12',name:'Cycling',minutes:60,kcal:290}]
d.plans=[{day,kind:'Snack',name:'Fresh fruit'}]
d.readings=[{id:'g',type:'Blood glucose',value:90,when:day+'T12:00'}]
assert.deepEqual(schema.parse(JSON.parse(JSON.stringify(d))),d)
assert.equal(schema.safeParse({...d,workouts:[{...d.workouts[0],minutes:-1}]}).success,false)
const save=async()=>true
const html=renderToStaticMarkup(createElement(Planner,{d,day,save,busy:false,open:()=>{}}))
assert.match(html,/30 min · 140 kcal/)
assert.match(html,/30 \/ 150 min/)
assert.match(html,/Fresh fruit/)
assert.match(renderToStaticMarkup(createElement(ActivityForm,{d,day,save})),/value="140"/)
console.log('Planner checks passed')
