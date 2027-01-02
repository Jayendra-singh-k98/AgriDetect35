import {inferPixels} from "./inference.mjs"
let session,localAPI
const service="https://agridetect35-api.onrender.com"

// Public clients only request the model and its labels. No photo is sent.
export async function loadBrowserModel(local){
 const ctrl=new AbortController()
 const timer=setTimeout(()=>ctrl.abort(),8000)
 const options={credentials:"omit",signal:ctrl.signal}
 try{
  const info=await (await fetch(service+"/api/health",options)).json()
  if(info.integrity!==local.integrity||!info.ready||info.size!==local.size||JSON.stringify(info.classes)!==JSON.stringify(local.classes))
    throw new Error("Model label mismatch")
  const res=await fetch(service+"/api/model?v="+encodeURIComponent(local.integrity),{...options,integrity:local.integrity})
  if(!res.ok)throw new Error("Model unavailable")
  return {weights:new Uint8Array(await res.arrayBuffer()),classes:info.classes}
 }catch{
  const fallback=await fetch("/leaf.onnx?v="+encodeURIComponent(local.integrity),{integrity:local.integrity})
  if(!fallback.ok)throw Error("Model unavailable")
  return {weights:new Uint8Array(await fallback.arrayBuffer()),classes:local.classes}
 }finally{clearTimeout(timer)}
}

function draw(img,size){
 const c=document.createElement('canvas')
 c.width=c.height=size
 const ctx=c.getContext('2d')
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(img,0,0,size,size)
 return ctx
}
async function predict({img,file,expected,local}){
 const {size}=local
 const ctx=draw(img,size)
 const pixels=ctx.getImageData(0,0,size,size).data,n=size*size
 let contrast=0
 for(let c=0;c<3;c++){
  let sum=0,squares=0
  for(let i=0;i<n;i++){
   const value=pixels[i*4+c]/255
   sum+=value
   squares+=value*value
  }
  contrast=Math.max(contrast,Math.sqrt(Math.max(0,squares/n-(sum/n)**2)))
 }
 if(contrast<.025)throw new Error("contrast")
 if(['localhost','127.0.0.1'].includes(location.hostname)&&localAPI===undefined) localAPI=await fetch('/api/health').then(r=>r.ok?r.json():null).catch(()=>null)
 if(localAPI?.integrity===local.integrity){
  const data=new FormData()
  data.append('file',file)
  if(expected)data.append('expected',expected)
  const res=await fetch('/api/predict',{method:'POST',body:data})
  if(res.status===422)throw Error("unsupported")
  if(!res.ok)throw Error()
  const {label,modelIntegrity,cropMismatch,score,gradcam,focusPoints,edgeChanged,lightChanged,backgroundChanged,careAgrees}=await res.json()
  if(modelIntegrity!==local.integrity)throw Error("Model updated. Reload the page.")
  return {engine:"api",cropMismatch,id:localAPI.classes.indexOf(label),score,gradcam,focusPoints,edgeChanged,lightChanged,backgroundChanged,careAgrees}
 }
 if(!session||session.integrity!==local.integrity){
  if(!window.ort)await new Promise((resolve,reject)=>{
   const s=document.createElement('script')
   s.src='/ort.wasm.min.js';s.onload=resolve;s.onerror=reject;document.head.append(s)
  })
  window.ort.env.wasm.wasmPaths=location.origin+'/'
  window.ort.env.wasm.numThreads=1
  const {weights,classes}=await loadBrowserModel(local)
  const runtime=await window.ort.InferenceSession.create(weights,{executionProviders:['wasm']})
  session={runtime,classes,integrity:local.integrity}
 }

 return inferPixels(pixels,local,session.runtime,window.ort.Tensor)
}

export async function analyzeLeaf(file,url,expected){
 const img=new Image()
 img.src=url
 await img.decode()
 if(img.width*img.height>25000000)throw new Error("size")
 const local=await (await fetch('/model.json',{cache:"no-cache"})).json()
 const {id:index,cropMismatch=false,score,engine,gradcam,focusPoints,edgeChanged,lightChanged,backgroundChanged,careAgrees}=await predict({img,file,expected,local})
 if(index<0||index>=38||!Number.isFinite(score))throw new Error("Invalid result")
 const canvas=document.createElement("canvas")
 const ratio=Math.min(1,300/Math.max(img.width,img.height))
 canvas.width=Math.max(1,Math.round(img.width*ratio))
 canvas.height=Math.max(1,Math.round(img.height*ratio))
 canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height)
 return {id:String(Date.now()),index,cropMismatch,modelIntegrity:local.integrity,score,engine,gradcam,focusPoints,edgeChanged,lightChanged,backgroundChanged,careAgrees,date:new Date().toISOString(),thumb:canvas.toDataURL("image/jpeg",.75)}
}
