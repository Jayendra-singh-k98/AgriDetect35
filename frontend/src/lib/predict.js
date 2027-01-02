import {checkConditions} from "./reliability.mjs"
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
  return {weights:"/leaf.onnx?v="+encodeURIComponent(local.integrity),classes:local.classes}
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
async function predict({img,file}){
 const local=await (await fetch('/model.json')).json()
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
  const res=await fetch('/api/predict',{method:'POST',body:data})
  if(res.status===422)throw Error("unsupported")
  if(!res.ok)throw Error()
  const {label,score,gradcam,edgeChanged,lightChanged,backgroundChanged,careAgrees}=await res.json()
  return {engine:"api",id:localAPI.classes.indexOf(label),score,gradcam,edgeChanged,lightChanged,backgroundChanged,careAgrees}
 }
 if(!session){
  if(!window.ort)await new Promise((resolve,reject)=>{
   const s=document.createElement('script')
   s.src='/ort.wasm.min.js';s.onload=resolve;s.onerror=reject;document.head.append(s)
  })
  window.ort.env.wasm.wasmPaths=location.origin+'/'
  window.ort.env.wasm.numThreads=1
  const {weights,classes}=await loadBrowserModel(local)
  const runtime=await window.ort.InferenceSession.create(weights,{executionProviders:['wasm']})
  session={runtime,classes}
 }

 const x=new Float32Array(n*3)
 for(let c=0;c<3;c++)for(let i=0;i<n;i++)x[c*n+i]=(pixels[4*i+c]/255-[.485,.456,.406][c])/[.229,.224,.225][c]
 const {scores,gradcam,similarity,management}=await session.runtime.run({leaf:new window.ort.Tensor('float32',x,[1,3,size,size])})
 if(!Number.isFinite(similarity?.data[0])||similarity.data[0]<local.minimumSimilarity)throw Error("unsupported")
 const max=Math.max(...scores.data)
 const masked=new Float32Array(x.length)
 const edge=Math.floor(size/10)
 for(let c=0;c<3;c++)for(let y=edge;y<size-edge;y++){
  const off=c*n+y*size
  masked.set(x.subarray(off+edge,off+size-edge),off+edge)
 }
 const other=await session.runtime.run({leaf:new window.ort.Tensor('float32',masked,[1,3,size,size])},['scores'])
 const edgeChanged=other.scores.data.indexOf(Math.max(...other.scores.data))!==scores.data.indexOf(max)
 const winner=scores.data.indexOf(max)
 const family=management.data.indexOf(Math.max(...management.data))
 const careAgrees=family===local.careRoute[winner]&&management.data[family]>=.75
 const checks=await checkConditions(pixels,async input=>{
   const out=await session.runtime.run({leaf:new window.ort.Tensor('float32',input,[1,3,size,size])},['scores'])
   return out.scores.data.indexOf(Math.max(...out.scores.data))!==winner
 })
 const grid=Array.from({length:5},(_,y)=>Array.from(gradcam.data.slice(y*5,y*5+5)))
 return {engine:"browser",edgeChanged,careAgrees,...checks,gradcam:grid,id:local.classes.indexOf(session.classes[scores.data.indexOf(max)]),score:1/scores.data.reduce((sum,v)=>sum+Math.exp(v-max),0)}
}

export async function analyzeLeaf(file,url){
 const img=new Image()
 img.src=url
 await img.decode()
 if(img.width*img.height>25000000)throw new Error("size")
 const {id:index,score,engine,gradcam,edgeChanged,lightChanged,backgroundChanged,careAgrees}=await predict({img,file})
 if(index<0||index>=38||!Number.isFinite(score))throw new Error("Invalid result")
 const canvas=document.createElement("canvas")
 const ratio=Math.min(1,300/Math.max(img.width,img.height))
 canvas.width=Math.max(1,Math.round(img.width*ratio))
 canvas.height=Math.max(1,Math.round(img.height*ratio))
 canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height)
 return {id:String(Date.now()),index,score,engine,gradcam,edgeChanged,lightChanged,backgroundChanged,careAgrees,date:new Date().toISOString(),thumb:canvas.toDataURL("image/jpeg",.75)}
}
