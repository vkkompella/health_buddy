import {keys,fmt,unit,titles,totals, type Facts,type Food,type Data,type Key} from './health.ts'

const aliases:Record<string,RegExp>={
 Milk:/\b(?:milk(?:powder|fat|solids)?|dairy|lactose|cheese|cream|whey|butter|casein(?:ate)?|curd|ghee|paneer|yogh?urt)\b|milch|sahne|molke|käse|joghurt|laktose|दूध|दुग्ध|मक्खन|पनीर|दही|घी|लैक्टोज/i,
 Peanuts:/\b(?:peanuts?|groundnuts?)\b|erdn[uü]ss?|मूंगफली|मूँगफली/i,
 'Tree nuts':/almond|walnut|hazelnut|pistachio|pecan|cashew|macadamia|brazil nut|mandel|nuss|nüsse|schalenfrüchte|बादाम|काजू|अखरोट|पिस्ता/i,
 Wheat:/wheat|weizen|atta\b|maida|गेह[ूंँ]+|मैदा/i, Eggs:/\beggs?\b|album[ei]n|\bei(?:er|weiß|gelb|pulver)?\b|hühnerei|अंड|अण्ड/i,
 Soy:/\bsoy(?:beans?|a)?\b|soja|टोफू|सोया|tofu/i, Sesame:/sesame|tahini|sesam|तिल/i,
 Fish:/fish|tuna|salmon|anchov|fisch|lachs|मछली/i,
 Shellfish:/shrimp|prawn|crab|lobster|shellfish|mollusc|krebstier|garnel|झींग/i,
 Mustard:/mustard|senf|सरसों/i,Gluten:/gluten|wheat|rye|barley|malt\b|gerste|weizen|roggen|गेह[ूंँ]+|ग्लूटेन/i
}
export const warningText=/may (?:also )?contain|possible traces|traces of|made (?:on|in)|shared (?:equipment|facility)|kann (?:auch )?(?:spuren|.*enthalten)|spuren von|हो सकत|संभव/i
const norm=(s:string)=>s.toLocaleLowerCase().normalize('NFKC')
export function ingredientMatches(ingredients:string,avoid:string[]){
 const text=norm(ingredients).replace(/\b(?:oat|coconut|rice|soy|almond|cashew|pea)\s+milk\b/g,s=>s.replace('milk','drink')).replace(/\b(cocoa|shea|peanut|almond|nut|apple) butter\b/g,'$1 spread').replace(/\b(?:milk|dairy|gluten|nut|egg|soy)[ -]free\b/g,'').replace(/milchfrei|glutenfrei|erdnussfrei/g,'')
 return avoid.flatMap(item=>{
  const re=aliases[item]||new RegExp(norm(item).replace(/[.*+?^$()|[\]\\{}]/g,'\\$&'),'i')
  let possible=false,listed=false
  for(const sentence of text.split(/[.;\n।]+/)){
   const pos=sentence.search(warningText)
   if(pos<0){if(re.test(sentence))listed=true}
   else if(/हो सकत|संभव/.test(sentence)){if(re.test(sentence))possible=true}
   else {if(re.test(sentence.slice(0,pos)))listed=true;if(re.test(sentence.slice(pos)))possible=true}
  }
  return listed||possible?[{item,possible:!listed}]:[]
 })
}
export function assess(data:Data,food:Food,day:string,verified:boolean){
 const found=ingredientMatches(food.ingredients||'',data.profile.avoid)
 const direct=found.some(x=>!x.possible)
 const lines=found.map(m=>(m.possible?'Possible trace • ':'Listed ingredient • ')+m.item+' matches your avoid list.')
 const today=totals(data.meals.filter(m=>m.day===day))
 const limits=data.records.flatMap(r=>r.nutrient&&r.limit!=null?[{key:r.nutrient,limit:r.limit,name:r.title,label:fmt(r.limit)+' '+unit(r.nutrient)+' per serving'}]:[])
 let high=false
 for(const limit of limits){
   const n=food.facts[limit.key]
   if(n==null)lines.push('Missing • '+titles[limit.key]+' needed for '+limit.name+'.')
   else {
    if(n>limit.limit)high=true
    lines.push((n>limit.limit?'Above limit':'Within limit')+' • '+fmt(n)+' '+unit(limit.key)+' vs '+limit.label+' ('+limit.name+').')
   }
 }
 const required:Key[]=['kcal','protein','sugar','sodium']
 const missing=required.filter(k=>food.facts[k]==null)
 for(const k of [...required,'added'] as Key[]){
  const n=food.facts[k],goal=data.profile.goals[k];if(n==null||goal==null)continue
  const amount=(today.facts[k]??0)+n
  const over=k!=='protein'&&amount>goal
  if(over)high=true
  lines.push((over?'Above daily goal • ':'')+titles[k]+' • '+fmt(n)+' '+unit(k)+' here, '+(today.missing.includes(k)?'at least ':'')+fmt(amount)+' / '+fmt(goal)+' '+unit(k)+' for the day if logged.')
 }
 if(missing.length)lines.push('Missing • '+missing.map(k=>titles[k]).join(', ')+'. Check the nutrition panel.')
 if(!verified||!food.ingredients?.trim())lines.unshift('Check the pack • Confirm the full ingredient and allergen text, including trace warnings.')
 const complete=!!food.ingredients?.trim()&&verified&&!missing.length&&limits.every(r=>food.facts[r.key]!=null)
 const result=direct?(verified?'Avoid':'Possible conflict'):found.length?'Check for traces':high?'Above target':!complete?'Incomplete check':'No listed conflicts'
 if(!found.length&&verified&&food.ingredients?.trim())lines.unshift('No avoid-list match found in the text reviewed.')
 return {result,lines,complete}
}
export function labelFacts(s:string){
 const results:Facts={}
 const names:Partial<Record<Key,string>>={kcal:'energy|calories|brennwert|ऊर्जा',protein:'protein|eiweiß|eiweiss|प्रोटीन',fat:'total fat|fett|fat|वसा',carbs:'carbohydrate[s]?|kohlenhydrate|कार्बोहाइड्रेट',added:'added sugars?|zugesetzter zucker|अतिरिक्त चीनी',sugar:'total sugars?|davon zucker|sugars?|कुल शर्करा',sodium:'sodium|natrium|सोडियम|salz|salt|नमक'}
 for(const k of keys){
  const r=names[k];if(!r)continue
  const m=s.match(new RegExp('(?:'+r+')\\s*[:\\-]?\\s*([0-9]+(?:[.,][0-9]+)?)\\s*(kcal|kj|mg|g|ग्राम|मि\\.ग्रा\\.)?','i'))
  if(!m)continue
  if(k==='sugar'&&/added\s*$/i.test(s.slice(0,m.index)))continue
  const salt=/^(salz|salt|नमक)/i.test(m[0])
  const v=Number(m[1].replace(',','.')),u=m[2]?.toLowerCase()
  if(k==='sodium'&&!u)continue
  results[k]=+(v*(k==='sodium'?(u==='g'||u==='ग्राम'?1000:1)/(salt?2.5:1):u==='kj'?1/4.184:u==='mg'?.001:1)).toFixed(2)
 }
 return results
}
export function scale(facts:Facts,qty:number):Facts{
 return Object.fromEntries(keys.filter(k=>facts[k]!=null).map(k=>[k,+(facts[k]!*qty).toFixed(3)]))
}
