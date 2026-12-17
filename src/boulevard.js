import {shoreline} from './shore.js'
import * as T from 'three'
import {Batch,canvas,mesh,rgb,patch,V,solid,unlit,quad,group,PI,TAU,sin,cos,rand,pick,clamp,shadow,wrap,loop,block,blocker} from './core.js'
import {wall,road,paint,paving,stone,grass,wood,metal,matte,polished,windows,light} from './surfaces.js'
import {palm,shrub,duneGrass} from './gardens.js'
import {architecture} from './hotels.js'
import {rows,streetZ,building,seat} from './layout.js'
import {districts} from './city.js'

const dapple=canvas(1024,1024,(c,w,h)=>{
  for(let i=0;i<280;i++){
    const x=rand(0,w),y=rand(0,h),s=rand(1,19)
    c.fillStyle='rgba(24,12,10,'+rand(.1,.48)+')'
    c.beginPath();c.ellipse(x,y,s*.6,s,rand(0,PI),0,TAU);c.fill()
  }
  function crack(x,y,a,n,weight){
    c.strokeStyle='rgba(19,10,12,.74)';c.lineWidth=weight
    c.beginPath();c.moveTo(x,y)
    for(let k=0;k<n;k++){
      a+=rand(-.34,.34)
      x+=sin(a)*rand(2,9)+rand(-3,3);y+=cos(a)*rand(2,9)
      c.lineTo(x,y)
    }
    c.stroke()
    if(n>12){crack(x,y,a+.49,n*.65,weight*.62);crack(x,y,a-.51,n*.47,weight*.63)}
  }
  for(let i=0;i<8;i++)crack(rand(20,1004),rand(0,1024),rand(0,TAU),rand(14,54),rand(.8,2.16))
})
const distress=solid({map:dapple,transparent:true,opacity:.63,depthWrite:false})
const sewer=canvas(512,512,(c,w,h)=>{
  c.translate(256,256)
  for(let i=0;i<13;i++){
    c.fillStyle=i%2?'#252021':'#71655a';c.beginPath();c.arc(0,0,255-4*i,0,TAU);c.fill()
  }
  for(let i=-190;i<=190;i+=18)for(let j=-190;j<=190;j+=18){
    if(i*i+j*j<37000){c.fillStyle='#3a3128';c.fillRect(i,j,11,11);c.fillStyle='#aa9278';c.fillRect(i,j,11,2)}
  }
  c.fillStyle='#403536';c.fillRect(-150,-25,300,50);c.fillStyle='#bfad94';c.font='bold 29px Arial';c.textAlign='center';c.fillText('MIAMI BEACH',0,11)
})
const cover=solid({map:sewer,alphaTest:.4,metalness:.36,roughness:.7})
function lamp(b,x,z){
  blocker(b,x,z,.186)
  const cream=0xffecd4
  shadow(b,x,.143,z,1.31,1.31)
  b.cyl(metal,cream,x,.23,z,.435,.19,.435)
  b.cyl(metal,cream,x,.54,z,.235,.61,.235)
  b.cyl(metal,cream,x,2.51,z,.137,3.86,.137)
  for(let y of [.88,4.33,4.48])b.cyl(metal,0x7d6556,x,y,z,.197,.056,.197)
  b.cyl(metal,cream,x,4.53,z,.345,.163,.345)
  b.cyl(light,0xffcd85,x,4.8,z,.393,.419,.393)
  b.cyl(metal,cream,x,5.03,z,.84,.053,.84)
  b.ball(metal,cream,x,5.071,z,.769,.157,.769)
  b.ball(metal,0xc09364,x,5.19,z,.105,.176,.105)
}
export function bench(b,z){
  const x=11.77
  if(Math.abs(wrap(z+b.parent.userData.offset+11.83))>1)seat(x-.038,z+b.parent.userData.offset,-PI/2,.476)
  for(let k of [-.812,-.41,0,.41,.812])blocker(b,x,z+k,.29,1.15)
  shadow(b,x,.14,z,1.7,3.06)
  for(let s of [-1,1]){
    for(let k of [-1,1])b.rod(metal,0x33423c,[x+k*.23,.14,z+s*.819],[x+k*.145,.56,z+s*.819],.064)
    b.box(metal,0x37433c,x,.54,z+s*.82,.62,.086,.084)
    b.box(metal,0x25372c,x+.254,.8,z+s*.82,.063,.67,.074,0,0,-.2)
    b.box(metal,0x3c4236,x,.81,z+s*.963,.56,.038,.054)
    b.box(metal,0x3c4236,x-.19,.7,z+s*.963,.051,.21,.053)
  }
  for(let j=-2;j<=2;j++){
    b.box(wood,0xb16e3d,x+j*.103,.605,z,.091,.041,2.09)
    if(j!==-2)b.box(wood,0xad6738,x+.231+.019*j,.902+.096*j,z,.049,.081,2.09,0,0,-.2)
  }
}
function basket(b,z){
  const x=11.43
  blocker(b,x,z,.32,1.16)
  b.cyl(metal,0x162c29,x,.614,z,.48,.921,.48)
  b.cyl(metal,0x25453b,x,1.069,z,.615,.107,.615)
  b.cyl(matte,0x16221e,x,1.127,z,.456,.025,.456)
  for(let j=0;j<17;j++){
    const a=j*TAU/17
    b.box(metal,0x35513f,x+.252*sin(a),.58,z+.252*cos(a),.037,.823,.05,0,a)
  }
  shadow(b,x,.14,z,.96,.96)
}
function strand(b,i,detail){
  b.box(grass,0x95a047,14.6,.048,10,7.03,.178,block)
  b.box(paving,0xf0b7a1,19.23,.052,10,2.4,.175,block)
  const access=i%2===0
  function seawall(start,end){
    b.box(stone,0xeacda6,20.43,.254,(start+end)/2,.42,.738,end-start)
    b.box(wall,0xffe7c3,20.43,.64,(start+end)/2,.485,.082,end-start)
  }
  const entrances=access?(i===0?[8,48]:[8]):i===5?[-7]:[]
  let from=-42
  for(const at of entrances){
    seawall(from,at-2.62);from=at+2.62
    b.box(wood,0xc99059,20.65,.077,at,.88,.132,5.25)
    b.box(wood,0xc99059,22.08,-.122,at,2.54,.14,5.25,0,0,-.161)
    for(let k=0;k<16;k++)b.box(wood,0x674832,20.96+k*.144,.132-.0235*k,at,.009,.014,5.24)
    for(let s of [-1,1]){
      b.cyl(wood,0x8a643f,22.97,.26,at+s*2.51,.18,.97,.18)
      b.cyl(wood,0x8a643f,20.52,.56,at+s*2.51,.18,.96,.18)
      b.rod(wood,0xc59965,[20.52,.96,at+s*2.51],[22.97,.68,at+s*2.51],.079)
    }
  }
  seawall(from,62)
  const clear=(z,r)=>entrances.every(a=>Math.abs(z-a)>r)
  shoreline(b,i)
  for(let j=0;j<9;j++){
    const z=j*12-37.27
    if(!clear(z,3.2))continue
    b.box(stone,0xffe1ba,20.42,.441,z,.47,.922,.52)
    b.box(wall,0xf5d4ab,20.42,.928,z,.57,.074,.61)
  }
  for(let j=0;j<5;j++){
    const z=34.2-17*j
    lamp(b,10.72,z)
    if(j%2===1)basket(b,z+1.18)
    if(j%2===0)bench(b,z-4.03)
  }
  // Leave the first gap in the canopy facing the Atlantic.
  for(let j=0;j<7;j++){
    let z=39-j*12+rand(-1.3,1.3)
    if(i===0)z=[38,30,19,5,-8,-21,-34][j]
    let x=rand(12.8,14.53)
    if(!i&&j===2)x=12.88
    palm(b,x,z,i===0&&j===2?11.03:rand(8.25,13.55),.14,j%3===0)
    if((j%3===1||j===6)&&!(i===0&&j===1)){
      palm(b,17.51,z-3.2,rand(7.3,10.2))
      if(detail)shrub(b,16.4,z-2.79,.84)
    }
  }
  for(let j=0;j<18;j++){
    const z=rand(-41,41)
    const w=rand(2.03,5.8),h=rand(.55,1.52),d=rand(3.2,6.8)
    if(clear(z,6.4))b.ball(grass,0xffdb9a,21.56,-.32,z,w*.61,h,d)
    if(detail&&j%4===1&&clear(z,4))shrub(b,21.47,z,.59,.11)
  }
  if(detail){
    for(let j=0;j<443;j++){
      const x=rand(11.56,18.02)
      duneGrass(b,x,rand(-42,42),rand(.066,.36),.128)
    }
    for(let j=0;j<95;j++){
      const x=rand(20.83,22.15),z=rand(-42,62)
      if(clear(z,3.12))duneGrass(b,x,z,rand(.42,1.07),-.247)
    }
    lamp(b,10.72,51)
    palm(b,13.57,52,10.4)
    palm(b,17.43,44,8.97)
  }
}
export function boulevard(scene){
  const sections=[]
  for(let i=0;i<rows;i++){
    const root=group(scene), b=new Batch(root)
    root.userData.offset=streetZ(i)-62
    strand(b,i,true);architecture(b,i,true)
    for(let j=0;j<3;j++)building(-20.91,root.userData.offset+29.47-j*24.85,18.82,24.5)
    b.flush();sections.push(root)
  }
  const city=districts(scene,{distress,cover,lamp})
  function update(z,x=0){
    sections.forEach(o=>{
      o.position.z=z+wrap(o.userData.offset-z)
      o.visible=x> -165&&Math.abs(o.position.z+10-z)<241
    })
    city(x,z)
  }
  update(0)
  return update
}
