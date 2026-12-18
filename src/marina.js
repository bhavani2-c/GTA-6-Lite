import {seat} from './layout.js'
import * as T from 'three'
import {canvas,patch,solid,unlit,quad,group,rand,shadow,blocker,PI,sin,cos} from './core.js'
import {boatModel,lifeRing} from './boats.js'
import {wood,matte,polished,metal,light} from './surfaces.js'

const milk=0xfff2db,navy=0x18364c,brass=0xc7995c,steel=0xcdd1c9,oak=0x925c34,rope=0xd8bc93
const bollard=new T.CylinderGeometry(.5,.5,1,20)
const winding=new T.TorusGeometry(.153,.019,6,24)
const cable=patch(15,8,(u,v)=>[u,.165*(u*2-1)**2-.165+.029*cos(PI*2*v),-.029*sin(PI*2*v)])
// Split long planks across the walking direction. Grain and knots run
// the length of each individual board, including along exposed edges.
let seed=803
const noise=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const timber=solid({roughness:.68,map:canvas(192,1536,(c,w,h)=>{
  c.fillStyle='#f5e2cf';c.fillRect(0,0,w,h)
  for(let i=0;i<1030;i++){
    const x=noise()*w,y=noise()*h
    c.strokeStyle=noise()<.6?'#54250219':'#fff4d430'
    c.lineWidth=.3+noise()*1.8;c.beginPath();c.moveTo(x,y)
    c.bezierCurveTo(x+noise()*7,y+119,x-4,y+181,x+noise()*4,y+59+noise()*511);c.stroke()
  }
  for(let i=0;i<4;i++){
    const x=noise()*w,y=noise()*h
    for(let j=1;j<9;j++){
      c.strokeStyle='#612f0c32';c.beginPath();c.ellipse(x,y,j*1.8,j*j*1.2,.028,0,2*PI);c.stroke()
    }
  }
})})
const wash=unlit(0xffffff,1,{transparent:true,depthWrite:false,map:canvas(256,512,(c,w,h)=>{
  // Broken bands of colour around the waterline, fading out at the bow.
  for(let y=0;y<h;y++){
    const v=y/h,span=110*(1-Math.pow(Math.abs(2*v-1),4))*(.87+.13*noise())
    const x=w/2+12*(noise()-.5),g=c.createLinearGradient(x-span,0,x+span,0)
    g.addColorStop(0,'#074b5500');g.addColorStop(.18,'#074b55af');g.addColorStop(.5,'#082535e0')
    g.addColorStop(.82,'#074b55af');g.addColorStop(1,'#074b5500')
    c.fillStyle=g;c.fillRect(0,y,w,1)
  }
})})
wash.userData.layer=-2

