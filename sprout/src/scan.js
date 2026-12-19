import {BrowserMultiFormatReader} from '@zxing/browser'
import {BarcodeFormat} from '@zxing/library'

let generation=0,controls,controller
export function stopCamera(){
 generation++
 controls?.stop()
 controls=null
 controller?.abort()
 controller=null
 const video=document.querySelector('video')
 if(video){
   video.srcObject?.getTracks().forEach(track=>track.stop())
   video.hidden=true
   document.querySelector('#camera').disabled=false
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCamera()})
const aliases={
 'Tree nuts':['nuts','almond','hazelnut','cashew','pistachio','walnut','pecan','macadamia'],
 'Milk':['milk','whey','casein','butter','cream','cheese','yogurt'],
 'Eggs':['egg'],'Shellfish':['crustaceans','molluscs','shrimp','prawn'],
 'Gluten':['gluten','wheat','barley','rye'],'Wheat':['wheat','gluten'],
 'Sulphites':['sulphite','sulfite','sulphur-dioxide'],'Peanuts':['peanut','groundnut']
}
export function scanner({check,p,show,escape,icon,log}){
 show(`<div class="pad"><h2>Scan food</h2><p>Scan a product barcode to check nutrition and log a serving.</p>
 <video playsinline muted hidden></video><button class="primary" id="camera">${icon('Camera')}Start camera</button>
 <form id="manual"><label class="input"><br>Barcode or menu link<input required type="text" maxlength="2048" placeholder="Enter a barcode or https://…"></label><button class="outline">Look up</button></form>
 <p id="message" role="status"></p><p>Only barcode numbers are sent to Open Food Facts. Camera frames stay on this device.</p></div>`)
 const $=s=>document.querySelector(s),msg=$('#message'),video=$('video'),camera=$('#camera')
 $('#manual').onsubmit=e=>{e.preventDefault();lookup($('#manual input').value.trim())}
 camera.onclick=async()=>{
   stopCamera()
   const ticket=generation
   camera.disabled=true
   try{
     if(!navigator.mediaDevices)throw Error()
     msg.textContent='Point your camera at a barcode or QR code.'
     const reader=new BrowserMultiFormatReader()
     reader.possibleFormats=[BarcodeFormat.EAN_13,BarcodeFormat.EAN_8,BarcodeFormat.UPC_A,BarcodeFormat.UPC_E,BarcodeFormat.QR_CODE]
     video.hidden=false
     const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}}})
     if(ticket!==generation){stream.getTracks().forEach(t=>t.stop());return}
     const session=await reader.decodeFromStream(stream,video,result=>{
       if(result&&ticket===generation)lookup(result.getText().trim())
     })
     if(ticket!==generation)session.stop()
     else controls=session
   }catch{
     if(ticket===generation){stopCamera();msg.textContent='Camera unavailable. Allow camera access on HTTPS or localhost, or enter the code below.'}
   }
 }
 function result(html){
   show(`<div class="pad">${html}<button id="again" class="primary">Scan another</button></div>`)
   $('#again').onclick=()=>scanner({p,show,escape,icon,log})
 }
 async function lookup(value){
   stopCamera()
   const ticket=generation
   if(!/^(?:\d{8}|\d{12,14})$/.test(value)){
     try{
       const url=new URL(value)
       if(url.protocol!=='https:'||url.username||url.password)throw Error()
       result(`<h2>Restaurant menu</h2><p>External website</p><h3>${escape(url.hostname)}</h3><p>${escape(url.href)}</p>
       <p class="notice">Preferences do not apply to external menus. Confirm allergens with the restaurant.</p>
       <a class="outline" rel="noreferrer" href="${escape(url.href)}">Open menu ${icon('ArrowUpRight')}</a>`)
     }catch{msg.textContent='Use an 8, 12, 13 or 14 digit barcode or an HTTPS menu link.'}
     return
   }
   msg.textContent='Looking up product…'
   const request=controller=new AbortController()
   const timeout=setTimeout(()=>request.abort(),12000)
   try{
     const response=await fetch('https://world.openfoodfacts.org/api/v2/product/'+value+'.json?fields=product_name,allergens_tags,traces_tags,ingredients_text,nutriments',{signal:request.signal})
     if(!response.ok&&response.status!==404)throw Error()
     const {product:d}=await response.json()
     if(ticket!==generation)return
     if(!d){msg.textContent='Product not found. Check the number or try another barcode.';return}
     const tags=[...(d.allergens_tags||[]),...(d.traces_tags||[])].map(a=>a.split(':').pop())
     const haystack=(tags.join(' ')+' '+(d.ingredients_text||'')).toLowerCase()
     const matches=[...(p.Allergies||[]),...(p.avoid||'').split(',').map(s=>s.trim()).filter(Boolean)].filter(a=>
       (Object.hasOwn(aliases,a)?aliases[a]:[a.toLowerCase()]).some(term=>haystack.includes(term)))
     const info=[['energy-kcal','kcal'],['proteins','g protein'],['sugars','g sugars'],['fiber','g fibre'],['fat','g fat'],['salt','g salt']].map(([key,label])=>{
       const n=d.nutriments?.[key+'_100g']
       return Number.isFinite(n)?Math.round(n*100)/100+' '+label:null
     }).filter(Boolean)
     result(`<h2>${escape(d.product_name||value)}</h2><p>Open Food Facts · ${value}</p>
      <p class="notice">${matches.length?'Possible match with your exclusions · '+escape(matches.join(', '))+'. ':''}Records may be incomplete. Check the label before eating.</p>
      <h4>Per 100 g or 100 ml</h4><p>${info.join(' · ')||'Nutrition unavailable'}</p>
      <button class="outline" id="log-product">Log product</button><button class="outline" id="review-product" ${location.hostname==='appassets.androidplatform.net'&&!location.search.includes('demo=1')?'hidden':''}>Check in Health</button>
      <h4>Allergens and possible traces</h4><p>${escape(tags.join(', ')||'Unknown')}</p>
      <h4>Ingredients</h4><p>${escape(d.ingredients_text||'Unknown')}</p>
      <a class="outline" href="https://world.openfoodfacts.org/product/${value}">Open Food Facts · ODbL ${icon('ArrowUpRight')}</a>`)
     const nutrient=k=>{
       const n=d.nutriments?.[k+'_100g']
       return Number.isFinite(n)&&n>=0?Math.round(n*10)/10:undefined
     }
     $('#review-product').onclick=()=>check({name:d.product_name||value,ingredients:d.ingredients_text||'',kcal:nutrient('energy-kcal'),protein:nutrient('proteins'),sugar:nutrient('sugars'),sodium:d.nutriments?.sodium_100g!=null?Math.round(d.nutriments.sodium_100g*1000):undefined})
     $('#log-product').onclick=()=>log({name:d.product_name||value,kcal:nutrient('energy-kcal'),protein:nutrient('proteins'),fibre:nutrient('fiber'),scanned:true})
   }catch{if(ticket===generation)msg.textContent='Lookup unavailable. Check your connection and try again.'}
   finally{clearTimeout(timeout)}
 }
}
