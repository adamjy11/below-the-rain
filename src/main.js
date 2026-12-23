import * as T from 'three/webgpu'
import {ClusteredLighting} from 'three/addons/lighting/ClusteredLighting.js'
import {pass} from 'three/tsl'
import {bloom} from 'three/addons/tsl/display/BloomNode.js'
import {leviathan} from './leviathan.js'
import {city} from './city.js'
import {position} from './path.js'
const canvas=document.querySelector('canvas')
const small=innerWidth<740
async function start(){
 if(!navigator.gpu)throw Error('WebGPU 未启用')
 const renderer=new T.WebGPURenderer({canvas,antialias:false})
 renderer.lighting=new ClusteredLighting(384)
 await renderer.init()
 renderer.backend.device?.addEventListener('uncapturederror',e=>console.warn(e.error.message))
 if(!renderer.backend.isWebGPUBackend)throw Error('WebGPU 未启用')
 renderer.shadowMap.enabled=!small
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.83
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.13,4200)
 const update=await city(scene,small),whale=leviathan(scene,small)
 const pipeline=new T.RenderPipeline(renderer),base=pass(scene,camera),color=base.getTextureNode('output')
 pipeline.outputNode=color.add(bloom(color,.43,.34,.78))
 let scale=1,slow=0,fast=0
 function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt((small?850000:2200000)/(innerWidth*innerHeight)))*scale)
  renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight
 }
 window.addEventListener('resize',resize);resize()
 // Compile the two reflections, the whale and spray behind the loading cover.
 // End on the opening shot so the first visible frame is always the skyline.
 function renderAt(p,t,u,v){
  position(camera,p,u,v);update(t,p);whale(t,p)
  pipeline.render()
 }
 for(const sample of [.46,.57,.67,.82,.90,0]){
  renderAt(sample,0,0,0)
  await renderer.backend.device.queue.onSubmittedWorkDone()
 }
 let p=scrollY/(document.documentElement.scrollHeight-innerHeight),x=0,y=0,u=0,v=0,last=performance.now(),t=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){x=(e.clientX/innerWidth-.5)*2.8;y=(.5-e.clientY/innerHeight)*1.9}})
 document.addEventListener('pointerleave',()=>{x=y=0})
 const frames=[]
 const draw=()=>{
  let now=performance.now(),ms=now-last,dt=Math.min(.06,ms/1000);last=now
  const target=T.MathUtils.clamp(scrollY/(document.documentElement.scrollHeight-innerHeight),0,1)
  p=T.MathUtils.damp(p,target,reduced.matches?300:8,dt)
  if(Math.abs(target-p)<.00005)p=target
  u=T.MathUtils.damp(u,reduced.matches?0:x,5,dt);v=T.MathUtils.damp(v,reduced.matches?0:y,5,dt)
  if(!reduced.matches)t+=dt
  renderAt(p,t,u,v)
  if(frames.length>=120)frames.shift()
  frames.push(ms)
  slow=ms>22?slow+1:Math.max(0,slow-1)
  fast=ms<18?fast+1:0
  if(slow>26&&scale>.65){scale=Math.max(.65,scale-.12);slow=0;resize()}
  if(fast>480&&scale<1){scale=Math.min(1,scale+.06);fast=0;resize()}
  window.stats={resolution:[canvas.width,canvas.height],p,frames,backend:renderer.backend.constructor.name,draws:renderer.info.render.drawCalls,scale}
  document.body.classList.add('ready')
  window.hud?.(p,camera.position.y)
  requestAnimationFrame(draw)
 }
 draw()
}
start().catch(e=>{console.error(e);document.body.classList.add('failed')})
