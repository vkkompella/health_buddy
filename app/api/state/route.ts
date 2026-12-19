import {env} from 'cloudflare:workers'
import {schema} from '@/lib/health'
import {getChatGPTUser} from '@/app/chatgpt-auth'
import {billingEnabled,hasPlus} from '@/lib/billing'
import {owner,json,syncGraph,readState,persist,conflict,sameSite,savedProfile} from '@/lib/server'
export const dynamic='force-dynamic'
export async function GET(){
 const user=await owner();if(!user)return json({error:'Please sign in to continue.'},401)
 const identity=await getChatGPTUser()
 const displayName=(identity?.fullName||'').trim().slice(0,120)
 try{
   const state=await readState(user,displayName)
   return json({...state,vision:!!env.OPENAI_API_KEY,billing:billingEnabled(),plus:hasPlus(state.payments)})
 }
 catch{return json({error:'Your profile could not be loaded. Check the database connection.'},503)}
}
export async function PUT(request:Request){
 const user=await owner()
 if(!user||!sameSite(request))return json({error:'Sign in again to save.'},403)
 if(!request.headers.get('content-type')?.startsWith('application/json')||Number(request.headers.get('content-length'))>1000000)return json({error:'Request too large.'},413)
 const payload=await request.json().catch(()=>null) as any
 const value=schema.safeParse(payload?.data)
 if(!value.success||!value.data.consentedAt||!Number.isSafeInteger(payload?.version)||payload.version<0)return json({error:'Check the values and try again.'},422)
 try{
   const prior=await savedProfile(user)
   const data={...value.data,consentedAt:prior?.data.consentedAt||new Date().toISOString()}
   if(!await persist(user,payload.version,data))return conflict()
   return json({version:payload.version+1,backend:await syncGraph(user,payload.version+1,data),data})
 }catch{return json({error:'Save failed. Your last saved record is unchanged. Try again.'},503)}
}
