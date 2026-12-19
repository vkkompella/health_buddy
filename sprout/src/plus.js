export const site='https://health-buddy-track-8f3.vk-kompella.chatgpt.site'
const key='sprout.plus.until'
export function paidThrough(){
 try{
  const until=Number(localStorage.getItem(key))
  if(Number.isSafeInteger(until)&&until>Date.now())return until
 }catch{}
 return 0
}
export function subscription(settings,done){
 const until=paidThrough()
 settings.innerHTML=`<section class="pad membership">
 <small>SPROUT × HEALTH BUDDY</small>
 <h2>Health Buddy Plus</h2>
 <p>${until?'Active on this device through '+new Date(until).toLocaleDateString():'₹30 per month · 12 monthly payments via Razorpay'}</p>
 <p>Plan up to seven servings per swap, combine shopping lists and sort meals by protein or fibre.</p>
 <a class="primary" href="${site}/plus" target="${location.hostname==='appassets.androidplatform.net'?'_self':'_blank'}" rel="noopener noreferrer">${until?'View membership':'Open Health Buddy Plus'} ↗</a>
 <p>Sign in through your browser. After payment, refresh your status and create a single-use code. Paste it here within 10 minutes. Plus stays on this device until the paid period ends, including after logout.</p>
 <form><label class="input">Activation code<input required autocomplete="off" maxlength="32" name="code" placeholder="Paste your private code"></label>
 <p role="alert"></p><button class="outline">Activate on this device</button></form>
 <button class="link" data-action="profile">Back to profile</button></section>`
 window.scrollTo(0,0)
 const form=settings.querySelector('form')
 form.onsubmit=async e=>{
  e.preventDefault()
  const button=form.querySelector('button'),error=form.querySelector('[role=alert]')
  button.disabled=true
  error.textContent='Checking membership…'
  try{
   const response=await fetch(site+'/api/billing/activate',{method:'POST',credentials:'omit',redirect:'error',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({code:form.elements.code.value.trim()}),signal:AbortSignal.timeout(15000)})
   if([400,403].includes(response.status)){error.textContent='Invalid or expired code. Create a new code in Health Buddy.';return}
   if(!response.ok)throw Error()
   const {until}=await response.json()
   if(!Number.isSafeInteger(until)||until<=Date.now())throw Error()
   localStorage.setItem(key,String(until))
   if(form.isConnected)done()
  }catch{error.textContent='Could not activate. Check your connection and device storage, then try a fresh code.'}
  finally{button.disabled=false}
 }
}
