import {z} from 'zod'

export const keys=['kcal','protein','carbs','fat','sugar','sodium','added'] as const
export type Key=typeof keys[number]
export const titles:Record<Key,string>={kcal:'Energy',protein:'Protein',carbs:'Carbs',fat:'Fat',sugar:'Total sugar',sodium:'Sodium',added:'Added sugar'}
export const unit=(k:Key)=>k==='kcal'?'kcal':k==='sodium'?'mg':'g'
export const kinds=['Breakfast','Lunch','Dinner','Snack'] as const
export type Kind=typeof kinds[number]
const num=z.number().finite().min(0).max(1e8)
const amount=num.positive()
const id=z.string().min(1).max(100)
const title=z.string().trim().min(1).max(120)
const values=z.object({kcal:num,protein:num,carbs:num,fat:num,sugar:num,sodium:num,added:num})
export type Facts=Partial<z.infer<typeof values>>
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const portion=z.object({name:title,quantity:amount,measure:z.string().max(80)})
const dish=z.object({
 id,name:title,measure:title,facts:values.partial(),img:z.enum(['oats','greens','toast','granola','fruit','dal']).optional(),
 parts:z.array(portion).max(100).optional(),yield:amount.optional(),source:z.string().max(140).optional(),
 ingredients:z.string().max(6000).optional(),barcode:z.string().max(18).optional()
})
const meal=z.object({id,day:date,time:z.string().regex(/^\d{2}:\d{2}$/),kind:z.enum(kinds),food:dish,qty:amount})
const reading=z.object({id,when:z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),type:z.enum(['Weight','Blood pressure','Height']),value:amount,low:amount.optional()})
const profile=z.object({name:title,age:z.number().int().min(18).max(130),goal:title,habit:z.string().max(160),avoid:z.array(title).max(30),goals:values})
const scan=z.object({id,food:dish,day:date,at:z.string().max(40),result:title,lines:z.array(z.string().max(400)).max(80),complete:z.boolean()})
export const schema=z.object({profile,readings:z.array(reading).max(1500),meals:z.array(meal).max(3000),recipes:z.array(dish).max(250),checks:z.array(scan).max(500),reports:z.array(z.enum(['salt','sweets'])).max(2),rules:z.array(z.enum(['salt','sweets'])).max(2)})
export type Data=z.infer<typeof schema>
export type Food=z.infer<typeof dish>
export type Meal=z.infer<typeof meal>
export type Reading=z.infer<typeof reading>
export type Scan=z.infer<typeof scan>
export type Profile=Data['profile']
export type ReportId=Data['reports'][number]
export const reports={
 salt:{name:'Sodium review',date:'12 Nov 2026',line:'Limit sodium to 300 mg per snack.',label:'300 mg sodium per snack',key:'sodium' as Key,limit:300},
 sweets:{name:'Nutrition follow-up',date:'26 Nov 2026',line:'Limit added sugar to 6 g per snack.',label:'6 g added sugar per snack',key:'added' as Key,limit:6}
}
export const uid=()=>crypto.randomUUID()
export const stamp=(n:Date=new Date())=>[n.getFullYear(),String(n.getMonth()+1).padStart(2,'0'),String(n.getDate()).padStart(2,'0')].join('-')
export const shift=(day:string,delta:number)=>{const x=new Date(day+'T12:00');x.setDate(x.getDate()+delta);return stamp(x)}
export const showDay=(s:string)=>new Date(s+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
export const fmt=(v?:number)=>v==null?'—':v.toLocaleString('en-US',{maximumFractionDigits:1})
export const nowTime=()=>new Date().toTimeString().slice(0,5)
export const labels=['Milk','Peanuts','Tree nuts','Wheat','Eggs','Soy','Sesame','Fish','Shellfish','Mustard','Gluten']
export function totals(portions: {food:Food,qty:number}[],divide=1){
 const facts:Facts={},missing:Key[]=[]
 for(const key of keys){
   let sum=0, known=0
   for(const {food,qty} of portions){const x=food.facts[key];if(x!=null){sum+=qty*x;known++}}
   if(known!==portions.length)missing.push(key)
   if(known||!portions.length)facts[key]=Math.round(1000*sum/divide)/1000
 }
 return {facts,missing}
}
export function recipe(name:string,items:{food:Food,qty:number}[],count:number):Food{
 const {facts,missing}=totals(items,count)
 for(const k of missing)delete facts[k]
 return {id:uid(),name,measure:'serving',facts,source:'Saved recipe',yield:count,parts:items.map(({food,qty})=>({name:food.name,measure:food.measure,quantity:qty}))}
}
function item(id:string,name:string,measure:string,kcal:number,protein:number,carbs:number,fat:number,sugar:number,sodium:number,added?:number,img?:Food['img']):Food{
 return {id,name,measure,facts:{kcal,protein,carbs,fat,sugar,sodium,added},img,source:'Typical portion · estimate'}
}
// Illustrative cooked servings and common household measures. Users can edit via manual entry.
export const foods=[
 item('oats','Blueberry oatmeal','bowl (280 g)',384,14,62,9,15,112,4,'oats'),
 item('greens','Grilled chicken salad','bowl (350 g)',536,48,38,21,6,613,2,'greens'),
 item('fruit','Fresh fruit bowl','bowl (250 g)',156,2,36,1,26,8,0,'fruit'),
 item('toast','Avocado toast','slice (105 g)',208,6,23,10,1,245,0,'toast'),
 item('dal','Dal and rice','plate (320 g)',410,16,68,8,3,490,0,'dal'),
 item('granola','Honey & oat granola','serving (45 g)',202,6,28,8,9,85,7,'granola'),
 item('rice','Cooked white rice','cup (158 g)',205,4.3,44.5,.4,.1,2,0),
 item('lentil','Cooked lentils','cup (198 g)',230,18,40,.8,3.6,4,0),
 item('roti','Chapati','piece (40 g)',120,4,22,2,1,75,0),
 item('banana','Banana','medium (118 g)',105,1.3,27,.4,14,1,0),
 item('egg','Boiled egg','large (50 g)',78,6.3,.6,5.3,.6,62,0),
 item('apple','Apple','medium (182 g)',95,.5,25,.3,19,2,0),
 item('chicken','Grilled chicken breast','100 g',165,31,0,3.6,0,74,0),
 item('oil','Olive oil','tbsp (14 g)',119,0,0,13.5,0,0,0),
 item('salt','Table salt','tsp (6 g)',0,0,0,0,0,2325,0),
 item('almond','Almonds','handful (28 g)',164,6,6,14,1,0,0),
 item('yogurt','Plain Greek yogurt','cup (170 g)',100,17,6,.7,6,61,0),
 item('milk','Whole milk','cup (244 ml)',149,7.7,11.7,8,12,105,0),
 item('salmon','Baked salmon','fillet (150 g)',309,33,0,18,0,90,0),
 item('chickpeas','Cooked chickpeas','cup (164 g)',269,14.5,45,4.3,8,11,0),
 item('tomato','Tomato','medium (123 g)',22,1.1,4.8,.2,3.2,6,0),
 item('coffee','Black coffee','cup (240 ml)',2,.3,0,0,0,5,0),
 item('potato','Baked potato','medium (173 g)',161,4.3,37,.2,2,17,0),
 item('spinach','Raw spinach','cup (30 g)',7,.9,1,.1,.1,24,0),
 item('sugar','Sugar','tsp (4 g)',16,0,4,0,4,0,4),
 item('curry','Vegetable curry','cup (240 g)',195,5,22,10,5,450),
 item('paneer','Paneer','100 g',265,18,2,21,2,22,0),
 item('oat','Rolled oats','100 g',379,13,68,6.5,1,6,0)
]
export function seed(today=stamp()):Data{
 const profile={name:'Alex Morgan',age:35,goal:'Weight management',habit:'Balanced diet',avoid:['Milk'],goals:{kcal:2000,protein:100,carbs:250,fat:65,sugar:90,added:25,sodium:2000}}
 const readings:Reading[]=[]
 const weights=[82.5,82,82.2,81.9,81.2,81.3,80.8,81.1,80.5,80.6,80.2,80.5]
 const pressures=[128,130,125,126,122,125,120,124,123,118,122,120]
 weights.forEach((value,i)=>{
   const when=shift(today,3*(i-11))+'T07:30'
   readings.push({id:'w'+i,when,type:'Weight',value},{id:'b'+i,when,type:'Blood pressure',value:pressures[i],low:[84,86,82,85,80,82,79,82,81,77,81,80][i]})
 })
 readings.push({id:'height',when:today+'T07:30',type:'Height',value:175})
 const meals:Meal[]=[{id:'breakfast',day:today,kind:'Breakfast',time:'08:15',food:foods[0],qty:1},{id:'lunch',kind:'Lunch',day:today,time:'12:45',food:foods[1],qty:1},{id:'snack',kind:'Snack',day:today,time:'15:30',food:foods[2],qty:1}]
 for(let n=1;n<=5;n++)meals.push(...meals.slice(0,3).map((m,i)=>({...m,id:m.id+n,day:shift(today,-n),food:foods[(i+n)%6]})),{id:'dinner'+n,kind:'Dinner',day:shift(today,-n),time:'19:15',food:foods[4],qty:1})
 const bar:Food={id:'demo-bar',name:'Chocolate protein bar',ingredients:'Oats, dates, cocoa, milk, almonds',measure:'1 bar (45 g)',source:'Demo label',facts:{kcal:190,protein:11,sugar:12,added:8,fat:6,carbs:22}}
 const check:Scan={id:'demo-check',food:bar,day:today,at:'10:30',result:'Avoid',lines:['Listed ingredient • Milk matches your avoid list.','Missing • Sodium needed for Sodium review.'],complete:false}
 return {profile,readings,meals,reports:['salt'],rules:['salt'],recipes:[],checks:[check]}
}
export const readingsFor=(data:Data,type:Reading['type'])=>data.readings.filter(x=>x.type===type).sort((a,b)=>a.when.localeCompare(b.when))
export function reportFile(key:ReportId){
 const r=reports[key]; return ['HEALTH BUDDY    /    FICTIONAL SAMPLE','',r.name,r.date,'Example patient: Alex Morgan','',r.line,'','Demonstration only. This file is not medical advice.'].join('\n')
}
