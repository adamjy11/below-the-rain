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
[.82,36,42,-93,5,-12,0,61],
[.87,36,39,-106,7,-13,0,58],
[.91,36,38.65,-111,9,-7,0,58],
[.96,36,39.12,-115,10,12,0,76],
[1,36,39.55,-116,10,18,0,83]]
export function pose(p){
 let i=keys.findIndex(k=>k[0]>=p);i=Math.max(1,i)
 const a=keys[i-1],b=keys[i],c=keys[i-2]||a,d=keys[i+1]||b,h=b[0]-a[0],t=(p-a[0])/h
 return a.slice(1).map((v,n)=>{
  const j=n+1,w=b[j],l=(w-c[j])*h/(b[0]-c[0]),r=(d[j]-v)*h/(d[0]-a[0])
  return M.lerp(v,w,t*t*(3-2*t))+t*(1-t)*((1-t)*l-t*r)
 })
}
export function position(camera,p,u,v){
 const [x,y,z,b,e,r,f]=pose(p),rad=Math.PI/180,s=1-.62*M.smoothstep(p,.32,.42)*(1-M.smoothstep(p,.53,.60))
 camera.position.set(x,y,z)
 camera.quaternion.copy(new Quaternion().setFromEuler(new Euler((e+v*s)*rad,(-b-u*s)*rad,r*rad,'YXZ')))
 camera.fov=2*Math.atan(Math.tan(f*rad*.5)/Math.min(1.86,Math.max(.86,camera.aspect)))/rad
 camera.updateProjectionMatrix()
}
