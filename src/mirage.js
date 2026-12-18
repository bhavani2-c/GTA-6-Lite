// Mirage movie palace on Washington Avenue. All lettering and the two
// illustrated one-sheets are generated locally for the single-file build.
import * as T from 'three'
import {canvas,solid,unlit,quad,patch,PI,TAU,sin,cos,shadow,blocker} from './core.js'
import {matte,metal,polished,wall} from './surfaces.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const wine=0x681226,ruby=0xc0213c,gold=0xe7ac59,cream=0xffecd1,ink=0x251424,brass=0xffcb78,
  sides=[-1,1],bulbs=unlit(0xffffff,5.43),tube=unlit(0xffffff,3.24)
const enamel=solid({metalness:.38,roughness:.225}),marble=solid({roughness:.226,metalness:.13})
const glass=solid({color:0x95c2d4,metalness:.38,transparent:true,opacity:.317,roughness:.088,
  depthWrite:false,side:T.DoubleSide})
const gem=new T.SphereGeometry(.5,8,5),drum=new T.CylinderGeometry(.5,.5,1,42)
const lamp=unlit(0xffc872,1,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  map:canvas(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [p,a] of [[0,.41],[.22,.14],[.6,.05],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })})
function poster(surf){
  const map=canvas(480,784,(c,w,h)=>{
    const d=c.createLinearGradient(0,0,0,620)
    const dark='#150e2b',sand='#ffe0a4'
    for(const [i,v] of (surf?['#161641','#22588a','#fa395b','#ffbf58']:['#260f3b','#6d2c79','#f4746f','#f9d490']).entries())d.addColorStop(i/3,v)
    c.fillStyle=d;c.fillRect(0,0,w,h)
    c.fillStyle=sand;c.beginPath();c.arc(surf?301:230,382,129,0,TAU);c.fill()
    for(let j=0;j<13;j++){
      c.fillStyle='#ff7250';c.fillRect(0,348+11*j,w,1+j*.38)
    }
    c.fillStyle=dark;c.fillRect(0,467,w,340)
    if(surf){
      for(let j=0;j<18;j++){
        c.fillStyle=j%3===0?'#ff9a60':'#365579'
        c.fillRect(301-75*sin(j*6.77)-50,472+j*7,63+44*cos(j*2),5)
      }
      for(let j=0;j<2;j++){
        c.save();c.translate(48+78*j,564);c.scale(.88-j*.32,.88-j*.32)
        c.fillStyle=dark;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-5,-246,84,-336)
        c.quadraticCurveTo(13,-222,29,0);c.fill()
        c.translate(84,-336)
        for(let k=0;k<13;k++){
          c.rotate(.48)
          c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-40,-126,134,-124)
          c.quadraticCurveTo(21,-99,0,0);c.fill()
        }
        c.restore()
      }
    }else{
      for(let s of sides)for(let k=0;k<11;k++){
        const x=229+s*(41+16*k),y=343+92*sin(4.42*k+s)
        c.fillStyle=dark;c.fillRect(x,y,27,471-y)
        for(let j=0;j<7;j++){
          c.fillStyle='#ea9868';c.fillRect(x+4,y+10+j*16,11,4)
        }
      }
      for(let k of [-3,-2,-1,1,2,3]){
        c.beginPath();c.moveTo(239+k*2,464);c.lineTo(239+k*104,723);c.strokeStyle='#f8506c';c.lineWidth=4;c.stroke()
      }
      c.fillStyle='#761935';c.beginPath();c.roundRect(90,531,300,84,18);c.fill()
      c.fillStyle=dark;c.beginPath();c.roundRect(137,491,206,61,37);c.fill()
      c.fillStyle='#ffc587';c.fillRect(103,556,273,9)
    }
    c.fillStyle=sand;c.textAlign='center'
    c.font='bold 17px Arial';c.fillText('M I R A G E    P I C T U R E S',240,46)
    c.font='italic 900 73px Arial';c.fillText(surf?'MIDNIGHT':'AFTER',240,133,420)
    c.font='italic 900 106px Arial';c.fillText(surf?'SURF':'DARK',240,219,399)
    c.font='bold 19px Georgia';c.fillText(surf?'A SUMMER ON THE WATER':'THE LAST RIDE HOME',240,671)
    c.font='bold 16px Arial';c.fillText('A   S O U T H   B E A C H   F I L M',240,714)
    c.lineWidth=4;c.strokeStyle=sand;c.strokeRect(13,13,454,758)
  })
  return unlit(0xffffff,1.42,{map})
}
const films=[poster(true),poster(false)]
const schedule=unlit(0xffffff,1.12,{map:canvas(480,784,(c,w,h)=>{
  c.fillStyle='#280f22';c.fillRect(0,0,w,h)
  c.strokeStyle='#ffcf85';c.lineWidth=4;c.strokeRect(14,14,w-28,h-28)
  c.textAlign='center'
  function type(text,size,y,color='#ffdfaa'){
    c.font='bold '+size+'px Georgia';c.fillStyle=color;c.fillText(text,240,y,418)
  }
  type('M I R A G E',53,103)
  type('S H O W T I M E S',28,161,'#f39374')
  for(const [i,title] of ['MIDNIGHT SURF','AFTER DARK'].entries()){
    const y=211+215*i
    c.fillStyle='#db9b5b';c.fillRect(42,y,396,4)
    type(title,57,y+87)
    type(i?'10:30 PM':'8:00 PM',47,y+163,'#99ebea')
  }
  c.fillStyle='#db9b5b';c.fillRect(42,649,396,4)
  type('T I C K E T S   •   $ 8',30,723)
})})
const board=unlit(0xffffff,1.38,{map:canvas(3072,236,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#c5814d');g.addColorStop(.25,'#ffe4b1')
  g.addColorStop(.72,'#fff3d9');g.addColorStop(1,'#d49a78')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let k=0;k<26;k++){
    c.fillStyle='#693e2d21';c.fillRect(k*118,16,2,199)
  }
  for(let y of [16,217]){c.fillStyle='#3f2739';c.fillRect(0,y,w,4)}
  function type(text,x,space,size,color){
    c.fillStyle=color;c.font='900 '+size+'px Arial';c.textAlign='center'
    c.shadowColor='#421a3169';c.shadowOffsetY=4;c.shadowBlur=4
    for(let j=0;j<text.length;j++)c.fillText(text[j],x+space*(j-(text.length-1)/2),119+size*.35,space*.923)
  }
  type('MIDNIGHT SURF',1536,121,151,'#25172b')
  type('TONIGHT',323,75,100,'#96202c');type('8 PM',2754,92,116,'#96202c')
  for(let x of [676,2396]){
    c.fillStyle='#a11e33';c.beginPath()
    for(let k=0;k<16;k++){
      const r=k%2?14:k%4?31:53
      c.lineTo(x+cos(k*PI/8)*r,118+sin(k*PI/8)*r*1.27)
    }
    c.fill()
  }
})})
// Individual channel letters. Rounded brass backs carry smaller neon tubes.
const glyphs=[
  [[[0,0],[0,1],[.5,.39],[1,1],[1,0]]],
  [[[.5,0],[.5,1]]],
  [[[0,0],[0,1],[.63,1],[.88,.944],[1,.804],[.969,.664],[.824,.548],[.59,.51],[0,.51]],[[.46,.51],[1,0]]],
  [[[0,0],[.5,1],[1,0]],[[.184,.331],[.81,.331]]],
  [[[1,.832],[.84,.963],[.57,1],[.28,.94],[.076,.76],[0,.51],[.072,.266],[.27,.072],[.52,0],[.824,.038],[1,.174],[1,.426],[.599,.426]]],
  [[[1,1],[0,1],[0,0],[1,0]],[[0,.515],[.806,.515]]]
]
function letters(b,face,z){
  for(const [i,paths] of glyphs.entries()){
    for(const path of paths)for(const [x,d,m,c] of [[2.12,.268,enamel,0x59122b],[2.232,.194,polished,gold],[2.324,.105,bulbs,0xffbf62]]){
      let last
      for(const [u,v] of path){
        const p=[face-x,6.997+v*1.835,z+[-4.97,-3.36,-1.729,.415,2.647,4.87][i]+(u-.5)*1.532]
        if(last)b.rod(m,c,last,p,d)
        b.add(gem,m,c,...p,d,d,d)
        last=p
      }
    }
  }
}
function marquee(b,face,z,sign){
  b.box(wall,ruby,face-.78,10.28,z,1.726,12.748,2.87)
  for(let j=-2;j<=2;j++){
    b.box(enamel,wine,face-1.698,11.265,z+j*.546,.153,9.94-Math.abs(j)*1.23,.34)
    b.box(tube,j?0xff6193:0xffd672,face-1.779,11.265,z+j*.546,.029,9.76-Math.abs(j)*1.23,.048)
  }
  for(let s of sides){
    for(let j=0;j<7;j++){
      const end=8.576-.187*Math.abs(j-3)
      b.box(enamel,ruby,face-1.184,6.81+.361*j,z+s*(end-2.08),.344,.263,4.16)
      b.box(tube,0x50ddeb,face-1.374,6.817+.361*j,z+s*(end-2.08),.048,.055,4.16)
    }
    for(let j=-1;j<=1;j++){
      b.box(tube,0xff6784,face-1.331,8.923,z+s*10.5+.49*j,.066,7.998,.086)
      b.box(enamel,wine,face-1.382,2.13,z+s*10.5+.49*j,.133,3.96,.317)
    }
  }
  const edge=(m,c,dx,y,w,h,d,r)=>b.add(new RoundedBoxGeometry(w,h,d,2,r),m,c,face-dx,y,z)
  edge(enamel,wine,1.346,7.895,1.297,3.351,13.385,.52)
  edge(polished,gold,1.657,7.895,.794,3.206,13.238,.32)
  edge(enamel,0xa31634,1.846,7.895,.487,3.017,13.021,.235)
  for(const s of sides){
    for(let j=-24;j<=24;j++)b.add(gem,bulbs,0xffc66d,face-2.109,7.896+s*1.351,z+j*.253,.096,.105,.105)
    for(let j=-4;j<=4;j++)b.add(gem,bulbs,0xffc66d,face-2.109,7.896+j*.264,z+s*6.232,.097,.105,.105)
    for(let j=0;j<5;j++){
      const angle=s*(j-2)*.46
      b.rod(polished,brass,[face-1.951,9.422,z],[face-1.954,9.42+cos(angle)*1.318,z+sin(angle)*1.318],.102)
      b.rod(tube,0xffc67a,[face-2.012,9.431,z],[face-2.016,9.42+cos(angle)*1.296,z+sin(angle)*1.296],.041)
    }
  }
  letters(b,face,z)
  // Rounded blade canopy, rolled edges, individually socketed lamps on
  // both lips and a coffered ceiling with deep rows of incandescent lamps.
  edge(enamel,ink,1.901,3.974,4.218,.598,21.544,.281)
  edge(enamel,wine,1.819,4.95,4.145,1.801,21.218,.525)
  edge(enamel,ruby,1.93,6.044,4.351,.51,21.655,.232)
  b.add(quad,board,0xffffff,face-3.906,5.016,z,20.337,1.498,1,0,-PI/2)
  for(const s of sides){
    sign(b,'MIRAGE',face-1.78,5.02,z+s*10.625,3.147,1.267,s>0?0:PI,'#59122b','#ffdf96',true)
    for(const y of [3.769,4.169,5.843,6.21]){
      b.box(polished,gold,face-4.043,y,z,.166,.117,21.189)
      b.box(tube,y>5?0xfe4775:0xffb86b,face-4.154,y,z,.066,.061,21.19)
      b.box(tube,0xff9c5e,face-2.105,y,z+s*10.752,3.819,.063,.064)
    }
    for(const y of [3.975,6.013]){
      for(let j=0;j<15;j++)b.add(gem,bulbs,0xffdc95,face-.68-j*.224,y,z+s*10.811,.107,.107,.107)
      for(let j=1;j<=45;j++)b.add(gem,bulbs,0xffd274,face-4.118,y,z+s*j*.233,.115,.132,.132)
    }
  }
  for(let k=-6;k<=6;k++){
    const Z=z+k*1.547
    b.box(polished,gold,face-1.97,3.644,Z+.751,3.676,.084,.046)
    for(let j=0;j<6;j++)for(let d of [-.411,0,.411]){
      const x=face-.559-j*.579
      b.add(gem,bulbs,0xffcd88,x,3.658,Z+d,.123,.149,.123)
    }
  }
}

