import * as T from 'three'
import {loop,wrap} from './layout.js'
import {Batch,group,rand,pick,unlit,mesh,patch,rgb} from './core.js'

// A distant, low-contrast silhouette beyond the last physical block. Each tower
// has its own setbacks, roof plant and balcony profile.
export function horizon(scene){
  const root=group(scene)
  const paint=unlit(0xffffff,1,{fog:false})
  const b=new Batch(root)
  for(let dir of [-1,1]){
    // At cockpit height the pilot sees past the ground tiles. Continue the
    // beach underneath the distant skyline and fade it into the sea haze.
    const coast=patch(1,20,(u,v)=>[-245+u*(277+v*4),-.42,dir*(162+1120*v)])
    const colors=[]
    for(let j=0;j<=20;j++){
      const tint=rgb(0xf8be98).lerp(rgb(0xffd9b8),j/20)
      for(let i=0;i<2;i++)colors.push(...tint.toArray())
    }
    coast.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    mesh(root,coast,unlit(0xffffff,1,{vertexColors:true,fog:false,side:T.DoubleSide}),0,0,0,false,false)
    for(let [x,width,h,depth] of [[-16,16,25,256],[-26,15,34,270],[-39,25,28,236],[-58,14,43,234],[-74,22,60,258],[4,7,11,294],[14,9,18,269],[22,13,13,269],[16,11,20,334]]){
      let y=h*rand(.83,1.28),z=dir*depth
      const base=pick([0xe4b097,0xe8bea9,0xe1ada1,0xeac0a2])
      const glass=pick([0xd19d86,0xcb9e95,0xcf9787,0xd29884])
      b.box(paint,base,x,y*.5,z,width,y,13)
      b.box(paint,0xe5ae95,x-1.2,y+1.71,z,width*.59,3.42,7.8)
      b.box(paint,glass,x+2.64,y+.94,z-1.4,2,1.88,1.63)
      for(let j=3;j<=y-1;j+=2.61){
        b.box(paint,glass,x,j,z-dir*6.66,width-.86,1.73,.58)
        b.box(paint,0xf2c8ad,x,j-.85,z-dir*7,width+.84,.32,1.71)
      }
      for(let j=1;j<=width-1;j+=2.19)b.box(paint,base,x+j-width/2,y*.5,z-dir*6.97,.5,y,.37)
    }
  }
  b.flush()
  // The opposite shore shares the street period. Moving between piers shifts
  // the near towers against the towers behind them, including across the seam.
  const shore=group(scene),sky=new Batch(shore)
  for(let layer=0;layer<2;layer++){
    const facades=layer?[0xc49ea0,0xcda8a6,0xceaca6,0xbfa2a3]:[0xddb0a9,0xd3a9a2,0xe7bbaa]
    const panes=layer?[0xad8f97,0xb29094,0xb49a9d]:[0xc79997,0xbf9998]
    for(let z=-296;z<311;z+=rand(24,43)){
      const x=(layer?-733:-834)+rand(-36,46),w=rand(17,36)
      const cluster=.44+.56*Math.pow(.5+.5*Math.cos((z+55)*.022),3)
      const h=rand(38,layer?120:151)*cluster
      const face=pick(facades),windows=pick(panes)
      sky.box(paint,face,x-12,h*.5-2,z,24,h+4,w)
      sky.box(paint,windows,x-9,h+1.68,z,13,3.36,w*.53)
      sky.box(paint,face,x-11,h+2,z+3,10,4,w*.24)
      if(h>62)sky.box(paint,windows,x-14,h+7,z,.58,14,.58)
      sky.box(paint,0xe3b3a6,x+.11,h*.5,z+w*.45,.42,h,w*.12)
      for(let y=3;y<h-1;y+=3.82){
        sky.box(paint,windows,x+.2,y,z,.41,2.5,w-.43)
        if(layer&&rand()<.68)sky.box(paint,0xffd49b,x+.56,y,z+rand(-.37,.37)*w,.5,1.98,rand(1,3.05))
      }
      for(let k=-2;k<=2;k++)sky.box(paint,face,x+.36,h/2,z+k*w*.162,.5,h,.82)
      sky.box(paint,windows,x+6,1,z,32,6,48)
    }
  }
  sky.flush()
  const coast=[shore,shore.clone(),shore.clone(),shore.clone(),shore.clone()]
  for(let strip of coast)if(strip!==shore)scene.add(strip)
  return z=>{
    root.position.z=z
    const first=z-wrap(z)
    for(let k=0;k<coast.length;k++)coast[k].position.z=first+(k-2)*loop
  }
}
