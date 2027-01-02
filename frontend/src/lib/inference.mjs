import {focusPoints} from './focus.mjs'
import {checkConditions} from "./reliability.mjs"

export async function inferPixels(pixels,local,runtime,Tensor){
 const size=local.size,n=size*size
 if(size!==160||pixels.length!==n*4)throw Error("Unexpected input dimensions")
 const x=new Float32Array(n*3)
 for(let c=0;c<3;c++)for(let i=0;i<n;i++)x[c*n+i]=(pixels[4*i+c]/255-[.485,.456,.406][c])/[.229,.224,.225][c]
 const {scores,gradcam,similarity,management}=await runtime.run({leaf:new Tensor('float32',x,[1,3,size,size])})
 if(!Number.isFinite(similarity?.data[0])||similarity.data[0]<local.minimumSimilarity)throw Error("unsupported")
 const max=Math.max(...scores.data)
 const masked=new Float32Array(x.length)
 const edge=Math.floor(size/10)
 for(let c=0;c<3;c++)for(let y=edge;y<size-edge;y++){
  const off=c*n+y*size
  masked.set(x.subarray(off+edge,off+size-edge),off+edge)
 }
 const other=await runtime.run({leaf:new Tensor('float32',masked,[1,3,size,size])},['scores'])
 const edgeChanged=other.scores.data.indexOf(Math.max(...other.scores.data))!==scores.data.indexOf(max)
 const winner=scores.data.indexOf(max)
 const family=management.data.indexOf(Math.max(...management.data))
 const careAgrees=family===local.careRoute[winner]&&management.data[family]>=.75
 const checks=await checkConditions(pixels,async input=>{
   const out=await runtime.run({leaf:new Tensor('float32',input,[1,3,size,size])},['scores'])
   return out.scores.data.indexOf(Math.max(...out.scores.data))!==winner
 })
 const grid=Array.from({length:5},(_,y)=>Array.from(gradcam.data.slice(y*5,y*5+5)))
 const points=await focusPoints(x,pixels,grid,scores.data,winner,async patch=>{
   const out=await runtime.run({leaf:new Tensor('float32',patch,[1,3,size,size])},['scores'])
   return out.scores.data
 })
 return {engine:"browser",focusPoints:points,edgeChanged,careAgrees,...checks,gradcam:grid,id:winner,score:1/scores.data.reduce((sum,v)=>sum+Math.exp(v-max),0)}
}
