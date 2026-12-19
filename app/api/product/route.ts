import {owner,json} from '@/lib/server'
import {keys,type Facts} from '@/lib/health'
export async function GET(request:Request){
 if(!await owner())return json({error:'Sign in first.'},401)
 const code=new URL(request.url).searchParams.get('code')||''
 if(!/^\d{8,14}$/.test(code))return json({error:'Check the barcode digits.'},400)
 try{
  const url='https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=product_name,brands,quantity,ingredients_text,ingredients_text_en,ingredients_text_hi,ingredients_text_de,nutriments,nutrition_data_per,serving_size,allergens_tags,traces_tags'
  const r=await fetch(url,{headers:{'User-Agent':'HealthBuddyDemo/1.0 ('+new URL(request.url).origin+')'},signal:AbortSignal.timeout(9500)})
  const p=((await r.json()) as any)?.product
  if(!r.ok||!p)throw Error()
  const m=p.nutriments||{},facts:Facts={}
  const names=['energy-kcal','proteins','carbohydrates','fat','sugars','sodium','added-sugars']
  const basis=p.serving_size&&m['energy-kcal_serving']!=null?'serving':'100g'
  keys.forEach((k,i)=>{const v=m[names[i]+'_'+basis];if(typeof v==='number'&&v>=0)facts[k]=+(v*(k==='sodium'?1000:1)).toFixed(3)})
  const listing=[p.ingredients_text_en,p.ingredients_text_de,p.ingredients_text_hi,p.ingredients_text].filter(Boolean)[0]||''
  const extra=(name:string)=>p[name]?.map((v:string)=>v.replace(/^..:/,'')).join(', ')
  return json({name:[p.brands,p.product_name,p.quantity].filter(Boolean).join(' · ').slice(0,120),measure:basis==='100g'?'100 g or 100 ml':String(p.serving_size).slice(0,90),facts,ingredients:[listing,extra('allergens_tags')?'Contains '+extra('allergens_tags'):'',extra('traces_tags')?'May contain '+extra('traces_tags'):''].filter(Boolean).join('\n').slice(0,6000)})
 }catch{return json({error:'No verified match. Photograph the label or enter the details below.'},404)}
}
