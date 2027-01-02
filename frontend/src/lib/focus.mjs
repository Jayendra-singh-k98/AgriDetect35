import {leafMask} from './reliability.mjs'

// Coordinates are fractions of the original photo. Match focus.py.
export async function focusPoints(input,pixels,grid,score,probe){
  const mask=leafMask(pixels)
  const points=[]
  const cells=grid.flat().map((activation,i)=>({activation,i}))
    .sort((a,b)=>b.activation-a.activation).slice(0,4)
  for(const {activation,i} of cells){
    if(activation<.35)break
    for(const dy of [0,16])for(const dx of [0,16]){
      const x=(i%5)*32+dx,y=Math.floor(i/5)*32+dy
      if(!mask[(y/4+2)*40+x/4+2])continue
      const center=4*((y+8)*160+x+8)
      const warm=Math.max(pixels[center],pixels[center+1])
      if(warm-pixels[center+2]<Math.max(9,.15*warm))continue
      const hidden=input.slice()
      for(let c=0;c<3;c++)for(let j=y;j<y+16;j++){
        const offset=c*25600+j*160+x
        hidden.fill(0,offset,offset+16)
      }
      const drop=score-await probe(hidden)
      if(drop>.05)points.push({x:(x+8)/160,y:(y+8)/160,drop,strength:activation*drop})
    }
  }
  points.sort((a,b)=>b.strength-a.strength)
  const kept=[]
  for(const p of points){
    if(p.strength<points[0].strength*.25)break
    if(kept.every(q=>(q.x-p.x)**2+(q.y-p.y)**2>=.018))kept.push(p)
    if(kept.length===5)break
  }
  return kept
}
