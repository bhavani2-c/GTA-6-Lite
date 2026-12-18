import {patrolBody,patrolGlass} from './cruiser.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {PI,TAU,clamp,lerp,V,abs,sin,cos,quad,cube,patch,solid,unlit,canvas} from './core.js'

// The tyre centres and spoke transforms are shared with the moving traffic batch.
export const axles=[1.428,1.454,1.336,1.432],radii=[.341,.391,.349,.357],tracks=[.811,.863,.85,.824]
export const paint=new T.MeshPhysicalMaterial({clearcoat:1,roughness:.216,metalness:.53,clearcoatRoughness:.091,envMapIntensity:1.79,side:T.DoubleSide})
const nickel=solid({metalness:.85,roughness:.18,vertexColors:true,envMapIntensity:1.74})
const dark=solid({roughness:.61,vertexColors:true,side:T.DoubleSide})
const glass=solid({color:0x263845,metalness:.537,roughness:.086,envMapIntensity:2.11,side:T.DoubleSide})
const lamps=unlit(0xffffff,2.88,{vertexColors:true})
const black=0x111218,seal=0x29262b,silver=0xe6edf1,brass=0xffc482,red=0xfe0819,ivory=0xfff2cd
const taxi=unlit(0xffffff,1.26,{map:canvas(256,88,(c,w,h)=>{
  c.fillStyle='#ffc72b';c.fillRect(0,0,w,h);c.font='900 78px Arial';c.textAlign='center';c.fillStyle='#17151c';c.fillText('TAXI',128,73)
})})
const plates=['84 • LJM','F8B 61K','12 • VRA','TX 0847'].map(n=>solid({map:canvas(384,192,(c,w,h)=>{
  c.fillStyle='#fcf9e7';c.fillRect(0,0,w,h);c.fillStyle='#285747';c.textAlign='center'
  c.font='bold 33px Arial';c.fillText('FLORIDA',192,34)
  c.fillStyle='#f9ba6f';c.beginPath();c.arc(192,95,42,0,TAU);c.fill()
  c.fillStyle='#234439';c.font='bold 83px Arial';c.fillText(n,192,128,350)
  c.font='bold 19px Arial';c.fillText('SUNSHINE STATE',192,176)
})}))
// Cubic Hermite sections produce smooth highlight lines all the way down the fender.
function profile(points){
  return z=>{
    let i=1
    while(i<points.length-1&&z>points[i][0])i++
    const [a,y]=points[i-1],[b,v]=points[i],t=clamp((z-a)/(b-a),0,1)
    const [l,p]=points[Math.max(i-2,0)],[r,q]=points[Math.min(i+1,points.length-1)]
    return lerp(y,v,t*t*(3-2*t))+((1-t)*(v-p)/(b-l)-t*(q-y)/(r-a))*t*(1-t)*(b-a)
  }
}
const factory=new T.Object3D()
const cylinder=new T.CylinderGeometry(.5,.5,1,32)
const lens=new T.SphereGeometry(.5,16,11)
export function makeCar(style,patrol=false){
  const glazing=patrol?patrolGlass:glass
  const suv=style===1,gt=style===2,cab=style===3
  const L=[2.363,2.385,2.245,2.41][style],R=radii[style],A=axles[style],X=tracks[style]
  const tyreDepth=suv?.241:.217,lip=R+.036
  const sill=[.172,.257,.143,.205][style],bodyWidth=[.933,.993,.961,.962][style]
  const parts=new Map()
  function add(m,g,c=0,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    const geo=g.index?g.toNonIndexed():g.clone()
    factory.position.set(x,y,z);factory.rotation.set(rx,ry,rz,'YXZ');factory.scale.set(w,h,d);factory.updateMatrix()
    geo.applyMatrix4(factory.matrix)
    if(m.vertexColors){
      const a=new Float32Array(geo.attributes.position.count*3),tint=new T.Color(c)
      for(let i=0;i<a.length;i+=3)tint.toArray(a,i)
      geo.setAttribute('color',new T.BufferAttribute(a,3))
    }
    if(!parts.has(m))parts.set(m,[])
    parts.get(m).push(geo)
  }
  const box=(m,c,...p)=>add(m,cube,c,...p)
  const oval=(m,c,...p)=>add(m,lens,c,...p)
  const cap=(m,c,...p)=>add(m,cylinder,c,...p)
  const round=(m,c,x,y,z,w,h,d,r,rx,ry,rz)=>add(m,new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z,1,1,1,rx,ry,rz)
  function line(m,c,data,r=.009,n=data.length*2){
    const path=new T.CatmullRomCurve3(data.map(p=>V(...p)))
    add(m,new T.TubeGeometry(path,n,r,6,false),c)
  }
  const coords=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
  const width=profile([[-L,bodyWidth-(suv?.173:.292)],[-L+.104,bodyWidth-.104],[-L+.337,bodyWidth-.025],[-A,bodyWidth],[-.82,bodyWidth-.029],[.31,bodyWidth-(gt?.052:.03)],[A,bodyWidth+.013],[L-.38,bodyWidth-.008],[L-.102,bodyWidth-.086],[L,bodyWidth-.21]])
  const belt=profile(([
    [[-L,.748],[-2.12,.814],[-1.46,.913],[-.77,.918],[.3,.936],[1.42,1.013],[2.21,.985],[L,.932]],
    [[-L,1.007],[-2.16,1.101],[-1.21,1.138],[.29,1.105],[1.62,1.162],[L,1.148]],
    [[-L,.553],[-1.971,.691],[-1.314,.854],[-.773,.838],[.357,.818],[1.296,.922],[1.91,.913],[L,.827]],
    [[-L,.821],[-2.09,.941],[-1.41,.965],[-.77,.966],[.35,.965],[1.386,1.013],[2.28,1.035],[L,.989]]
  ])[style])
  function arch(z){
    const d=abs(abs(z)-A)
    if(d>=lip+.023)return sill
    return R+.016+Math.sqrt(Math.max(0,lip*lip-Math.min(lip,d)**2))-
      Math.max(0,d-lip)/.023*(R+.016-sill)
  }
  // Vertical section through the sill, waist crease, shoulder and hood edge.
  const section=profile([[0,-.064],[.086,-.026],[.227,-.016],[.386,-.021],[.712,-.004],[.75,.003],[.822,.002],[.93,-.019],[1,-.087]])
  function flank(s,z,u){
    const gap=arch(z),y=lerp(gap,belt(z),u)
    const f=clamp((gap-sill)/.254,0,1)
    const inset=lerp(section(u),.004-.091*u**4,f)
    return [s*(width(z)+inset),y,z]
  }
  function deck(z,t){return [t*(width(z)-.086),belt(z)+(1-t*t)*(.034+(gt&&z<0?-.086:0))+.023*sin(t*PI)**2,z]}
  function end(f,u,t){
    const edge=flank(1,f*L,u)
    return [edge[0]*t,edge[1]+(deck(f*L,t)[1]-belt(f*L))*u**4,f*(L+.044*(1-t*t)*sin(PI*u))]
  }
  // Extra sections at wheel arches keep the openings circular.
  let sections=coords(85,t=>L*(2*t-1))
  for(let s of [-1,1]){
    sections.push(...coords(20,t=>s*A+lip*cos(t*PI)),s*A-lip-.023,s*A+lip+.023)
  }
  sections.sort((a,b)=>a-b)
  const span=sections.length-1
  add(paint,patch(28,span,(u,v)=>deck(sections[Math.round((1-v)*span)],2*u-1)))
  box(dark,black,0,sill+.072,0,1.676,.224,L*2-.32)
  for(let s of [-1,1]){
    add(paint,patch(13,span,(u,v)=>flank(s,sections[Math.round((s===1?v:1-v)*span)],u)))
    add(paint,patch(27,15,(u,v)=>end(s,v,s*(u*2-1))))
    const strip=(a,b,u,off)=>coords(28,t=>{
      const z=lerp(a,b,t),p=flank(s,z,u);p[0]+=off*s;return p
    })
    line(nickel,suv?seal:silver,strip(-A+lip+.05,A-lip-.05,.093,0),suv?.035:.012)
    round(suv?dark:paint,seal,s*(bodyWidth-.056),sill+.039,0,.101,.098,1.944,.037)
    line(dark,0x372c31,coords(19,t=>{
      const p=deck(lerp(-L+.056,-.92,t),s*(.658+.046*t));p[1]+=.003;return p
    }),.004)
    for(let d of [-1,1]){
      const z=A*d
      const arc=coords(36,t=>{
        const zz=z-lip*cos(t*PI)
        return [s*(width(zz)-.001),R+.016+lip*sin(t*PI),zz]
      })
      line(suv?dark:paint,seal,arc,suv?.033:.012,36)
      add(dark,patch(24,3,(u,v)=>{
        const zz=z-lip*cos(u*PI)
        return [s*(width(zz)-.007-.269*v),R+.015+lip*sin(PI*u),zz]
      }),black)
      cap(dark,black,s*(X-.127),R+.017,z,2*R,.069,2*R,0,0,PI/2)
      const rim=gt?.213:suv?.215:.199
      cap(dark,0x1a191b,s*X,R,z,2*R-.026,tyreDepth,2*R-.026,0,0,PI/2)
      add(dark,new T.TorusGeometry(R-.075,.075,9,34),0x202024,s*X,R,z,1,1,1,0,PI/2)
      const side=X+tyreDepth*.5
      for(let [r,t,c] of [[R-.046,.005,seal],[rim+.018,.007,black],[rim,.012,silver],[rim-.027,.006,0x707274]]){
        add(c===seal||c===black?dark:nickel,new T.TorusGeometry(r,t,5,36),c,s*side,R,z,1,1,1,0,PI/2)
      }
      cap(nickel,0x7f8084,s*(side+.001),R,z,2*rim-.047,.006,2*rim-.047,0,0,PI/2)
      add(nickel,new T.TorusGeometry(rim-.061,.005,5,27),silver,s*(side+.004),R,z,1,1,1,0,PI/2)
      for(let a=0;a<16;a++)cap(dark,black,s*(side+.005),R+(rim-.051)*cos(a*PI/8),z+(rim-.051)*sin(a*PI/8),.011,.006,.011,0,0,PI/2)
      cap(nickel,0xbcbfc0,s*(side+.014),R,z,.102,.024,.102,0,0,PI/2)
      cap(dark,seal,s*(side+.032),R,z,.047,.012,.047,0,0,PI/2)
      if(gt)round(dark,0xca1917,s*(side+.01),R,z-d*.134,.023,.137,.051,.011)
    }
  }
  // Continuous curved greenhouse, with the windscreen raked differently on
  // each model. The glass narrows under the rail into the painted roof.
  const roofPoints=[
    [[-1.206,0],[-1.04,.163],[-.362,.896],[-.13,.982],[.368,1],[.848,.906],[1.425,.244],[1.683,0]],
    [[-1.215,0],[-1.022,.31],[-.649,.902],[-.417,.989],[.917,1],[1.687,.981],[1.898,.898],[2.194,0]],
    [[-1.033,0],[-.735,.318],[-.16,.92],[.108,1],[.506,.961],[1.116,.643],[1.92,0]],
    [[-1.112,0],[-.326,.93],[-.12,.995],[.77,1],[1.051,.919],[1.571,0]]
  ][style]
  const start=roofPoints[0][0],finish=roofPoints.at(-1)[0]
  const from=[-.342,-.613,-.105,-.317][style],to=[.89,1.902,.701,1.065][style]
  const rise=profile(roofPoints),ceiling=[1.438,1.764,1.296,1.514][style]
  function edge(z,k){
    const h=rise(z),upper=lerp(belt(z)+.023,ceiling-.046,h)
    const radial=width(z)-.091-(suv?.092:gt?.182:.146)*h
    return [lerp(width(z)-.073,radial,k)+.015*sin(k*PI),lerp(belt(z)+.006,upper,k),z]
  }
  function canopy(z,t){
    const p=edge(z,1)
    return [t*p[0],p[1]+(.051-.009*rise(z))*(1-t*t)+.013*(1-t**8),z]
  }
  for(const [m,a,b] of [[glazing,start,from],[paint,from,to],[glazing,to,finish]]){
    add(m,patch(18,22,(u,v)=>canopy(lerp(b,a,v),u*2-1)))
  }
  for(let s of [-1,1]){
    const side=(z,k,off=0)=>{
      const [x,y]=edge(z,k)
      return [s*(x+off),y,z]
    }
    add(glazing,patch(52,6,(u,v)=>side(lerp(start,finish,s>0?1-u:u),v)))
    line(paint,0,coords(40,u=>side(lerp(start,finish,u),1)),.031,47)
    line(nickel,suv?seal:silver,coords(40,u=>side(lerp(start,finish,u),0,.008)),.015,44)
    line(nickel,suv?seal:silver,coords(40,u=>side(lerp(start+.045,finish-.036,u),.938,.014)),.009,46)
    const pillar=(a,b,w,m,c)=>{
      add(m,patch(5,15,(u,v)=>side(lerp(a,b,v)+w*(s>0?.5-u:u-.5),v,.016)),c)
    }
    pillar(gt?.572:.171,gt?.454:.134,gt?.067:.115,dark,black)
    if(suv)pillar(1.084,1.104,.119,dark,black)
    const last=gt?1.102:suv?2.08:1.382
    add(paint,patch(13,13,(u,v)=>side(lerp(lerp(last,to,v),finish,s>0?1-u:u),v,.026)))
    line(nickel,gt?seal:silver,coords(14,t=>side(lerp(last,to,t),t,.023)),.015)
    if(suv){
      const rail=coords(23,t=>{const p=canopy(lerp(-.51,1.819,t),s*.834);p[1]+=.019+.061*sin(t*PI);return p})
      line(nickel,silver,rail,.032)
      round(dark,seal,s*.937,.243,.036,.122,.096,1.928,.039)
    }
    // Door reveals, body-colour wing mirrors, inset handles and rocker trim.
    const doors=gt?[-.903,.722]:[-.918,.167,1.149]
    for(let pos of doors){
      const path=coords(18,t=>{
        let z=pos-(pos>1?.228*(1-t)**.75:0)
        const p=flank(s,z,.106+.887*t);p[0]+=.002*s;return p
      })
      line(dark,0x29232a,path,.0048,24)
    }
    for(let z of gt?[.561]:[-.027,.882]){
      const [x,y]=flank(s,z,.788)
      oval(dark,0x29212a,x,y,z,.029,.051,.227)
      round(nickel,silver,x+.013*s,y+.013,z,.041,.033,.178,.014)
    }
    const y=belt(-.75)+.093
    line(dark,seal,[[s*.792,y-.034,-.809],[s*.915,y-.02,-.795],[s*.972,y+.04,-.746]],.029)
    oval(paint,0,s*(bodyWidth+.082),y+.069,-.757,.272,.132,.206)
    oval(dark,seal,s*(bodyWidth+.083),y+.052,-.704,.256,.127,.128)
    oval(nickel,0x88837d,s*(bodyWidth+.083),y+.053,-.651,.216,.096,.031)
    line(lamps,ivory,[[s*(bodyWidth+.097),y+.059,-.86],[s*(bodyWidth+.18),y+.059,-.824],[s*(bodyWidth+.213),y+.059,-.794]],.006)
    if(cab){
      for(let j=-9;j<=9;j++){
        const z=j*.096
        const [x]=flank(s,z,.575)
        box(dark,black,x+.005*s,.643+(j%2===0?.032:-.032),z,.014,.066,.097)
      }
    }
  }
  // Fascias wrap onto the side panels. The small projector lenses live inside
  // larger smoked housings so that they retain a visible bezel at night.
  const face=-L-.044,back=L+.04
  const inlet=suv?.616:gt?.429:.551
  const intakeWidth=gt?1.09:suv?1.024:.844,ih=suv?.37:gt?.159:.255
  round(nickel,gt?seal:silver,0,inlet,face,intakeWidth+.04,ih+.047,.057,.026)
  round(dark,black,0,inlet,face-.021,intakeWidth,ih,.049,.022)
  for(let i=-3;i<=3;i++)box(nickel,suv?0x96999c:0x5c5756,0,inlet+i*ih/8,face-.05,intakeWidth-.063,.011,.013)
  if(!gt)for(let k=-8;k<=8;k++)box(nickel,cab?silver:0x626061,k*intakeWidth/18,inlet,face-.05,.011,ih-.028,.015)
  oval(nickel,silver,0,inlet+.018,face-.069,.126,.095,.021)
  oval(dark,0x22222a,0,inlet+.019,face-.075,.087,.061,.019)
  box(nickel,brass,0,inlet+.019,face-.088,.058,.012,.009)
  const chin=sill+.127
  if(!gt)round(dark,black,0,chin,face-.001,.981,.119,.056,.026)
  const curve=(s,f,y,lo,hi,depth=.243)=>coords(20,t=>[
    s*lerp(lo,hi,t),y+t*t*(f===1?.021:.078),f*(L+.047-.064*t*t-depth*t**6)
  ])
  for(let s of [-1,1]){
    const y=suv?.887:gt?.548:cab?.703:.682
    const startX=gt?.541:suv?.512:.436
    const beam=coords(24,t=>{
      const span=lerp(startX,bodyWidth-.027,1-(1-t)**1.81)
      return [s*span,y+(gt?.105:.041)*t*t,-L-.011+.026*t+(suv?.257:gt?.417:.281)*t**3]
    })
    line(dark,black,beam,suv?.096:gt?.052:.065,25)
    const drl=beam.slice(0,22).map(([x,y,z],i)=>{
      const a=Math.min(1,i/20)*PI*.5,offset=suv?.094:gt?.055:.07
      return [x+s*offset*sin(a),y+(suv?.034:.013)-.008*sin(PI*i/20),z-offset*cos(a)]
    })
    line(lamps,ivory,drl,.012)
    if(suv)line(lamps,ivory,drl.map(([x,y,z])=>[x,y-.077,z+.006]),.01)
    for(let t of cab?[.163,.391]:[.184,.356]){
      const [x,y,z]=beam[Math.floor(t*20)]
      cap(nickel,silver,x,y,z-(suv?.094:.056),.086,.032,.086,PI/2)
      oval(lamps,0xfcf4d2,x,y,z-(suv?.113:.079),.047,.047,.017)
    }
    let tip=drl[19]
    oval(lamps,0xff7816,...tip,.036,.043,.061)
    const fx=gt?.69:.655
    round(dark,black,s*fx,chin+.059,face+.067,.263,.157,.107,.035,0,-s*.409)
    for(let k=-1;k<=1;k++)box(nickel,0x454545,s*fx,chin+.051+.032*k,face+.007,.219,.012,.019,0,-s*.409)
    line(dark,seal,coords(20,t=>[s*(bodyWidth-.078)*t,sill+.046,-L-.018+.248*t**6]),.036)
    line(nickel,silver,coords(20,t=>[s*(bodyWidth-.091)*t,sill+.053,-L-.053+.248*t**6]),.01)
    line(dark,black,curve(s,1,sill+.136,0,bodyWidth-.084,.217),.069)
    const yTail=belt(L)-.105
    const lamp=curve(s,1,yTail,gt?.117:.33,bodyWidth-.016,.31)
    line(dark,0x47141b,lamp,gt?.051:.074)
    for(let off of [-.022,.027]){
      line(lamps,red,lamp.map(([x,y,z],i)=>[x+s*i*.0015,y+off,z+(gt?.052:.068)]),gt?.009:.013)
    }
    if(suv){
      line(dark,0x361322,[[s*.806,yTail,back-.059],[s*.899,yTail+.113,back-.131],[s*.862,1.565,back-.295]],.059)
      line(lamps,red,[[s*.847,yTail,back+.004],[s*.937,yTail+.109,back-.081],[s*.919,1.567,back-.272]],.022)
    }
    const x=s*(gt?.619:.697)
    for(let i=0;i<(gt?2:1);i++){
      cap(nickel,silver,x-i*s*.107,sill+.076,back-.031,.096,.218,.096,PI/2)
      cap(dark,black,x-i*s*.107,sill+.076,back+.078,.083,.009,.083,PI/2)
    }
    round(lamps,0xb40a0e,s*.581,sill+.256,back,.231,.025,.03,.011)
    if(gt)round(dark,black,s*.882,.55,.839,.088,.26,.267,.043,0,-s*.172,-s*.14)
  }
  if(gt){
    line(paint,0,coords(28,t=>[(t-.5)*1.623,.919-.043*cos(TAU*t),L-.125-.084*cos(t*TAU)]),.029)
    for(let k=-3;k<=3;k++)box(dark,black,.116*k,sill+.032,back-.029,.021,.126,.196)
  }
  if(suv)round(paint,0,0,1.768,1.948,1.65,.075,.316,.037)
  const plateY=suv?.776:gt?.513:.558
  round(nickel,silver,0,plateY,back+.021,.412,.208,.049,.022)
  add(plates[style],quad,0,0,plateY,back+.048,.387,.186)
  oval(nickel,silver,0,belt(L)-.118,back+.029,.102,.068,.031)
  if(cab){
    round(dark,black,0,ceiling+.104,.171,.521,.166,.224,.039)
    for(let s of [-1,1])add(taxi,quad,0,0,ceiling+.109,.171+s*.115,.464,.138,1,0,s>0?0:PI)
  }
  if(patrol)patrolBody({add,box,round,oval,line,cap,flank,deck,canopy,dark,nickel,lamps})
  return [...parts].map(([m,geos])=>[mergeGeometries(geos),m])
}
