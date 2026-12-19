import {env} from 'cloudflare:workers'
import {authenticWebhook,billingEnabled,charge} from '@/lib/billing'
import {backend,json,paymentHistory,savedProfile,syncBillingGraph,syncGraph} from '@/lib/server'

export async function POST(request:Request){
 if(!billingEnabled())return json({error:'Billing is unavailable.'},503)
 const raw=await request.arrayBuffer()
 if(raw.byteLength>128000)return json({error:'Request too large.'},413)
 if(!await authenticWebhook(raw,request.headers.get('X-Razorpay-Signature')))return json({error:'Invalid signature.'},401)
 let event:unknown
 try{event=JSON.parse(new TextDecoder().decode(raw))}catch{return json({error:'Invalid event.'},400)}
 const parsed=charge.safeParse(event)
 if(!parsed.success)return json({received:true})
 const {payment:{entity:p},subscription:{entity:s}}=parsed.data.payload
 if(s.plan_id!==env.RAZORPAY_PLAN_ID||s.current_end<=s.current_start)return json({received:true})
 const db=env.DB!
 try{
  const account=await db.prepare('SELECT owner FROM subscription_checkouts WHERE subscription_id=? OR (subscription_id IS NULL AND reference=?)').bind(s.id,s.notes?.health_buddy_reference??'').first<{owner:string}>()
  if(!account)return json({received:true})
  const iso=(unix:number)=>new Date(unix*1000).toISOString()
  await db.prepare('INSERT OR IGNORE INTO verified_payments(payment_id,owner,amount_paise,currency,paid_at,subscription_id,period_start,period_end) VALUES(?,?,?,?,?,?,?,?)')
   .bind(p.id,account.owner,p.amount,p.currency,iso(p.created_at),s.id,iso(s.current_start),iso(s.current_end)).run()
  if(backend()==='Account storage')return json({received:true})
  const profile=await savedProfile(account.owner)
  if(!profile?.data.consentedAt||await syncGraph(account.owner,profile.version,profile.data)!=='Neo4j'||!await syncBillingGraph(account.owner,await paymentHistory(account.owner))){
   return json({error:'Graph sync pending.'},503)
  }
  return json({received:true})
 }catch{return json({error:'Could not record payment.'},503)}
}
