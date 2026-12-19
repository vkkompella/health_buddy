import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '@/app/chatgpt-auth'
import {project,cypher} from './graph'
import {schema,seed,type Data} from './health'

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
 return settings.every(Boolean)?'Neo4j':'Demo storage'
}
async function query(statement:string,parameters:Record<string,unknown>){
 const url=new URL(env.NEO4J_URI!.replace(/^neo4j\+s:\/\//,'https://'))
 if(url.protocol!=='https:'||!url.hostname.endsWith('.databases.neo4j.io'))throw Error('Aura host required')
 const res=await fetch(url.origin+'/db/'+encodeURIComponent(env.NEO4J_DATABASE!)+'/query/v2',{method:'POST',redirect:'error',headers:{
 'Content-Type':'application/json','Accept':'application/json','Authorization':'Basic '+btoa(env.NEO4J_USERNAME+':'+env.NEO4J_PASSWORD)
 },body:JSON.stringify({statement,parameters})})
 const payload=await res.json() as {errors?:unknown[],data?:{values?:unknown[][]}}
 if(!res.ok||payload.errors?.length||!payload.data?.values)throw Error('Graph request unsuccessful')
 return payload.data.values
}
export async function persist(who:string,version:number,d:Data){
 const body=JSON.stringify(d)
 if(body.length>650000)throw Error('Demo size exceeded')
 if(backend()==='Neo4j'){
   const graph=project(d)
   const rows=await query(cypher,{owner:who,expected:version,body,...graph})
   return rows[0]?.[0]===graph.edges.length&&graph.edges.length>0
 }
 const db=env.DB!
 const out=version===0
  ?await db.prepare('INSERT OR IGNORE INTO demo_profiles(owner,version,body) VALUES(?,1,?)').bind(who,body).run()
  :await db.prepare('UPDATE demo_profiles SET body=?, version=version+1 WHERE owner=? AND version=?').bind(body,who,version).run()
 return out.meta.changes===1
}
export async function readState(who:string,day:string){
 const db=env.DB!
 if(backend()==='Neo4j'){
   const rows=await query('MATCH (p:HealthBuddy:Person {owner:$owner,key:"me"}) RETURN p.rev,p.snapshot',{owner:who})
   if(rows.length)return {version:Number(rows[0][0]),data:schema.parse(JSON.parse(String(rows[0][1])))}
 }
 const row=await db.prepare('SELECT version,body FROM demo_profiles WHERE owner=?').bind(who).first<{version:number,body:string}>()
 const data=row?schema.parse(JSON.parse(row.body)):seed(day)
 if(row&&backend()==='Demo storage')return {version:row.version,data}
 if(!await persist(who,0,data))throw new Error('Concurrent initialization')
 return {version:1,data}
}
