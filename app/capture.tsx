'use client'
import {useEffect,useRef,useState} from 'react'
import {Camera,ImageUp,X} from 'lucide-react'
import {keys,titles,unit,type Facts} from '@/lib/health'

export function Numbers({facts,change}:{facts:Facts,change:(v:Facts)=>void}){
 return <div className="grid3">{keys.map(k=><label key={k}>{titles[k]} ({unit(k)})<input type="number" min="0" step="any" placeholder="Unknown" value={facts[k]??''} onChange={e=>change({...facts,[k]:e.target.value===''?undefined:Number(e.target.value)})}/></label>)}</div>
}
export function Capture({usePhoto,busy=false}:{usePhoto:(canvas:HTMLCanvasElement)=>void,busy?:boolean}){
 const ref=useRef<HTMLInputElement>(null),video=useRef<HTMLVideoElement>(null),track=useRef<MediaStream|null>(null)
 const [show,set]=useState(false),[msg,alert]=useState('')
 function stop(){track.current?.getTracks().forEach(t=>t.stop());track.current=null;set(false)}
 useEffect(()=>()=>track.current?.getTracks().forEach(t=>t.stop()),[])
 function read(image:CanvasImageSource,w:number,h:number){
  if(!w||!h){alert('Wait for the camera to focus.');return}
  const canvas=document.createElement('canvas'),factor=Math.min(1800/Math.max(w,h),1)
  canvas.width=w*factor;canvas.height=h*factor
  canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height)
  stop();alert('');usePhoto(canvas)
 }
 return <div className="stack tight">
 <input hidden type="file" accept="image/*" ref={ref} aria-label="Choose photo" onChange={async e=>{
   const f=e.target.files?.[0];e.target.value='';if(!f)return
   if(f.size>20*1024*1024){alert('Choose an image smaller than 20 MB.');return}
   try{const img=await createImageBitmap(f);read(img,img.width,img.height);img.close()}catch{alert('Use a JPEG, PNG or WebP photo.')}
 }}/>
 <div className="pair"><button type="button" className="soft" disabled={busy} onClick={async()=>{
  if(show){stop();return}
  try{const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1600}},audio:false})
   if(!video.current){stream.getTracks().forEach(t=>t.stop());return}
   alert('');track.current=stream;video.current.srcObject=stream;set(true)
  }catch{alert('Camera unavailable. Allow access or choose an existing photo.')}
 }}>{show?<><X/>Close camera</>:<><Camera/>Camera</>}</button>
 <button type="button" className="soft" disabled={busy} onClick={()=>ref.current?.click()}><ImageUp/>Upload photo</button></div>
 <div className="camera" hidden={!show}><video autoPlay muted playsInline ref={video}/>{show&&<button type="button" className="solid" onClick={()=>{const v=video.current!;read(v,v.videoWidth,v.videoHeight)}}>Capture</button>}</div>{msg&&<small role="alert">{msg}</small>}</div>
}
export async function barcode(c:HTMLCanvasElement){
 const {BrowserMultiFormatReader}=await import('@zxing/browser')
 return new BrowserMultiFormatReader().decodeFromCanvas(c).getText()
}
export async function recognize(c:HTMLCanvasElement,language:string){
 const {createWorker}=await import('tesseract.js')
 const base=location.origin+'/recognition'
 const work=await createWorker(language.split('+'),1,{workerPath:base+'/worker.min.js',corePath:base+'/tesseract-core-lstm.wasm.js',langPath:base,workerBlobURL:false,cacheMethod:'none'})
 try{return (await work.recognize(c)).data.text.trim()}finally{await work.terminate()}
}
let model:Promise<import('@mediapipe/tasks-vision').ImageClassifier>|undefined
async function loadModel(){
 const {FilesetResolver,ImageClassifier}=await import('@mediapipe/tasks-vision')
 const vision=await FilesetResolver.forVisionTasks('/recognition')
 return ImageClassifier.createFromOptions(vision,{baseOptions:{modelAssetPath:'/food.tflite',delegate:'CPU'},runningMode:'IMAGE',displayNamesLocale:'en',maxResults:6})
}
export async function classify(canvas:HTMLCanvasElement){
 model??=loadModel().catch(e=>{model=undefined;throw e})
 const m=await model
 const result=m.classify(canvas).classifications[0].categories
 const fallback=(await (await fetch('/labels-en.txt')).text()).split(/\r?\n/)
 return [...new Set(result.filter(x=>x.index>0&&x.score>.015).map(x=>x.displayName||fallback[x.index]).filter(Boolean))].slice(0,5)
}
