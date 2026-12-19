import {env} from 'cloudflare:workers'
import {z} from 'zod'
import {billingEnabled,hasPlus,MONTHLY_PRICE,razorpay} from '@/lib/billing'
import {json,owner,paymentHistory,sameSite,savedProfile} from '@/lib/server'

const subscription=z.object({id:z.string().regex(/^sub_[A-Za-z0-9]+$/),short_url:z.string().url()})
type Checkout={reference:string,subscription_id:string|null,url:string|null}

export async function POST(request:Request){
 const user=await owner()
 if(!user||!sameSite(request))return json({error:'Sign in again to continue.'},403)
 if(!billingEnabled())return json({error:'Plus checkout is not available yet.'},503)
 const db=env.DB!
 try{
  if(!(await savedProfile(user))?.data.consentedAt)return json({error:'Set up your profile before upgrading.'},409)
  if(hasPlus(await paymentHistory(user)))return json({error:'Plus is already active.'},409)
  const current=await db.prepare('SELECT reference,subscription_id,url FROM subscription_checkouts WHERE owner=?').bind(user).first<Checkout>()
  if(current?.url){
   if(!current.subscription_id)return json({error:'Checkout is still being prepared.'},409)
   const remote=z.object({status:z.string()}).parse(await razorpay('subscriptions/'+current.subscription_id))
   if(remote.status==='created')return json({url:current.url})
   if(!['expired','cancelled','completed'].includes(remote.status))return json({error:'A Razorpay subscription is already on file. Allow time for your payment to appear.'},409)
  }else if(current)return json({error:'A checkout is already being prepared. Contact support if this continues.'},409)

  const plan=z.object({period:z.literal('monthly'),interval:z.literal(1),item:z.object({currency:z.literal('INR'),amount:z.literal(MONTHLY_PRICE)})})
  plan.parse(await razorpay('plans/'+encodeURIComponent(env.RAZORPAY_PLAN_ID!)))
  const ref=crypto.randomUUID()
  const claim=current
   ?await db.prepare('UPDATE subscription_checkouts SET reference=?,subscription_id=NULL,url=NULL WHERE owner=? AND reference=?').bind(ref,user,current.reference).run()
   :await db.prepare('INSERT OR IGNORE INTO subscription_checkouts(owner,reference) VALUES(?,?)').bind(user,ref).run()
  if(claim.meta.changes!==1)return json({error:'A checkout is already being prepared.'},409)
  // Keep the reservation if the provider request has an uncertain result.
  const result=subscription.parse(await razorpay('subscriptions',{plan_id:env.RAZORPAY_PLAN_ID,total_count:12,customer_notify:false,notes:{health_buddy_reference:ref}}))
  const url=new URL(result.short_url)
  if(url.protocol!=='https:'||!['rzp.io','razorpay.com'].includes(url.hostname)||url.username||url.password)throw Error('Invalid checkout URL')
  await db.prepare('UPDATE subscription_checkouts SET subscription_id=?,url=? WHERE owner=? AND reference=?').bind(result.id,url.href,user,ref).run()
  return json({url:url.href})
 }catch{return json({error:'Could not open Razorpay checkout. Try again or contact support.'},503)}
}
