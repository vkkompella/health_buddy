import {env} from 'cloudflare:workers'
import {stamp,seed,schema} from '@/lib/health'
import {owner,json,syncGraph,readState,persist,conflict,sameSite} from '@/lib/server'
export const dynamic='force-dynamic'
function today(request:Request){
 const day=new URL(request.url).searchParams.get('day')
 return day&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day))?day:stamp()
}
export async function GET(request:Request){
 const user=await owner();if(!user)return json({error:'Please sign in to continue.'},401)
 try{return json({...await readState(user,today(request)),vision:!!env.OPENAI_API_KEY})}
 catch{return json({error:'Your profile could not be loaded. Check the database connection.'},503)}
}
export async function PUT(request:Request){
 const user=await owner()
 if(!user||!sameSite(request))return json({error:'Sign in again to save.'},403)
 if(!request.headers.get('content-type')?.startsWith('application/json')||Number(request.headers.get('content-length'))>1000000)return json({error:'Request too large.'},413)
 const payload=await request.json().catch(()=>null) as any
 const value=schema.safeParse(payload?.reset===true?seed(today(request)):payload?.data)
 if(!value.success||!Number.isSafeInteger(payload?.version)||payload.version<1)return json({error:'Check the values and try again.'},422)
 try{
   if(!await persist(user,payload.version,value.data))return conflict()
   return json({version:payload.version+1,backend:await syncGraph(user,payload.version+1,value.data),...(payload.reset?{data:value.data}:{})})
 }catch{return json({error:'Save failed. Your last saved record is unchanged. Try again.'},503)}
}
