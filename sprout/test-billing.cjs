// Exercise the actual Worker routes against in-memory SQLite and a fake provider.
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {createHash,createHmac}=require('node:crypto')
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..')
const db=new DatabaseSync(':memory:')
for(const file of fs.readdirSync(path.join(root,'drizzle')).filter(x=>x.endsWith('.sql')).sort())
 db.exec(fs.readFileSync(path.join(root,'drizzle',file),'utf8'))
const env={RAZORPAY_KEY_ID:'test',RAZORPAY_KEY_SECRET:'test',RAZORPAY_PLAN_ID:'plan_sample',RAZORPAY_WEBHOOK_SECRET:'test',
 DB:{prepare(sql){
  const stmt=db.prepare(sql)
  return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}
 }}}
const owner=createHash('sha256').update('healthbuddy:v1:test').digest('hex')
const profile={profile:{name:'Test',habit:'',goal:'',avoid:[],goals:{}},consentedAt:new Date().toISOString(),meals:[],checks:[],recipes:[],readings:[]}
db.prepare('INSERT INTO demo_profiles VALUES(?,1,?)').run(owner,JSON.stringify(profile))
const site='https://example.test',app='https://appassets.androidplatform.net'
const post=(body={},origin=site,headers={})=>new Request(site+'/',{method:'POST',headers:{Origin:origin,...headers},body:JSON.stringify(body)})
async function main(){
 const {outputFiles}=await require('esbuild').build({
  absWorkingDir:root,stdin:{contents:['checkout','webhook','activate'].map(x=>"export * as "+x+" from './app/api/billing/"+x+"/route.ts'").join('\n'),resolveDir:root},
  platform:'node',bundle:true,write:false,format:'cjs',alias:{'@':root},
  plugins:[{name:'mock',setup(build){
   build.onResolve({filter:/^(cloudflare:workers|@\/app\/chatgpt-auth)$/},()=>({path:'mock',namespace:'mock'}))
   build.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:"export const env=bindings;export const getChatGPTUser=()=>({userId:'test'})"}))
  }}]
 })
 const module={exports:{}}
 const provider=async(url,opts)=>{
  if(url.endsWith('/plans/plan_sample'))return Response.json({period:'monthly',interval:1,item:{amount:3000,currency:'INR'}})
  assert.ok(url.endsWith('/subscriptions'))
  assert.equal(JSON.parse(opts.body).total_count,12)
  return Response.json({id:'sub_sample',short_url:'https://rzp.io/i/sample'})
 }
 new Function('module','require','bindings','fetch',outputFiles[0].text)(module,require,env,provider)
 const {checkout,webhook,activate}=module.exports
 assert.equal((await activate.POST(post())).status,403)
 assert.equal((await checkout.POST(post({},app))).status,403)
 assert.equal((await (await checkout.POST(post())).json()).url,'https://rzp.io/i/sample')
 const now=Math.floor(Date.now()/1000)
 const payment={id:'pay_sample',amount:3000,currency:'INR',status:'captured',amount_refunded:0,created_at:now}
 const event={event:'subscription.charged',payload:{payment:{entity:payment},subscription:{entity:{id:'sub_sample',plan_id:'plan_sample',current_start:now,current_end:now+86400}}}}
 const send=()=>webhook.POST(post(event,site,{'X-Razorpay-Signature':createHmac('sha256','test').update(JSON.stringify(event)).digest('hex')}))
 assert.equal((await webhook.POST(post(event))).status,401)
 payment.amount=1
 await send()
 assert.equal((await activate.POST(post())).status,403)
 payment.amount=3000
 assert.equal((await send()).status,200)
 assert.equal((await send()).status,200)
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM verified_payments').get().n,1)
 assert.equal((await checkout.POST(post())).status,409)
 const {code}=await (await activate.POST(post())).json()
 const redeem=()=>activate.POST(post({code},app))
 const response=await redeem()
 assert.equal(response.headers.get('Access-Control-Allow-Origin'),app)
 assert.deepEqual(await response.json(),{until:(now+86400)*1000})
 assert.equal((await redeem()).status,403)
 db.exec("UPDATE verified_payments SET period_end='2020-01-01T00:00:00Z'")
 assert.equal((await activate.POST(post())).status,403)
 console.log('Checkout, signed webhook, duplicate delivery, activation and expiration passed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
