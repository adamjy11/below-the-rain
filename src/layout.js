let seed=71248
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export const blocks=[]
for(let i=-18;i<=18;i++)for(let j=-21;j<=9;j++){
 let x=i*63+rand()*14-7,z=j*60+rand()*12-6,w=20+rand()*28,d=20+rand()*26
 if(z>-700&&Math.abs(x-70)<110&&z<-340)continue
 if(z>-345&&Math.abs(x)<99)continue
 let h=22+rand()**2*165
 if(z<-135&&Math.abs(x-60)<95)h*=.29
 if(z>150&&x>0)h*=.85
 blocks.push([x,h/2,z,w,h,d])
}
for(let [x,z,w,h,d] of [[-94,353,68,244,82],[122,358,54,229,49],[-54,238,44,162,52],[-68,166,38,125,48],[-47,102,37,129,52],[56,90,41,156,46],[-51,28,44,140,50],[70,11,42,128,53],[-33,-45,42,106,60],[90,-80,36,122,56],[-41,-150,44,150,46],[126,-199,44,177,59],[-73,-268,57,212,44]])blocks.push([x,h/2,z,w,h,d])
