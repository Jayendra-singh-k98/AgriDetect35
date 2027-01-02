// Match segmentation.py on the 160 x 160 RGBA input.
export function leafMask(pixels){
  const seed=new Uint8Array(1600)
  for(let y=0;y<40;y++)for(let x=0;x<40;x++){
    let r=0,g=0,b=0
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      const k=4*((4*y+j)*160+4*x+i)
      r+=pixels[k]; g+=pixels[k+1]; b+=pixels[k+2]
    }
    seed[y*40+x]=Number(Math.max(r,g)-b>224 && g>352 && r<2*g)
  }
  function filter(input,radius,target){
    return input.map((_,k)=>{
      const y=Math.floor(k/40),x=k%40
      for(let j=Math.max(0,y-radius);j<=Math.min(39,y+radius);j++)
        for(let i=Math.max(0,x-radius);i<=Math.min(39,x+radius);i++)
          if(input[j*40+i]===target)return target
      return 1-target
    })
  }
  return filter(filter(seed,2,1),1,0)
}

export async function checkConditions(pixels,changed){
  const mask=leafMask(pixels)
  const area=mask.reduce((a,b)=>a+b,0)/1600
  async function check(factor){
    const input=new Float32Array(76800)
    for(let i=0;i<25600;i++){
      const keep=mask[Math.floor(i/640)*40+Math.floor(i%160/4)]
      for(let c=0;c<3;c++){
        const value=factor===1&&!keep?[124,116,104][c]:Math.min(255,Math.floor(pixels[i*4+c]*factor))
        input[c*25600+i]=(value/255-[.485,.456,.406][c])/[.229,.224,.225][c]
      }
    }
    return changed(input)
  }
  const backgroundChanged=area>.09&&area<.94?await check(1):null
  const lightChanged=await check(.7)||await check(1.3)
  return {backgroundChanged,lightChanged}
}

export function inconclusive(p){
  return Boolean(p.cropMismatch||!Number.isFinite(p.score)||p.score<.75||p.edgeChanged!==false||
    p.lightChanged!==false||p.backgroundChanged!==false||p.careAgrees!==true||
    !p.gradcam?.flat().some(v=>v>0))
}
