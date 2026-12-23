// Humpback cross sections in metres, nose to fluke. The neutral pose looks down -X.
import * as T from 'three/webgpu'
import {wgslFn,uniform,positionGeometry,positionWorld,cameraPosition,normalWorld,uv,attribute,vec3} from 'three/tsl'
import {clock,sweep,whaleCenter} from './optics.js'
const {sin,cos,PI}=Math
const S=T.MathUtils.smoothstep
const beat=uniform(0), shine=uniform(0), escape=uniform(0)
const spine=wgslFn(`fn swim(p:vec3f,f:f32)->vec3f{
 let s=clamp((p.x+145.)/289.,0.,1.14);
 let amplitude=3.+32.*pow(s,3.1);
 let wave=sin(f-5.4*s);
 let heave=amplitude*wave;
 let flex=(.12+.35*s)*cos(f-s*5.4);
 let span=abs(p.z)*smoothstep(24.,87.,abs(p.z));
 let fin=span*.19*sin(f*.83+.04*span);
 return vec3f(p.x-s*s*abs(heave)*.19+flex*p.y,p.y+heave+fin,p.z+s*s*10.*cos(f*.58-4.*s));
}`)
const hash=wgslFn(`fn grain(q:vec2f)->f32{
 let k=fract(q.xyx*vec3f(.1031,.103,.0973));
 let v=k+dot(k,k.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}`)
