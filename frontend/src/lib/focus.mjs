import {leafMask} from './reliability.mjs'

// Coordinates are fractions of the original photo. Match focus.py.
export async function focusPoints(input,pixels,grid,scores,winner,probe){
  const mask=leafMask(pixels)
  const points=[]
  const cells=grid.flat().map((activation,i)=>({activation,i}))
    .sort((a,b)=>b.activation-a.activation).slice(0,4)
  for(const {activation,i} of cells){
    if(activation<.35)break
    for(const dy of [0,10,20])for(const dx of [0,10,20]){
      const x=(i%5)*32+dx,y=Math.floor(i/5)*32+dy
      if(!mask[Math.floor((y+6)/4)*40+Math.floor((x+6)/4)])continue
      const center=4*((y+6)*160+x+6)
      const warm=Math.max(pixels[center],pixels[center+1])
      if(warm-pixels[center+2]<Math.max(9,.15*warm))continue
      const hidden=input.slice()
      for(let c=0;c<3;c++)for(let j=y;j<y+12;j++){
        const offset=c*25600+j*160+x
        hidden.fill(0,offset,offset+12)
      }
      const after=await probe(hidden)
      const drop=scores[winner]-after[winner]
      const avg=scores.reduce((sum,v,i)=>sum+v-after[i],0)/scores.length
      if(drop>.05&&drop>avg)points.push({x:(x+6)/160,y:(y+6)/160,drop,strength:activation*drop})
    }
  }
  points.sort((a,b)=>b.strength-a.strength)
  const kept=[],counts=new Uint8Array(25)
  for(const p of points){
    if(p.strength<points[0].strength*.25)break
    const region=Math.floor(p.y*5)*5+Math.floor(p.x*5)
    if(counts[region]<5&&kept.every(q=>(q.x-p.x)**2+(q.y-p.y)**2>=.0036)){
      kept.push(p)
      counts[region]++
    }
    if(kept.length===15)break
  }
  return kept
}
