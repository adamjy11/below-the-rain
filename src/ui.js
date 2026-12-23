const whaleStart=.761
const $=s=>document.querySelector(s)
const names=['云端苏醒','垂直都市','玻璃里的城市','霓虹峡谷','云鲸越城']
const stops=[0,.293,.456,.67,whaleStart]
let chapter=0
history.scrollRestoration='manual'
const range=()=>document.documentElement.scrollHeight-innerHeight
const seek=p=>scrollTo({top:Math.round(range()*p),behavior:'instant'})
seek(0)
let playing=false,elapsed=0,last=0,raf=0
function stop(){
 if(!playing)return
 cancelAnimationFrame(raf)
 playing=false
 $('#play').classList.remove('playing')
 $('#play span').textContent='播放第五幕'
 $('#play').setAttribute('aria-label','播放第五幕')
}
function step(now){
 elapsed+=Math.min(80,now-last)
 last=now
 const fraction=Math.min(1,elapsed/21000)
 // Allow more viewing time from the broadside reveal to the disappearing flukes.
 const p=fraction<.4?whaleStart+(.883-whaleStart)*(fraction/.4):.883+.117*(fraction-.4)/.6
 seek(p)
 if(fraction>=1)stop()
 else raf=requestAnimationFrame(step)
}
function play(){
 if(playing)return stop()
 let cursor=scrollY/range()
 if(cursor<.76||cursor>.994){cursor=whaleStart;seek(cursor)}
 elapsed=21000*(cursor<.883?.4*(cursor-whaleStart)/(.883-whaleStart):.4+.6*(cursor-.883)/.117)
 last=performance.now();playing=true
 $('#play').classList.add('playing')
 $('#play span').textContent='暂停'
 $('#play').setAttribute('aria-label','暂停')
 raf=requestAnimationFrame(step)
}
$('#play').onclick=play
for(const event of ['wheel','touchmove'])addEventListener(event,stop,{passive:true})
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','Home','End','PageUp','PageDown',' '].includes(e.key))stop()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
function travel(i){
 stop()
 scrollTo({top:stops[i]*(document.documentElement.scrollHeight-innerHeight),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
}
const buttons=names.map((name,i)=>{
 const el=document.createElement('button')
 el.innerHTML='<span>0'+(i+1)+'　'+name+'</span>'
 el.onclick=()=>travel(i)
 $('nav').append(el)
 return el
})
$('#go').onclick=()=>{
 if(chapter===4&&window.stats?.p>.995)travel(4)
 else if(chapter===4)play()
 else travel(chapter+1)
}
function hide(){
 const off=document.body.classList.toggle('hide')
 $('#hide').title=off?'显示界面 (H)':'隐藏界面 (H)'
 $('#hide').setAttribute('aria-label',$('#hide').title)
}
$('#hide').onclick=hide
function full(){
 if(!document.fullscreenEnabled)return
 if(document.fullscreenElement)document.exitFullscreen()
 else document.documentElement.requestFullscreen()
}
if(!document.fullscreenEnabled)$('#full').hidden=true
$('#full').onclick=full
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
 if(e.key==='h'||e.key==='H')hide()
 if(e.key==='f'||e.key==='F')full()
 if(e.key==='Escape')document.body.classList.remove('hide')
})
window.hud=(p,y)=>{
 chapter=[.18,.38,.55,.76].filter(x=>p>=x).length
 $('main').style.opacity=Math.max(0,1-Math.max(0,p-.025)*14)
 buttons.forEach((el,i)=>el.setAttribute('aria-current',chapter===i))
 $('#act').textContent=$('#num').textContent='0'+(chapter+1)
 $('#chapter').textContent=names[chapter]
 $('#alt').textContent='ALT  '+String(Math.round(y)).padStart(3,'0')+' M'
 $('#percent').textContent=String(Math.round(p*100)).padStart(3,'0')
 document.body.style.setProperty('--progress',p*100+'%')
 $('#go span').textContent=p>.995?'重看云鲸':chapter===4?$('#play span').textContent:'向下滚动'
 $('#go').style.visibility=p>.05&&p<=.995&&!(p>=.76&&p<.818)?'hidden':'visible'
}
addEventListener('pointerup',e=>{
 if(e.pointerType==='touch'&&document.body.classList.contains('hide')&&e.target===document.body)hide()
})
