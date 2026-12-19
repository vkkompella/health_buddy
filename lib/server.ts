import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '@/app/chatgpt-auth'
import {project,cypher,billingCypher,type Payment} from './graph'
import {emptyProfile,schema,type Data} from './health'

export async function owner(){
 const u=await getChatGPTUser()
 if(!u)return null
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('healthbuddy:v1:'+u.userId))
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
}
export function sameSite(request:Request){
 const src=request.headers.get('Origin')
 return request.headers.get('sec-fetch-site')!=='cross-site'&&(!src||new URL(src).host===new URL(request.url).host)
}
export const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}})
export const conflict=()=>json({error:'This profile changed in another window. Reload it before saving.'},409)
export function backend(){
 const settings=[env.NEO4J_URI,env.NEO4J_DATABASE,env.NEO4J_USERNAME,env.NEO4J_PASSWORD]
 if(settings.some(Boolean)&&!settings.every(Boolean))throw new Error('Incomplete graph configuration')
 return settings.every(Boolean)?'Neo4j':'Account storage'
}
export async function query(statement:string,parameters:Record<string,unknown>){
 const url=new URL(env.NEO4J_URI!.replace(/^neo4j\+s:\/\//,'https://'))
 if(url.protocol!=='https:'||!url.hostname.endsWith('.databases.neo4j.io'))throw Error('Aura host required')
 const res=await fetch(url.origin+'/db/'+encodeURIComponent(env.NEO4J_DATABASE!)+'/query/v2',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(8500),headers:{
 'Content-Type':'application/json','Accept':'application/json','Authorization':'Basic '+btoa(env.NEO4J_USERNAME+':'+env.NEO4J_PASSWORD)
 },body:JSON.stringify({statement,parameters})})
 const payload=await res.json().catch(()=>({})) as {errors?:{code?:string}[],data?:{values?:unknown[][]}}
 if(!res.ok||payload.errors?.length||!payload.data?.values){console.error('Graph HTTP status',res.status,payload.errors?.[0]?.code||'No values');throw Error('Graph request unsuccessful')}
 return payload.data.values
}
export async function persist(who:string,version:number,d:Data){
 const body=JSON.stringify(d)
 if(body.length>650000)throw Error('Profile size exceeded')
 const db=env.DB!
 const out=version===0
  ?await db.prepare('INSERT OR IGNORE INTO demo_profiles(owner,version,body) VALUES(?,1,?)').bind(who,body).run()
  :await db.prepare('UPDATE demo_profiles SET body=?, version=version+1 WHERE owner=? AND version=?').bind(body,who,version).run()
 return out.meta.changes===1
}
// The local version is durable first. Retry a missed projection on the next load.
export async function syncGraph(who:string,version:number,data:Data){
 let phase='configuration'
 try{
   if(backend()!=='Neo4j')return 'Account storage'
   phase='read'
   const rows=await query('MATCH (p:HealthBuddy:Person {owner:$owner,key:"me"}) RETURN p.rev,p.profileSchema',{owner:who})
   const rev=Number(rows[0]?.[0]??0)
   if(rev===version&&rows[0]?.[1]===2)return 'Neo4j'
   if(rev>version)return 'Account storage · sync pending'
   phase='write'
   const graph=project(data)
   const linked=await query(cypher,{owner:who,version,...graph})
   if(linked[0]?.[0]===graph.edges.length)return 'Neo4j'
 }catch(e){console.error('Aura unavailable',phase,e instanceof Error?e.name:'error')}
 return 'Account storage · sync pending'
}
export async function paymentHistory(who:string):Promise<Payment[]>{
 const rows=await env.DB!.prepare('SELECT payment_id,amount_paise,currency,paid_at,subscription_id,period_start,period_end FROM verified_payments WHERE owner=? ORDER BY paid_at DESC LIMIT 100').bind(who).all<{
  payment_id:string,amount_paise:number,currency:string,paid_at:string,subscription_id:string|null,period_start:string|null,period_end:string|null
 }>()
 return rows.results.map(x=>({id:x.payment_id,amountPaise:x.amount_paise,currency:x.currency,paidAt:x.paid_at,subscriptionId:x.subscription_id,periodStart:x.period_start,periodEnd:x.period_end}))
}
export async function syncBillingGraph(who:string,payments:Payment[]){
 if(!payments.length)return true
 try{
  const rows=payments.map(x=>({key:'Payment:'+x.id,props:{name:'Razorpay payment',paymentId:x.id,amountPaise:x.amountPaise,currency:x.currency,paidAt:x.paidAt,subscriptionId:x.subscriptionId,periodStart:x.periodStart,periodEnd:x.periodEnd,status:'captured'}}))
  const linked=await query(billingCypher,{owner:who,payments:rows})
  return Number(linked[0]?.[0])===payments.length
 }catch(e){console.error('Billing graph unavailable',e instanceof Error?e.name:'error');return false}
}
export async function savedProfile(who:string){
 const row=await env.DB!.prepare('SELECT version,body FROM demo_profiles WHERE owner=?').bind(who).first<{version:number,body:string}>()
 if(!row)return null
 const data=schema.parse(JSON.parse(row.body))
 return {version:row.version,data}
}
export async function readState(who:string,name:string){
 const row=await savedProfile(who)
 const data=row?.data.consentedAt?row.data:emptyProfile(name)
 const payments=await paymentHistory(who)
 const backend=row?.data.consentedAt?await syncGraph(who,row.version,data):'Setup required'
 return {version:row?.version??0,data,payments,backend:backend==='Neo4j'&&!(await syncBillingGraph(who,payments))?'Account storage · sync pending':backend}
}
