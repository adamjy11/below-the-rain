import {Quaternion,Euler,MathUtils as M} from 'three/webgpu'
// progress, XYZ, bearing, elevation, roll, horizontal field
export const keys=[
[0,-55,247,535,3,-7,0,65],
[.08,-49,239,490,4,-9,-.6,66],
[.18,-32,209,402,9,-14,-1,69],
[.28,-10,166,317,-2,-21,2,76],
[.34,-1,127,262,3,-19,1,72],
[.38,3,109,226,14,-11,0,64],
[.43,5,100,202,30,-5,-1,54],
[.49,6.8,96,184,39,-3,0,53],
[.55,5,90,155,16,-10,2,64],
[.60,-3,76,114,-6,-14,3,78],
[.65,-7,56,59,9,-6,-4,82],
[.70,12,51,2,23,-3,-3,80],
[.76,32,49,-64,9,-5,1,68],
[.82,36,65,-94,7,4,0,71],
[.855,36,89,-108,10,15,-2,75],
[.88,36,125,-118,13,21,-3,82],
[.90,36,151,-128,5,22,-1,81],
[.915,34,163,-139,1,32,1,86],
[.935,32,171,-151,-6,51,4,92],
[.95,26,178,-163,-21,49,4,89],
[.97,16,189,-175,-24,35,2,83],
[.985,11,199,-181,-15,20,0,78],
[1,9,204,-183,-5,10,0,73]]
export function pose(p){
 let i=keys.findIndex(k=>k[0]>=p);i=Math.max(1,i)
 const a=keys[i-1],b=keys[i],c=keys[i-2]||a,d=keys[i+1]||b,h=b[0]-a[0],t=(p-a[0])/h
 return a.slice(1).map((v,n)=>{
  const j=n+1,w=b[j],l=(w-c[j])*h/(b[0]-c[0]),r=((b[0]===.76?[.82,36,42,-93,5,-12,0,61][j]:d[j])-v)*h/(d[0]-a[0])
  return M.lerp(v,w,t*t*(3-2*t))+t*(1-t)*((1-t)*l-t*r)
 })
}
export function position(camera,p,u,v){
 const [x,y,z,b,e,r,f]=pose(p),rad=Math.PI/180,s=1-.62*M.smoothstep(p,.32,.42)*(1-M.smoothstep(p,.53,.60))
 camera.position.set(x,y,z)
 camera.quaternion.copy(new Quaternion().setFromEuler(new Euler((e+v*s)*rad,(-b-u*s)*rad,r*rad,'YXZ')))
 const narrow=1-M.smoothstep(camera.aspect,.45,1.1)
 const width=Math.min(1.86,Math.max(.86,camera.aspect))-.19*narrow*M.smoothstep(p,.785,.885)
 camera.fov=2*Math.atan(Math.tan(f*rad*.5)/width)/rad
 camera.updateProjectionMatrix()
}
