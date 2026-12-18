// South Beach boatyard. The origin is at the waterline, -Z points to the bow.
import * as T from 'three'
import {canvas,solid,unlit,mesh,quad,patch,lerp,PI,TAU,sin,cos} from './core.js'
import {Parts} from './parts.js'

const coat=solid({metalness:.19,roughness:.22,side:T.DoubleSide})
const bright=solid({metalness:.78,roughness:.217,side:T.DoubleSide})
const trim=solid({roughness:.67,side:T.DoubleSide})
const glass=solid({roughness:.09,metalness:.57,envMapIntensity:1.38,side:T.DoubleSide})
const glow=unlit(0xffffff,2)
const ice=0xfffaf0,linen=0xe7d6bc,steel=0xcad2da,ink=0x0c2034,blue=0x133149,
      smoked=0x143246,teak=0xc58349,amber=0xf7b951,rope=0xe1c79d
const sides=[-1,1],round=new T.CylinderGeometry(.5,.5,1,24)
const ring=new T.TorusGeometry(.288,.076,8,36)
const tape=new T.TorusGeometry(.288,.079,8,5,.39)
export function lifeRing(b,x,y,z,scale=1){
  b.add(ring,trim,0xff4815,x,y,z,scale,scale,scale)
  for(let k=0;k<4;k++)b.add(tape,trim,ice,x,y,z,scale,scale,scale,0,0,k*PI/2+.59)
}
const names=['S O L A R A','VELA','MISTRAL','FREEPORT']
const boats=new Map()
export function boatModel(type,far=false){
  const key=type+4*Number(far)
  if(boats.has(key))return boats.get(key)
  const model=new T.Group(),b=new Parts(model)
  const fly=type===0,sport=type===1,sail=type===2,open=type===3
  const color=[0x0b2942,0x237d83,0xf6eee1,0x537b93][type]
  const accent=[0xb56a3e,0xea8d4d,0x244d71,0x283c55][type]
  const top=sail?1.02:open?.974:1.31
  const cabinH=fly?3.24:sport?2.85:2.98
  const zAt=u=>lerp(-5.67,4.82,u)
  const width=z=>1.824*Math.pow(Math.max(.0001,1-Math.pow(Math.max(0,(.94-z)/6.62),2.27)),.78)
    *(1-.097*Math.pow(Math.max(0,z/4.82),2))
  const sheer=z=>top+.45*Math.pow(Math.max(0,-z/5.67),2.3)-.145*Math.max(0,z/4.82)
  // Each underwater section turns at a hard chine. The sheer, rub rail,
  // stripes, side lights and guard rails all follow these same stations.
  function flank(s,z,v,edge=0){
    const w=width(z),y=sheer(z)
    return [s*(w*(.886+.114*v+.024*sin(v*PI))+edge),lerp(-.23,y,v),z]
  }
  const sheet=(fn,c,m=coat,h=1)=>b.add(patch(far?12:36,h,fn),m,c,0,0,0)
  for(const s of sides){
    const band=(a,d,c,edge=0,m=coat,h=1)=>sheet((u,v)=>flank(s,zAt(u),lerp(a,d,v),edge),c,m,h)
    band(0,1,color,0,coat,far?1:5)
    sheet((u,v)=>{
      const z=zAt(u),p=flank(s,z,0)
      return [p[0]*v,-.84+.61*v,z]
    },ink)
    band(.84,1.016,ice,.009)
    if(far)continue
    band(.196,.24,sail?blue:ice,.012)
    band(.792,.807,amber,.012)
    band(.917,.952,ink,.019)
    band(.938,.955,steel,.027,bright)
    for(const z of [-2.68,-1.42,-.15,1.12,2.39]){
      const [x,y]=flank(s,z,.59)
      const yaw=Math.atan2(s*(width(z+.05)-width(z-.05)),.1)
      b.soft(bright,steel,x,y,z,.104,.287,.807,.045,0,yaw,-s*.104)
      b.soft(glass,ink,x+s*.032,y,z,.11,.224,.735,.042,0,yaw,-s*.104)
    }
    const rail=[]
    for(let i=0;i<=11;i++){
      const z=-5.63+i*.847,x=s*(width(z)-.048),y=sheer(z)
      rail.push([x,y+.564,z])
      b.rod(bright,steel,[x,y,z+.084],[x,y+.564,z],.033)
      b.cyl(bright,steel,x,y+.025,z+.084,.097,.053,.097)
    }
    b.line(bright,steel,rail,.046)
    b.line(bright,steel,rail.map(([x,y,z])=>[x,y-.273,z+.04]),.019)
    for(const z of [-1.41,.95,3.15]){
      const x=s*width(z),y=sheer(z)
      b.line(trim,rope,[[x-s*.064,y+.57,z-.12],[x+s*.063,y+.204,z],[x+s*.132,y-.14,z]],.023)
      b.soft(trim,sail?blue:ice,x+s*.124,y-.438,z,.222,.679,.222,.103,0,0,s*.052)
      for(const dy of [-.64,-.265])b.cyl(trim,sail?ice:blue,x+s*.124,y+dy,z,.231,.046,.231)
    }
  }
  sheet((u,v)=>{const z=zAt(u);return [(v*2-1)*width(z),sheer(z)+.018,z]},ice)
  sheet((u,v)=>[flank(1,4.82,v)[0]*(u*2-1),lerp(-.23,sheer(4.82),v),4.822],color)
  b.box(coat,ice,0,top-.123,4.804,3.306,.107,.08)
  // Teak cockpit, striped bathing platform and a telescoping ladder.
  b.soft(coat,ice,0,.303,5.199,3.31,.18,.969,.086)
  b.box(trim,teak,0,.398,5.19,3.16,.029,.827)
  if(!far){
    for(let j=-12;j<=12;j++)b.box(trim,ink,j*.121,.416,5.19,.009,.005,.824)
    for(let j=0;j<3;j++){
      b.soft(coat,ice,1.166,.508+j*.224,5.123-.157*j,.801,.207,.476,.047)
      b.box(trim,teak,1.166,.618+j*.224,5.169-.157*j,.74,.022,.368)
    }
    for(let x of [-1.35,-.876]){
      b.line(bright,steel,[[x,.41,5.09],[x,.67,5.12],[x,.703,5.552],[x,.59,5.721],[x,-.31,5.73]],.044)
    }
    for(let j=0;j<3;j++)b.rod(bright,steel,[-1.35,j*.247-.09,5.73],[-.876,j*.247-.09,5.73],.053)
    b.box(trim,teak,0,top+.031,2.64,2.962,.06,3.71)
    for(let j=-10;j<=10;j++)b.box(trim,ink,j*.134,top+.063,2.714,.009,.005,3.416)
    const letters=canvas(512,128,(c,w,h)=>{
      c.fillStyle=sail?'#122036':'#ffe5a2';c.textAlign='center'
      c.font='italic bold 72px Georgia';c.fillText(names[type],w/2,72,491)
      c.font='bold 31px Arial';c.fillText('M I A M I   •   F L',w/2,116)
    })
    mesh(model,quad,solid({map:letters,alphaTest:.31}),0,sail||open?.602:.759,4.834).scale.set(1.68,.42,1)
    for(const s of sides){
      b.rod(bright,steel,[1.364*s,top-.069,4.475],[1.364*s,top+.059,4.475],.049)
      b.box(bright,steel,s*1.364,top+.062,4.475,.07,.053,.362)
      b.soft(coat,ice,s*1.478,top+.192,2.79,.293,.593,3.79,.1)
      b.soft(trim,accent,s*1.435,top+.47,3.01,.289,.127,3.27,.054)
    }
  }
  // Upholstered aft lounge with welt piping and a teak pedestal table.
  if(!open){
    b.soft(coat,ice,-.344,top+.23,4.257,2.152,.802,.738,.159)
    if(!far){
      for(let i=0;i<3;i++){
        const x=-1.035+.69*i
        b.soft(trim,linen,x,top+.455,3.913,.674,.22,.672,.082)
        b.soft(trim,linen,x,top+.747,4.238,.675,.606,.24,.106,.15)
        b.soft(trim,accent,x,top+.873,4.35,.68,.119,.143,.046,.15)
      }
      b.cyl(bright,steel,-.397,top+.392,3.115,.103,.767,.103)
      b.soft(trim,teak,-.397,top+.817,3.115,1.387,.104,.752,.052)
      lifeRing(b,-.859,top+.46,4.725,.838)
    }
  }
  if(fly||sport){
    // Sloped panoramic windscreen with swept side lites, flying buttresses
    // and either a raised wheelhouse or an open-backed sport hardtop.
    const h=cabinH,z0=fly?-1.9:-1.42,aft=fly?1.985:1.246
    b.soft(coat,ice,0,top+.222,-.65,2.916,.573,4.506,.237)
    b.soft(coat,ice,0,h,-.092,3.086,.234,fly?5.16:4.331,.114)
    b.soft(glass,ink,0,h-.113,-.107,2.988,.131,fly?5.084:4.19,.065)
    const point=(s,u,v)=>[s*(1.455-.224*v),lerp(top+.391,h-.118,v),lerp(z0-1.06+1.23*v,aft-.38*v,u)]
    b.add(patch(16,3,(u,v)=>{const [x,y,z]=point(1,0,v);return [(2*u-1)*x,y,z-.264*sin(PI*u)]}),glass,smoked,0,0,0)
    for(const s of sides){
      b.add(patch(3,2,(u,v)=>point(s,u,v)),glass,smoked,0,0,0)
      for(const f of [0,.46,1])b.rod(coat,ice,point(s,f,0),point(s,f,1),f===.46?.073:.167)
      b.rod(coat,ice,[s*1.419,top+.266,aft+.58],[s*1.324,h-.047,aft-.508],.223)
      if(!far){
        b.rod(bright,steel,[s*1.345,top+.418,aft+.95],[s*1.26,h-.091,aft+.64],.054)
        b.rod(coat,ice,[s*1.401,h-.081,1.237],[s*1.094,h+.631,.66],.168)
        b.ball(glow,s===1?0x36ff90:0xfe3121,s*1.524,h,-.51,.098,.111,.228)
        b.soft(trim,linen,s*.625,top+.106,-3.65,.92,.184,1.49,.089,.132)
        for(let i=-2;i<=2;i++)b.box(trim,0xc2a993,s*.625+i*.157,top+.198,-3.65,.008,.01,1.34,.132)
      }
    }
    if(fly){
      b.soft(glass,smoked,0,top+.88,aft-.187,2.617,1.591,.304,.102)
      for(const x of [-1.189,-.446,.446,1.189])b.box(bright,steel,x,top+.827,aft-.023,.055,1.688,.047)
      b.soft(coat,ice,0,h+.236,-.294,2.741,.537,3.776,.241)
      b.soft(glass,smoked,0,h+.551,-1.173,2.513,.437,1.921,.21,-.029)
      for(const s of sides){
        b.soft(trim,linen,s*.537,h+.778,-.083,.652,.724,.414,.116)
        b.rod(coat,ice,[s*1.143,h+.222,.74],[s*.816,h+1.465,1.469],.21)
        for(const z of [-1.534,1.289])b.rod(bright,steel,[s*1.04,h+.544,z],[s*.943,h+1.781,z+.229],.067)
      }
      b.soft(coat,ice,0,h+1.792,.113,2.72,.164,3.948,.08)
      if(!far)for(const x of [.724,1.184]){
        b.rod(bright,steel,[x,top+.05,2.838],[x,h+.745,1.716],.044)
        for(let j=1;j<=8&&x<1;j++)b.box(trim,teak,.954,top+.285*j,2.857-.124*j,.54,.059,.176)
      }
    }
    const roof=fly?h+1.873:h+.115
    b.soft(coat,ice,0,roof+.116,.14,1.37,.239,.464,.083)
    b.cyl(bright,steel,0,roof+.334,.143,.285,.286,.285)
    b.soft(coat,ice,0,roof+.51,.143,1.92,.16,.198,.059,0,.21)
    b.ball(coat,ice,-.725,roof+.209,.984,.428,.496,.428)
    for(const s of sides)b.rod(bright,steel,[s*.894,roof,.586],[s*.981,roof+1.31+s*.25,.862],.029)
  }else if(sail){
    b.soft(coat,ice,0,1.294,-.677,2.519,.591,4.641,.263)
    b.soft(glass,smoked,0,1.619,-.552,2.278,.271,3.543,.129)
    b.soft(coat,ice,0,1.786,-.596,2.373,.119,3.976,.056)
    b.cyl(bright,steel,0,7.398,-.948,.161,11.42,.161)
    b.rod(bright,steel,[0,2.764,-.95],[0,2.857,3.487],.136)
    b.soft(trim,accent,0,3.005,1.19,.47,.456,4.379,.201,-.031)
    for(let i=0;i<8;i++)b.box(trim,linen,0,3.013,-.58+i*.51,.477,.45,.041)
    for(const z of [-5.4,4.27])b.rod(bright,steel,[0,13.061,-.948],[0,sheer(z),z],.03)
    b.rod(trim,ice,[0,12.79,-1.058],[0,1.539,-5.4],.12)
    for(const s of sides){
      for(const h of [6.78,9.354])b.rod(bright,steel,[0,h,-.948],[s*1.258,h,-.948],.066)
      for(const z of [-1.767,.323])b.rod(bright,steel,[s*1.578,1.031,z],[s*1.258,9.354,-.948],.021)
      b.rod(bright,steel,[s*1.258,9.354,-.948],[0,13.061,-.948],.021)
      b.soft(coat,ice,s*1.137,1.247,2.975,.52,.476,2.081,.111)
    }
    b.add(patch(12,3,(u,v)=>[.059+1.21*u,11.73+v*.671-.163*u,-.948+.133*sin(u*8+v)]),trim,0xe74f21,0,0,0)
  }else{
    b.soft(coat,ice,0,1.586,-.36,1.314,1.223,1.185,.146)
    b.soft(glass,smoked,0,2.337,-.688,1.169,.67,.119,.057,-.29)
    b.soft(trim,accent,0,cabinH,-.096,2.375,.178,2.367,.088)
    for(const s of sides){
      for(const z of [-.946,.81])b.rod(bright,steel,[s*.734,1,z],[s*.791,cabinH,z],.061)
      b.soft(trim,linen,s*.38,1.752,.836,.663,.742,.483,.155)
      b.rod(bright,steel,[s*.715,2.97,1.064],[s*1.217,4.89,1.811],.037)
      b.soft(coat,ink,s*.477,.711,5.44,.836,1.141,.856,.226,-.11)
      b.soft(coat,ice,s*.477,.9,5.497,.856,.38,.882,.153,-.11)
      b.soft(coat,ink,s*.477,.039,5.499,.387,.758,.417,.147)
    }
  }
  if(!far){
    // Ensign, life lines and anchor hardware.
    b.rod(bright,steel,[1.443,top+.32,4.227],[1.419,top+1.776,4.382],.033)
    for(let i=0;i<7;i++){
      b.add(patch(12,1,(u,v)=>[1.419-.763*u,top+1.743-(i+v)*.063-.132*u,4.38+.123*sin(u*8+v*.07+i*.07)]),trim,i%2?ice:0xd63828,0,0,0)
    }
    b.box(trim,blue,1.274,top+1.574,4.464,.301,.272,.027,0,.21)
    b.add(round,bright,steel,0,top+.37,-4.353,.258,.33,.258)
    b.box(bright,steel,0,top+.453,-5.305,.187,.148,1.155)
  }
  b.flush()
  boats.set(key,model)
  return model
}
