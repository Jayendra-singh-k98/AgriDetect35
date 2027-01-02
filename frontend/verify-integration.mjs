import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {inferPixels} from './src/lib/inference.mjs'
import {inconclusive} from './src/lib/reliability.mjs'
const require=createRequire(import.meta.url)
const ort=require('./public/ort.wasm.min.js')
const meta=require('./public/model.json')
const crops=require('./src/data/crops.json')
const plans=require('./src/data/care.json')
ort.env.wasm.wasmPaths=new URL('./public/',import.meta.url).href
ort.env.wasm.numThreads=1
const runtime=await ort.InferenceSession.create(new Uint8Array(fs.readFileSync(new URL('./public/leaf.onnx',import.meta.url))),{executionProviders:['wasm']})
let rejected=0,eligible=0,dots=0,multiple=0,empty=0
const cases=JSON.parse(fs.readFileSync(0,'utf8'))
assert.equal(cases.length,38)
for(const {result,pixels,index} of cases){
  const infer=()=>inferPixels(Uint8Array.from(pixels),meta,runtime,ort.Tensor)
  if(result.detail){
    await assert.rejects(infer,/unsupported/)
    rejected++
    continue
  }
  const scan=await infer()
  assert.equal(meta.classes[scan.id],result.label)
  assert(Math.abs(scan.score-result.score)<.001)
  scan.gradcam.flat().forEach((v,i)=>assert(Math.abs(v-result.gradcam.flat()[i])<.001))
  assert.equal(scan.focusPoints.length,result.focusPoints.length)
  assert(scan.focusPoints.length<=15)
  const perCell=Array(25).fill(0)
  for(const p of scan.focusPoints){
    const cell=Math.floor(p.y*5)*5+Math.floor(p.x*5)
    assert(++perCell[cell]<=5 && p.drop>.05)
  }
  if(!scan.focusPoints.length)empty++
  dots+=scan.focusPoints.length
  if(Math.max(...perCell)>1)multiple++
  for(const [i,p] of scan.focusPoints.entries()){
    const q=result.focusPoints[i]
    assert(p.x===q.x&&p.y===q.y&&p.drop>0&&Math.abs(p.drop-q.drop)<.001)
  }
  for(const key of ['lightChanged','edgeChanged','backgroundChanged','careAgrees'])assert.equal(scan[key],result[key])
  const [,,,start,end]=crops.find(c=>index>=c[3]&&index<=c[4])
  scan.cropMismatch=scan.id<start||scan.id>end
  assert.equal(inconclusive(scan),result.uncertain)
  const plan=inconclusive(scan)?null:plans[scan.id]??null
  assert.deepEqual(result.recommendation,plan)
  if(plan)eligible++
}
console.log({paired:cases.length,rejected,eligible,dots,multiple,empty})
