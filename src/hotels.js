import {seat} from './layout.js'
import {boutique} from './glazing.js'
import * as T from 'three'
import {PI,TAU,cos,sin,rgb,mesh,rand,pick,canvas,quad,patch,solid,shadow,unlit,blocker} from './core.js'
import {wall,windows,metal,matte,polished,wood,light} from './surfaces.js'
import {palm,shrub} from './gardens.js'

const milk=0xffefd6, aqua=0x61bfbc, brass=0xc69d61
const hotels=[
  ['COLONY',0xffabaf,0x57bdc0,0xff4a95],
  ['THE CARLYLE',0xff936d,0xfad5a2,0xff5a53],
  ['AVALON',0xffda79,0x6cb9a6,0x45ffda],
  ['B E A C O N',0xc8b2df,0xf994ac,0xff6895],
  ['SUNRAY',0x91dad3,0xffd8b4,0xffbb59],
  ['PALM COURT',0xffb198,0xfff2b4,0xfd8063],
  ['SAGAMORE',0xffdeab,0x9ae3ce,0xff8070],
  ['WAVES',0x8bc8d6,0xe7dfc5,0x6bf5ff],
  ['PARK CENTRAL',0xf8a7c2,0xa25559,0xffb751],
  ['THE TIDES',0xfcd6b3,0xb4ddd8,0xff9b55],
  ['LESLIE',0xf9cd61,0xfffcdb,0x6beedf],
  ['MARLIN',0xc8aaca,0x744f7c,0xff71ab],
  ['LOLA',0xffac87,0x9ccacf,0xff8057],
  ['SURF CLUB',0xb5ecdd,0xeb8f8d,0xff4476],
  ['SHELL',0xf1c19e,0x378b91,0x8ffbce],
  ['CARDOZO',0xf4e3cc,0x229998,0xff6353],
  ['OCEANA',0x93c6c9,0x456b95,0xff9876],
  ['SOL',0xffb098,0xabcad7,0xff396c]
]
const cache=new Map()
function letters(name,color,vertical){
  const key=name+vertical
  if(cache.has(key))return cache.get(key)
  const tex=canvas(vertical?256:1536,vertical?1536:256,(c,w,h)=>{
    const hue='#'+color.toString(16).padStart(6,'0')
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
    c.font='bold 169px "Arial Narrow", "Helvetica Neue", Arial, sans-serif'
    function glyph(s,x,y,w){
      c.save();c.translate(x,y+6);c.scale(w/c.measureText(s).width,1.23)
      c.shadowColor=hue;c.shadowBlur=26
      c.lineWidth=18;c.strokeStyle='#361b35';c.strokeText(s,0,0)
      c.fillStyle='#3b1931';c.fillText(s,0,0)
      c.shadowBlur=6;c.strokeStyle=hue;c.lineWidth=6.1;c.strokeText(s,0,0)
      c.shadowBlur=0;c.lineWidth=1.8;c.strokeStyle='#ffebe4';c.strokeText(s,0,0);c.restore()
    }
    const step=(vertical?h-64:w-128)/name.length
    ;[...name].forEach((l,i)=>{if(l===' ')return;glyph(l,vertical?w*.5:64+(i+.5)*step,vertical?32+step*(i+.5):h*.5,(vertical?123:step*.77)*(l==='I'?.33:1))})
  })
  const material=unlit(0xffffff,2.18,{map:tex,transparent:true,depthWrite:false})
  cache.set(key,material);return material
}
// Ten canvas gores, alternating colours, with a valance.
function canopy(b,x,z,r,col){
  const top=2.47
  b.cyl(metal,0x655544,x,1.48,z,.046,2.68,.046)
  b.cyl(metal,0x594538,x,.2,z,.46,.104,.46)
  for(let j=0;j<10;j++){
    b.add(gore,awning,j%2?0xfff2d7:col,x,top,z,r,r,r,0,j*PI/5)
    b.rod(metal,0x6c5139,[x,top+.37*r,z],[x+sin(j*PI/5)*r,top-.013,z+cos(j*PI/5)*r],.018)
  }
  b.ball(metal,brass,x,top+.46*r,z,.13,.17,.13)
}
const awning=solid({side:T.DoubleSide,roughness:.84})
const gore=patch(4,5,(u,v)=>{
  const a=u*PI/5,t=Math.min(1,v/.8),r=t*(1-.039*sin(u*PI))
  return [r*sin(a),.44*(1.-t)+.039*sin(PI*t)-(v===1?.082+.034*sin(PI*u):0),r*cos(a)]
})
function table(b,z,col,chair){
  const x=-9.16
  blocker(b,x,z,.57);blocker(b,x,z-.82,.31,1.15);blocker(b,x,z+.82,.31,1.15)
  shadow(b,x,.14,z,2.5,3.7)
  canopy(b,x,z,1.41,col)
  b.cyl(wood,0xb17546,x,.896,z,1.09,.065,1.09)
  b.cyl(metal,0x403739,x,.53,z,.098,.68,.098)
  for(let side of [-1,1]){
    const cz=z+side*.82
    seat(x,cz+b.parent.userData.offset,side<0?0:PI,.487)
    b.box(wood,chair,x,.589,cz,.47,.074,.45)
    b.box(wood,chair,x,.964,cz+.217*side,.476,.31,.043,-side*-.083)
    for(let k of [-1,1])for(let l of [-1,1]){
      const h=l===side?.99:.45
      b.box(metal,0x4e3628,x+k*.204,.14+h*.5,cz+l*.201,.035,h,.035)
    }
    b.cyl(matte,milk,x+.14*side,.99,z+.28*side,.105,.13,.105)
    b.cyl(matte,milk,x-.12*side,.948,z+.27*side,.21,.022,.21)
  }
}
function blade(b,x,z,name,trim,neon,h){
  const y=4.12+h*.5
  b.box(wall,trim,x,y,z,1.45,h,1.85)
  b.box(wall,trim,x,y+h*.5+.05,z,1.32,.12,1.68)
  b.box(light,0x47aaff,x+.74,y,z+.923,.051,h-.31,.047)
  for(let side of [1,-1])b.add(quad,letters(name,neon,true),0xffffff,x,y+.18,z+side*.936,1.53,h-.87,1,0,side>0?0:PI)
  b.add(quad,letters(name,neon,true),0xffffff,x+.74,y+.18,z,1.81,h-.87,1,0,PI/2)
  for(let k=0;k<11;k++){
    b.box(metal,trim,x-.62,y+h*.5-1.12-.144*k,z+1.69,.23,.064,1.65)
    if(k<5)b.box(metal,trim,x-.62,4.32+.13*k,z+1.69,.23,.064,1.65)
  }
}
function hotel(b,id,z,w,detail){
  const [name,color,trim,neon]=hotels[id],floorH=3.42
  const floors=[2,2,2,4,2,3,3,4,2,3,2,3][id%12]
  const height=4.75+floors*floorH+(id===0?1.56:.93)
  const x=-11.92-(id===1?.67:0),edge=z+w/2
  b.box(wall,color,x-8.54,height*.5,z,17.08,height,w)
  b.box(wall,trim,x-8.54,height+.07,z,17.23,.17,w+.1)
  b.box(wall,color,x-8.2,height+.81,z+w*.16,6,1.62,6)
  b.box(wall,trim,x-8.2,height+1.67,z+w*.16,6.2,.13,6.12)
  b.box(metal,0x655354,x-1.47,height+1.76,z,.059,3.6,.059)
  for(let i=-1;i<=1;i++)b.box(metal,0xd1c3aa,x-.29,height+.42+.21*i,z,.048,.038,w-.5)
  for(let i=-5;i<=5;i++)b.box(metal,milk,x-.29,height+.34,z+i*w*.092,.04,.68,.04)
  if(id===1||id%3===0&&id!==0){
    for(let j=-1;j<=1;j++){
      b.box(wall,color,x+.097,height*.5+.8,z+j*2.25,.48,height+1.45,1.49)
      for(let k=-2;k<=2;k++)b.box(wall,trim,x+.37,height-.77,z+j*2.25+k*.196,.11,4.38,.069)
    }
  } else if(id%3===2){
    for(let k=-3;k<=3;k++)b.box(wall,trim,x+.04,height-.51,z+k*3.05,.12,.97,.31)
  }
  for(let f=0;f<floors;f++){
    let y=5.96+floorH*f
    if(id!==1||f===0){
      for(let [yy,t] of [[y+1.24,.136],[y-1.113,.115]]){
        b.box(wall,trim,x+.155,yy,z,.74,t,w+.24)
        b.box(wall,trim,x-1.94,yy,edge,4.23,t,.77)
      }
    }
    const n=8,step=(w-.84)/n
    for(let i=0;i<n;i++){
      let cz=edge-.42-step*(i+.5)
      const ww=step*(id%3===1?.66:.858),frame=pick([milk,0xe2d7b9,0xfaf2dc])
      const glass=pick([0x56443c,0x514948,0x6d5352,0x272f37,0x303c3f,0x987457])
      b.box(matte,0x604444,x+.018,y,cz,.048,2.17,ww+.15)
      b.box(windows,glass,x+.061,y,cz,.036,2.03,ww)
      if(detail){
        for(let k=-2;k<=2;k++)b.box(metal,frame,x+.117,y,cz+k*ww*.25,.095,2.085,k%2?.033:.067)
        for(let k of [-1,0,1])b.box(metal,frame,x+.122,y+k*1.008,cz,.09,.052,ww+.033)
      }
    }
    for(let i=0;i<5;i++){
      let xx=x-1.53-i*3.11
      b.box(windows,0x6b5152,xx,y,edge+.028,2.05,2.08,.065)
      for(let k=-1;k<=1;k++){
        b.box(metal,milk,xx+k*1.036,y,edge+.098,.06,2.1,.065)
        if(detail)b.box(metal,milk,xx,y+.99*k,edge+.096,2.1,.052,.08)
      }
    }
  }
  // Covered shopfronts with deep glazing, brass doors and striped canvas shades.
  b.box(wall,trim,x+.47,3.56,z,1.5,.26,w+.11)
  b.box(matte,0x674441,x+.4,3.38,z,1.34,.104,w+.1)
  for(let i=0;i<7;i++){
    const l=w/7,cz=edge-(i+.5)*l
    b.add(quad,boutique,i%2?0xa49b81:0x85867d,x+.078,1.79,cz,l-.18,3.19,1,0,PI/2)
    b.box(metal,brass,x+.118,.34,cz,.081,.11,l-.21)
    for(let j=-1;j<=1;j++)b.box(metal,brass,x+.136,1.78,cz+j*(l-.22)/2,.128,3.22,.055)
    b.box(metal,brass,x+.136,2.89,cz,.12,.06,l-.18)
    b.box(wall,color,x+.27,1.78,cz+l*.5,.61,3.26,.28)
    b.box(metal,brass,x+.55,2.37,cz+l*.5,.14,.52,.21)
    b.box(light,0xffad50,x+.64,2.39,cz+l*.5,.16,.37,.162)
    if(i===3){
      for(let k of [-1,1])b.box(polished,brass,x+.237,1.51,cz+k*.125,.049,.64,.061)
      b.box(stair,0xe8c6a5,x+.56,.24,cz,1.18,.2,l)
    }else{
      b.box(awning,id%3===2?0x4caaa5:0xf7dfba,x+.98,3.039,cz,1.87,.086,l-.05,0,0,-.21)
      b.box(awning,milk,x+1.89,2.791,cz,.061,.165,l-.066)
    }
  }
  if(id===0||id===4||id===7||id===10||id===12||id===16)blade(b,x+.84,z,name,trim,neon,height-3.76)
  if(id===0){
    b.box(wall,color,x+.94,4.02,z,1.68,1.11,8.97)
    b.box(light,0xff6393,x+.23,height-.39,z,.069,.041,w-.43)
  }
  b.add(quad,letters(name,neon,false),0xffffff,x+(id===0?1.798:1.284),4.07,z,Math.min(10.8,name.length*1.13),1.32,1,0,PI/2)
  const col=[0xe5a980,0xd56454,0xf4b731,0x3ba3a5][id%4]
  if(detail){
    for(let p of [-2,-1,1,2])table(b,z+p*3.72,col,p%2?0xbf7a4f:0x8f5730)
    for(let k of [-1,1]){
      const cz=z+k*10.29
      b.box(wall,milk,-9.32,.52,cz,2.35,.76,1.26)
      shrub(b,-9.17,cz,1.21,.72,true);shrub(b,-10.1,cz,.97,.68)
      for(let i=0;i<7;i++){
        const zz=z+k*(3.18+i*.9)
        b.box(wall,trim,-10.63,.65,zz,.181,.99,.17)
        b.box(wall,trim,-10.63,1.16,zz,.205,.153,.92)
        b.box(wall,trim,-10.63,.74,zz+.37*k,.135,.96,.114,.97*k)
        b.box(wall,trim,-10.63,.74,zz+.37*k,.135,.96,.114,-.97*k)
      }
    }
    for(let p of [-7.8,id===0?13.73:8.38]){
      const x=-6.99,cz=z+p
      b.box(matte,0x584239,x,.148,cz,1.17,.016,1.59)
      palm(b,x,cz,rand(7.28,11.25),.15)
    }
  }
}
const stair=solid({roughness:.83})
export function architecture(b,i,detail){
  for(let j=0;j<3;j++)hotel(b,i*3+j,29.47-j*24.85,24.38,detail)
}