const skin=wgslFn(`fn stellar(q:vec2f,p:vec3f,n:vec3f,eye:vec3f,t:f32,kind:f32)->vec4f{
 let s=q.x;let a=q.y*6.283185;
 let rim=pow(1.-abs(dot(normalize(n),normalize(eye-p))),2.);
 let ventral=smoothstep(.0,.32,-sin(a))*(1.-smoothstep(.34,.66,s))*step(kind,.1);
 let phase=2.1*sin(s*8.+a*4.-t*.42)+.5*sin(s*22.-t*.7+a*6.);
 let wave=sin(a*31.+phase+s*6.)*.5+.5;
 let groove=pow(wave,9.);
 let path=pow(.5+.5*sin(a*11.+phase*.68+2.*s+t*.22),24.);
 let flash=pow(.5+.5*cos(s*15.-t*1.6+sin(a*3.+s*9.)*.83),7.);
 let color=mix(vec3f(.024,.38,1.),vec3f(.25,.055,1.),smoothstep(.48,.96,s+.13*sin(a*3.+s*7.)));
 let cyan=vec3f(.12,.97,1.);
 let dust=q*vec2f(810.,430.)+vec2f(t*1.6,0.);
 let st=grain(floor(dust));
 let stars=pow(st,9.)*(1.-smoothstep(.06,.53,length(fract(dust)-.5)));
 let micro=grain(floor(q*vec2f(2110.,1040.)));
 let dots=pow(micro,16.)*(.3+1.5*flash);
 let filaments=groove*(.08+.49*ventral+.41*flash)+.35*path*(.3+flash);
 let ribs=pow(max(0.,sin(s*134.+cos(a)*1.3+phase*.35)),24.)*smoothstep(.16,.3,s)*(1.-smoothstep(.52,.79,s));
 let membranes=(.038+.082*wave+.46*rim+.18*flash+.125*ribs)*color;
 let glow=(rim*1.6+stars*1.6+dots*.62+filaments+ventral*.08)*mix(color,cyan,.27+.42*ventral);
 var result=membranes+glow;
 if(kind<.1){
  let side=abs(sin(a));
  let lip=sin(a)+.193+.046*sin(s*24.);
  let mouth=(1.-smoothstep(.16,.257,s))*exp(-abs(lip)*53.);
  let iris=length(vec2f((s-.25)*6.,lip+.081));
  result*=1.-.91*exp(-abs(lip)*13.)*(1.-smoothstep(.18,.27,s));
  result+=cyan*mouth*1.82;
  result=result*(.06+.94*smoothstep(.051,.098,iris))+vec3f(.54,1.,1.)*(6.*exp(-iris*94.)+1.2*exp(-abs(iris-.033)*220.));
 }
 return vec4f(result,.61+.36*rim+.15*ventral);
}`,[hash])
function coat(kind){
 const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,fog:false,forceSinglePass:true})
 m.positionNode=spine(positionGeometry,beat)
 const c=skin(uv(),positionWorld,normalWorld,cameraPosition,clock,uniform(kind)).toVar()
 m.colorNode=c.rgb
 m.opacityNode=c.a.mul(shine)
 return m
}
// Loft elliptic sections along the spine and each paired appendage.
function loft(group,profile,shape,material,rows=112,cols=64){
 const spline=new T.CatmullRomCurve3(profile.map(v=>new T.Vector3(...v)),false,'catmullrom',.39)
 const g=new T.BufferGeometry(),pts=[],st=[],ix=[]
 for(let i=0;i<=rows;i++){
  const u=i/rows,v=spline.getPoint(u)
  for(let j=0;j<=cols;j++){
   let theta=j*2*PI/cols
   const [x,y,z]=shape(v,theta,u)
   pts.push(x,y,z);st.push(u,j/cols)
   const k=i*(cols+1)+j
   if(i*j)ix.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1)
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.setIndex(ix);g.computeVertexNormals()
 const part=new T.Mesh(g,material);part.frustumCulled=false;part.renderOrder=150;group.add(part)
}
function humpback(group){
 const body=coat(0),fin=coat(1)
 loft(group,[
 [-168,0,.1],[-165,6,12],[-157,11,21],[-141,16,26],[-121,22,29],
 [-100,27,31],[-78,30,32],[-54,32,32],[-29,32,31],[-4,29,28],
 [21,25,23],[42,20,18],[63,16,14],[82,13,10],[103,10,7],
 [120,8,6],[133,6.8,7],[145,4,10],[151,.2,.2]],
 ({x,y,z},a,u)=>{
  let knot=.7*Math.pow(Math.max(0,cos(a*12+u*21)*sin(u*124)),5)*(1-S(u,.12,.29))
  let ry=sin(a),chin=ry<0?1.05:1
  return [x,ry*(y+knot)*chin+5*cos(u*5.)+1.7,cos(a)*(z+knot)]
 },body,205,96)
 for(let side of [-1,1]){
  // Swept horizontal tail, trailing edge split by the median notch.
  loft(group,[[0,139,13],[9,140,19],[21,143,19],[34,149,16],[47,156,12],[59,165,6],[68,172,.1]],
  ({x,y,z},a,u)=>[y+z*cos(a),1.8+sin(a)*Math.sqrt(z)*1.32+u*u*15+side*x*.23,side*x],fin,69,40)
  // Long scalloped, downward-curving pectorals.
  loft(group,[[22,-69,12],[33,-62,14],[47,-51,13],[62,-37,12],[75,-21,10],[85,-6,6],[96,13,.1]],
  ({x,y,z},a,u)=>[y+z*cos(a)+1.28*sin(u*61)*Math.min(0,cos(a)),-8-46*sin(u*1.58)+u*u*13+sin(a)*Math.sqrt(z)*1.06,side*x],fin,102,42)
 }
 loft(group,[[8,48,14],[14,51,12],[19,57,8],[25,63,4],[27,69,.1]],
 ({x,y,z},a)=>[y+cos(a)*z,x,sin(a)*z*.24],fin,30,24)
}
const wakeVertex=wgslFn(`fn wake(p:vec3f,q:vec3f,t:f32,f:f32,drift:f32)->vec3f{
 let age=fract(q.x+t*(.033+.022*q.y));
 let u=age*age;
 let a=q.y*6.283185;
 let start=vec3f(146.+21.*abs(sin(a)),2.+sin(a)*14.+sin(a)*sin(a)*15.,sin(a)*60.);
 let off=swim(start,f-age*3.);
 let radius=(16.+u*(116.+drift*156.))*q.z;
 let phase=a+age*4.+t*.12;
 let pos=off+vec3f(age*327.,radius*sin(phase)+u*(q.z-.62)*150.,radius*cos(phase));
 let scale=(.41+pow(q.z,12.)*1.32)*(1.-smoothstep(.65,1.,age));
 return pos+p*scale;
}`,[spine])
function wake(group,small){
 const count=small?5400:21600,g=new T.PlaneGeometry(1,1),seeds=[]
 let seed=1
 for(let j=0;j<count*3;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;seeds.push(seed/4294967296)}
 g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),3))
 const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false})
 const q=attribute('seed','vec3')
 m.positionNode=wakeVertex(positionGeometry,q,clock,beat,escape)
 m.colorNode=vec3(q.y.pow(4).mul(2),q.y.oneMinus().mul(1.7).add(.12),3.4)
 m.opacityNode=uv().sub(.5).length().mul(2).oneMinus().clamp().mul(shine)
 const o=new T.InstancedMesh(g,m,count);o.frustumCulled=false;o.renderOrder=155;group.add(o)
}
// Sweep luminous strands out of the flukes. Each ribbon is attached to the
// same deformed spine as the tail; its free end lags the current stroke.
function trails(root,small){
 const lines=small?17:43, length=120,pts=[],st=[],ids=[],ix=[]
 for(let k=0;k<lines;k++){
  const r=k/(lines-1),side=2*r-1
  for(let i=0;i<=length;i++){
   const age=i/length
   const w=(k%7===0?1.4:.26)*(1+age*5)
   for(let j of [-1,1]){
    const z=side*63
    pts.push(148+Math.abs(side)*20,2+z*.23+side*side*15,z)
    st.push(age,j*.5+.5);ids.push(r,j*w)
   }
   const p=pts.length/3-2
   if(i)ix.push(p-2,p-1,p,p,p-1,p+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
 g.setAttribute('band',new T.Float32BufferAttribute(ids,2));g.setIndex(ix)
 const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,fog:false})
 const band=attribute('band','vec2')
 m.positionNode=wgslFn(`fn stream(p:vec3f,q:vec2f,b:vec2f,f:f32,t:f32)->vec3f{
 let u=q.x;let phase=b.x*9.+u*7.-t*.44;
 let start=swim(p,f-u*2.7);
 return start+vec3f(u*(212.+133.*b.x),b.y+u*(42.*sin(phase)+u*62.),u*(64.*cos(phase)+u*59.));
 }`,[spine])(positionGeometry,uv(),band,beat,clock)
 m.colorNode=vec3(band.x.pow(3).mul(.9).add(.045),band.x.oneMinus().mul(.7).add(.11),1.9)
 m.opacityNode=uv().y.sub(.5).abs().mul(2).oneMinus().mul(uv().x.oneMinus().pow(2)).mul(shine).mul(.8)
 const field=new T.Mesh(g,m);field.frustumCulled=false;field.renderOrder=154;root.add(field)
}
// Suspended plankton and spray separate from the whale as the camera clears it.
function spray(scene,small){
 const n=small?3500:11500
 let s=12
 const values=Float32Array.from({length:3*n},()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296})
 const geom=new T.PlaneGeometry(1,1)
 geom.setAttribute('mote',new T.InstancedBufferAttribute(values,3))
 const m=new T.MeshBasicNodeMaterial({transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,fog:false})
 const a=attribute('mote','vec3'),level=uniform(0)
 m.positionNode=wgslFn(`fn mistPt(p:vec3f,q:vec3f,t:f32,age:f32)->vec3f{
 let seed=q*vec3f(530.,250.,310.);
 let y=fract(q.y-.009*t)*250.;
 let z=seed.z-492.;
 let x=seed.x-245.+26.*cos(t*.3+q.z*7.)-age*76.;
 let center=vec3f(x,248.+y+sin(x*.019+q.z*3.+t*.23)*41.-age*189.,z);
 let pulse=pow(.5+.5*sin(t*1.7+seed.x),4.);
 let size=(.26+pow(q.z,7.)*.59+pow(q.x,23.)*1.2)*(.6+pulse);
 return center+p*size;
 }`)(positionGeometry,a,clock,escape)
 m.colorNode=vec3(.13,.48,1.8).add(vec3(.9,.35,.45).mul(a.z))
 m.opacityNode=uv().sub(.5).length().mul(2).oneMinus().clamp().pow(2).mul(level)
 const o=new T.InstancedMesh(geom,m,n)
 o.frustumCulled=false;o.renderOrder=160;scene.add(o)
 return p=>{o.visible=p>.886;level.value=S(p,.886,.955)*(.96-.12*S(p,.98,1))}
}
export function leviathan(scene,small){
 const root=new T.Group();scene.add(root)
 humpback(root);wake(root,small);trails(root,small)
 const mist=spray(scene,small)
 const motion=[
 [.76,454,210,-313,0,0,.03],
 [.82,400,241,-350,.05,0,.08],
 [.855,299,257,-373,.11,.08,.06],
 [.88,161,269,-398,.14,.15,-.025],
 [.90,65,278,-404,.12,.13,-.055],
 [.915,38,291,-345,.22,.02,-.075],
 [.935,-6,315,-252,.36,-.19,-.1],
 [.95,-59,322,-311,.42,-.54,-.23],
 [.97,-120,351,-442,.35,-.79,-.26],
 [.986,-159,389,-596,.28,-.68,-.21],
 [1,-196,413,-741,.26,-.52,-.19]]
 const path=new T.CatmullRomCurve3(motion.map(k=>new T.Vector3(...k.slice(1,4))),false,'catmullrom',.42)
 const rot=new T.CatmullRomCurve3(motion.map(k=>new T.Vector3(...k.slice(4))),false,'catmullrom',.45)
 return (t,p)=>{
  mist(p);root.visible=p>.81
  const portrait=S(innerWidth/innerHeight,.42,1.05)
  root.scale.setScalar(.73+.27*portrait)
  if(p<=.76){sweep.value=0;return}
  let i=Math.max(1,motion.findIndex(k=>k[0]>=p))
  const u=(i-1+(p-motion[i-1][0])/(motion[i][0]-motion[i-1][0]))/(motion.length-1)
  path.getPoint(u,root.position)
  const r=rot.getPoint(u)
  root.rotation.set(r.x+.04*sin(t*.7),r.y,r.z,'YXZ')
  whaleCenter.value.copy(root.position)
  sweep.value=S(p,.78,.85)*(1-.53*S(p,.957,1))
  shine.value=S(p,.819,.867)*(1-.74*S(p,.977,1))
  escape.value=S(p,.92,.98)
  beat.value=t*.73+u*7.5+S(p,.926,.965)*2.9
 }
}
