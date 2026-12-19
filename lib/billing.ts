import {env} from 'cloudflare:workers'
import {z} from 'zod'
import type {Payment} from './graph'

export const MONTHLY_PRICE = 3000

export function billingEnabled(){
 return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_PLAN_ID && env.RAZORPAY_WEBHOOK_SECRET)
}

export function plusUntil(payments:Payment[], now=Date.now()){
 const active=payments.filter(p=>p.amountPaise===MONTHLY_PRICE&&p.currency==='INR'&&p.periodStart&&p.periodEnd&&Date.parse(p.periodStart)<=now&&Date.parse(p.periodEnd)>now)
 return Math.max(0,...active.map(p=>Date.parse(p.periodEnd!)))
}
export function hasPlus(payments:Payment[],now=Date.now()){return plusUntil(payments,now)>now}

export async function razorpay(path:string, body?:unknown){
 const response=await fetch('https://api.razorpay.com/v1/'+path,{
  method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(8000),
  headers:{Authorization:'Basic '+btoa(env.RAZORPAY_KEY_ID+':'+env.RAZORPAY_KEY_SECRET),'Content-Type':'application/json'},
  body:body?JSON.stringify(body):undefined,
 })
 if(!response.ok)throw Error('Razorpay request failed')
 return response.json()
}

const entityId=z.string().regex(/^[a-z]+_[A-Za-z0-9]{5,80}$/)
const epoch=z.number().int().positive().max(4102444800)
export const charge=z.object({
 event:z.literal('subscription.charged'),
 payload:z.object({
  subscription:z.object({entity:z.object({
   id:entityId,plan_id:entityId,current_start:epoch,current_end:epoch,
   notes:z.object({health_buddy_reference:z.string().uuid()}).optional()
  })}),
  payment:z.object({entity:z.object({
   id:entityId,amount:z.literal(MONTHLY_PRICE),currency:z.literal('INR'),status:z.literal('captured'),
   amount_refunded:z.literal(0),created_at:epoch,
  })}),
 }),
})

export async function authenticWebhook(raw:ArrayBuffer, signature:string|null){
 if(!env.RAZORPAY_WEBHOOK_SECRET||!signature||!(/^[0-9a-f]{64}$/i).test(signature))return false
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.RAZORPAY_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['verify'])
 return crypto.subtle.verify('HMAC',key,Uint8Array.from(signature.match(/../g)!,x=>parseInt(x,16)),raw)
}
