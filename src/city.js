import * as T from 'three'
import {time,Batch,canvas,mesh,patch,solid,unlit,group,quad,shadow,blocker,rand,pick,PI,TAU,cos,sin} from './core.js'
import {wall,matte,polished,windows,light,metal,paving,grass,wood,stone,road,paint} from './surfaces.js'
import {venue} from './venues.js'
import {auditorium} from './auditorium.js'
import {boutique} from './glazing.js'
import {shrub,palm} from './gardens.js'
import {signalAt,aves,rows,block,wrap,streetZ,building,names,crosses} from './layout.js'

const brass=0xdcae69,milk=0xfff0dc,bronze=0xb18352,ink=0x263338,foam=0xe8f3ec,white=0xfff4d6
const glass=solid({color:0x98bcd5,roughness:.13,metalness:.69,envMapIntensity:1.45})
const warm=solid({emissive:0xffac61,emissiveIntensity:.51,roughness:.32,metalness:.21})
const neon=unlit(0xffffff,2.28),shine=unlit(0xfff1cb,3.46)
const mats=new Map()
function sign(b,text,x,y,z,w,h,angle=0,bg='#146459',color='#fff8e0',lit=false){
  const key=text+bg+color
  if(!mats.has(key)){
    const map=canvas(768,160,(c,w,h)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h)
      c.strokeStyle=color;c.lineWidth=3;c.strokeRect(7,7,w-14,h-14)
      c.fillStyle=color;c.font='bold 103px "Helvetica Neue",Arial,sans-serif'
      c.textAlign='center';c.textBaseline='middle'
      if(lit){c.shadowBlur=18;c.shadowColor=color}
      c.fillText(text,w/2,85,w-66)
    })
    mats.set(key,lit?unlit(0xffffff,1.58,{map}):solid({map,roughness:.48}))
  }
  b.add(quad,mats.get(key),0xffffff,x,y,z,w,h,1,0,angle)
}
function mass(b,x,z,w,d,h,color,y=.14){
  b.box(wall,color,x,y+h/2,z,w,h,d)
  building(x,b.parent.userData.offset+z,w,d)
}
const bulbs=Array.from({length:rows},()=>[0,1].map(()=>[0,1,2].map(()=>unlit(0x301717))))
const active=[0xff250d,0xffb12d,0x24ff99]
function cycleLights(t){
  bulbs.forEach((set,i)=>set.forEach((bank,axis)=>{
    const lit=signalAt(t,i+1,axis===1)
    if(bank.lit===lit)return
    bank.lit=lit
    bank.forEach((m,k)=>m.color.setHex(active[k]).multiplyScalar(k===lit?2.91:.027))
  }))
}
function intersection(b,x,j,i){
  const z=-52,side=j===3?-1:1
  const xx=x+side*7.14
  b.cyl(metal,0x47504c,xx,2.97,z+7.73,.176,5.74,.176)
  b.cyl(metal,0x47504c,xx,.52,z+7.73,.32,.89,.32)
  b.box(metal,0x38434b,x+side*2.63,5.74,z+7.73,9.13,.145,.176)
  b.rod(metal,0x495056,[xx,4.56,z+7.73],[x+side*4.83,5.74,z+7.73],.08)
  blocker(b,xx,z+7.73,.17)
  for(let s of [-1,1]){
    const sx=x+s*1.65
    b.box(matte,0x413839,sx,5.59,z+7.73,1.27,.517,.417)
    for(let k=-1;k<=1;k++){
      b.cyl(matte,0x251d20,sx+k*.383,5.59,z+7.73,.336,.47,.336,PI/2)
      b.cyl(bulbs[i][0][k+1],0xffffff,sx+k*.383,5.59,z+7.73,.258,.49,.258,PI/2)
    }
    sign(b,names[j].replace('Avenue','Ave').replace('Drive','Dr'),xx,4.59,z+7.73+s*.119,2.26,.469,s>0?0:PI)
    sign(b,crosses[(i+1)%rows],xx+.12*s,4.04,z+7.73,2.04,.466,s*PI/2)
  }
  {
    const sx=x+(j===0?-7.42:7.42)
    b.cyl(metal,0x444544,sx,1.88,z+8.42,.128,3.61,.128)
    b.box(matte,0x443531,sx,3.32,z+8.42,.48,1.32,.534)
    for(let k=-1;k<=1;k++)b.cyl(bulbs[i][1][1-k],0xffffff,sx,3.32+k*.406,z+8.42,.293,.51,.293,0,0,PI/2)
    blocker(b,sx,z+8.42,.12)
  }
}
function network(b,i,kit){
  // One uninterrupted asphalt surface per row. Sidewalk islands define the junctions.
  b.box(road,0x736e6c,-115,-.136,0,242,.272,104)
  b.box(paving,0xe4a494,8.6,.048,0,5.2,.184,104)
  b.box(paving,0xe5c1a4,-240.45,.048,0,8.9,.184,104)
  for(const [j,x] of aves.entries()){
    for(let k=-4;k<=4;k++)b.add(quad,kit.distress,0xffffff,x,.003,k*11.52,11.99,11.46,1,-PI/2,k*PI)
    for(let k=-5;k<=5;k++){
      if(j===2){
        for(let dir of [-1,1])b.box(paint,0xffbc48,x+dir*.106,.007,k*7.16,.078,.01,7.15)
      }else b.box(paint,0xf6b246,x,.008,k*7.33,.134,.011,3.51)
    }
    for(let s of [-1,1]){
      const end=(j===0&&s>0)||(j===3&&s<0)
      const len=end?104:92
      b.box(road,0x98877b,x+s*5.77,.006,0,.439,.008,len)
      b.box(paint,white,x+s*4.23,.009,0,.104,.011,81)
      b.box(wall,j===0?0xd8ae8c:0xd6c3ac,x+s*6.102,.06,0,.22,.18,len)
      b.box(paint,0xf4b953,x+s*5.99,.069,0,.045,.115,len)
      for(let k=-6;k<=6;k++)b.box(paint,white,x+k*.891,.017,s*43.89,.5,.01,2.98)
      b.box(paint,white,x-s*2.191,.013,s*41.73,4.28,.012,.25)
      for(let k=-4;k<=4;k++){
        b.box(paint,white,x+s*4.73,.009,k*8.73,.97,.012,.074)
        if((k+j)%3===0){
          b.box(matte,0x343031,x+s*5.67,.022,k*8.73,.467,.023,.918)
          for(let l=-3;l<=3;l++)b.box(metal,0x8a7964,x+s*5.67,.044,k*8.73+l*.12,.472,.03,.054)
        }
      }
      for(let k=0;k<len/2;k++)b.box(matte,0x685e53,x+s*6.107,.145,-len/2+2*k,.22,.012,.017)
    }
    intersection(b,x,j,i)
    for(const k of [-26,5,30])b.add(quad,kit.cover,0xffffff,x+rand(-3.5,3.5),.018,k,.82,.82,1,-PI/2)
    if(j===3)continue
    const width=x-aves[j+1]-12,c=x-6-width/2
    b.box(paving,j===0?0xd9a190:j===1?0xdec6ad:0xdfba9e,c,.05,0,width,.18,92)
    for(const s of [-1,1]){
      b.box(wall,0xe4cab3,c,.062,s*45.937,width,.169,.194)
      b.box(paint,0xffbb48,c,.079,s*46.03,width,.11,.044)
      b.box(paint,white,c,.008,s*47.81,width-10,.012,.102)
      for(let k=-6;k<=6;k++)b.box(paint,white,c+s*(width/2-2.13),.017,-52+.883*k,2.93,.009,.465)
      b.box(paint,white,c+s*(width/2-4.43),.012,-52+s*2.1,.208,.009,4.19)
    }
    for(let k=-3;k<=3;k++)b.box(paint,0xffbe42,c+k*7.44,.009,-52,3.73,.012,.137)
    for(let k=-2;k<=2;k++)b.add(quad,kit.distress,0xffffff,c+k*12,.004,-52,11.79,11.78,1,-PI/2,PI/2)
    b.add(quad,kit.cover,0xffffff,c-9,.019,-53,.834,.834,1,-PI/2)
  }
}

