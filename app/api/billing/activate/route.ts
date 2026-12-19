import {env} from 'cloudflare:workers'
import {json,owner,paymentHistory,sameSite} from '@/lib/server'
import {plusUntil} from '@/lib/billing'

const origins=new Set(['https://appassets.androidplatform.net','http://127.0.0.1:4174'])
function cors(request:Request,response:Response){
 const origin=request.headers.get('Origin')
 if(origin&&origins.has(origin)){
  response.headers.set('Access-Control-Allow-Origin',origin)
  response.headers.set('Access-Control-Allow-Methods','POST')
  response.headers.set('Access-Control-Allow-Headers','Content-Type')
  response.headers.set('Vary','Origin')
 }
 return response
}
export function OPTIONS(request:Request){return cors(request,new Response(null,{status:204}))}

async function digest(code:string){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code))
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}

// An activation grants local features only. It cannot read a profile or initiate checkout.
export async function POST(request:Request){
 const db=env.DB!
 if(origins.has(request.headers.get('Origin')||'')){
  const reply=(body:unknown,status=200)=>cors(request,json(body,status))
  const code=(await request.json().catch(()=>null) as {code?:unknown}|null)?.code
  if(typeof code!=='string'||!/^[a-f0-9]{32}$/.test(code))return reply({error:'Invalid code'},400)
  const row=await db.prepare('DELETE FROM activation_codes WHERE digest=? AND expires>? RETURNING owner')
   .bind(await digest(code),Date.now()).first<{owner:string}>()
  if(!row)return reply({error:'Expired or used code'},403)
  const until=plusUntil(await paymentHistory(row.owner))
  return until?reply({until}):reply({error:'No active subscription'},403)
 }
 if(!sameSite(request))return json({error:'Sign in required'},403)
 const user=await owner()
 if(!user||!plusUntil(await paymentHistory(user)))return json({error:'Active Plus required'},403)
 const code=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
 await db.prepare('INSERT OR REPLACE INTO activation_codes(owner,digest,expires) VALUES(?,?,?)')
  .bind(user,await digest(code),Date.now()+600000).run()
 return json({code})
}
