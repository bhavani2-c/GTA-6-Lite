import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {V,clamp,lerp,PI,TAU,sin,cos,pow,abs,max,min,sqrt,group,mesh,patch,canvas,quad,tube,solid,unlit,shadow,Batch} from './core.js'
import {matte,polished} from './surfaces.js'

const chrome=solid({metalness:1,roughness:.115,envMapIntensity:1.4})
const edge=0xf8faf9,ink=0x141416,rubber=0x19171b,cream=0xffebc4,aqua=0x15babd
const trim=solid({metalness:.18,roughness:.345})
const tyre=solid({color:0x17171b,roughness:.79})
const glazing=new T.MeshPhysicalMaterial({color:0x96e0e5,transparent:true,opacity:.115,roughness:.12,side:T.DoubleSide,depthWrite:false})
const head=unlit(0xffe4b2,3.9)
const roundCylinder=new T.CylinderGeometry(.5,.5,1,48)
const toroids=new Map(),rounded=new Map()
function round(b,m,c,x,y,z,w,h,d,r=.025,rx=0,ry=0,rz=0){
  const id=[w,h,d,r].join('/')
  if(!rounded.has(id))rounded.set(id,new RoundedBoxGeometry(w,h,d,2,r))
  b.add(rounded.get(id),m,c,x,y,z,1,1,1,rx,ry,rz)
}
function ring(b,m,c,x,y,z,r,w,rx=0,ry=0,rz=0){
  const key=[r,w].join('/')
  if(!toroids.has(key))toroids.set(key,new T.TorusGeometry(r,w,8,48))
  b.add(toroids.get(key),m,c,x,y,z,1,1,1,rx,ry,rz)
}
function sweep(parent,m,points,r){
  const path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
  return mesh(parent,new T.TubeGeometry(path,Math.max(14,points.length*2),r,8),m)
}
function profile(xs){
  return z=>{
    let i=1
    while(i<xs.length-1&&z>xs[i][0])i++
    const [a,y]=xs[i-1],[b,Y]=xs[i],t=clamp((z-a)/(b-a),0,1)
    const before=xs[Math.max(i-2,0)],after=xs[Math.min(i+1,xs.length-1)]
    const lo=(Y-before[1])/(b-before[0]),hi=(after[1]-y)/(after[0]-a)
    return lerp(y,Y,t*t*(3-2*t))+((1-t)*lo-t*hi)*t*(1-t)*(b-a)
  }
}
const width=profile([[-2.43,.77],[-2.34,.871],[-2.14,.943],[-1.45,.978],[-.09,.952],[.92,.951],[1.59,.986],[2.27,.947],[2.43,.88]])
const belt=profile([[-2.43,.776],[-2.28,.934],[-1.6,1.045],[-.84,1.038],[-.35,.976],[.58,.938],[1.19,.965],[1.8,1.014],[2.35,.996],[2.43,.95]])
const arch=z=>.29+.477*sqrt(max(0,1-pow((abs(z)-1.469)/.405,2)))
function bodywork(root,b,enamel,color,red,doors){
  // Loft a shoulder and sill around the wheel openings. The door recess is left open.
  const surf=(u,v,side)=>{
    const z=lerp(-2.43,2.43,v)
    const a=u*1.976-.64
    const x=width(z)-.143*(1.-cos(a))-.025*pow(u,6)
    const y=lerp(arch(z),belt(z),sin(PI*.5*u))
    return [x*side,y,z]
  }
  for(let s of [-1,1]){
    const pivot=group(root,s*.916,0,-.668),panel=group(pivot,-s*.916,0,.668),door=new Batch(panel)
    doors[s]={pivot,panel}
    const spans=[[-2.43,-.668,root],[-.668,.769,panel],[.769,2.43,root]]
    for(const [start,end,parent] of spans){
      mesh(parent,patch(14,57,(u,v)=>surf(u,(lerp(start,end,s>0?v:1-v)+2.43)/4.86,s)),enamel)
      const strip=[],outer=[],welt=[]
      for(let j=0;j<=24;j++){
        const z=lerp(Math.max(-2.26,start),Math.min(end,2.375),j/24)
        strip.push([s*(width(z)+.002),.72+.084*sin(z*.75)+.096*pow(z/2.4,4),z])
        outer.push([s*(width(z)-.075),belt(z)-.012,z])
        if(z>-.8&&z<1.21)welt.push([s*(width(z)-.144),belt(z)+.006,z])
      }
      sweep(parent,chrome,strip,.012);sweep(parent,chrome,outer,.009)
      if(welt.length>1)sweep(parent,chrome,welt,.019)
    }
    round(door,trim,red?ink:0x207279,s*.832,.645,.05,.154,.59,1.437,.033)
    round(door,matte,red?0x41221c:cream,s*.75,.691,.05,.036,.312,1.31,.017)
    for(let j=0;j<11;j++)door.box(trim,red?0x231514:0xd9bb95,s*.731,.637,-.52+j*.115,.005,.181,.009)
    door.rod(chrome,edge,[s*.715,.76,-.14],[s*.715,.76,.11],.023)
    door.rod(chrome,edge,[s*.967,.852,.384],[s*.967,.852,.584],.026)
    door.ball(chrome,edge,s*.961,.851,.586,.049,.047,.072)
    door.box(chrome,edge,s*.828,.72,.769,.046,.072,.012)
    door.flush()
    round(b,trim,ink,s*.827,.645,.903,.14,.59,.262,.02)
    round(b,chrome,edge,s*.851,.316,.05,.169,.055,1.47,.018)
    for(let dz of [-1.469,1.469]){
      const ps=[]
      for(let j=0;j<=30;j++){
        const z=dz+.409*cos(PI*j/30)
        ps.push([s*(width(z)-.023),.292+.478*sin(PI*j/30),z])
      }
      sweep(root,chrome,ps,.012)
      b.cyl(matte,ink,s*.798,.394,dz,.737,.202,.737,0,0,PI/2)
    }
        const seam=solid({color:0x17312f})
    sweep(panel,seam,[[s*.871,.928,.741],[s*.95,.74,.754],[s*.949,.391,.692],[s*.929,.331,.58],[s*.929,.327,-.58],[s*.94,.35,-.71],[s*.951,.729,-.741],[s*.866,1.00,-.681]],.005)
    if(!red)for(let i=0;i<4;i++)b.box(chrome,edge,s*.967,.627,-.957+i*.069,.016,.097,.019,-.24)
    // Fin crown and inset on the rear fenders.
    if(!red){
      mesh(root,patch(16,36,(u,v)=>{
        const z=1.02+v*1.414,reach=sin(u*PI)
        return [s*(width(z)-.137+u*.115),belt(z)-.048+(.038+.179*v)*reach,z]
      }),enamel)
      const top=[]
      for(let j=0;j<=14;j++){
        const z=1.03+j*.0998;top.push([s*(width(z)-.081),belt(z)-.009+j*.01279,z])
      }
      sweep(root,chrome,top,.014)
    }
  }
  // Deck lid and bonnet meet the quarter panels with a soft compound curve.
  for(let end of [-1,1]){
    const edgeZ=end>0?1.058:-.687
    const deck=(u,v)=>{
      const z=lerp(edgeZ,2.43*end,v),t=u*2-1
      const outer=width(z)-.123
      const y=belt(z)+.023-.056*pow(t,2)+.037*pow(t,8)-.071*pow(v,9)
      return [t*outer,y,z]
    }
    mesh(root,patch(44,44,(u,v)=>deck(end===1?1-u:u,v)),enamel)
    for(let s of [-1,1]){
      const line=[]
      for(let j=0;j<=26;j++){const p=deck(.5+s*.407,j/26);p[1]+=.001;line.push(p)}
      sweep(root,solid({color:0x18302c}),line,.0043)
    }
    round(b,enamel,0xffffff,0,end>0?.619:.55,end*2.349,1.784,end>0?.594:.53,.19,.087)
    const points=[[-.94,.372,2.134],[-.949,.387,2.306],[-.885,.408,2.451],[-.636,.419,2.504],[0,.417,2.525],[.636,.419,2.504],[.885,.408,2.451],[.949,.387,2.306],[.94,.372,2.134]]
    for(let h of [0,.046,-.036]){
      sweep(root,chrome,points.map(([x,y,z])=>[x,y+h,z*end]),h===0?.065:.052)
    }
    for(let s of [-1,1]){
      round(b,chrome,edge,s*.472,.417,2.555*end,.088,.257,.093,.042)
      round(b,matte,ink,s*.472,.41,2.607*end,.059,.19,.025,.017)
    }
  }
  round(b,matte,ink,0,.278,0,1.69,.212,4.54,.082)
  // Front grille, lamps, hood ornament.
  round(b,chrome,edge,0,.574,-2.451,1.252,.297,.096,.067)
  round(b,matte,ink,0,.571,-2.475,1.199,.269,.068,.034)
  for(let j=-20;j<=20;j++)b.box(chrome,edge,j*.028,.564,-2.517,.009,.211,.009)
  for(let j=-2;j<=2;j++)b.box(chrome,edge,0,.566+j*.04,-2.516,1.137,.008,.012)
  for(let s of [-1,1]){
    b.ball(enamel,0xffffff,s*.756,.781,-2.293,.364,.356,.427)
    b.add(roundCylinder,chrome,edge,s*.756,.78,-2.461,.305,.113,.305,PI/2)
    ring(b,chrome,edge,s*.756,.78,-2.528,.133,.019)
    b.ball(head,0xffffff,s*.756,.78,-2.53,.233,.231,.063)
    b.ball(head,0xf79c36,s*.756,.56,-2.466,.142,.073,.056)
  }
  if(!red){
    b.ball(enamel,0xffffff,0,1.044,-1.45,.57,.143,1.015)
    round(b,chrome,edge,0,1.088,-1.751,.38,.067,.085,.026)
    round(b,matte,ink,0,1.087,-1.782,.312,.038,.046,.017)
  }
  const brake=unlit(0xfd0d19,.87)
  // Brightwork and concentric ruby stop lamps.
  for(let s of [-1,1]){
    const x=s*.786
    b.ball(enamel,0xffffff,x,.835,2.354,.358,.431,.298)
    b.add(roundCylinder,chrome,edge,x,.821,2.465,.336,.15,.336,PI/2)
    b.add(roundCylinder,matte,0x4e141d,x,.821,2.553,.293,.023,.293,PI/2)
    ring(b,chrome,edge,x,.821,2.567,.149,.014)
    b.ball(brake,0xffffff,x,.821,2.563,.252,.252,.106)
    ring(b,unlit(0xff4e17,1.22),edge,x,.821,2.59,.111,.009)
    b.ball(chrome,edge,x,.821,2.62,.056,.056,.019)
    ring(b,chrome,edge,x,.538,2.476,.068,.012)
    b.ball(matte,milk,x,.538,2.468,.119,.119,.049)
    b.add(roundCylinder,chrome,edge,s*.674,.267,2.345,.094,.476,.094,PI/2)
    b.cyl(matte,ink,s*.674,.267,2.588,.073,.013,.073,PI/2)
    for(let i=0;i<3;i++)b.rod(chrome,edge,[0,.697+.018*i,2.46],[s*(.217+i*.038),.735+i*.023,2.459],.012)
  }
  b.ball(chrome,edge,0,.732,2.458,.109,.106,.022)
  b.ball(matte,red?0xffce53:0x177da0,0,.732,2.472,.071,.073,.018)
  round(b,chrome,edge,0,.511,2.567,.431,.225,.046,.019)
  b.add(quad,plate(red),0xffffff,0,.514,2.594,.398,.197,1)
  b.add(quad,script(red),0xffffff,.484,.671,2.46,.256,.084,1)
  return brake
}
const milk=0xf8eccf
function script(red){
  const map=canvas(512,128,(c,w,h)=>{
    c.font='italic bold 88px "Snell Roundhand",cursive';c.textAlign='center'
    c.shadowColor='#151222';c.shadowBlur=2;c.shadowOffsetY=8;c.fillStyle='#fff';c.fillText(red?'Corsa':'Riviera',256,91,485)
  })
  return unlit(0xffffff,1.22,{map,alphaTest:.35})
}
function plate(red){
  const map=canvas(512,256,(c,w,h)=>{
    c.fillStyle='#fff6da';c.fillRect(0,0,w,h)
    c.textAlign='center';c.fillStyle='#07624f';c.font='bold 40px Arial';c.fillText('FLORIDA',256,42)
    c.fillStyle='#ff974f';c.beginPath();c.arc(256,126,53,0,TAU);c.fill()
    c.fillStyle='#144e46';c.font='bold 133px Arial';c.fillText(red?'SOUTH':'MIAMI',256,182,460)
    c.font='bold 25px Arial';c.fillText('SUNSHINE STATE',256,232)
    c.fillStyle='#e89a46';c.fillRect(432,11,57,35)
    for(let x of [65,381])for(let y of [26,230]){c.fillStyle='#4c4034';c.fillRect(x,y,12,13)}
  })
  return solid({map,emissive:0xffebd0,emissiveIntensity:.055})
}
function wheel(root,s,z,red){
  const hub=group(root,s*.87,.356,z),spin=group(hub),b=new Batch(spin)
  ring(b,tyre,0xffffff,0,0,0,.257,.099,0,PI/2)
  b.cyl(matte,0x17161a,0,0,0,.55,.169,.55,0,0,PI/2)
  if(!red)ring(b,matte,0xfff0d9,.078*s,0,0,.257,.031,0,PI/2)
  for(let r of [.312,.19,.211])ring(b,r===.312?tyre:chrome,edge,.092*s,0,0,r,.007,0,PI/2)
  b.add(roundCylinder,chrome,edge,.085*s,0,0,.406,.043,.406,0,0,PI/2)
  b.cyl(matte,0x373638,.11*s,0,0,.325,.011,.325,0,0,PI/2)
  for(let i=0;i<16;i++){
    const a=i*PI/8
    b.box(chrome,edge,.124*s,.13*cos(a),.13*sin(a),.019,.083,.017,a)
  }
  b.ball(chrome,edge,.125*s,0,0,.084,.218,.218)
  b.ball(matte,red?0xe79a26:0x1b776f,.165*s,0,0,.017,.046,.046)
  b.flush()
  return {hub,spin,z}
}

