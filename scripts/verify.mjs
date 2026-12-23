// Use the system's Chrome so this exercises the user's graphics backend.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=process.argv[2]||'http://localhost:5173/'
const browser=await chromium.launch({channel:'chrome',headless:true})
const failed=[]
async function visit(viewport,disabled=false){
 const page=await browser.newPage({viewport,hasTouch:viewport.width<500})
 if(disabled)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 page.on('pageerror',e=>failed.push(String(e)))
 page.on('console',m=>{if(['error','warning'].includes(m.type())&&!disabled)failed.push(m.text().slice(0,250))})
 page.on('response',r=>{if(r.status()>=400)failed.push(r.url())})
 await page.goto(url+"#start",{waitUntil:'load'})
 await page.waitForSelector(disabled?'body.failed':'body.ready')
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
 if(process.env.CAPTURE){
  await p.keyboard.press('h')
  await p.screenshot({path:'public/preview.jpg',quality:90})
  await p.keyboard.press('h')
 }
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