function cleat(b,x,y,z){
  b.box(metal,navy,x,y+.018,z,.358,.037,.148)
  for(const s of [-1,1]){
    b.cyl(polished,steel,x+s*.072,y+.071,z,.058,.097,.063)
    b.rod(polished,steel,[x,y+.111,z],[x+s*.239,y+.143,z],.058)
  }
}
function power(b,x,y,z){
  b.box(matte,milk,x,y+.475,z,.384,.95,.33)
  for(const dy of [.066,.822,.962])b.box(metal,navy,x,y+dy,z,.431,.098,.394)
  b.box(light,0xffcc87,x,y+.9,z,.409,.096,.364)
  for(let j=0;j<2;j++){
    b.add(bollard,metal,navy,x,y+.476+.196*j,z+.179,.158,.07,.158,PI/2)
    b.add(bollard,matte,j?0xb73319:0x1f6099,x,y+.476+.196*j,z+.221,.118,.045,.118,PI/2)
  }
}
const mooringLine=patch(14,6,(u,v)=>[-.014*cos(v*2*PI),-.247*4*u*(1-u)+.014*sin(v*2*PI),u])
function tie(b,p,q){
  // Rotate the line about its own start and keep both endpoints on a cleat.
  const a=new T.Vector3(...p),d=new T.Vector3(...q).sub(a)
  const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),d.clone().normalize())
  b.add(mooringLine,matte,0x634937,...p,1,1,d.length(),rotation)
}
export function moorings(b,pier,i){
  const boats=[]
  function berth(type,x,z,angle,scale,hero=false){
    const pivot=group(b.parent,x,-.633,z)
    pivot.rotation.y=angle;pivot.scale.setScalar(scale)
    const far=boatModel(type,true).clone(),near=boatModel(type).clone()
    pivot.add(far,near)
    boats.push({pivot,near,far,phase:z*.21+x*.38})
    b.add(quad,wash,0xffffff,x,-.567,z+.493,7.67*scale,16.13*scale,1,-PI/2,angle)
    if(hero){
      for(const s of [-1,1]){
        const end=x+scale*(s*1.364*cos(angle)+4.475*sin(angle))
        const side=z+scale*(4.475*cos(angle)-s*1.364*sin(angle))
        cleat(b,end+s*.93,.148,pier-2.472)
        tie(b,[end,.72,side],[end+s*.93,.265,pier-2.472])
      }
    }
  }
  // Consume the usual district seed even when a finger dock occupies a slip.
  for(let k=0;k<7;k++){
    const z=-43+14*k
    if(Math.abs(z-pier)<7.2)continue
    const s=rand(.91,1.29)
    if(pier!==90&&Math.abs(z-pier)<19)continue
    berth((i*7+k)%4,-251.1-(k%2)*10.42,z,.29*sin(k+i)+.12,s*.789)
    if(k%2===0)berth((i*3+k+1)%4,-264.08,z,-.38,.821)
  }
  if(pier!==90){
    berth(i===0?0:1,-252.06,pier-11.47,.091,1.025,true)
    berth(i===0?1:0,-262.949,pier-11.03,.594,1.014,true)
    berth(2,-251.137,pier+12.71,2.794,1.02)
    berth(3,-264.35,pier+12.537,3.35,.83)
    const x=-258.75
    b.box(metal,navy,x,-.391,pier-9.98,1.263,.534,14.55)
    for(let j=0;j<68;j++)b.box(wood,j%3?0xbb8559:0xd29b67,x,-.078,pier-2.858-.213*j,1.337,.116,.206)
    for(const s of [-1,1]){
      b.box(metal,milk,x+s*.681,-.215,pier-9.98,.044,.131,14.57)
      for(let j=0;j<4;j++){
        const z=pier-4.09-j*4.18
        b.cyl(wood,oak,x+s*.696,-.249,z,.216,1.864,.216)
        b.cyl(metal,milk,x+s*.696,.703,z,.239,.215,.239)
        cleat(b,x+s*.468,-.02,z+.353)
      }
    }
    power(b,x,-.027,pier-5.744);power(b,x,-.027,pier-15.98)
  }
  b.parent.userData.tide=(x,dz,t)=>{
    for(const {pivot,near,far,phase} of boats){
      const d=Math.hypot(x-pivot.position.x,dz+pivot.position.z)
      near.visible=d<41;far.visible=!near.visible
      pivot.position.y=-.633+.029*sin(1.32*t+phase)
      pivot.rotation.order='YXZ'
      pivot.rotation.x=.007*cos(1.22*t+phase*2)
      pivot.rotation.z=.014*sin(1.04*t+phase)
    }
  }
}
const slip=[1,2].map(number=>solid({map:canvas(256,188,(c,w,h)=>{
  c.fillStyle='#14283e';c.fillRect(0,0,w,h)
  c.strokeStyle='#ffc872';c.lineWidth=6;c.strokeRect(7,7,w-14,h-14)
  c.fillStyle='#ffdfab';c.textAlign='center';c.font='bold 32px Arial';c.fillText('P I E R',128,54)
  c.font='bold 99px Georgia';c.fillText('0'+number,128,148)
})}))
function bench(b,x,z){
  for(let k=0;k<5;k++){
    b.box(wood,0xb6713f,x,.623,z-.24+k*.12,1.887,.062,.11)
    b.box(wood,0xbd7949,x,.734+k*.102,z-.267-k*.021,1.887,.087,.042,.19)
  }
  for(const s of [-1,1]){
    const X=x+s*.793
    for(const d of [-.209,.209])b.box(metal,navy,X,.372,z+d,.074,.467,.087)
    b.box(metal,navy,X,.537,z,.084,.137,.61)
    b.box(metal,navy,X,.834,z-.311,.074,.748,.063,.19)
    b.box(metal,navy,X,.859,z,.077,.064,.531)
    b.box(metal,navy,X,.714,z+.202,.057,.294,.044)
  }
  for(const dx of [-.64,0,.64])blocker(b,x+dx,z,.319,1.08)
  for(const dx of [-.325,.325])seat(x+dx,z+.058+b.parent.userData.offset,0,.505)
  shadow(b,x,.15,z,2.82,1.47)
}
function crate(b,x,y,z){
  for(const s of [-1,1]){
    for(const d of [-1,1])b.box(wood,0x765537,x+s*.376,y+.228,z+d*.273,.062,.449,.06)
    for(let j=0;j<4;j++){
      b.box(wood,0xb48451,x+s*.393,y+.052+j*.113,z,.039,.093,.549)
      b.box(wood,0xd6a46b,x,y+.052+j*.113,z+s*.293,.755,.093,.039)
    }
  }
  b.box(matte,0x493420,x,y+.223,z,.737,.423,.522)
  for(let j=0;j<6;j++)b.box(wood,0xb08356,x-.328+.13*j,y+.458,z,.119,.037,.59)
  b.box(matte,navy,x,y+.252,z+.321,.376,.159,.017)
  b.box(metal,brass,x,y+.252,z+.338,.16,.062,.024)
}
export function boardwalk(b,z,i){
  b.box(wood,0x563f2b,-256.8,-.081,z,24.51,.332,5.475)
  const shades=[0xcfa074,0xc0946b,0xb78c6b,0xd3a379,0xc79977,0xbf9169]
  for(let k=0;k<102;k++){
    const x=-244.665-.24*k
    b.box(timber,shades[Math.floor(noise()*6)],x,.116,z,.232,.064,5.48,0,k%2*PI)
    b.box(matte,0x633820,x+.116,.144,z,.009,.005,5.47)
    for(const dz of [-2.281,0,2.281])for(const s of [-1,1])
      b.cyl(metal,0x735544,x+s*.069,.148,z+dz,.024,.005,.024)
  }
  for(const s of [-1,1]){
    const Z=z+s*2.577,start=-268.679,step=2.91
    b.box(wood,oak,-256.8,-.057,z+s*2.742,24.552,.354,.095)
    b.box(metal,navy,-256.8,-.114,z+s*2.799,24.552,.123,.034)
    for(let j=0;j<=8;j++){
      const x=start+j*step,lamp=(j%3===1&&s<0)||j===0||j===8
      b.add(bollard,timber,0x8f6244,x,.067,Z,.276,2.297,.276)
      for(const y of [.207,.938,1.189]){
        b.add(bollard,metal,navy,x,y,Z,.293,.099,.293)
        b.add(bollard,polished,brass,x,y+.042,Z,.298,.021,.298)
        b.cyl(polished,steel,x,y,Z-.146*s,.036,.023,.036,PI/2)
      }
      for(let n=0;n<4;n++)b.add(winding,matte,rope,x,.726+.04*n,Z,1,1,1,PI/2)
      b.add(bollard,polished,brass,x,1.256,Z,.309,.05,.309)
      if(lamp){
        b.add(bollard,light,0xffdd99,x,1.427,Z,.212,.292,.212)
        for(let d of [-1,1])for(let e of [-1,1])b.cyl(metal,navy,x+d*.083,1.427,Z+e*.083,.021,.33,.021)
        b.add(bollard,metal,navy,x,1.601,Z,.319,.071,.319)
        b.ball(polished,brass,x,1.639,Z,.26,.131,.26)
      }
      if(j===8)continue
      for(const h of [.463,.683,1.054]){
        const d=h>1?1:.45
        b.add(cable,matte,h>1?rope:navy,x,h,Z,step,d,d)
      }
      if(s<0&&[0,3,6].includes(j)){
        b.box(metal,navy,x+.49,.836,Z,.114,.74,.066)
        lifeRing(b,x+.49,.872,Z+.122,1.017)
        b.add(quad,slip[i===0?0:1],0xffffff,x,.553,Z+.156,.238,.186,1)
      }
    }
  }
  bench(b,-265.11,z-1.99);bench(b,-251.106,z-1.99)
  for(const x of [-262.196,-254.529,-247.05]){
    power(b,x,.148,z-2.231);blocker(b,x,z-2.231,.229,1.13)
    shadow(b,x,.149,z-2.231,1.09,1.013)
  }
  for(const x of [-260.515,-248.444,-266.923]){
    crate(b,x,.148,z-2.026);blocker(b,x,z-2.026,.431,1.116)
    if(x> -250)crate(b,x+.058,.626,z-2.03)
    else for(let k=0;k<6;k++)b.add(winding,matte,rope,x,.655+k*.033,z-2.026,1.333,1.333,1.13,PI/2)
    shadow(b,x,.149,z-2.026,1.69,1.36)
  }
}
