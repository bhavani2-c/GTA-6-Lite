import {PI,cos,sin,shadow,solid,quad,canvas,unlit} from './core.js'
import {building,venues,seat,stations,wrap} from './layout.js'
import {wall,polished,wood,matte,metal,paving,windows,light} from './surfaces.js'

const cream=0xffedcd,oak=0xba7345,ink=0x212930,brass=0xd79b42,sky=0x5cbfc6
const glow=unlit(0xffd9a6,2.1)
const shopGlass=solid({color:0x94c8d2,metalness:.63,roughness:.13,opacity:.29,transparent:true,depthWrite:false})
const art=solid({map:canvas(512,300,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#629393');grad.addColorStop(1,'#ffdc9e')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  c.fillStyle='#ef7b55';c.beginPath();c.arc(319,133,88,0,7);c.fill()
  for(let j=0;j<7;j++){
    c.fillStyle=['#b67856','#915744','#435d53','#2c5047','#083f44','#10333d','#091c29'][j]
    c.beginPath();c.moveTo(0,h)
    for(let i=0;i<=w;i++)c.lineTo(i,166+18*j+cos(i*.017+j)*24+sin(i*.024-j*.71)*14)
    c.lineTo(w,h);c.fill()
  }
})})
export function venue(b,x,z,sign){
  const Z=b.parent.userData.offset+z
  const venue=venues.find(p=>p.x===x&&Math.abs(wrap(p.z-Z))<.05)
  if(!venue)return false
  const {type,color,subtitle,name}=venue
  const home=type==='home',gym=type==='gym',shop=type==='shop'||type==='bait'
  const box=(m,c,u,y,v,w,h,d,...rot)=>b.box(m,c,x+u,y,z+v,w,h,d,...rot)
  const block=(m,c,u,y,v,w,h,d,top=Infinity)=>{
    box(m,c,u,y,v,w,h,d)
    building(x+u,Z+v,w,d,top)
  }
  const text=(label,u,y,v,w,h,bg='#193e44',fg='#fff4cd')=>sign(b,label,x+u,y,z+v,w,h,-PI/2,bg,fg,true)
  const interact=(u,v,label,kind=type)=>stations.push({x:x+u,z:Z+v,type:kind,label})
  const seatAt=(u,v,h=.45)=>seat(x+u,Z+v,-PI/2,h)
  // Solid upper storeys above a through doorway. Exterior glass is transparent.
  block(wall,cream,18.59,2.25,0,12.82,4.29,24.84)
  for(const side of [-1,1]){
    block(wall,cream,6.1,2.21,side*10.17,12.2,4.19,4.49)
    building(x+.16,Z+side*4.65,.26,6.67,4.26)
    box(shopGlass,0xffffff,-.009,2.02,side*4.615,.032,3.46,6.43)
    box(wall,cream,.06,.337,side*4.65,.39,.41,6.65)
    for(let j=0;j<=5;j++)box(metal,ink,-.057,2.036,side*(1.32+1.308*j),.118,3.73,.067)
    box(metal,ink,-.051,3.16,side*4.65,.14,.073,6.63)
    box(wood,oak,6.13,.35,side*7.9,12,.39,.088)
    for(const i of [1,2,3,4,5,6,7,8,9])box(wood,color,12.116,1.99,side*(1.73+i*.22),.139,3.68,.121)
  }
  box(paving,home?0xbb8559:gym?0x545458:0xebd5b5,6.07,.144,0,12.22,.012,15.92)
  for(let j=-9;j<=9;j++)box(matte,0x726751,6.08,.151,.84*j,12.09,.002,.009)
  for(let j=1;j<=14;j++)box(matte,0x726751,.84*j,.151,0,.008,.002,15.8)
  box(wall,cream,6.09,4.193,0,12.29,.23,15.99)
  const floors=home?1:type==='hotel'?5:3
  box(wall,home?0xf7cf96:0xf4dfcb,12.48,4.23+1.61*floors,0,24.97,3.22*floors,24.85)
  for(let j=0;j<floors;j++){
    for(let i=-5;i<=5;i++){
      box(windows,0x43505b,-.021,5.84+3.22*j,i*2.16,.14,1.967,1.78)
      box(metal,cream,-.111,5.84+3.22*j,i*2.16,.078,2.09,.069)
      box(metal,cream,-.121,5.39+3.22*j,i*2.16,.092,.075,1.88)
    }
    box(wall,color,-.238,7.29+j*3.22,0,.75,.25,24.9)
    box(wall,cream,-.143,7.08+j*3.22,0,.46,.16,24.9)
  }
  box(wall,color,-.46,4.18,0,1.57,.94,24.94)
  box(metal,brass,-1.23,3.75,0,.109,.085,24.56)
  text(name.toUpperCase(),-1.256,4.22,0,7.14,.771,'#163944')
  text('OPEN',-.15,2.137,1.96,.872,.341,'#b94532')
  text(subtitle,12.035,2.784,0,4.322,.769)
  for(let side of [-1,1]){
    box(metal,color,-.143,1.974,1.27*side,.186,3.72,.11)
    box(glow,cream,-.248,2.269,1.27*side,.03,2.634,.052)
    for(let i=-5;i<=5;i++)box(wood,oak,.39,.157,i*.134,1.26,.013,.122)
  }
  for(let j=0;j<3;j++)for(let i=-1;i<=1;i++){
    const u=2.37+3.71*j,v=i*5
    b.cyl(metal,brass,x+u,3.88,z+v,.037,.42,.037)
    b.cyl(metal,ink,x+u,3.654,z+v,.61,.177,.61)
    b.cyl(glow,cream,x+u,3.548,z+v,.504,.056,.504)
    shadow(b,x+u,.151,z+v,1.71,1.03)
  }
  const chair=(u,v)=>{
    block(wood,oak,u,.575,v,.63,.092,.66,.97)
    box(wood,oak,u+.28,.805,v,.081,.54,.67)
    box(matte,cream,u,.631,v,.62,.052,.62)
    for(let s of [-1,1])for(let k of [-1,1])box(metal,ink,u+s*.22,.344,v+k*.24,.058,.39,.058)
    seatAt(u-.061,v,.491);shadow(b,x+u,.151,z+v,1.15,1.3)
  }
  for(let s of [-1,1]){
    const u=1.59,v=s*6.92
    b.cyl(matte,color,x+u,.48,z+v,.69,.648,.69)
    for(let j=0;j<13;j++)b.ball(matte,j%2?0x3b7946:0x22563b,x+u+.22*sin(j*3),1.08+.236*sin(j*2),z+v+.22*cos(j*3),.24,.99,.178,j*.14,j,.59)
  }
  if(shop||type==='police'||type==='hotel'){
    block(wood,oak,8.073,.641,0,1.18,.978,5.7,1.23)
    box(matte,cream,8.07,1.164,0,1.31,.084,5.86)
    for(let i=-19;i<=19;i++)box(wood,color,7.464,.632,.143*i,.061,.856,.071)
    box(metal,ink,8,1.316,-.82,.351,.28,.429)
    box(metal,ink,8,1.612,-.82,.068,.443,.672,0,0,-.13)
    box(light,sky,7.953,1.637,-.82,.024,.326,.564,0,0,-.13)
    text(shop?'CHECKOUT':type==='police'?'INFORMATION':'RECEPTION',7.412,.752,0,2.16,.426)
    interact(6.66,0,({shop:'Buy mango juice · $3',bait:'Buy bait · $2',hotel:'Check in & rest · $8',police:'Report to the desk'})[type])
  }
  if(shop){
    for(let side of [-1,1])for(let i=0;i<2;i++){
      const u=4.06+i*5.63,v=side*4.81
      block(metal,ink,u,.91,v,1.06,1.5,3.94,1.98)
      for(let j=0;j<4;j++){
        const y=.418+j*.43
        box(metal,cream,u,y,v,1.56,.066,4.04)
        for(let k=0;k<14;k++){
          const tint=[0xe14c32,0x4e96aa,0xfbbd42,0x9c2733,0x77a844][(Math.floor(k/3)+i+j)%5]
          const Z=v-1.832+k*.277
          if(j%2){
            b.cyl(matte,tint,x+u-.655,y+.205,z+Z,.184,.327,.184)
            b.cyl(matte,cream,x+u-.655,y+.389,z+Z,.094,.046,.094)
          }else box(matte,tint,u-.651,y+.198,Z,.221,.317,.217)
          box(matte,cream,u-.771,y+.218,Z,.012,.091,.145)
        }
      }
      text(type==='bait'?(i?'TACKLE':'BAIT'):(i?'COLD DRINKS':'PANTRY'),u-.782,2.18,v,3.11,.436)
      shadow(b,x+u,.152,z+v,2.62,5.61)
    }
  }else if(gym){
    for(let s of [-1,1])for(let k=0;k<3;k++){
      const x0=2.12+k*3.71,z0=s*4.91
      block(metal,ink,x0,.437,z0,1.94,.254,.679,.591)
      for(let m of [-1,1]){
        box(polished,0xa3abb0,x0+.59,.854,z0+m*.58,.096,1.41,.095)
        box(metal,ink,x0+.59,.23,z0+m*.58,1.21,.11,.21)
        for(let j=0;j<3;j++)b.cyl(matte,j===2?color:0x171922,x+x0+.59,1.465,z+z0+m*(.74+j*.09),.522-.052*j,.076,.522-.052*j,PI/2)
      }
      b.cyl(polished,cream,x+x0+.59,1.465,z+z0,.052,2.3,.052,PI/2)
      shadow(b,x+x0,.15,z+z0,2.82,2.81)
    }
    for(let i=0;i<3;i++)box(matte,color,4.32+i*2.35,.166,0,1.84,.024,1.11)
    interact(4.32,0,'Train · squats')
  }else{
    for(let s of [-1,1]){
      chair(3.8,s*3.11);chair(3.8,s*4.17)
      box(matte,color,3.33,.166,s*3.62,4,.027,3.44)
      b.add(quad,art,0xffffff,x+12.024,2.245,z+5.57*s,3.24,1.85,1,0,-PI/2)
      block(wood,oak,2.57,.396,s*3.56,.69,.481,1.471,.66)
      b.cyl(matte,cream,x+2.57,.741,z+s*3.62,.139,.21,.139)
    }
    if(home){
      block(wood,oak,9.87,.399,3.69,3.6,.499,5.46,.66)
      box(matte,cream,9.84,.722,3.69,3.59,.26,5.45)
      box(matte,color,9.81,.874,3.47,3.63,.117,3.31)
      for(let s of [-1,1])b.ball(matte,cream,x+9.84+s*.79,.989,z+5.72,1.396,.374,.83)
      for(let j=-1;j<=1;j++){
        const v=-3.7+j*1.216
        block(wood,oak,10.73,1.401,v,1.08,2.5,1.2)
        for(let s of [-1,1]){
          box(wood,0x975338,10.16,1.423,v+s*.298,.069,2.34,.568)
          box(polished,brass,10.083,1.424,v+s*.101,.084,.281,.041)
        }
      }
      text('WARDROBE',10.087,2.97,-3.7,2.52,.441)
      interact(9.1,-3.7,'Change shirt')
      interact(6.99,3.53,'Rest at home','rest')
    }
  }
  return true
}
