// Run with node frontend/verify-care.cjs from the repository root.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
const React=require('react')
const render=require('react-dom/server').renderToStaticMarkup
const {pathToFileURL}=require('node:url')
const meta=require('./public/model.json')
const options=require('./src/data/care.json')
const ort=require('./public/ort.wasm.min.js')

function compile(path,imports={}){
  const source=fs.readFileSync(__dirname+'/src/'+path,'utf8')
  const js=ts.transpileModule(source,{compilerOptions:{
    module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,esModuleInterop:true
  }}).outputText
  const out={}
  Function('exports','require',js)(out,id=>imports[id]||require(id))
  return out
}

async function test(){
  const reliability=await import('./src/lib/reliability.mjs')
  const {describe}=compile('data/guide.js',{'./crops.json':require('./src/data/crops.json')})
  assert.equal(Object.keys(options).length,26)
  assert.equal(meta.classes.length,38)
  for(const hi of [false,true]){
    const t=(en,hindi)=>hi?hindi:en
    const Care=compile('components/results/Care.jsx',{
      '../common/Providers':{useApp:()=>({t})},'../../data/care.json':options,
      '../../lib/reliability.mjs':reliability
    }).default
    const base={'../common/Providers':{useApp:()=>({t})}}
    const Heatmap=compile('components/results/HeatmapTabs.jsx',base).default
    const reportScan=describe({id:'saved',index:29,score:.95,careAgrees:true,edgeChanged:false,
      lightChanged:false,backgroundChanged:false,gradcam:Array(5).fill([0,.2,.3,.7,1]),
      expected:'Tomato',date:'2026-11-01T12:00:00Z',thumb:'/leaf.png',engine:'browser'},hi)
    let selectedId='example'
    const Report=compile('components/results/Report.jsx',{
      '../common/Providers':{useApp:()=>({t,hi,ready:true,scans:[reportScan]})},
      '../../lib/reliability.mjs':reliability,'./HeatmapTabs':Heatmap,'./Care':Care,
      '../../data/example.json':require('./src/data/example.json'),'../../data/guide':{describe,crops:require('./src/data/crops.json')},
      'next/link':'a','next/navigation':{useSearchParams:()=>new URLSearchParams('id='+selectedId)},
      '../layout/AppShell':React.Fragment,'../common/ui':compile('components/common/ui.jsx')
    }).default
    const full=()=>render(React.createElement(Report))
    const html=full()
    assert(html.includes(t('Print / Save PDF','प्रिंट / PDF सहेजें')))
    assert(html.includes(options[29].source))
    for(const heading of [t('Possible cause','संभावित कारण'),t('Predicted disease','अनुमानित रोग'),t('Symptoms and explanation','लक्षण और स्पष्टीकरण'),t('Visual explanation','दृश्य स्पष्टीकरण'),t('Organic and non-chemical treatment','जैविक और गैर-रासायनिक उपचार'),t('Chemical treatment and limits','रासायनिक उपचार और सीमाएँ'),t('Preventive measures','रोकथाम के उपाय'),t('Prediction reliability warnings','अनुमान की विश्वसनीयता से जुड़ी चेतावनियाँ')])assert(html.includes(heading),heading)
    assert.equal(html.split('<canvas').length,2)
    const points=require('./src/data/example.json').focusPoints
    assert(points.length>5 && points.length<=15)
    assert.equal(html.split('<circle').length-1,points.length*2)
    assert(html.includes(t('Focus dots','प्रभाव के बिंदु')))
    assert(html.includes('PlantVillage')&&html.includes(Math.round(require('./src/data/example.json').score*1000)/10+'%'))
    selectedId='saved'
    assert(full().includes('95%')&&!full().includes('PlantVillage'))
    reportScan.focusPoints=points
    reportScan.cropMismatch=true
    assert(!full().includes("<circle"))
    assert(!full().includes(options[29].source))
    assert(full().includes(t("Inconclusive scan","नतीजा अनिश्चित")))
    for(const [index,label] of meta.classes.entries()){
      const scan=describe({index,gradcam:[[1]],edgeChanged:false,lightChanged:false,
        backgroundChanged:false,score:.92,careAgrees:true},hi)
      const html=(patch={})=>render(React.createElement(Care,{scan:{...scan,...patch}}))
      assert.equal(scan.healthy,label.endsWith('healthy'))
      assert.equal(scan.healthy,meta.families[meta.careRoute[index]]==='monitor')
      if(!scan.healthy){
        const entry=options[index]
        assert(html().includes(entry.source))
        const library=render(React.createElement(Care,{scan:{...scan,score:0},reference:true}))
        assert(library.includes(entry.source))
        if(entry.controlSource)assert(library.includes(entry.controlSource))
        for(const field of ['practice','chemical','prevention']){
          assert(html().includes(entry[field][+hi]))
          assert.equal(/[ऀ-ॿ]/.test(entry[field][+hi]),hi)
        }
      }else assert(!html().includes('href='))
      for(const patch of [{score:.7},{cropMismatch:true},{edgeChanged:true},{lightChanged:true},
        {backgroundChanged:null},{backgroundChanged:true},{careAgrees:false},{careAgrees:undefined},{gradcam:null}]){
        assert(html(patch).includes(t('Care plan paused','देखभाल योजना रोकी')))
        assert(!html(patch).includes('href='))
      }
    }
  }
  const pixels=new Uint8Array(160*160*4).fill(130)
  for(let y=40;y<120;y++)for(let x=40;x<120;x++)pixels[4*(y*160+x)+1]=200
  assert.equal(reliability.leafMask(pixels).reduce((s,x)=>s+x),22*22)
  ort.env.wasm.numThreads=1
  ort.env.wasm.wasmPaths=pathToFileURL(__dirname+'/public/').href
  const session=await ort.InferenceSession.create(new Uint8Array(fs.readFileSync(__dirname+'/public/leaf.onnx')),{executionProviders:['wasm']})
  let calls=0
  await reliability.checkConditions(pixels,async input=>{
    const result=await session.run({leaf:new ort.Tensor('float32',input,[1,3,160,160])})
    assert.deepEqual(result.gradcam.dims,[1,5,5])
    assert.equal(result.management.data.length,11)
    assert(Math.abs(result.management.data.reduce((a,b)=>a+b)-1)<.00001)
    calls++
    return false
  })
  assert.equal(calls,3)
  console.log('76 translated cases, 684 abstention cases and WASM checks passed')
}
test().catch(error=>{console.error(error);process.exitCode=1})
