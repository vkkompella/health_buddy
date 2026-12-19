import {type Data,type Food} from './health.ts'

export type NodeKind='Measurement'|'HealthRecord'|'HealthConcern'|'Food'|'Ingredient'|'Payment'
export type Link='HAS_MEASUREMENT'|'HAS_HEALTH_RECORD'|'HAS_HEALTH_CONCERN'|'AVOIDS'|'CHECKED'|'CONTAINS'|'ATE'|'SAVED'|'MADE_PAYMENT'
export type Vertex={key:string,kind:NodeKind,props:Record<string,unknown>}
export type Edge={from:string,to:string,type:Link,props:Record<string,unknown>}
export type Payment={id:string,amountPaise:number,currency:string,paidAt:string,subscriptionId:string|null,periodStart:string|null,periodEnd:string|null}
export function project(d:Data,payments:Payment[]=[]){
 const nodes=new Map<string,Vertex>(),edges:Edge[]=[]
 const person={name:d.profile.name,age:d.profile.age,fitnessGoal:d.profile.goal,diet:d.profile.habit,...Object.fromEntries(Object.entries(d.profile.goals).map(([k,v])=>['goal_'+k,v]))}
 function node(kind:NodeKind,id:string,props:Vertex['props']){
  const key=kind+':'+id;nodes.set(key,{kind,key,props});return key
 }
 function edge(type:Link,to:string,props:Edge['props']={},from='me'){edges.push({type,from,to,props})}
 const ingredient=(s:string)=>node('Ingredient',s.toLowerCase(),{name:s})
 d.profile.avoid.forEach(a=>edge('AVOIDS',ingredient(a)))
 d.readings.forEach(x=>edge('HAS_MEASUREMENT',node('Measurement',x.id,{...x,unit:x.type==='Weight'?'kg':x.type==='Height'?'cm':'mmHg'})))
 for(const concern of d.profile.conditions)edge('HAS_HEALTH_CONCERN',node('HealthConcern',concern.toLowerCase(),{name:concern,source:'self-reported'}))
 for(const record of d.records)edge('HAS_HEALTH_RECORD',node('HealthRecord',record.id,{...record,name:record.title,source:'self-reported'}))
 const food=(f:Food)=>{
   if(nodes.has('Food:'+f.id))return 'Food:'+f.id
   const key=node('Food',f.id,{name:f.name,measure:f.measure,barcode:f.barcode,...f.facts,source:f.source,description:f.ingredients,servings:f.yield})
   for(const part of f.parts||[])edge('CONTAINS',ingredient(part.name),{quantity:part.quantity,unit:part.measure},key)
   const names=(f.ingredients||'').split(/[.;\n।]/,1)[0].replace(/^(ingredients|zutaten|सामग्री)\s*:?\s*/i,'').split(/[,、]/).map(s=>s.trim()).filter(Boolean)
   for(const n of names.slice(0,80))edge('CONTAINS',ingredient(n),{source:'label text'},key)
   return key
 }
 for(const f of d.recipes)edge('SAVED',food(f))
 for(const x of d.meals)edge('ATE',food(x.food),{eventId:x.id,day:x.day,time:x.time,meal:x.kind,quantity:x.qty,portion:x.food.measure,...Object.fromEntries(Object.entries(x.food.facts).map(([k,v])=>[k,v!*x.qty]))})
 for(const x of d.checks)edge('CHECKED',food(x.food),{eventId:x.id,day:x.day,time:x.at,result:x.result,reasons:x.lines,complete:x.complete})
 for(const p of payments)edge('MADE_PAYMENT',node('Payment',p.id,{name:'Razorpay payment',paymentId:p.id,amountPaise:p.amountPaise,currency:p.currency,paidAt:p.paidAt,subscriptionId:p.subscriptionId,periodStart:p.periodStart,periodEnd:p.periodEnd,status:'captured'}))
 return {person,nodes:[...nodes.values()],edges}
}

// Only fixed labels and relationship types enter the statement. All content is parameterized.
const kinds:NodeKind[]=['Measurement','Food','HealthRecord','HealthConcern','Ingredient']
const links:Link[]=['HAS_MEASUREMENT','HAS_HEALTH_RECORD','HAS_HEALTH_CONCERN','AVOIDS','CHECKED','CONTAINS','ATE','SAVED']
export const cypher=[
 'MERGE (p:HealthBuddy:Person {owner:$owner, key:"me"}) ON CREATE SET p.rev=0',
 'SET p.rev=p.rev+0 WITH p WHERE p.rev<$version OR (p.rev=$version AND coalesce(p.profileSchema,0)<2)',
 'OPTIONAL MATCH (old:HealthBuddy {owner:$owner}) WHERE old <> p AND NOT old:Payment WITH p,collect(old) AS obsolete,p.subscriptionPaid AS paid,p.subscriptionPaidAt AS paidAt,p.subscriptionPaidThrough AS paidThrough',
 'FOREACH (n IN obsolete | DETACH DELETE n)',
 'SET p=$person,p.owner=$owner,p.key="me",p.rev=$version,p.profileSchema=2,p.subscriptionPaid=coalesce(paid,false),p.subscriptionPaidAt=paidAt,p.subscriptionPaidThrough=paidThrough',
 ...kinds.map(k=>'FOREACH (row IN [n IN $nodes WHERE n.kind="'+k+'"] | CREATE (n:HealthBuddy:'+k+') SET n=row.props,n.owner=$owner,n.key=row.key)'),
 'WITH p CALL (p) { UNWIND $edges AS rel MATCH (a:HealthBuddy {owner:$owner,key:rel.from}),(b:HealthBuddy {owner:$owner,key:rel.to})',
 ...links.map(k=>'FOREACH (_ IN CASE WHEN rel.type="'+k+'" THEN [1] ELSE [] END | CREATE (a)-[e:'+k+']->(b) SET e=rel.props)'),
 'RETURN count(rel) AS linked } RETURN linked'
].join('\n')

// Called only for payment records that have been verified server-side.
export const billingCypher=[
 'MATCH (p:HealthBuddy:Person {owner:$owner,key:"me"})',
 'UNWIND $payments AS row',
 'MERGE (n:HealthBuddy:Payment {owner:$owner,key:row.key})',
 'SET n=row.props,n.owner=$owner,n.key=row.key',
 'MERGE (p)-[:MADE_PAYMENT]->(n)',
 'WITH p,count(n) AS linked,max(n.paidAt) AS paidAt,max(n.periodEnd) AS paidThrough',
 'SET p.subscriptionPaid=true,p.subscriptionPaidAt=CASE WHEN p.subscriptionPaidAt IS NULL OR p.subscriptionPaidAt<paidAt THEN paidAt ELSE p.subscriptionPaidAt END,p.subscriptionPaidThrough=CASE WHEN p.subscriptionPaidThrough IS NULL OR p.subscriptionPaidThrough<paidThrough THEN paidThrough ELSE p.subscriptionPaidThrough END',
 'RETURN linked'
].join('\n')
