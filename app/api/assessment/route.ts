import {z} from 'zod'
import {assess} from '@/lib/assess'
import {emptyProfile,foodSchema} from '@/lib/health'
import {hasPlus} from '@/lib/billing'
import {json,owner,paymentHistory,sameSite,savedProfile} from '@/lib/server'

const input=z.object({food:foodSchema,day:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),verified:z.boolean()})

export async function POST(request:Request){
 const user=await owner()
 if(!user||!sameSite(request))return json({error:'Sign in again to continue.'},403)
 const parsed=input.safeParse(await request.json().catch(()=>null))
 if(!parsed.success)return json({error:'Review the product information.'},422)
 const {food,day,verified}=parsed.data
 try{
  const [profile,payments]=await Promise.all([savedProfile(user),paymentHistory(user)])
  const personalized=!!profile?.data.consentedAt&&hasPlus(payments)
  return json({...assess(personalized?profile!.data:emptyProfile(''),food,day,verified),personalized})
 }catch{return json({error:'Could not check the product.'},503)}
}
