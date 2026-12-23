import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const url=pathToFileURL('dist/云鲸越城.html').href
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
async function open(viewport,touch=false,disabled=false){
 const p=await browser.newPage({viewport,hasTouch:touch,offline:true})
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.on('console',m=>{if(['error','warning'].includes(m.type())&&!disabled)errors.push(m.text().slice(0,160))})
 if(disabled)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await p.goto(url)
 await p.waitForSelector(disabled?'body.failed':'body.ready')
 if(!disabled){
  const info=await p.evaluate(()=>[stats.p,!!document.querySelector('canvas').getContext('webgpu')?.getConfiguration()?.device,document.querySelector('#chapter').textContent])
  console.log('初始',info)
  assert(Math.abs(info[0]-.761)<.002&&info[1]&&info[2]==='云鲸越城')
 }
 return p
}
try{
 const p=await open({width:1920,height:1080})
 await p.locator('#play').click()
 await p.waitForFunction(()=>stats.p>.795)
 await p.mouse.wheel(0,-180)
 await p.waitForFunction(()=>!document.querySelector('#play').classList.contains('playing'))
 await p.waitForTimeout(650)
 await p.locator('nav button').last().click()
 await p.waitForFunction(()=>Math.abs(stats.p-.761)<.0002)
 await p.locator('#play').click()
 await p.evaluate(()=>{
  window.measure=[]
  const record=()=>{measure.push([stats.p,stats.frames.at(-1),...stats.resolution]);if(stats.p<1)requestAnimationFrame(record)}
  record()
 })
 await p.waitForFunction(()=>stats.p===1,null,{timeout:48000})
 console.log('播放',await p.evaluate(()=>{
  const f=measure.map(x=>x[1]).sort((a,b)=>a-b)
  return {frames:f.length,p50:f[Math.floor(.5*f.length)],p95:f[Math.floor(.95*f.length)],widths:[...new Set(measure.map(x=>x[2]))]}
 }))
 await p.locator('#go').click()
 await p.waitForFunction(()=>Math.abs(stats.p-.761)<.0002)
 await p.keyboard.press('Home');await p.waitForFunction(()=>stats.p===0)
 await p.locator('nav button').last().click()
 await p.waitForFunction(()=>Math.abs(stats.p-.761)<.0002)
 await p.close()
 const m=await open({width:390,height:844},true)
 const cdp=await m.context().newCDPSession(m)
 async function gesture(y,dy){
  for(let i=0;i<13;i++){
   await cdp.send('Input.dispatchTouchEvent',{type:i===0?'touchStart':i===12?'touchEnd':'touchMove',touchPoints:i===12?[]:[{x:190,y:y+i*dy}]})
   await m.waitForTimeout(46)
  }
 }
 await gesture(710,-52)
 await m.waitForFunction(()=>stats.p>.82)
 await gesture(110,52)
 await m.waitForFunction(()=>stats.p<.8)
 await m.close()
 const f=await open({width:1000,height:700},false,true)
 assert(await f.locator('#fallback').isVisible())
 await f.close()
 assert.deepEqual(errors,[])
 console.log('单文件离线播放、滚轮接管、返回、触控模拟、静态降级均通过')
}finally{await browser.close()}
