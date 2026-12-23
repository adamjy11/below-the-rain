import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {blocks,rand} from './layout.js'
import {atmosphere,facade,reflective,vaporMat,clock} from './optics.js'
import {attribute,positionGeometry,positionWorld,cameraPosition,vec3,uniform,wgslFn} from 'three/tsl'
const V=T.Vector3
function luminous(hex,power=1){
 return new T.MeshBasicMaterial({color:new T.Color(hex).multiplyScalar(power)})
}
const dark=new T.MeshStandardMaterial({color:0x273a51,metalness:.46,roughness:.39})
const concrete=new T.MeshStandardMaterial({color:0x394758,roughness:.75})
const gold=luminous(0xff7929,3),white=luminous(0x7adfff,2.1),pink=luminous(0xff005b,4),cyan=luminous(0x01ccff,3),red=luminous(0xff2411,9),dull=luminous(0x0a1727)
export async function city(scene,small){
 const {scene:model}=await new GLTFLoader().loadAsync('./modules.glb')
 atmosphere(scene)
 // Distant skyline radiance for the beveled metal surfaces.
 const data=new Float32Array(256*128*4)
 for(let j=0;j<128;j++)for(let i=0;i<256;i++){
  const sky=Math.max(0,(j-50)/78),band=Math.exp(-Math.abs(j-62)*.069)
  const a=Math.pow(Math.max(0,Math.cos(i*.145)),14)*band
  const b=Math.pow(Math.max(0,Math.sin(i*.267)),12)*band
  data.set([.06+sky*.12+a*1.4,.13+sky*.24+a*.54+b*.87,.19+sky*.32+a*.21+b*1.32,1],(i+j*256)*4)
 }
 const env=new T.DataTexture(data,256,128,T.RGBAFormat,T.FloatType)
 env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true
 scene.environment=env;scene.environmentIntensity=.58
 // A small soft atlas for navigation beacons and illuminated airborne moisture.
 const atlas=document.createElement('canvas');atlas.width=atlas.height=128
 const ctx=atlas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64)
 ;[[0,1],[.09,.6],[.32,.14],[1,0]].forEach(([i,a])=>gradient.addColorStop(i,'rgba(255,255,255,'+a+')'))
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
 const lens=new T.CanvasTexture(atlas)
 function glow(x,y,z,w,h,color,opacity=.58){
  const m=new T.SpriteMaterial({map:lens,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,fog:false})
  const o=new T.Sprite(m);o.position.set(x,y,z);o.scale.set(w,h,1);scene.add(o)
  return o
 }
 const walls=facade(),batches=new Map(),cube=new T.BoxGeometry(),dummy=new T.Object3D(),tick=[]
 function box(m,x,y,z,w,h,d,rot=0){
  dummy.position.set(x,y,z);dummy.rotation.set(0,rot,0);dummy.scale.set(w,h,d);dummy.updateMatrix()
  if(!batches.has(m))batches.set(m,[])
  batches.get(m).push(dummy.matrix.clone())
 }
 function place(g,m,x,y,z,rot=0){
  let o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=rot;scene.add(o);return o
 }
 function light(x,y,z,color,power=70,r=12,spot=false){
  const l=spot?new T.SpotLight(color,power,r,.78,.54):new T.PointLight(color,power,r)
  l.position.set(x,y,z);scene.add(l)
  if(spot){l.target.position.set(x,y-4,z);scene.add(l.target)}
  return l
 }
 scene.add(new T.HemisphereLight(0x96ccff,0x657094,.78))
 const key=new T.DirectionalLight(0xbdeaff,1.32);key.position.set(-100,120,-80);scene.add(key)
 for(let [x,y,z,w,h,d] of blocks){
  if(small&&Math.abs(x)>780)continue
  box(walls,x,y,z,w,h,d)
  let k=rand(),m=k>.78?gold:k>.44?white:cyan
  box(dull,x,h+.71,z,w+.6,1.42,d+.6)
  box(walls,x,h+3,z,w*.74,6,d*.68)
  if(h>99){
   box(dull,x,h+7,z,w*.46,6,d*.49)
   box(dull,x,h+14,z,1.2,20,1.2)
   box(red,x,h+24,z,1.15,1.35,1.15)
   if(k>.46)box(m,x,h-1,z,w+.4,.42,d+.4)
   if(k>.65)box(m,x-w*.45,h*.71,z+d*.5,.39,h*.5,.42)
  }
  if(Math.abs(x)<260&&z>-550){
   for(let i=0;i<5;i++){
    box(dark,x+(i-2)*w*.156,h+6.2,z,2.7,3,4)
    box(dull,x+(i-2)*w*.156,h+7.65,z,2.45,.22,3.7)
   }
   for(let i=1;i<=6;i++)box(dull,x-w/2+i*w/7,y,z+d/2,.49,h,.63)
   for(let i=1;i<h/44;i++)box(dull,x,i*44,z,w+.7,2.1,d+.7)
  }
 }
 // Rooftop antenna rails, light wells and vertical service fins.
 for(const [x,y,z,w,h,d] of blocks){
  if(Math.abs(x)>350||z< -580||z>460||h<58)continue
  const band=rand()>.52?cyan:pink
  if(h>110){
   const beacon=glow(x,h+24,z+1.3,20,14,0xff1706,.52)
   tick.push(t=>beacon.material.opacity=.12+.52*Math.pow(.5+.5*Math.sin(t*3+x),5))
  }
  for(let j=-1;j<=1;j+=2){
   const at=x+j*(w*.5-1.3)
   box(dark,at,h*.48,z+d*.5+.55,2.3,h*.96,1.7)
   box(dull,at,h*.54,z+d*.5+1.43,1.35,h*.84,.34)
   if(rand()>.34){
    box(band,at,h*.715,z+d*.5+1.67,.29,h*.28,.19)
    box(band,at,h*.91,z+d*.5+1.67,.29,h*.066,.19)
   }
   box(dark,x+j*(w/2+.39),h*.52,z,1.4,h*.96,d*.17)
   for(let k=0;k<10;k++)box(dull,at,h-4-k*.71,z+d*.5+1.86,2.36,.27,.68)
   for(let k=0;k<3;k++)box(dull,x+j*(w*.25+k*1.62),h+6,z,.46,13+rand()*10,.46)
  }
  if(h>98)for(let i=0;i<3;i++)box(dull,x,h*(.84+i*.012),z,w+.9,.63,d+.94)
  if(rand()>.65)box(band,x,h*.835,z,w+1.13,.32,d+1.09)
 }
 // A ring-shaped relay tower on the east side of the canal.
 for(const [x,z,h,r] of [[101,203,224,22],[-170,-155,184,26],[264,-212,245,28],[-322,42,282,45]]){
  const cylinder=(radius,y,height,material)=>place(new T.CylinderGeometry(radius,radius,height,48),material,x,y,z)
  cylinder(r,h*.5,h,walls)
  for(let i=0;i<7;i++){
   cylinder(r+1.36,h-1-i*12,2.2,dull)
   cylinder(r+1.5,h-2-i*12,.38,i%3===0?pink:cyan)
  }
  cylinder(r*.72,h+5,10,dark);cylinder(r*.58,h+12,6,walls)
  for(let j=0;j<18;j++){
   const a=j*Math.PI/9
   box(dull,x+Math.sin(a)*(r+1),h*.53,z+Math.cos(a)*(r+1),1.23,h*.95,1.7,a)
  }
  for(let j=-1;j<=1;j++){
   let top=h+48-Math.abs(j)*18
   box(dull,x+j*7,(h+top)*.5,z,.77,top-h,.77)
   box(red,x+j*7,top,z,1.4,1.8,1.4)
   glow(x+j*7,top,z+1,13,10,0xff2113)
  }
 }
 // Staggered crowns of the tidal power exchange.
 for(const [x,z,H,W] of [[56,-478,317,58],[138,-488,264,50]]){
  for(let tier=0;tier<4;tier++){
   const base=[0,.61,.86,.95,1][tier]*H,top=[0,.61,.86,.95,1][tier+1]*H,w=W*(1-tier*.16)
   box(walls,x,(base+top)/2,z,w,top-base,w)
   for(let i=-2;i<=2;i++){
    box(dull,x+i*w*.236,(base+top)/2,z+w/2,2.3,top-base,2.1)
    box(i===0?gold:cyan,x+i*w*.236,top-(top-base)*.41,z+w/2+1.12,i===0?1.14:.44,(top-base)*.82,.36)
   }
   box(dark,x,top,z,w+2,4,w+2)
   for(let y of [-2,.5])box(gold,x,top+y,z,w+2.2,.6,w+2.2)
  }
  for(let i=-1;i<2;i++){
   let h=45-Math.abs(i)*19
   box(dull,x+i*8,H+h/2,z,1.75,h,1.75);box(red,x+i*8,H+h,z,1.65,2,1.65)
   glow(x+i*8,H+h,z+2,36,22,0xff2206,.87);box(white,x+i*8,H+6,z+1,1,12,1)
  }
 }
 for(let x of [55,138]){
  glow(x,x===55?317:264,-451,80,10,0xff812f,.38)
  glow(x,103,-445,43,124,0x07c5ff,.19)
 }
 box(walls,99,162,-477,94,11,14);box(gold,99,156,-477,94,.83,15)
 box(walls,40,80,179,54,160,96)
 box(walls,36,18.91,-114,42,37.82,46)
 box(concrete,36,37.8,-114,42,.38,46)
 box(dull,0,-4,0,3400,6,3400)
 const wetSurfaces=[]
 for(let vertical of [false,true]){
  let [m,target]=reflective(vertical,small)
  let o=vertical?place(new T.PlaneGeometry(96,160),m,12.1,80,179,-Math.PI/2):place(new T.PlaneGeometry(42,46),m,36,38,-114)
  if(!vertical)o.rotation.x=-Math.PI/2
  o.add(target);wetSurfaces.push(o)
 }
 for(let z=132;z<227;z+=8){
  box(dark,11.63,139,z,.82,42,.7)
  box(dark,11.63,38,z,.82,76,.7)
 }
 for(let y of [76,120,154]){
  box(dark,11.34,y,179,1.54,1.18,96)
  box(cyan,10.53,y-.15,179,.087,.11,96)
 }
 const modules={bay:[],lamp:[],rail:[]}
 for(let z=133;z<227;z+=4)for(let y=76;y<120;y+=4)modules.bay.push([12,y,z])
 for(let x of [16,56])for(let z=-135;z<-91;z+=4)modules.rail.push([x,38,z])
 for(let x of [29,43])for(let z=-132;z<-91;z+=8){
  modules.lamp.push([x,38,z]);light(x,39.25,z,0x54cfff,18,7)
 }
 for(let x of [31,41])box(gold,x,38.012,-114,.044,.014,45)
 for(let x of [19,53]){
  box(dark,x,39.5,-109,4,3,9)
  for(let i=0;i<15;i++)box(concrete,x,41,-113+i*.55,4.12,.19,.16)
 }
 for(const [name,points] of Object.entries(modules)){
  const parts={}
  model.updateMatrixWorld()
  model.traverse(o=>{
   if(!o.isMesh||!o.name.startsWith(name))return
   const k=o.material.name
   ;(parts[k]??=[]).push(o.geometry.clone().applyMatrix4(o.matrixWorld))
  })
  if(!Object.keys(parts).length)throw Error('Missing '+name)
  for(const [k,gs] of Object.entries(parts)){
   const g=mergeGeometries(gs),m=k==='amber'?gold:k==='ice'?white:model.children.find(o=>o.material?.name===k).material
   const batch=new T.InstancedMesh(g,m,points.length)
   points.forEach((v,i)=>batch.setMatrixAt(i,new T.Matrix4().makeTranslation(...v)))
   batch.receiveShadow=true;batch.castShadow=name!=='bay';scene.add(batch)
  }
 }
 for(let z=133;z<227;z+=8)for(let y=80;y<114;y+=8)light(10,y+1,z,rand()>.46?0xff8543:0x4accff,6,9)
 function sign(text,x,y,z,w,h,color,rot=0){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=1024
  const g=canvas.getContext('2d')
  g.fillStyle='#07111b';g.fillRect(0,0,256,1024);g.strokeStyle=color;g.fillStyle=color
  g.lineWidth=6;g.strokeRect(13,13,230,998)
  g.textAlign='center';g.textBaseline='middle';g.font='bold 164px sans-serif'
  ;[...text].forEach((s,i)=>g.fillText(s,128,100+790*(i+.5)/text.length))
  g.font='bold 32px monospace';g.fillText('R / '+Math.floor(100+rand()*898),128,64);g.fillText('港 湾  区',128,951)
  let tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
  const m=new T.MeshBasicMaterial({map:tex,color:new T.Color(3.5,3.5,3.5)})
  place(new T.PlaneGeometry(w,h),m,x,y,z,rot)
  box(dark,x-Math.sin(rot)*.46,y,z-Math.cos(rot)*.46,w+.55,h+.64,.87,rot)
  for(let i=-1;i<=1;i++)light(x+Math.sin(rot)*2,y+i*h*.32,z+Math.cos(rot)*2,color,380,17)
 }
 sign('星港電台',83,180,226,16,66,'#ff266e',-.66)
 sign('水星通信',-29,137,257,10,42,'#ff3668',.89)
 sign('北岸電力',-30,91,111,10,44,'#ff3057',1.18)
 sign('東港市場',-47,105,162,13,60,'#1cecff',1.52)
 sign('月面旅社',36,79,101,10,40,'#3edcff',-1.08)
 sign('夜行列車',-26,57,24,9,37,'#14d4ff',1.22)
 sign('虹橋百貨',48,71,19,12,56,'#ff3669',-1.18)
 sign('極光劇場',-8,56,-22,11,51,'#ff5264',.65)
 sign('海上通信',71,64,-54,10,46,'#09ffff',-.94)
 sign('南港碼頭',-16,75,-129,11,49,'#ffa760',.42)
 sign('雲端銀行',103,103,-171,10,48,'#ff3053',-.5)
 // Cross-town viaducts, cable trays, bridge lights and passing carriages
 for(let [y,z] of [[68,52],[32,89],[29,-15],[34,-230],[86,-310],[112,287]]){
  box(concrete,0,y,z,510,3.1,12)
  for(let j of [-1,1]){
   box(dark,0,y-1.52,z+j*4,509,2,1.2);box(dark,0,y+1.98,z+j*5.8,510,1.1,.48)
   box(j===1?gold:white,0,y+.5,z+j*6.05,510,.23,.22)
  }
  for(let x=-228;x<230;x+=52)if(Math.abs(x)>22)box(concrete,x,y*.5,z,4.2,y-2,6)
  for(let j=-1;j<=1;j++){
   box(dull,0,y+1.63,z+j*1.4,504,.26,.29)
   box(dark,0,y-2.26,z+j*2.46,509,.55,.44)
  }
  for(let x=-85;x<86;x+=5){
   box(dark,x,y-1.9,z,1.2,1,12)
   box(white,x,y-2.51,z,.41,.24,4.3)
   if(z===52||z===89)light(x,y-2.9,z,0xff9040,160,19,true)
  }
  const train=new T.Group()
  for(const [m,n,w,h,d,height] of [[dark,1,16,3.2,3,0],[white,7,1.72,.89,3.06,.39],[gold,1,16,.12,3.12,-.55],[dull,1,14.6,.5,2.53,1.78]]){
   let part=new T.InstancedMesh(cube,m,6*n)
   for(let i=0;i<6;i++)for(let j=0;j<n;j++){
    dummy.rotation.set(0,0,0);dummy.position.set(i*16.6+(j-(n-1)*.5)*2,height,0)
    dummy.scale.set(w,h,d);dummy.updateMatrix();part.setMatrixAt(i*n+j,dummy.matrix)
   }
   train.add(part)
  }
  for(let i=0;i<2;i++)for(let j of [-1,1]){
   const lamp=new T.Mesh(cube,i?white:red)
   lamp.scale.set(.35,.38,.4);lamp.position.set(i?91.1:-8,-.53,j*.97);train.add(lamp)
  }
  scene.add(train);tick.push(t=>train.position.set((t*24+z*8+4000)%400-235,y+3.33,z))
 }
 for(let j=0;j<3;j++){
  const ox=[0,193,-172][j],height=[22,38,53][j]
  const xAt=z=>ox+Math.sin(z*.008+j)*22
  for(let i=-50;i<48;i++){
   const z=i*12,x=xAt(z),a=Math.atan((xAt(z+1)-xAt(z-1))/2)
   box(dark,x,height,z,17,2.4,12.52,a)
   if(i%4===0)box(concrete,x,height/2,z,3,height,5)
   for(let s of [-1,1]){
    box(gold,x+8*s,height+1.54,z,.15,.22,12.54,a)
    box(white,x+4*s,height+1.22,z,.1,.02,4,a)
    if(i%2===0){box(dark,x+8*s,height+4,z,.15,6,.15);box(gold,x+8*s,height+7,z,.64,.43,1)}
    if(!j&&Math.abs(z)<300)light(x+8*s,height+6,z,0xff8f46,140,12)
   }
  }
  for(let s of [-1,1]){
   // Each repeating car has a dark chassis, tinted glass, two headlamps and two tails.
   const pieces=[
    [dark,0,1.78,0,1.8,.73,4.4],[dull,0,2.29,-.15,1.52,.55,2.6],
    [white,-.59,1.88,2.2,.41,.19,.21],[white,.59,1.88,2.2,.41,.19,.21],
    [red,-.62,1.88,-2.2,.46,.18,.17],[red,.62,1.88,-2.2,.46,.18,.17]
   ]
   const num=small?92:138
   for(const [m,dx,y,dz,w,h,d] of pieces){
    const cars=new T.InstancedMesh(cube,m,num);cars.frustumCulled=false;scene.add(cars)
    tick.push(t=>{
     for(let i=0;i<num;i++){
      const z=((i*1140/num+Math.sin(i*9)*2+s*t*(i%2?27:20))%1140+1140)%1140-570+s*dz
      dummy.position.set(xAt(z)+s*(i%2?5.7:2)+dx,height+y,z);dummy.scale.set(w,h,d)
      dummy.rotation.y=Math.atan((xAt(z+1)-xAt(z-1))/2);dummy.updateMatrix();cars.setMatrixAt(i,dummy.matrix)
     }
     cars.instanceMatrix.needsUpdate=true
    })
   }
  }
 }
 for(let x of [29,43]){
  const s=light(x,45,-114,0xff9147,160,15,true)
  s.castShadow=!small;s.shadow.mapSize.set(512,512);s.shadow.normalBias=.025
  box(gold,x,45,-114,.86,.2,.83);box(dark,x,45.22,-114,1.1,.25,1.1)
  box(dark,x+(x<36?-1:1)*1.25,45.28,-114,2.6,.22,.21);box(dark,x+(x<36?-1:1)*2.5,41.6,-114,.2,7.3,.2)
 }
 for(const [m,items] of batches){
  let o=new T.InstancedMesh(cube,m,items.length)
  items.forEach((v,i)=>o.setMatrixAt(i,v));scene.add(o)
 }
 const mist=vaporMat()
 for(let i=0;i<112;i++){
  let x=rand()*1120-560,z=rand()*1300-920,y=rand()*120+65
  place(new T.PlaneGeometry(260+rand()*300,38+rand()*90),mist,x,y,z)
 }
 for(let i=0;i<10;i++)place(new T.PlaneGeometry(31,16),mist,rand()*54-25,42+rand()*28,rand()*240-100)
 const count=small?2600:9200
 const rainGeo=new T.PlaneGeometry(.007,.36),seeds=[]
 for(let i=0;i<count;i++)seeds.push(rand(),rand(),rand())
 rainGeo.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(seeds),3))
 const rain=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})

 rain.positionNode=wgslFn(`fn fallingRain(p:vec3f,q:vec3f,c:vec3f,t:f32)->vec3f{
 let size=vec3f(43.,29.,43.);let wind=vec3f(-1.62,-17.,.45);
 let loc=fract(q+(t*wind-c)/size)*size-size*.5;
 let hidden=abs(loc.z+c.z-52.)<6. && c.y+loc.y<68.;
 return c+loc+vec3f(p.x+p.y*.095,p.y,0.)+vec3f(0.,select(0.,-500.,hidden),0.);
 }`)(positionGeometry,attribute('origin','vec3'),cameraPosition,clock)
 rain.colorNode=vec3(.35,.67,.92)
 rain.opacityNode=positionWorld.distance(cameraPosition).div(21).oneMinus().clamp().mul(.22).mul(positionWorld.distance(cameraPosition).smoothstep(1.8,4.2))
 const drops=new T.InstancedMesh(rainGeo,rain,count)
 drops.frustumCulled=false;scene.add(drops)
 return (t,p)=>{
  clock.value=t;red.color.set(0xff210c).multiplyScalar(3+7*Math.pow(.5+.5*Math.sin(t*3),6))
  wetSurfaces[0].visible=p>.56&&p<.832;wetSurfaces[1].visible=p>.17&&p<.60
  tick.forEach(f=>f(t))
 }
}