const pastel=[0xf3d4a7,0xf3ae95,0x97ccc6,0xf3b5b7,0xbebcd8,0xf1d8c6,0xe9e0bb]
const accents=[0x207477,0x984c36,0x2b6777,0xab4c51,0x555586,0x816434,0x507f74]
const stores=['C A F É   S O L','BEACH CLUB','BAKERY','LUNA BAR','PALM HOUSE','SURF SUPPLY','VINYL CLUB','LA PALMA','DINER • 24 H','FLAMINGO','ESPRESSO','DIVE SHOP']
const night='#202c38'
const fascia=new Map()
function wordmark(b,name,x,y,z,width,height,angle,index,vertical=false){
  const key=name+vertical
  const colors=['#9ee9de','#ffb69d','#fff2c1','#edafcf','#b3f7fa']
  if(!fascia.has(key)){
    const tex=canvas(vertical?256:1280,vertical?1536:256,(c,w,h)=>{
      c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
      const elegant=(index%4===0||index%4===3)&&!vertical
      c.font=(elegant?'italic bold 182px Georgia':'bold 148px "Helvetica Neue", Arial')
      const color=colors[index%5]
      const draw=(text,x,y)=>{
        c.shadowColor='#231924';c.shadowBlur=7;c.lineWidth=24
        c.strokeStyle='#1c2531';c.strokeText(text,x,y+8,w*.946)
        c.shadowBlur=22;c.shadowColor=color;c.strokeStyle=color;c.lineWidth=7
        c.strokeText(text,x,y,w*.946)
        c.fillStyle=elegant?color:'#332637';c.fillText(text,x,y,w*.946)
      }
      if(vertical){
        const letters=name.replace(/\s/g,'')
        for(let i=0;i<letters.length;i++)draw(letters[i],w/2,(i+.5)*h/letters.length)
      }else draw(name,w/2,h/2+7)
    })
    fascia.set(key,unlit(0xffffff,2.1,{map:tex,alphaTest:.22}))
  }
  b.add(quad,fascia.get(key),0xffffff,x,y,z,width,height,1,0,angle)
}
const balconies=new Map()
function slab(w,d){
  // A slim projecting eyebrow with a rounded outer return.
  const key=w+'_'+d
  if(!balconies.has(key)){
    const a=new T.Shape(),r=Math.min(d*.77,w*.24)
    a.moveTo(-w/2,0);a.lineTo(w/2,0);a.lineTo(w/2,-d+r)
    a.quadraticCurveTo(w/2,-d,w/2-r,-d);a.lineTo(-w/2+r,-d)
    a.quadraticCurveTo(-w/2,-d,-w/2,-d+r);a.closePath()
    const geom=new T.ExtrudeGeometry(a,{depth:.134,bevelEnabled:false,curveSegments:6})
    balconies.set(key,geom.rotateX(-PI/2))
  }
  return balconies.get(key)
}
function hotelRow(b,x,z,w,d,floors,index,view=1){
  const skin=pastel[index%7],trim=accents[index%7],kind=index%5
  const tower=floors>=7||kind===0,terrace=kind===1||kind===4
  const h=4.39+floors*3.095,facade=x+view*w*.5,az=view*PI/2
  const frame=tower?0x8c897b:0xfcebd0
  mass(b,x,z,w,d,h,skin)
  b.box(wall,milk,x,h+.23,z,w+.56,.29,d+.63)
  b.box(wall,trim,x,h+.47,z,w+.27,.19,d+.39)
  b.box(wall,skin,x,h+1.19,z-d*.12,w*.52,2.01,d*.42)
  for(let k=-1;k<=1;k++){
    b.box(metal,0xa7a5a0,x+3*k,h+2.69,z,2.35,.98,2.61)
    b.cyl(matte,ink,x+3*k,h+3.19,z,1.68,.148,1.68)
  }
  b.cyl(metal,0x95939a,x+w*.31,h+2,z+4,.077,4,.077)
  const outer=Math.abs(z)>21
  const faces=[az,az+PI]
  if(outer)faces.push(z>0?0:PI)
  if(d<22)faces.push(z>0?PI:0)
  for(const angle of faces){
    const nx=Math.round(sin(angle)),nz=Math.round(cos(angle)),span=nx?d:w
    const fx=x+nx*w/2,fz=z+nz*d/2
    const front=angle===az,flank=nz!==0,rear=!flank&&!front
    const bx=(m,c,t,y,r,width,height,depth,rx=0)=>b.box(m,c,fx+nz*t+nx*r,y,fz-nx*t+nz*r,width,height,depth,rx,angle)
    const plane=(m,c,t,y,r,width,height)=>b.add(quad,m,c,fx+nz*t+nx*r,y,fz-nx*t+nz*r,width,height,1,0,angle)
    const brow=(c,t,y,width,depth)=>b.add(slab(width,depth),wall,c,fx+nz*t,y,fz-nx*t,1,1,1,0,angle)
    const n=tower?7:kind===2?5:6,step=(span-1.09)/n
    const aw=kind===2?.61:tower?.932:.78
    for(let k=0;k<floors;k++){
      const y=5.941+3.095*k
      const balcony=tower&&front
      for(let j=0;j<n;j++){
        const t=step*(j-(n-1)/2)
        const ww=aw*step,hh=balcony?2.46:kind===3?1.86:2.084
        const tint=[0x446571,0x4e4a4b,0x62605b,0x364654,0x745d55,0x424745][(j*7+k*13+index)%6]
        bx(matte,0x343338,t,y,.036,ww+.17,hh+.194,.081)
        plane(windows,tint,t,y,.083,ww,hh)
        bx(metal,frame,t,y,.128,.056,hh+.07,.094)
        bx(metal,frame,t,y+(tower?.586:.318),.125,ww,.053,.084)
        if(!rear){
          for(let a of [-1,1])bx(metal,frame,t+ww*.5*a,y,.126,.074,hh+.082,.127)
          bx(wall,milk,t,y-hh*.5-.051,.14,ww+.42,.115,.448)
          if(!balcony&&kind===2)bx(wall,trim,t,y+hh*.5+.13,.21,ww+.44,.171,.754)
          if(!balcony&&terrace&&((j+k)%3!==1)){
            brow(milk,t,y-1.176,ww+.33,.784)
            for(let l=0;l<3;l++)bx(metal,frame,t,y-.957+.295*l,.678,ww+.104,.043,.038)
            for(let s of [-1,1])bx(metal,trim,t+s*ww*.475,y-.703,.681,.057,.831,.056)
            bx(metal,trim,t,y-.719,.681,.044,.823,.05)
          }
        }
      }
      if(balcony){
        brow(milk,0,y-1.382,span+.319,1.66)
        bx(glass,0x9bacac,0,y-.846,1.469,span-1.57,.776,.053)
        bx(polished,milk,0,y-.422,1.474,span-1.5,.063,.075)
        for(let j=-4;j<=4;j++)bx(metal,0xbac2c4,j*(span-1.54)/8,y-.825,1.483,.05,.862,.066)
      }else if(!rear&&(kind===3||kind===0)){
        brow(trim,0,y+1.14,span+.225,.737)
        bx(matte,frame,0,y-1.117,.179,span-.121,.076,.404)
      }
    }
    // Fluted piers, roof crowns and recessed panels distinguish adjacent blocks.
    if(!rear&&kind===2){
      for(let j=-2;j<=2;j++){
        let y=h+.92-.22*Math.abs(j)
        bx(wall,trim,j*.456,y-.946,.37,.417,3.277,.714)
        bx(metal,brass,j*.456,y-.876,.741,.064,2.93,.046)
      }
    }
    if(!rear&&kind!==0){
      for(let side of [-1,1]){
        const t=side*(span/2-.32)
        bx(wall,kind===2?trim:milk,t,h*.5+2.272,.156,.68,h-3.732,.428)
        for(let k=-1;k<=1;k++)bx(wall,kind===2?milk:trim,t+.147*k,h*.5+2.362,.393,.051,h-4.176,.079)
      }
    }
    if(!rear)for(let k=-1;k<=1;k++)bx(metal,frame,0,h+.792+k*.226,-.166,span-.58,.043,.052)
    for(let j=-4;j<=4;j++)bx(metal,trim,j*(span-.53)/8,h+.825,-.169,.055,.646,.053)
    const bays=kind===3?7:6,door=Math.floor((bays-1)/2),pitch=(span-.322)/bays
    const edge=front?1.838:flank?1.205:.596
    bx(stone,0xb49075,0,.36,.163,span+.14,.442,.41)
    bx(wall,trim,0,3.854,edge*.493,span+.111,.275,edge)
    bx(metal,bronze,0,3.661,edge*.51,span+.075,.077,edge)
    if(!rear)bx(neon,index%2?0xff9d72:0x5deed5,0,3.832,edge+.012,span+.09,.048,.036)
    for(let j=0;j<bays;j++){
      const t=(j-bays*.5+.5)*pitch,doorway=j===door
      plane(boutique,0xc8b3a0,t,1.938,.146,pitch-.12,3.38)
      bx(metal,bronze,t,2.908,.176,pitch,.087,.11)
      bx(metal,bronze,t,.533,.182,pitch,.087,.15)
      bx(metal,frame,t,1.985,.181,.077,3.429,.152)
      if(doorway){
        bx(metal,ink,t,.334,.387,pitch-.03,.399,.364)
        for(let s of [-1,1]){
          bx(polished,brass,t+s*.151,1.467,.334,.041,.69,.045)
          for(let dy of [-.289,.289])bx(polished,brass,t+s*.151,1.467+dy,.264,.041,.049,.175)
        }
      }
      if(!rear&&!doorway&&(kind===1||kind===3||kind===4)){
        const slope=front?1.539:1.066
        for(let k=-3;k<=3;k++){
          const color=k%2?trim:milk,a=t+pitch*k/7
          bx(matte,color,a,3.188,slope*.5,pitch/7,.083,slope*1.073,.347)
          bx(matte,color,a,3.107-slope*.174,slope,pitch/7,.187,.041)
        }
      }
      if(j===0)bx(wall,skin,t-pitch*.5,1.946,.151,.419,3.726,.59)
      bx(wall,kind===2?milk:skin,t+pitch*.5,1.943,.164,.408,3.72,.574)
      if(rear)continue
      bx(metal,bronze,t+pitch*.5,2.377,.502,.216,.688,.184)
      bx(light,0xffc477,t+pitch*.5,2.38,.602,.171,.514,.121)
      if(j%2)bx(light,0xffcd86,t,3.572,edge*.697,.432,.043,.29)
    }
    if(!rear){
      const id=(index+(flank?4:0))%stores.length,name=stores[id]
      const width=Math.min(10,name.length*.763+.674)
      bx(metal,0x293539,0,4.036,edge+.067,width+.27,1.232,.214)
      for(let s of [-1,1])bx(polished,brass,0,4.034+s*.604,edge+.198,width+.295,.041,.049)
      wordmark(b,name,fx+nx*(edge+.193),4.037,fz+nz*(edge+.193),width,1.222,angle,id)
      for(let side of [-1,1]){
        const t=side*(span/2-1.07)
        if(flank&&t<0)continue
        bx(stone,0xe3c9aa,t,.481,.846,1.172,.703,.911)
        bx(wall,milk,t,.816,.846,1.213,.114,.968)
        const px=fx+nx*.846+nz*t,pz=fz+nz*.846-nx*t
        shrub(b,px,pz,.835,.801,kind%2===1)
        blocker(b,px,pz,.622,.86)
      }
    }
  }
  if(index%3===1){
    const zz=z+d*.5-1.89,fx=facade+view*1.074
    const word=['LIDO','OASIS','CORAL','ROYAL','SOL'][kind]
    b.box(metal,trim,fx,7.865,zz,1.361,6.31,.638)
    for(let j of [-1,1]){
      b.box(metal,bronze,facade+view*.464,7.31+j*2.47,zz,1.089,.154,.17)
      wordmark(b,word,fx,7.819,zz+.336*j,1.27,6.09,j===1?0:PI,index,true)
      b.box(neon,0xffb66e,fx+view*.697,7.853,zz+.203*j,.061,6.311,.043)
    }
  }
  shadow(b,facade,.143,z,5.14,d*1.32)
}
function cinema(b,x,z){
  const face=x-12
  auditorium(b,x,z,sign)
  for(let s of [-1,1]){
    b.box(wall,0xe29292,face-.39,6.62,z+s*10.5,1.53,13.17,4.21)
    for(let j=-1;j<=1;j++)b.box(wall,milk,face-1.194,7.13,z+s*10.5+j*.49,.23,12.57,.26)
    building(face-.395,b.parent.userData.offset+z+s*10.5,1.534,4.219)
  }
  b.box(wall,0xb04156,face-.821,9.38,z,1.732,14.01,3.21)
  for(let k=-5;k<=5;k++)b.box(wall,milk,face-.922,8+k*.26,z,1.34,.105,17.2)
  for(let k=-1;k<=1;k++)b.box(neon,0xfe947d,face-1.701,10.256,z+k*.624,.036,11.043,.071)
  b.box(wall,0xe5c676,face-1.673,4.81,z,4.01,1.89,20.86)
  b.box(wall,0xbd4753,face-1.91,3.86,z,4.65,.37,21.23)
  for(let s of [-1,1]){
    b.box(neon,0xffc788,face-1.94,4.83+s*1.041,z,4.75,.093,21.33)
    sign(b,'MIRAGE',face-1.738,4.81,z+s*10.489,3.79,1.46,s>0?0:PI,'#ac2841','#fff092',true)
  }
  sign(b,'M I R A G E',face-1.942,8.12,z,13.3,2.842,-PI/2,'#a92841','#fff2b1',true)
  sign(b,'TONIGHT   •   MIDNIGHT SURF   •   8 PM',face-3.752,4.82,z,20.31,1.57,-PI/2,'#f9e4b2','#33212c')
  b.cyl(wall,0x953a49,face-.783,1.62,z,3.05,3.05,3.05)
  b.cyl(glass,0x749298,face-.783,2.29,z,3.072,1.493,3.072)
  blocker(b,face-.783,z,1.52)
}
function market(b,x,z){
  // Open-sided pavilion with two clear public aisles, lit produce stalls and a rear arcade.
  const green=0x216755
  b.box(paving,0xf3c68f,x,.154,z,26,.053,32)
  mass(b,x-11.5,z,3.1,32,6.2,0xe19a66)
  b.box(wood,0x865834,x,5.18,z,27,.219,33.27)
  for(let s of [-1,1])b.box(metal,green,x+s*6.8,6.72,z,14.09,.292,33.7,0,0,-s*.216)
  for(let k=-2;k<=2;k++)for(let s of [-1,1]){
    let col=x+s*12.31,cz=z+k*7.77
    b.box(metal,green,col,2.656,cz,.29,5.12,.33)
    b.box(wall,milk,col,.744,cz,.59,1.2,.59)
    blocker(b,col,cz,.32)
    b.rod(wood,bronze,[col,4.11,cz],[col-s*2.01,5.17,cz],.17)
    b.box(shine,0xffffff,x+s*6.81,4.997,cz,3.3,.095,.178)
  }
  const produce=['PAPAYA','KEY LIMES','ORANGES','MANGOS','GUAVA']
  const fruit=[0xe94a2b,0x82a441,0xff8e17,0xffd65b,0xc0cd6a]
  for(let k=-2;k<=2;k++){
    const cz=z+k*6.21
    for(let j=-1;j<=1;j++){
      const sx=x+j*7.13,cloth=[0xb74335,0x267767,0xff9f36][j+1]
      b.box(wood,0xa45d35,sx,.678,cz,2.43,.99,3.59)
      b.box(wood,0xd89564,sx,1.207,cz,2.57,.111,3.67)
      building(sx,b.parent.userData.offset+cz,2.53,3.61,1.64)
      for(let s of [-1,1])b.cyl(metal,ink,sx-.612,1.98,cz+s*1.67,.076,2.13,.076)
      for(let q=-4;q<=4;q++)b.box(matte,q%2?milk:cloth,sx+.17,2.919,cz+q*.423,3.33,.141,.423,0,0,-.12)
      const variety=(k+2+j+5)%5
      for(let s of [-1,1]){
        for(let a of [.29,.59,.892,1.23,1.36])b.box(wood,0x774730,sx+s*1.238,a,cz,.059,.068,3.585)
        b.box(wood,0xb8844b,sx,1.327,cz+s*1.75,2.438,.159,.093)
        sign(b,produce[variety],sx+s*1.279,1.112,cz,1.19,.365,s*PI/2,'#16392f','#fff4d8')
        for(let a of [-1.5,1.5])b.box(wood,0x562e21,sx+s*1.24,.703,cz+a,.096,1.021,.138)
        b.box(matte,cloth,sx+s*1.693+.17,2.79-.201*s,cz,.071,.25,3.791)
      }
      for(let q=-6;q<=6;q++)for(let l=0;l<9;l++){
        const t=Math.sin(q*157+l*72+j*44+k*23),a=sx-1.036+.255*l+.026*t,dz=cz+q*.252-.021*t
        const citrus=q<-2?(variety+2)%5:variety
        b.ball(matte,fruit[citrus],a,1.36+.02*t,dz,.243+.026*t,.233,.243,-.24+t*.27,0,t*.95)
        if(t>.61)b.ball(matte,0x466734,a+.03,1.482,dz,.112,.027,.054,0,q,.497)
        if(t<-.26&&l<8&&q<5)b.ball(matte,fruit[citrus],a+.116,1.529,dz+.121,.231,.217,.231)
      }
      shadow(b,sx,.19,cz,4.7,5.62)
    }
  }
  for(let j of [-1,1]){
    for(let q=-7;q<=7;q++){
      const az=4.68-.51*Math.cos(q*.69)
      b.cyl(metal,ink,x+j*3.56,(az+5.09)*.5,z+2*q,.023,5.09-az,.023)
      b.ball(shine,milk,x+j*3.56,az-.083,z+q*2,.207,.258,.207)
    }
  }
  for(let j=-2;j<=2;j++){
    b.box(metal,green,x-9.87,2.03,z+j*6.12,.22,3.78,5.691)
    b.add(quad,boutique,0xccad94,x-9.74,1.97,z+j*6.12,5.39,3.35,1,0,PI/2)
    sign(b,['COFFEE','JUICE BAR','PANADERÍA','FLOWERS','ICE CREAM'][j+2],x-9.661,3.791,z+j*6.12,4.46,.83,PI/2,'#8c392b','#ffe5ae',true)
  }
  sign(b,'COLLINS  MARKET',x+14.07,5.454,z,14.57,2.017,PI/2,'#134e46','#ffedbd',true)
  for(let s of [-1,1])sign(b,'FRESH  •  LOCAL',x,6.282,z+16.707*s,8.8,1.49,s>0?0:PI,'#134e46','#ffedbd')
}
function recreation(b,x,z,courts){
  b.box(grass,0x99a155,x,.108,z,55,.09,81)
  b.box(paving,0xe7bea3,x,.149,z,4.41,.035,81)
  b.box(paving,0xe7bea3,x,.162,z,55,.022,4.87)
  for(let s of [-1,1])for(let u of [-1,1]){
    const X=x+s*13.56,Z=z+u*20
    if(courts){
      b.box(matte,0x427a77,X,.146,Z,17.88,.047,31.66)
      b.box(matte,0x577ead,X,.171,Z,10.98,.032,23.78)
      for(let side of [-1,1]){
        for(let a of [4.1,5.49])b.box(matte,milk,X+a*side,.193,Z,.097,.011,23.8)
        for(let a of [6.4,11.9])b.box(matte,milk,X,.195,Z+a*side,a<7?8.22:11.1,.012,.102)
        b.cyl(metal,ink,X+side*6.41,.722,Z,.104,1.06,.104)
      }
      b.box(matte,milk,X,.194,Z,.088,.012,12.86)
      b.box(matte,milk,X,1.194,Z,12.92,.057,.05)
      for(let k=0;k<12;k++)b.box(matte,ink,X,.26+.078*k,Z,12.85,.012,.012)
      for(let k=-36;k<=36;k++)b.box(matte,ink,X+k*.177,.701,Z,.012,.941,.012)
      building(X,b.parent.userData.offset+Z,12.9,.08,1.22)
    }else{
      b.cyl(wall,0xf9dda2,X,.392,Z,13.95,.49,13.94)
      b.cyl(glass,0x58c9e5,X,.642,Z,13.36,.042,13.36)
      b.cyl(stone,white,X,1.283,Z,1.32,1.472,1.32)
      b.cyl(wall,white,X,1.994,Z,4.65,.244,4.65)
      b.ball(glass,0x9cdeed,X,2.245,Z,1.423,1.13,1.423)
      for(let k=0;k<25;k++)b.cyl(glass,0x99ddeb,X+sin(k*TAU/25)*2.176,1.24,Z+cos(k*TAU/25)*2.176,.089,1.47,.096)
      blocker(b,X,Z,6.88)
    }
    for(let k=0;k<4;k++){
      palm(b,X+s*11.18,Z+9-k*7.9,rand(7.4,10.5),.15)
      if(k!==3)shrub(b,X+s*11.01,Z+5.7-k*7.88,.981)
    }
  }
  sign(b,courts?'PALM COURTS':'CORAL GARDENS',x+26,.945,z-5.1,5.64,1.28,PI/2)
  b.box(wood,0x4c3729,x+25.9,.803,z-5.1,.157,1.51,5.8)
  building(x+25.9,b.parent.userData.offset+z-5.1,.25,5.8)
}
const hull=patch(22,18,(u,v)=>{
  const y=Math.sin(u*PI),d=.78+.22*y
  const f=v*2-1
  return [cos(u*PI)*d*Math.pow(1-Math.pow(Math.max(0,-f),3),.6),.57-y*.88+.17*f*f,f*3.6]
})
function marina(b,i){
  const center=b.parent.userData.offset
  // West-facing docks on the sheltered side of the island.
  const pier=i===0?-48-center:i===2?-241-center:90
  function quay(a,end){
    b.box(stone,0xd8ad90,-244.84,-.186,(end+a)/2,.39,1.7,end-a)
    b.box(wall,milk,-244.84,.668,(end+a)/2,.48,.098,end-a)
    for(let y of [.87,1.263])b.box(metal,ink,-244.62,y,(end+a)/2,.059,.067,end-a)
  }
  if(pier===90)quay(-52,52)
  else {quay(-52,pier-2.84);quay(pier+2.84,52)}
  for(let k=0;k<26;k++){
    const z=-50+k*4
    if(Math.abs(z-pier)<4.48)continue
    b.cyl(metal,ink,-244.62,.696,z,.099,1.107,.099)

  }
  if(pier!==90){
    for(let s of [-1,1])b.cyl(metal,ink,-244.62,.696,pier+s*2.861,.123,1.161,.123)
    b.box(wood,0xba8458,-256.8,-.041,pier,24.51,.37,5.48)
    for(let k=0;k<78;k++)b.box(wood,0x886446,-245.06-k*.307,.148,pier,.021,.02,5.479)
    for(let s of [-1,1]){
      for(let k=0;k<8;k++){
        b.cyl(wood,0x724c32,-245.24-3.29*k,.108,pier+s*2.601,.279,2.313,.279)
        b.cyl(metal,milk,-245.24-3.29*k,1.27,pier+s*2.601,.282,.143,.282)
      }
      b.box(wood,0xbf8358,-256.9,1.035,pier+2.561*s,24.12,.141,.146)
    }
    for(let s of [-1,1]){
      b.box(wood,0x6f4531,-245.09,2.022,pier+s*2.617,.213,3.92,.188)
      b.box(light,0xffc676,-245.09,4.1,pier+s*2.617,.238,.221,.24)
    }
    b.box(wood,0x784226,-245.17,3.574,pier,.262,1.08,5.92)
    sign(b,i===0?'SUNSET MARINA':'BAYSIDE PIER',-244.98,3.58,pier,5.659,.911,PI/2,night,'#ffd477',true)
  }
  for(let k=0;k<7;k++){
    const z=-43+14*k,x=-252-(k%2)*8.91
    if(Math.abs(z-pier)<7.2)continue
    const s=rand(.91,1.29)
    b.add(hull,boat,milk,x,-.426,z,s,s,s)
    b.box(wall,0xf1ede1,x,.116,z,1.88*s,.13,5.68*s)
    b.box(wall,0xf6f3e3,x,.44,z+.209,1.688*s,.591,3.12)
    b.box(glass,0x23303e,x,.941,z+.187,1.476*s,.648,2.563)
    b.box(wall,milk,x,1.33,z+.15,1.651*s,.137,2.87)
    b.cyl(polished,milk,x,5*s,z-.7,.082,9.7*s,.082)
    for(let a of [-1,1]){
      b.rod(metal,milk,[x,9.62*s,z-.7],[x,.127,z+a*2.91*s],.021)
      b.cyl(matte,0x374665,x+a*.992*s,.018,z+.41,.256,.718,.231)
    }
    if(k%2===0){
      b.box(matte,0xc5493d,x,8.39*s,z-.237,.042,.376,.91)
      b.add(sail,canvasCloth,k%4===0?milk:0xf5c37e,x,1.84,z-.69,1,7.51*s-1.84,3.15*s)
      b.rod(metal,milk,[x,1.84,z-.69],[x,1.84,z+2.48*s],.087)
    }
    for(let j=-2;j<3;j++)b.box(polished,milk,x,1.04,z+.19+j*.52,1.489*s,.63,.057)
    b.rod(metal,bronze,[x-.868*s,.151,z-2.39*s],[x-.868*s,.772,z-2.39*s],.042)
    b.rod(metal,bronze,[x+.868*s,.151,z-2.39*s],[x+.868*s,.772,z-2.39*s],.042)
  }
  for(let k=-2;k<=2;k++){
    const away=Math.abs(20*k+4.13-pier)<5.4?9.24:4.13
    palm(b,-242.87,20*k+away,rand(7.35,10.88),.141,k%2===0)
    if(Math.abs(pier-20*k)>4)shrub(b,-243,20*k,.98)
  }
}
const canvasCloth=solid({side:T.DoubleSide,roughness:.796})
const sail=patch(9,12,(u,v)=>[sin(u*PI)*.69*(1-v),v,(1-v)*u+.03])
const boat=solid({side:T.DoubleSide,roughness:.258,metalness:.16})

