const encoder=new TextEncoder()
const random=size=>crypto.getRandomValues(new Uint8Array(size))
const storageKey='sprout.account'
export const sessionOnly=true
if(sessionOnly){
 try{
   for(const key of [storageKey,'profile','saved'])localStorage.removeItem(key)
 }catch{} // Registration also works with storage disabled.
}
export const registered=()=>localStorage.getItem(storageKey)!==null

export async function unlock(password){
 const record=JSON.parse(localStorage.getItem(storageKey))
 const salt=record?new Uint8Array(record.salt):random(16)
 const material=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,
   {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 let data
 if(record){
   const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(record.iv)},key,new Uint8Array(record.payload))
   data=JSON.parse(new TextDecoder().decode(bytes))
 }else{
   data={profile:JSON.parse(localStorage.getItem('profile')||'{}'),saved:JSON.parse(localStorage.getItem('saved')||'[]')}
 }
 // Serialize quick heart taps so an earlier write cannot replace a later one.
 let pending=Promise.resolve()
 function save(state){
   const bytes=encoder.encode(JSON.stringify(state))
   pending=pending.catch(()=>{}).then(async()=>{
     const iv=random(12)
     const payload=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes)
     localStorage.setItem(storageKey,JSON.stringify({salt:[...salt],iv:[...iv],payload:[...new Uint8Array(payload)]}))
     localStorage.removeItem('profile')
     localStorage.removeItem('saved')
   })
   return pending
 }
 return {data,save}
}
