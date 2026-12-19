const {DatabaseSync}=require('node:sqlite')
const {randomUUID}=require('node:crypto')
const {createHash}=require('node:crypto')
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
const local=path.join(root,'.wrangler','sprout')
fs.mkdirSync(local,{recursive:true})
const db=new DatabaseSync(path.join(local,'sprout-v2.sqlite'))
db.exec(fs.readFileSync(path.join(root,'drizzle/0000_nappy_legion.sql'),'utf8').replace('CREATE TABLE','CREATE TABLE IF NOT EXISTS'))
db.exec('CREATE TABLE IF NOT EXISTS installation(id INTEGER PRIMARY KEY, user TEXT)')
db.prepare('INSERT OR IGNORE INTO installation VALUES (1,?)').run(randomUUID())
const identity=db.prepare('SELECT user AS userId FROM installation').get()
db.exec(fs.readFileSync(path.join(root,'drizzle/0001_tense_sphinx.sql'),'utf8').replace('CREATE TABLE','CREATE TABLE IF NOT EXISTS'))
const owner=createHash('sha256').update('healthbuddy:v1:'+identity.userId).digest('hex')
const sample={consentedAt:new Date().toISOString(),profile:{name:'Sam',age:28,goal:'Meal planning',habit:'Vegetarian',avoid:['Milk'],goals:{kcal:2000},conditions:[]},readings:[],checks:[],recipes:[],records:[],meals:[{id:'m1',day:new Date().toISOString().slice(0,10),time:'08:00',kind:'Breakfast',qty:1,food:{id:'f1',name:'Oats',measure:'bowl',facts:{kcal:200}}}]}
db.prepare('INSERT OR IGNORE INTO demo_profiles(owner,version,body) VALUES(?,1,?)').run(owner,JSON.stringify(sample))
const env={
 DB:{prepare(sql){
   const stmt=db.prepare(sql)
   return {bind(...args){return {all:()=>({results:stmt.all(...args)}),first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}}}
 }}}
// Bundle the original Worker handlers for Node, substituting only platform bindings.
const api=require('esbuild').build({
 absWorkingDir:root,entryPoints:['app/api/state/route.ts'],platform:'node',format:'cjs',bundle:true,write:false,
 alias:{'@':root},plugins:[{name:'local-runtime',setup(build){
  build.onResolve({filter:/^(cloudflare:workers|@\/app\/chatgpt-auth)$/},args=>({path:args.path,namespace:'local'}))
  build.onLoad({filter:/.*/,namespace:'local'},()=>({contents:'export const env=bindings; export const getChatGPTUser=()=>identity'}))
 }}]
}).then(({outputFiles})=>{
 const mod={exports:{}}
 new Function('module','require','bindings','identity',outputFiles[0].text)(mod,require,env,identity)
 return mod.exports
})
const base='http://127.0.0.1:'+Number(process.env.SPROUT_PORT||4174)
module.exports=async function state(req,res){
 const origin=req.headers.origin
 if(req.headers.host!==new URL(base).host||(origin&&origin!==base&&origin!=='https://appassets.androidplatform.net'))return res.writeHead(403).end()
 if(origin)res.setHeader('Access-Control-Allow-Origin',origin)
 res.setHeader('Access-Control-Allow-Headers','Content-Type, X-Sprout')
 res.setHeader('Access-Control-Allow-Methods','GET, PUT, OPTIONS')
 if(req.method==='OPTIONS')return res.writeHead(204).end()
 if(req.headers['x-sprout']!=='demo'||!['GET','PUT'].includes(req.method))return res.writeHead(403).end()
 try{
  const chunks=[]
  let size=0
  for await(const chunk of req){
   if((size+=chunk.length)>1000000)return res.writeHead(413).end()
   chunks.push(chunk)
  }
  const request=new Request(base+req.url,{method:req.method,headers:{'Content-Type':req.headers['content-type']||''},body:req.method==='PUT'?Buffer.concat(chunks):undefined})
  const response=await (await api)[req.method](request)
  res.writeHead(response.status,Object.fromEntries(response.headers)).end(await response.text())
 }catch(err){console.error('State request failed',err.name);res.writeHead(503).end()}
}
