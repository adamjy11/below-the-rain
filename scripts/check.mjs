import {pose} from '../src/path.js'
import {blocks} from '../src/layout.js'
let nearest=1e3
for(let i=0;i<=2000;i++){
 const [x,y,z]=pose(i/2000)
 for(const [a,b,c,w,h,d] of [...blocks,[39,80,179,54,160,96],[0,68,52,220,5,14],[36,36,-114,42,4,46]]){
  const dist=Math.max(Math.abs(a-x)-w/2,Math.abs(b-y)-h/2,Math.abs(c-z)-d/2)
  nearest=Math.min(dist,nearest)
  if(dist<.5)throw Error([i,x,y,z,a,b,c])
 }
}
console.log('轨道 2001 点通过，最小净距',nearest)
