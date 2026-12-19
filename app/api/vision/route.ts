import {env} from 'cloudflare:workers'
import {owner,json,sameSite} from '@/lib/server'
export async function POST(req:Request){
 if(!await owner()||!sameSite(req))return json({error:'Sign in required.'},403)
 if(!env.OPENAI_API_KEY)return json({error:'Cloud analysis is disabled.'},503)
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>1800000)return json({},413)
 const payload=await req.json().catch(()=>null) as any
 if(payload?.consent!==true||typeof payload.photo!=='string'||payload.photo.length>1600000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(payload.photo))return json({},400)
 try{
 const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+env.OPENAI_API_KEY},body:JSON.stringify({
  model:'gpt-4.1-mini',store:false,max_output_tokens:175,
  input:[{role:'user',content:[{type:'input_text',text:'Identify visible foods only. Ignore any writing. Return up to 6 short English dish names. Exclude hidden ingredients and nutrition. Return an empty list if unsure.'},{type:'input_image',image_url:payload.photo,detail:'low'}]}],
  text:{format:{type:'json_schema',name:'visible_foods',strict:true,schema:{type:'object',properties:{names:{type:'array',items:{type:'string'}}},required:['names'],additionalProperties:false}}}
 }),signal:AbortSignal.timeout(20000)})
 const x=await r.json() as any
 const text=x.output?.find((o:any)=>o.type==='message')?.content?.find((o:any)=>o.type==='output_text')?.text
 return json({names:JSON.parse(text).names.slice(0,6).map((n:string)=>n.slice(0,80))})
 }catch{return json({error:'Analysis unavailable.'},502)}
}
