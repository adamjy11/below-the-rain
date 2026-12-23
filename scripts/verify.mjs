// Use the system's Chrome so this exercises the user's graphics backend.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.argv[2]||'http://localhost:5173/'
const browser=await chromium.launch({channel:'chrome',headless:!process.env.HEADED})
const failed=[]
async function visit(viewport,disabled=false){
 const page=await browser.newPage({viewport,hasTouch:viewport.width<500})
 if(disabled)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 page.on('pageerror',e=>failed.push(String(e)))
 page.on('console',m=>{if(['error','warning'].includes(m.type())&&!disabled)failed.push(m.text().slice(0,250))})
 page.on('response',r=>{if(r.status()>=400)failed.push(r.url())})
 const start=performance.now()
 await page.goto(url,{waitUntil:'load'})
 await page.waitForSelector(disabled?'body.failed':'body.ready')
 if(!disabled)console.log(viewport.width,'入口至就绪 ms',Math.round(performance.now()-start))
 return page
}
try {
 const p=await visit({width:1920,height:1080})
 // Bundling minifies class names. Check the live presentation context instead.
 assert(await p.evaluate(()=>{
  const ctx=document.querySelector('canvas').getContext('webgpu')
  return ctx instanceof GPUCanvasContext && !!ctx.getConfiguration()?.device
 }))
 await p.waitForTimeout(800)
 const names=['云端苏醒','垂直都市','玻璃里的城市','霓虹峡谷','云鲸越城']
 assert.equal(await p.locator('#chapter').innerText(),names[0])
 assert.equal(await p.evaluate(()=>stats.p),0)
 console.log('Chrome',browser.version(),'WebGPU',await p.evaluate(()=>{
  const info=document.querySelector('canvas').getContext('webgpu').getConfiguration().device.adapterInfo
  return [info.vendor,info.architecture,info.isFallbackAdapter,stats.resolution]
 }))
 await p.evaluate(()=>{
  window.run=[]
  function record(){
   run.push([stats.p,document.querySelector('#chapter').textContent,stats.frames.at(-1),stats.resolution[0]])
   if(stats.p<1)requestAnimationFrame(record)
  }
  record()
 })
 const height=await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight)
 for(let i=0;i<100;i++){
  await p.mouse.wheel(0,Math.ceil(height/100))
  await p.waitForTimeout(85)
 }
 await p.waitForFunction(()=>stats.p===1 && run.at(-1)[0]===1)
 const trace=await p.evaluate(()=>run)
 assert.deepEqual([...new Set(trace.map(r=>r[1]))],names)
 assert.equal(await p.locator('#percent').innerText(),'100')
 for(const name of [...names,'全程']){
  const frames=trace.filter(r=>r[1]===name||name==='全程').map(r=>r[2]).sort((a,b)=>a-b)
  const pct=q=>+frames[Math.floor(q*frames.length)].toFixed(1)
  console.log(name,frames.length,'帧',+(1000*frames.length/frames.reduce((a,b)=>a+b)).toFixed(1),'fps',pct(.5),pct(.95),'ms P50/P95')
 }
 console.log('最长帧 [进度, 场景, ms, 宽度]',trace.slice().sort((a,b)=>b[2]-a[2]).slice(0,6))
 console.log('渲染宽度',[...new Set(trace.map(r=>r[3]))])
 await p.locator('#go').click()
 await p.waitForFunction(()=>Math.abs(stats.p-.761)<.0002)
 await p.locator('#play').click()
 await p.waitForFunction(()=>stats.p>.79)
 await p.mouse.wheel(0,-180)
 await p.waitForFunction(()=>!document.querySelector('#play').classList.contains('playing'))
 await p.keyboard.press('Home')
 await p.waitForFunction(()=>stats.p===0)
 await p.mouse.wheel(0,1290)
 await p.waitForFunction(()=>window.stats.p>.11)
 await p.mouse.wheel(0,-1290)
 await p.waitForFunction(()=>window.stats.p===0)
 for(const [i,stop] of [0,.293,.456,.67,.761].entries()){
  if(i)await p.locator('nav button').nth(i).click()
  await p.waitForFunction(q=>Math.abs(window.stats.p-q)<.0001,stop)
  assert.equal(await p.locator('nav [aria-current=true]').count(),1)
  const perf=await p.evaluate(async()=>{
   const f=[]
   for(let n=0;n<68;n++){
    await new Promise(requestAnimationFrame)
    if(n>7)f.push(window.stats.frames.at(-1))
   }
   f.sort((x,y)=>x-y)
   return {px:window.stats.resolution,p50:+f[30].toFixed(1),p95:+f[56].toFixed(1)}
  })
  console.log('场景',i+1,perf)
 }
 await p.locator('nav button').first().click()
 await p.waitForFunction(()=>window.stats.p===0)
 await p.locator('#hide').click()
 assert.equal(await p.locator('nav').isVisible(),false)
 await p.keyboard.press('h')
 assert.equal(await p.locator('nav').isVisible(),true)
 await p.close()
 const mobile=await visit({width:390,height:844})
 const cdp=await mobile.context().newCDPSession(mobile)
 const send=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:180,y}]:[]})
 await send('touchStart',720)
 for(let i=0;i<9;i++){await send('touchMove',680-i*70);await mobile.waitForTimeout(35)}
 await send('touchEnd')
 await mobile.waitForFunction(()=>window.stats.p>.05)
 await mobile.locator('nav button').last().tap()
 await mobile.waitForFunction(()=>Math.abs(window.stats.p-.761)<.0002)
 await mobile.setViewportSize({width:844,height:390})
 await mobile.waitForFunction(()=>window.stats.resolution[0]>window.stats.resolution[1])
 await mobile.close()
 const fallback=await visit({width:960,height:540},true)
 assert(await fallback.locator('#fallback').isVisible())
 assert(await fallback.evaluate(async()=>{const i=new Image();i.src='./preview.jpg';await i.decode();return i.width>0}))
 assert.deepEqual(failed,[])
 console.log('正反向、导航、触控模拟、旋转、静态降级通过')
} finally {await browser.close()}
