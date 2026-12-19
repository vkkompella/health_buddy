import {paidThrough,subscription as showMembership} from './plus'
import {healthHub} from './health'
import {diary} from './diary'
import {mealTool} from './swaps'
import {Activity,Network,NotebookText,Scale,ClipboardList,MapPin,ChevronDown,Target,Plus,Pencil,Trash2,Compass,Heart,ScanLine,UserRound,SlidersHorizontal,X,Shuffle,Sunrise,Sun,Moon,Apple,LayoutGrid,Leaf,Flame,Dumbbell,Wheat,ArrowUpRight,Camera,Settings,LogOut,ArrowRight,ArrowLeft} from 'lucide'
import {menu,options,suggestions,details} from './menu'
import {registered,unlock,sessionOnly} from './account'
import {setupPanel} from './panel'
import {scanner,stopCamera} from './scan'

const icons={Activity,Network,NotebookText,Scale,ClipboardList,MapPin,ChevronDown,Target,Plus,Pencil,Trash2,Compass,Heart,ScanLine,UserRound,SlidersHorizontal,X,Shuffle,Sunrise,Sun,Moon,Apple,LayoutGrid,Leaf,Flame,Dumbbell,Wheat,ArrowUpRight,Camera,Settings,LogOut,ArrowRight,ArrowLeft}
const $=s=>document.querySelector(s)
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[name].map(([tag,attrs])=>`<${tag} ${Object.entries(attrs).map(([k,v])=>`${k}="${v}"`).join(' ')}/>`).join('')}</svg>`
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
const dialog=$('dialog'),body=$('#body')
let plan='free',previous='discover'
let p={},saved=[],name='',account,lastPick
const setup=$('#setup')
const persist=async()=>{if(!sessionOnly)await account.save({name,profile:p,saved})}
function step(number,title,description,fields,next){
 setup.innerHTML=`<div class="banner"><div class="brand">${$('.brand svg').outerHTML}Sprout</div><img src="avo.svg" alt=""></div>
 <form class="pad">${number?'<small>Step '+number+' of 4</small>':''}<h1>${title}</h1><p>${description}</p>
 ${fields}<p role="alert"></p><button class="primary">${next}</button>
 ${number>1?'<button type="button" class="outline">Back</button>':''}</form>`
 document.title='Sprout · '+title
 window.scrollTo(0,0)
 return setup.querySelector('form')
}
function login(){
 const returning=!sessionOnly&&registered()
 const form=step(returning?0:1,returning?'Welcome back':'Create your profile',
 sessionOnly?'Your profile and saved picks last only for this session. Reopening or refreshing starts over.':returning?'Enter your password to unlock your picks on this device.':'Your profile stays on this device. Choose a password you’ll remember. It can’t be recovered.',
 (returning?'':`<label class="input">Name<input type="text" name="username" required maxlength="40" autocomplete="${sessionOnly?'off':'name'}" value="${escape(name)}"></label>`)+
 (sessionOnly?'':`<label class="input">Password<input name="password" type="password" required minlength="8" autocomplete="${returning?'current':'new'}-password" placeholder="At least 8 characters"></label>`),
 returning?'Unlock profile':'Continue')
 form.onsubmit=async e=>{
   e.preventDefault()
   const error=form.querySelector('[role=alert]')
   const data=new FormData(form)
   if(!returning&&!data.get('username').trim()){error.textContent='Enter your name.';return}
   if(sessionOnly){
     name=data.get('username').trim()
     return preferences(2)
   }
   if(!window.crypto?.subtle){error.textContent='Open Sprout over HTTPS or localhost to use your profile.';return}
   form.querySelector('button').disabled=true
   try{
     const session=await unlock(data.get('password'))
     if(!account||returning){p=session.data.profile;saved=session.data.saved}
     account=session
     name=returning?account.data.name:data.get('username').trim()

     returning?start():preferences(2)
   }catch(err){
     error.textContent=err.name==='OperationError'?'Incorrect password. Try again.':'Could not open your profile. Check device storage.'
     form.querySelector('button').disabled=false
   }
 }
}
const settings=$('#settings'),sort=$('#sort')
const accountMenu=$('#account-menu'),toggle=$('[data-action=account]')
function menuOpen(open){
 accountMenu.hidden=!open
 toggle.setAttribute('aria-expanded',String(open))
}
function subscription(){
 showMembership(settings,()=>{action(previous);toast('Health Buddy Plus activated')})
}
function start(){
 setup.hidden=true
 setup.replaceChildren()
 $('#app').hidden=false

 action('discover')
}
let page='discover',filter='All',list=[],timer
const tabs=[['discover','Compass','Discover'],['saved','Heart','Saved'],['health','Activity','Health'],['profile','UserRound','Profile']]
const tabHTML=([key,symbol,name])=>`<button data-action="${key}">${icon(symbol)}${name}</button>`
$('#desktop').innerHTML=tabs.slice(0,3).map(tabHTML).join('')
$('#mobile').innerHTML='<b></b>'+tabs.map(tabHTML).join('')
const move=setupPanel($('#mobile'),i=>action(tabs[i][0]))
const facts=d=>`<div class="facts">${[['Flame',d.kcal+' kcal'],['Dumbbell',d.protein+'g protein'],['Wheat',d.fibre+'g fibre']].map(([i,val])=>`<span class="metric">${icon(i)}${val}</span>`).join('')}</div>`
sort.onchange=()=>render()
const updateMeals=mealTool({icon,escape,upgrade:plus=>{
 if(plus)return action('saved')
 profile()
 subscription()
}})
const tracker=diary({show,icon,escape,refresh:render,toast,close:()=>dialog.close()})
const hub=healthHub({show,icon,escape,toast,entries:()=>tracker.entries})
function render(){
 plan=paidThrough()?'plus':'free'
 if(plan==='free')sort.value=''
 $('#health').hidden=page!=='health'
 settings.hidden=page!=='profile'
 $('#picks').hidden=!settings.hidden||page==='health'
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.action===page))
 move(tabs.findIndex(([key])=>key===page))
 if(page==='health'){document.title='Sprout · Health';hub.open();return}
 tracker.dashboard(p.age==='Under 18')
 if(page==='profile')return
 settings.replaceChildren()
 sort.hidden=plan!=='plus'
 const discover=page==='discover'
 document.title='Sprout · '+(discover?'Discover':'Saved')
 $('#dashboard').hidden=!discover
 updateMeals(discover,p,plan)
 $('.heading h2').textContent=discover?(tracker.region?'Local picks & more':'Meal ideas for you'):'Saved dishes'

 $('#filters').innerHTML=['All','Breakfast','Lunch','Dinner','Snack'].map((v,i)=>`<button data-action="filter" data-val="${v}" class="${v===filter?'active':''}">${icon(['LayoutGrid','Sunrise','Sun','Moon','Apple'][i])}${v==='Snack'?'Snacks':v}</button>`).join('')
 const pool=suggestions(p,saved,discover?tracker.bonus():undefined).filter(d=>!discover||!d.region||d.region===tracker.region)
 list=pool.filter(d=>(discover||saved.includes(d.id))&&(filter==='All'||d.meal===filter))
 if(plan==='plus'&&sort.value)list.sort((a,b)=>b[sort.value]-a[sort.value])
 $('[data-action=shuffle]').disabled=!list.length
 $('#grid').innerHTML=list.map(d=>`<article>
 <button class="card" data-action="detail" data-val="${d.id}">
 <div class="photo">${d.region?'<div class="local-art"><strong>'+d.meal+'</strong>'+d.ingredients+'</div>':'<img src="images/'+d.id+'.jpg" alt="">'}<span class="tag">${icon(d.region?'MapPin':d.tag==='High protein'?'Dumbbell':'Leaf')}${d.tag}</span></div>
 <div class="info"><h3>${d.name}</h3>${facts(d)}</div></button>
 <button class="quick-log round" aria-label="Log ${d.name}" data-action="log" data-val="${d.id}">${icon('Plus')}</button>${heart(d)}</article>`).join('')||`<div class="empty"><h3>${!discover&&!saved.length?'No saved picks yet':'No matching picks'}</h3>
 <p>${!discover&&!saved.length?'Tap the heart on a dish to save it.':'Only dishes matching your dietary settings are shown.'}</p>
 <button class="primary" data-action="${!pool.length?'profile':'discover'}">${!pool.length?'Review preferences':'Explore all picks'}</button></div>`
}
function heart(d,full=false){
 const on=saved.includes(d.id),title=on?'Remove from saved':'Save dish'
 return `<button class="${full?'primary':'save round'} ${on?'on':''}" data-action="save" data-val="${d.id}" aria-label="${title} · ${d.name}">${icon('Heart')}${full?title:''}</button>`
}
function show(html){
 body.innerHTML=html
 if(!dialog.open)dialog.showModal()
 dialog.querySelector('.panel').scrollTop=0
}
function detail(d,surprise=false){
 show(`${d.region?'':'<img class="detail" src="images/'+d.id+'.jpg" alt="">'}<div class="pad">
 ${surprise?'<strong>Your surprise pick</strong>':''}
 <h2>${d.name}</h2><p>${d.cuisine} · ${d.meal} · ${d.taste}</p>
 ${surprise&&list.length>1?`<button class="outline" data-action="shuffle">${icon('Shuffle')}Try another</button>`:''}
 <h4>Estimated nutrition per serving</h4>${facts(d)}
 <p>${d.carbs}g carbohydrates · ${d.fat}g fat</p>
 <h4>Ingredients</h4><p>${d.ingredients}</p>
 <p class="notice">Listed allergens · ${d.allergens.join(', ')||'None listed'}. Check ingredients and cross-contact with the provider.</p>
 <button class="primary" data-action="log" data-val="${d.id}">${icon('Plus')}Log food</button>${heart(d,true)}</div>`)
}
function profile(){
 if(dialog.open)dialog.close()
 if(page!=='profile')previous=page
 page='profile'
 render()
 document.title='Sprout · Profile settings'
 window.scrollTo(0,0)
 const allergies=(p.Allergies||[]).join(', ')
 settings.innerHTML=`<button data-action="back">${icon("ArrowLeft")}Back</button><div class="pad profile-overview"><div class="profile-heading"><div class="avatar">${icon('UserRound')}</div><div><small>YOUR PROFILE</small><h2>${escape(name||'Guest')}</h2><p>Profile settings</p></div></div>
 <form id="profile-name"><h3>Personal details</h3><label class="input">Name<input type="text" name="username" required maxlength="40" autocomplete="name" value="${escape(name)}"></label><p role="alert"></p><button class="outline">Save name</button></form>
 <section class="profile-section"><h3>Nutrition</h3><p>Your diary and goals stay on this device after logout.</p><button class="outline" data-action="diary">Food diary</button> ${p.age==='Under 18'?'':'<button class="outline" data-action="goals">Daily goals</button>'}</section>
 <section class="profile-section"><h3>Subscription</h3><p>${plan==='plus'?'Health Buddy Plus · Active':'Free plan'}</p><button class="outline" data-action="subscription">Manage plan</button></section>
 <section class="profile-section"><h3>Food preferences</h3><p>Manage your eating style, allergies, favourites and routine.</p><div class="profile-summary"><span>Allergies</span><strong>${escape(allergies||'None selected')}</strong></div><button class="outline" data-action="preferences">${icon('SlidersHorizontal')}Edit preferences</button></section>
 <section class="profile-section"><h3>Saved picks</h3><p>${saved.length} ${saved.length===1?'dish':'dishes'} saved for later.</p><button class="outline" data-action="profile-saved">${icon('Heart')}View saved picks</button></section>
 <section class="profile-section"><h3>Account</h3><p>${sessionOnly?'Your profile and saved picks last for this session. Refreshing or reopening the app starts over.':'Your profile is stored on this device.'}</p><button class="outline" data-action="logout">${icon("LogOut")}Log out</button></section></div>`
 $('#profile-name').onsubmit=async e=>{
   e.preventDefault()
   const form=e.currentTarget, next=new FormData(form).get('username').trim()
   if(!next){form.querySelector('[role=alert]').textContent='Enter your name.';return}
   const previous=name
   name=next
   try{await persist();profile();toast('Name saved')}
   catch{name=previous;form.querySelector('[role=alert]').textContent='Could not save your name. Try again.'}
 }
}
function preferences(n){
 const lifestyle=['Daily activity','Exercise habits','Workout frequency','Meal routine']
 const keys=Object.keys(options).filter((key,i)=>!n||(n===2?i<2:n===3?i>=2&&!lifestyle.includes(key):lifestyle.includes(key)))
 const measurements=(!n||n===4)?`<fieldset class="measurements"><legend>About you</legend><p>For adults, these ranges help us compare serving sizes within each meal type. Under 18s get general picks based on food preferences and routine.</p>${details.map(([key,label,ranges])=>`<label class="input">${label}<select name="${key}" autocomplete="off" ${n?"required":""}><option value="">${key==='goal'?'Choose a goal':'Select a range'}</option>${ranges.map(range=>`<option value="${range}" ${p[key]===range?'selected':''}>${range}</option>`).join('')}</select></label>`).join('')}</fieldset>`:''
 const fields=measurements+keys.map(key=>{const items=options[key],i=Object.keys(options).indexOf(key),single=i===0||['Daily activity','Workout frequency','Meal routine'].includes(key);return `<fieldset><legend>${key}</legend>${items.map(v=>`<label><input name="${key}" type="${single?'radio':'checkbox'}" value="${v}" ${(p[key]||(!i?['Omnivore']:[])).includes(v)?'checked':''}><span>${v}</span></label>`).join('')}</fieldset>${i===1?`<label class="input">Other ingredients to avoid<input type="text" name="avoid" placeholder="e.g. avocado, ginger" value="${escape(p.avoid||'')}"></label><p>Uses literal ingredient names. Check for other names and traces before eating.</p>`:''}`}).join('')
 let form
 if(n){
   form=n===2?step(n,'What should we avoid?','Choose your eating style and any allergies. Leave allergies blank if none apply.',fields,'Continue'):
     n===3?step(n,'What do you like?','Pick any favourites and goals to help us rank your meals.',fields,'Continue'):
     step(n,'Your goals and routine','Choose your ranges below. Activity and meal schedule questions are optional.',fields,'Show my picks')
   form.querySelector('.outline').onclick=()=>{read();n===2?login():preferences(n-1)}
 }else{
   move(3)
   show(`<form class="pad" id="profile"><h2>Your preferences</h2><p>Allergies and eating style filter your picks. Your routine, goals and favourites help rank them.</p>${fields}
   <p role="alert"></p><button class="primary">Save preferences</button>
   <button type="button" class="outline" data-action="profile">Back to profile</button></form>`)
   form=$('#profile')
 }
 if(form.elements.goal){
   const {age,goal}=form.elements
   age.onchange=()=>{
     goal.disabled=age.value==='Under 18'
     goal.closest('label').hidden=goal.disabled
     if(goal.disabled)goal.value=''
   }
   age.onchange()
 }
 function read(){
   const data=new FormData(form)
   for(const key of keys)p[key]=data.getAll(key)
   if(data.has('avoid'))p.avoid=data.get('avoid')
   if(data.has('age'))for(const [key] of details)p[key]=data.get(key)||''
 }
 form.onsubmit=async e=>{
   e.preventDefault()
   read()
   if(n===2||n===3)return preferences(n+1)
   try{
     await persist()
     if(n)start()
     else{dialog.close();if(page==='profile')profile();else render();toast('Preferences saved')}
   }catch{
     form.querySelector('[role=alert]').textContent='Could not save your profile. Check device storage and try again.'
   }
 }
}
function toast(msg){
 clearTimeout(timer)
 $('#toast').textContent=msg
 timer=setTimeout(()=>$('#toast').textContent='',1800)
}
function action(key,val){
 const id=Number(val)
 switch(key){
 case 'health':case 'discover':case 'saved': page=key;filter='All';render();window.scrollTo(0,0);break
 case 'account':menuOpen(accountMenu.hidden);break
 case 'logout':
   if(!sessionOnly||confirm('Log out? Session preferences and saved picks will be cleared. Your diary and goals will remain on this device.'))location.reload()
   break
 case 'back':action(previous);break
 case 'membership':profile();subscription();break
 case 'subscription':subscription();break
 case 'profile':profile();break
 case 'preferences':preferences();break
 case 'profile-saved':dialog.close();action('saved');break
 case 'filter':filter=val;render();$('#filters .active').scrollIntoView({block:'nearest',inline:'nearest'});break
 case 'detail':detail(menu[id]);break
 case 'shuffle':{
   if(!list.length)break
   const choices=list.length>1?list.filter(d=>d!==lastPick):list
   // Bias the draw toward higher-ranked favourites while keeping every match eligible.
   const index=Math.floor(Math.random()**2*choices.length)
   lastPick=choices[index]
   detail(lastPick,true)
   break
 }
 case 'save':
   saved=saved.includes(id)?saved.filter(v=>v!==id):[...saved,id]
   persist().catch(()=>toast('Could not save changes on this device'))
   if(dialog.open)body.querySelector('[data-action=save]').outerHTML=heart(menu[id],true)
   else toast(saved.includes(id)?'Saved to your picks':'Removed from saved')
   if(page==='saved')render()
   else $('#grid .save[data-val="'+id+'"]').outerHTML=heart(menu[id])
   break
 case 'place':tracker.changePlace();break
 case 'diary':tracker.history();break
 case 'log':tracker.log(menu[id]);break
 case 'goals':tracker.goals();break
 case 'scan':scanner({check:food=>{dialog.close();action('health');hub.check(food)},p,show,escape,icon,log:tracker.log});break
 case 'close':dialog.close();break
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]')
 if(b!==toggle)menuOpen(false)
 if(b)action(b.dataset.action,b.dataset.val)
 else if(e.target===dialog && !body.contains(e.target))dialog.close()
})
dialog.onclose=()=>{if(dialog.open)return;stopCamera();move(tabs.findIndex(([key])=>key===page));body.innerHTML=''}
window.stopCamera=stopCamera
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!accountMenu.hidden){menuOpen(false);toggle.focus()}
})
document.addEventListener('focusin',e=>{
 if(!accountMenu.contains(e.target)&&!toggle.contains(e.target))menuOpen(false)
})
window.dismissLayer=()=>{
 if(!accountMenu.hidden){menuOpen(false);return true}
 if(!setup.hidden&&setup.querySelector(".outline")){setup.querySelector(".outline").click();return true}if(dialog.open){dialog.close();return true}if(page==='profile'){settings.querySelector('.membership')?profile():action(previous);return true}
 if(page==='health'||page==='saved'){action('discover');return true}return false}
if(sessionOnly){
 window.restartSession=()=>{if(!settings.querySelector('.membership'))location.reload()}
 window.addEventListener('pageshow',event=>{if(event.persisted)window.restartSession()})
}
if(sessionOnly)start()
else login()
