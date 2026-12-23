const $=s=>document.querySelector(s)
const names=['云端苏醒','垂直都市','玻璃里的城市','霓虹峡谷','雨线之下']
const stops=[0,.293,.456,.67,1]
let chapter=0
function travel(i){
 scrollTo({top:stops[i]*(document.documentElement.scrollHeight-innerHeight),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
}
const buttons=names.map((name,i)=>{
 const el=document.createElement('button')
 el.innerHTML='<span>0'+(i+1)+'　'+name+'</span>'
 el.onclick=()=>travel(i)
 $('nav').append(el)
 return el
})
$('#go').onclick=()=>travel((chapter+1)%5)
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
 $('#num').textContent='0'+(chapter+1)
 $('#chapter').textContent=names[chapter]
 $('#alt').textContent='ALT  '+String(Math.round(y)).padStart(3,'0')+' M'
 $('#percent').textContent=String(Math.round(p*100)).padStart(3,'0')
 document.body.style.setProperty('--progress',p*100+'%')
 $('#go span').textContent=p>.995?'返回云端':'向下滚动'
 $('#go').style.visibility=p>.05&&p<=.995?'hidden':'visible'
}
addEventListener('pointerup',e=>{
 if(e.pointerType==='touch'&&document.body.classList.contains('hide')&&e.target===document.body)hide()
})
