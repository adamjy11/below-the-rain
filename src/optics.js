import * as T from 'three/webgpu'
import {wgslFn,uniform,positionWorld as P,normalWorld as N,cameraPosition as C,uv,vec3,reflector,fog,mix} from 'three/tsl'
export const clock=uniform(0),sweep=uniform(0),whaleCenter=uniform(new T.Vector3())
const hash=wgslFn(`fn cityHash(a:vec2f)->f32 {
 let q=fract(vec3f(a.xyx)*vec3f(.1031,.103,.0973));
 let p=q+dot(q,q.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}`)
const noise=wgslFn(`fn vapor(a:vec2f)->f32{
 let u=floor(a);let f=fract(a);let v=f*f*(3.-2.*f);
 return mix(mix(cityHash(u),cityHash(u+vec2f(1,0)),v.x),mix(cityHash(u+vec2f(0,1)),cityHash(u+1.),v.x),v.y);
}`,[hash])
const cloud=wgslFn(`fn cloudField(p:vec2f)->f32{
 var v=0.;var u=p;var a=.52;
 for(var j=0;j<6;j++){v+=a*vapor(u);u=mat2x2f(1.66,1.26,-1.26,1.66)*u+11.;a*=.51;}
 return v;
}`,[noise])
const sky=wgslFn(`fn night(d:vec3f,t:f32)->vec3f{
 let y=max(d.y,0.);let q=d.xz/(y+.065)*1.5;
 let mass=cloudField(q+vec2f(t*.009,3.7));
 let edge=cloudField(q+vec2f(t*.009,3.81));
 let light=exp(-length((d.xy-vec2f(.16,.09))*vec2f(2.2,4.)));
 let skyGlow=mix(vec3f(.072,.235,.32),vec3f(.003,.008,.034),smoothstep(-.04,.37,y));
 let silver=vec3f(.18,.5,.63)*light*(1.+max(0.,edge-mass)*6.);
 return mix(vec3f(.022,.065,.111), (skyGlow+silver)*(.018+.19*smoothstep(.26,.78,1.-mass)),smoothstep(.0,.12,y));
}`,[cloud])
export function atmosphere(scene){
 const m=new T.MeshBasicNodeMaterial({side:T.BackSide,depthWrite:false,fog:false})
 m.colorNode=sky(P.sub(C).normalize(),clock)
 const radiance=wgslFn(`fn wakeSky(d:vec3f,source:vec3f,t:f32,light:f32)->vec3f{
 let dir=normalize(source);
 let v=d-dir;
 let w=vec2f(v.x*.71,v.y+v.x*.12);
 let u=d.xy*vec2f(3.,6.)+d.z*3.+vec2f(t*.016,t*.011);
 let nebula=cloudField(u);
 let radius=length(w)+.26*(nebula-.5);
 let aura=exp(-radius*4.7);
 let hue=mix(vec3f(.014,.15,.44),vec3f(.22,.023,.51),smoothstep(.04,.52,w.x+.41*nebula));
 return hue*light*aura*(.12+1.55*nebula*nebula);
 }`,[cloud])(P.sub(C).normalize(),whaleCenter.sub(C),clock,sweep)
 m.colorNode=m.colorNode.add(radiance)
 const dome=new T.Mesh(new T.SphereGeometry(2800,40,24),m)
 dome.renderOrder=100;scene.add(dome)
 const air=wgslFn(`fn haze(p:vec3f,c:vec3f)->vec4f{
 let d=distance(p,c);let low=exp(-max(p.y,0.)*.013);
 let horizon=exp(-abs(normalize(p-c).x-.15)*3.);
 let tint=mix(vec3f(.004,.014,.037),vec3f(.011,.068,.109),horizon);
 // Integral of a triangular low cloud layer along the view ray.
 let u=clamp((vec2f(p.y,c.y)-102.)/104.,vec2f(0.),vec2f(1.));
 let mass=u*u-2.*pow(max(u-.5,vec2f(0.)),vec2f(2.));
 let depth=abs(mass.x-mass.y)*104./max(1.,abs(p.y-c.y));
 return vec4f(mix(tint,vec3f(.009,.03,.052),low),1.-exp(-d*(.00064+low*.0021+.00041*depth)));
 }`)(P,C).toVar()
 scene.fogNode=fog(air.rgb,air.a)
}
export function facade(){
 const m=new T.MeshBasicNodeMaterial()
 m.colorNode=wgslFn(`fn facadeColor(p:vec3f,n:vec3f,c:vec3f,origin:vec3f,amount:f32,t:f32)->vec3f{
 let plane=abs(n.z)>.5;let w=select(p.z,p.x,plane);
 let seed=round(select(p.x,p.z,plane)*4.);
 let style=cityHash(vec2f(seed,.73));
 let st=vec2f(w/(1.45+style*1.3),p.y/3.75);
 let u=fract(st);let id=floor(st);let floorLight=cityHash(vec2f(id.y,seed));
 let room=cityHash(floor(id/vec2f(3.,1.))+seed);
 let cell=cityHash(id+seed);
 let thickness=.036+.095*step(.53,style);
 let mask=step(thickness,u.x)*step(u.x,.966)*step(.17+room*.28,u.y)*step(u.y,.91);
 let warm=vec3f(1.,.34,.09);
 let cool=mix(vec3f(.04,.44,.87),vec3f(.44,.82,1.),room);
 let lamp=mix(cool,warm,step(.71,style*.65+room*.35));
 let on=step(.69,cell*.34+room*.39+floorLight*.27);
 let row=step(.955,floorLight)*step(.79,u.y);
 let strip=step(.86,u.y)*(.3+step(.89,cell));
 let energy=(on*(.12+cell*cell*.8+strip*1.3)+row*.82)*(.52+style);
 let glint=pow(1.-abs(dot(n,normalize(c-p))),4.);
 let panel=vec3f(.004,.012,.022)*(.44+style+glint*4.+.35*floorLight);
 let glass=vec3f(.011,.036,.06)*(.22+glint*2.+cell*.14+style*.25);
 let rib=step(.925,fract(st.x*.25))*step(.45,style);
 let glow=pow(max(0.,1.-abs(u.y-.75)*1.45),2.);
 let line=step(.935,fract(u.y*4.));
 let depth=step(.97,fract(u.x*3.))*.4+step(.77,room)*line*.6;
 let lit=(panel*.42+mask*(glass*.55+lamp*energy*(.2+.88*glow)*(1.-depth)))*(1.-rib*.71);
 let beam=p-origin;
 let strength=amount*exp(-dot(beam*vec3f(.003,.003,.0036),beam*vec3f(.003,.003,.0036)));
 let ripples=pow(.5+.5*sin(p.y*.12+p.z*.049+p.x*.054+t*.81+sin(p.x*.12-p.z*.15+t*.7)*1.5),3.);
 let scan=vec3f(.012,.34,1.)*(.07+.49*ripples)*strength;
 let facing=dot(n,normalize(-beam))*.5+.52;
 return mix(lit,vec3f(.015,.033,.048)*(.4+style),abs(n.y))*(1.-.38*amount)+scan*(.34+mask*cell)*facing;
 }`,[hash])(P,N,C,whaleCenter,sweep,clock)
 return m
}
export function vaporMat(){
 const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})
 const f=wgslFn(`fn veil(q:vec2f,p:vec3f,t:f32)->f32{
 let a=cloudField(q*vec2f(5.,3.)+vec2f(t*.025,p.z*.031));
 return smoothstep(.28,.8,a)*pow(max(0.,1.-length(q*2.-1.)),1.6);
 }`,[cloud])(uv(),P,clock)
 m.colorNode=vec3(.045,.148,.22).add(vec3(.08,.11,.39).mul(sweep));m.opacityNode=f.mul(.39);return m
}
export function reflective(wall,small){
 const m=new T.MeshStandardNodeMaterial({roughness:.34,metalness:.22})
 const ref=reflector({resolutionScale:small?.32:.57,bounces:false})
 const wet=wgslFn(`fn wetFilm(p:vec2f,t:f32,vertical:f32)->vec4f{
 let rough=cityHash(floor(p*330.));
 let pool=smoothstep(.32,.62,vapor(p*.58)+.22*vapor(p*3.));
 let q=p*vec2f(4.,4.-vertical*2.);
 let tile=floor(q);let seed=cityHash(tile);
 let v=fract(q)-.5+(seed-.5)*.27;
 let phase=fract(t*1.29+seed*8.);
 let ripple=sin((length(v)-phase*.36)*68.)*exp(-abs(length(v)-phase*.36)*29.)*(1.-phase);
 let streak=vapor(p*vec2f(32.,.7)-vec2f(0.,t*.18));
 let delta=v*mix(ripple,smoothstep(.6,.99,streak)*.34,vertical);
 return vec4f(delta*.037+(rough-.5)*mix(.006,.0007,pool),pool,rough);
 }`,[noise])(wall?P.zy:P.xz,clock,uniform(wall?1:0)).toVar()
 ref.uvNode=ref.uvNode.add(wet.xy)
 if(wall){
 const room=wgslFn(`fn inside(p:vec3f,c:vec3f)->vec3f{
 let q=(p.zy-vec2f(131.,80.))/4.;let id=floor(q);
 let dir=(p.zy-c.zy)/max(.1,p.x-c.x);
 let u=fract(q);let s=cityHash(id);let lum=step(.3,s);
 let tone=mix(vec3f(.43,.77,1.),vec3f(1.,.56,.29),step(.68,s));
 let ray=(step(vec2f(0.),dir)-u)/(dir+.00001);
 let z=min(min(ray.x,ray.y),1.45);let back=u+dir*z;
 let ceiling=step(.999,back.y);let light=ceiling*step(.9,fract(z*3.))*step(.16,back.x)*step(back.x,.85);
 let blind=step(.41,s)*step(.52,u.y)*step(.66,fract(u.y*33.));
 let mid=u+dir*.43;let desk=step(.43,z)*step(.1,mid.x)*step(mid.x,.93)*step(mid.y,.32);
 let screen=step(.43,z)*step(.28,mid.x)*step(mid.x,.62)*step(.29,mid.y)*step(mid.y,.53);
 let glow=(.013+.12*back.y+light*2.+.04*ceiling)*(.23+lum)*(.38+s);
 return tone*glow*(1.-max(blind,max(screen,desk))*.9);
 }`,[hash])(P,C)
 const fres=C.sub(P).normalize().x.abs().oneMinus().pow(3).mul(.54).add(.26)
 m.emissiveNode=mix(room,ref.rgb.mul(1.42),fres)
 m.colorNode=vec3(.012,.026,.035)
 }else{
 const joint=P.xz.div(2).fract().sub(.5).abs().max(.0)
 const seam=joint.x.max(joint.y).smoothstep(.492,.5).oneMinus()
 m.colorNode=vec3(.095,.124,.152).mul(wet.w.mul(.7).add(.48)).mul(seam)
 m.roughnessNode=wet.z.mul(-.58).add(.73)
 m.emissiveNode=ref.rgb.mul(wet.z.mul(.71).add(.13)).mul(seam)
 }
 return [m,ref.target]
}