function tile(b,c,i,kit){
  const right=aves[c],left=aves[c+1],center=(left+right)/2
  const plaza=c===2&&i===5||c===1&&i===4
  if(plaza)recreation(b,center,0,i===5)
  if(!plaza){
    const count=c===0?1:2
    for(let side=0;side<count;side++){
      const x=side?right-24:left+24
      const view=side?1:-1
      const marketLot=c===1&&i===0&&side===1
      for(let k=0;k<3;k++){
        const z=(k-1)*26.68
        const n=i*11+c*7+k+side*4
        const floors=c===0?4+(n*3)%8:2+(n*7)%5
        if(!side&&venue(b,x-12.5,z,sign))continue
        if(marketLot&&k===1)market(b,x+.6,0)
        else if(c===1&&i===1&&side===0&&k===1)cinema(b,x,z)
        else hotelRow(b,x,marketLot?z*1.123:z,25,marketLot?20.91:25.61,floors,n,view)
      }
    }
  }
  if(c===0){
    // Walk-through passage behind the oceanfront hotels.
    for(let k=-2;k<=2;k++)shrub(b,-33.88,13.32*k,1.59,.14,true)
    for(let k=0;k<5;k++){
      const x=-27.26+k*3.03
      for(const z of [31.715,-42.493]){
        b.box(windows,0x42596a,x,1.989,z,2.42,2.93,.097)
        b.box(metal,bronze,x,1.94,z,.064,3.04,.135)
        b.box(metal,bronze,x,2.94,z,2.49,.065,.132)
        b.box(wall,milk,x,3.76,z,3.06,.128,1.824)
        if(z<0)for(let k=0;k<2;k++)b.box(windows,0x614852,x,5.96+k*3.42,z,2.263,2.21,.08)
      }
    }
  }
  for(let k=-2;k<=2;k++){
    if(!plaza){
      palm(b,left+6.966,17.64*k+(c===1&&i===1&&k===0?-10.5:2.74),rand(6.09,9.839),.15,k%2===1)
      if(c!==0)palm(b,right-6.942,17.31*k-.82,rand(6.8,10.2),.15,k%2===0)
    }
    if(k%2===0)kit.lamp(b,left+9.83,17.76*k+((!i||i===5)&&k===0?4.91:.21))
    if(c>0&&k%2!==0)kit.lamp(b,right-9.838,17.88*k)
  }
  for(let s of [-1,1]){
    for(let k=-1;k<=1;k++){
      const x=center+k*18.43
      palm(b,x,44.91*s,rand(7.1,10.3),.145)
      if(k)shrub(b,x+1.79,44.75*s,.78)
    }
    kit.lamp(b,center+8.109,44.7*s)
  }
}

export function districts(scene,kit){
  const parts=[]
  function piece(i,x,range,create){
    const o=group(scene),b=new Batch(o)
    o.userData.offset=streetZ(i)-block/2
    create(b)
    b.flush()
    parts.push({o,x,range})
  }
  for(let i=0;i<rows;i++){
    piece(i,-115,400,b=>network(b,i,kit))
    for(let j=0;j<3;j++)piece(i,(aves[j]+aves[j+1])/2,183,b=>tile(b,j,i,kit))
    piece(i,-246,157,b=>marina(b,i))
  }
  return (x,z)=>{
    cycleLights(time.value)
    for(let {o,x:cx,range} of parts){
      const dz=wrap(o.userData.offset-z)
      o.position.z=z+dz
      o.visible=Math.abs(dz)<262&&Math.abs(cx-x)<range&&Math.abs(dz)+Math.abs(cx-x)<345
    }
  }
}