function dial(maxValue,unit){
  const map=canvas(512,512,(c,w,h)=>{
    const grad=c.createRadialGradient(200,120,30,256,256,267)
    grad.addColorStop(0,'#344144');grad.addColorStop(1,'#100f13');c.fillStyle=grad;c.fillRect(0,0,w,h)
    c.textAlign='center';c.textBaseline='middle';c.translate(256,256)
    c.fillStyle='#ffebc9';c.shadowColor='#e98951';c.shadowBlur=8
    c.font='bold 28px Arial'
    const ticks=maxValue===120?60:40
    for(let i=0;i<=ticks;i++){
      const a=(i/ticks-.5)*4.54
      c.save();c.rotate(a)
      c.fillRect(-2,-234,i%5===0?5:2,i%5===0?41:21)
      c.restore()
      if(i%5===0)c.fillText(Math.round(i/ticks*maxValue),169*sin(a),-169*cos(a))
    }
    c.font='bold 30px Arial';c.fillText(unit,0,79)
    c.fillStyle='#111';c.fillRect(-80,118,160,43);c.fillStyle='#eee1c5';c.font='30px monospace';c.fillText('0 1 9 5 7',0,139)
  })
  return unlit(0xffffff,1.48,{map})
}
function cabin(root,b,red=false){
  const teal=red?0x3d2024:0x226672,leather=red?0x422c28:0x23757d
  round(b,matte,ink,0,.44,.269,1.655,.101,1.77)
  round(b,trim,teal,0,.849,-.601,1.773,.37,.388,.133)
  round(b,trim,red?0x67242c:0x357e83,0,.993,-.589,1.74,.161,.43,.079)
  round(b,polished,0xdcdbd2,0,.826,-.409,1.689,.133,.036,.014)
  for(let i of [-1,1])b.box(chrome,edge,0,.826+i*.066,-.391,1.64,.009,.009)
  for(let i of [-1,1]){
    const x=i*.404
    round(b,trim,cream,x,.579,.35,.741,.167,.677,.073)
    round(b,trim,cream,x,.819,.733,.764,.632,.181,.088,.144)
    for(let j=-5;j<=5;j++){
      round(b,trim,0xf9d6ad,x+j*.048,.841,.639,.044,.445,.049,.021,.144)
    }
    for(let s of [-1,1]){
      round(b,trim,0xfce4bd,x+s*.312,.836,.647,.115,.527,.115,.051,.144)
      b.rod(chrome,edge,[x+s*.36,.596,.721],[x+s*.36,1.066,.785],.013)
    }
    round(b,trim,cream,x,1.063,.813,.717,.12,.124,.047,.14)
  }
  round(b,trim,cream,0,.989,.992,1.709,.144,.25,.062)
  round(b,trim,teal,0,1.026,1.033,1.749,.082,.141,.037)
  // Instrument cluster, speedometer and needles.
  const needles=[]
  for(let [x,y,r,unit,range] of [[-.394,1.018,.127,'M P H',120],[-.601,.973,.067,'FUEL',8],[-.186,.973,.067,'R P M',8]]){
    b.add(roundCylinder,trim,leather,x,y,-.419,r*2.34,.211,r*2.34,PI/2)
    ring(b,chrome,edge,x,y,-.302,r+.006,.007)
    b.add(roundCylinder,matte,0x191518,x,y,-.313,r*2,.019,r*2,PI/2)
    mesh(root,new T.CircleGeometry(r,64),dial(range,unit),x,y,-.298,false,false)
    const pivot=group(root,x,y,-.296)
    mesh(pivot,new T.BoxGeometry(.0034,r*.91,.002),unlit(0xff6831,1.58),0,r*.343,0,false)
    needles.push(pivot)
    b.ball(chrome,edge,x,y,-.292,.024,.024,.012)
  }
  for(let i of [-1,1])for(let j=0;j<3;j++){
    let x=i*(.11+.068*j)
    b.add(roundCylinder,chrome,edge,x,.825,-.37,.041,.043,.041,PI/2)
    b.cyl(matte,ink,x,.825,-.345,.032,.029,.032,PI/2)
    b.ball(chrome,edge,x,.825,-.327,.018,.018,.003)
  }
  b.box(matte,ink,0,.833,-.379,.164,.074,.029)
  for(let i=-8;i<=8;i++)b.box(unlitDial,0xffdfa7,i*.0088,.846,-.363,.0013,i%2?.013:.026,.004)
  for(let i=-2;i<=2;i++)b.box(polished,milk,i*.03,.81,-.356,.026,.011,.016)
  for(let i=-1;i<=1;i++)b.rod(chrome,edge,[.206,.974,-.369],[.206+i*.11,.989,-.375],.008)
  b.ball(chrome,edge,.206,.979,-.369,.04,.039,.011)
  round(b,trim,red?0x67242c:0x1a5c68,.499,.943,-.395,.411,.085,.03,.014)
  for(let i=-9;i<=9;i++)b.box(matte,ink,.257+i*.012,1.077,-.57,.004,.002,.157)
  b.add(roundCylinder,chrome,edge,0,.669,.112,.021,.358,.021,-.16)
  b.ball(matte,ink,0,.857,.084,.064,.067,.064)
  // Inclined steering shaft, horn ring and three-spoke wheel.
  b.rod(trim,teal,[-.392,.817,-.451],[-.392,.975,-.023],.115)
  const column=group(root,-.392,.975,-.046)
  column.rotation.x=-.419
  const wheel=group(column),rim=new Batch(wheel)
  ring(rim,trim,red?0x431c20:0x297982,0,0,0,.202,.0144)
  ring(rim,chrome,edge,0,0,.002,.1878,.0021)
  ring(rim,chrome,edge,0,-.016,.021,.139,.0041)
  for(let a of [PI,.386*PI,-.386*PI]){
    rim.rod(chrome,edge,[0,0,.021],[.196*sin(a),.196*cos(a),0],.021)
    rim.rod(trim,teal,[0,0,.031],[.19*sin(a),.19*cos(a),.009],.009)
  }
  rim.add(roundCylinder,chrome,edge,0,0,.022,.12,.049,.12,PI/2)
  ring(rim,trim,red?0x361e21:0x246169,0,0,.048,.044,.005)
  rim.ball(chrome,edge,0,0,.046,.079,.079,.019)
  rim.flush()
  // Curved windscreen, raked back from the cowl.
  const wind=(u,v)=>{
    let t=2*u-1
    return [t*(.904-.092*v),1.01+.559*v+.036*(1-t*t),-.777+.292*v+.172*t*t]
  }
  mesh(root,patch(34,8,wind),glazing,0,0,0,false,false)
  for(let v of [0,1]){
    const edgePoints=[]
    for(let i=0;i<=20;i++)edgePoints.push(wind(i/20,v))
    sweep(root,chrome,edgePoints,v===1?.015:.032)
  }
  for(let i of [0,1]){
    const a=wind(i,0),q=wind(i,1)
    b.rod(chrome,edge,a,q,.049)
    b.rod(matte,ink,[a[0]*.977,a[1],a[2]],[q[0]*.977,q[1],q[2]],.017)
    const s=i*2-1
    b.rod(chrome,edge,[s*.868,1.017,-.539],[s*.994,1.164,-.533],.021)
    b.ball(chrome,edge,s*.994,1.18,-.533,.149,.145,.05)
    b.rod(matte,ink,[s*.075,1.09,-.763],[s*.567,1.083,-.711],.011)
    round(b,trim,cream,s*.445,1.552,-.402,.467,.069,.032,.015,.115,0,-s*.061)
  }
  b.rod(chrome,edge,[0,1.592,-.473],[0,1.481,-.384],.012)
  round(b,chrome,edge,0,1.475,-.379,.248,.087,.026,.013,0,-.26)
  const mirror=new T.WebGLRenderTarget(320,108,{type:T.HalfFloatType})
  const backwards=new T.PerspectiveCamera(32,320/108,.12,235)
  const mirrorMat=unlit(0xfff4e8,.93,{map:mirror.texture})
  const glass=mesh(root,quad,mirrorMat,-.005,1.475,-.364,false,false)
  glass.rotation.y=-.26;glass.scale.set(.23,.069,1)
  mirror.texture.repeat.x=-1;mirror.texture.offset.x=1
  return {needles,wheel,mirror,backwards}
}
const unlitDial=unlit(0xffcc86,1.5)
function hardtop(root,b,enamel,doors){
  const roof=(u,v)=>{
    const t=u*2-1
    let y=1.008+.464*pow(sin(v*PI),.8)
    return [t*(.865-(y-1.)*.47),y-.068*t*t,-.899+2.24*v]
  }
  const blackGlass=solid({color:0x394553,roughness:.11,metalness:.71,side:T.DoubleSide})
  mesh(root,patch(36,20,roof),blackGlass)
  mesh(root,patch(24,14,(u,v)=>{
    const p=roof(1-u,.287+v*.416);p[1]+=.027;return p
  }),enamel)
  for(let s of [0,1]){
    const points=[]
    for(let i=0;i<=32;i++)points.push(roof(s,i/32))
    sweep(root,chrome,points,.031)
    for(const [start,end,parent] of [[0,.103,root],[.103,.744,doors[2*s-1].panel],[.744,1,root]]){
    const glass=mesh(parent,patch(18,5,(u,v)=>{
      let p=roof(s,lerp(start,end,u))
      return [p[0]*v+(2*s-1)*.832*(1-v),lerp(.823,p[1],v),p[2]]
    }),blackGlass)
    if(parent!==root)doors[2*s-1].glass=glass
    }
    sweep(doors[2*s-1].panel,chrome,[[(2*s-1)*.839,.922,.368],roof(s,.57)],.015)
  }
}