function booth(b,face,z,sign){
  const x=face-.751,r=1.391
  for(const [y,d,h,m,c] of [
    [.78,2*r,1.286,enamel,wine],[.246,2.914,.174,marble,ink],[.366,2.884,.053,polished,brass],
    [1.245,3.149,.117,polished,gold],[1.341,3.177,.098,marble,ink],[1.971,r*2,1.192,glass,0xdcb1a8],
    [2.59,2.869,.111,polished,brass],[2.938,3.047,.642,enamel,ruby],[3.313,3.127,.123,polished,brass],
    [3.427,3.158,.098,tube,0xffb34f],[3.529,2.919,.109,enamel,wine]]){
    b.add(drum,m,c,x,y,z,d,h,d)
  }
  for(let j=-14;j<=14;j++){
    const a=j*.111
    b.cyl(metal,gold,x-cos(a)*r,.815,z+sin(a)*r,.041,.807,.042)
  }
  for(const a of [-1.47,-1.03,-.49,.49,1.03,1.47]){
    b.cyl(polished,brass,x-cos(a)*r,1.938,z+sin(a)*r,.063,1.247,.063)
    b.add(gem,bulbs,0xffda96,x-cos(a)*1.529,2.951,z+sin(a)*1.529,.119,.119,.119)
  }
  b.box(enamel,wine,x-1.42,2.926,z,.218,.651,2.257)
  sign(b,'T I C K E T S',x-1.538,2.935,z,2.179,.525,-PI/2,'#461327','#ffe8bb',true)
  b.box(matte,ink,x-.983,1.481,z+.391,.244,.218,.266)
  b.box(tube,0x72daaa,x-1.115,1.531,z+.391,.03,.054,.197)
  b.add(drum,polished,brass,x-1.406,1.924,z,.278,.085,.278,0,0,PI/2)
  for(let k=-2;k<=2;k++)b.box(matte,ink,x-1.453,1.924+k*.036,z,.018,.016,.18-.017*Math.abs(k))
  b.box(enamel,wine,face-.171,2.021,z,.143,1.565,2.587)
  for(let i=-6;i<=6;i++)b.box(metal,gold,face-.252,2.15,z+i*.193,.047,1.48,.035)
  blocker(b,x,z,1.479);shadow(b,x,.145,z,4.778,4.481)
}
const velvet=patch(12,8,(u,v)=>[u,-.216*4*u*(1-u)+cos(v*TAU)*.035,-sin(v*TAU)*.035])
function entry(b,face,z){
  b.box(matte,0x88152c,face-1.838,.154,z,3.833,.021,2.493)
  for(const k of sides){
    const Z=z+k*1.341
    for(const u of [1.081,1.145])b.box(metal,gold,face-1.827,.168,z+k*u,3.848,.013,.018)
    // Open glazed double doors, long brass pull handles and kick plates.
    b.box(metal,brass,face-.694,1.474,Z,.041,2.644,.072)
    b.box(glass,0xabc7cf,face-.733,1.719,Z,1.073,2.211,.051)
    for(const dx of [.181,1.298])b.box(polished,gold,face-dx,1.518,Z,.07,2.718,.091)
    for(const y of [.303,1.411,2.837])b.box(polished,brass,face-.738,y,Z,1.188,y<1?.26:.081,.092)
    b.cyl(polished,brass,face-1.143,1.476,Z-k*.069,.052,.918,.05)
    for(let j=0;j<3;j++){
      const x=face-1.483-j*1.18
      b.add(drum,polished,gold,x,.189,Z,.287,.092,.287)
      b.cyl(polished,brass,x,.661,Z,.043,.91,.043)
      b.ball(polished,brass,x,1.129,Z,.136,.127,.136)
      if(j)b.add(velvet,matte,ruby,x,1.05,Z,1.18,1,1)
      blocker(b,x,Z,.085,1.135)
    }
    for(let i=0;i<7;i++)b.add(gem,bulbs,0xffce89,face-.263,.547+i*.299,z+k*1.46,.107,.093,.093)
  }
}
function planter(b,x,z){
  b.add(drum,enamel,ink,x,.481,z,.969,.665,.969)
  for(let y of [.242,.709,.817])b.add(drum,polished,brass,x,y,z,1.007,.058,1.007)
  b.add(drum,matte,0x281916,x,.846,z,.916,.039,.916)
  for(let j=0;j<27;j++){
    const a=j*2.399,length=.82+.78*(1+cos(8*a)),r=.37+.43*(1-sin(a*6))
    const leaf=patch(2,8,(u,v)=>{
      const w=(u-.5)*.316*sin(v*PI),radius=r*v**1.36
      return [radius*cos(a)+sin(a)*w,.814+length*v-.616*radius*v-Math.abs(w)*.6,radius*sin(a)-cos(a)*w]
    })
    b.add(leaf,foliage,[0x418548,0x396e44,0x245a4d,0x788e47][j%4],x,0,z)
  }
  blocker(b,x,z,.467,1.328);shadow(b,x,.144,z,1.7,1.621)
}
const foliage=solid({roughness:.73,side:T.DoubleSide})
export function mirage(b,face,z,sign){
  marquee(b,face,z,sign)
  booth(b,face,z,sign)
  for(const s of sides){
    entry(b,face,z+s*5.155)
    for(const [i,d] of [2.569,7.567,10.478].entries()){
      const Z=z+s*d,x=face-(i===2?1.518:.159)
      b.box(marble,ink,x+.027,1.851,Z,.173,3.331,1.876)
      for(const k of sides){
        b.box(polished,gold,x-.094,1.846,Z+.774*k,.104,2.64,.081)
        b.box(polished,gold,x-.094,1.846+1.308*k,Z,.104,.085,1.627)
        b.box(tube,0xffac54,x-.137,1.846,Z+.846*k,.038,2.817,.026)
        b.box(tube,0xffac54,x-.137,1.846+1.4*k,Z,.038,.022,1.712)
      }
      b.add(quad,i===0?schedule:films[(i+(s>0?1:0))%2],0xffffff,x-.104,1.844,Z,1.477,2.515,1,0,-PI/2)
      for(const y of [.289,3.462])b.box(metal,gold,x-.068,y,Z,.174,.09,1.923)
    }
    for(const d of [8.953,11.981]){
      const Z=z+s*d,x=face-1.274
      b.box(enamel,wine,x,1.911,Z,.228,3.506,.588)
      for(let j=-1;j<=1;j++)b.cyl(bulbs,0xffc982,x-.172,2.109,Z+j*.132,.084,1.304-.468*Math.abs(j),.091)
      for(const k of sides)b.box(polished,gold,x-.132,2.109+k*.549,Z,.256,.136,.361)
      b.add(quad,lamp,cream,x-.249,2.109,Z,1.326,2.346,1,0,-PI/2)
    }
    planter(b,face-2.379,z+s*8.575)
    planter(b,face-2.217,z+s*12.067)
  }
}
