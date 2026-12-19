// Touch interaction ported from kersten-ak/bottompanel, MainActivity.kt,
// commit 5b01740ce02bf170f9b3fea5c111d488c2d8b351. Positions in tab units.
function heldTabPosition(x,width,count,isRtl){
  const start=isRtl?width-x:x
  return start*count/Math.max(width,1)-0.5
}
const tabPullDistance=(distance,squeeze)=>distance*(1-squeeze)*0.15
const stripHeightLoss=push=>0.35*Math.abs(push)

export function setupPanel(strip,select){
 const pill=strip.firstElementChild,count=strip.children.length-1
 let start=null,current=0,dragged=false
 function paint(pos){
   const bounded=Math.min(count-1,Math.max(0,pos))
   const push=tabPullDistance((pos-bounded)*pill.offsetWidth,0)
   pill.style.transform='translateX(calc('+bounded*100+'% + '+push+'px)) scaleY('+(1-stripHeightLoss(push)/52)+')'
 }
 strip.onpointerdown=e=>{start=e.clientX;dragged=false}
 strip.onpointermove=e=>{
   if(start===null||(!dragged&&Math.abs(e.clientX-start)<6))return
   dragged=true
   strip.setPointerCapture(e.pointerId)
   paint(position(e))
 }
 function position(e){
   return heldTabPosition(e.clientX-strip.getBoundingClientRect().left-6,strip.clientWidth-12,count,false)
 }
 strip.onpointerup=e=>{
   start=null
   if(dragged)select(Math.min(count-1,Math.max(0,Math.round(position(e)))))
 }
 strip.onpointercancel=()=>{start=null;paint(current)}
 return index=>{current=index;paint(index)}
}