export function vehicle(scene,red=false){
  const root=group(scene),body=group(root),b=new Batch(body)
  const enamel=new T.MeshPhysicalMaterial({color:red?0xd51424:0x11b7b3,clearcoat:1,clearcoatRoughness:.105,metalness:.37,
    roughness:.205,envMapIntensity:1.27,side:T.DoubleSide})
  const doors={},brake=bodywork(body,b,enamel,aqua,red,doors)
  const roof=group(body),interior=group(body)
  const cabinBatch=new Batch(interior)
  const cockpit=cabin(interior,cabinBatch,red)
  if(red){
    const exterior=new Batch(roof)
    hardtop(roof,exterior,enamel,doors);exterior.flush()
    // Headliner, windshield frame and sun visors in the coupe's cabin.
    round(cabinBatch,matte,0x251a20,0,1.629,.298,1.678,.101,1.58,.048)
    round(cabinBatch,trim,0x4b2526,0,1.588,-.471,1.657,.092,.152,.032)
    for(const s of [-1,1]){
      round(cabinBatch,trim,ink,s*.837,1.531,.261,.068,.139,1.37)
      round(cabinBatch,matte,ink,s*.861,1.297,.601,.085,.597,.119,.035)
    }
    interior.visible=false
  }
  cabinBatch.flush()
  b.flush()
  const wheels=[],shades=new Batch(root)
  shadow(shades,0,.006,0,3.49,6.81);shadow(shades,0,.007,0,3.07,7.46)
  for(let s of [-1,1])for(let z of [-1.469,1.469]){
    wheels.push(wheel(root,s,z,red));shadow(shades,.869*s,.012,z,.53,.785)
  }
  shadow(shades,0,.01,1.68,2.75,2.1)
  shades.flush()
  if(red){root.scale.setScalar(.968);root.position.set(-4.91,.0,-28.15);root.rotation.y=PI}
  return {root,body,doors,brake,wheels,red,roof,interior,...cockpit}
}
